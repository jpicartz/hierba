import { useRef, useState } from 'react'
import { newCode, parseCode } from '../lib/crypto'
import { useLang } from '../lib/i18n'
import type { Lang } from '../lib/i18n'
import { importJson } from '../lib/store'
import { startSync, stopSync, syncNow, useSync } from '../lib/sync'
import type { SyncError } from '../lib/sync'

const TEXT = {
  en: {
    title: 'Sync',
    off: 'Keep your phone and laptop on the same log. It is encrypted on this device before it is sent.',
    start: 'Set up sync', have: 'I have a code', label: 'Sync code', join: 'Connect', bad: 'That does not look like a full code. It has 28 letters and numbers.',
    keep: 'Save this code in your password manager. You need it to add a device, and nobody can recover it for you.',
    on: 'Sync is on.', last: 'Last synced', busy: 'Syncing…', now: 'Sync now', show: 'Show code', hide: 'Hide code', copy: 'Copy code', copied: 'Copied',
    stop: 'Turn off on this device', import: 'Import a file', imported: 'Added to this log.', importBad: 'That is not a Hierba file.',
  },
  es: {
    title: 'Sincronizar',
    off: 'Ten el mismo registro en el teléfono y la laptop. Se cifra en este dispositivo antes de enviarse.',
    start: 'Activar sincronización', have: 'Tengo un código', label: 'Código', join: 'Conectar', bad: 'Ese código no está completo. Tiene 28 letras y números.',
    keep: 'Guarda este código en tu gestor de contraseñas. Lo necesitas para agregar un dispositivo y nadie puede recuperarlo por ti.',
    on: 'La sincronización está activa.', last: 'Última vez', busy: 'Sincronizando…', now: 'Sincronizar ya', show: 'Ver código', hide: 'Ocultar código', copy: 'Copiar código', copied: 'Copiado',
    stop: 'Desactivar en este dispositivo', import: 'Importar un archivo', imported: 'Agregado a este registro.', importBad: 'Ese no es un archivo de Hierba.',
  },
}

const ERRORS: Record<SyncError, Record<Lang, string>> = {
  offline: { en: 'No connection. Your log is safe here and will sync later.', es: 'Sin conexión. Tu registro está a salvo aquí y se sincronizará después.' },
  'other-code': { en: 'This code does not match the log already synced here. Use the code from your first device.', es: 'Este código no coincide con el registro ya sincronizado. Usa el código de tu primer dispositivo.' },
  empty: { en: 'Nothing has been synced yet. Set up sync on your first device, then come back.', es: 'Todavía no hay nada sincronizado. Activa la sincronización en tu primer dispositivo y vuelve.' },
  unavailable: { en: 'Sync is not available right now. Your log is safe on this device.', es: 'La sincronización no está disponible ahora. Tu registro está a salvo en este dispositivo.' },
  'update-app': { en: 'Another device has a newer Hierba. Close and reopen this one to update it.', es: 'Otro dispositivo tiene una versión más nueva de Hierba. Cierra y abre esta para actualizarla.' },
  unreadable: { en: 'The synced copy could not be read. Nothing here was changed.', es: 'No se pudo leer la copia sincronizada. Aquí no cambió nada.' },
}

function ErrorLine() {
  const lang = useLang()
  const { error } = useSync()
  return error ? <p className="field-error" role="alert">{ERRORS[error][lang]}</p> : null
}

export function JoinForm() {
  const x = TEXT[useLang()]
  const { busy } = useSync()
  const [text, setText] = useState('')
  const [bad, setBad] = useState(false)
  const join = () => {
    const code = parseCode(text)
    setBad(!code)
    if (code) void startSync(code, true)
  }
  return (
    <form className="sync-join" onSubmit={(e) => { e.preventDefault(); join() }}>
      <label htmlFor="sync-code">{x.label}</label>
      <input id="sync-code" value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX" />
      {bad ? <p className="field-error" role="alert">{x.bad}</p> : <ErrorLine />}
      <button type="submit" disabled={busy}>{busy ? x.busy : x.join}</button>
    </form>
  )
}

export function ImportButton() {
  const x = TEXT[useLang()]
  const file = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')
  return (
    <>
      <button onClick={() => file.current?.click()}>{x.import}</button>
      <input ref={file} type="file" accept="application/json" hidden onChange={async (e) => {
        const f = e.target.files?.[0]
        e.target.value = ''
        if (!f) return
        try {
          importJson(await f.text())
          setMsg(x.imported)
        } catch {
          setMsg(x.importBad)
        }
      }} />
      {msg && <span className="small" role="status">{msg}</span>}
    </>
  )
}

export function SyncBox() {
  const lang = useLang()
  const x = TEXT[lang]
  const s = useSync()
  const [joining, setJoining] = useState(false)
  const [shown, setShown] = useState(false)
  const [copied, setCopied] = useState(false)

  if (!s.code) {
    return (
      <section className="data-box">
        <h2>{x.title}</h2>
        <p className="muted small">{x.off}</p>
        {joining ? <JoinForm /> : (
          <>
            <ErrorLine />
            <div className="row-btns">
              <button disabled={s.busy} onClick={async () => setShown(await startSync(newCode(), false))}>{s.busy ? x.busy : x.start}</button>
              <button onClick={() => setJoining(true)}>{x.have}</button>
            </div>
          </>
        )}
      </section>
    )
  }
  return (
    <section className="data-box">
      <h2>{x.title}</h2>
      <p className="muted small" role="status">{s.busy ? x.busy : `${x.on} ${s.lastAt ? `${x.last}: ${new Date(s.lastAt).toLocaleString(lang, { dateStyle: 'medium', timeStyle: 'short' })}` : ''}`}</p>
      <ErrorLine />
      {shown && (
        <>
          <p className="sync-code">{s.code}</p>
          <p className="small">{x.keep}</p>
        </>
      )}
      <div className="row-btns">
        <button disabled={s.busy} onClick={() => void syncNow()}>{x.now}</button>
        <button onClick={() => setShown(!shown)}>{shown ? x.hide : x.show}</button>
        {shown && <button onClick={async () => { await navigator.clipboard.writeText(s.code!); setCopied(true) }}>{copied ? x.copied : x.copy}</button>}
        <button onClick={() => { setJoining(false); stopSync() }}>{x.stop}</button>
      </div>
    </section>
  )
}
