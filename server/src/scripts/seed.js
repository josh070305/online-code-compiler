const bcrypt = require("bcryptjs");
const { connectMongo } = require("../config/db");
const { ensureProblemIndex } = require("../config/elastic");
const { indexProblem } = require("../services/elasticSyncService");
const User = require("../models/User");
const Problem = require("../models/Problem");
const env = require("../config/env");

const sampleProblems = [
  {
    title: "Two Sum",
    statement: "Given an array of integers nums and an integer target, return indices of two numbers such that they add up to target.",
    difficulty: "Easy",
    tags: ["array", "hashmap"],
    samples: [{ input: "4\n2 7 11 15\n9", output: "0 1" }],
    hiddenTests: [
      { input: "3\n3 2 4\n6", output: "1 2" },
      { input: "2\n3 3\n6", output: "0 1" },
    ],
  },
  {
    title: "Palindrome Check",
    statement: "Read a string and print true if it is palindrome else false.",
    difficulty: "Easy",
    tags: ["string"],
    samples: [{ input: "racecar", output: "true" }],
    hiddenTests: [
      { input: "abba", output: "true" },
      { input: "hello", output: "false" },
    ],
  },
  {
    title: "Fibonacci N",
    statement: "Given n, print nth Fibonacci number where F0=0, F1=1.",
    difficulty: "Medium",
    tags: ["dp", "math"],
    samples: [{ input: "10", output: "55" }],
    hiddenTests: [
      { input: "0", output: "0" },
      { input: "7", output: "13" },
    ],
  },
  {
    title: "Valid Parentheses",
    statement: "Given a string containing brackets, determine whether input is valid.",
    difficulty: "Medium",
    tags: ["stack", "string"],
    samples: [{ input: "()[]{}", output: "true" }],
    hiddenTests: [
      { input: "(]", output: "false" },
      { input: "{[]}", output: "true" },
    ],
  },
  {
    title: "Longest Common Prefix",
    statement: "Given a list of strings, return the longest common prefix.",
    difficulty: "Hard",
    tags: ["string", "trie"],
    samples: [{ input: "3\nflower flow flight", output: "fl" }],
    hiddenTests: [
      { input: "3\ndog racecar car", output: " " },
      { input: "2\ninterview internet", output: "inter" },
    ],
  },
  {
    title: "Binary Search",
    statement: "Given a sorted array and target, return target index else -1.",
    difficulty: "Easy",
    tags: ["array", "binary-search"],
    samples: [{ input: "5\n1 3 5 7 9\n7", output: "3" }],
    hiddenTests: [
      { input: "4\n2 4 6 8\n5", output: "-1" },
      { input: "1\n10\n10", output: "0" },
    ],
  },
  {
    title: "Maximum Subarray",
    statement: "Find the contiguous subarray with the largest sum and print the sum.",
    difficulty: "Medium",
    tags: ["array", "dp", "kadane"],
    samples: [{ input: "9\n-2 1 -3 4 -1 2 1 -5 4", output: "6" }],
    hiddenTests: [
      { input: "5\n1 2 3 4 5", output: "15" },
      { input: "4\n-1 -2 -3 -4", output: "-1" },
    ],
  },
  {
    title: "Climbing Stairs",
    statement: "Given n steps, print number of distinct ways to reach the top using 1 or 2 steps.",
    difficulty: "Easy",
    tags: ["dp", "math"],
    samples: [{ input: "5", output: "8" }],
    hiddenTests: [
      { input: "1", output: "1" },
      { input: "10", output: "89" },
    ],
  },
  {
    title: "Merge Intervals",
    statement: "Given intervals, merge all overlapping intervals and print merged intervals count.",
    difficulty: "Medium",
    tags: ["array", "sorting", "intervals"],
    samples: [{ input: "4\n1 3\n2 6\n8 10\n15 18", output: "3" }],
    hiddenTests: [
      { input: "2\n1 4\n4 5", output: "1" },
      { input: "3\n1 2\n3 4\n5 6", output: "3" },
    ],
  },
  {
    title: "Product of Array Except Self",
    statement: "Given integer array nums, return array output where output[i] is product of all nums except nums[i].",
    difficulty: "Medium",
    tags: ["array", "prefix-suffix"],
    samples: [{ input: "4\n1 2 3 4", output: "24 12 8 6" }],
    hiddenTests: [
      { input: "5\n-1 1 0 -3 3", output: "0 0 9 0 0" },
      { input: "2\n2 3", output: "3 2" },
    ],
  },
  {
    title: "Group Anagrams",
    statement: "Given list of strings, group anagrams and print number of groups.",
    difficulty: "Medium",
    tags: ["string", "hashmap", "sorting"],
    samples: [{ input: "6\neat tea tan ate nat bat", output: "3" }],
    hiddenTests: [
      { input: "1\na", output: "1" },
      { input: "2\nab ba", output: "1" },
    ],
  },
  {
    title: "Container With Most Water",
    statement: "Given heights array, return max water container area.",
    difficulty: "Medium",
    tags: ["array", "two-pointers", "greedy"],
    samples: [{ input: "9\n1 8 6 2 5 4 8 3 7", output: "49" }],
    hiddenTests: [
      { input: "2\n1 1", output: "1" },
      { input: "5\n4 3 2 1 4", output: "16" },
    ],
  },
  {
    title: "Top K Frequent Elements",
    statement: "Given integer array nums and integer k, return k most frequent elements in any order.",
    difficulty: "Medium",
    tags: ["array", "heap", "hashmap"],
    samples: [{ input: "6\n1 1 1 2 2 3\n2", output: "1 2" }],
    hiddenTests: [
      { input: "1\n1\n1", output: "1" },
      { input: "8\n4 4 4 6 6 7 7 7\n1", output: "4 7" },
    ],
  },
  {
    title: "Coin Change",
    statement: "Given coins and amount, return fewest number of coins needed to make amount else -1.",
    difficulty: "Hard",
    tags: ["dp", "knapsack"],
    samples: [{ input: "3\n1 2 5\n11", output: "3" }],
    hiddenTests: [
      { input: "1\n2\n3", output: "-1" },
      { input: "2\n1 3\n0", output: "0" },
    ],
  },
  {
    title: "Word Ladder Length",
    statement: "Given beginWord, endWord, and word list, return shortest transformation sequence length.",
    difficulty: "Hard",
    tags: ["graph", "bfs", "string"],
    samples: [{ input: "hit\ncog\n6\nhot dot dog lot log cog", output: "5" }],
    hiddenTests: [
      { input: "hit\ncog\n5\nhot dot dog lot log", output: "0" },
      { input: "a\nc\n3\na b c", output: "2" },
    ],
  },
  {
    title: "Number of Islands",
    statement: "Given a grid of 0s and 1s, count number of islands.",
    difficulty: "Medium",
    tags: ["graph", "dfs", "matrix"],
    samples: [{ input: "4 5\n11110\n11010\n11000\n00000", output: "1" }],
    hiddenTests: [
      { input: "4 5\n11000\n11000\n00100\n00011", output: "3" },
      { input: "1 1\n0", output: "0" },
    ],
  },
  {
    title: "Kth Largest Element",
    statement: "Given array nums and integer k, return kth largest element.",
    difficulty: "Medium",
    tags: ["array", "heap", "quickselect"],
    samples: [{ input: "6\n3 2 1 5 6 4\n2", output: "5" }],
    hiddenTests: [
      { input: "9\n3 2 3 1 2 4 5 5 6\n4", output: "4" },
      { input: "1\n7\n1", output: "7" },
    ],
  },
  {
    title: "LRU Cache Design",
    statement: "Design an LRU cache supporting get and put in O(1) average time.",
    difficulty: "Hard",
    tags: ["design", "hashmap", "linked-list"],
    samples: [{ input: "2\nput 1 1\nput 2 2\nget 1\nput 3 3\nget 2", output: "1 -1" }],
    hiddenTests: [
      { input: "1\nput 2 1\nget 2\nput 3 2\nget 2\nget 3", output: "1 -1 2" },
      { input: "2\nget 2", output: "-1" },
    ],
  },
];

async function runSeed() {
  await connectMongo();
  await ensureProblemIndex();

  const passwordHash = await bcrypt.hash(env.adminPassword, 10);
  const admin = await User.findOneAndUpdate(
    { email: env.adminEmail },
    { name: env.adminName, email: env.adminEmail, passwordHash, role: "ADMIN" },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  await Problem.deleteMany({});
  const created = await Problem.insertMany(sampleProblems.map((p) => ({ ...p, createdBy: admin._id })));

  for (const problem of created) {
    await indexProblem(problem);
  }

  // eslint-disable-next-line no-console
  console.log("Seed complete");
  // eslint-disable-next-line no-console
  console.log(`Admin: ${env.adminEmail} / ${env.adminPassword}`);
  process.exit(0);
}

runSeed().catch((error) => {
  // eslint-disable-next-line no-console
  console.error("Seed failed", error);
  process.exit(1);
});
