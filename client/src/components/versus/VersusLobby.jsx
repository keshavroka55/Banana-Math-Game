import { useState } from 'react'
import { Check, Copy, DoorOpen, Hash, Swords, Users, X } from 'lucide-react'
import Button from '../Button'
import Card from '../Card'
import ErrorMessage from '../ErrorMessage'
import FormField from '../FormField'
import { WIN_STEPS } from '../../constants/versus'

// Short explanation of the rules, shown on the lobby.
const RULES = [
  { title: 'Same puzzle', text: 'Both players see the same banana puzzle at the same time.' },
  { title: 'First right answer pulls', text: 'The first correct answer moves the rope one step your way. A wrong answer locks you out of that puzzle.' },
  { title: `Reach ${WIN_STEPS} steps`, text: `Pull the rope ${WIN_STEPS} steps to your side to win. The other player can pull it back!` },
]

// The room code is 6 letters/numbers; we clean what the player types.
const cleanCode = (value) => value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6)

/**
 * VersusLobby - where a match is set up: quick match, private room, or waiting.
 * Pure display + callbacks; the real work is done by useMatch.
 */
export default function VersusLobby({ match }) {
  const { phase, connection, roomCode, error } = match
  const [code, setCode] = useState('')
  const [copied, setCopied] = useState(false)
  const online = connection === 'online'

  // EVENT: "Copy" clicked -> put the room code on the clipboard
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(roomCode)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      /* clipboard blocked: the code is still visible on screen */
    }
  }

  // EVENT: "Join" form submitted
  const handleJoinSubmit = (event) => {
    event.preventDefault()
    if (code.length === 6) match.handleJoinRoom(code)
  }

  if (phase === 'searching') {
    return (
      <Card className="lobby-wait center-text">
        <div className="radar" aria-hidden="true"><span /><span /><span /><Users size={30} /></div>
        <h2>Looking for an opponent...</h2>
        <p className="muted">The match starts as soon as another player joins the queue.</p>
        <ErrorMessage message={error} />
        <Button variant="secondary" onClick={match.handleCancelSearch}><X size={16} aria-hidden="true" /> Cancel</Button>
      </Card>
    )
  }

  if (phase === 'waiting-room') {
    return (
      <Card className="lobby-wait center-text">
        <DoorOpen size={34} aria-hidden="true" />
        <h2>Your private room is open</h2>
        <p className="muted">Send this code to your friend. The match starts when they join.</p>
        <p className="room-code" aria-label={`Room code ${roomCode.split('').join(' ')}`}>{roomCode}</p>
        <div className="button-row">
          <Button onClick={handleCopy}>{copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />} {copied ? 'Copied' : 'Copy code'}</Button>
          <Button variant="secondary" onClick={match.handleCancelRoom}><X size={16} aria-hidden="true" /> Close room</Button>
        </div>
        <ErrorMessage message={error} />
      </Card>
    )
  }

  return (
    <div className="stack-lg">
      <div className="lobby-grid">
        <Card className="lobby-card lobby-card-main">
          <span className="lobby-icon"><Swords aria-hidden="true" /></span>
          <h2>Quick match</h2>
          <p className="muted">Get paired with a random player and start pulling.</p>
          <Button onClick={match.handleFindMatch} disabled={!online}>Find a match</Button>
        </Card>

        <Card className="lobby-card">
          <span className="lobby-icon"><Hash aria-hidden="true" /></span>
          <h2>Play a friend</h2>
          <p className="muted">Create a private room, or enter the code your friend sent you.</p>
          <Button variant="secondary" onClick={match.handleCreateRoom} disabled={!online}>Create private room</Button>
          <form className="join-form" onSubmit={handleJoinSubmit}>
            <FormField label="Room code" name="code" value={code} onChange={(event) => setCode(cleanCode(event.target.value))} placeholder="ABC123" autoComplete="off" spellCheck={false} />
            <Button type="submit" variant="secondary" disabled={!online || code.length !== 6}>Join</Button>
          </form>
        </Card>
      </div>

      <ErrorMessage message={error} />

      <section aria-labelledby="rules-title" className="stack">
        <h2 id="rules-title">How it works</h2>
        <ol className="rules">
          {RULES.map((rule, index) => (
            <li key={rule.title}>
              <span className="rule-number">{index + 1}</span>
              <div><strong>{rule.title}</strong><p className="muted">{rule.text}</p></div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
