import { describe, expect, it } from 'vitest'
import { calculateFuel, csvEscape, knToKmh, nmToKm, parseCoordinate, windFromToTravel } from './lib'

describe('fuel calculation', () => {
  it('matches the 24 NM verification fixture', () => {
    const result = calculateFuel({ distanceNm: 24, distanceIsOneWay: false, speedKn: 8, fishingHours: 2, transitBurnLph: 12, fishingBurnLph: 12, priceTHBPerLitre: 32, reservePercent: 10 })
    expect(result.travelHours).toBe(3)
    expect(result.baseFuelLitres).toBe(60)
    expect(result.reserveLitres).toBe(6)
    expect(result.totalFuelLitres).toBe(66)
    expect(result.estimatedCostTHB).toBe(2112)
  })
  it('rejects zero speed', () => expect(() => calculateFuel({ distanceNm: 24, distanceIsOneWay: false, speedKn: 0, fishingHours: 2, transitBurnLph: 12, fishingBurnLph: 12, priceTHBPerLitre: 32, reservePercent: 10 })).toThrow())
})

describe('coordinates', () => {
  it('parses decimal lat/lon', () => expect(parseCoordinate('12.6500, 100.8500')).toEqual({ latitude: 12.65, longitude: 100.85 }))
  it('parses DMS lat/lon', () => expect(parseCoordinate('12°39\'00"N 100°51\'00"E')).toEqual({ latitude: 12.65, longitude: 100.85 }))
  it('rejects out-of-range values', () => expect(() => parseCoordinate('91, 100')).toThrow('ละติจูด'))
})

describe('canonical conversions', () => {
  it('converts nautical units without cumulative rounding', () => { expect(nmToKm(1)).toBe(1.852); expect(knToKmh(1)).toBe(1.852) })
  it('converts meteorological FROM to travel direction', () => { expect(windFromToTravel(0)).toBe(180); expect(windFromToTravel(180)).toBe(0) })
  it('escapes CSV text', () => expect(csvEscape('จุด "A", ทดสอบ')).toBe('"จุด ""A"", ทดสอบ"'))
})
