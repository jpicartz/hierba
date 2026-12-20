import { useState } from 'react'
import { addDays, dateKey, dayNumber, parseKey } from '../lib/dates'
import { useLang, useT } from '../lib/i18n'
import { useStore } from '../lib/store'
import type { DayLog } from '../lib/store'

const W = 400
const H = 62
const LEFT = 22

/**
 * Four small charts on one shared set of days, each with its own fixed scale.
 * A day with no log has no mark: missing is not zero.
 */
export function History() {
  const t = useT()
  const lang = useLang()
  const days = useStore((s) => s.days)
  const surgery = useStore((s) => s.settings.surgeryDate)
  const today = dateKey()
  const count = Math.max(1, Math.min(28, dayNumber(surgery, today) + 1))
  const keys = Array.from({ length: count }, (_, i) => addDays(today, i - count + 1))
  const [picked, setPicked] = useState(count - 1)
  const at = Math.min(picked, count - 1)

  const series: { id: string; label: string; max: number; bars: boolean; get: (d?: DayLog) => number | undefined }[] = [
    { id: 'swelling', label: t.swelling, max: 3, bars: false, get: (d) => d?.checkIn?.swelling },
    { id: 'pain', label: t.pain, max: 10, bars: false, get: (d) => d?.checkIn?.pain },
    { id: 'blocks', label: t.knee_blocks, max: Math.max(5, ...keys.map((k) => days[k]?.blocks.length ?? 0)), bars: true, get: (d) => d?.blocks.length },
    { id: 'protein', label: lang === 'es' ? 'Comidas con proteína' : 'Protein meals', max: 4, bars: true, get: (d) => d?.protein },
  ]
  const step = (W - LEFT) / count
  const cx = (i: number) => LEFT + step * (i + 0.5)
  const y = (v: number, max: number) => H - 6 - (v / max) * (H - 14)
  const dayLabel = (k: string) => parseKey(k).toLocaleDateString(lang, { month: 'short', day: 'numeric' })

  return (
    <section>
      <h2>{lang === 'es' ? 'Día a día' : 'Day by day'}</h2>
      <p className="readout" aria-live="polite">
        {dayLabel(keys[at])}: {series.map((s) => `${s.label.toLowerCase()} ${s.get(days[keys[at]]) ?? '–'}`).join(', ')}
      </p>
      {series.map((s) => {
        const vals = keys.map((k) => s.get(days[k]))
        let path = ''
        vals.forEach((v, i) => { if (v !== undefined) path += `${vals[i - 1] === undefined ? 'M' : 'L'}${cx(i)} ${y(v, s.max)} ` })
        const bw = Math.min(18, Math.max(3, step - 2))
        return (
          <figure className="spark" key={s.id}>
            <figcaption>{s.label}</figcaption>
            <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${s.label}, ${dayLabel(keys[0])} – ${dayLabel(today)}`}>
              <line x1={LEFT} x2={W} y1={y(s.max, s.max)} y2={y(s.max, s.max)} className="spark-grid" />
              <line x1={LEFT} x2={W} y1={y(0, s.max)} y2={y(0, s.max)} className="spark-grid" />
              <text x="0" y={y(s.max, s.max) + 4}>{s.max}</text>
              <text x="0" y={y(0, s.max) + 4}>0</text>
              <rect x={LEFT + step * at} y="0" width={step} height={H} className="spark-cursor" />
              {!s.bars && <path d={path} className="spark-line" />}
              {vals.map((v, i) => v === undefined ? null : s.bars
                ? <rect key={i} x={cx(i) - bw / 2} y={Math.min(y(v, s.max), y(0, s.max) - 2)} width={bw} height={Math.max(2, y(0, s.max) - y(v, s.max))} rx="2" className="spark-mark" />
                : <circle key={i} cx={cx(i)} cy={y(v, s.max)} r="4" className="spark-mark" />)}
              {keys.map((k, i) => <rect key={k} x={LEFT + step * i} y="0" width={step} height={H} fill="transparent" onPointerEnter={() => setPicked(i)} onClick={() => setPicked(i)} />)}
            </svg>
          </figure>
        )
      })}
      <details>
        <summary>{lang === 'es' ? 'Ver como tabla' : 'View as a table'}</summary>
        <table className="hist-table">
          <thead><tr><th scope="col">{t.day}</th>{series.map((s) => <th scope="col" key={s.id}>{s.label}</th>)}</tr></thead>
          <tbody>{[...keys].reverse().map((k) => <tr key={k}><th scope="row">{dayLabel(k)}</th>{series.map((s) => <td key={s.id}>{s.get(days[k]) ?? '–'}</td>)}</tr>)}</tbody>
        </table>
      </details>
    </section>
  )
}
