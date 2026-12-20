import { useEffect, useState } from 'react'
import { useLang } from '../lib/i18n'
import { dateKey, dayNumber } from '../lib/dates'
import { getDay, useStore } from '../lib/store'

/**
 * Interactive diagrams for the biology cards. Each one is a small model, not a picture:
 * you change something and the biology responds. `compact` is the thumbnail on Today,
 * which plays on its own and has no controls.
 */
export interface DiagramProps { compact?: boolean }

const L = <T,>(en: T, es: T) => ({ en, es })

function Seg<T extends string | number | boolean>({ options, value, onChange }: { options: { v: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="seg" role="group">
      {options.map((o) => (
        <button key={String(o.v)} className={o.v === value ? 'on' : ''} aria-pressed={o.v === value} onClick={() => onChange(o.v)}>{o.label}</button>
      ))}
    </div>
  )
}

/* 1. The repair crew: inflammation in three acts. */
const CREW = {
  stages: L(['Hours', 'Days 2–5', 'Week 1+'], ['Horas', 'Días 2–5', 'Semana 1+']),
  caption: L(
    ['First responders (neutrophils) rush in and fluid floods the joint. That fluid is the swelling.', 'Clean-up cells (macrophages) eat debris and send the signals that start the rebuild.', 'Builder cells (fibroblasts) arrive and start laying new collagen.'],
    ['Los primeros en llegar (neutrófilos) entran y el líquido llena la articulación. Ese líquido es la hinchazón.', 'Las células de limpieza (macrófagos) se comen los restos y mandan las señales para reconstruir.', 'Las células constructoras (fibroblastos) llegan y empiezan a poner colágeno nuevo.'],
  ),
}

export function RepairCrew({ compact }: DiagramProps) {
  const lang = useLang()
  const [stage, setStage] = useState(0)
  useEffect(() => {
    if (!compact) return
    const id = setInterval(() => setStage((s) => (s + 1) % 3), 2600)
    return () => clearInterval(id)
  }, [compact])
  const swell = [1, 0.8, 0.5][stage]
  const cells = Array.from({ length: 9 }, (_, i) => i)
  return (
    <figure className="diagram">
      <svg viewBox="0 0 320 190" role="img" aria-label={CREW.caption[lang][stage]}>
        <rect x="104" y="12" width="112" height="62" rx="26" className="bone" />
        <rect x="108" y="116" width="104" height="62" rx="20" className="bone" />
        <ellipse cx="160" cy="95" rx={70 * swell + 30} ry={26 * swell + 10} className="fluid" style={{ transition: 'all .9s ease' }} />
        <path d="M24 30 C60 60 70 90 104 95" className="vessel" />
        {cells.map((i) => {
          const x = 120 + ((i * 37) % 80)
          const y = 82 + ((i * 23) % 26)
          if (stage === 0) return <circle key={i} r="4" className="cell neutro" style={{ offsetPath: 'path("M24 30 C60 60 70 90 104 95")', animationDelay: `${i * 0.25}s` }} />
          if (stage === 1) return <g key={i}><circle cx={x} cy={y} r={i % 3 === 0 ? 8 : 0} className="cell macro" /><circle cx={x + 10} cy={y - 4} r="2" className={i % 3 === 0 ? 'debris eaten' : 'debris'} /></g>
          return <path key={i} d={`M${x - 10} ${y} q5 -5 10 0 t10 0`} className="fibro" style={{ animationDelay: `${i * 0.15}s` }} />
        })}
        <text x="160" y="46" className="dlabel" textAnchor="middle">{lang === 'es' ? 'Fémur' : 'Femur'}</text>
        <text x="160" y="155" className="dlabel" textAnchor="middle">{lang === 'es' ? 'Tibia' : 'Tibia'}</text>
      </svg>
      {!compact && (
        <>
          <Seg options={CREW.stages[lang].map((label, v) => ({ v, label }))} value={stage} onChange={setStage} />
          <figcaption>{CREW.caption[lang][stage]}</figcaption>
        </>
      )}
    </figure>
  )
}

/* 2. The calf pump: tap to pump, blood moves up through one-way valves. */
export function CalfPump({ compact }: DiagramProps) {
  const lang = useLang()
  const [pumps, setPumps] = useState(0)
  const [squeeze, setSqueeze] = useState(false)
  const pump = () => {
    setSqueeze(true)
    setPumps((p) => p + 1)
    setTimeout(() => setSqueeze(false), 450)
  }
  useEffect(() => {
    if (!compact) return
    const id = setInterval(pump, 1400)
    return () => clearInterval(id)
  }, [compact])
  const dots = Array.from({ length: 7 }, (_, i) => i)
  return (
    <figure className="diagram">
      <svg viewBox="0 0 320 190" role="img" aria-label={lang === 'es' ? 'Músculo de la pantorrilla empujando sangre hacia arriba por una vena con válvulas' : 'Calf muscle pushing blood up a vein through valves'}>
        <ellipse cx="128" cy="100" rx={squeeze ? 20 : 28} ry="62" className="muscle" style={{ transition: 'rx .3s ease' }} />
        <ellipse cx="192" cy="100" rx={squeeze ? 20 : 28} ry="62" className="muscle" style={{ transition: 'rx .3s ease' }} />
        <rect x="152" y="14" width="16" height="170" rx="8" className="vein" />
        {[50, 100, 150].map((y) => (
          <path key={y} d={squeeze ? `M153 ${y + 6} L160 ${y - 4} L167 ${y + 6}` : `M153 ${y} L160 ${y + 8} L167 ${y}`} className="valve" style={{ transition: 'd .3s ease' }} />
        ))}
        {dots.map((i) => {
          const y = 178 - (((i * 26 + pumps * 26) % 170))
          return <circle key={i} cx="160" cy={y} r="4.5" className="blood" style={{ transition: y > 170 ? 'none' : 'cy .45s ease' }} />
        })}
        <path d="M250 150 L250 40" className="arrowline" />
        <path d="M244 50 L250 38 L256 50" className="arrowline" />
        <text x="262" y="96" className="dlabel">{lang === 'es' ? 'al' : 'to'}</text>
        <text x="262" y="110" className="dlabel">{lang === 'es' ? 'corazón' : 'heart'}</text>
        <text x="60" y="100" className="dlabel" textAnchor="middle">{lang === 'es' ? 'Músculo' : 'Muscle'}</text>
      </svg>
      {!compact && (
        <>
          <button className="pump-btn" onClick={pump}>{lang === 'es' ? 'Bombea el tobillo' : 'Pump your ankle'} · {pumps}</button>
          <figcaption>
            {lang === 'es'
              ? 'Cada vez que mueves el tobillo, la pantorrilla aprieta la vena. Las válvulas solo abren hacia arriba, así que la sangre sube y no se queda quieta.'
              : 'Each ankle pump squeezes the vein. The valves only open upward, so the blood climbs instead of sitting still.'}
          </figcaption>
        </>
      )}
    </figure>
  )
}

/* 3. The quiet quad: swelling turns down the signal to the quadriceps. */
export function QuietQuad({ compact }: DiagramProps) {
  const lang = useLang()
  const today = useStore((s) => getDay(s, dateKey()).checkIn?.swelling)
  const [swelling, setSwelling] = useState(today ?? 2)
  useEffect(() => {
    if (!compact) return
    const id = setInterval(() => setSwelling((s) => (s + 1) % 4), 1800)
    return () => clearInterval(id)
  }, [compact])
  const signal = [1, 0.7, 0.45, 0.25][swelling]
  return (
    <figure className="diagram">
      <svg viewBox="0 0 320 190" role="img" aria-label={lang === 'es' ? 'La hinchazón reduce la señal del cerebro al cuádriceps' : 'Swelling reduces the signal to the quadriceps'}>
        <rect x="18" y="20" width="58" height="150" rx="14" className="cord" />
        <text x="47" y="98" className="dlabel" textAnchor="middle">{lang === 'es' ? 'Médula' : 'Spinal'}</text>
        <text x="47" y="112" className="dlabel" textAnchor="middle">{lang === 'es' ? 'espinal' : 'cord'}</text>
        <ellipse cx="236" cy="62" rx="62" ry="26" className="quad" style={{ opacity: 0.25 + signal * 0.75, transition: 'opacity .6s ease' }} />
        <text x="236" y="66" className="dlabel on-fill" textAnchor="middle">{lang === 'es' ? 'Cuádriceps' : 'Quadriceps'}</text>
        <circle cx="236" cy="146" r={14 + swelling * 7} className="fluid" style={{ transition: 'r .6s ease' }} />
        <text x="236" y="150" className="dlabel" textAnchor="middle">{lang === 'es' ? 'Rodilla' : 'Knee'}</text>
        <path d="M222 140 C160 150 110 140 76 120" className="nerve sensory" />
        <path d="M76 70 C120 58 150 60 174 62" className="nerve" />
        <path d="M76 70 C120 58 150 60 174 62" className="pulse" style={{ opacity: signal, animationDuration: `${1.6 / (0.4 + signal)}s` }} />
        <path d="M222 140 C160 150 110 140 76 120" className="pulse alarm" style={{ opacity: swelling / 3 }} />
      </svg>
      {!compact && (
        <>
          <Seg
            options={(lang === 'es' ? ['Nada', 'Leve', 'Moderada', 'Grande'] : ['None', 'Mild', 'Moderate', 'Large']).map((label, v) => ({ v, label }))}
            value={swelling}
            onChange={setSwelling}
          />
          <figcaption>
            {lang === 'es'
              ? `Hinchazón: ${['nada', 'leve', 'moderada', 'grande'][swelling]}. La rodilla manda señales de alarma a la médula, y la médula le baja el volumen al cuádriceps. Es una ilustración: no mide tu señal.`
              : `Swelling: ${['none', 'mild', 'moderate', 'large'][swelling]}. The knee sends alarm signals to the spinal cord, which turns the quad's volume down. This is an illustration, not a reading of your signal.`}
          </figcaption>
        </>
      )}
    </figure>
  )
}

/* 4. Protein through the day, from your own taps. */
export function ProteinDay({ compact }: DiagramProps) {
  const lang = useLang()
  const meals = useStore((s) => getDay(s, dateKey()).protein)
  const [immobile, setImmobile] = useState(true)
  const times = [8, 12.5, 16.5, 20.5]
  const x = (h: number) => 24 + ((h - 6) / 18) * 272
  const base = 120
  const amp = immobile ? 38 : 62
  let d = `M${x(6)} ${base}`
  for (let h = 6; h <= 24; h += 0.25) {
    let y = base
    times.forEach((t, i) => {
      if (i < meals || compact) {
        const dt = h - t
        if (dt > 0) y -= amp * dt * Math.exp(-dt * 1.4) * 2.2
      }
    })
    d += ` L${x(h).toFixed(1)} ${y.toFixed(1)}`
  }
  return (
    <figure className="diagram">
      <svg viewBox="0 0 320 190" role="img" aria-label={lang === 'es' ? 'Síntesis de proteína muscular durante el día' : 'Muscle protein building through the day'}>
        <line x1="24" y1={base} x2="296" y2={base} className="breakdown" />
        <text x="296" y={base + 16} className="dlabel" textAnchor="end">{lang === 'es' ? 'Desgaste constante' : 'Steady breakdown'}</text>
        <path d={d} className="synthesis" />
        {times.map((t, i) => (
          <g key={t}>
            <circle cx={x(t)} cy="160" r="9" className={i < meals || compact ? 'meal-dot on' : 'meal-dot'} />
            <text x={x(t)} y="164" className="dlabel tiny" textAnchor="middle">{i + 1}</text>
          </g>
        ))}
        <text x="24" y="24" className="dlabel">{lang === 'es' ? 'Construcción de músculo' : 'Muscle building'}</text>
        <text x="24" y="184" className="dlabel">6:00</text>
        <text x="296" y="184" className="dlabel" textAnchor="end">24:00</text>
      </svg>
      {!compact && (
        <>
          <Seg options={[{ v: true, label: lang === 'es' ? 'Pierna inmóvil' : 'Leg immobilized' }, { v: false, label: lang === 'es' ? 'Normal' : 'Normal' }]} value={immobile} onChange={setImmobile} />
          <figcaption>
            {lang === 'es'
              ? `Llevas ${meals} de 4 comidas con proteína hoy; cada una enciende un pico de construcción. Con la pierna quieta los picos son más bajos (resistencia anabólica). Las alturas son ilustrativas, no tus medidas.`
              : `You've logged ${meals} of 4 protein meals today; each one switches on a spike of building. With the leg still, the spikes are smaller (anabolic resistance). The heights are illustrative, not your measurements.`}
          </figcaption>
        </>
      )}
    </figure>
  )
}

/* 5. Collagen needs vitamin C to lock its triple helix. */
export function Collagen({ compact }: DiagramProps) {
  const lang = useLang()
  const [vitC, setVitC] = useState(true)
  const strand = (phase: number, loose: boolean) => {
    let d = ''
    for (let i = 0; i <= 60; i++) {
      const x = 20 + i * 4.67
      const wobble = loose ? Math.sin(i * 0.9 + phase * 3) * 10 : 0
      const y = 95 + Math.sin(i * 0.35 + phase) * (loose ? 34 : 16) + wobble
      d += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)} `
    }
    return d
  }
  const loose = !vitC && !compact
  return (
    <figure className="diagram">
      <svg viewBox="0 0 320 190" role="img" aria-label={lang === 'es' ? 'Tres cadenas de colágeno formando una triple hélice' : 'Three collagen chains forming a triple helix'}>
        {[0, 2.09, 4.19].map((p, i) => (
          <path key={i} d={strand(p, loose)} className={`strand s${i}`} style={{ transition: 'd .8s ease' }} />
        ))}
        {!loose && [60, 120, 180, 240].map((xx) => <circle key={xx} cx={xx} cy="95" r="3.5" className="bond" />)}
        <text x="160" y="178" className="dlabel" textAnchor="middle">
          {loose ? (lang === 'es' ? 'Sin vitamina C: cadenas sueltas, colágeno débil' : 'No vitamin C: loose chains, weak collagen') : (lang === 'es' ? 'Con vitamina C: triple hélice firme' : 'With vitamin C: a tight triple helix')}
        </text>
      </svg>
      {!compact && (
        <>
          <Seg options={[{ v: true, label: lang === 'es' ? 'Con vitamina C' : 'With vitamin C' }, { v: false, label: lang === 'es' ? 'Sin vitamina C' : 'Without' }]} value={vitC} onChange={setVitC} />
          <figcaption>
            {lang === 'es'
              ? 'La vitamina C es la herramienta que pone los "remaches" entre las tres cadenas. Sin ella, el colágeno sale flojo.'
              : 'Vitamin C is the tool that sets the "rivets" between the three chains. Without it, the collagen comes out weak.'}
          </figcaption>
        </>
      )}
    </figure>
  )
}

/* 6. The long road: healing phases, the graft's weak window, and where you are. */
export function LongRoad({ compact }: DiagramProps) {
  const lang = useLang()
  const surgery = useStore((s) => s.settings.surgeryDate)
  const day = Math.max(0, dayNumber(surgery, dateKey()))
  // Piecewise x scale so the early weeks get room: 0-7d, 7-42d, 42-84d, 84-365d.
  const xOf = (d: number) => {
    if (d <= 7) return 20 + (d / 7) * 40
    if (d <= 42) return 60 + ((d - 7) / 35) * 80
    if (d <= 84) return 140 + ((d - 42) / 42) * 60
    return 200 + ((Math.min(d, 365) - 84) / 281) * 100
  }
  const you = xOf(day)
  return (
    <figure className="diagram">
      <svg viewBox="0 0 320 190" role="img" aria-label={lang === 'es' ? `Fases de sanación; estás en el día ${day}` : `Healing phases; you are on day ${day}`}>
        <rect x="20" y="16" width="40" height="18" rx="4" className="band b1" />
        <rect x="61" y="16" width="78" height="18" rx="4" className="band b2" />
        <rect x="140" y="16" width="160" height="18" rx="4" className="band b3" />
        <text x="100" y="29" className="dlabel tiny on-band" textAnchor="middle">{lang === 'es' ? 'Reconstrucción' : 'Rebuilding'}</text>
        <text x="220" y="29" className="dlabel tiny on-band" textAnchor="middle">{lang === 'es' ? 'Injerto → ligamento' : 'Graft → ligament'}</text>
        <rect x={xOf(28)} y="44" width={xOf(84) - xOf(28)} height="104" className="weak" />
        <text x={(xOf(28) + xOf(84)) / 2} y="58" className="dlabel tiny" textAnchor="middle">{lang === 'es' ? 'Más débil' : 'Weaker'}</text>
        <path d="M20 66 C60 70 95 94 118 118 C134 136 150 141 166 137 C205 127 260 104 300 88" className="graft" pathLength={1} />
        <line x1="20" y1="148" x2="300" y2="148" className="axis" />
        {[[0, lang === 'es' ? 'Cirugía' : 'Surgery'], [28, lang === 'es' ? 'Sem 4' : 'Wk 4'], [84, lang === 'es' ? 'Sem 12' : 'Wk 12'], [365, lang === 'es' ? 'Mes 12' : 'Mo 12']].map(([d, label]) => (
          <text key={String(d)} x={xOf(Number(d))} y="164" className="dlabel tiny" textAnchor={d === 0 ? 'start' : d === 365 ? 'end' : 'middle'}>{label}</text>
        ))}
        <line x1={you} y1="40" x2={you} y2="148" className="you-line" />
        <circle cx={you} cy="148" r="5" className="you-dot" />
        {!compact && <text x={Math.min(you + 6, 250)} y="182" className="dlabel strong">{lang === 'es' ? `Tú: día ${day}` : `You: day ${day}`}</text>}
      </svg>
      {!compact && (
        <figcaption>
          {lang === 'es'
            ? 'Forma ilustrativa basada en estudios del injerto, no tus datos. El injerto es más débil más o menos entre las semanas 4 y 12, quizá lo mínimo cerca de la 6 a la 8. Sentirte bien no prueba que esté listo.'
            : 'Illustrative shape from graft studies, not your data. The graft is weaker from roughly week 4 to 12, perhaps lowest around weeks 6 to 8. Feeling good does not prove it is ready.'}
        </figcaption>
      )}
    </figure>
  )
}
