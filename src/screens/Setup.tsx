import { useState } from 'react'
import { ImportButton, JoinForm } from '../components/SyncBox'
import { dateKey } from '../lib/dates'
import { useLang, useT } from '../lib/i18n'
import { updateSettings } from '../lib/store'

const TEXT = {
  en: { sub: 'A recovery companion for a long comeback.', when: 'When was your surgery?', start: 'Start', already: 'Already using Hierba?', how: 'Enter your sync code, or import a file you exported.' },
  es: { sub: 'Compañía para una recuperación larga.', when: '¿Cuándo fue tu cirugía?', start: 'Empezar', already: '¿Ya usas Hierba?', how: 'Escribe tu código o importa un archivo que exportaste.' },
}

/** First run on a device. Nothing personal is built into the app, so it has to ask. */
export function Setup() {
  const t = useT()
  const lang = useLang()
  const x = TEXT[lang]
  const [date, setDate] = useState('')
  const other = lang === 'en' ? 'es' : 'en'
  return (
    <div className="settings">
      <h1>Hierba</h1>
      <p className="muted">{x.sub}</p>
      <button className="link" onClick={() => updateSettings({ lang: other, voiceLang: other })}>{other === 'es' ? 'Español' : 'English'}</button>
      <div className="field">
        <label className="field-head" htmlFor="surgery"><span>{x.when}</span></label>
        <input id="surgery" className="setup-date" type="date" max={dateKey()} value={date} onChange={(e) => setDate(e.target.value)} />
      </div>
      <button className="primary-action" disabled={!date || date > dateKey()} onClick={() => updateSettings({ surgeryDate: date })}>{x.start}</button>
      <section className="data-box">
        <h2>{x.already}</h2>
        <p className="muted small">{x.how}</p>
        <JoinForm />
        <div className="row-btns"><ImportButton /></div>
      </section>
      <p className="fine">{t.not_medical}</p>
    </div>
  )
}
