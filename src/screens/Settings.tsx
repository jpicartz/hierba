import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { ImportButton, SyncBox } from '../components/SyncBox'
import { Icon } from '../components/Icon'
import { useT } from '../lib/i18n'
import type { Lang } from '../lib/i18n'
import { CLEARANCE_IDS, CLEARANCE_LABEL } from '../lib/clearances'
import { exportJson, setClearance, updateSettings, useStore } from '../lib/store'
import { LINES, listVoices, onVoicesReady, pickVoice, say } from '../lib/voice'

export function Settings({ onBack }: { onBack: () => void }) {
  const t = useT()
  const s = useStore((x) => x.settings)
  const [, setVoicesTick] = useState(0)
  useEffect(() => onVoicesReady(() => setVoicesTick((n) => n + 1)), [])
  const voices = listVoices(s.voiceLang)
  const current = pickVoice(s.voiceLang, s.voiceName)

  const download = () => {
    const blob = new Blob([exportJson()], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `hierba-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <div className="settings">
      <button className="back" onClick={onBack}><Icon name="back" size={18} /> {t.back}</button>
      <h1>{t.settings}</h1>

      <Row label={t.language}>
        <Seg value={s.lang} options={[['en', 'English'], ['es', 'Español']]} onChange={(v) => updateSettings({ lang: v as Lang })} />
      </Row>
      <Row label={t.theme}>
        <Seg value={s.theme} options={[['auto', t.theme_auto], ['day', t.theme_day], ['night', t.theme_night]]} onChange={(v) => updateSettings({ theme: v as 'auto' | 'day' | 'night' })} />
      </Row>
      <Row label={t.voice_language}>
        <Seg value={s.voiceLang} options={[['en', 'English'], ['es', 'Español']]} onChange={(v) => updateSettings({ voiceLang: v as Lang, voiceName: undefined })} />
      </Row>
      <Row label={t.voice}>
        <select value={current?.name ?? ''} onChange={(e) => updateSettings({ voiceName: e.target.value })}>
          {voices.map((v) => <option key={v.name} value={v.name}>{v.name} ({v.lang})</option>)}
        </select>
        <button onClick={() => say(LINES[s.voiceLang].test, s.voiceLang, s.voiceName)}>{t.voice_test}</button>
      </Row>
      <label className="toggle">
        <input type="checkbox" checked={s.voiceOn} onChange={(e) => updateSettings({ voiceOn: e.target.checked })} />
        <span className="toggle-track" aria-hidden="true" />
        {t.voice_on}
      </label>
      <section className="data-box">
        <h2>{t.cleared_title}</h2>
        <p className="muted small">{t.cleared_sub}</p>
        {CLEARANCE_IDS.map((id) => (
          <label className="toggle" key={id}>
            <input type="checkbox" checked={!!s.clearances[id]} onChange={(e) => setClearance(id, e.target.checked)} />
            <span className="toggle-track" aria-hidden="true" />
            <span>{CLEARANCE_LABEL[id][s.lang]}{s.clearances[id] && <span className="muted small"> · {s.clearances[id]}</span>}</span>
          </label>
        ))}
      </section>
      <Row label={t.surgery_date}>
        <input type="date" value={s.surgeryDate} onChange={(e) => e.target.value && updateSettings({ surgeryDate: e.target.value })} />
      </Row>

      <SyncBox />

      <section className="data-box">
        <h2>{t.data}</h2>
        <p className="muted small">{t.data_sub}</p>
        <div className="row-btns">
          <button onClick={download}>{t.export}</button>
          <ImportButton />
        </div>
      </section>
      <p className="fine">{t.not_medical}</p>
    </div>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="set-row">
      <span className="set-label">{label}</span>
      <div className="set-ctl">{children}</div>
    </div>
  )
}

function Seg({ value, options, onChange }: { value: string; options: [string, string][]; onChange: (v: string) => void }) {
  return (
    <div className="seg">
      {options.map(([v, label]) => (
        <button key={v} className={v === value ? 'on' : ''} aria-pressed={v === value} onClick={() => onChange(v)}>{label}</button>
      ))}
    </div>
  )
}
