import type { IncomingMessage, ServerResponse } from 'node:http'
import react from '@vitejs/plugin-react'
import { loadEnv, type Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

const WINDY_PATH = '/api/windy/point-forecast'
const WINDY_ENDPOINT = 'https://api.windy.com/api/point-forecast/v2'
const allowedParameters = new Set(['wind', 'precip', 'waves', 'currents'])
const allowedModels = new Set(['gfs', 'gfsWave', 'cmems'])

function json(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.end(JSON.stringify(body))
}

function windyPointProxy(key: string | undefined): Plugin {
  const middleware = async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    // ไม่ handle WebSocket upgrades — ปล่อยให้ Vite HMR จัดการเอง
    if ((req as IncomingMessage & { upgrade?: boolean }).upgrade) return next()
    if (req.url?.split('?')[0] !== WINDY_PATH) return next()

    // เพิ่ม CORS Headers สำหรับรองรับ Browser/DevTools
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type')

    if (req.method === 'OPTIONS') {
      res.statusCode = 204
      return res.end()
    }

    if (req.method !== 'POST') return json(res, 405, { error: 'method_not_allowed' })
    if (!key) {
      console.warn('⚠️ [Windy Proxy] Missing WINDY_POINT_FORECAST_KEY in .env file')
      return json(res, 503, { error: 'windy_not_configured' })
    }

    try {
      let raw = ''
      for await (const chunk of req) {
        raw += chunk
        if (raw.length > 8_192) return json(res, 413, { error: 'request_too_large' })
      }
      const body = JSON.parse(raw) as Record<string, unknown>
      const lat = body.lat
      const lon = body.lon
      const model = body.model
      const parameters = body.parameters
      const levels = body.levels
      const valid =
        typeof lat === 'number' &&
        lat >= -90 &&
        lat <= 90 &&
        typeof lon === 'number' &&
        lon >= -180 &&
        lon <= 180 &&
        typeof model === 'string' &&
        allowedModels.has(model) &&
        Array.isArray(parameters) &&
        parameters.length > 0 &&
        parameters.every(value => typeof value === 'string' && allowedParameters.has(value)) &&
        Array.isArray(levels) &&
        levels.length === 1 &&
        levels[0] === 'surface'

      if (!valid) return json(res, 400, { error: 'invalid_forecast_request' })

      const upstream = await fetch(WINDY_ENDPOINT, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ lat, lon, model, parameters, levels, key }),
      })

      res.statusCode = upstream.status
      res.setHeader('content-type', upstream.headers.get('content-type') ?? 'application/json; charset=utf-8')
      res.setHeader('cache-control', 'no-store')
      res.end(Buffer.from(await upstream.arrayBuffer()))
    } catch (err) {
      console.error('❌ [Windy Proxy Error]:', err)
      json(res, 502, { error: 'windy_upstream_unavailable' })
    }
  }

  return {
    name: 'sirinapha-windy-point-proxy',
    configureServer(server) { server.middlewares.use(middleware) },
    configurePreviewServer(server) { server.middlewares.use(middleware) },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), windyPointProxy(env.WINDY_POINT_FORECAST_KEY)],
    server: {
      strictPort: true,
      hmr: {
        protocol: 'ws',
        host: 'localhost',
        port: 5173,
        clientPort: 5173,
      },
    },
    build: {},
    test: { environment: 'node', include: ['src/**/*.test.ts'] },
  }
})