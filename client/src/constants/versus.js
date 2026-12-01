/**
 * versus.js - the CONTRACT between the React client and the Socket.IO server.
 *
 * Every real-time message has a name. Both sides must use exactly these names,
 * so they live in one file (the backend gets the same list).
 *
 * ROPE POSITION (decided by the server, only displayed here):
 *   an integer from -WIN_STEPS to +WIN_STEPS
 *   positive  -> rope is on Player A's side (A is winning)
 *   negative  -> rope is on Player B's side (B is winning)
 *   0         -> centre
 * A correct answer moves the rope ONE step towards the player who answered.
 * Reaching +WIN_STEPS (A) or -WIN_STEPS (B) ends the match.
 */
export const WIN_STEPS = 3

export const SIDE_A = 'A' // always drawn on the left
export const SIDE_B = 'B' // always drawn on the right

export const EVENTS = {
  // ── client -> server (each one is answered with an acknowledgement) ──
  QUEUE_JOIN: 'queue:join',       // look for a random opponent
  QUEUE_LEAVE: 'queue:leave',     // stop looking
  ROOM_CREATE: 'room:create',     // private room -> ack { ok, code }
  ROOM_JOIN: 'room:join',         // { code } -> ack { ok }
  ROOM_LEAVE: 'room:leave',       // close my private room before an opponent arrived
  MATCH_ANSWER: 'match:answer',   // { matchId, questionId, answer } -> ack { ok, correct }
  MATCH_LEAVE: 'match:leave',     // forfeit the running match

  // ── server -> client (pushed whenever something happens) ──
  QUEUE_WAITING: 'queue:waiting', // you are in the queue
  ROOM_WAITING: 'room:waiting',   // { code } your private room is open
  MATCH_FOUND: 'match:found',     // { matchId, winSteps, you, opponent, ropePosition }
  MATCH_COUNTDOWN: 'match:countdown', // { seconds }  3, 2, 1
  MATCH_QUESTION: 'match:question',   // { matchId, questionId, imageUrl, options, round, durationMs }
  MATCH_ROUND: 'match:round',     // { questionId, correctAnswer, winnerSide, reason, ropePosition, scores }
  MATCH_END: 'match:end',         // { matchId, winnerSide, ropePosition, scores, reason }
  MATCH_OPPONENT: 'match:opponent', // { connected }
  MATCH_SYNC: 'match:sync',       // full snapshot after a reconnect
}

// Why a round finished without moving the rope (shown to the players).
export const ROUND_REASONS = {
  correct: 'correct',
  timeout: 'timeout',
  bothWrong: 'both_wrong',
}
