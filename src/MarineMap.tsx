import { useEffect, useRef } from 'react'
import { AttributionControl, Map as MapLibreMap, Marker, NavigationControl, type GeoJSONSource, type MapMouseEvent, type StyleSpecification } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { directionLines, overlayFor, zoneFeatures } from './marine'
import type { Coordinate, LayerId } from './types'

const land = {
  type: 'FeatureCollection', features: [
    { type: 'Feature', properties: { name: 'ประเทศไทย' }, geometry: { type: 'Polygon', coordinates: [[[97, 6], [99.2, 6], [99.8, 8.5], [100, 10.5], [99.4, 12], [99.5, 15.5], [97, 15.5], [97, 6]]] } },
    { type: 'Feature', properties: { name: 'อินโดจีน' }, geometry: { type: 'Polygon', coordinates: [[[103.1, 9], [104.8, 8], [105, 15.5], [102.7, 15.5], [103.1, 9]]] } },
    { type: 'Feature', properties: { name: 'คาบสมุทรมลายู' }, geometry: { type: 'Polygon', coordinates: [[[99.2, 6], [101, 6], [101.2, 8.4], [100, 10.5], [99.2, 6]]] } },
  ],
} as GeoJSON.FeatureCollection<GeoJSON.Polygon>

const grid = (() => {
  const features: GeoJSON.Feature<GeoJSON.LineString>[] = []
  for (let lat = 6; lat <= 15; lat += 1) features.push({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [[98, lat], [104.5, lat]] } })
  for (let lon = 98; lon <= 104; lon += 1) features.push({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [[lon, 6], [lon, 15]] } })
  return { type: 'FeatureCollection', features } as GeoJSON.FeatureCollection<GeoJSON.LineString>
})()

const emptyPoints: GeoJSON.FeatureCollection<GeoJSON.Point> = { type: 'FeatureCollection', features: [] }
const emptyLines: GeoJSON.FeatureCollection<GeoJSON.LineString> = { type: 'FeatureCollection', features: [] }

const style: StyleSpecification = {
  version: 8,
  sources: {
    land: { type: 'geojson', data: land }, grid: { type: 'geojson', data: grid }, zones: { type: 'geojson', data: zoneFeatures },
    overlay: { type: 'geojson', data: emptyPoints }, directions: { type: 'geojson', data: emptyLines },
  },
  layers: [
    { id: 'sea', type: 'background', paint: { 'background-color': '#c8eaf4' } },
    { id: 'overlay', type: 'circle', source: 'overlay', paint: { 'circle-radius': 28, 'circle-blur': .7, 'circle-opacity': .7, 'circle-color': ['get', 'color'] } },
    { id: 'land', type: 'fill', source: 'land', paint: { 'fill-color': '#e8e4d2', 'fill-outline-color': '#8099a2' } },
    { id: 'grid', type: 'line', source: 'grid', paint: { 'line-color': '#6c9fac', 'line-opacity': .25, 'line-width': 1 } },
    { id: 'zones-context', type: 'line', source: 'zones', paint: { 'line-color': '#b42318', 'line-width': 2, 'line-dasharray': [2, 2] } },
    { id: 'zone-fill', type: 'fill', source: 'zones', layout: { visibility: 'none' }, paint: { 'fill-color': '#d92d20', 'fill-opacity': .22 } },
    { id: 'directions', type: 'line', source: 'directions', paint: { 'line-color': '#ffffff', 'line-width': 2, 'line-opacity': .85 } },
  ],
}

interface Props {
  layerId: LayerId
  validAt: string
  selected: Coordinate
  onSelect: (coordinate: Coordinate) => void
  flyTo?: Coordinate | null
}

export function MarineMap({ layerId, validAt, selected, onSelect, flyTo }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const markerRef = useRef<Marker | null>(null)

  useEffect(() => {
    if (!container.current || mapRef.current) return
    const map = new MapLibreMap({ container: container.current, style, center: [100.85, 12.65], zoom: 5.3, attributionControl: false, maxBounds: [[97.5, 5.5], [105, 15.8]] })
    map.addControl(new NavigationControl({ showCompass: true }), 'bottom-right')
    map.addControl(new AttributionControl({ compact: true, customAttribution: 'แผนที่ภูมิศาสตร์สังเคราะห์ • ข้อมูลตัวอย่าง' }))
    map.on('click', (event: MapMouseEvent) => onSelect({ latitude: event.lngLat.lat, longitude: event.lngLat.lng }))
    mapRef.current = map
    return () => { markerRef.current?.remove(); map.remove(); mapRef.current = null }
  }, [onSelect])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const update = () => {
      ;(map.getSource('overlay') as GeoJSONSource)?.setData(layerId === 'zones' || layerId === 'moon' ? emptyPoints : overlayFor(layerId, validAt))
      ;(map.getSource('directions') as GeoJSONSource)?.setData(directionLines(layerId, validAt))
      map.setLayoutProperty('zone-fill', 'visibility', layerId === 'zones' ? 'visible' : 'none')
    }
    if (map.isStyleLoaded()) update(); else map.once('load', update)
  }, [layerId, validAt])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    markerRef.current?.remove()
    const element = document.createElement('div')
    element.className = 'selected-marker'
    element.setAttribute('aria-hidden', 'true')
    markerRef.current = new Marker({ element }).setLngLat([selected.longitude, selected.latitude]).addTo(map)
  }, [selected])

  useEffect(() => { if (flyTo && mapRef.current) mapRef.current.flyTo({ center: [flyTo.longitude, flyTo.latitude], zoom: 8, essential: false }) }, [flyTo])

  return <div ref={container} className="map-canvas" aria-label="แผนที่อ่าวไทยแบบโต้ตอบ เลือกจุดด้วยการแตะแผนที่" />
}
