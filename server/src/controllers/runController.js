const Run = require("../models/Run");
const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/AppError");
const { runQueue } = require("../config/queue");
const env = require("../config/env");
const { executeCode } = require("../services/localExecutorService");
const { emitToUser } = require("../socket/io");

const createRun = asyncHandler(async (req, res) => {
  const run = await Run.create({
    userId: req.user._id,
    language: req.body.language,
    code: req.body.code,
    stdin: req.body.stdin || "",
    status: "queued",
  });
  emitToUser(req.user._id, "run:updated", run.toObject());

  if (!env.redisEnabled) {
    run.status = "running";
    await run.save();
    emitToUser(req.user._id, "run:updated", run.toObject());

    try {
      const result = await executeCode(run.language, run.code, run.stdin);
      run.stdout = result.stdout;
      run.stderr = result.stderr;
      run.exitCode = result.exitCode;
      run.timeMs = result.timeMs;
      run.status = result.timedOut ? "failed" : "completed";
      if (result.timedOut) run.stderr = `${run.stderr || ""}\nExecution timed out`.trim();
      await run.save();
      emitToUser(req.user._id, "run:updated", run.toObject());
    } catch (error) {
      run.status = "failed";
      run.stderr = error.message;
      await run.save();
      emitToUser(req.user._id, "run:updated", run.toObject());
    }
  } else {
    await runQueue.add("executeRun", { runId: run._id.toString() });
  }

  res.status(202).json({ runId: run._id });
});

const getRun = asyncHandler(async (req, res) => {
  const run = await Run.findById(req.params.runId);
  if (!run) throw new AppError("Run not found", 404);
  if (run.userId.toString() !== req.user._id.toString() && req.user.role !== "ADMIN") {
    throw new AppError("Forbidden", 403);
  }

  res.json(run);
});

module.exports = { createRun, getRun };
