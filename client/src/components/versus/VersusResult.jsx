import { Frown, Trophy } from 'lucide-react'
import Button from '../Button'
import Card from '../Card'

// Falling confetti. Positions come from the index (no Math.random during render),
// so the pieces look scattered but React stays predictable.
const CONFETTI = Array.from({ length: 28 }, (_, i) => ({
  left: (i * 37) % 100,
  delay: ((i * 13) % 20) / 10,
  duration: 2.6 + ((i * 7) % 15) / 10,
  hue: ['#ffd43b', '#f5b800', '#0e9aa7', '#ef4444', '#ffffff'][i % 5],
  turn: (i * 53) % 360,
}))

/**
 * VersusResult - the winner card shown under the final tug-of-war picture.
 * (The server already saved this match in PostgreSQL before it sent "match:end".)
 */
export default function VersusResult({ match }) {
  const { me, opponent, winnerSide, scores, endReason } = match
  const iWon = winnerSide === me.side
  const myScore = scores[me.side]
  const theirScore = scores[opponent.side]

  return (
    <Card className={`versus-result ${iWon ? 'is-win' : 'is-loss'}`}>
      {iWon && (
        <div className="confetti" aria-hidden="true">
          {CONFETTI.map((piece, index) => (
            <span key={index} style={{ left: `${piece.left}%`, background: piece.hue, animationDelay: `${piece.delay}s`, animationDuration: `${piece.duration}s`, '--turn': `${piece.turn}deg` }} />
          ))}
        </div>
      )}

      {iWon ? <Trophy size={44} aria-hidden="true" /> : <Frown size={44} aria-hidden="true" />}
      <h2 className="result-title">{iWon ? 'You won the tug of war!' : `${opponent.name} won this time`}</h2>
      <p className="muted">
        {endReason === 'forfeit'
          ? iWon ? `${opponent.name} left the match.` : 'You left the match.'
          : iWon ? 'You pulled the rope all the way to your side.' : 'The rope ended up on their side. Ready for a rematch?'}
      </p>

      <div className="result-score">
        <div><span>{me.name}</span><strong>{myScore}</strong></div>
        <span className="result-dash">:</span>
        <div><span>{opponent.name}</span><strong>{theirScore}</strong></div>
      </div>
      <p className="notice notice-saved">This match was saved to your account.</p>

      <div className="button-row">
        <Button onClick={() => { match.handleBackToLobby(); match.handleFindMatch() }}>Play again</Button>
        <Button variant="secondary" onClick={match.handleBackToLobby}>Back to lobby</Button>
        <Button variant="ghost" to="/profile">Match history</Button>
      </div>
    </Card>
  )
}
