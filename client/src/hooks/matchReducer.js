/**
 * matchReducer - the multiplayer STATE MACHINE as one pure function.
 *
 * Every message from the server (and every click) becomes an "action".
 * The reducer takes (old state, action) and returns the NEW state.
 * No sockets, no timers, no randomness in here, so it is easy to read and to test.
 *
 * phase:  lobby -> searching | waiting-room -> countdown -> playing -> finished
 *         (`lobby` is also where we land after leaving a match)
 *
 * The server owns the truth: ropePosition, scores and the winner are copied from
 * server messages. The reducer never calculates them.
 */
export const initialMatchState = {
  connection: 'connecting', // connecting | online | offline
  phase: 'lobby',
  error: '',

  roomCode: null,   // private room code while waiting for a friend
  matchId: null,
  winSteps: 3,
  me: null,         // { id, name, side: 'A' | 'B' }
  opponent: null,   // { id, name, side }
  opponentOnline: true,

  ropePosition: 0,  // -winSteps .. +winSteps (positive = Player A's side)
  scores: { A: 0, B: 0 },
  countdown: null,

  question: null,   // { questionId, imageUrl, options, round, durationMs }
  myAnswer: null,   // { option, correct }  correct stays null until the server replies
  roundResult: null, // { correctAnswer, winnerSide, reason }

  pull: { side: null, seq: 0 }, // the last rope pull; `seq` restarts the animation each time
  winnerSide: null,
  endReason: null,  // 'score' | 'forfeit'
}

// Fields that describe one running match. Used to start clean and to restore a snapshot.
const matchFieldsFrom = (payload, current) => ({
  matchId: payload.matchId,
  winSteps: payload.winSteps ?? current.winSteps,
  me: payload.you,
  opponent: payload.opponent,
  opponentOnline: true,
  ropePosition: payload.ropePosition ?? 0,
  scores: payload.scores ?? { A: 0, B: 0 },
})

export function matchReducer(state, action) {
  const { type, payload } = action

  switch (type) {
    // ── connection ──────────────────────────────────────────────────────
    case 'CONNECTED':
      return { ...state, connection: 'online', error: '' }
    case 'DISCONNECTED':
      return { ...state, connection: 'offline' }
    case 'CONNECT_FAILED':
      return { ...state, connection: 'offline', error: payload }

    // ── lobby ───────────────────────────────────────────────────────────
    case 'SEARCHING':
      return { ...state, phase: 'searching', roomCode: null, error: '' }
    case 'ROOM_OPEN':
      return { ...state, phase: 'waiting-room', roomCode: payload, error: '' }
    case 'BACK_TO_LOBBY':
      // Keep the connection info, forget everything about the last match.
      return { ...initialMatchState, connection: state.connection }
    case 'ERROR':
      return { ...state, error: payload }

    // ── match start ─────────────────────────────────────────────────────
    case 'MATCH_FOUND':
      return {
        ...initialMatchState,
        connection: state.connection,
        phase: 'countdown',
        countdown: 3,
        ...matchFieldsFrom(payload, state),
      }
    case 'COUNTDOWN':
      return { ...state, phase: 'countdown', countdown: payload.seconds }

    // ── a new puzzle for both players ───────────────────────────────────
    case 'QUESTION':
      return {
        ...state,
        phase: 'playing',
        countdown: null,
        question: payload,
        myAnswer: null,
        roundResult: null,
      }

    // I clicked an answer: remember it at once (the buttons lock), the verdict comes later.
    case 'ANSWER_SENT':
      return { ...state, myAnswer: { option: payload, correct: null } }
    case 'ANSWER_CHECKED':
      // Ignore a late reply that belongs to an old question or to a round that already ended.
      if (!state.question || state.question.questionId !== payload.questionId || state.roundResult) return state
      return { ...state, myAnswer: { ...state.myAnswer, correct: payload.correct } }
    case 'ANSWER_REJECTED':
      // e.g. the opponent was faster: unlock nothing, just forget my click.
      return state.roundResult ? state : { ...state, myAnswer: null }

    // The round is over. The server tells us where the rope is now.
    case 'ROUND_RESULT':
      return {
        ...state,
        ropePosition: payload.ropePosition,
        scores: payload.scores,
        roundResult: {
          correctAnswer: payload.correctAnswer,
          winnerSide: payload.winnerSide,
          reason: payload.reason,
        },
        pull: payload.winnerSide ? { side: payload.winnerSide, seq: state.pull.seq + 1 } : state.pull,
      }

    // ── match over ──────────────────────────────────────────────────────
    case 'MATCH_END':
      return {
        ...state,
        phase: 'finished',
        ropePosition: payload.ropePosition ?? state.ropePosition,
        scores: payload.scores ?? state.scores,
        winnerSide: payload.winnerSide,
        endReason: payload.reason,
      }

    case 'OPPONENT_STATUS':
      return { ...state, opponentOnline: payload.connected }

    // After a reconnect the server sends the full picture: rebuild the screen from it.
    case 'SYNC':
      return {
        ...state,
        ...matchFieldsFrom(payload, state),
        phase: payload.question ? 'playing' : 'countdown',
        question: payload.question ?? null,
        myAnswer: payload.myAnswer ?? null,
        roundResult: null,
        error: '',
      }

    default:
      return state
  }
}
