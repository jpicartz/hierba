import { useState } from 'react'
import type { Go } from '../App'
import { Icon } from '../components/Icon'
import { dateKey } from '../lib/dates'
import { useT } from '../lib/i18n'
import { getDay, updateDay, useStore } from '../lib/store'

function nowHM() {
  const d = new Date()
  return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`
}

export function CheckIn({ go, onDone }: { go: Go; onDone: () => void }) {
  const t = useT()
  const today = dateKey()
  const existing = useStore((s) => getDay(s, today).checkIn)
  const [pain, setPain] = useState(existing?.pain ?? 4)
  const [swelling, setSwelling] = useState(existing?.swelling ?? 1)
  const [sleep, setSleep] = useState(existing?.sleep ?? 7)
  const [mood, setMood] = useState(existing?.mood ?? 3)
  const [sunlight, setSunlight] = useState(existing?.sunlight ?? false)

  const save = () => {
    updateDay(today, (d) => ({ ...d, checkIn: { pain, swelling, sleep, mood, sunlight, wake: existing?.wake ?? nowHM() } }))
    onDone()
  }

  return (
    <div className="sheet">
      <button className="back" onClick={onDone}><Icon name="back" size={18} /> {t.back}</button>
      <h1>{t.checkin_title}</h1>
      <p className="muted">{t.checkin_sub}</p>

      <div className="field">
        <div className="field-head"><span>{t.pain}</span><b className="big-num">{pain}</b></div>
        <input type="range" min={0} max={10} step={1} value={pain} onChange={(e) => setPain(Number(e.target.value))} aria-label={t.pain} />
        {pain >= 8 && (
          <button className="flag" onClick={() => go({ name: 'danger' })}>
            <Icon name="alert" size={16} /> {t.pain_flag}
          </button>
        )}
      </div>

      <div className="field">
        <div className="field-head"><span>{t.swelling}</span></div>
        <div className="chips">
          {t.swelling_levels.map((label, i) => (
            <button key={i} className={swelling === i ? 'chip on' : 'chip'} aria-pressed={swelling === i} onClick={() => setSwelling(i)}>{label}</button>
          ))}
        </div>
      </div>

      <div className="field">
        <div className="field-head"><span>{t.sleep}</span><b className="big-num">{sleep}{t.hours}</b></div>
        <div className="stepper">
          <button onClick={() => setSleep(Math.max(0, sleep - 0.5))} aria-label="-">−</button>
          <button onClick={() => setSleep(Math.min(14, sleep + 0.5))} aria-label="+">+</button>
        </div>
      </div>

      <div className="field">
        <div className="field-head"><span>{t.mood}</span></div>
        <MoodPicker value={mood} onChange={setMood} />
      </div>

      <label className="toggle">
        <input type="checkbox" checked={sunlight} onChange={(e) => setSunlight(e.target.checked)} />
        <span className="toggle-track" aria-hidden="true" />
        {t.sunlight}
      </label>

      <button className="primary-action" onClick={save}><Icon name="check" size={18} /> {t.save}</button>
    </div>
  )
}

const FACES = ['M8 16c1.5-2 6.5-2 8 0', 'M8 15.5c1.5-1 6.5-1 8 0', 'M8 15h8', 'M8 14.5c1.5 1 6.5 1 8 0', 'M7.5 14c1.5 2.5 7.5 2.5 9 0']

export function MoodPicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div className="moods">
      {FACES.map((mouth, i) => (
        <button key={i} className={value === i + 1 ? 'mood on' : 'mood'} aria-pressed={value === i + 1} aria-label={`${i + 1} / 5`} onClick={() => onChange(i + 1)}>
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <circle cx="9" cy="10" r="0.6" fill="currentColor" />
            <circle cx="15" cy="10" r="0.6" fill="currentColor" />
            <path d={mouth} />
          </svg>
        </button>
      ))}
    </div>
  )
}

export function NightNote({ onDone }: { onDone: () => void }) {
  const t = useT()
  const today = dateKey()
  const existing = useStore((s) => getDay(s, today).night)
  const [mood, setMood] = useState(existing?.mood ?? 3)
  const [note, setNote] = useState(existing?.note ?? '')

  return (
    <div className="sheet">
      <button className="back" onClick={onDone}><Icon name="back" size={18} /> {t.back}</button>
      <h1>{t.night_title}</h1>
      <div className="field">
        <div className="field-head"><span>{t.mood}</span></div>
        <MoodPicker value={mood} onChange={setMood} />
      </div>
      <div className="field">
        <label className="field-head" htmlFor="note"><span>{t.night_prompt}</span></label>
        <textarea id="note" className="journal" rows={3} value={note} placeholder={t.night_placeholder} onChange={(e) => setNote(e.target.value)} />
      </div>
      <button
        className="primary-action"
        onClick={() => {
          updateDay(today, (d) => ({ ...d, night: { mood, note: note.trim() } }))
          onDone()
        }}
      >
        <Icon name="moon" size={18} /> {t.save}
      </button>
    </div>
  )
}
