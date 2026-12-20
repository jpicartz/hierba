import { useSyncExternalStore } from 'react'
import { mergeCells, sameCells, toCells } from './cells'
import type { Cells } from './cells'
import { openVault, seal, unseal } from './crypto'
import type { Vault } from './crypto'
import { absorb, getState, onLocalChange } from './store'

/** Kept apart from the log, so an exported file never contains the code. */
const KEY = 'hierba.sync'
const VERSION = 1

export type SyncError = 'offline' | 'other-code' | 'empty' | 'unavailable' | 'update-app' | 'unreadable'
export interface SyncStatus {
  code?: string
  lastAt?: string
  busy: boolean
  error?: SyncError
}

function load(): SyncStatus {
  try {
    const { code, lastAt } = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    return { code, lastAt, busy: false }
  } catch {
    return { busy: false }
  }
}

let status = load()
const listeners = new Set<() => void>()

function set(patch: Partial<SyncStatus>) {
  status = { ...status, ...patch }
  if (status.code) localStorage.setItem(KEY, JSON.stringify({ code: status.code, lastAt: status.lastAt }))
  else localStorage.removeItem(KEY)
  listeners.forEach((l) => l())
}

export function useSync(): SyncStatus {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => status,
  )
}

class Failure extends Error {
  kind: SyncError
  constructor(kind: SyncError) {
    super(kind)
    this.kind = kind
  }
}

async function call(vault: Vault, method: 'GET' | 'PUT', body?: unknown): Promise<{ status: number; body: { rev: string; data: string } }> {
  let res: Response
  try {
    res = await fetch('/api/sync', {
      method,
      headers: { authorization: `Bearer ${vault.id}`, ...(body ? { 'content-type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
      signal: AbortSignal.timeout(20_000),
    })
  } catch {
    throw new Failure('offline')
  }
  if (res.status === 403) throw new Failure('other-code')
  if (!res.headers.get('content-type')?.includes('application/json')) throw new Failure('unavailable')
  if (!res.ok && res.status !== 404 && res.status !== 409) throw new Failure('unavailable')
  return { status: res.status, body: await res.json() }
}

async function pull(vault: Vault): Promise<{ rev: string | null; cells: Cells }> {
  const r = await call(vault, 'GET')
  if (r.status === 404) return { rev: null, cells: {} }
  let payload: { v: number; cells: Cells }
  try {
    payload = (await unseal(vault, r.body.data)) as typeof payload
  } catch {
    throw new Failure('unreadable')
  }
  // An older app would drop things it does not know about, so it must not write.
  if (payload.v > VERSION) throw new Failure('update-app')
  return { rev: r.body.rev, cells: payload.cells }
}

/** Pull, merge, push. If another device wrote in between, start over from its copy. */
async function exchange(code: string, joining: boolean) {
  if (!globalThis.crypto?.subtle) throw new Failure('unavailable')
  const vault = await openVault(code)
  for (let i = 0; i < 5; i++) {
    const remote = await pull(vault)
    if (joining && remote.rev === null) throw new Failure('empty')
    // Read the local state after the download, so anything logged meanwhile is included.
    const merged = mergeCells(toCells(getState()), remote.cells)
    absorb(remote.cells)
    if (sameCells(merged, remote.cells)) return
    const r = await call(vault, 'PUT', { rev: remote.rev, data: await seal(vault, { v: VERSION, cells: merged }) })
    if (r.status === 200) return
  }
  throw new Failure('unavailable')
}

let again = false

async function run(code: string, joining: boolean): Promise<boolean> {
  set({ busy: true })
  try {
    await exchange(code, joining)
    set({ code, lastAt: new Date().toISOString(), busy: false, error: undefined })
    return true
  } catch (err) {
    set({ busy: false, error: err instanceof Failure ? err.kind : 'unavailable' })
    return false
  }
}

export async function syncNow(): Promise<void> {
  if (!status.code) return
  if (status.busy) {
    again = true
    return
  }
  await run(status.code, false)
  if (again) {
    again = false
    await syncNow()
  }
}

/** The code is only kept once a first sync has worked. */
export function startSync(code: string, joining: boolean): Promise<boolean> {
  return status.busy ? Promise.resolve(false) : run(code, joining)
}

/** Stops syncing here. The log stays on this device and in the encrypted copy. */
export function stopSync() {
  set({ code: undefined, lastAt: undefined, error: undefined })
}

export function watchSync() {
  let timer: ReturnType<typeof setTimeout> | undefined
  onLocalChange(() => {
    clearTimeout(timer)
    timer = setTimeout(() => void syncNow(), 1500)
  })
  document.addEventListener('visibilitychange', () => void syncNow())
  window.addEventListener('online', () => void syncNow())
  // Another tab of the same browser turned sync on or off.
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) {
      status = { ...load(), busy: status.busy }
      listeners.forEach((l) => l())
    }
  })
  void syncNow()
}
