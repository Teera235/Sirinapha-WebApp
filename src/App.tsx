import { lazy, Suspense, type FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Anchor, Bell, BookOpen, Check, ChevronLeft, CloudDownload, Compass, Copy, Database, Download,
  Eye, Fish, Fuel, Info, LocateFixed, LockKeyhole, Map, MapPin, Menu, Moon, Navigation, Plus,
  Search, Settings, ShieldCheck, Trash2, UserRound, Waves, Wind, X,
} from 'lucide-react'
import { calculateFuel, distanceKm, formatBangkok, formatCoordinate, parseCoordinate, spotCsv } from './lib'
import { forecastTimes, layers, marineService } from './marine'
import { localRepository } from './storage'
import type { CatchEvent, Coordinate, FuelInput, LayerId, NotificationItem, OfflinePackage, PointSample, SavedSpot, SpeciesEntry, UserPreferences } from './types'

const DEFAULT_COORDINATE: Coordinate = { latitude: 12.65, longitude: 100.85 }
type Tab = 'map' | 'spots' | 'catch' | 'profile'
const defaults: UserPreferences = { id: 'preferences', distanceUnit: 'NM', speedUnit: 'kn', theme: 'light', notifications: true }
const layerIcon: Record<LayerId, typeof Wind> = { wind: Wind, wave: Waves, rain: CloudDownload, current: Navigation, tide: Anchor, moon: Moon, zones: MapPin }
const MarineMap = lazy(() => import('./MarineMap').then(module => ({ default: module.MarineMap })))

function Logo({ compact = false }: { compact?: boolean }) {
  return <div className={`brand ${compact ? 'brand-compact' : ''}`}><img src="/logo-image.svg" alt="" width="72" height="72" /><div><strong>SIRINAPHA</strong><span>Baan-Pla Link</span></div></div>
}

function Login({ onDemo }: { onDemo: () => void }) {
  return <main className="login-shell" id="main-content" tabIndex={-1}>
    <section className="login-card" aria-labelledby="login-title">
      <header className="login-brand">
        <img className="login-logo" src="/logo-name.svg" alt="SIRINAPHA Marine Decision Map" width="188" height="188" />
        <h1 id="login-title" className="visually-hidden">เข้าสู่ระบบ SIRINAPHA</h1>
      </header>
      <form className="login-form" onSubmit={(event) => event.preventDefault()} aria-describedby="auth-status">
        <fieldset disabled className="disabled-auth"><legend className="visually-hidden">เข้าสู่ระบบ — ยังไม่เชื่อมบริการจริง</legend>
          <label className="auth-field" htmlFor="email"><span className="visually-hidden">อีเมล</span><UserRound aria-hidden="true" /><input id="email" type="email" autoComplete="email" placeholder="อีเมล / Email" /></label>
          <label className="auth-field" htmlFor="password"><span className="visually-hidden">รหัสผ่าน</span><LockKeyhole aria-hidden="true" /><input id="password" type="password" autoComplete="current-password" placeholder="รหัสผ่าน / Password" /><Eye className="auth-field-action" aria-hidden="true" /></label>
          <button className="auth-submit" type="submit">เข้าสู่ระบบ</button>
        </fieldset>
      </form>
      <p className="auth-status" id="auth-status"><Info size={17} aria-hidden="true" />ระบบบัญชียังไม่เปิดใช้งานในต้นแบบนี้</p>
      <div className="login-divider"><span>หรือเข้าสู่ระบบด้วย</span></div>
      <div className="provider-row" aria-label="ผู้ให้บริการที่ยังไม่เชื่อมต่อ"><button className="line-provider" type="button" disabled><span aria-hidden="true">LINE</span>LINE</button><button className="facebook-provider" type="button" disabled><span aria-hidden="true">f</span>Facebook</button></div>
      <div className="demo-access">
        <span>ต้องการทดลองใช้ก่อน?</span>
        <button className="button primary demo-button" type="button" onClick={onDemo}>เข้าใช้งานโหมดตัวอย่าง</button>
        <small>ข้อมูลจะถูกเก็บในอุปกรณ์นี้เท่านั้น ไม่มีบัญชีหรือการซิงก์เซิร์ฟเวอร์</small>
      </div>
    </section>
  </main>
}

