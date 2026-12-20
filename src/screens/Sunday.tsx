import { useState } from 'react'
import type { Go } from '../App'
import { Icon } from '../components/Icon'
import { CLEARANCE_IDS } from '../lib/clearances'
import { useLang, useT } from '../lib/i18n'
import { saveWeek, useStore } from '../lib/store'
import { allowedMeasures, lastSunday, weekOf } from '../lib/week'

const TEXT = {
  en: {
    title: (n: number) => `Sunday log, week ${n}`,
    sub: 'Two minutes. Leave blank anything you did not measure.',
    early: 'Your first week closes on Sunday. Come back then.',
    swelling: 'Swelling you can see, without opening anything',
    waist: 'Waist (cm), lying or sitting',
    weight: 'Average weight this week (kg)',
    ext: 'Does it straighten like the left knee?',
    extOpts: { same: 'Same', less: 'Less', unsure: 'Not sure' },
    bend: 'Bend (degrees), only up to your surgeon’s limit',
    sag: 'Does the knee sag on a straight-leg raise?',
    thigh: 'Thigh, 10 cm above the kneecap (cm)',
    right: 'Right', left: 'Left',
    locked: 'Some measurements are hidden because they are not cleared yet. Keep the brace on and do not test the knee.',
    line: 'One thing from this week, good or hard',
    press: 'Press this page',
    range: (a: number, b: number) => `Enter a number from ${a} to ${b}.`,
  },
  es: {
    title: (n: number) => `Registro del domingo, semana ${n}`,
    sub: 'Dos minutos. Deja vacío lo que no mediste.',
    early: 'Tu primera semana cierra el domingo. Vuelve ese día.',
    swelling: 'Hinchazón que puedes ver, sin abrir nada',
    waist: 'Cintura (cm), acostado o sentado',
    weight: 'Peso promedio de la semana (kg)',
    ext: '¿Se estira igual que la izquierda?',
    extOpts: { same: 'Igual', less: 'Menos', unsure: 'No sé' },
    bend: 'Flexión (grados), solo hasta el límite de tu cirujano',
    sag: '¿La rodilla cede al elevar la pierna recta?',
    thigh: 'Muslo, 10 cm arriba de la rótula (cm)',
    right: 'Derecho', left: 'Izquierdo',
    locked: 'Algunas medidas están ocultas porque aún no están aprobadas. Deja el brace puesto y no pruebes la rodilla.',
    line: 'Algo de esta semana, bueno o difícil',
    press: 'Prensar esta página',
    range: (a: number, b: number) => `Escribe un número de ${a} a ${b}.`,
  },
}

const RANGES = { waist: [40, 200], weight: [30, 250], bend: [0, 160], thighRight: [20, 100], thighLeft: [20, 100] } as const
type NumKey = keyof typeof RANGES

