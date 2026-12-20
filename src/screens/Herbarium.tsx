import type { Go } from '../App'
import { History } from '../components/History'
import { Icon } from '../components/Icon'
import { Weed } from '../components/Weed'
import { dateKey, dayNumber } from '../lib/dates'
import { useLang, useT } from '../lib/i18n'
import { useStore } from '../lib/store'
import { closingSunday, growthAt, lastSunday, weekOf, weekSummary } from '../lib/week'

export function Herbarium({ go, onBack }: { go: Go; onBack: () => void }) {
  const t = useT()
  const lang = useLang()
  const es = lang === 'es'
  const s = useStore((v) => v)
  const today = dateKey()
  const surgery = s.settings.surgeryDate
  const last = lastSunday(surgery, today)
  const current = closingSunday(today)
  const dates = [...new Set([current, ...(last ? [last] : []), ...Object.keys(s.weeks)])].sort().reverse()
  const one = (n?: number) => (n === undefined ? '–' : n.toFixed(1))

  return (
    <div className="herbarium">
      <button className="back" onClick={onBack}><Icon name="back" size={18} /> {t.back}</button>
      <h1>{es ? 'Herbario' : 'Herbarium'}</h1>
      <p className="muted">{es ? 'Una página por semana. Se prensa los domingos.' : 'One page a week, pressed on Sundays.'}</p>
      <div className="herb-layout">
        <div className="pages">
          {dates.map((date) => {
            const w = s.weeks[date]
            const end = date < today ? date : today
            const sum = weekSummary(s.days, date)
            const g = growthAt(s.days, end)
            const rows: [string, string][] = [
              [t.knee_blocks, String(sum.blocks)],
              [es ? 'Días con bloque' : 'Days held', `${sum.held}/7`],
              [es ? 'Comidas con proteína' : 'Protein meals', String(sum.meals)],
              [es ? 'Dolor promedio' : 'Average pain', one(sum.pain)],
              [es ? 'Sueño promedio' : 'Average sleep', sum.sleep === undefined ? '–' : `${one(sum.sleep)} h`],
            ]
            if (w?.swelling !== undefined) rows.push([t.swelling, t.swelling_levels[w.swelling]])
            if (w?.waist !== undefined) rows.push([es ? 'Cintura' : 'Waist', `${w.waist} cm`])
            if (w?.weight !== undefined) rows.push([es ? 'Peso' : 'Weight', `${w.weight} kg`])
            if (w?.bend !== undefined) rows.push([es ? 'Flexión' : 'Bend', `${w.bend}°`])
            if (w?.extension) rows.push([es ? 'Extensión' : 'Straightening', { same: es ? 'Igual' : 'Same', less: es ? 'Menos' : 'Less', unsure: es ? 'No sé' : 'Not sure' }[w.extension]])
            if (w?.sag !== undefined) rows.push([es ? 'Cede al elevar' : 'Sag on raise', w.sag ? t.yes : t.no])
            if (w?.thighRight !== undefined || w?.thighLeft !== undefined) rows.push([es ? 'Muslo der. / izq.' : 'Thigh R / L', `${w.thighRight ?? '–'} / ${w.thighLeft ?? '–'} cm`])
            return (
              <article className="page" key={date}>
                <Weed size={120} day={Math.max(0, dayNumber(surgery, end))} {...g} gatesPassed={0} todayProgress={0} wilting={false} label={`${g.fullDays} ${es ? 'hojas' : 'leaves'}`} />
                <div>
                  <h2>{t.week} {weekOf(surgery, date)}</h2>
                  {!w && date > today && <p className="muted small">{es ? 'Todavía creciendo' : 'Still growing'}</p>}
                  <dl>{rows.map(([k, v]) => <div key={k} style={{ display: 'contents' }}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
                  {w?.line && <p className="page-line">{w.line}</p>}
                  {date === last && <button className="link" onClick={() => go({ name: 'sunday' })}>{w ? (es ? 'Editar' : 'Edit') : (es ? 'Registrar esta semana' : 'Log this week')} <Icon name="chevron" size={16} /></button>}
                </div>
              </article>
            )
          })}
        </div>
        <History />
      </div>
    </div>
  )
}
