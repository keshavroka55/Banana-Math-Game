export const WIN_STEPS = 3;               // rope goes -3..+3; reaching either end wins
export const ROUND_MS = 15_000;           // time to answer one puzzle
export const BETWEEN_ROUNDS_MS = 2_200;   // pause that shows the round result
export const END_DELAY_MS = 900;          // lets the last pull animate before "match:end"
export const COUNTDOWN_SECONDS = 3;
export const RECONNECT_GRACE_MS = 15_000; // a disconnected player has this long to return

export const ROOM_CODE_LENGTH = 6;
export const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O, 1/I

// Must be identical to client/src/constants/versus.js
export const EVENTS = {
    QUEUE_JOIN: "queue:join", QUEUE_LEAVE: "queue:leave",
    ROOM_CREATE: "room:create", ROOM_JOIN: "room:join", ROOM_LEAVE: "room:leave",
    MATCH_ANSWER: "match:answer", MATCH_LEAVE: "match:leave",
    QUEUE_WAITING: "queue:waiting", ROOM_WAITING: "room:waiting",
    MATCH_FOUND: "match:found", MATCH_COUNTDOWN: "match:countdown",
    MATCH_QUESTION: "match:question", MATCH_ROUND: "match:round",
    MATCH_END: "match:end", MATCH_OPPONENT: "match:opponent", MATCH_SYNC: "match:sync",
};