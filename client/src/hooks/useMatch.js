import { useCallback, useEffect, useReducer, useRef } from 'react'
import { EVENTS } from '../constants/versus'
import * as matchService from '../services/matchService'
import { getSocket } from '../services/socket'
import { initialMatchState, matchReducer } from './matchReducer'

/**
 * useMatch - connects the Socket.IO events to the reducer.
 *
 * EVENT-DRIVEN FLOW:
 *   server pushes "match:round"   -> listener below -> dispatch ROUND_RESULT -> screen updates
 *   player clicks an answer       -> handleAnswer   -> socket emit -> server replies
 *
 * The hook lives as long as the Versus page is open: it connects on mount and
 * disconnects on unmount (the server then runs its "player left" rules).
 */
export function useMatch() {
  const [state, dispatch] = useReducer(matchReducer, initialMatchState)

  // Always-fresh copy of the state for event handlers that must not re-subscribe on every change.
  const stateRef = useRef(state)
  useEffect(() => {
    stateRef.current = state
  }, [state])

  // ── subscribe to every server event once ─────────────────────────────
  useEffect(() => {
    const socket = getSocket()

    // One line per event: server event name -> reducer action.
    const listeners = {
      [EVENTS.QUEUE_WAITING]: () => dispatch({ type: 'SEARCHING' }),
      [EVENTS.ROOM_WAITING]: ({ code }) => dispatch({ type: 'ROOM_OPEN', payload: code }),
      [EVENTS.MATCH_FOUND]: (payload) => dispatch({ type: 'MATCH_FOUND', payload }),
      [EVENTS.MATCH_COUNTDOWN]: (payload) => dispatch({ type: 'COUNTDOWN', payload }),
      [EVENTS.MATCH_QUESTION]: (payload) => dispatch({ type: 'QUESTION', payload }),
      [EVENTS.MATCH_ROUND]: (payload) => dispatch({ type: 'ROUND_RESULT', payload }),
      [EVENTS.MATCH_END]: (payload) => dispatch({ type: 'MATCH_END', payload }),
      [EVENTS.MATCH_OPPONENT]: (payload) => dispatch({ type: 'OPPONENT_STATUS', payload }),
      [EVENTS.MATCH_SYNC]: (payload) => dispatch({ type: 'SYNC', payload }),
      connect: () => dispatch({ type: 'CONNECTED' }),
      disconnect: () => dispatch({ type: 'DISCONNECTED' }),
      connect_error: (error) => {
        // TOKEN_EXPIRED is handled silently in socket.js (refresh + retry).
        if (error.message !== 'TOKEN_EXPIRED') {
          dispatch({ type: 'CONNECT_FAILED', payload: 'Cannot reach the game server. Retrying...' })
        }
      },
    }

    Object.entries(listeners).forEach(([event, handler]) => socket.on(event, handler))
    socket.connect()

    return () => {
      Object.entries(listeners).forEach(([event, handler]) => socket.off(event, handler))
      socket.disconnect()
    }
  }, [])

  // ── actions the player can trigger (all are "click" events) ──────────
  // Each one asks the server and shows the server's error message if it refuses.
  const run = useCallback(async (action) => {
    try {
      return await action()
    } catch (error) {
      dispatch({ type: 'ERROR', payload: error.message })
      return null
    }
  }, [])

  const handleFindMatch = useCallback(async () => {
    dispatch({ type: 'ERROR', payload: '' })
    if (await run(matchService.joinQueue)) dispatch({ type: 'SEARCHING' })
  }, [run])

  const handleCancelSearch = useCallback(async () => {
    await run(matchService.leaveQueue)
    dispatch({ type: 'BACK_TO_LOBBY' })
  }, [run])

  const handleCreateRoom = useCallback(async () => {
    dispatch({ type: 'ERROR', payload: '' })
    const reply = await run(matchService.createRoom)
    if (reply?.code) dispatch({ type: 'ROOM_OPEN', payload: reply.code })
  }, [run])

  const handleJoinRoom = useCallback(
    async (code) => {
      dispatch({ type: 'ERROR', payload: '' })
      await run(() => matchService.joinRoom(code)) // success arrives as a "match:found" event
    },
    [run],
  )

  const handleCancelRoom = useCallback(async () => {
    await run(matchService.leaveRoom)
    dispatch({ type: 'BACK_TO_LOBBY' })
  }, [run])

  const handleAnswer = useCallback(
    async (option) => {
      const { matchId, question, myAnswer, roundResult } = stateRef.current
      // Only one answer per puzzle, and none after the round ended.
      if (!question || myAnswer || roundResult) return

      dispatch({ type: 'ANSWER_SENT', payload: option })
      try {
        const reply = await matchService.submitMatchAnswer({ matchId, questionId: question.questionId, answer: option })
        dispatch({ type: 'ANSWER_CHECKED', payload: { questionId: question.questionId, correct: reply.correct } })
      } catch (error) {
        dispatch({ type: 'ANSWER_REJECTED' })
        dispatch({ type: 'ERROR', payload: error.message })
      }
    },
    [],
  )

  const handleLeaveMatch = useCallback(async () => {
    await run(matchService.leaveMatch)
    dispatch({ type: 'BACK_TO_LOBBY' })
  }, [run])

  const handleBackToLobby = useCallback(() => dispatch({ type: 'BACK_TO_LOBBY' }), [])

  return {
    ...state,
    handleFindMatch,
    handleCancelSearch,
    handleCreateRoom,
    handleJoinRoom,
    handleCancelRoom,
    handleAnswer,
    handleLeaveMatch,
    handleBackToLobby,
  }
}