function BottomNav({ active, onChange }: { active: Tab; onChange: (tab: Tab) => void }) {
  const items: [Tab, string, typeof Map][] = [
    ['map', 'แผนที่', Map],
    ['spots', 'จุดของฉัน', MapPin],
    ['catch', 'บันทึกจับปลา', Fish],
    ['profile', 'เพิ่มเติม', Menu],
  ]
  return (
    <nav className="bottom-nav" aria-label="เมนูหลัก">
      <ul role="list">
        {items.map(([id, label, Icon]) => (
          <li key={id}>
            <button type="button" className={active === id ? 'active' : ''} aria-current={active === id ? 'page' : undefined} onClick={() => onChange(id)}>
              <span className="bottom-nav-icon-wrap">
                <Icon aria-hidden="true" />
              </span>
              <span>{label}</span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function ScreenHeader({ title, back, action }: { title: string; back?: () => void; action?: React.ReactNode }) {
  return (
    <header className="screen-header">
      {back
        ? <button className="icon-button" type="button" onClick={back} aria-label="ย้อนกลับ"><ChevronLeft /></button>
        : <Logo compact />}
      <h1>{title}</h1>
      <div className="header-action">{action}</div>
    </header>
  )
}

function Badge({ children, tone = 'info' }: { children: React.ReactNode; tone?: 'info' | 'success' | 'warning' | 'danger' }) { return <span className={`badge ${tone}`}>{children}</span> }
function EmptyState({ icon: Icon, title, body }: { icon: typeof MapPin; title: string; body: string }) { return <div className="empty-state"><Icon aria-hidden="true" /><h2>{title}</h2><p>{body}</p></div> }

export default function App() {
  const [authenticated, setAuthenticated] = useState(() => localStorage.getItem('sirinapha-demo') === 'true')
  const [activeTab, setActiveTab] = useState<Tab>('map')
  const [layerId, setLayerId] = useState<LayerId>('wind')
  const [timeIndex, setTimeIndex] = useState(7)
  const [selected, setSelected] = useState(DEFAULT_COORDINATE)
  const [flyTo, setFlyTo] = useState<Coordinate | null>(null)
  const [sample, setSample] = useState<PointSample | null>(null)
  const [sampleState, setSampleState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [spots, setSpots] = useState<SavedSpot[]>([])
  const [catches, setCatches] = useState<CatchEvent[]>([])
  const [packages, setPackages] = useState<OfflinePackage[]>([])
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [preferences, setPreferences] = useState<UserPreferences>(defaults)
  const [spotDetailId, setSpotDetailId] = useState<string | null>(null)
  const [inboxOpen, setInboxOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [manualCopy, setManualCopy] = useState('')
  
  // ควบคุมการแสดงผลของ Popup sheet บนหน้าแผนที่ (เริ่มต้นให้ปิดไว้)
  const [isSheetOpen, setIsSheetOpen] = useState(false)

  const layerDialog = useRef<HTMLDialogElement>(null)
  const saveDialog = useRef<HTMLDialogElement>(null)
  const offlineDialog = useRef<HTMLDialogElement>(null)
  const validAt = forecastTimes[timeIndex]!
  const metadata = layers.find(layer => layer.id === layerId)!

  const refresh = useCallback(async () => {
    try {
      const [nextSpots, nextCatches, nextPackages, nextNotifications, savedPreferences] = await Promise.all([
        localRepository.all('spots').catch(() => []),
        localRepository.all('catches').catch(() => []),
        localRepository.all('packages').catch(() => []),
        localRepository.all('notifications').catch(() => []),
        localRepository.get('preferences', 'preferences').catch(() => undefined),
      ])
      setSpots(nextSpots.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)))
      setCatches(nextCatches.sort((a, b) => b.occurredAt.localeCompare(a.occurredAt)))
      setPackages(nextPackages)
      setNotifications(nextNotifications.sort((a, b) => b.createdAt.localeCompare(a.createdAt)))
      if (savedPreferences) setPreferences(savedPreferences)
    } catch (error) {
      console.warn('Refresh state failed silently:', error)
    }
  }, [])

  // ✅ แก้ไข useEffect ตรงจุดนี้ เพื่อไม่ให้พ่นsetMessageเตือนความผิดพลาดขึ้น UI บนมือถือ
  useEffect(() => {
    if (!authenticated) return

    refresh()
      .then(async () => {
        const existing = await localRepository.all('notifications').catch(() => [])
        if (!existing.length) {
          const createUUID = () =>
            typeof crypto !== 'undefined' && crypto.randomUUID
              ? crypto.randomUUID()
              : String(Date.now() + Math.random())

          await Promise.all([
            localRepository
              .put('notifications', {
                id: createUUID(),
                title: 'ข้อมูลลมตัวอย่างพร้อมดู',
                body: 'ชุดพยากรณ์จำลองสำหรับอ่าวไทยพร้อมใช้งาน',
                createdAt: new Date().toISOString(),
                read: false,
                sample: true,
                destination: { type: 'map' },
              })
              .catch(() => null),
            localRepository
              .put('notifications', {
                id: createUUID(),
                title: 'พื้นที่ออฟไลน์ยังไม่ได้ดาวน์โหลด',
                body: 'เลือกจุดที่บันทึกไว้เพื่อสร้างแพ็กเกจตัวอย่าง',
                createdAt: new Date(Date.now() - 3600000).toISOString(),
                read: false,
                sample: true,
              })
              .catch(() => null),
          ])
          refresh().catch(() => {})
        }
      })
      .catch((error) => {
        console.warn('Unable to load or initialize local notifications:', error)
      })
  }, [authenticated, refresh])

  useEffect(() => {
    document.documentElement.dataset.theme = preferences.theme
    document.title = `${!authenticated ? 'เข้าสู่ระบบ' : activeTab === 'map' ? 'แผนที่' : activeTab === 'spots' ? 'จุดของฉัน' : activeTab === 'catch' ? 'บันทึกจับปลา' : 'เพิ่มเติม'} | SIRINAPHA`
  }, [activeTab, authenticated, preferences.theme])

  useEffect(() => {
    const controller = new AbortController()
    setSampleState('loading')
    marineService.sampleAtPoint(selected, layerId, validAt, controller.signal).then(value => { setSample(value); setSampleState('ready') }).catch(error => {
      if (error instanceof DOMException && error.name === 'AbortError') return
      setSampleState('error')
    })
    return () => controller.abort()
  }, [selected, layerId, validAt])

  const announce = (text: string) => { setMessage(text); window.setTimeout(() => setMessage(''), 3500) }
  
  // เมื่อมีการคลิกเลือกจุดบนแผนที่ ให้เปิด Popup sheet ขึ้นมา
  const handleMapSelect = useCallback((coordinate: Coordinate) => { 
    setSelected(coordinate)
    setFlyTo(null)
    setIsSheetOpen(true)
  }, [])

  const searchCoordinate = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    try { 
      const coordinate = parseCoordinate(String(data.get('coordinate')))
      setSelected(coordinate)
      setFlyTo(coordinate)
      setIsSheetOpen(true) // เปิด Popup เมื่อค้นพบพิกัด
      announce('ย้ายแผนที่ไปยังพิกัดแล้ว') 
    }
    catch (error) { announce(error instanceof Error ? error.message : 'พิกัดไม่ถูกต้อง') }
  }

  const locate = () => {
    const asked = localStorage.getItem('sirinapha-location-explained')
    if (!asked && !window.confirm('SIRINAPHA จะขอตำแหน่งเพื่อย้ายแผนที่เท่านั้น การปฏิเสธไม่กระทบการใช้งานด้วยตนเอง ต้องการดำเนินการหรือไม่?')) return
    localStorage.setItem('sirinapha-location-explained', 'true')
    if (!navigator.geolocation) return announce('เบราว์เซอร์นี้ไม่รองรับตำแหน่ง')
    announce('กำลังค้นหาตำแหน่ง…')
    navigator.geolocation.getCurrentPosition(position => {
      const coordinate = { latitude: position.coords.latitude, longitude: position.coords.longitude }
      setSelected(coordinate)
      setFlyTo(coordinate)
      setIsSheetOpen(true) // เปิด Popup เมื่อระบุตำแหน่งสำเร็จ
      announce(position.coords.accuracy > 1000 ? 'พบตำแหน่ง แต่ความแม่นยำต่ำกว่า 1 กม.' : 'ย้ายไปยังตำแหน่งของคุณแล้ว')
    }, error => announce(error.code === 1 ? 'ไม่ได้รับอนุญาต ใช้ค้นหาพิกัดหรือแตะแผนที่แทนได้' : error.code === 3 ? 'ค้นหาตำแหน่งหมดเวลา' : 'ไม่พบตำแหน่ง'), { enableHighAccuracy: true, timeout: 10000, maximumAge: 120000 })
  }

  const saveSpot = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const name = String(data.get('name')).trim()
    if (!name) return announce('กรุณาตั้งชื่อจุด')
    const now = new Date().toISOString()
    const createUUID = () => typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random())
    const spot: SavedSpot = { id: createUUID(), name, latitude: selected.latitude, longitude: selected.longitude, tags: String(data.get('tags')).split(',').map(v => v.trim()).filter(Boolean), notes: String(data.get('notes')).trim(), createdAt: now, updatedAt: now, syncStatus: 'stored-on-device' }
    await localRepository.put('spots', spot)
    await localRepository.persistMutation('spot', spot.id, 'upsert', spot)
    await refresh(); saveDialog.current?.close(); form.reset(); announce('บันทึกในอุปกรณ์นี้แล้ว')
  }

  const deleteSpot = async (spot: SavedSpot) => {
    if (!window.confirm(`ลบ “${spot.name}” หรือไม่? ประวัติการจับจะยังคงพิกัดเดิมไว้`)) return
    await localRepository.remove('spots', spot.id)
    await localRepository.persistMutation('spot', spot.id, 'delete', { id: spot.id })
    setSpotDetailId(null); await refresh(); announce('ลบจุดแล้ว ประวัติการจับยังคงอยู่')
  }

  const copyCoordinate = async (coordinate: Coordinate) => {
    const text = formatCoordinate(coordinate)
    try { await navigator.clipboard.writeText(text); announce('คัดลอกพิกัดแล้ว') }
    catch { setManualCopy(text); announce('คัดลอกอัตโนมัติไม่ได้ เลือกข้อความจากช่องสำรอง') }
  }

  const exportSpot = (spot: SavedSpot) => {
    const blob = new Blob([spotCsv(spot.name, { latitude: spot.latitude, longitude: spot.longitude }, spot.notes)], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = `${spot.name}.csv`; anchor.click(); URL.revokeObjectURL(url)
  }

  const downloadPackage = async (spot: SavedSpot) => {
    const createUUID = () => typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random())
    const id = createUUID(); const now = new Date().toISOString(); const estimatedBytes = 3_200_000
    const pack: OfflinePackage = { id, name: `บริเวณ ${spot.name}`, boundingBox: [spot.longitude - .25, spot.latitude - .25, spot.longitude + .25, spot.latitude + .25], spotId: spot.id, layerIds: ['wind', 'wave', 'rain', 'current'], timeRange: [forecastTimes[0]!, forecastTimes[24]!], version: 1, assetManifest: ['synthetic-basemap-v1', 'marine-fixtures-v1', 'metadata-v1'], estimatedBytes, storedBytes: 0, state: 'queued', coverageValidUntil: forecastTimes[24]!, dataUpdatedAt: '2026-09-13T00:00:00.000Z' }
    try {
      await localRepository.put('packages', pack); await refresh()
      await localRepository.put('packages', { ...pack, state: 'downloading', storedBytes: 1_000_000 }); await refresh()
      await new Promise(resolve => setTimeout(resolve, 350))
      const completed = { ...pack, state: 'ready' as const, storedBytes: estimatedBytes, downloadedAt: now }
      await localRepository.put('packages', completed)
      const verified = await localRepository.get('packages', id)
      if (!verified || verified.assetManifest.length !== 3 || verified.storedBytes !== estimatedBytes) throw new Error('ตรวจสอบข้อมูลหลังดาวน์โหลดไม่ผ่าน')
      await refresh(); announce('แพ็กเกจออฟไลน์พร้อมใช้และตรวจสอบแล้ว')
    } catch (error) {
      await localRepository.put('packages', { ...pack, state: 'failed', lastError: error instanceof Error ? error.message : 'พื้นที่จัดเก็บไม่เพียงพอ' })
      await refresh(); announce('ดาวน์โหลดไม่สำเร็จ แพ็กเกจไม่ได้ถูกระบุว่าพร้อมใช้')
    }
  }

  const openSpotOnMap = (spot: SavedSpot) => { 
    const coordinate = { latitude: spot.latitude, longitude: spot.longitude }
    setSelected(coordinate)
    setFlyTo(coordinate)
    setIsSheetOpen(true) // เปิด Popup เมื่อเลือกดูจุดบันทึกบนแผนที่
    setActiveTab('map')
    setSpotDetailId(null) 
  }
  const openInbox = async () => { setInboxOpen(true); await Promise.all(notifications.filter(item => !item.read).map(item => localRepository.put('notifications', { ...item, read: true }).catch(() => null))); refresh() }
  const updatePreferences = async (next: UserPreferences) => { setPreferences(next); await localRepository.put('preferences', next).catch(() => null) }

  if (!authenticated) return <><a className="skip-link" href="#main-content">ข้ามไปยังเนื้อหาหลัก</a><Login onDemo={() => { localStorage.setItem('sirinapha-demo', 'true'); setAuthenticated(true) }} /></>

  const unread = preferences.notifications ? notifications.filter(item => !item.read).length : 0
  return <div className="app-shell">
    <a className="skip-link" href="#main-content">ข้ามไปยังเนื้อหาหลัก</a>
    <div className="live-region" aria-live="polite" aria-atomic="true">{message}</div>
    {inboxOpen ? <Inbox notifications={notifications} onBack={() => setInboxOpen(false)} onDestination={item => { setInboxOpen(false); if (item.destination?.type === 'map') setActiveTab('map'); if (item.destination?.type === 'spot' && item.destination.id && spots.some(s => s.id === item.destination!.id)) { setSpotDetailId(item.destination.id); setActiveTab('spots') } else if (item.destination?.type === 'spot') announce('ไม่พบจุดปลายทาง อาจถูกลบแล้ว') }} /> : <>
      <main id="main-content" tabIndex={-1} className={activeTab === 'map' ? 'map-main' : 'content-main'}>
        {activeTab === 'map' && <section className="map-screen" aria-labelledby="map-title">
          <h1 id="map-title" className="visually-hidden">แผนที่ข้อมูลทะเลตัวอย่าง</h1>
          <Suspense fallback={<div className="map-loading"><span className="spinner" aria-hidden="true" />กำลังเปิดแผนที่…</div>}><MarineMap layerId={layerId} validAt={validAt} selected={selected} flyTo={flyTo} onSelect={handleMapSelect} /></Suspense>
          <div className="map-topbar">
            <form className="coordinate-search" onSubmit={searchCoordinate}><label className="visually-hidden" htmlFor="coordinate">ค้นหาละติจูดและลองจิจูด WGS84</label><Search aria-hidden="true" /><input id="coordinate" name="coordinate" autoComplete="off" placeholder="12.6500, 100.8500" inputMode="text" /><button type="submit" aria-label="ค้นหาพิกัด">ค้นหา</button></form>
            <button className="icon-button bell" type="button" aria-label={`การแจ้งเตือน${unread ? ` ยังไม่อ่าน ${unread} รายการ` : ''}`} onClick={openInbox}><Bell />{unread > 0 && <span>{unread}</span>}</button>
          </div>
          <div className={`map-tools${isSheetOpen ? ' map-controls--hidden' : ''}`}><button type="button" className="icon-button" onClick={locate} aria-label="ใช้ตำแหน่งของฉัน"><LocateFixed /></button></div>
          <button className={`layer-trigger${isSheetOpen ? ' map-controls--hidden' : ''}`} type="button" onClick={() => layerDialog.current?.showModal()}><Menu aria-hidden="true" /><span>{metadata.displayName}</span><Badge>ข้อมูลตัวอย่าง</Badge></button>
          
          {/* เรนเดอร์ Popup sheet เฉพาะเมื่อ isSheetOpen เป็น true */}
          {isSheetOpen && (
            <section className="map-sheet" aria-labelledby="point-title">
              <div className="sheet-handle" aria-hidden="true" />
              <div className="sheet-heading">
                <div>
                  <span className="eyebrow">WGS84 • เวลาประเทศไทย</span>
                  <h2 id="point-title">{formatCoordinate(selected)}</h2>
                </div>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <button className="icon-button" type="button" onClick={() => saveDialog.current?.showModal()} aria-label="บันทึกจุดนี้"><MapPin /></button>
                  {/* ปุ่ม X สำหรับปิด Popup sheet */}
                  <button className="icon-button" type="button" onClick={() => setIsSheetOpen(false)} aria-label="ปิดรายละเอียดจุด"><X /></button>
                </div>
              </div>
              {layerId === 'moon' ? <MoonDetails /> : layerId === 'zones' ? <ZoneDetails /> : layerId === 'tide' ? <TideDetails sample={sample} selected={selected} /> : <SampleDetails sample={sample} state={sampleState} metadata={metadata} />}
              {metadata.category === 'forecast' && <div className="timeline"><div><strong>เวลาแสดงผล</strong><span>{formatBangkok(validAt)}</span></div><input aria-label="เลือกเวลาพยากรณ์" type="range" min="0" max="24" value={timeIndex} onChange={event => setTimeIndex(Number(event.target.value))} /></div>}
              <div className="sheet-actions"><button className="button secondary" type="button" onClick={() => copyCoordinate(selected)}><Copy />คัดลอก</button><button className="button primary" type="button" onClick={() => saveDialog.current?.showModal()}><MapPin />บันทึกจุด</button></div>
              {manualCopy && <label className="manual-copy">คัดลอกด้วยตนเอง<input value={manualCopy} readOnly onFocus={event => event.currentTarget.select()} /></label>}
            </section>
          )}
        </section>}
        {activeTab === 'spots' && <SpotsScreen spots={spots} catches={catches} packages={packages} detailId={spotDetailId} onDetail={setSpotDetailId} onMap={openSpotOnMap} onDelete={deleteSpot} onCopy={copyCoordinate} onExport={exportSpot} onDownload={downloadPackage} onCatch={id => { setSpotDetailId(null); setActiveTab('catch'); sessionStorage.setItem('catch-spot', id) }} />}
        {activeTab === 'catch' && <CatchScreen spots={spots} catches={catches} onSaved={async () => { await refresh(); announce('บันทึกการจับในอุปกรณ์นี้แล้ว') }} />}
        {activeTab === 'profile' && <ProfileScreen preferences={preferences} packages={packages} spots={spots} catches={catches} onPreferences={updatePreferences} onInbox={openInbox} onAnnounce={announce} onDeletePackage={async id => { await localRepository.remove('packages', id); refresh(); announce('ลบแพ็กเกจแล้ว ข้อมูลจุดและการจับยังอยู่') }} onLogout={() => { localStorage.removeItem('sirinapha-demo'); setAuthenticated(false) }} />}
      </main>
      <BottomNav active={activeTab} onChange={tab => { setActiveTab(tab); setSpotDetailId(null) }} />
    </>}

    <dialog ref={layerDialog} className="sheet-dialog" aria-labelledby="layer-title"><form method="dialog"><div className="dialog-header"><div><span className="eyebrow">เลือกได้ครั้งละหนึ่งรายการ</span><h2 id="layer-title">ข้อมูลที่แสดงบนแผนที่</h2></div><button className="icon-button" value="close" aria-label="ปิด"><X /></button></div><ul className="selector-list" role="list">{layers.map(layer => { const Icon = layerIcon[layer.id]; return <li key={layer.id}><button type="submit" value={layer.id} className={layerId === layer.id ? 'selected' : ''} onClick={() => setLayerId(layer.id)}><Icon aria-hidden="true" /><span>{layer.displayName}<small>{layer.id === 'rain' ? 'อัตราฝน mm/h' : layer.directionConvention ? `ทิศ ${layer.directionConvention}` : layer.category === 'regulatory' ? 'ขอบเขตสังเคราะห์' : 'ข้อมูลตัวอย่าง'}</small></span>{layerId === layer.id && <Check aria-label="เลือกอยู่" />}</button></li> })}</ul></form></dialog>
    <dialog ref={saveDialog} className="form-dialog" aria-labelledby="save-title"><form onSubmit={saveSpot}><div className="dialog-header"><h2 id="save-title">บันทึกจุด</h2><button className="icon-button" type="button" onClick={() => saveDialog.current?.close()} aria-label="ปิด"><X /></button></div><p className="coordinate-preview"><MapPin aria-hidden="true" />{formatCoordinate(selected)}</p><label htmlFor="spot-name">ชื่อจุด <span aria-hidden="true">*</span></label><input id="spot-name" name="name" required /><label htmlFor="spot-tags">แท็ก <small>คั่นด้วยจุลภาค</small></label><input id="spot-tags" name="tags" /><label htmlFor="spot-notes">บันทึกเพิ่มเติม</label><textarea id="spot-notes" name="notes" rows={3} /><p className="honesty"><Database aria-hidden="true" />จัดเก็บบนอุปกรณ์นี้ รอการเชื่อมต่อเซิร์ฟเวอร์</p><div className="dialog-actions"><button className="button secondary" type="button" onClick={() => saveDialog.current?.close()}>ยกเลิก</button><button className="button primary" type="submit">บันทึก</button></div></form></dialog>
    <dialog ref={offlineDialog} />
  </div>
}

function SampleDetails({ sample, state, metadata }: { sample: PointSample | null; state: 'loading' | 'ready' | 'error'; metadata: ReturnType<typeof marineService.metadata>[number] }) {
  if (state === 'loading') return <div className="sample-state"><span className="spinner" aria-hidden="true" />กำลังอ่านข้อมูล…</div>
  if (state === 'error' || !sample) return <div className="sample-state error"><Info aria-hidden="true" />โหลดข้อมูลทะเลไม่สำเร็จ แผนที่ยังใช้งานได้</div>
  if (sample.value === null) return <div className="sample-state warning"><Info aria-hidden="true" /><div><strong>ไม่มีข้อมูล ณ เวลานี้</strong><span>เลือกเวลาอื่นจากแถบเวลา</span></div></div>
  const precision = metadata.id === 'wind' || metadata.id === 'rain' ? 1 : 2
  const isWindy = sample.sourceName.startsWith('Windy Point Forecast API')
  return <div className="sample-grid"><div className="reading"><strong>{sample.value.toFixed(precision)}</strong><span>{sample.unit}</span></div><dl><div><dt>เวลาที่ใช้ได้</dt><dd>{formatBangkok(sample.validAt)}</dd></div>{sample.direction !== undefined && <div><dt>ทิศทาง</dt><dd>{Math.round(sample.direction)}° {metadata.directionConvention}</dd></div>}{sample.period && <div><dt>คาบคลื่น</dt><dd>{sample.period} s</dd></div>}{sample.depth && <div><dt>ความลึก</dt><dd>{sample.depth}</dd></div>}<div><dt>{isWindy ? 'ดึงข้อมูลเมื่อ' : 'อัปเดตชุดข้อมูล'}</dt><dd>{formatBangkok(sample.updatedAt)}</dd></div></dl><Badge tone={sample.qualityFlag === 'stale' ? 'warning' : isWindy ? 'success' : 'info'}>{sample.qualityFlag === 'stale' ? 'ข้อมูลเก่ากว่าช่วงแนะนำ' : isWindy ? 'Windy • จุดพยากรณ์' : 'ข้อมูลตัวอย่าง'}</Badge></div>
}

function TideDetails({ sample, selected }: { sample: PointSample | null; selected: Coordinate }) {
  const station = { latitude: 12.58, longitude: 100.91 }
  return <div className="special-panel"><div className="station"><Anchor aria-hidden="true" /><div><strong>สถานีตัวอย่างระยอง</strong><span>ห่างจุดเลือก {distanceKm(selected, station).toFixed(1)} กม. • Demo Chart Datum</span></div></div><svg viewBox="0 0 320 76" role="img" aria-label="กราฟน้ำขึ้นน้ำลงรายชั่วโมงแบบจำลอง"><path d="M0 52 C40 8 80 10 120 52 S200 92 240 48 S290 10 320 34" fill="none" stroke="currentColor" strokeWidth="4" /><line x1="0" x2="320" y1="62" y2="62" stroke="currentColor" opacity=".25" /></svg><p>ค่าชั่วโมงที่เลือก <strong>{sample?.value?.toFixed(2) ?? '—'} m</strong> ไม่ใช้อนุมานสถานีจริง</p></div>
}
function MoonDetails() { return <div className="moon-panel"><div className="moon-disc" aria-hidden="true" /><div><span>การส่องสว่าง</span><strong>62%</strong><small>ไม่ใช่ค่าความสว่างที่ผิวน้ำ</small></div><dl><div><dt>ดวงจันทร์ขึ้น</dt><dd>17:42</dd></div><div><dt>ดวงจันทร์ตก</dt><dd>04:28</dd></div><div><dt>พระอาทิตย์ขึ้น</dt><dd>06:12</dd></div><div><dt>พระอาทิตย์ตก</dt><dd>18:21</dd></div></dl><Badge>ข้อมูลดาราศาสตร์ตัวอย่าง</Badge></div> }
function ZoneDetails() { return <div className="zone-panel"><Badge tone="danger">เขตตัวอย่าง • ยังไม่ตรวจรับทางกฎหมาย</Badge><h3>เงื่อนไขพื้นที่สังเคราะห์</h3><p>ห้ามใช้เพื่อการเดินเรือหรือยืนยันสิทธิทำประมง วันที่มีผลตัวอย่าง 1–30 ก.ย. 2569</p></div> }

function SpotsScreen(props: { spots: SavedSpot[]; catches: CatchEvent[]; packages: OfflinePackage[]; detailId: string | null; onDetail: (id: string | null) => void; onMap: (spot: SavedSpot) => void; onDelete: (spot: SavedSpot) => void; onCopy: (coordinate: Coordinate) => void; onExport: (spot: SavedSpot) => void; onDownload: (spot: SavedSpot) => void; onCatch: (id: string) => void }) {
  const [query, setQuery] = useState('')
  const spot = props.spots.find(item => item.id === props.detailId)
  if (spot) {
    const history = props.catches.filter(event => event.spotId === spot.id)
    const pack = props.packages.find(item => item.spotId === spot.id)
    return <section><ScreenHeader title="รายละเอียดจุด" back={() => props.onDetail(null)} action={<button className="icon-button danger" type="button" onClick={() => props.onDelete(spot)} aria-label={`ลบ ${spot.name}`}><Trash2 /></button>} /><div className="detail-hero"><MapPin aria-hidden="true" /><div><h2>{spot.name}</h2><p>{formatCoordinate({ latitude: spot.latitude, longitude: spot.longitude })}</p></div></div><div className="detail-content"><Badge>ส่วนตัว • จัดเก็บบนอุปกรณ์นี้</Badge>{spot.notes && <p>{spot.notes}</p>}<h2>ประวัติการจับ <span>{history.length} รายการ</span></h2>{history.length ? <ul className="history-list" role="list">{history.map(event => <li key={event.id}><span>{formatBangkok(event.occurredAt, { dateStyle: 'medium' })}</span><strong>{event.speciesEntries.map(entry => `${entry.speciesName} ${entry.quantity} ${entry.unit === 'count' ? 'ตัว' : 'kg'}`).join(', ') || 'ไม่ได้ปลา'}</strong></li>)}</ul> : <p className="muted">ยังไม่มีประวัติการจับ</p>}<div className="action-grid"><button className="button secondary" onClick={() => props.onMap(spot)}><Map />ดูบนแผนที่</button><button className="button secondary" onClick={() => props.onCopy({ latitude: spot.latitude, longitude: spot.longitude })}><Copy />คัดลอกพิกัด</button><button className="button secondary" onClick={() => props.onCatch(spot.id)}><Fish />บันทึกการจับ</button><button className="button primary" onClick={() => props.onDownload(spot)} disabled={pack?.state === 'downloading'}><CloudDownload />{pack ? `ออฟไลน์: ${pack.state}` : 'ดาวน์โหลดบริเวณนี้'}</button><button className="button ghost" onClick={() => props.onExport(spot)}><Download />ส่งออก CSV</button></div>{pack && <PackageCard pack={pack} />}</div></section>
  }
  const filtered = props.spots.filter(spotItem => `${spotItem.name} ${spotItem.tags.join(' ')}`.toLowerCase().includes(query.toLowerCase()))
  return <section><ScreenHeader title="จุดของฉัน" /><div className="content-wrap"><label className="search-field"><Search aria-hidden="true" /><span className="visually-hidden">ค้นหาชื่อหรือแท็ก</span><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="ค้นหาชื่อหรือแท็ก" /></label>{filtered.length ? <ul className="spot-list" role="list">{filtered.map(item => <li key={item.id}><button type="button" onClick={() => props.onDetail(item.id)}><span className="spot-pin"><MapPin aria-hidden="true" /></span><span><strong>{item.name}</strong><small>{formatCoordinate({ latitude: item.latitude, longitude: item.longitude })}</small><span className="tag-row">{item.tags.map(tag => <Badge key={tag}>{tag}</Badge>)}</span></span><ChevronLeft className="chevron-right" aria-hidden="true" /></button></li>)}</ul> : <EmptyState icon={MapPin} title={query ? 'ไม่พบจุดที่ค้นหา' : 'ยังไม่มีจุดที่บันทึก'} body={query ? 'ลองค้นหาด้วยชื่อหรือแท็กอื่น' : 'แตะแผนที่แล้วเลือก “บันทึกจุด” เพื่อเริ่มต้น'} />}</div></section>
}

function PackageCard({ pack }: { pack: OfflinePackage }) { const percent = Math.round(pack.storedBytes / pack.estimatedBytes * 100); return <article className="package-card"><div><CloudDownload aria-hidden="true" /><div><strong>{pack.name}</strong><span>±0.25° รอบจุด • {pack.layerIds.length} ชั้นข้อมูล</span></div><Badge tone={pack.state === 'ready' ? 'success' : pack.state === 'failed' ? 'danger' : 'warning'}>{pack.state}</Badge></div><progress max="100" value={percent}>{percent}%</progress><dl><div><dt>เก็บแล้ว</dt><dd>{(pack.storedBytes / 1_000_000).toFixed(1)} MB</dd></div><div><dt>ขนาดประมาณ</dt><dd>{(pack.estimatedBytes / 1_000_000).toFixed(1)} MB</dd></div><div><dt>ขอบเขตใช้ได้ถึง</dt><dd>{formatBangkok(pack.coverageValidUntil)}</dd></div></dl><p className="muted">พื้นที่จัดเก็บเบราว์เซอร์อาจถูกล้างหรือขับออกได้</p></article> }

function FuelCard() {
  const initial: FuelInput = { distanceNm: 24, distanceIsOneWay: false, speedKn: 8, fishingHours: 2, transitBurnLph: 12, fishingBurnLph: 12, priceTHBPerLitre: 32, reservePercent: 10 }
  const [fuel, setFuel] = useState(initial)
  const fuelResult = useMemo(() => { try { return { estimate: calculateFuel(fuel), error: '' } } catch (error) { return { estimate: null, error: error instanceof Error ? error.message : 'ข้อมูลไม่ถูกต้อง' } } }, [fuel])
  const { estimate, error: fuelError } = fuelResult
  const numberField = (key: keyof FuelInput, label: string, min = 0) => <label>{label}<input type="number" min={min} step="0.1" value={String(fuel[key])} onChange={event => setFuel(value => ({ ...value, [key]: Number(event.target.value) }))} /></label>
  return <article className="fuel-card"><div className="section-title"><Fuel aria-hidden="true" /><div><h2>ประมาณการเชื้อเพลิง</h2><p>ระยะทางเส้นตรง ไม่ใช่เส้นทางเดินเรือ</p></div></div><div className="form-grid">{numberField('distanceNm', 'ระยะทางรวม (NM)')}{numberField('speedKn', 'ความเร็ว (kn)', .1)}{numberField('transitBurnLph', 'เผาผลาญเดินทาง (L/h)')}{numberField('fishingBurnLph', 'เผาผลาญทำประมง (L/h)')}{numberField('fishingHours', 'ชั่วโมงทำประมง')}{numberField('priceTHBPerLitre', 'ราคา (บาท/L)')}{numberField('reservePercent', 'สำรอง (%)')}<label className="checkbox-label"><input type="checkbox" checked={fuel.distanceIsOneWay} onChange={event => setFuel(value => ({ ...value, distanceIsOneWay: event.target.checked }))} />ระยะที่กรอกเป็นขาเดียว (คูณสอง)</label></div>{fuelError ? <p role="alert" className="error-text">{fuelError}</p> : estimate && <div className="fuel-result"><div><span>เวลาเดินทาง</span><strong>{estimate.travelHours.toFixed(1)} h</strong></div><div><span>รวมสำรอง</span><strong>{estimate.totalFuelLitres.toFixed(0)} L</strong></div><div><span>ค่าใช้จ่ายประมาณ</span><strong>{estimate.estimatedCostTHB.toLocaleString('th-TH', { maximumFractionDigits: 0 })} บาท</strong></div></div>}<p className="honesty">สมมติฐานอัตราขณะทำประมงแก้ไขได้ • ค่าจริงขึ้นกับเรือและสภาพทะเล</p></article>
}

function CatchScreen({ spots, catches, onSaved }: { spots: SavedSpot[]; catches: CatchEvent[]; onSaved: () => Promise<void> }) {
  const [entries, setEntries] = useState<SpeciesEntry[]>([])
  const [error, setError] = useState('')
  const defaultSpot = sessionStorage.getItem('catch-spot') ?? ''
  const addEntry = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); const form = event.currentTarget; const data = new FormData(form); const quantity = Number(data.get('quantity')); if (!Number.isFinite(quantity) || quantity < 0) return setError('ปริมาณต้องเป็นศูนย์หรือมากกว่า');
    const createUUID = () => typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random())
    setEntries(current => [...current, { id: createUUID(), speciesName: String(data.get('species')).trim() || 'ไม่ระบุชนิด', quantity, unit: String(data.get('unit')) as 'kg' | 'count' }]); form.reset(); setError('')
  }
  const saveCatch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); const data = new FormData(event.currentTarget); const spotId = String(data.get('spotId')) || undefined; const spot = spots.find(item => item.id === spotId); const coordinateSnapshot = spot ? { latitude: spot.latitude, longitude: spot.longitude } : DEFAULT_COORDINATE;
    const createUUID = () => typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random())
    const record: CatchEvent = { id: createUUID(), spotId, coordinateSnapshot, occurredAt: new Date(String(data.get('occurredAt'))).toISOString(), gear: String(data.get('gear')).trim(), notes: String(data.get('notes')).trim(), speciesEntries: entries }; await localRepository.put('catches', record); await localRepository.persistMutation('catch', record.id, 'upsert', record); setEntries([]); await onSaved()
  }
  return <section><ScreenHeader title="บันทึกการจับปลา" /><div className="content-wrap split-content"><div><form className="record-form" onSubmit={saveCatch}><label htmlFor="catch-date">วันและเวลา</label><input id="catch-date" name="occurredAt" type="datetime-local" defaultValue="2026-09-13T14:00" required /><label htmlFor="catch-spot">จุดที่บันทึกไว้ <small>ไม่บังคับ</small></label><select id="catch-spot" name="spotId" defaultValue={defaultSpot}><option value="">ไม่ผูกกับจุด</option>{spots.map(spot => <option key={spot.id} value={spot.id}>{spot.name}</option>)}</select><label htmlFor="gear">เครื่องมือประมง</label><input id="gear" name="gear" /><label htmlFor="catch-notes">หมายเหตุ</label><textarea id="catch-notes" name="notes" rows={2} /><h2>ชนิดและปริมาณ</h2>{entries.length > 0 && <ul className="entry-list" role="list">{entries.map(entry => <li key={entry.id}><span>{entry.speciesName}</span><strong>{entry.quantity} {entry.unit === 'count' ? 'ตัว' : 'kg'}</strong><button type="button" className="icon-button" onClick={() => setEntries(value => value.filter(item => item.id !== entry.id))} aria-label={`ลบ ${entry.speciesName}`}><X /></button></li>)}</ul>}<button type="submit" className="button primary">บันทึกเหตุการณ์{entries.length === 0 ? ' (ไม่ได้ปลา)' : ''}</button><p className="honesty">การไม่ได้ปลา (0 รายการ) เป็นบันทึกที่ถูกต้อง • kg และจำนวนตัวไม่ถูกรวมกัน</p></form><form className="species-form" onSubmit={addEntry}><label htmlFor="species">ชนิดปลา</label><input id="species" name="species" required /><label htmlFor="quantity">ปริมาณ</label><input id="quantity" name="quantity" type="number" min="0" step="0.01" required /><label htmlFor="quantity-unit">หน่วย</label><select id="quantity-unit" name="unit"><option value="kg">kg</option><option value="count">จำนวนตัว</option></select><button type="submit" className="button secondary"><Plus />เพิ่มชนิด</button>{error && <p role="alert" className="error-text">{error}</p>}</form></div><div><h2>ประวัติล่าสุด</h2>{catches.length ? <ul className="catch-history" role="list">{catches.map(record => <li key={record.id}><Fish aria-hidden="true" /><div><strong>{formatBangkok(record.occurredAt)}</strong><span>{record.speciesEntries.map(entry => `${entry.speciesName} ${entry.quantity} ${entry.unit}`).join(' • ') || 'ไม่ได้ปลา'}</span><small>{formatCoordinate(record.coordinateSnapshot)}{record.spotId && !spots.some(spot => spot.id === record.spotId) ? ' • จุดเดิมถูกลบแล้ว' : ''}</small></div></li>)}</ul> : <EmptyState icon={Fish} title="ยังไม่มีบันทึก" body="เหตุการณ์แต่ละครั้งจะถูกเก็บแยกกัน" />}</div></div>
  </section>
}

