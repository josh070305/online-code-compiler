const redis = require("../config/redis");

async function publishEvent(type, userId, payload) {
  if (!userId) return;
  await redis.publish(
    "worker.events",
    JSON.stringify({
      type,
      userId: userId.toString(),
      payload,
    })
  );
}

module.exports = { publishEvent };
