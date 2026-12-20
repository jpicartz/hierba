import { useEffect } from 'react'
import type { Go } from '../App'
import { Icon } from '../components/Icon'
import { CARDS, cardById, cardForDay } from '../content/cards'
import { dateKey, dayNumber } from '../lib/dates'
import { useLang, useT } from '../lib/i18n'
import { update, useStore } from '../lib/store'

export function CardView({ id, go }: { id: string; go: Go }) {
  const t = useT()
  const lang = useLang()
  const card = cardById(id) ?? CARDS[0]
  const { Diagram } = card
  const idx = CARDS.indexOf(card)
  const nextCard = CARDS[(idx + 1) % CARDS.length]

  useEffect(() => {
    update((s) => ({ ...s, cardsSeen: { ...s.cardsSeen, [card.id]: dateKey() } }))
  }, [card.id])

  const [first, ...rest] = card.body[lang]
  return (
    <article className="card-view">
      <button className="back" onClick={() => go({ name: 'today' })}><Icon name="back" size={18} /> {t.back}</button>
      <p className="eyebrow">{t.day} {card.day} · {idx + 1}/{CARDS.length}</p>
      <h1 className="card-title">{card.title[lang]}</h1>
      <p className="card-lede">{card.lede[lang]}</p>
      <p className="prose">{first}</p>
      <Diagram />
      {rest.map((p, i) => (
        <p key={i} className="prose">{p}</p>
      ))}
      <aside className="for-today">
        <span className="eyebrow">{lang === 'es' ? 'Para ti, hoy' : 'For you, today'}</span>
        <p>{card.today[lang]}</p>
      </aside>
      <div className="sources">
        <span className="eyebrow">{t.sources}</span>
        {!card.checked && <p className="muted small">{lang === 'es' ? 'Todavía no comparé esta tarjeta con sus fuentes. Léela como borrador.' : 'Not yet compared with its sources. Read this card as a draft.'}</p>}
        <ul>
          {card.sources.map((s) => (
            <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer">{s.label}</a></li>
          ))}
        </ul>
      </div>
      <div className="card-nav">
        <button className="link" onClick={() => go({ name: 'library' })}><Icon name="book" size={16} /> {t.library}</button>
        <button className="link" onClick={() => go({ name: 'card', id: nextCard.id })}>{nextCard.title[lang]} <Icon name="chevron" size={16} /></button>
      </div>
    </article>
  )
}

export function Library({ go }: { go: Go }) {
  const t = useT()
  const lang = useLang()
  const seen = useStore((s) => s.cardsSeen)
  const surgery = useStore((s) => s.settings.surgeryDate)
  const todays = cardForDay(dayNumber(surgery)).id
  return (
    <div className="library">
      <button className="back" onClick={() => go({ name: 'today' })}><Icon name="back" size={18} /> {t.back}</button>
      <h1>{t.library}</h1>
      <ul className="lib-list">
        {CARDS.map((c) => {
          const D = c.Diagram
          return (
            <li key={c.id}>
              <button className="lib-item" onClick={() => go({ name: 'card', id: c.id })}>
                <span className="bio-thumb" aria-hidden="true"><D compact /></span>
                <span>
                  <span className="lib-meta">{t.day} {c.day}{c.id === todays ? (lang === 'es' ? ' · hoy' : ' · today') : seen[c.id] ? ' · ✓' : ''}</span>
                  <span className="bio-title">{c.title[lang]}</span>
                  <span className="bio-lede">{c.lede[lang]}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
