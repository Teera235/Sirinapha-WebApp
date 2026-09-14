import type { Coordinate, LayerId, PointSample } from './types'

const POINT_FORECAST_PATH = '/api/windy/point-forecast'
const KNOTS_PER_METRE_PER_SECOND = 1.943844

type WindyResponse = {
  ts: number[]
  units: Record<string, string | null>
  [key: string]: number[] | number[] | Record<string, string | null>
}

type WindyRequest = {
  model: 'gfs' | 'gfsWave' | 'cmems'
  parameters: Array<'wind' | 'precip' | 'waves' | 'currents'>
  levels: ['surface']
}

const requestFor = (layerId: LayerId): WindyRequest | null => {
  switch (layerId) {
    case 'wind': return { model: 'gfs', parameters: ['wind'], levels: ['surface'] }
    case 'rain': return { model: 'gfs', parameters: ['precip'], levels: ['surface'] }
    case 'wave': return { model: 'gfsWave', parameters: ['waves'], levels: ['surface'] }
    case 'current': return { model: 'cmems', parameters: ['currents'], levels: ['surface'] }
    default: return null
  }
}

const seriesAt = (response: WindyResponse, key: string, index: number) => {
  const series = response[key]
  if (!Array.isArray(series)) return null
  const value = series[index]
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

const directionToward = (eastward: number, northward: number) => (Math.atan2(eastward, northward) * 180 / Math.PI + 360) % 360

const rainRate = (value: number, unit: string | null | undefined) => {
  if (unit === 'm') return value * 1000 / 3
  return value / 3
}

export async function sampleFromWindy(coordinate: Coordinate, layerId: LayerId, requestedAt: string, signal?: AbortSignal): Promise<PointSample | null> {
  const request = requestFor(layerId)
  if (!request || typeof window === 'undefined') return null

  // ถ้าเคยได้ 503 (proxy ไม่มี key) ให้ skip ทุก request ในครั้งต่อไปทันที
  if (typeof sessionStorage !== 'undefined' && sessionStorage.getItem('windy-unavailable') === '1') return null

  try {
    const response = await fetch(POINT_FORECAST_PATH, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ lat: coordinate.latitude, lon: coordinate.longitude, ...request }),
      signal,
    })
    if (response.status === 204) return null
    if (response.status === 503) {
      // proxy ไม่มี key — mark ไว้ใน session เพื่อ skip request ครั้งต่อไป
      if (typeof sessionStorage !== 'undefined') sessionStorage.setItem('windy-unavailable', '1')
      return null
    }
    if (!response.ok) throw new Error(`Windy proxy returned ${response.status}`)

    const payload = await response.json() as WindyResponse
    if (!Array.isArray(payload.ts) || payload.ts.length === 0) return null
    const requestedTime = Date.parse(requestedAt)
    const index = payload.ts.reduce((best, value, current) => Math.abs(value - requestedTime) < Math.abs(payload.ts[best]! - requestedTime) ? current : best, 0)
    const validAt = new Date(payload.ts[index]!).toISOString()
    const common = { coordinate, layerId, validAt, updatedAt: new Date().toISOString(), sourceName: `Windy Point Forecast API • ${request.model}`, qualityFlag: 'good' as const }

    if (layerId === 'wind') {
      const u = seriesAt(payload, 'wind_u-surface', index)
      const v = seriesAt(payload, 'wind_v-surface', index)
      if (u === null || v === null) return null
      return { ...common, value: Math.hypot(u, v) * KNOTS_PER_METRE_PER_SECOND, unit: 'kn', direction: (directionToward(u, v) + 180) % 360 }
    }
    if (layerId === 'wave') {
      const value = seriesAt(payload, 'waves_height-surface', index)
      if (value === null) return null
      return { ...common, value, unit: 'm', direction: seriesAt(payload, 'waves_direction-surface', index) ?? undefined, period: seriesAt(payload, 'waves_period-surface', index) ?? undefined }
    }
    if (layerId === 'rain') {
      const value = seriesAt(payload, 'past3hprecip-surface', index)
      if (value === null) return null
      return { ...common, value: rainRate(value, payload.units['past3hprecip-surface']), unit: 'mm/h' }
    }
    const u = seriesAt(payload, 'seacurrents_u-surface', index)
    const v = seriesAt(payload, 'seacurrents_v-surface', index)
    if (u === null || v === null) return null
    return { ...common, value: Math.hypot(u, v), unit: 'm/s', direction: directionToward(u, v), depth: 'ผิวน้ำ • Windy/CMEMS' }
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    return null
  }
}
