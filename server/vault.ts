import { createHash, timingSafeEqual } from 'node:crypto'

/**
 * Holds one encrypted log. The server never sees the key, only ciphertext and an id.
 * The first id to write claims the vault; every other id is refused, so strangers cannot use it as storage.
 */
export interface Stored {
  rev: string
  body: string
}

export interface VaultStorage {
  read(): Promise<Stored | null>
  /** Writes only if the stored copy is still `rev` (null: only if nothing is stored). False if it moved on. */
  write(body: string, rev: string | null): Promise<boolean>
}

const MAX = 3_000_000

const json = (status: number, value: unknown) =>
  new Response(JSON.stringify(value), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } })

export async function handleSync(req: Request, storage: VaultStorage): Promise<Response> {
  const id = /^Bearer ([0-9a-f]{64})$/.exec(req.headers.get('authorization') ?? '')?.[1]
  if (!id) return json(401, { error: 'unauthorized' })
  const owner = createHash('sha256').update(id).digest()

  const stored = await storage.read()
  const current = stored ? (JSON.parse(stored.body) as { owner: string; data: string }) : null
  if (current && !timingSafeEqual(Buffer.from(current.owner, 'hex'), owner)) return json(403, { error: 'other-code' })

  if (req.method === 'GET') return stored && current ? json(200, { rev: stored.rev, data: current.data }) : json(404, { error: 'empty' })
  if (req.method !== 'PUT') return json(405, { error: 'method' })

  const text = await req.text()
  if (text.length > MAX) return json(413, { error: 'too-big' })
  let body: { rev?: unknown; data?: unknown }
  try {
    body = JSON.parse(text)
  } catch {
    return json(400, { error: 'bad-request' })
  }
  if (typeof body?.data !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(body.data) || !(body.rev === null || typeof body.rev === 'string')) return json(400, { error: 'bad-request' })
  if (body.rev !== (stored?.rev ?? null)) return json(409, { error: 'conflict' })
  const ok = await storage.write(JSON.stringify({ owner: owner.toString('hex'), data: body.data }), body.rev)
  return ok ? json(200, { ok: true }) : json(409, { error: 'conflict' })
}

/** For local tests only. */
export function memoryStorage(): VaultStorage {
  let stored: Stored | null = null
  let n = 0
  return {
    read: async () => stored,
    write: async (body, rev) => {
      if ((stored?.rev ?? null) !== rev) return false
      stored = { body, rev: String(++n) }
      return true
    },
  }
}
