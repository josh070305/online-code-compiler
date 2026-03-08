const dotenv = require("dotenv");

dotenv.config();

const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || "development",
  mongoUri: process.env.MONGO_URI || "mongodb://localhost:27017/online_compiler",
  redisUrl: process.env.REDIS_URL || "redis://localhost:6379",
  elasticUrl: process.env.ELASTIC_URL || "http://localhost:9200",
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || "access-secret-change-me",
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || "refresh-secret-change-me",
  accessTokenExpiresIn: process.env.ACCESS_TOKEN_EXPIRES_IN || "15m",
  refreshTokenExpiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN || "7d",
  clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  cookieSecure: process.env.COOKIE_SECURE === "true",
  adminEmail: process.env.ADMIN_EMAIL || "admin@example.com",
  adminPassword: process.env.ADMIN_PASSWORD || "Admin@123",
  adminName: process.env.ADMIN_NAME || "Admin",
  redisEnabled: (process.env.REDIS_ENABLED || "true") === "true",
  elasticEnabled: (process.env.ELASTIC_ENABLED || "true") === "true",
  localNodeCmd: process.env.LOCAL_NODE_CMD || "node",
  localPythonCmd: process.env.LOCAL_PYTHON_CMD || "python",
  localCppCmd: process.env.LOCAL_CPP_CMD || "g++",
};

env.clientOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

module.exports = env;
