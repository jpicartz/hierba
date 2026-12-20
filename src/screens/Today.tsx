import type { Go } from '../App'
import { Icon } from '../components/Icon'
import { Weed } from '../components/Weed'
import { cardForDay } from '../content/cards'
import { addDays, bioPhase, dateKey, dayNumber, rehabPhaseForWeek, weekNumber } from '../lib/dates'
import { blocksTarget, isFull, isHeld } from '../lib/day'
import { useLang, useT } from '../lib/i18n'
import { getDay, updateDay, useStore } from '../lib/store'
import { lastSunday, weekOf } from '../lib/week'
import { useWide } from '../lib/useWide'

export function Today({ go }: { go: Go }) {
  const t = useT()
  const lang = useLang()
  const wide = useWide()
  const today = dateKey()
  const s = useStore((x) => x)
  const d = getDay(s, today)
  const day = dayNumber(s.settings.surgeryDate, today)
  const week = weekNumber(day)

  const logs = Object.values(s.days)
  const fullDays = logs.filter(isFull).length
  const heldDays = logs.filter(isHeld).length
  const yesterday = s.days[addDays(today, -1)]
  const wilting = !!d.checkIn && !!yesterday?.checkIn && d.checkIn.swelling > yesterday.checkIn.swelling

  const sunday = lastSunday(s.settings.surgeryDate, today)
  const weekDue = sunday && !s.weeks[sunday] ? weekOf(s.settings.surgeryDate, sunday) : undefined

  const target = blocksTarget(d)
  const done = d.blocks.length
  const progress = Math.min(1, (done / target) * 0.7 + (Math.min(4, d.protein) / 4) * 0.3)
  const openQuestions = s.questions.filter((q) => !q.answer).length
  const card = cardForDay(day)
  const Diagram = card.Diagram

  const sub = isFull(d) ? t.motto_sub_full : isHeld(d) ? t.motto_sub_held : t.motto_sub_none

  return (
    <div className={wide ? 'today wide' : 'today'}>
      <div className="today-main">
      <header className="top">
        <div>
          <h1 className="day-title">
            {t.day} {day}
            <span className="muted"> · {t.week} {week}</span>
          </h1>
          <p className="phase">{t[`phase_${bioPhase(day)}`]} · {t[`rehab_${rehabPhaseForWeek(week)}`]}</p>
        </div>
        <button className="icon-btn" onClick={() => go({ name: 'settings' })} aria-label={t.settings}>
          <Icon name="settings" />
        </button>
      </header>

      <section className="hero">
        <Weed
          size={wide ? 210 : 150}
          day={day}
          fullDays={fullDays}
          heldDays={heldDays}
          gatesPassed={0}
          todayProgress={progress}
          wilting={wilting}
          newFrom={isFull(d) ? fullDays - 1 : undefined}
          label={`${fullDays} leaves, ${heldDays} days of roots`}
        />
        <div className="hero-text">
          <p className="motto">{t.motto}</p>
          <p className="motto-sub">{d.minimum ? t.minimum_on : sub}</p>
          <p className="hero-stats">
            <span><b>{fullDays}</b> {lang === 'es' ? 'hojas' : 'leaves'}</span>
            <span><b>{heldDays}</b> {lang === 'es' ? 'días de raíz' : 'root days'}</span>
          </p>
        </div>
      </section>

      <button className="primary-action" onClick={() => go({ name: 'block' })} disabled={false}>
        <Icon name="play" size={18} />
        {done >= target ? `${t.all_blocks_done} · ${t.start_block(done + 1)}` : t.start_block(done + 1)}
      </button>

      <ul className="systems">
        <li className="sys-row">
          <span className="sys-icon"><Icon name="knee" /></span>
          <span className="sys-name">{t.knee_blocks}</span>
          <span className="dots" aria-label={`${done} / ${target}`}>
            {Array.from({ length: Math.max(target, done) }, (_, i) => (
              <span key={i} className={i < done ? 'dot on' : 'dot'} />
            ))}
          </span>
        </li>
        <li className="sys-row">
          <span className="sys-icon"><Icon name="egg" /></span>
          <span className="sys-name">{t.protein}</span>
          <span className="protein-taps">
            {[0, 1, 2, 3].map((i) => (
              <button
                key={i}
                className={i < d.protein ? 'meal on' : 'meal'}
                aria-label={`${t.protein} ${i + 1}`}
                aria-pressed={i < d.protein}
                onClick={() => updateDay(today, (x) => ({ ...x, protein: i < x.protein ? i : i + 1 }))}
              >
                40g
              </button>
            ))}
          </span>
        </li>
        <li className="sys-row">
          <span className="sys-icon"><Icon name="dumbbell" /></span>
          <span className="sys-name">{t.upper}</span>
          <span className="sys-val">{t.upper_rest}</span>
        </li>
        <li>
          <button className="sys-row as-btn" onClick={() => go({ name: 'checkin' })}>
            <span className="sys-icon"><Icon name="sun" /></span>
            <span className="sys-name">{t.rhythm}</span>
            <span className={d.checkIn ? 'sys-val' : 'sys-val cta'}>{d.checkIn ? t.rhythm_done(d.checkIn.wake, d.checkIn.sunlight) : t.rhythm_none}</span>
            <Icon name="chevron" size={16} />
          </button>
        </li>
        <li>
          <button className="sys-row as-btn" onClick={() => go({ name: 'night' })}>
            <span className="sys-icon"><Icon name="moon" /></span>
            <span className="sys-name">{t.mind}</span>
            <span className="sys-val">{d.night ? t.mind_done : t.mind_tonight}</span>
            <Icon name="chevron" size={16} />
          </button>
        </li>
        <li>
          <button className="sys-row as-btn" onClick={() => go({ name: weekDue ? 'sunday' : 'herbarium' })}>
            <span className="sys-icon"><Icon name="leaf" /></span>
            <span className="sys-name">{lang === 'es' ? 'Herbario' : 'Herbarium'}</span>
            <span className={weekDue ? 'sys-val cta' : 'sys-val'}>
              {weekDue ? (lang === 'es' ? `Registrar semana ${weekDue}` : `Log week ${weekDue}`) : (lang === 'es' ? 'Tus semanas' : 'Your weeks')}
            </span>
            <Icon name="chevron" size={16} />
          </button>
        </li>
      </ul>

      <label className="toggle">
        <input type="checkbox" checked={!!d.minimum} onChange={(e) => updateDay(today, (x) => ({ ...x, minimum: e.target.checked }))} />
        <span className="toggle-track" aria-hidden="true" />
        {t.minimum_mode}
      </label>

      {!wide && (
      <button className="bio-preview" onClick={() => go({ name: 'card', id: card.id })}>
        <span className="eyebrow">{t.today_biology}</span>
        <span className="bio-preview-body">
          <span className="bio-thumb" aria-hidden="true"><Diagram compact /></span>
          <span>
            <span className="bio-title">{card.title[lang]}</span>
            <span className="bio-lede">{card.lede[lang]}</span>
          </span>
        </span>
      </button>
      )}

      <footer className="today-foot">
        <button className="link" onClick={() => go({ name: 'questions' })}>
          <Icon name="question" size={16} /> {t.questions_for_visit(openQuestions)}
        </button>
        <button className="link danger" onClick={() => go({ name: 'danger' })}>
          <Icon name="alert" size={16} /> {t.danger_signs}
        </button>
      </footer>
      <p className="fine">{t.not_medical}</p>
      </div>

      {wide && (
        <aside className="today-side" aria-label={t.today_biology}>
          <span className="eyebrow">{t.today_biology} · {t.day} {card.day}</span>
          <h2 className="card-title">{card.title[lang]}</h2>
          <p className="card-lede">{card.lede[lang]}</p>
          <p className="prose">{card.body[lang][0]}</p>
          <Diagram />
          <div className="for-today">
            <span className="eyebrow">{lang === 'es' ? 'Para ti, hoy' : 'For you, today'}</span>
            <p>{card.today[lang]}</p>
          </div>
          <div className="card-nav">
            <button className="link" onClick={() => go({ name: 'card', id: card.id })}>{lang === 'es' ? 'Leer completa' : 'Read the full card'} <Icon name="chevron" size={16} /></button>
            <button className="link" onClick={() => go({ name: 'library' })}><Icon name="book" size={16} /> {t.library}</button>
          </div>
        </aside>
      )}
    </div>
  )
}
