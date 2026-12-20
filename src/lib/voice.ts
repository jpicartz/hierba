import type { Lang } from './i18n'

/**
 * Calm coach voice. v1 uses the device's own speech voices, preferring the
 * higher-quality ones; a pre-generated clip set can replace this later.
 * British "Daniel" is the closest built-in match to a calm, precise coach.
 */
const PREFERRED: Record<Lang, string[]> = {
  en: ['Daniel (Enhanced)', 'Daniel (Premium)', 'Daniel', 'Oliver', 'Arthur', 'Google UK English Male', 'Alex'],
  es: ['Jorge (Enhanced)', 'Juan (Enhanced)', 'Jorge', 'Juan', 'Diego', 'Google español de Estados Unidos', 'Paulina'],
}

const LOCALE: Record<Lang, string> = { en: 'en-GB', es: 'es-MX' }

export function supported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

export function listVoices(lang: Lang): SpeechSynthesisVoice[] {
  if (!supported()) return []
  return speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith(lang))
}

export function pickVoice(lang: Lang, name?: string): SpeechSynthesisVoice | undefined {
  const voices = listVoices(lang)
  if (name) {
    const exact = voices.find((v) => v.name === name)
    if (exact) return exact
  }
  for (const p of PREFERRED[lang]) {
    const v = voices.find((x) => x.name === p || x.name.startsWith(p))
    if (v) return v
  }
  return voices[0]
}

export function onVoicesReady(cb: () => void): () => void {
  if (!supported()) return () => {}
  speechSynthesis.addEventListener('voiceschanged', cb)
  return () => speechSynthesis.removeEventListener('voiceschanged', cb)
}

export function say(text: string, lang: Lang, voiceName?: string) {
  if (!supported()) return
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  const v = pickVoice(lang, voiceName)
  if (v) u.voice = v
  u.lang = v?.lang ?? LOCALE[lang]
  u.rate = 0.92
  u.pitch = 0.95
  speechSynthesis.speak(u)
}

export function hush() {
  if (supported()) speechSynthesis.cancel()
}

let ctx: AudioContext | undefined

/** A soft wooden tick, for when the voice is off or between counts. */
export function tick(freq = 520) {
  try {
    ctx ??= new AudioContext()
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = 'sine'
    o.frequency.value = freq
    g.gain.setValueAtTime(0.0001, ctx.currentTime)
    g.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.18)
    o.connect(g).connect(ctx.destination)
    o.start()
    o.stop(ctx.currentTime + 0.2)
  } catch {
    /* audio blocked until a user gesture; harmless */
  }
}

export const LINES: Record<Lang, {
  start: (block: number, name: string, reps?: number) => string
  hold: string
  relax: string
  next: (name: string) => string
  done: string
  timer: (min: number) => string
  minimum: string
  test: string
}> = {
  en: {
    start: (b, n, r) => `Block ${b}. ${n}${r ? `, ${r}` : ''}. Begin when ready.`,
    hold: 'Squeeze.',
    relax: 'Relax.',
    next: (n) => `Next. ${n}.`,
    done: 'Block complete. Well done.',
    timer: (m) => `Elevation. ${m} minutes. Rest.`,
    minimum: 'Minimum protocol today. That still counts.',
    test: 'Block three. Ankle pumps, thirty. Begin when ready.',
  },
  es: {
    start: (b, n, r) => `Bloque ${b}. ${n}${r ? `, ${r}` : ''}. Cuando quieras.`,
    hold: 'Aprieta.',
    relax: 'Suelta.',
    next: (n) => `Sigue. ${n}.`,
    done: 'Bloque completo. Bien hecho.',
    timer: (m) => `Elevación. ${m} minutos. Descansa.`,
    minimum: 'Hoy, el mínimo. Eso también cuenta.',
    test: 'Bloque tres. Bombeos de tobillo, treinta. Cuando quieras.',
  },
}
