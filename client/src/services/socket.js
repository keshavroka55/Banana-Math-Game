import { io } from 'socket.io-client'
import { BASE_URL, getAccessToken, refreshAccessToken } from './api'

/**
 * socket.js - the ONE place that creates the Socket.IO connection.
 *
 * REAL-TIME: HTTP is "ask, then get one answer". A socket stays open, so the
 * server can PUSH events to the browser at any moment (opponent answered,
 * rope moved, match finished) without the browser asking.
 *
 * VIRTUAL IDENTITY: the same short-lived access token that protects the REST
 * API is sent in the socket handshake. The server verifies it before it lets
 * the socket connect, so a player cannot pretend to be someone else.
 */
let socket = null
let refreshTried = false // retry the connection with a fresh token only once per failure

export function getSocket() {
  if (socket) return socket

  socket = io(BASE_URL, {
    autoConnect: false, // useMatch() connects when the Versus page opens
    withCredentials: true,
    // A function (not an object) so every reconnect sends the CURRENT token.
    auth: (sendAuth) => sendAuth({ token: getAccessToken() }),
  })

  socket.on('connect', () => {
    refreshTried = false
  })

  // The server rejects expired tokens with the message "TOKEN_EXPIRED".
  // Refresh the access token (same silent refresh as the REST API) and try again.
  socket.on('connect_error', async (error) => {
    if (error.message !== 'TOKEN_EXPIRED' || refreshTried) return
    refreshTried = true
    try {
      await refreshAccessToken()
      socket.connect()
    } catch {
      /* the session is really over: useMatch shows the connection error */
    }
  })

  return socket
}

/**
 * Send an event and wait for the server's acknowledgement (a promise).
 * Rejects after 8 seconds so the UI can never wait forever.
 */
export function emitWithAck(event, payload) {
  return new Promise((resolve, reject) => {
    getSocket()
      .timeout(8000)
      .emit(event, payload, (timeoutError, response) => {
        if (timeoutError) reject(new Error('The server did not answer. Please try again.'))
        else if (response && response.ok === false) reject(new Error(response.message || 'Something went wrong.'))
        else resolve(response ?? { ok: true })
      })
  })
}
