const mongoose = require("mongoose");
const env = require("./env");

async function connectMongo() {
  await mongoose.connect(env.mongoUri, {
    autoIndex: true,
  });
}

module.exports = { connectMongo };
