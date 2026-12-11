import http from "node:http";
import app from "./app.js";
import { env } from "./config/env.js";
import { startJobs, stopJobs } from "./jobs/workers.js";
import { initSocket } from "./sockets/index.js";

const httpServer = http.createServer(app);
initSocket(httpServer);

httpServer.listen(env.PORT, () => {
  console.log(`Server listening on port ${env.PORT}`);
});

startJobs().catch((error) => {
  console.error("Failed to start BullMQ background jobs (is Redis running?):", error.message);
});

async function shutdown() {
  await stopJobs();
  httpServer.close(() => process.exit(0));
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
