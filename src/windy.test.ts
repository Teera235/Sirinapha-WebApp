import { afterEach, describe, expect, it, vi } from 'vitest'
import { sampleFromWindy } from './windy'

afterEach(() => vi.unstubAllGlobals())

describe('Windy point forecast adapter', () => {
  it('converts wind vectors from m/s to knots and FROM direction', async () => {
    vi.stubGlobal('window', {})
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({
      ts: [Date.parse('2026-09-13T07:00:00.000Z')],
      units: { 'wind_u-surface': 'm*s-1', 'wind_v-surface': 'm*s-1' },
      'wind_u-surface': [3],
      'wind_v-surface': [4],
    }), { status: 200, headers: { 'content-type': 'application/json' } })))

    const sample = await sampleFromWindy({ latitude: 12.65, longitude: 100.85 }, 'wind', '2026-09-13T07:00:00.000Z')

    expect(sample?.value).toBeCloseTo(9.71922, 4)
    expect(sample?.direction).toBeCloseTo(216.87, 2)
    expect(sample?.unit).toBe('kn')
    expect(sample?.sourceName).toContain('Windy Point Forecast API')
  })

  it('returns null when the server-side key is not configured', async () => {
    vi.stubGlobal('window', {})
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{"error":"windy_not_configured"}', { status: 503 })))

    await expect(sampleFromWindy({ latitude: 12.65, longitude: 100.85 }, 'wave', '2026-09-13T07:00:00.000Z')).resolves.toBeNull()
  })
})
