const Submission = require("../models/Submission");
const Problem = require("../models/Problem");
const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/AppError");
const { submitQueue } = require("../config/queue");
const env = require("../config/env");
const { executeCode } = require("../services/localExecutorService");
const { normalizeOutput } = require("../utils/normalizeOutput");
const { emitToUser } = require("../socket/io");

const submit = asyncHandler(async (req, res) => {
  const problem = await Problem.findById(req.params.problemId);
  if (!problem) throw new AppError("Problem not found", 404);

  const submission = await Submission.create({
    userId: req.user._id,
    problemId: problem._id,
    language: req.body.language,
    code: req.body.code,
    status: "queued",
    totalCount: problem.hiddenTests.length,
  });
  emitToUser(req.user._id, "submission:updated", submission.toObject());

  if (!env.redisEnabled) {
    submission.status = "running";
    await submission.save();
    emitToUser(req.user._id, "submission:updated", submission.toObject());

    let passed = 0;
    let verdict = "Accepted";
    let errorSummary = "";

    for (let i = 0; i < problem.hiddenTests.length; i += 1) {
      const testCase = problem.hiddenTests[i];
      const result = await executeCode(submission.language, submission.code, testCase.input);

      if (result.compileError) {
        verdict = "Compile Error";
        errorSummary = (result.stderr || "").slice(0, 300);
        break;
      }

      if (result.timedOut) {
        verdict = "TLE";
        errorSummary = `Timeout on test ${i + 1}`;
        break;
      }

      if (result.exitCode !== 0) {
        verdict = "Runtime Error";
        errorSummary = (result.stderr || `Non-zero exit code ${result.exitCode}`).slice(0, 300);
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

    submission.verdict = verdict;
    submission.passedCount = passed;
    submission.errorSummary = errorSummary;
    submission.status = verdict === "Accepted" || verdict === "Wrong Answer" ? "completed" : "failed";
    await submission.save();
    emitToUser(req.user._id, "submission:updated", submission.toObject());
  } else {
    await submitQueue.add("executeSubmission", { submissionId: submission._id.toString() });
  }

  res.status(202).json({ submissionId: submission._id });
});

const mySubmissions = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page || 1));
  const limit = Math.min(50, Math.max(1, Number(req.query.limit || 10)));
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    Submission.find({ userId: req.user._id })
      .populate("problemId", "title difficulty")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Submission.countDocuments({ userId: req.user._id }),
  ]);

  res.json({ items, page, limit, total, totalPages: Math.ceil(total / limit) });
});

const getSubmission = asyncHandler(async (req, res) => {
  const submission = await Submission.findById(req.params.id).populate("problemId", "title difficulty");
  if (!submission) throw new AppError("Submission not found", 404);
  if (submission.userId.toString() !== req.user._id.toString() && req.user.role !== "ADMIN") {
    throw new AppError("Forbidden", 403);
  }

  res.json(submission);
});

module.exports = { submit, mySubmissions, getSubmission };
