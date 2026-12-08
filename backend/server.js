import http from "node:http";
import app from "./src/app.js";
import { env } from "./src/config/env.js";
import { initSocket } from "./src/sockets/index.js";

const httpServer = http.createServer(app);
initSocket(httpServer);

httpServer.listen(env.PORT, () => {
  console.log(`Server listening on port ${env.PORT}`);
});
