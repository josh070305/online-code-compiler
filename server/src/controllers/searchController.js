const { esClient } = require("../config/elastic");
const Problem = require("../models/Problem");
const asyncHandler = require("../utils/asyncHandler");

const searchProblems = asyncHandler(async (req, res) => {
  const q = req.query.q || "";
  const page = Math.max(1, Number(req.query.page || 1));
  const limit = Math.min(50, Math.max(1, Number(req.query.limit || 10)));
  const from = (page - 1) * limit;
  const tags = req.query.tags ? req.query.tags.split(",").filter(Boolean) : [];
  const difficulty = req.query.difficulty;

  if (!esClient) {
    const mongoQuery = {};
    if (difficulty) mongoQuery.difficulty = difficulty;
    if (tags.length) mongoQuery.tags = { $in: tags };
    if (q) {
      mongoQuery.$or = [
        { title: { $regex: q, $options: "i" } },
        { statement: { $regex: q, $options: "i" } },
      ];
    }

    const [items, total] = await Promise.all([
      Problem.find(mongoQuery).skip(from).limit(limit).sort({ updatedAt: -1 }),
      Problem.countDocuments(mongoQuery),
    ]);
    return res.json({ items, page, limit, total, totalPages: Math.ceil(total / limit) });
  }

  const filters = [];
  if (difficulty) filters.push({ term: { difficulty } });
  if (tags.length) filters.push({ terms: { tags } });

  const body = {
    from,
    size: limit,
    query: {
      bool: {
        must: q
          ? [
              {
                multi_match: {
                  query: q,
                  fields: ["title^3", "statement", "tags^2", "difficulty"],
                  fuzziness: "AUTO",
                },
              },
            ]
          : [{ match_all: {} }],
        filter: filters,
      },
    },
  };

  const result = await esClient.search({ index: "problems", ...body });
  const total = result.hits.total.value;
  const items = result.hits.hits.map((hit) => ({ id: hit._id, ...hit._source, score: hit._score }));

  return res.json({ items, page, limit, total, totalPages: Math.ceil(total / limit) });
});

const suggest = asyncHandler(async (req, res) => {
  const prefix = (req.query.prefix || "").trim();
  if (!prefix) return res.json({ suggestions: [] });

  if (!esClient) {
    const docs = await Problem.find({
      $or: [{ title: { $regex: `^${prefix}`, $options: "i" } }, { tags: { $elemMatch: { $regex: `^${prefix}`, $options: "i" } } }],
    })
      .limit(10)
      .select("title tags");

    const suggestions = [];
    for (const d of docs) {
      suggestions.push(d.title);
      for (const t of d.tags || []) {
        if (t.toLowerCase().startsWith(prefix.toLowerCase())) suggestions.push(t);
      }
    }
    return res.json({ suggestions: [...new Set(suggestions)].slice(0, 10) });
  }

  const result = await esClient.search({
    index: "problems",
    size: 10,
    query: {
      bool: {
        should: [
          { match_phrase_prefix: { title: { query: prefix } } },
          { wildcard: { tags: `${prefix.toLowerCase()}*` } },
        ],
        minimum_should_match: 1,
      },
    },
  });

  const suggestions = [];
  for (const hit of result.hits.hits) {
    suggestions.push(hit._source.title);
    for (const tag of hit._source.tags || []) {
      if (tag.toLowerCase().startsWith(prefix.toLowerCase())) suggestions.push(tag);
    }
  }

  return res.json({ suggestions: [...new Set(suggestions)].slice(0, 10) });
});

module.exports = { searchProblems, suggest };
