/**
 * RopeMeter - the live rope-position indicator.
 *
 * One cell for every rope position, from +winSteps (Player A wins, left)
 * to -winSteps (Player B wins, right). The marker slides to the current cell.
 */
export default function RopeMeter({ ropePosition, winSteps, meSide }) {
  // [+3, +2, +1, 0, -1, -2, -3]
  const cells = Array.from({ length: winSteps * 2 + 1 }, (_, index) => winSteps - index)
  const markerIndex = winSteps - ropePosition

  const labelFor = (value) => {
    if (value === winSteps) return 'A wins'
    if (value === -winSteps) return 'B wins'
    return value === 0 ? 'Centre' : ''
  }

  return (
    <div className="rope-meter" role="meter" aria-label="Rope position" aria-valuemin={-winSteps} aria-valuemax={winSteps} aria-valuenow={ropePosition}>
      <div className="rope-meter-track" style={{ '--cells': cells.length }}>
        {cells.map((value) => (
          <div key={value} className={`rope-cell ${value > 0 ? 'zone-a' : value < 0 ? 'zone-b' : 'zone-mid'} ${value === ropePosition ? 'is-current' : ''}`}>
            <span className="rope-cell-value">{value > 0 ? `+${value}` : value}</span>
            <span className="rope-cell-label">{labelFor(value)}</span>
          </div>
        ))}
        <div className="rope-marker" style={{ left: `calc((${markerIndex} + 0.5) / ${cells.length} * 100%)` }} aria-hidden="true" />
      </div>
      <p className="rope-meter-caption">
        {ropePosition === 0
          ? 'The rope is in the middle'
          : `${ropePosition > 0 ? 'Player A' : 'Player B'} is ahead by ${Math.abs(ropePosition)} ${Math.abs(ropePosition) === 1 ? 'step' : 'steps'}`}
        {meSide && ropePosition !== 0 && (ropePosition > 0) === (meSide === 'A') ? ' - that is you!' : ''}
      </p>
    </div>
  )
}
