import { useMemo } from 'react'
import { GROUND_Y, buildWeed, leafPath } from '../lib/weed'
import type { WeedInput } from '../lib/weed'

interface Props extends WeedInput {
  size?: number
  /** Leaves with index >= this animate in, so a newly earned leaf visibly grows. */
  newFrom?: number
  label: string
}

export function Weed({ size = 150, newFrom, label, ...input }: Props) {
  const w = useMemo(() => buildWeed(input), [input.day, input.fullDays, input.heldDays, input.gatesPassed, input.todayProgress, input.wilting])
  const petals = Array.from({ length: 8 }, (_, i) => i)
  // Frame the plant: a young weed is shown close up, a grown one from further back.
  const top = Math.min(GROUND_Y - 90, w.tip.y - 30)
  const bottom = GROUND_Y + 22 + Math.min(70, w.rootDepth)
  const vh = bottom - top
  const vw = vh * 0.78

  return (
    <svg className="weed" width={size} height={size * 1.28} viewBox={`${(100 - vw / 2).toFixed(1)} ${top.toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}`} role="img" aria-label={label}>
      <defs>
        <filter id="ink" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" />
          <feDisplacementMap in="SourceGraphic" scale="2.4" />
        </filter>
      </defs>
      <g filter="url(#ink)">
        <path d={`M28 ${GROUND_Y} C70 ${GROUND_Y - 3} 130 ${GROUND_Y + 3} 172 ${GROUND_Y}`} className="weed-ground" />
        <g className="weed-roots">
          {w.roots.map((r) => (
            <path key={r.index} d={r.d} pathLength={1} className="weed-root" style={{ animationDelay: `${0.3 + r.index * 0.08}s` }} />
          ))}
        </g>
        <g className="weed-plant">
          <path d={w.stem} pathLength={1} className="weed-stem" style={{ strokeWidth: w.stemWidth }} />
          {/* Passed gates are knots on the stem; only the next gate shows, as a faint ring. */}
          {w.knots.filter((k, i) => k.passed || i === input.gatesPassed).map((k, i) => (
            <circle key={i} cx={k.x} cy={k.y} r={k.passed ? 3.6 : 2.4} className={k.passed ? 'weed-knot passed' : 'weed-knot'} />
          ))}
          {w.leaves.map((l) => (
            <g key={l.index} transform={`translate(${l.x.toFixed(1)} ${l.y.toFixed(1)}) rotate(${l.angle.toFixed(1)})`}>
              <g className={newFrom !== undefined && l.index >= newFrom ? 'weed-leaf grow' : 'weed-leaf'} style={{ animationDelay: `${0.5 + (l.index % 8) * 0.06}s` }}>
                <path d={leafPath(l.length, l.width)} className={l.light ? 'leaf-fill light' : 'leaf-fill'} />
                <path d={`M1 0 L${(l.length * 0.82).toFixed(1)} 0`} className="leaf-rib" />
              </g>
            </g>
          ))}
          <g transform={`translate(${w.tip.x.toFixed(1)} ${(w.tip.y - 4).toFixed(1)})`}>
          <g className="weed-flower">
            {petals.map((i) => (
              <ellipse
                key={i}
                cx={0}
                cy={-7}
                rx={3}
                ry={6.5}
                transform={`rotate(${i * 45})`}
                className={i < w.petals ? 'petal on' : 'petal'}
              />
            ))}
            <circle r={w.bloom ? 4.2 : 3.4} className={w.bloom ? 'flower-heart bloom' : 'flower-heart'} />
          </g>
          </g>
        </g>
      </g>
    </svg>
  )
}
