import { get, put } from '@vercel/blob'
import { handleSync } from '../server/vault.js'
import type { VaultStorage } from '../server/vault.js'

const PATH = 'vault.json'

const blob: VaultStorage = {
  async read() {
    const r = await get(PATH, { access: 'private', useCache: false })
    if (!r || r.statusCode !== 200) return null
    return { rev: r.blob.etag, body: await new Response(r.stream).text() }
  },
  async write(body, rev) {
    try {
      await put(PATH, body, {
        access: 'private',
        contentType: 'application/json',
        cacheControlMaxAge: 60,
        ...(rev === null ? { allowOverwrite: false } : { allowOverwrite: true, ifMatch: rev }),
      })
      return true
    } catch (err) {
      // Another device wrote first: report a conflict. Anything else is a real failure.
      if (((await this.read())?.rev ?? null) !== rev) return false
      throw err
    }
  },
}

async function run(req: Request): Promise<Response> {
  try {
    return await handleSync(req, blob)
  } catch (err) {
    console.error('sync failed', err instanceof Error ? err.name : 'unknown')
    return new Response('{"error":"server"}', { status: 500, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } })
  }
}

export const GET = run
export const PUT = run
