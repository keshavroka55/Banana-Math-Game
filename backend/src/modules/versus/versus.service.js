import { randomInt, randomUUID } from "node:crypto";
import prisma from "../../prisma.js";
import { AppError } from "../../utils/AppError.js";
import { getPuzzle } from "../../services/banana.service.js";
import { generateOptions } from "../game/answerOptions.js";
import {
    EVENTS, WIN_STEPS, ROUND_MS, BETWEEN_ROUNDS_MS, END_DELAY_MS, COUNTDOWN_SECONDS,
    RECONNECT_GRACE_MS, ROOM_CODE_LENGTH, ROOM_CODE_ALPHABET,
} from "./versus.constants.js";

/**
 * The server is the only place that knows the solution, the score, the rope
 * position and the winner. Browsers only send answers and display what we send.
 *
 * Rope position: positive = Player A's side, negative = Player B's side.
 * Node runs this on ONE thread, so two answers can never be processed at the
 * same moment: whichever message the server handles first is the faster one.
 */

let io = null;
export const setSocketServer = (server) => { io = server; };

// ── Live state (in memory; only FINISHED matches go to the database) ──
const queue = [];            // waiting for a random opponent: { userId, name, socketId }
const rooms = new Map();     // private rooms: code -> { code, host }
const matches = new Map();   // running matches: matchId -> match
const userMatch = new Map(); // userId -> matchId (one match per user)

const other = (side) => (side === "A" ? "B" : "A");
const socketOf = (socketId) => io.sockets.sockets.get(socketId);
const matchOf = (userId) => matches.get(userMatch.get(userId));
const sideOf = (match, userId) => ["A", "B"].find((s) => match.players[s].userId === userId) ?? null;
const publicPlayer = (match, side) => ({ id: match.players[side].userId, name: match.players[side].name, side });

// What the browser may know about a question. The solution is NOT included.
const questionPayload = (match, durationMs) => ({
    matchId: match.id,
    questionId: match.question.id,
    imageUrl: match.question.imageUrl,
    options: match.question.options,
    round: match.round,
    durationMs,
});

// Everything a player needs to rebuild the screen after a reconnect.
function syncPayload(match, side) {
    const q = match.question;
    const playing = match.phase === "playing" && q;
    const mine = playing ? q.answers[side] : null;
    return {
        matchId: match.id,
        winSteps: WIN_STEPS,
        you: publicPlayer(match, side),
        opponent: publicPlayer(match, other(side)),
        ropePosition: match.ropePosition,
        scores: { ...match.scores },
        question: playing ? questionPayload(match, Math.max(ROUND_MS - (Date.now() - q.startedAt), 0)) : null,
        myAnswer: mine !== null ? { option: mine, correct: mine === q.solution } : null,
    };
}

// ═══ LOBBY: random queue and private rooms ═══
const assertFree = (userId) => {
    if (userMatch.has(userId)) throw new AppError(409, "You are already in a match.");
};

export function leaveLobby(userId) {
    const index = queue.findIndex((p) => p.userId === userId);
    if (index !== -1) queue.splice(index, 1);
    for (const [code, room] of rooms) if (room.host.userId === userId) rooms.delete(code);
}

export function joinQueue(user, socket) {
    assertFree(user.id);
    leaveLobby(user.id);

    let opponent = queue.shift();
    while (opponent && !socketOf(opponent.socketId)) opponent = queue.shift(); // skip dead sockets

    const me = { userId: user.id, name: user.name, socketId: socket.id };
    if (!opponent) {
        queue.push(me);
        socket.emit(EVENTS.QUEUE_WAITING);
    } else {
        // setImmediate: the acknowledgement reaches the browser BEFORE "match:found".
        setImmediate(() => startMatch(opponent, me));
    }
}

function generateRoomCode() {
    let code;
    do {
        code = Array.from({ length: ROOM_CODE_LENGTH }, () => ROOM_CODE_ALPHABET[randomInt(ROOM_CODE_ALPHABET.length)]).join("");
    } while (rooms.has(code));
    return code;
}

export function createRoom(user, socket) {
    assertFree(user.id);
    leaveLobby(user.id);
    const code = generateRoomCode();
    rooms.set(code, { code, host: { userId: user.id, name: user.name, socketId: socket.id } });
    socket.emit(EVENTS.ROOM_WAITING, { code });
    return { code };
}

export function joinRoom(user, socket, rawCode) {
    assertFree(user.id);
    const code = String(rawCode ?? "").toUpperCase().trim();
    const room = rooms.get(code);
    if (!room || !socketOf(room.host.socketId)) throw new AppError(404, "That room does not exist anymore.");
    if (room.host.userId === user.id) throw new AppError(400, "You cannot join your own room.");

    leaveLobby(user.id);
    rooms.delete(code);
    const me = { userId: user.id, name: user.name, socketId: socket.id };
    setImmediate(() => startMatch(room.host, me));
}

