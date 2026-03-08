const Problem = require("../models/Problem");
const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/AppError");
const { indexProblem, deleteProblemIndex } = require("../services/elasticSyncService");

const listProblems = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page || 1));
  const limit = Math.min(50, Math.max(1, Number(req.query.limit || 10)));
  const skip = (page - 1) * limit;

  const query = {};
  if (req.query.difficulty) query.difficulty = req.query.difficulty;
  if (req.query.tag) query.tags = req.query.tag;

  const [items, total] = await Promise.all([
    Problem.find(query).select("title difficulty tags samples createdAt").sort({ createdAt: -1 }).skip(skip).limit(limit),
    Problem.countDocuments(query),
  ]);

  res.json({ items, page, limit, total, totalPages: Math.ceil(total / limit) });
});

const getProblem = asyncHandler(async (req, res) => {
  const problem = await Problem.findById(req.params.id).select("title statement difficulty tags samples createdAt updatedAt");
  if (!problem) throw new AppError("Problem not found", 404);
  res.json(problem);
});

const createProblem = asyncHandler(async (req, res) => {
  const problem = await Problem.create({ ...req.body, createdBy: req.user._id });
  await indexProblem(problem);
  res.status(201).json(problem);
});

const updateProblem = asyncHandler(async (req, res) => {
  const problem = await Problem.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!problem) throw new AppError("Problem not found", 404);
  await indexProblem(problem);
  res.json(problem);
});

const deleteProblem = asyncHandler(async (req, res) => {
  const problem = await Problem.findByIdAndDelete(req.params.id);
  if (!problem) throw new AppError("Problem not found", 404);
  await deleteProblemIndex(req.params.id);
  res.json({ message: "Problem deleted" });
});

module.exports = { listProblems, getProblem, createProblem, updateProblem, deleteProblem };
