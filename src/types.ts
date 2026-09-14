export type Coordinate = { latitude: number; longitude: number }
export type LayerId = 'wind' | 'wave' | 'rain' | 'current' | 'tide' | 'moon' | 'zones'
export type QualityFlag = 'good' | 'stale' | 'missing' | 'error'

export interface LayerMetadata {
  id: LayerId
  category: 'forecast' | 'astronomy' | 'regulatory'
  displayName: string
  sourceName: string
  isMock: true
  unit: string
  updatedAt: string
  availableTimes: string[]
  timeStep?: string
  resolutionValue?: number
  resolutionUnit?: 'km'
  coverage: [number, number, number, number]
  qualityFlag: QualityFlag
  directionConvention?: 'FROM' | 'TOWARD'
  depth?: string
  verticalDatum?: string
}

export interface PointSample {
  coordinate: Coordinate
  layerId: LayerId
  value: number | null
  validAt: string
  updatedAt: string
  sourceName: string
  qualityFlag: QualityFlag
  unit: string
  direction?: number
  period?: number
  depth?: string
}

export interface SavedSpot {
  id: string
  name: string
  latitude: number
  longitude: number
  tags: string[]
  notes: string
  createdAt: string
  updatedAt: string
  syncStatus: 'stored-on-device'
}

export interface SpeciesEntry {
  id: string
  speciesName: string
  quantity: number
  unit: 'kg' | 'count'
}

export interface CatchEvent {
  id: string
  spotId?: string
  coordinateSnapshot: Coordinate
  occurredAt: string
  vesselId?: string
  tripId?: string
  gear: string
  notes: string
  speciesEntries: SpeciesEntry[]
}

export interface OfflinePackage {
  id: string
  name: string
  boundingBox: [number, number, number, number]
  spotId?: string
  layerIds: LayerId[]
  timeRange: [string, string]
  version: number
  assetManifest: string[]
  estimatedBytes: number
  storedBytes: number
  downloadedAt?: string
  state: 'queued' | 'downloading' | 'paused' | 'failed' | 'partial' | 'ready' | 'deleting'
  lastError?: string
  coverageValidUntil: string
  dataUpdatedAt: string
}

export interface NotificationItem {
  id: string
  title: string
  body: string
  createdAt: string
  read: boolean
  sample: true
  destination?: { type: 'spot' | 'package' | 'map'; id?: string }
}

export interface Vessel {
  id: string
  name: string
  cruisingSpeedKn: number
  fuelBurnLph: number
  tankCapacityL?: number
  defaultReservePercent: number
}

export interface FuelInput {
  distanceNm: number
  distanceIsOneWay: boolean
  speedKn: number
  fishingHours: number
  transitBurnLph: number
  fishingBurnLph: number
  priceTHBPerLitre: number
  reservePercent: number
}

export interface FuelEstimate {
  travelHours: number
  baseFuelLitres: number
  reserveLitres: number
  totalFuelLitres: number
  estimatedCostTHB: number
}

export interface UserPreferences {
  id: 'preferences'
  distanceUnit: 'NM' | 'km'
  speedUnit: 'kn' | 'km/h'
  theme: 'light' | 'dark'
  notifications: boolean
}

export interface OutboxMutation {
  id: string
  entityType: 'spot' | 'catch'
  entityId: string
  operation: 'upsert' | 'delete'
  createdAt: string
  payload: unknown
}
