const dotenv = require("dotenv");

dotenv.config();

module.exports = {
  mongoUri: process.env.MONGO_URI || "mongodb://localhost:27017/online_compiler",
  redisUrl: process.env.REDIS_URL || "redis://localhost:6379",
  executorMode: process.env.EXECUTOR_MODE || "docker",
  timeoutMs: Number(process.env.RUN_TIMEOUT_MS || 3000),
  memory: process.env.RUN_MEMORY || "256m",
  cpus: process.env.RUN_CPUS || "0.5",
  localNodeCmd: process.env.LOCAL_NODE_CMD || "node",
  localPythonCmd: process.env.LOCAL_PYTHON_CMD || "python",
  localCppCmd: process.env.LOCAL_CPP_CMD || "g++",
};
