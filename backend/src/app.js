import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import passport from "./config/passport.js";
import { config } from "./config/config.js";
import { connectRabbitMQ } from "./config/rabbitmq.js";

import authRoutes from "./modules/auth/auth.routes.js";
import gameRoutes from "./modules/game/game.routes.js";
import leaderboardRoutes from "./modules/leaderboard/leaderboard.routes.js";
import adminRoutes from "../src/modules/admin/admin.routes.js";

import versusRoutes from "./modules/versus/versus.routes.js";  


import { AppError } from "./utils/AppError.js";

import path from "node:path";
import { fileURLToPath } from "node:url";


const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
// Trust proxy (required for Nginx reverse proxy)
app.set("trust proxy", 1);


const CLIENT_DIR = path.resolve(__dirname, "..", "..", "client");
console.log("Serving client from:", CLIENT_DIR);

app.use(express.static(CLIENT_DIR));


app.use(express.json());
app.use(cookieParser());
app.use(passport.initialize());

app.use(cors({
    origin: config.CLIENT_URL,
    credentials: true,
}));

// Health check endpoint
app.get("/api/health", (req, res) => {
    res.status(200).json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use("/api/auth", authRoutes);

app.use("/api/games", gameRoutes);
app.use("/api/leaderboard", leaderboardRoutes);
app.use("/api/admin", adminRoutes);

app.use("/api/matches", versusRoutes);



// central Error handler. 
app.use((err, req, res, next) => {
    const known = err instanceof AppError || (err.status >= 400 && err.status < 500);
    if (!known) console.error("Unexpected error:", err);

    res.status(known ? err.status : 500).json({
        message: known ? err.message : "Something went wrong",
    });
});


connectRabbitMQ();

export default app;
