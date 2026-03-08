const mongoose = require("mongoose");

const runSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    language: { type: String, enum: ["js", "py", "cpp"], required: true },
    code: { type: String, required: true },
    stdin: { type: String, default: "" },
    status: { type: String, enum: ["queued", "running", "completed", "failed"], default: "queued" },
    stdout: { type: String, default: "" },
    stderr: { type: String, default: "" },
    exitCode: { type: Number, default: null },
    timeMs: { type: Number, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Run", runSchema);
