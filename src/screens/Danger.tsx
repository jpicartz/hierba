import { Icon } from '../components/Icon'
import { useT } from '../lib/i18n'

/** Static on purpose. No logic, no AI, no "this is probably fine". Taken from the plan's own list. */
export function Danger({ onBack }: { onBack: () => void }) {
  const t = useT()
  return (
    <div className="danger-screen">
      <button className="back" onClick={onBack}><Icon name="back" size={18} /> {t.back}</button>
      <h1>{t.danger_title}</h1>
      <p className="muted">{t.danger_sub}</p>
      <section className="danger-box emergency">
        <h2><Icon name="alert" /> {t.emergency}</h2>
        <ul>{t.emergency_list.map((x) => <li key={x}>{x}</li>)}</ul>
        <a className="call" href="tel:911">911</a>
        <p className="small">{t.emergency_note}</p>
      </section>
      <section className="danger-box">
        <h2>{t.call_surgeon}</h2>
        <ul>{t.surgeon_list.map((x) => <li key={x}>{x}</li>)}</ul>
      </section>
      <p className="fine">{t.not_medical}</p>
    </div>
  )
}