// ═══ MATCH LIFE CYCLE: countdown -> (round -> pause)* -> end ═══
function startMatch(first, second) {
    const [a, b] = Math.random() < 0.5 ? [first, second] : [second, first]; // random sides

    const match = {
        id: randomUUID(),
        players: { A: { ...a, online: true }, B: { ...b, online: true } },
        ropePosition: 0,
        scores: { A: 0, B: 0 },   // correct answers
        round: 0,
        phase: "countdown",       // countdown | playing | between | ended
        question: null,           // { id, imageUrl, solution, options, startedAt, answers: { A, B } }
        nextPuzzle: getPuzzle().catch(() => null), // fetched early so rounds start instantly
        timers: {},               // every setTimeout of this match (cleared when it ends)
        startedAt: new Date(),
    };
    matches.set(match.id, match);

    for (const side of ["A", "B"]) {
        const { userId, socketId } = match.players[side];
        userMatch.set(userId, match.id);
        socketOf(socketId)?.join(match.id); // one Socket.IO room per match
        io.to(socketId).emit(EVENTS.MATCH_FOUND, {
            matchId: match.id,
            winSteps: WIN_STEPS,
            you: publicPlayer(match, side),
            opponent: publicPlayer(match, other(side)),
            ropePosition: 0,
            scores: { A: 0, B: 0 },
        });
    }
    runCountdown(match, COUNTDOWN_SECONDS);
}

function runCountdown(match, seconds) {
    io.to(match.id).emit(EVENTS.MATCH_COUNTDOWN, { seconds }); // 3, 2, 1, 0 (= "PULL!")
    match.timers.next = setTimeout(
        () => (seconds > 0 ? runCountdown(match, seconds - 1) : startRound(match)),
        seconds > 0 ? 1000 : 600,
    );
}

async function startRound(match) {
    if (match.phase === "ended") return;

    let puzzle;
    try {
        puzzle = (await match.nextPuzzle) ?? (await getPuzzle());
    } catch (err) {
        console.error("Versus: no puzzle available:", err.message);
        return abortMatch(match);
    }
    match.nextPuzzle = getPuzzle().catch(() => null); // prefetch the next one
    if (match.phase === "ended") return;              // somebody left while loading

    match.round += 1;
    match.phase = "playing";
    match.question = {
        id: randomUUID(),
        imageUrl: puzzle.imageUrl,
        solution: puzzle.solution,
        options: generateOptions(puzzle.solution),
        startedAt: Date.now(),
        answers: { A: null, B: null }, // each player may answer ONCE per puzzle
    };

    io.to(match.id).emit(EVENTS.MATCH_QUESTION, questionPayload(match, ROUND_MS));
    match.timers.round = setTimeout(() => finishRound(match, "timeout", null), ROUND_MS);
}

/**
 * A player answers.
 *  - correct -> round over, rope moves one step towards this player
 *  - wrong   -> this player is locked out; if both are wrong the round ends
 */
export function submitAnswer(userId, { matchId, questionId, answer } = {}) {
    const match = matches.get(matchId);
    const side = match && sideOf(match, userId);
    if (!side) throw new AppError(404, "Match not found.");

    // Too late (opponent was faster / time ran out): not an error; "match:round" tells the story.
    const q = match.question;
    if (match.phase !== "playing" || !q || q.id !== questionId) return { late: true };

    const chosen = Number(answer);
    if (answer === null || answer === "" || !Number.isInteger(chosen) || !q.options.includes(chosen)) {
        throw new AppError(400, "Answer is not one of the options.");
    }
    if (q.answers[side] !== null) throw new AppError(409, "You already answered this puzzle.");

    q.answers[side] = chosen;
    const correct = chosen === q.solution;

    if (correct) finishRound(match, "correct", side);
    else if (q.answers[other(side)] !== null) finishRound(match, "both_wrong", null);

    return { correct };
}

function finishRound(match, reason, winnerSide) {
    if (match.phase !== "playing") return; // timer and answer can arrive together
    clearTimeout(match.timers.round);
    match.phase = "between";

    if (winnerSide) {
        match.ropePosition += winnerSide === "A" ? 1 : -1;
        match.scores[winnerSide] += 1;
    }

    io.to(match.id).emit(EVENTS.MATCH_ROUND, {
        questionId: match.question.id,
        round: match.round,
        correctAnswer: match.question.solution, // revealed only now
        winnerSide,
        reason, // correct | timeout | both_wrong
        ropePosition: match.ropePosition,
        scores: { ...match.scores },
    });

    if (Math.abs(match.ropePosition) >= WIN_STEPS) {
        match.timers.next = setTimeout(() => endMatch(match, winnerSide, "score"), END_DELAY_MS);
    } else {
        match.timers.next = setTimeout(() => startRound(match), BETWEEN_ROUNDS_MS);
    }
}

