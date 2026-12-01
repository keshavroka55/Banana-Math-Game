import { SIDE_A, SIDE_B } from '../../constants/versus'
import Puller from './Puller'

/**
 * TugStage - the whole tug-of-war picture in ONE responsive SVG.
 *
 * Because the monkeys, the rope and the ground are in the same SVG, the hands
 * always stay on the rope and everything scales together on phones.
 *
 * Coordinates (viewBox 900 x 280):  centre = x 450, ground = y 248.
 * The "pull group" (monkeys + rope) slides left or right by STEP units per rope
 * step. Positive ropePosition = Player A's side = LEFT, so the group moves left.
 * The centre marker and the two "win" lines do not move - that is what makes the
 * movement readable.
 */
const STEP = 36
const CENTER = 450

// Which animation does each monkey play after the last pull?
function motionsFor(pull) {
  if (!pull.side) return { A: null, B: null }
  return {
    A: pull.side === SIDE_A ? 'surge' : 'slip',
    B: pull.side === SIDE_B ? 'surge' : 'slip',
  }
}

function moodFor({ final, motion }) {
  if (final) return final === 'win' ? 'happy' : 'sad'
  return motion === 'slip' ? 'oops' : 'effort'
}

export default function TugStage({ ropePosition, winSteps, pull, winnerSide }) {
  const motions = motionsFor(pull)
  const finalFor = (side) => (winnerSide ? (winnerSide === side ? 'win' : 'lose') : null)
  const offset = -ropePosition * STEP // positive position moves everything to the left

  return (
    <div className="tug-stage" role="img" aria-label={`Tug of war. Rope position ${ropePosition} of ${winSteps}.`}>
      <svg viewBox="0 0 900 280" preserveAspectRatio="xMidYMid meet" className="tug-svg">
        <defs>
          <linearGradient id="tug-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--stage-sky-top)" />
            <stop offset="1" stopColor="var(--stage-sky-bottom)" />
          </linearGradient>
          <pattern id="rope-weave" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
            <rect width="12" height="12" fill="#c8964a" />
            <rect width="6" height="12" fill="#a87631" />
          </pattern>
        </defs>

        {/* scenery (does not move) */}
        <rect width="900" height="280" fill="url(#tug-sky)" />
        <ellipse cx="120" cy="250" rx="260" ry="46" className="hill hill-back" />
        <ellipse cx="800" cy="256" rx="300" ry="50" className="hill hill-back" />
        <rect y="248" width="900" height="32" className="ground" />
        <rect y="248" width="900" height="5" className="ground-edge" />

        {/* win lines: reach one of them and that player wins */}
        {[CENTER - winSteps * STEP, CENTER + winSteps * STEP].map((x, index) => (
          <g key={x}>
            <line x1={x} y1="96" x2={x} y2="250" className="win-line" />
            <path d={`M${x} 96 l${index === 0 ? 20 : -20} 7 l${index === 0 ? -20 : 20} 7z`} className={index === 0 ? 'flag-a' : 'flag-b'} />
          </g>
        ))}

        {/* centre marker */}
        <line x1={CENTER} y1="70" x2={CENTER} y2="252" className="center-line" />
        <circle cx={CENTER} cy="252" r="5" className="center-dot" />

        {/* everything that is dragged along the rope */}
        <g className="pull-group" style={{ transform: `translateX(${offset}px)` }}>
          <g transform="translate(110 2)">
            <Puller side="A" motion={motions.A} motionKey={pull.seq} final={finalFor(SIDE_A)} mood={moodFor({ final: finalFor(SIDE_A), motion: motions.A })} />
          </g>
          {/* Player B = the same monkey mirrored */}
          <g transform="translate(790 2) scale(-1 1)">
            <Puller side="B" motion={motions.B} motionKey={pull.seq} final={finalFor(SIDE_B)} mood={moodFor({ final: finalFor(SIDE_B), motion: motions.B })} />
          </g>

          {/* the rope: hands at x 304 and x 596, y 126 */}
          <g className={`rope ${winnerSide ? 'is-dropped' : ''}`}>
            <rect x="296" y="120" width="308" height="11" rx="5.5" fill="url(#rope-weave)" stroke="#7a521d" strokeWidth="1.2" />
            {/* red ribbon: the marker that must cross the win line */}
            <rect x="443" y="111" width="14" height="29" rx="3" className="ribbon" />
            <path d="M443 140 l7 9 l7 -9z" className="ribbon" />
          </g>
        </g>
      </svg>
    </div>
  )
}
