const mongoose = require("mongoose");

const submissionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    problemId: { type: mongoose.Schema.Types.ObjectId, ref: "Problem", required: true },
    language: { type: String, enum: ["js", "py", "cpp"], required: true },
    code: { type: String, required: true },
    status: { type: String, enum: ["queued", "running", "completed", "failed"], default: "queued" },
    verdict: {
      type: String,
      enum: ["Accepted", "Wrong Answer", "TLE", "Runtime Error", "Compile Error"],
      default: "Runtime Error",
    },
    passedCount: { type: Number, default: 0 },
    totalCount: { type: Number, default: 0 },
    errorSummary: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Submission", submissionSchema);
