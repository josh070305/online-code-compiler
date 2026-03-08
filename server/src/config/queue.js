const { Queue } = require("bullmq");
const redis = require("./redis");
const env = require("./env");

function createMockQueue() {
  return {
    add: async () => {},
  };
}

const useMock = process.env.NODE_ENV === "test" || !env.redisEnabled;
const runQueue = useMock ? createMockQueue() : new Queue("runQueue", { connection: redis });
const submitQueue = useMock ? createMockQueue() : new Queue("submitQueue", { connection: redis });

module.exports = { runQueue, submitQueue };
