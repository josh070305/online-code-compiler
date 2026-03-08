const IORedis = require("ioredis");
const env = require("./env");

let redis;
if (process.env.NODE_ENV === "test" || !env.redisEnabled) {
  redis = {
    on: () => {},
    quit: async () => {},
  };
} else {
  redis = new IORedis(env.redisUrl, {
    maxRetriesPerRequest: null,
  });
}

module.exports = redis;
