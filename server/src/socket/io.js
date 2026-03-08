const { Server } = require("socket.io");
const IORedis = require("ioredis");
const env = require("../config/env");
const { verifyAccessToken } = require("../services/tokenService");

let io;
let subscriber;

function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: env.clientOrigins,
      credentials: true,
    },
  });

  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth && socket.handshake.auth.token;
      if (!token) return next(new Error("Unauthorized"));
      const payload = verifyAccessToken(token);
      socket.userId = payload.sub;
      return next();
    } catch (_error) {
      return next(new Error("Unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    socket.join(`user:${socket.userId}`);
  });
}

function emitToUser(userId, eventName, payload) {
  if (!io || !userId) return;
  io.to(`user:${userId.toString()}`).emit(eventName, payload);
}

async function startWorkerEventSubscriber() {
  if (!env.redisEnabled) return;
  subscriber = new IORedis(env.redisUrl, { maxRetriesPerRequest: null });
  await subscriber.subscribe("worker.events");

  subscriber.on("message", (_channel, message) => {
    try {
      const event = JSON.parse(message);
      if (event.type === "run.updated") {
        emitToUser(event.userId, "run:updated", event.payload);
      }
      if (event.type === "submission.updated") {
        emitToUser(event.userId, "submission:updated", event.payload);
      }
    } catch (_error) {
      // ignore malformed messages
    }
  });
}

module.exports = {
  initSocket,
  emitToUser,
  startWorkerEventSubscriber,
};
