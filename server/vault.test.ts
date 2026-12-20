import { describe, expect, it } from 'vitest'
import { handleSync, memoryStorage } from './vault.ts'

describe('server', () => {
  const req = (id: string, method = 'GET', body?: unknown) => new Request('http://x/api/sync', { method, headers: { authorization: `Bearer ${id}` }, body: body ? JSON.stringify(body) : undefined })
  const me = 'a'.repeat(64)
  it('belongs to the first code and refuses others and stale writes', async () => {
    const s = memoryStorage()
    expect((await handleSync(new Request('http://x'), s)).status).toBe(401)
    expect((await handleSync(req(me), s)).status).toBe(404)
    expect((await handleSync(req(me, 'PUT', { rev: null, data: 'AAAA' }), s)).status).toBe(200)
    expect((await handleSync(req('b'.repeat(64)), s)).status).toBe(403)
    expect((await handleSync(req('b'.repeat(64), 'PUT', { rev: '1', data: 'BBBB' }), s)).status).toBe(403)
    expect((await handleSync(req(me, 'PUT', { rev: null, data: 'CCCC' }), s)).status).toBe(409)
    expect(await (await handleSync(req(me), s)).json()).toEqual({ rev: '1', data: 'AAAA' })
    expect((await handleSync(req(me, 'PUT', { rev: '1', data: '<script>' }), s)).status).toBe(400)
  })
})
