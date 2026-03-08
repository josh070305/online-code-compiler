const IORedis = require("ioredis");
const env = require("./env");

const redis = new IORedis(env.redisUrl, { maxRetriesPerRequest: null });

module.exports = redis;
