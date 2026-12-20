import { useEffect, useMemo, useRef, useState } from 'react'
import type { Go } from '../App'
import { Icon } from '../components/Icon'
import { dateKey } from '../lib/dates'
import { blocksTarget } from '../lib/day'
import { useLang, useT } from '../lib/i18n'
import { FOOT_CHECK, stepsForBlock, waitingSteps } from '../lib/protocol'
import type { Step } from '../lib/protocol'
import { getDay, updateDay, useStore } from '../lib/store'
import { LINES, hush, say, tick } from '../lib/voice'

type Sub = 'lead' | 'rep' | 'hold' | 'rest' | 'timer' | 'foot'
interface Run { i: number; sub: Sub; rep: number; left: number }

const LEAD_SECONDS = 4

function firstSub(s: Step): Sub {
  return s.kind === 'footCheck' ? 'foot' : 'lead'
}

export function Block({ go, onExit }: { go: Go; onExit: () => void }) {
  const t = useT()
  const lang = useLang()
  const today = dateKey()
  const settings = useStore((s) => s.settings)
  const day = useStore((s) => getDay(s, today))
  const blockNumber = day.blocks.length + 1
  const steps = useMemo(() => stepsForBlock(Math.min(blockNumber, 5), settings.clearances, !!day.minimum), [blockNumber, settings.clearances, day.minimum])

  const [phase, setPhase] = useState<'intro' | 'run' | 'done'>('intro')
  const [run, setRun] = useState<Run>({ i: 0, sub: 'lead', rep: 0, left: LEAD_SECONDS })
  const [paused, setPaused] = useState(false)
  const [completed, setCompleted] = useState(0)
  const [footAnswers, setFootAnswers] = useState<Record<string, boolean>>({})
  const lock = useRef<WakeLockSentinel | null>(null)

  const vl = settings.voiceLang
  const voice = (text: string) => settings.voiceOn && say(text, vl, settings.voiceName)
  const step = steps[run.i]
  const stepName = (s: Step) => s.name[vl]

  useEffect(() => () => {
    hush()
    lock.current?.release().catch(() => {})
  }, [])

  const finishBlock = () => {
    hush()
    updateDay(today, (d) => ({ ...d, blocks: [...d.blocks, new Date().toISOString()] }))
    voice(LINES[vl].done)
    setPhase('done')
    lock.current?.release().catch(() => {})
  }

  /** Only exercises that ran to the end count. Skipping everything logs nothing. */
  const nextStep = (performed: boolean) => {
    const total = completed + (performed ? 1 : 0)
    setCompleted(total)
    const n = run.i + 1
    if (n >= steps.length) return total > 0 ? finishBlock() : onExit()
    const s = steps[n]
    if (s.kind !== 'footCheck') voice(LINES[vl].next(stepName(s)))
    setRun({ i: n, sub: firstSub(s), rep: 0, left: LEAD_SECONDS })
  }

  const begin = async () => {
    setPhase('run')
    const s = steps[0]
    if (day.minimum) voice(LINES[vl].minimum)
    else voice(LINES[vl].start(blockNumber, stepName(s), s.reps))
    setRun({ i: 0, sub: firstSub(s), rep: 0, left: LEAD_SECONDS + (day.minimum ? 2 : 0) })
    try {
      lock.current = await navigator.wakeLock?.request('screen')
    } catch {
      /* not supported: fine */
    }
  }

  // The coach's clock: one transition per timeout.
  useEffect(() => {
    if (phase !== 'run' || paused || !step || run.sub === 'foot') return
    const s = step
    const ms = run.sub === 'rep' ? (s.seconds ?? 2) * 1000 : 1000
    const id = setTimeout(() => {
      if (run.sub === 'lead') {
        if (run.left > 1) return setRun({ ...run, left: run.left - 1 })
        if (s.kind === 'reps') {
          voice('1')
          if (!settings.voiceOn) tick()
          return setRun({ ...run, sub: 'rep', rep: 1 })
        }
        if (s.kind === 'holds') {
          voice(`1. ${LINES[vl].hold}`)
          return setRun({ ...run, sub: 'hold', rep: 1, left: s.seconds ?? 5 })
        }
        voice(LINES[vl].timer(Math.round((s.seconds ?? 0) / 60)))
        return setRun({ ...run, sub: 'timer', left: s.seconds ?? 0 })
      }
      if (run.sub === 'rep') {
        const next = run.rep + 1
        if (next > (s.reps ?? 0)) return nextStep(true)
        voice(String(next))
        if (!settings.voiceOn) tick()
        return setRun({ ...run, rep: next })
      }
      if (run.sub === 'hold') {
        if (run.left > 1) {
          tick(440)
          return setRun({ ...run, left: run.left - 1 })
        }
        if (run.rep >= (s.reps ?? 0)) return nextStep(true)
        voice(LINES[vl].relax)
        return setRun({ ...run, sub: 'rest', left: s.restSeconds ?? 3 })
      }
      if (run.sub === 'rest') {
        if (run.left > 1) return setRun({ ...run, left: run.left - 1 })
        const next = run.rep + 1
        voice(`${next}. ${LINES[vl].hold}`)
        return setRun({ ...run, sub: 'hold', rep: next, left: s.seconds ?? 5 })
      }
      if (run.sub === 'timer') {
        if (run.left > 1) return setRun({ ...run, left: run.left - 1 })
        return nextStep(true)
      }
    }, ms)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, paused, run, step])

  if (phase === 'intro') {
    return (
      <div className="block block-intro">
        <button className="back" onClick={onExit}><Icon name="back" size={18} /> {t.back}</button>
        <p className="block-eyebrow">{t.block} {blockNumber}</p>
        <h1 className="block-title">{day.minimum ? t.minimum_mode : t.knee_blocks}</h1>
        <ol className="step-list">
          {steps.map((s) => (
            <li key={s.id}>
              <span className="step-name">{s.name[lang]}</span>
              <span className="step-meta">{describe(s, t)}</span>
              <span className="step-cue">{s.cue[lang]}</span>
            </li>
          ))}
        </ol>
        {waitingSteps(settings.clearances).length > 0 && (
          <p className="waiting">
            {lang === 'es' ? 'Esperando el sí del cirujano: ' : 'Waiting for the surgeon’s yes: '}
            {waitingSteps(settings.clearances).map((s) => s.name[lang].toLowerCase()).join(', ')}.
          </p>
        )}
        <button className="begin" onClick={begin}><Icon name="play" size={18} /> {t.begin}</button>
        <p className="eyes"><Icon name="eyeOff" size={16} /> {t.eyes_closed}</p>
      </div>
    )
  }

  if (phase === 'done') {
    const total = blocksTarget(day)
    return (
      <div className="block block-done">
        <div className="done-ring" aria-hidden="true"><Icon name="check" size={44} /></div>
        <h1 className="block-title">{t.block_done_title}</h1>
        <p className="block-sub">{t.block_done_sub(day.blocks.length, total)}</p>
        <button className="begin" onClick={onExit}>{t.done}</button>
      </div>
    )
  }

  const s = step
  const upcoming = steps.slice(run.i + 1, run.i + 3)
  const progress = s.kind === 'reps' ? run.rep / (s.reps ?? 1) : s.kind === 'holds' ? (run.rep - (run.sub === 'hold' ? 1 : 0) + (run.sub === 'hold' ? 1 - run.left / (s.seconds ?? 5) : 1)) / (s.reps ?? 1) : s.kind === 'timer' && run.sub === 'timer' ? 1 - run.left / (s.seconds ?? 1) : 0

  return (
    <div className="block block-run">
      <p className="block-eyebrow">{t.block} {blockNumber} · {t.step} {run.i + 1} {t.of} {steps.length}</p>
      <h1 className="block-title">{s.name[lang]}</h1>

      {run.sub === 'foot' ? (
        <FootCheck
          answers={footAnswers}
          setAnswers={setFootAnswers}
          onDanger={() => {
            // Leaving for the danger signs must not lose the "no" or the work already done.
            const at = new Date().toISOString()
            updateDay(today, (d) => ({ ...d, blocks: completed > 0 ? [...d.blocks, at] : d.blocks, footChecks: [...(d.footChecks ?? []), { at, allNormal: false }] }))
            go({ name: 'danger' })
          }}
          onDone={(allNormal) => {
            updateDay(today, (d) => ({ ...d, footChecks: [...(d.footChecks ?? []), { at: new Date().toISOString(), allNormal }] }))
            nextStep(false)
          }}
        />
      ) : (
        <>
          <div className={`count count-${run.sub}`} aria-live="polite">
            {run.sub === 'lead' && <span className="count-lead">{run.left}</span>}
            {run.sub === 'rep' && <span>{run.rep}</span>}
            {(run.sub === 'hold' || run.sub === 'rest') && (
              <>
                <span className="count-state">{run.sub === 'hold' ? t.hold : t.relax}</span>
                <span>{run.left}</span>
              </>
            )}
            {run.sub === 'timer' && <span className="count-timer">{Math.floor(run.left / 60)}:{String(run.left % 60).padStart(2, '0')}</span>}
          </div>
          <p className="count-of">
            {run.sub === 'lead' && s.cue[lang]}
            {run.sub === 'rep' && `${t.of} ${s.reps}`}
            {(run.sub === 'hold' || run.sub === 'rest') && `${run.rep} ${t.of} ${s.reps}`}
            {run.sub === 'timer' && s.cue[lang]}
          </p>
          <div className="bar"><div className="bar-fill" style={{ transform: `scaleX(${Math.max(0, Math.min(1, progress)).toFixed(3)})` }} /></div>
          {upcoming.length > 0 && (
            <p className="upcoming">
              {t.next}: {upcoming[0].name[lang]}
              {upcoming[1] && <><br />{t.then}: {upcoming[1].name[lang]}</>}
            </p>
          )}
          <div className="run-controls">
            <button onClick={() => setPaused(!paused)}><Icon name={paused ? 'play' : 'pause'} size={18} /> {paused ? t.resume : t.pause}</button>
            <button onClick={() => nextStep(false)}>{t.skip}</button>
          </div>
          <p className="eyes"><Icon name="eyeOff" size={16} /> {t.eyes_closed}</p>
        </>
      )}
      <button className="end" onClick={() => (completed > 0 ? finishBlock() : onExit())}>{t.end_block}</button>
    </div>
  )
}

