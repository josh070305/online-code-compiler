const { Client } = require("@elastic/elasticsearch");
const env = require("./env");

const esClient = env.elasticEnabled ? new Client({ node: env.elasticUrl }) : null;

async function ensureProblemIndex() {
  if (!esClient) return;
  const exists = await esClient.indices.exists({ index: "problems" });
  if (!exists) {
    await esClient.indices.create({
      index: "problems",
      mappings: {
        properties: {
          title: { type: "text" },
          statement: { type: "text" },
          tags: { type: "keyword" },
          difficulty: { type: "keyword" },
        },
      },
    });
  }
}

module.exports = { esClient, ensureProblemIndex };
