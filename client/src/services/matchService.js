import { request } from './api'
import { EVENTS } from '../constants/versus'
import { emitWithAck } from './socket'

// Thin wrappers so components never type an event name by hand.

// ── Socket.IO (real time) ─────────────────────────────────────────────────
export const joinQueue = () => emitWithAck(EVENTS.QUEUE_JOIN)
export const leaveQueue = () => emitWithAck(EVENTS.QUEUE_LEAVE)
export const createRoom = () => emitWithAck(EVENTS.ROOM_CREATE) // -> { ok, code }
export const joinRoom = (code) => emitWithAck(EVENTS.ROOM_JOIN, { code })
export const leaveRoom = () => emitWithAck(EVENTS.ROOM_LEAVE)
export const leaveMatch = () => emitWithAck(EVENTS.MATCH_LEAVE)

// The server compares the answer with the stored solution. The browser never knows it.
export const submitMatchAnswer = ({ matchId, questionId, answer }) =>
  emitWithAck(EVENTS.MATCH_ANSWER, { matchId, questionId, answer })

// ── REST (saved results) ──────────────────────────────────────────────────
// GET /api/matches/history (login required)
//   -> { matches: [{ id, opponentName, result: 'won'|'lost', myScore, opponentScore, endReason, playedAt }] }
export const getMatchHistory = async () => (await request('/api/matches/history')).matches
