const mongoose = require("mongoose");

const testCaseSchema = new mongoose.Schema(
  {
    input: String,
    output: String,
  },
  { _id: false }
);

const problemSchema = new mongoose.Schema(
  {
    title: String,
    statement: String,
    difficulty: String,
    tags: [String],
    samples: [testCaseSchema],
    hiddenTests: [testCaseSchema],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Problem", problemSchema);
