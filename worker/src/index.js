const { Worker } = require("bullmq");
const { connectMongo } = require("./config/db");
const redis = require("./config/redis");
const Run = require("./models/Run");
const Submission = require("./models/Submission");
const Problem = require("./models/Problem");
const env = require("./config/env");
const { executeCode } = require("./services/executorService");
const { ensureRunnerImages } = require("./services/runnerImageService");
const { normalizeOutput } = require("./utils/normalize");
const { publishEvent } = require("./services/eventPublisher");

async function processRun(job) {
  const { runId } = job.data;
  const run = await Run.findById(runId);
  if (!run) return;

  run.status = "running";
  await run.save();
  await publishEvent("run.updated", run.userId, run.toObject());

  try {
    const result = await executeCode(run.language, run.code, run.stdin);
    run.stdout = result.stdout;
    run.stderr = result.stderr;
    run.exitCode = result.exitCode;
    run.timeMs = result.timeMs;
    run.status = "completed";

    if (result.timedOut) {
      run.status = "failed";
      run.stderr = (run.stderr || "") + "\nExecution timed out";
    }

    await run.save();
    await publishEvent("run.updated", run.userId, run.toObject());
  } catch (error) {
    run.status = "failed";
    run.stderr = error.message;
    await run.save();
    await publishEvent("run.updated", run.userId, run.toObject());
  }
}

async function processSubmission(job) {
  const { submissionId } = job.data;
  const submission = await Submission.findById(submissionId);
  if (!submission) return;

  const problem = await Problem.findById(submission.problemId);
  if (!problem) {
    submission.status = "failed";
    submission.errorSummary = "Problem not found";
    await submission.save();
    return;
  }

  submission.status = "running";
  submission.totalCount = problem.hiddenTests.length;
  await submission.save();
  await publishEvent("submission.updated", submission.userId, submission.toObject());

  let passed = 0;
  let verdict = "Accepted";
  let errorSummary = "";

  for (let i = 0; i < problem.hiddenTests.length; i += 1) {
    const testCase = problem.hiddenTests[i];
    const result = await executeCode(submission.language, submission.code, testCase.input);

    if (result.compileError) {
      verdict = "Compile Error";
      errorSummary = result.stderr.slice(0, 300);
      break;
    }

    if (result.timedOut) {
      verdict = "TLE";
      errorSummary = `Timeout on test ${i + 1}`;
      break;
    }

    if (result.exitCode !== 0) {
      verdict = "Runtime Error";
      errorSummary = result.stderr.slice(0, 300) || `Non-zero exit code ${result.exitCode}`;
      break;
    }

    const actual = normalizeOutput(result.stdout);
    const expected = normalizeOutput(testCase.output);

    if (actual !== expected) {
      verdict = "Wrong Answer";
      errorSummary = `Test ${i + 1} failed`;
      break;
    }

    passed += 1;
  }

  submission.status = "completed";
  submission.verdict = verdict;
  submission.passedCount = passed;
  submission.errorSummary = errorSummary;

  if (verdict === "Runtime Error" || verdict === "Compile Error" || verdict === "TLE") {
    submission.status = "failed";
  }

  await submission.save();
  await publishEvent("submission.updated", submission.userId, submission.toObject());
}

async function bootstrap() {
  await connectMongo();
  if (env.executorMode === "docker") {
    await ensureRunnerImages();
  }

  const runWorker = new Worker("runQueue", processRun, { connection: redis });
  const submitWorker = new Worker("submitQueue", processSubmission, { connection: redis });

  runWorker.on("completed", (job) => {
    // eslint-disable-next-line no-console
    console.log(`runQueue job completed: ${job.id}`);
  });

  runWorker.on("failed", (job, err) => {
    // eslint-disable-next-line no-console
    console.error(`runQueue job failed: ${job && job.id}`, err);
  });

  submitWorker.on("completed", (job) => {
    // eslint-disable-next-line no-console
    console.log(`submitQueue job completed: ${job.id}`);
  });

  submitWorker.on("failed", (job, err) => {
    // eslint-disable-next-line no-console
    console.error(`submitQueue job failed: ${job && job.id}`, err);
  });

  // eslint-disable-next-line no-console
  console.log(`Worker started (executor mode: ${env.executorMode})`);
}

bootstrap().catch((error) => {
  // eslint-disable-next-line no-console
  console.error("Worker failed to start", error);
  process.exit(1);
});
