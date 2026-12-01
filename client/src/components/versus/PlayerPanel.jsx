/**
 * PlayerPanel - name, score and step pips shown ABOVE each monkey.
 *
 * score  = correct answers in this match (sent by the server)
 * steps  = how many rope steps this player is ahead (derived from the rope position)
 */
export default function PlayerPanel({ player, side, score, steps, winSteps, isYou, status, online = true }) {
  const initial = (player?.name ?? '?').trim().charAt(0).toUpperCase()

  return (
    <div className={`player-panel player-panel-${side}`}>
      <span className="player-avatar" aria-hidden="true">{initial}</span>
      <div className="player-info">
        <p className="player-name">
          {player?.name ?? 'Waiting...'}
          {isYou && <span className="badge badge-you">You</span>}
        </p>
        <div className="player-steps" aria-label={`${steps} of ${winSteps} steps`}>
          {Array.from({ length: winSteps }, (_, index) => (
            <span key={index} className={`pip ${index < steps ? 'is-on' : ''}`} />
          ))}
        </div>
        {status && <p className={`player-status status-${status.tone}`}>{status.text}</p>}
        {!online && <p className="player-status status-bad">Disconnected</p>}
      </div>
      {/* key={score}: the number "pops" every time it changes */}
      <p className="player-score" key={score} aria-label={`Score ${score}`}>{score}</p>
    </div>
  )
}
