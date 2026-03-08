const http = require("http");
const app = require("./app");
const env = require("./config/env");
const { connectMongo } = require("./config/db");
const { ensureProblemIndex } = require("./config/elastic");
const { initSocket, startWorkerEventSubscriber } = require("./socket/io");

async function bootstrap() {
  await connectMongo();
  await ensureProblemIndex();
  await startWorkerEventSubscriber();

  const server = http.createServer(app);
  initSocket(server);
  server.listen(env.port, () => {
    // eslint-disable-next-line no-console
    console.log(`Server listening on port ${env.port}`);
  });
}

bootstrap().catch((error) => {
  // eslint-disable-next-line no-console
  console.error("Failed to start server", error);
  process.exit(1);
});
