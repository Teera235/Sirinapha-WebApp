import { useEffect, useRef, useState, memo } from 'react'
import { Crosshair } from 'lucide-react'
import type { Coordinate, LayerId } from './types'

const WINDY_OVERLAY: Record<LayerId, string> = {
  wind: 'wind',
  wave: 'waves',
  rain: 'rain',
  current: 'currents',
  tide: 'wind',
  moon: 'wind',
  zones: 'wind',
}

function buildWindyUrl(center: Coordinate, layerId: LayerId): string {
  const { latitude: lat, longitude: lon } = center
  const overlay = WINDY_OVERLAY[layerId]
  const params = new URLSearchParams({
    lat: lat.toFixed(4),
    lon: lon.toFixed(4),
    detailLat: lat.toFixed(4),
    detailLon: lon.toFixed(4),
    zoom: '7',
    level: 'surface',
    overlay,
    menu: '',
    message: 'false',
    marker: 'true',
    calendar: 'now',
    pressure: '',
    type: 'map',
    location: 'coordinates',
    detail: 'false',
    metricWind: 'default',
    metricTemp: 'default',
    radarRange: '-1',
  })
  return `https://embed.windy.com/embed2.html?${params.toString()}`
}

interface Props {
  layerId: LayerId
  selected: Coordinate
  flyTo?: Coordinate | null
  onSelect?: (coordinate: Coordinate) => void
  /** เมื่อ true ปุ่มเลือกจุดจะซ่อนตัว (popup sheet กำลังแสดงอยู่) */
  hideSelectBtn?: boolean
}

export const WindyMap = memo(function WindyMap({ layerId, selected, flyTo, onSelect, hideSelectBtn }: Props) {
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const overlayRef = useRef<HTMLDivElement>(null)
  const lastCenterRef = useRef<Coordinate>(selected)
  const lastLayerRef = useRef<LayerId>(layerId)
  const [selectMode, setSelectMode] = useState(false)

  const center = flyTo ?? selected

  useEffect(() => {
    const iframe = iframeRef.current
    if (!iframe) return
    const layerChanged = lastLayerRef.current !== layerId
    const centerChanged =
      Math.abs(lastCenterRef.current.latitude - center.latitude) > 0.001 ||
      Math.abs(lastCenterRef.current.longitude - center.longitude) > 0.001
    if (layerChanged || centerChanged) {
      iframe.src = buildWindyUrl(center, layerId)
      lastCenterRef.current = center
      lastLayerRef.current = layerId
    }
  }, [layerId, center])

  // ปิด selectMode อัตโนมัติเมื่อ popup เปิด
  useEffect(() => {
    if (hideSelectBtn) setSelectMode(false)
  }, [hideSelectBtn])

  const handleOverlayClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!overlayRef.current || !onSelect) return
    const rect = overlayRef.current.getBoundingClientRect()
    const degPerPixel = 0.012
    const deltaLon = (e.clientX - rect.left - rect.width / 2) * degPerPixel
    const deltaLat = -(e.clientY - rect.top - rect.height / 2) * degPerPixel
    onSelect({
      latitude: Number((center.latitude + deltaLat).toFixed(4)),
      longitude: Number((center.longitude + deltaLon).toFixed(4)),
    })
    setSelectMode(false)
  }

  return (
    <>
      <iframe
        ref={iframeRef}
        className="map-canvas windy-iframe"
        src={buildWindyUrl(center, layerId)}
        title="Windy แผนที่พยากรณ์อากาศทะเล"
        frameBorder="0"
        allow="geolocation; fullscreen"
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
        style={{ pointerEvents: selectMode ? 'none' : 'auto' }}
        aria-label="แผนที่ Windy.com"
      />

      {selectMode && (
        <div
          ref={overlayRef}
          onClick={handleOverlayClick}
          className="windy-select-overlay"
          role="button"
          tabIndex={0}
          aria-label="แตะบนแผนที่เพื่อเลือกพิกัด"
          onKeyDown={e => e.key === 'Escape' && setSelectMode(false)}
        />
      )}

      {/* ซ่อนปุ่มเมื่อ popup sheet เปิดอยู่ */}
      {!hideSelectBtn && (
        <button
          type="button"
          className={`windy-select-btn${selectMode ? ' active' : ''}`}
          onClick={() => setSelectMode(v => !v)}
          aria-label={selectMode ? 'ยกเลิกการเลือกพิกัด' : 'เลือกพิกัดบนแผนที่'}
          aria-pressed={selectMode}
        >
          <Crosshair size={18} aria-hidden="true" />
          <span>{selectMode ? 'แตะที่แผนที่' : 'เลือกจุด'}</span>
        </button>
      )}
    </>
  )
})