function ProfileScreen({ preferences, packages, spots, catches, onPreferences, onInbox, onAnnounce, onDeletePackage, onLogout }: { preferences: UserPreferences; packages: OfflinePackage[]; spots: SavedSpot[]; catches: CatchEvent[]; onPreferences: (value: UserPreferences) => void; onInbox: () => void; onAnnounce: (message: string) => void; onDeletePackage: (id: string) => void; onLogout: () => void }) {
  const [page, setPage] = useState<'menu' | 'profile' | 'settings' | 'fuel' | 'offline' | 'backup' | 'guide' | 'privacy'>('menu')
  const back = () => setPage('menu')
  const titles = { menu: 'เพิ่มเติม', profile: 'โปรไฟล์', settings: 'การตั้งค่า', fuel: 'คำนวณน้ำมัน', offline: 'ข้อมูลออฟไลน์', backup: 'สำรองข้อมูล', guide: 'คู่มือใช้งาน', privacy: 'ข้อมูลและความเป็นส่วนตัว' }
  const title = titles[page]
  useEffect(() => { document.title = `${title} | SIRINAPHA` }, [title])

  const exportBackup = () => {
    const backup = { format: 'sirinapha-backup', version: 1, exportedAt: new Date().toISOString(), spots, catches, preferences }
    const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json;charset=utf-8' }))
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = `sirinapha-backup-${new Date().toISOString().slice(0, 10)}.json`; anchor.click(); URL.revokeObjectURL(url)
    onAnnounce('ดาวน์โหลดไฟล์สำรองข้อมูลแล้ว')
  }

  if (page === 'profile') return <section><ScreenHeader title="โปรไฟล์" back={back} /><div className="content-wrap narrow-content"><article className="account-card"><div className="avatar"><UserRound aria-hidden="true" /></div><div><strong>ผู้ใช้โหมดตัวอย่าง</strong><span>ข้อมูลอยู่บนอุปกรณ์นี้เท่านั้น</span></div><Badge>Demo</Badge></article><section className="info-card"><h2>บัญชีผู้ใช้</h2><p>ต้นแบบนี้ยังไม่เชื่อมระบบสมาชิก จึงไม่มีอีเมล รหัสผ่าน หรือการซิงก์ข้อมูลกับเซิร์ฟเวอร์</p></section><button type="button" className="button danger-outline logout" onClick={onLogout}>ออกจากโหมดตัวอย่าง</button></div></section>

  if (page === 'settings') return <section><ScreenHeader title="การตั้งค่า" back={back} /><div className="content-wrap narrow-content"><p className="section-label">การแสดงผลและหน่วย</p><div className="settings-list"><label><Settings aria-hidden="true" /><span>ธีม<small>ปรับการแสดงผลบนอุปกรณ์นี้</small></span><select aria-label="ธีม" value={preferences.theme} onChange={event => onPreferences({ ...preferences, theme: event.target.value as 'light' | 'dark' })}><option value="light">สว่าง</option><option value="dark">มืด</option></select></label><label><Compass aria-hidden="true" /><span>หน่วยระยะทาง</span><select aria-label="หน่วยระยะทาง" value={preferences.distanceUnit} onChange={event => onPreferences({ ...preferences, distanceUnit: event.target.value as 'NM' | 'km' })}><option>NM</option><option>km</option></select></label><label><Navigation aria-hidden="true" /><span>หน่วยความเร็ว</span><select aria-label="หน่วยความเร็ว" value={preferences.speedUnit} onChange={event => onPreferences({ ...preferences, speedUnit: event.target.value as 'kn' | 'km/h' })}><option>kn</option><option>km/h</option></select></label><label><Bell aria-hidden="true" /><span>จุดแจ้งเตือน<small>แสดงจำนวนรายการใหม่บนหน้าแผนที่</small></span><input className="switch-input" aria-label="แสดงจุดแจ้งเตือน" type="checkbox" checked={preferences.notifications} onChange={event => onPreferences({ ...preferences, notifications: event.target.checked })} /></label></div></div></section>

  if (page === 'fuel') return <section><ScreenHeader title="คำนวณน้ำมัน" back={back} /><div className="content-wrap narrow-content"><FuelCard /></div></section>

  if (page === 'offline') return <section><ScreenHeader title="ข้อมูลออฟไลน์" back={back} /><div className="content-wrap narrow-content"><section className="offline-section"><div className="section-title"><Database aria-hidden="true" /><div><h2>พื้นที่ที่ดาวน์โหลด</h2><p>แพ็กเกจตัวอย่าง • จำกัดแนะนำไม่เกิน 50 MB</p></div></div>{packages.length ? packages.map(pack => <div key={pack.id} className="package-row"><PackageCard pack={pack} /><button className="button danger-outline" onClick={() => onDeletePackage(pack.id)}><Trash2 aria-hidden="true" />ลบแพ็กเกจ</button></div>) : <EmptyState icon={Database} title="ยังไม่มีข้อมูลออฟไลน์" body="เลือกดาวน์โหลดจากหน้ารายละเอียดจุดที่บันทึกไว้" />}</section></div></section>

  if (page === 'backup') return <section><ScreenHeader title="สำรองข้อมูล" back={back} /><div className="content-wrap narrow-content policy-stack"><section className="info-card hero-info"><Download aria-hidden="true" /><div><h2>เก็บสำเนาข้อมูลของคุณ</h2><p>ดาวน์โหลดจุดที่บันทึก ประวัติการจับ และการตั้งค่าเป็นไฟล์ JSON เพื่อเก็บไว้นอกอุปกรณ์</p></div></section><div className="data-summary"><div><strong>{spots.length}</strong><span>จุด</span></div><div><strong>{catches.length}</strong><span>บันทึกจับ</span></div><div><strong>JSON</strong><span>รูปแบบไฟล์</span></div></div><button className="button primary full-button" type="button" onClick={exportBackup}><Download aria-hidden="true" />ดาวน์โหลดไฟล์สำรอง</button><p className="honesty"><Info aria-hidden="true" />ไฟล์นี้อาจมีพิกัดและบันทึกส่วนตัว ควรเก็บในที่ปลอดภัย การนำเข้ากลับยังไม่เปิดใช้ในต้นแบบนี้</p></div></section>

  if (page === 'guide') return <section><ScreenHeader title="คู่มือใช้งาน" back={back} /><div className="content-wrap narrow-content policy-stack"><ol className="guide-steps"><li><span>1</span><div><strong>สำรวจแผนที่</strong><p>แตะแผนที่หรือค้นหาพิกัด แล้วเลือกชั้นข้อมูลทะเลที่ต้องการดู</p></div></li><li><span>2</span><div><strong>บันทึกจุดสำคัญ</strong><p>ตั้งชื่อ ใส่แท็ก และดาวน์โหลดแพ็กเกจตัวอย่างไว้ใช้เมื่อสัญญาณไม่ดี</p></div></li><li><span>3</span><div><strong>บันทึกการจับทุกเที่ยว</strong><p>บันทึกชนิด ปริมาณ เครื่องมือ และกรณีไม่ได้ปลา เพื่อให้ประวัติไม่ลำเอียง</p></div></li><li><span>4</span><div><strong>สำรองก่อนเปลี่ยนอุปกรณ์</strong><p>ดาวน์โหลดไฟล์สำรอง เพราะข้อมูลยังไม่ซิงก์กับบัญชีหรือเซิร์ฟเวอร์</p></div></li></ol><section className="notice-banner"><Info aria-hidden="true" />มีปัญหาให้ลองโหลดหน้าใหม่ ข้อมูลที่บันทึกแล้วจะยังอยู่ในฐานข้อมูลของเบราว์เซอร์</section></div></section>

  if (page === 'privacy') return <section><ScreenHeader title="ข้อมูลและความเป็นส่วนตัว" back={back} /><div className="content-wrap narrow-content policy-stack"><section className="info-card"><h2>ข้อมูลอยู่ที่ไหน</h2><p>จุด ประวัติการจับ แพ็กเกจออฟไลน์ และการตั้งค่าถูกเก็บใน IndexedDB ของเบราว์เซอร์บนอุปกรณ์นี้ ไม่มีบัญชีและไม่มีการซิงก์เซิร์ฟเวอร์ในต้นแบบ</p></section><section className="info-card"><h2>ตำแหน่งและสิทธิ์</h2><p>แอปขอตำแหน่งเฉพาะเมื่อคุณกดปุ่มตำแหน่งของฉัน คุณปฏิเสธสิทธิ์ได้และยังค้นหาหรือแตะแผนที่ได้ตามปกติ</p></section><section className="info-card"><h2>แหล่งข้อมูลและข้อจำกัด</h2><p>ชั้นข้อมูลทะเล ขอบเขต และแพ็กเกจออฟไลน์ในรุ่นนี้เป็นข้อมูลสาธิตเพื่อทดสอบการตัดสินใจ ไม่ใช่แผนที่เดินเรือ การเตือนสด หรือข้อมูลกฎหมาย ห้ามใช้แทนอุปกรณ์นิรภัยและประกาศทางการ</p></section><section className="info-card"><h2>การลบข้อมูล</h2><p>การล้างข้อมูลเว็บไซต์หรือลบเบราว์เซอร์อาจลบข้อมูลทั้งหมด ควรดาวน์โหลดไฟล์สำรองก่อนทำรายการดังกล่าว</p></section></div></section>

  return <section><ScreenHeader title="เพิ่มเติม" /><div className="content-wrap narrow-content more-menu"><button type="button" className="account-card account-button" onClick={() => setPage('profile')}><div className="avatar"><UserRound aria-hidden="true" /></div><span><strong>ผู้ใช้โหมดตัวอย่าง</strong><small>ดูข้อมูลโปรไฟล์</small></span><ChevronLeft className="chevron-right" aria-hidden="true" /></button><div><p className="section-label">ทั่วไป</p><div className="settings-list"><button type="button" onClick={() => setPage('settings')}><Settings aria-hidden="true" /><span>การตั้งค่า<small>ธีม หน่วย และการแจ้งเตือน</small></span><ChevronLeft className="chevron-right" aria-hidden="true" /></button><button type="button" onClick={onInbox}><Bell aria-hidden="true" /><span>กล่องแจ้งเตือน<small>ข้อความและสถานะข้อมูล</small></span><ChevronLeft className="chevron-right" aria-hidden="true" /></button></div></div><div><p className="section-label">เครื่องมือและข้อมูล</p><div className="settings-list"><button type="button" onClick={() => setPage('fuel')}><Fuel aria-hidden="true" /><span>คำนวณน้ำมัน<small>ประมาณเชื้อเพลิงและค่าใช้จ่าย</small></span><ChevronLeft className="chevron-right" aria-hidden="true" /></button><button type="button" onClick={() => setPage('offline')}><Database aria-hidden="true" /><span>ข้อมูลออฟไลน์<small>{packages.length ? `${packages.length} พื้นที่ที่ดาวน์โหลด` : 'ยังไม่มีพื้นที่ที่ดาวน์โหลด'}</small></span><ChevronLeft className="chevron-right" aria-hidden="true" /></button><button type="button" onClick={() => setPage('backup')}><Download aria-hidden="true" /><span>สำรองข้อมูล<small>{spots.length} จุด • {catches.length} บันทึกจับ</small></span><ChevronLeft className="chevron-right" aria-hidden="true" /></button></div></div><div><p className="section-label">ช่วยเหลือและข้อมูลแอป</p><div className="settings-list"><button type="button" onClick={() => setPage('guide')}><BookOpen aria-hidden="true" /><span>คู่มือใช้งาน<small>เริ่มต้นใช้งานทีละขั้น</small></span><ChevronLeft className="chevron-right" aria-hidden="true" /></button><button type="button" onClick={() => setPage('privacy')}><ShieldCheck aria-hidden="true" /><span>ข้อมูลและความเป็นส่วนตัว<small>การจัดเก็บ แหล่งข้อมูล และข้อจำกัด</small></span><ChevronLeft className="chevron-right" aria-hidden="true" /></button></div></div><p className="app-version">SIRINAPHA • Frontend Demo 0.1</p></div></section>
}

function Inbox({ notifications, onBack, onDestination }: { notifications: NotificationItem[]; onBack: () => void; onDestination: (item: NotificationItem) => void }) {
  return <main id="main-content" tabIndex={-1} className="content-main"><section><ScreenHeader title="การแจ้งเตือน" back={onBack} /><div className="content-wrap"><div className="notice-banner"><Info />เหตุการณ์ทั้งหมดเป็นตัวอย่าง ไม่ใช่การเตือนตำแหน่งเรือแบบสด</div>{notifications.length ? <ul className="notification-list" role="list">{notifications.map(item => <li key={item.id}><button onClick={() => onDestination(item)}><span className={`notification-icon ${item.read ? '' : 'unread'}`}><Bell /></span><span><strong>{item.title}</strong><small>{item.body}</small><time dateTime={item.createdAt}>{formatBangkok(item.createdAt)}</time></span><Badge>ตัวอย่าง</Badge></button></li>)}</ul> : <EmptyState icon={Bell} title="ยังไม่มีการแจ้งเตือน" body="ข้อความตัวอย่างและสถานะแพ็กเกจจะแสดงที่นี่" />}</div></section></main>
}
