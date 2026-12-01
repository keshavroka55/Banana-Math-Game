import jwt from "jsonwebtoken";
import prisma from "../../prisma.js";
import { config } from "../../config/config.js";
import { AppError } from "../../utils/AppError.js";
import { EVENTS } from "./versus.constants.js";
import * as versus from "./versus.service.js";

export function registerVersusSocket(io) {
    versus.setSocketServer(io);

    // Runs for every new connection BEFORE it is accepted (same token as the REST API).
    io.use(async (socket, next) => {
        const token = socket.handshake.auth?.token;
        if (!token) return next(new Error("UNAUTHORIZED"));
        try {
            const payload = jwt.verify(token, config.ACCESS_TOKEN_SECRET);
            const user = await prisma.user.findUnique({
                where: { id: payload.id },
                select: { id: true, name: true, isActive: true },
            });
            if (!user || !user.isActive) return next(new Error("UNAUTHORIZED"));
            socket.data.user = { id: user.id, name: user.name };
            next();
        } catch (err) {
            // The client refreshes its token on "TOKEN_EXPIRED" and reconnects.
            next(new Error(err.name === "TokenExpiredError" ? "TOKEN_EXPIRED" : "UNAUTHORIZED"));
        }
    });

    io.on("connection", (socket) => {
        const user = socket.data.user;
        versus.handleConnect(socket); // back into a running match after a refresh

        // Run a handler, answer with { ok: true, ... } or { ok: false, message }.
        const on = (event, handler) =>
            socket.on(event, async (payload, ack) => {
                const reply = typeof ack === "function" ? ack : () => {};
                try {
                    reply({ ok: true, ...(await handler(payload)) });
                } catch (err) {
                    const known = err instanceof AppError;
                    if (!known) console.error(`Socket event ${event} failed:`, err);
                    reply({ ok: false, message: known ? err.message : "Something went wrong." });
                }
            });

        on(EVENTS.QUEUE_JOIN, () => versus.joinQueue(user, socket));
        on(EVENTS.QUEUE_LEAVE, () => versus.leaveLobby(user.id));
        on(EVENTS.ROOM_CREATE, () => versus.createRoom(user, socket));
        on(EVENTS.ROOM_JOIN, (payload) => versus.joinRoom(user, socket, payload?.code));
        on(EVENTS.ROOM_LEAVE, () => versus.leaveLobby(user.id));
        on(EVENTS.MATCH_ANSWER, (payload) => versus.submitAnswer(user.id, payload));
        on(EVENTS.MATCH_LEAVE, () => versus.leaveMatch(user.id));

        socket.on("disconnect", () => versus.handleDisconnect(socket));
    });
}