// Remove from memory at once, so both players can start a new match immediately.
function forget(match) {
    match.phase = "ended";
    Object.values(match.timers).forEach(clearTimeout);
    matches.delete(match.id);
    for (const side of ["A", "B"]) {
        if (userMatch.get(match.players[side].userId) === match.id) userMatch.delete(match.players[side].userId);
    }
}

// Save in PostgreSQL FIRST, then tell both players.
async function endMatch(match, winnerSide, reason) {
    if (match.phase === "ended") return;
    forget(match);

    try {
        await prisma.match.create({
            data: {
                playerAId: match.players.A.userId,
                playerBId: match.players.B.userId,
                winnerId: winnerSide ? match.players[winnerSide].userId : null,
                scoreA: match.scores.A,
                scoreB: match.scores.B,
                finalRope: match.ropePosition,
                rounds: match.round,
                endReason: reason, // "score" or "forfeit"
                startedAt: match.startedAt,
            },
        });
    } catch (err) {
        console.error("Versus: could not save the match:", err.message); // players still get the result
    }

    io.to(match.id).emit(EVENTS.MATCH_END, {
        matchId: match.id,
        winnerSide,
        ropePosition: match.ropePosition,
        scores: { ...match.scores },
        reason,
    });
    io.in(match.id).socketsLeave(match.id);
}

// Nobody wins, nothing is saved (e.g. both players disconnected).
function abortMatch(match) {
    forget(match);
    io.in(match.id).socketsLeave(match.id);
}

// "Leave match" button counts as a loss.
export function leaveMatch(userId) {
    const match = matchOf(userId);
    if (!match) return;
    const side = sideOf(match, userId);
    socketOf(match.players[side].socketId)?.leave(match.id); // the leaver does not need "match:end"
    endMatch(match, other(side), "forfeit");
}

// ═══ CONNECTION EVENTS ═══
// If this user is in a running match, put them back into it (page refresh, new tab).
export function handleConnect(socket) {
    const userId = socket.data.user.id;
    const match = matchOf(userId);
    if (!match) return;

    const side = sideOf(match, userId);
    const player = match.players[side];
    if (player.socketId !== socket.id) socketOf(player.socketId)?.leave(match.id); // old tab gives way

    player.socketId = socket.id;
    player.online = true;
    clearTimeout(match.timers[`grace${side}`]);

    socket.join(match.id);
    socket.emit(EVENTS.MATCH_SYNC, syncPayload(match, side));
    socket.to(match.id).emit(EVENTS.MATCH_OPPONENT, { connected: true });
}

export function handleDisconnect(socket) {
    const index = queue.findIndex((p) => p.socketId === socket.id);
    if (index !== -1) queue.splice(index, 1);
    for (const [code, room] of rooms) if (room.host.socketId === socket.id) rooms.delete(code);

    const match = matchOf(socket.data.user.id);
    if (!match) return;
    const side = sideOf(match, socket.data.user.id);
    if (match.players[side].socketId !== socket.id) return; // a newer connection took over

    // A few seconds to come back before the player forfeits.
    match.players[side].online = false;
    io.to(match.id).emit(EVENTS.MATCH_OPPONENT, { connected: false });
    match.timers[`grace${side}`] = setTimeout(() => {
        if (match.players[other(side)].online) endMatch(match, other(side), "forfeit");
        else abortMatch(match); // both are gone
    }, RECONNECT_GRACE_MS);
}

// ═══ SAVED RESULTS (REST) ═══
export async function getMatchHistory(userId) {
    const rows = await prisma.match.findMany({
        where: { OR: [{ playerAId: userId }, { playerBId: userId }] },
        orderBy: { endedAt: "desc" },
        take: 20,
        include: { playerA: { select: { name: true } }, playerB: { select: { name: true } } },
    });

    return rows.map((m) => {
        const iAmA = m.playerAId === userId;
        return {
            id: m.id,
            opponentName: iAmA ? m.playerB.name : m.playerA.name,
            result: m.winnerId === userId ? "won" : "lost",
            myScore: iAmA ? m.scoreA : m.scoreB,
            opponentScore: iAmA ? m.scoreB : m.scoreA,
            endReason: m.endReason,
            playedAt: m.endedAt,
        };
    });
}