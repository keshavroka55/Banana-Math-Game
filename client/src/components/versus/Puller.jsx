/**
 * Puller - one cartoon monkey, drawn as SVG (no image files needed).
 *
 * The art always faces RIGHT (towards the rope). Player B is the same drawing
 * mirrored by the parent (TugStage), so we only maintain ONE character.
 *
 * Props
 *   side    'A' | 'B'   picks the shirt colour (CSS variables in versus.css)
 *   motion  'surge' | 'slip' | null   one-shot animation after a rope pull
 *   motionKey  changes on every pull so the one-shot animation restarts
 *   final   null | 'win' | 'lose'     end-of-match pose
 *   mood    'effort' | 'happy' | 'sad' | 'oops'   face expression
 *
 * Three nested groups keep the animations from fighting each other:
 *   .puller-motion  one-shot reactions (surge / slip / win / lose)
 *   .puller-body    endless pulling loop (lean back, lean in, repeat)
 *   .puller-arms    arms (they go up when the monkey wins)
 */
const MOUTHS = {
  effort: (
    <>
      <rect x="105" y="95" width="23" height="9" rx="3" fill="#fff" stroke="#3b2414" strokeWidth="2.5" />
      <path d="M116.5 95 V104" stroke="#3b2414" strokeWidth="1.8" />
    </>
  ),
  happy: <path d="M102 96 Q116 112 130 96 Z" fill="#7a2a1b" stroke="#3b2414" strokeWidth="2.5" strokeLinejoin="round" />,
  sad: <path d="M104 104 Q116 94 128 104" stroke="#3b2414" strokeWidth="3" fill="none" strokeLinecap="round" />,
  oops: <ellipse cx="116" cy="100" rx="7" ry="8" fill="#7a2a1b" stroke="#3b2414" strokeWidth="2.5" />,
}

export default function Puller({ side, motion = null, motionKey = 0, final = null, mood = 'effort' }) {
  const classes = ['puller', `puller-${side}`, final ? `is-${final}` : '', motion ? `motion-${motion}` : ''].join(' ').trim()

  return (
    <g className={classes}>
      {/* key={motionKey}: a new key re-mounts the group, so the one-shot animation plays again */}
      <g className="puller-motion" key={motionKey}>
        <g className="puller-body">
          {/* tail */}
          <path d="M70 176 C26 178 14 132 40 118" className="fur-stroke" strokeWidth="9" fill="none" strokeLinecap="round" />

          {/* legs: the back leg is braced, the front leg pushes against the ground */}
          <path d="M88 190 L56 238" className="fur-stroke" strokeWidth="17" strokeLinecap="round" fill="none" />
          <ellipse cx="50" cy="245" rx="17" ry="8" className="fur-dark" />
          <path d="M102 190 L130 214 L120 238" className="fur-stroke" strokeWidth="17" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <ellipse cx="124" cy="245" rx="17" ry="8" className="fur-dark" />

          {/* body with shirt */}
          <ellipse cx="96" cy="152" rx="35" ry="47" className="shirt" />
          <path d="M64 140 Q96 152 128 140" stroke="rgba(255,255,255,.4)" strokeWidth="6" fill="none" strokeLinecap="round" />
          <path d="M62 164 Q96 176 130 164" stroke="rgba(255,255,255,.4)" strokeWidth="6" fill="none" strokeLinecap="round" />

          {/* arms reach forward and hold the rope */}
          <g className="puller-arms">
            <path d="M104 126 Q150 142 192 124" className="fur-stroke" strokeWidth="13" strokeLinecap="round" fill="none" />
            <circle cx="194" cy="124" r="10" className="fur-dark" />
            <path d="M110 134 Q154 152 192 130" className="fur-stroke" strokeWidth="13" strokeLinecap="round" fill="none" />
            <circle cx="194" cy="130" r="10" className="fur-dark" />
          </g>

          {/* head */}
          <g className="puller-head">
            <circle cx="80" cy="76" r="13" className="fur" />
            <circle cx="80" cy="76" r="7" className="fur-light" />
            <circle cx="144" cy="76" r="13" className="fur" />
            <circle cx="144" cy="76" r="7" className="fur-light" />
            <circle cx="112" cy="80" r="34" className="fur" />
            <ellipse cx="118" cy="90" rx="24" ry="21" className="fur-light" />
            {/* eyes + eyebrows (angry when pulling, raised when surprised) */}
            <circle cx="106" cy="80" r="4.5" fill="#241509" />
            <circle cx="126" cy="80" r="4.5" fill="#241509" />
            <circle cx="107.5" cy="78.5" r="1.4" fill="#fff" />
            <circle cx="127.5" cy="78.5" r="1.4" fill="#fff" />
            {mood === 'sad' || mood === 'oops' ? (
              <>
                <path d="M99 74 L112 70" stroke="#3b2414" strokeWidth="3" strokeLinecap="round" />
                <path d="M133 74 L120 70" stroke="#3b2414" strokeWidth="3" strokeLinecap="round" />
              </>
            ) : (
              <>
                <path d="M99 70 L112 74" stroke="#3b2414" strokeWidth="3.5" strokeLinecap="round" />
                <path d="M133 70 L120 74" stroke="#3b2414" strokeWidth="3.5" strokeLinecap="round" />
              </>
            )}
            <circle cx="113" cy="90" r="1.6" fill="#8a5a3a" />
            <circle cx="121" cy="90" r="1.6" fill="#8a5a3a" />
            {MOUTHS[mood] ?? MOUTHS.effort}
            {mood === 'effort' && <path className="sweat" d="M150 62 q5 8 0 12 q-5 -4 0 -12z" fill="#7dd3fc" />}
          </g>
        </g>
      </g>
    </g>
  )
}
