import { useState } from 'react'
import { Icon } from '../components/Icon'
import { useT } from '../lib/i18n'
import { update, useStore } from '../lib/store'
import type { Question } from '../lib/store'

function patchQ(id: string, patch: Partial<Question>) {
  update((s) => ({ ...s, questions: s.questions.map((q) => (q.id === id ? { ...q, ...patch } : q)) }))
}

export function Questions({ onBack }: { onBack: () => void }) {
  const t = useT()
  const questions = useStore((s) => s.questions)
  const [text, setText] = useState('')
  const [textEs, setTextEs] = useState('')
  const [visit, setVisit] = useState(false)
  const open = questions.filter((q) => !q.answer)
  const answered = questions.filter((q) => q.answer)

  const add = () => {
    if (!text.trim()) return
    const q: Question = { id: crypto.randomUUID(), text: text.trim(), textEs: textEs.trim() || undefined, created: new Date().toISOString() }
    update((s) => ({ ...s, questions: [...s.questions, q] }))
    setText('')
    setTextEs('')
  }

  if (visit) {
    return (
      <div className="visit">
        <button className="back" onClick={() => setVisit(false)}><Icon name="back" size={18} /> {t.back}</button>
        <h1>Preguntas para el doctor</h1>
        <ol className="visit-list">
          {open.map((q) => (
            <li key={q.id}>
              <p className="visit-q">{q.textEs ?? q.text}</p>
              {q.textEs && <p className="visit-en">{q.text}</p>}
              <textarea className="journal" rows={2} placeholder={t.answer_placeholder} defaultValue={q.answer} onBlur={(e) => e.target.value.trim() && patchQ(q.id, { answer: e.target.value.trim(), answeredAt: new Date().toISOString() })} />
            </li>
          ))}
        </ol>
      </div>
    )
  }

  return (
    <div className="questions">
      <button className="back" onClick={onBack}><Icon name="back" size={18} /> {t.back}</button>
      <h1>{t.questions}</h1>
      <p className="muted">{t.questions_sub}</p>
      <button className="primary-action" onClick={() => setVisit(true)}>{t.visit_mode} · {open.length}</button>

      <div className="add-q">
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder={t.question_placeholder} aria-label={t.add_question} onKeyDown={(e) => e.key === 'Enter' && add()} />
        <input value={textEs} onChange={(e) => setTextEs(e.target.value)} placeholder={t.spanish_version} aria-label={t.spanish_version} onKeyDown={(e) => e.key === 'Enter' && add()} />
        <button onClick={add}><Icon name="plus" size={16} /> {t.add_question}</button>
      </div>

      <h2 className="list-head">{t.open_questions} · {open.length}</h2>
      <ul className="q-list">
        {open.map((q) => (
          <li key={q.id}>
            <p>{q.text}</p>
            {q.textEs && <p className="muted small">{q.textEs}</p>}
            <div className="q-actions">
              <button className="link danger" onClick={() => update((s) => ({ ...s, questions: s.questions.filter((x) => x.id !== q.id) }))}>{t.delete}</button>
            </div>
          </li>
        ))}
      </ul>

      {answered.length > 0 && (
        <>
          <h2 className="list-head">{t.answered} · {answered.length}</h2>
          <ul className="q-list">
            {answered.map((q) => (
              <li key={q.id}>
                <p>{q.text}</p>
                <p className="answer">{q.answer}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