export function Sunday({ go, onBack }: { go: Go; onBack: () => void }) {
  const t = useT()
  const x = TEXT[useLang()]
  const s = useStore((v) => v)
  const [date] = useState(() => lastSunday(s.settings.surgeryDate))
  const old = date ? s.weeks[date] : undefined
  const str = (n?: number) => (n === undefined ? '' : String(n))
  const [nums, setNums] = useState<Record<NumKey, string>>({ waist: str(old?.waist), weight: str(old?.weight), bend: str(old?.bend), thighRight: str(old?.thighRight), thighLeft: str(old?.thighLeft) })
  const [swelling, setSwelling] = useState(old?.swelling)
  const [extension, setExtension] = useState(old?.extension)
  const [sag, setSag] = useState(old?.sag)
  const [line, setLine] = useState(old?.line ?? '')
  const [tried, setTried] = useState(false)

  const back = <button className="back" onClick={onBack}><Icon name="back" size={18} /> {t.back}</button>
  if (!date) return <div className="sheet">{back}<h1>{x.title(1)}</h1><p className="muted">{x.early}</p></div>

  const can = allowedMeasures(s.settings.clearances)
  const shown: Record<NumKey, boolean> = { waist: true, weight: can.includes('weight'), bend: can.includes('bend'), thighRight: can.includes('thigh'), thighLeft: can.includes('thigh') }
  const bad = (k: NumKey) => {
    if (!shown[k] || nums[k].trim() === '') return false
    const n = Number(nums[k].replace(',', '.'))
    return !(n >= RANGES[k][0] && n <= RANGES[k][1])
  }
  // A hidden field keeps whatever was recorded before; it is never shown or changed.
  const value = (k: NumKey) => (!shown[k] ? old?.[k] : nums[k].trim() === '' ? undefined : Number(nums[k].replace(',', '.')))
  const field = (k: NumKey, label: string) => (
    <label>
      {label}
      <input inputMode="decimal" value={nums[k]} aria-invalid={tried && bad(k)} onChange={(e) => setNums({ ...nums, [k]: e.target.value })} />
      {tried && bad(k) && <span className="field-error" role="alert">{x.range(RANGES[k][0], RANGES[k][1])}</span>}
    </label>
  )

  const save = () => {
    setTried(true)
    if ((Object.keys(RANGES) as NumKey[]).some(bad)) return
    saveWeek({
      date, savedAt: new Date().toISOString(), swelling, extension, sag, line: line.trim() || undefined,
      waist: value('waist'), weight: value('weight'), bend: value('bend'), thighRight: value('thighRight'), thighLeft: value('thighLeft'),
    })
    go({ name: 'herbarium' })
  }

  return (
    <div className="sheet">
      {back}
      <h1>{x.title(weekOf(s.settings.surgeryDate, date))}</h1>
      <p className="muted">{x.sub}</p>

      <div className="field">
        <div className="field-head"><span>{x.swelling}</span></div>
        <div className="chips">
          {t.swelling_levels.map((l, i) => <button key={l} className={swelling === i ? 'chip on' : 'chip'} aria-pressed={swelling === i} onClick={() => setSwelling(swelling === i ? undefined : i)}>{l}</button>)}
        </div>
      </div>
      {can.includes('extension') && (
        <div className="field">
          <div className="field-head"><span>{x.ext}</span></div>
          <div className="chips">
            {(['same', 'less', 'unsure'] as const).map((k) => <button key={k} className={extension === k ? 'chip on' : 'chip'} aria-pressed={extension === k} onClick={() => setExtension(extension === k ? undefined : k)}>{x.extOpts[k]}</button>)}
          </div>
        </div>
      )}
      {shown.bend && <div className="field measure">{field('bend', x.bend)}</div>}
      {can.includes('sag') && (
        <div className="field">
          <div className="field-head"><span>{x.sag}</span></div>
          <div className="chips">
            {[true, false].map((v) => <button key={String(v)} className={sag === v ? 'chip on' : 'chip'} aria-pressed={sag === v} onClick={() => setSag(sag === v ? undefined : v)}>{v ? t.yes : t.no}</button>)}
          </div>
        </div>
      )}
      {shown.thighRight && (
        <div className="field">
          <div className="field-head"><span>{x.thigh}</span></div>
          <div className="measure">{field('thighRight', x.right)}{field('thighLeft', x.left)}</div>
        </div>
      )}
      <div className="field measure">
        {field('waist', x.waist)}
        {shown.weight && field('weight', x.weight)}
      </div>
      {CLEARANCE_IDS.some((id) => id !== 'squeezes' && !s.settings.clearances[id]) && <p className="muted small">{x.locked}</p>}
      <div className="field">
        <label className="field-head" htmlFor="week-line"><span>{x.line}</span></label>
        <textarea id="week-line" className="journal" rows={2} value={line} onChange={(e) => setLine(e.target.value)} />
      </div>
      <button className="primary-action" onClick={save}><Icon name="leaf" size={18} /> {x.press}</button>
    </div>
  )
}
