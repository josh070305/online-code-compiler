const { esClient } = require("../config/elastic");

async function indexProblem(problem) {
  if (process.env.NODE_ENV === "test" || !esClient) return;
  await esClient.index({
    index: "problems",
    id: problem._id.toString(),
    document: {
      title: problem.title,
      statement: problem.statement,
      tags: problem.tags,
      difficulty: problem.difficulty,
    },
    refresh: true,
  });
}

async function deleteProblemIndex(problemId) {
  if (process.env.NODE_ENV === "test" || !esClient) return;
  try {
    await esClient.delete({ index: "problems", id: problemId.toString(), refresh: true });
  } catch (error) {
    if (error.meta && error.meta.statusCode === 404) return;
    throw error;
  }
}

module.exports = { indexProblem, deleteProblemIndex };
