import type { Feature, FeatureCollection, LineString, Point, Polygon } from 'geojson'
import type { Coordinate, LayerId, LayerMetadata, PointSample } from './types'
import { windFromToTravel } from './lib'
import { sampleFromWindy } from './windy'

const START = Date.parse('2026-09-13T00:00:00.000Z')
export const forecastTimes = Array.from({ length: 25 }, (_, i) => new Date(START + i * 3_600_000).toISOString())
const coverage: [number, number, number, number] = [98.2, 6.0, 104.2, 14.6]

const layerDefinitions: Array<[LayerId, string, string, LayerMetadata['category'], LayerMetadata['directionConvention']?]> = [
  ['wind', 'ลม', 'kn', 'forecast', 'FROM'],
  ['wave', 'คลื่น', 'm', 'forecast'],
  ['rain', 'ฝน', 'mm/h', 'forecast'],
  ['current', 'กระแสน้ำผิวหน้า', 'm/s', 'forecast', 'TOWARD'],
  ['tide', 'น้ำขึ้นน้ำลง', 'm', 'forecast'],
  ['moon', 'แสงจันทร์', '%', 'astronomy'],
  ['zones', 'เขตพื้นที่', '', 'regulatory'],
]

export const layers: LayerMetadata[] = layerDefinitions.map(([id, displayName, unit, category, directionConvention]) => ({
  id: id as LayerId, displayName, unit, category: category as LayerMetadata['category'],
  directionConvention: directionConvention as LayerMetadata['directionConvention'], sourceName: 'ชุดข้อมูลจำลอง SIRINAPHA', isMock: true,
  updatedAt: '2026-09-13T00:00:00.000Z', availableTimes: category === 'forecast' ? forecastTimes : [], timeStep: category === 'forecast' ? 'PT1H' : undefined,
  resolutionValue: 10, resolutionUnit: 'km', coverage, qualityFlag: 'good', depth: id === 'current' ? 'ผิวน้ำ 0–1 m (จำลอง)' : undefined,
  verticalDatum: id === 'tide' ? 'Demo Chart Datum' : undefined,
}))

function valueFor(coordinate: Coordinate, layerId: LayerId, validAt: string) {
  const hour = Math.round((Date.parse(validAt) - START) / 3_600_000)
  const spatial = Math.sin(coordinate.latitude * 1.7 + coordinate.longitude * 0.31 + hour * 0.28)
  switch (layerId) {
    case 'wind': return 12 + spatial * 5
    case 'wave': return 1.1 + spatial * 0.55
    case 'rain': return Math.max(0, 5 + spatial * 7)
    case 'current': return Math.max(0.05, 0.42 + spatial * 0.25)
    case 'tide': return 1.05 + Math.sin(hour / 12 * Math.PI * 2) * 0.75
    case 'moon': return 62
    case 'zones': return 1
  }
}

const colorFor = (layer: LayerId, value: number) => {
  const scales: Record<LayerId, string[]> = {
    wind: ['#bcecf4', '#54c8db', '#198bc4', '#f6b93b', '#d95a3d'], wave: ['#e0f4fb', '#63c6e5', '#2475bd', '#7445a5'],
    rain: ['#e8f5e9', '#66bb6a', '#fdd835', '#fb8c00', '#d32f2f'], current: ['#d8f3f5', '#36c1c8', '#1578b8', '#ec7b42'],
    tide: ['#d8eef6', '#4da8ce', '#166aa6'], moon: ['#e8edf2'], zones: ['#d92d20'],
  }
  const normalized = layer === 'wind' ? value / 22 : layer === 'wave' ? value / 2 : layer === 'rain' ? value / 14 : layer === 'current' ? value / .75 : value / 2
  const scale = scales[layer]
  return scale[Math.min(scale.length - 1, Math.max(0, Math.floor(normalized * scale.length)))]!
}

export function overlayFor(layerId: LayerId, validAt: string): FeatureCollection<Point> {
  const features: Feature<Point>[] = []
  for (let latitude = 7; latitude <= 14; latitude += .45) for (let longitude = 99; longitude <= 103.5; longitude += .45) {
    const coordinate = { latitude, longitude }
    const value = valueFor(coordinate, layerId, validAt)
    features.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [longitude, latitude] }, properties: { value, color: colorFor(layerId, value) } })
  }
  return { type: 'FeatureCollection', features }
}

export function directionLines(layerId: LayerId, validAt: string): FeatureCollection<LineString> {
  if (layerId !== 'wind' && layerId !== 'current') return { type: 'FeatureCollection', features: [] }
  const hour = Math.round((Date.parse(validAt) - START) / 3_600_000)
  const features: Feature<LineString>[] = []
  for (let latitude = 7.5; latitude <= 14; latitude += .75) for (let longitude = 99.5; longitude <= 103; longitude += .75) {
    const direction = (layerId === 'wind' ? windFromToTravel((35 + hour * 4 + latitude * 3) % 360) : (70 + hour * 3 + longitude) % 360)
    const radians = direction * Math.PI / 180
    features.push({ type: 'Feature', geometry: { type: 'LineString', coordinates: [[longitude, latitude], [longitude + Math.sin(radians) * .18, latitude + Math.cos(radians) * .18]] }, properties: {} })
  }
  return { type: 'FeatureCollection', features }
}

export const zoneFeatures: FeatureCollection<Polygon> = { type: 'FeatureCollection', features: [{
  type: 'Feature', properties: { name: 'เขตตัวอย่าง', isMock: true }, geometry: { type: 'Polygon', coordinates: [[[100.4, 11.5], [101.6, 11.2], [101.9, 12.2], [100.8, 12.6], [100.4, 11.5]]] },
}] }

export const marineService = {
  metadata: () => layers,
  async sampleAtPoint(coordinate: Coordinate, layerId: LayerId, validAt: string, signal?: AbortSignal): Promise<PointSample> {
    const windySample = await sampleFromWindy(coordinate, layerId, validAt, signal)
    if (windySample) return windySample
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(resolve, 90)
      signal?.addEventListener('abort', () => { clearTimeout(timer); reject(new DOMException('Aborted', 'AbortError')) }, { once: true })
    })
    const hour = Math.round((Date.parse(validAt) - START) / 3_600_000)
    const missing = hour === 7 && layerId === 'rain'
    const value = missing ? null : valueFor(coordinate, layerId, validAt)
    return {
      coordinate, layerId, value, validAt, updatedAt: '2026-09-13T00:00:00.000Z', sourceName: 'ชุดข้อมูลจำลอง SIRINAPHA',
      qualityFlag: missing ? 'missing' : hour > 20 ? 'stale' : 'good', unit: layers.find(layer => layer.id === layerId)?.unit ?? '',
      direction: layerId === 'wind' ? (35 + hour * 4 + coordinate.latitude * 3) % 360 : layerId === 'current' ? (70 + hour * 3 + coordinate.longitude) % 360 : undefined,
      period: layerId === 'wave' ? 6.8 : undefined, depth: layerId === 'current' ? 'ผิวน้ำ 0–1 m (จำลอง)' : undefined,
    }
  },
}
