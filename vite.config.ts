import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { handleSync, memoryStorage } from './server/vault.ts'

/** A stand-in sync server for testing. Off in normal dev, because it forgets everything on restart. */
function testSync(): Plugin {
  const storage = memoryStorage()
  return {
    name: 'hierba-test-sync',
    configureServer(server) {
      server.middlewares.use('/api/sync', async (req, res) => {
        if (!process.env.HIERBA_TEST_SYNC) {
          res.statusCode = 501
          return res.end('sync is not available in local dev')
        }
        let body = ''
        for await (const chunk of req) body += chunk
        const r = await handleSync(
          new Request('http://local/api/sync', { method: req.method, headers: { authorization: req.headers.authorization ?? '' }, body: req.method === 'PUT' ? body : undefined }),
          storage,
        )
        res.statusCode = r.status
        res.setHeader('content-type', 'application/json')
        res.end(await r.text())
      })
    },
  }
}

export default defineConfig({
  plugins: [
    react(),
    testSync(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      workbox: { navigateFallbackDenylist: [/^\/api\//], globPatterns: ['**/*.{js,css,html,svg,woff2}'] },
      manifest: {
        name: 'Hierba',
        short_name: 'Hierba',
        description: 'A recovery companion for a long comeback.',
        theme_color: '#FBFAF6',
        background_color: '#FBFAF6',
        display: 'standalone',
        orientation: 'portrait',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  server: { host: true },
})
