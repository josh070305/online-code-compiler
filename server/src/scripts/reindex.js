const { connectMongo } = require("../config/db");
const { ensureProblemIndex } = require("../config/elastic");
const { indexProblem } = require("../services/elasticSyncService");
const Problem = require("../models/Problem");

async function reindex() {
  await connectMongo();
  await ensureProblemIndex();
  const problems = await Problem.find({});

  for (const problem of problems) {
    await indexProblem(problem);
  }

  // eslint-disable-next-line no-console
  console.log(`Reindexed ${problems.length} problems`);
  process.exit(0);
}

reindex().catch((error) => {
  // eslint-disable-next-line no-console
  console.error("Reindex failed", error);
  process.exit(1);
});