function describe(s: Step, t: ReturnType<typeof useT>): string {
  if (s.kind === 'reps') return `× ${s.reps}`
  if (s.kind === 'holds') return `${s.reps} × ${s.seconds}s`
  if (s.kind === 'timer') return `${Math.round((s.seconds ?? 0) / 60)} ${t.minutes}`
  return `${FOOT_CHECK.length} ✓`
}

function FootCheck({ answers, setAnswers, onDone, onDanger }: {
  answers: Record<string, boolean>
  setAnswers: (fn: (a: Record<string, boolean>) => Record<string, boolean>) => void
  onDone: (allNormal: boolean) => void
  onDanger: () => void
}) {
  const t = useT()
  const lang = useLang()
  const answered = FOOT_CHECK.every((q) => q.id in answers)
  const anyNo = FOOT_CHECK.some((q) => answers[q.id] === false)
  return (
    <div className="foot">
      {FOOT_CHECK.map((q) => (
        <div key={q.id} className="foot-q">
          <span>{q.q[lang]}</span>
          <span className="yn">
            <button className={answers[q.id] === true ? 'on' : ''} aria-pressed={answers[q.id] === true} onClick={() => setAnswers((a) => ({ ...a, [q.id]: true }))}>{t.yes}</button>
            <button className={answers[q.id] === false ? 'on no' : ''} aria-pressed={answers[q.id] === false} onClick={() => setAnswers((a) => ({ ...a, [q.id]: false }))}>{t.no}</button>
          </span>
        </div>
      ))}
      {anyNo && (
        <button className="flag strong" onClick={onDanger}><Icon name="alert" size={18} /> {t.foot_flag}</button>
      )}
      {answered && !anyNo && <p className="foot-ok"><Icon name="check" size={16} /> {t.foot_ok}</p>}
      <button className="begin" disabled={!answered} onClick={() => onDone(!anyNo)}>{t.next}</button>
    </div>
  )
}
