import http from "node:http";
import { Server } from "socket.io";
import app from "./src/app.js";
import { config } from "./src/config/config.js";
import { registerVersusSocket } from "./src/modules/versus/versus.socket.js";

const httpServer = http.createServer(app);

const io = new Server(httpServer, {
    cors: { origin: config.CLIENT_URL, credentials: true },
});
registerVersusSocket(io);

httpServer.listen(config.PORT, () => {
    console.log(`Server running on port ${config.PORT}`);
});