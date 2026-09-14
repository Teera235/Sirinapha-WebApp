import type { Coordinate, FuelEstimate, FuelInput } from './types'

const finite = (value: number, name: string, allowZero = true) => {
  if (!Number.isFinite(value) || value < 0 || (!allowZero && value === 0)) throw new Error(`${name} ไม่ถูกต้อง`)
}

export function calculateFuel(input: FuelInput): FuelEstimate {
  finite(input.distanceNm, 'ระยะทาง')
  finite(input.speedKn, 'ความเร็ว', false)
  finite(input.fishingHours, 'ชั่วโมงทำประมง')
  finite(input.transitBurnLph, 'อัตราสิ้นเปลืองขณะเดินทาง')
  finite(input.fishingBurnLph, 'อัตราสิ้นเปลืองขณะทำประมง')
  finite(input.priceTHBPerLitre, 'ราคาน้ำมัน')
  finite(input.reservePercent, 'น้ำมันสำรอง')
  const totalDistanceNm = input.distanceNm * (input.distanceIsOneWay ? 2 : 1)
  const travelHours = totalDistanceNm / input.speedKn
  const baseFuelLitres = travelHours * input.transitBurnLph + input.fishingHours * input.fishingBurnLph
  const reserveLitres = baseFuelLitres * input.reservePercent / 100
  const totalFuelLitres = baseFuelLitres + reserveLitres
  return { travelHours, baseFuelLitres, reserveLitres, totalFuelLitres, estimatedCostTHB: totalFuelLitres * input.priceTHBPerLitre }
}

export const nmToKm = (nm: number) => nm * 1.852
export const knToKmh = (kn: number) => kn * 1.852
export const windFromToTravel = (degreesFrom: number) => (degreesFrom + 180) % 360

function dmsPart(degrees: string, minutes: string, seconds: string, hemisphere: string) {
  const value = Number(degrees) + Number(minutes) / 60 + Number(seconds) / 3600
  return /[SW]/i.test(hemisphere) ? -value : value
}

export function parseCoordinate(input: string): Coordinate {
  const normalized = input.trim().replace(/,/g, ' ')
  const decimal = normalized.match(/^([+-]?\d+(?:\.\d+)?)\s+([+-]?\d+(?:\.\d+)?)$/)
  let latitude: number
  let longitude: number
  if (decimal) {
    latitude = Number(decimal[1])
    longitude = Number(decimal[2])
  } else {
    const dms = normalized.match(/^(\d{1,2})[°\s]+(\d{1,2})['′\s]+(\d{1,2}(?:\.\d+)?)["″\s]*([NS])\s+(\d{1,3})[°\s]+(\d{1,2})['′\s]+(\d{1,2}(?:\.\d+)?)["″\s]*([EW])$/i)
    if (!dms) throw new Error('ใช้รูปแบบ 12.6500, 100.8500 หรือ 12°39\'00"N 100°51\'00"E')
    latitude = dmsPart(dms[1]!, dms[2]!, dms[3]!, dms[4]!)
    longitude = dmsPart(dms[5]!, dms[6]!, dms[7]!, dms[8]!)
  }
  if (Math.abs(latitude) > 90) throw new Error('ละติจูดต้องอยู่ระหว่าง -90 ถึง 90')
  if (Math.abs(longitude) > 180) throw new Error('ลองจิจูดต้องอยู่ระหว่าง -180 ถึง 180')
  return { latitude, longitude }
}

export const formatCoordinate = ({ latitude, longitude }: Coordinate) => `${latitude.toFixed(4)} N, ${longitude.toFixed(4)} E`
export const formatBangkok = (iso: string, options?: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('th-TH', {
  timeZone: 'Asia/Bangkok', dateStyle: 'medium', timeStyle: 'short', ...options,
}).format(new Date(iso))

export function distanceKm(a: Coordinate, b: Coordinate) {
  const radians = (degree: number) => degree * Math.PI / 180
  const dLat = radians(b.latitude - a.latitude)
  const dLon = radians(b.longitude - a.longitude)
  const lat1 = radians(a.latitude)
  const lat2 = radians(b.latitude)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
}

export const csvEscape = (value: unknown) => `"${String(value ?? '').replaceAll('"', '""')}"`
export function spotCsv(name: string, coordinate: Coordinate, notes: string) {
  return ['name,latitude,longitude,notes', [name, coordinate.latitude, coordinate.longitude, notes].map(csvEscape).join(',')].join('\n')
}
