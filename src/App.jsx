import { useEffect, useMemo, useState, useCallback } from 'react'
import { MapContainer, TileLayer, Marker, CircleMarker, Popup, Polyline, useMap } from 'react-leaflet'
import L from 'leaflet'
import {
  Search, MapPin, BusFront, Clock3, Route, RefreshCw,
  Navigation, Building2, Sparkles, GraduationCap, Radio, ChevronRight,
  ArrowLeftRight, ArrowLeft, Gauge, Compass, Calendar
} from 'lucide-react'

const API = 'http://localhost:4000/api'

const corporations = [
  ['ALL', 'ಎಲ್ಲಾ ಸಂಸ್ಥೆಗಳು'],
  ['KSRTC', 'KSRTC'],
  ['BMTC', 'BMTC'],
  ['NWKRTC', 'NWKRTC'],
  ['KKRTC', 'KKRTC']
]

const categories = [
  ['ALL', 'ಎಲ್ಲಾ ಬಸ್‌ಗಳು'],
  ['Intercity', 'ಇಂಟರ್‌ಸಿಟಿ (Intercity)'],
  ['City Bus', 'ಸಿಟಿ ಬಸ್ (City Bus)'],
  ['Village Bus', 'ಗ್ರಾಮೀಣ (Village Bus)']
]

const busSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/><circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/></svg>`
const standSvg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/></svg>`

const busIcon = new L.DivIcon({ className: 'bus-marker', html: `<div class="bus-pin">${busSvg}</div>`, iconSize: [36, 36], iconAnchor: [18, 18] })
const standIcon = new L.DivIcon({ className: 'bus-marker', html: `<div class="stand-pin">${standSvg}</div>`, iconSize: [30, 30], iconAnchor: [15, 15] })
const curIcon = new L.DivIcon({ className: 'bus-marker', html: `<div class="bus-pin live-pin">${busSvg}</div>`, iconSize: [38, 38], iconAnchor: [19, 19] })

const QUICK_ROUTES = [
  { label: 'ಬೆಂಗಳೂರು → ಮೈಸೂರು', from: 'Bengaluru', to: 'Mysuru' },
  { label: 'ಬೆಂಗಳೂರು → ಹುಬ್ಬಳ್ಳಿ', from: 'Bengaluru', to: 'Hubballi' },
  { label: 'ಮಹಾಲಿಂಗಪುರ → ಬಾಗಲಕೋಟೆ', from: 'Mahalingpur', to: 'Bagalkot' },
  { label: 'ಮಂಗಳೂರು → ಉಡುಪಿ', from: 'Mangaluru', to: 'Udupi' },
  { label: 'ಬೆಳಗಾವಿ → ಗೋಕಾಕ', from: 'Belagavi', to: 'Gokak' }
]

function formatTime12(hhmm) {
  if (!hhmm || !hhmm.includes(':')) return hhmm || ''
  const [hStr, mStr] = hhmm.split(':')
  const h24 = Number(hStr)
  const period = h24 >= 12 ? 'PM' : 'AM'
  const h12 = String(h24 % 12 || 12).padStart(2, '0')
  return `${h12}:${mStr} ${period}`
}

function toMins(hhmm) {
  if (!hhmm || !hhmm.includes(':')) return null
  const [h, m] = hhmm.split(':').map(Number)
  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null
}

function calcDurationLabel(depHHMM, arrHHMM) {
  const d = toMins(depHHMM)
  const a = toMins(arrHHMM)
  if (d === null || a === null) return ''
  let diff = a - d
  if (diff <= 0) diff += 1440
  const hrs = Math.floor(diff / 60)
  const mins = diff % 60
  if (hrs === 0) return `${mins}m`
  return mins === 0 ? `${hrs}h` : `${hrs}h ${mins}m`
}

function getISTClock() {
  return new Date().toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  }).toUpperCase()
}

function getISTDateStr() {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(new Date()).map(p => [p.type, p.value])
  )
  return `${parts.year}-${parts.month}-${parts.day}`
}

function FitMap({ pos, zoom = 10 }) {
  const map = useMap()
  useEffect(() => {
    if (pos && pos[0] && pos[1]) map.flyTo(pos, zoom, { duration: 0.7 })
  }, [pos?.[0], pos?.[1], zoom, map])
  return null
}

function FitRouteBounds({ points, routeKey }) {
  const map = useMap()
  useEffect(() => {
    if (!points || points.length === 0) return
    if (points.length === 1) {
      map.flyTo(points[0], 11, { duration: 0.6 })
      return
    }
    const bounds = L.latLngBounds(points)
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [34, 34], maxZoom: 12, duration: 0.6 })
    }
  }, [routeKey, map])
  return null
}

// ── Live Bus Stop Timeline ───────────────────────────────────────────────────
function StopTimeline({ stops, currentStopIdx, segFrac, busId }) {
  return (
    <div className="timeline">
      {stops.map((stop, i) => {
        const isCurrent = i === currentStopIdx
        const isPast = stop.status === 'departed'
        const isLast = i === stops.length - 1
        const cls = isPast ? 'stop-past' : isCurrent ? 'stop-current' : 'stop-future'
        const inTransit = isCurrent && !isLast && segFrac >= 0.12

        return (
          <div key={`${busId}-${i}`} className={`stop-row ${cls}`}>
            <div className="stop-time-col">
              <span className="stop-sch">{stop.sch12 || formatTime12(stop.sch)}</span>
              {stop.est && stop.est !== stop.sch && (
                <span className="stop-est">Est {stop.est12 || formatTime12(stop.est)}</span>
              )}
              {stop.etaMinutes !== null && (
                <span className="stop-eta">in {stop.etaMinutes}m</span>
              )}
            </div>

            <div className="stop-line-col">
              <div className={`stop-dot ${cls}`}>
                {isCurrent && !inTransit ? '🚌' : isPast ? '✓' : '•'}
              </div>
              {!isLast && (
                <div className={`stop-track ${isPast ? 'track-past' : ''}`}>
                  {inTransit && (
                    <div
                      className="track-live-bus"
                      style={{ top: `${Math.min(82, Math.max(15, segFrac * 100))}%` }}
                      title="Live Bus Position"
                    >
                      🚌
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="stop-info-col">
              <div className="stop-title-line">
                <span className="stop-name">{stop.name}</span>
                {stop.kind && <span className={`kind-tag kind-${stop.kind.toLowerCase()}`}>{stop.kind}</span>}
              </div>
              <span className="stop-name-en">{stop.nameEn}</span>
              <div className="stop-submeta">
                {stop.stand && <span>{stop.stand}</span>}
                {stop.platform && <span>🚏 {stop.platform}</span>}
                {stop.haltMins > 0 && <span>⏱ {stop.haltMins}m halt</span>}
                <span>{stop.dist} km</span>
              </div>
              {isCurrent && (
                <span className="stop-badge current-badge">
                  {inTransit ? '🚌 ಮುಂದಿನ ನಿಲ್ದಾಣದತ್ತ ಸಾಗುತ್ತಿದೆ' : '📍 ಪ್ರಸ್ತುತ ನಿಲ್ದಾಣದಲ್ಲಿದೆ'}
                </span>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ── Live Bus Tracking Tab ────────────────────────────────────────────────────
function TrackingTab({ trackTarget, onSelectTrack, onClearTrack, onStepBack, canStepBack }) {
  const [query, setQuery] = useState('')
  const [buses, setBuses] = useState([])
  const [trackLimit, setTrackLimit] = useState(40)
  const [simulateFuture, setSimulateFuture] = useState(false)
  const [tracking, setTracking] = useState(null)
  const [loading, setLoading] = useState(false)
  const selectedId = trackTarget?.id || null
  const tripIdx = trackTarget?.tripIdx ?? null

  const search = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (query.trim()) params.set('q', query.trim())
      const r = await fetch(`${API}/buses?${params}`)
      const d = await r.json()
      setBuses(d.buses)
    } catch {
      setBuses([])
    }
    setLoading(false)
  }, [query])

  const loadTracking = useCallback(async (id, tIdx, sim = false) => {
    if (!id) return
    try {
      const params = new URLSearchParams()
      if (tIdx !== null && tIdx !== undefined) params.set('trip', String(tIdx))
      if (sim) params.set('simulate', '1')
      const r = await fetch(`${API}/tracking/${encodeURIComponent(id)}?${params}`)
      if (!r.ok) return
      const data = await r.json()
      setTracking(data)
    } catch {
      // ignore transient poll errors
    }
  }, [])

  useEffect(() => { search() }, [])

  useEffect(() => {
    setSimulateFuture(false)
  }, [selectedId, tripIdx])

  useEffect(() => {
    if (!selectedId) {
      setTracking(null)
      return
    }
    loadTracking(selectedId, tripIdx, simulateFuture)
    const timer = setInterval(() => loadTracking(selectedId, tripIdx, simulateFuture), 5000)
    return () => clearInterval(timer)
  }, [selectedId, tripIdx, simulateFuture, loadTracking])

  const routeLine = tracking ? tracking.stops.map(s => [s.lat, s.lng]) : []
  const completedLine = tracking
    ? [...routeLine.slice(0, tracking.currentStopIdx + 1), [tracking.lat, tracking.lng]]
    : []
  const remainingLine = tracking
    ? [[tracking.lat, tracking.lng], ...routeLine.slice(tracking.currentStopIdx + 1)]
    : []

  return (
    <div className="tracking-tab">
      {!tracking && (
        <div className="track-search">
          <div className="track-intro">
            <div className="track-intro-icon"><Radio size={20} /></div>
            <div>
              <h3>Find My Bus — ಲೈವ್ ಟ್ರ್ಯಾಕಿಂಗ್</h3>
              <p>ಬಸ್ ನಂಬರ್, ನಗರ, ತಾಲ್ಲೂಕು ಅಥವಾ ಗ್ರಾಮದ ಹೆಸರಿನಿಂದ ಬಸ್ ಆಯ್ಕೆ ಮಾಡಿ</p>
            </div>
          </div>

          <div className="track-search-box">
            <Search size={18} className="track-icon" />
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && search()}
              placeholder="ಬಸ್ ನಂಬರ್ (KA-01-F-1234), Mahalingpur, Mysuru, BMTC-500D..."
            />
            <button onClick={search} className="search-btn small">ಹುಡುಕಿ</button>
          </div>

          <div className="track-bus-list">
            {loading && <p className="muted">ಲೋಡ್ ಆಗುತ್ತಿದೆ...</p>}
            {!loading && buses.length === 0 && <div className="empty">ಯಾವುದೇ ಬಸ್ ಕಂಡುಬಂದಿಲ್ಲ.</div>}
            {buses.slice(0, trackLimit).map(b => (
              <button
                key={b.id}
                className="track-bus-row"
                onClick={() => onSelectTrack(b.id, null)}
              >
                <div className="track-bus-row-main">
                  <div className="track-row-tags">
                    <span className={`corp-tag corp-${b.corporation}`}>{b.corporation}</span>
                    <span className="cat-tag">{b.category}</span>
                    <span className="type-tag">{b.type}</span>
                    <span className={`trip-state-pill state-${(b.tripState || 'UPCOMING').toLowerCase()}`}>
                      {b.tripState === 'RUNNING' ? '● Running Now' : b.tripState === 'COMPLETED' ? '✓ Completed' : `🕒 Next ${b.activeDeparture12 || formatTime12(b.activeDeparture)}`}
                    </span>
                  </div>
                  <strong>{b.from} → {b.to} <small>({b.fromEn} → {b.toEn})</small></strong>
                  <div className="track-bus-meta">
                    <span>{b.id}</span>
                    <span>{b.statusText}</span>
                    <span>₹{b.fare} · {b.distanceKm} km</span>
                  </div>
                </div>
                <ChevronRight size={18} className="track-arrow" />
              </button>
            ))}
            {buses.length > trackLimit && (
              <button className="load-more-btn" onClick={() => setTrackLimit(l => l + 50)}>
                Show more buses ({trackLimit} of {buses.length})
              </button>
            )}
          </div>
        </div>
      )}

      {tracking && (
        <div className="tracking-detail">
          <div className="track-top-actions">
            <div className="tag-group">
              {canStepBack && (
                <button className="back-btn step-back-inline" onClick={onStepBack} title="Go one step back">
                  <ArrowLeft size={15} /> Back
                </button>
              )}
              <button className="back-btn" onClick={() => { setTracking(null); onClearTrack() }}>
                ← ಎಲ್ಲ ಬಸ್‌ಗಳು
              </button>
            </div>
            <div className="track-action-right">
              {tracking.actualTripState !== 'RUNNING' && (
                <button
                  className={`sim-toggle-btn ${simulateFuture ? 'active' : ''}`}
                  onClick={() => setSimulateFuture(s => !s)}
                >
                  {simulateFuture ? '■ Stop Demo Simulation' : '▶ Simulate Live Run'}
                </button>
              )}
              <button className="icon-btn" onClick={() => loadTracking(selectedId, tripIdx, simulateFuture)} title="Refresh Live Status">
                <RefreshCw size={16} />
              </button>
            </div>
          </div>

          {/* Live Bus Status Header */}
          <div className="track-header">
            <div className="track-header-left">
              <div className="track-id-row">
                <span className="track-id">{tracking.bus.id}</span>
                <span className={`delay-pill ${tracking.tripState === 'RUNNING' ? (tracking.delayMins === 0 ? 'on-time' : 'delayed') : 'scheduled'}`}>
                  {tracking.tripState === 'RUNNING'
                    ? (tracking.delayMins === 0 ? '● On Time' : `● +${tracking.delayMins} min`)
                    : tracking.tripState === 'COMPLETED' ? '✓ Completed' : '🕒 Scheduled'}
                </span>
              </div>
              <h2>{tracking.bus.from} <span>→</span> {tracking.bus.to}</h2>
              <p className="track-sub-en">{tracking.bus.fromEn} → {tracking.bus.toEn} · {tracking.bus.selectedDeparture12 || formatTime12(tracking.bus.selectedDeparture)} – {tracking.bus.selectedArrival12 || formatTime12(tracking.bus.selectedArrival)} IST</p>
              <div className="track-meta-row">
                <span className={`corp-tag corp-${tracking.bus.corporation}`}>{tracking.bus.corporation}</span>
                <span className="cat-tag">{tracking.bus.category}</span>
                <span className="type-tag">{tracking.bus.type}</span>
                {tracking.bus.frequency && <span className="freq-tag">🔄 {tracking.bus.frequency}</span>}
                <span>₹{tracking.bus.fare}</span>
                <span>{tracking.bus.distanceKm} km</span>
              </div>
              <div className="track-meta-row">
                {tracking.bus.shaktiEligible && <span className="shakti-badge">🌸 ಶಕ್ತಿ ಯೋಜನೆ ಉಚಿತ</span>}
                {tracking.bus.studentDiscount > 0 && <span className="student-badge">🎓 {tracking.bus.studentDiscount}% ವಿದ್ಯಾರ್ಥಿ ರಿಯಾಯಿತಿ</span>}
              </div>
            </div>

            <div className="track-status-box">
              <div className="live-indicator">
                <span className="track-live-dot" />
                {tracking.isSimulatedPreview ? 'SIMULATED PREVIEW' : tracking.tripState === 'RUNNING' ? 'LIVE ROUTE STATUS' : tracking.tripState}
              </div>
              <div className="track-current-stop">
                <small>ಪ್ರಸ್ತುತ ಸ್ಥಿತಿ</small>
                <b>{tracking.currentStop?.name}</b>
                <span>{tracking.statusText}</span>
              </div>
              <div className="telemetry-row">
                <span><Gauge size={14} /> {tracking.speedKmh} km/h</span>
                <span>{tracking.kmCovered} / {tracking.bus.distanceKm} km</span>
              </div>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="progress-card">
            <div className="progress-labels">
              <span>{tracking.bus.from} ({tracking.kmCovered} km)</span>
              <b>{tracking.progressPct}% ಪೂರ್ಣ</b>
              <span>{tracking.bus.to} ({tracking.kmRemaining} km ಬಾಕಿ)</span>
            </div>
            <div className="progress-bar-bg">
              <div className="progress-bar-fill" style={{ width: `${tracking.progressPct}%` }} />
            </div>
          </div>

          {/* Departure Timing Selector */}
          {tracking.bus.allTripsStatus && tracking.bus.allTripsStatus.length > 0 && (
            <div className="trip-selector">
              <span className="trip-label">🕒 ವೇಳಾಪಟ್ಟಿ (Select Trip):</span>
              <div className="trip-chips">
                {tracking.bus.allTripsStatus.map(t => (
                  <button
                    key={t.idx}
                    className={`trip-chip state-${t.state.toLowerCase()} ${tracking.bus.selectedTripIdx === t.idx ? 'active' : ''}`}
                    onClick={() => onSelectTrack(tracking.bus.id, t.idx)}
                    title={`${t.departure12 || formatTime12(t.departure)} – ${t.arrival12 || formatTime12(t.arrival)} IST (${t.state})`}
                  >
                    {t.state === 'RUNNING' ? '● ' : ''}{t.departure12 || formatTime12(t.departure)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Timeline + Synchronized Map */}
          <div className="track-grid">
            <div className="track-timeline-panel">
              <div className="panel-heading">
                <h3>🛤️ ನಿಲ್ದಾಣಗಳ ಪಟ್ಟಿ ({tracking.stops.length} Stops)</h3>
                <span className="muted-sm">Dep: {tracking.bus.selectedDeparture12 || formatTime12(tracking.bus.selectedDeparture)} IST</span>
              </div>
              <StopTimeline
                stops={tracking.stops}
                currentStopIdx={tracking.currentStopIdx}
                segFrac={tracking.segFrac}
                busId={tracking.bus.id}
              />
            </div>

            <div className="track-map-panel">
              <h3>🗺️ ಲೈವ್ ಮಾರ್ಗ ನಕ್ಷೆ</h3>
              <MapContainer center={[tracking.lat, tracking.lng]} zoom={9} scrollWheelZoom className="map track-map">
                <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <FitRouteBounds points={routeLine} routeKey={`${tracking.bus.id}-${tracking.bus.selectedTripIdx}`} />
                <Marker position={[tracking.lat, tracking.lng]} icon={curIcon}>
                  <Popup>
                    <b>{tracking.bus.id}</b><br />
                    {tracking.statusText}<br />
                    Speed: {tracking.speedKmh} km/h
                  </Popup>
                </Marker>
                {completedLine.length > 1 && (
                  <Polyline positions={completedLine} color="#16a34a" weight={5} />
                )}
                {remainingLine.length > 1 && (
                  <Polyline positions={remainingLine} color="#64748b" weight={3} dashArray="6 6" />
                )}
                {tracking.stops.map((s, i) => (
                  <Marker
                    key={i}
                    position={[s.lat, s.lng]}
                    icon={new L.DivIcon({
                      className: 'bus-marker',
                      html: `<div style="width:13px;height:13px;border-radius:50%;background:${i < tracking.currentStopIdx ? '#16a34a' : i === tracking.currentStopIdx ? '#f97316' : '#94a3b8'};border:2px solid white;box-shadow:0 1px 4px #0005"></div>`,
                      iconSize: [13, 13],
                      iconAnchor: [6, 6]
                    })}
                  >
                    <Popup>
                      <b>{s.name}</b> ({s.kind})<br />
                      {s.nameEn}<br />
                      Sch: {s.sch12 || formatTime12(s.sch)} · Est: {s.est12 || formatTime12(s.est)} IST<br />
                      {s.platform ? `${s.platform} · ` : ''}{s.dist} km
                    </Popup>
                  </Marker>
                ))}
              </MapContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Shakti Yojana Tab ─────────────────────────────────────────────────────────
function ShaktiTab({ onTrackBus }) {
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [corp, setCorp] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const p = new URLSearchParams()
      if (from) p.set('from', from)
      if (to) p.set('to', to)
      if (corp) p.set('corporation', corp)
      const r = await fetch(`${API}/shakti?${p}`)
      setData(await r.json())
    } catch {}
    setLoading(false)
  }, [from, to, corp])

  useEffect(() => { load() }, [])

  return (
    <div className="shakti-tab">
      <div className="scheme-summary shakti-summary">
        <div>
          <h2>🌸 ಶಕ್ತಿ ಯೋಜನೆ (Shakti Yojana)</h2>
          <p>ಕರ್ನಾಟಕ ಮಹಿಳೆಯರಿಗೆ KSRTC / BMTC (Non-AC) / NWKRTC / KKRTC ಬಸ್‌ಗಳಲ್ಲಿ ಉಚಿತ ಪ್ರಯಾಣ · ಆಧಾರ್ / ಗುರುತಿನ ಚೀಟಿ ಅಗತ್ಯ · AC ಬಸ್ ಅಲ್ಲ</p>
        </div>
      </div>

      <div className="shakti-search search-panel">
        <div className="field"><label>ಎಲ್ಲಿಂದ</label><MapPin size={17} /><input list="places-datalist" value={from} onChange={e => setFrom(e.target.value)} placeholder="ಉದಾ: ಬೆಂಗಳೂರು / Mahalingpur" /></div>
        <div className="field"><label>ಎಲ್ಲಿಗೆ</label><Navigation size={17} /><input list="places-datalist" value={to} onChange={e => setTo(e.target.value)} placeholder="ಉದಾ: ಮೈಸೂರು / Mysuru" /></div>
        <div className="field corp-field">
          <label>ಸಂಸ್ಥೆ</label><BusFront size={17} />
          <select value={corp} onChange={e => setCorp(e.target.value)}>
            <option value="">ಎಲ್ಲಾ ಸಂಸ್ಥೆಗಳು</option>
            <option value="KSRTC">KSRTC</option>
            <option value="BMTC">BMTC</option>
            <option value="NWKRTC">NWKRTC</option>
            <option value="KKRTC">KKRTC</option>
          </select>
        </div>
        <button className="search-btn" onClick={load}><Sparkles size={18} /> ಬಸ್ ಹುಡುಕಿ</button>
      </div>

      {loading && <p className="muted">ಲೋಡ್ ಆಗುತ್ತಿದೆ...</p>}
      {data && (
        <div className="shakti-results">
          <div className="panel-heading"><h2>🌸 {data.totalEligibleBuses} ಶಕ್ತಿ ಯೋಜನೆ ಅರ್ಹ ಬಸ್‌ಗಳು</h2></div>
          <div className="bus-list two-col">
            {data.buses.map(bus => (
              <div key={bus.id} className="bus-card shakti-card">
                <div className="bus-card-top">
                  <div className="tag-group">
                    <span className="corp-tag">{bus.corporation}</span>
                    <span className="cat-tag">{bus.category}</span>
                    <span className="type-tag">{bus.type}</span>
                  </div>
                  <span className="shakti-badge">🌸 ಉಚಿತ (₹0)</span>
                </div>
                <h3>{bus.from} <span>→</span> {bus.to}</h3>
                <p className="bus-via">via: {bus.stops.slice(1, -1).map(s => s.name).join(' · ')}</p>
                <div className="timings-strip">
                  {(bus.timings || []).slice(0, 5).map(t => <span key={t} className="time-chip">{formatTime12(t)}</span>)}
                </div>
                <div className="bus-meta">
                  <span>₹{bus.fare} → <b style={{ color: '#16a34a' }}>₹0</b> (ಮಹಿಳೆಯರಿಗೆ)</span>
                  <span>📏 {bus.distanceKm} km</span>
                  <button className="mini-track-btn" onClick={() => onTrackBus(bus.id)}>📍 Track</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ── Student Pass Tab ──────────────────────────────────────────────────────────
function StudentPassTab({ onTrackBus }) {
  const [form, setForm] = useState({ name: '', school: '', class: '', district: '', busRoute: '', idNumber: '', passType: 'Quarterly' })
  const [pass, setPass] = useState(null)
  const [routes, setRoutes] = useState([])
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')

  useEffect(() => {
    fetch(`${API}/studentpass/routes`).then(r => r.json()).then(d => setRoutes(d.routes)).catch(() => {})
  }, [])

  async function submit(e) {
    e.preventDefault()
    setErr('')
    setLoading(true)
    try {
      const r = await fetch(`${API}/studentpass`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      })
      const d = await r.json()
      if (!r.ok) { setErr(d.error); setLoading(false); return }
      setPass(d.pass)
    } catch {
      setErr('ದೋಷ ಸಂಭವಿಸಿದೆ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.')
    }
    setLoading(false)
  }

  return (
    <div className="student-tab">
      <div className="scheme-summary student-summary">
        <div>
          <h2>🎓 ವಿದ್ಯಾರ್ಥಿ ಬಸ್ ಪಾಸ್ (Student Pass)</h2>
          <p>Ordinary: 50%–75% · Express: 25% · ಮಾಸಿಕ ₹180 / ತ್ರೈಮಾಸಿಕ ₹450 / ವಾರ್ಷಿಕ ₹1150</p>
        </div>
      </div>

      <div className="student-grid">
        <div className="student-form-panel">
          <h3>📋 ವಿದ್ಯಾರ್ಥಿ ಪಾಸ್ ಅರ್ಜಿ (Demo)</h3>
          {pass ? (
            <div className="pass-card">
              <div className="pass-header">
                <span>🎓 KARNATAKA STUDENT BUS PASS</span>
                <span className="pass-id">{pass.passId}</span>
              </div>
              <div className="pass-body">
                <div className="pass-row"><label>ಹೆಸರು:</label><b>{pass.name}</b></div>
                <div className="pass-row"><label>ಶಾಲೆ/ಕಾಲೇಜು:</label><b>{pass.school}</b></div>
                <div className="pass-row"><label>ತರಗತಿ:</label><b>{pass.class}</b></div>
                <div className="pass-row"><label>ಜಿಲ್ಲೆ:</label><b>{pass.district}</b></div>
                <div className="pass-row"><label>ಪಾಸ್ ವಿಧ:</label><b>{pass.passType} (₹{pass.estimatedFee})</b></div>
                <div className="pass-row"><label>ಮಾರ್ಗ:</label><b>{pass.busRoute}</b></div>
                <div className="pass-row"><label>ರಿಯಾಯಿತಿ:</label><b style={{ color: '#16a34a' }}>{pass.discount.ordinary}</b></div>
                <div className="pass-row"><label>ಮಾನ್ಯತೆ:</label><b>{pass.validFrom} → {pass.validUntil}</b></div>
              </div>
              <div className="pass-qr">
                <div className="qr-box">█ QR CODE · {pass.passId} █</div>
              </div>
              <p className="pass-note">⚠️ {pass.status}</p>
              <button className="search-btn" onClick={() => setPass(null)}>← ಹೊಸ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ</button>
            </div>
          ) : (
            <form onSubmit={submit} className="pass-form">
              <div className="form-grid">
                <div className="field"><label>ವಿದ್ಯಾರ್ಥಿ ಹೆಸರು *</label><input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="ಹೆಸರು ನಮೂದಿಸಿ" /></div>
                <div className="field"><label>ಶಾಲೆ / ಕಾಲೇಜು *</label><input value={form.school} onChange={e => setForm({ ...form, school: e.target.value })} placeholder="ಸಂಸ್ಥೆಯ ಹೆಸರು" /></div>
                <div className="field"><label>ತರಗತಿ / ಸೆಮಿಸ್ಟರ್ *</label><input value={form.class} onChange={e => setForm({ ...form, class: e.target.value })} placeholder="ಉದಾ: 7ನೇ ಸೆಮ್ B.E." /></div>
                <div className="field"><label>ಜಿಲ್ಲೆ *</label><input list="places-datalist" value={form.district} onChange={e => setForm({ ...form, district: e.target.value })} placeholder="ಉದಾ: Bagalkot / Bengaluru" /></div>
                <div className="field"><label>ಬಸ್ ಮಾರ್ಗ</label><input value={form.busRoute} onChange={e => setForm({ ...form, busRoute: e.target.value })} placeholder="ಉದಾ: Mahalingpur – Bagalkot" /></div>
                <div className="field"><label>ಪಾಸ್ ವಿಧ</label>
                  <select value={form.passType} onChange={e => setForm({ ...form, passType: e.target.value })}>
                    <option value="Monthly">Monthly (1 ತಿಂಗಳು - ₹180)</option>
                    <option value="Quarterly">Quarterly (3 ತಿಂಗಳು - ₹450)</option>
                    <option value="Annual">Annual (10 ತಿಂಗಳು - ₹1150)</option>
                  </select>
                </div>
              </div>
              {err && <p className="form-err">⚠️ {err}</p>}
              <button type="submit" className="search-btn full-btn" disabled={loading}>
                <GraduationCap size={18} /> {loading ? 'ಸಲ್ಲಿಸಲಾಗುತ್ತಿದೆ...' : 'ಡೆಮೋ ಪಾಸ್ ಪಡೆಯಿರಿ'}
              </button>
            </form>
          )}
        </div>

        <div className="student-routes-panel">
          <h3>🚌 ವಿದ್ಯಾರ್ಥಿ ರಿಯಾಯಿತಿ ಮಾರ್ಗಗಳು ({routes.length})</h3>
          <div className="bus-list">
            {routes.map(r => (
              <div key={r.id} className="bus-card">
                <div className="bus-card-top">
                  <div className="tag-group">
                    <span className="corp-tag">{r.corporation}</span>
                    <span className="type-tag">{r.type}</span>
                  </div>
                  <span className="student-badge">🎓 {r.discount} OFF</span>
                </div>
                <h3>{r.from} → {r.to}</h3>
                <div className="bus-meta">
                  <span>ಸಾಮಾನ್ಯ ದರ: ₹{r.fare} → <b style={{ color: '#16a34a' }}>₹{r.discountedFare}</b></span>
                  <button className="mini-track-btn" onClick={() => onTrackBus(r.id)}>📍 Track</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Bus Stands & Live Stand Timeline Tab ──────────────────────────────────────
function BusStandsTab({ stands, onRefresh, onTrackBus, onSearchCity }) {
  const [standSearch, setStandSearch] = useState('')
  const [standLimit, setStandLimit] = useState(40)
  const [selectedStand, setSelectedStand] = useState(null)
  const [standTimeline, setStandTimeline] = useState(null)
  const [tlLoading, setTlLoading] = useState(false)
  const [tlFilter, setTlFilter] = useState('ALL') // 'UPCOMING' | 'ALL' | 'Origin' | 'Passing'

  const filteredStands = useMemo(() =>
    stands.filter(s => !standSearch ||
      s.nameEn.toLowerCase().includes(standSearch.toLowerCase()) ||
      s.name.toLowerCase().includes(standSearch.toLowerCase()) ||
      s.city.toLowerCase().includes(standSearch.toLowerCase()) ||
      s.district.toLowerCase().includes(standSearch.toLowerCase()) ||
      (s.rtoCode || '').toLowerCase().includes(standSearch.toLowerCase()) ||
      (s.rtoOffice || '').toLowerCase().includes(standSearch.toLowerCase())
    ), [stands, standSearch])

  const loadStandTimeline = useCallback(async (stand) => {
    if (!stand) return
    setTlLoading(true)
    try {
      const res = await fetch(`${API}/busstands/${encodeURIComponent(stand.id)}/timeline`)
      if (res.ok) setStandTimeline(await res.json())
    } catch {
      setStandTimeline(null)
    } finally {
      setTlLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!selectedStand && filteredStands.length > 0) {
      setSelectedStand(filteredStands[0])
    }
  }, [filteredStands, selectedStand])

  useEffect(() => {
    if (!selectedStand) return
    loadStandTimeline(selectedStand)
    const timer = setInterval(() => loadStandTimeline(selectedStand), 15000)
    return () => clearInterval(timer)
  }, [selectedStand, loadStandTimeline])

  const visibleTimeline = useMemo(() => {
    const items = standTimeline?.timeline || []
    if (tlFilter === 'ALL') return items
    if (tlFilter === 'UPCOMING') return items.filter(t => t.status === 'BOARDING' || t.status === 'ARRIVING' || t.status === 'UPCOMING')
    return items.filter(t => t.role === tlFilter)
  }, [standTimeline, tlFilter])

  return (
    <section className="content-grid stands-layout">
      <div className="list-panel">
        <div className="panel-heading">
          <div>
            <h2>ಕರ್ನಾಟಕ ಬಸ್ ನಿಲ್ದಾಣಗಳು</h2>
            <p>{filteredStands.length} ನಿಲ್ದಾಣಗಳು · ಬಸ್ ಸಮಯ ನೋಡಲು ಆಯ್ಕೆ ಮಾಡಿ</p>
          </div>
          <button className="icon-btn" onClick={onRefresh} title="Refresh Stands"><RefreshCw size={17} /></button>
        </div>

        <div className="stand-search">
          <Search size={16} />
          <input
            value={standSearch}
            onChange={e => setStandSearch(e.target.value)}
            placeholder="ನಗರ / ಜಿಲ್ಲೆ / RTO ಕೋಡ್ ಹುಡುಕಿ (ಉದಾ: KA-48, Mahalingpur, Mysuru)..."
          />
        </div>

        <div className="bus-list">
          {filteredStands.slice(0, standLimit).map(s => (
            <div
              key={s.id}
              className={`bus-card ${selectedStand?.id === s.id ? 'active' : ''}`}
              onClick={() => setSelectedStand(s)}
            >
              <div className="bus-card-top">
                <div className="tag-group">
                  <span className={`corp-tag corp-${s.corporation}`}>{s.corporation}</span>
                  {s.rtoCode && <span className="rto-tag">🏛 {s.rtoCode}</span>}
                </div>
                <div className="tag-group">
                  {s.routeCount > 0 && <span className="cat-tag">🚌 {s.routeCount} routes</span>}
                  {s.dailyTripsCount > 0 && <span className="type-tag">🕒 {s.dailyTripsCount} trips/day</span>}
                  {s.platforms && <span className="cat-tag">🚏 {s.platforms} PF</span>}
                </div>
              </div>
              <h3>🏢 {s.name}</h3>
              <p className="bus-type">{s.nameEn}{s.rtoOffice ? ` · ${s.rtoOffice}` : ''}</p>
              <div className="bus-meta">
                <span><MapPin size={14} /> {s.city}</span>
                <span>{s.district}</span>
                <button
                  className="mini-track-btn"
                  onClick={e => { e.stopPropagation(); onSearchCity(s.city) }}
                >
                  ಮಾರ್ಗಗಳು →
                </button>
              </div>
            </div>
          ))}
          {filteredStands.length > standLimit && (
            <button className="load-more-btn" onClick={() => setStandLimit(l => l + 50)}>
              Show more bus stands ({standLimit} of {filteredStands.length})
            </button>
          )}
        </div>
      </div>

      <div className="stand-right-col">
        {/* Bus Stand Timeline Board */}
        <div className="map-panel stand-timeline-panel">
          <div className="panel-heading">
            <div>
              <h2>🕒 ಬಸ್ ನಿಲ್ದಾಣದ ವೇಳಾಪಟ್ಟಿ (Stand Timeline)</h2>
              <p>
                {selectedStand
                  ? `${selectedStand.nameEn}${selectedStand.rtoCode ? ` (${selectedStand.rtoCode})` : ''} · ${standTimeline?.totalTrips || 0} trips today (${standTimeline?.currentTime || '--:--'})`
                  : 'Select a bus stand'}
              </p>
            </div>
            {selectedStand && (
              <button className="icon-btn" onClick={() => loadStandTimeline(selectedStand)} title="Refresh Timeline">
                <RefreshCw size={16} />
              </button>
            )}
          </div>

          <div className="stand-tl-filters">
            {[
              ['ALL', `ಎಲ್ಲಾ (${standTimeline?.totalTrips || 0})`],
              ['UPCOMING', `ಮುಂದಿನ ಬಸ್‌ಗಳು (${standTimeline?.upcomingCount || 0})`],
              ['Origin', 'ಆರಂಭ (Origin)'],
              ['Passing', 'ಹಾದುಹೋಗುವ (Passing)']
            ].map(([val, label]) => (
              <button
                key={val}
                className={`cat-pill ${tlFilter === val ? 'active' : ''}`}
                onClick={() => setTlFilter(val)}
              >
                {label}
              </button>
            ))}
          </div>

          {tlLoading && <p className="muted">ನಿಲ್ದಾಣದ ವೇಳಾಪಟ್ಟಿ ಲೋಡ್ ಆಗುತ್ತಿದೆ...</p>}
          {!tlLoading && visibleTimeline.length === 0 && (
            <div className="empty">
              ಈ ನಿಲ್ದಾಣದಲ್ಲಿ ಪ್ರಸ್ತುತ ಆಯ್ದ ಫಿಲ್ಟರ್‌ಗೆ ಬಸ್‌ಗಳು ಇಲ್ಲ. "All Today" ಅಥವಾ "ಮಾರ್ಗಗಳು →" ಪ್ರಯತ್ನಿಸಿ.
            </div>
          )}

          {!tlLoading && visibleTimeline.length > 0 && (
            <div className="stand-timeline-list">
              {visibleTimeline.map((item, idx) => (
                <div key={`${item.busId}-${item.tripIdx}-${idx}`} className={`stl-row stl-${item.status.toLowerCase()}`}>
                  <div className="stl-time">
                    <b>{item.standArrival12 || formatTime12(item.standArrival)}</b>
                    {item.haltMins > 0 && <small>Dep {item.standDeparture12 || formatTime12(item.standDeparture)}</small>}
                  </div>

                  <div className="stl-rail">
                    <span className={`stl-dot dot-${item.status.toLowerCase()}`} />
                    {idx < visibleTimeline.length - 1 && <span className="stl-line" />}
                  </div>

                  <div className="stl-body">
                    <div className="stl-top">
                      <span className={`corp-tag corp-${item.corporation}`}>{item.corporation}</span>
                      <span className="stl-bus-id">{item.busId}</span>
                      <span className="stl-platform">🚏 {item.platform}</span>
                      <span className={`stl-status st-${item.status.toLowerCase()}`}>
                        {item.status === 'BOARDING' ? '● Boarding Now'
                          : item.status === 'ARRIVING' ? `In ${item.minsAway}m`
                            : item.status === 'DEPARTED' ? '✓ Departed'
                              : `At ${item.standArrival12 || formatTime12(item.standArrival)}`}
                      </span>
                    </div>
                    <div className="stl-route">
                      <b>{item.from} → {item.to}</b>
                      <small>{item.type} · {item.role} · ₹{item.fare}</small>
                    </div>
                  </div>

                  <button
                    className="mini-track-btn"
                    onClick={() => onTrackBus(item.busId, item.tripIdx)}
                  >
                    Track →
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Stand Map */}
        <div className="map-panel">
          <div className="map-title">
            <div><h2>ನಿಲ್ದಾಣದ ನಕ್ಷೆ</h2><p>{selectedStand ? `${selectedStand.nameEn}, ${selectedStand.district}` : `${filteredStands.length} Bus Stands`}</p></div>
          </div>
          <MapContainer center={[15.3173, 75.7139]} zoom={7} scrollWheelZoom className="map stand-map-compact">
            <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            {filteredStands.length > 100
              ? filteredStands.map(s => (
                <CircleMarker
                  key={s.id}
                  center={[s.lat, s.lng]}
                  radius={selectedStand?.id === s.id ? 8 : 5}
                  pathOptions={{
                    color: selectedStand?.id === s.id ? '#ea580c' : '#0e2a47',
                    fillColor: selectedStand?.id === s.id ? '#fb923c' : '#2563eb',
                    fillOpacity: 0.85,
                    weight: 1.5
                  }}
                  eventHandlers={{ click: () => setSelectedStand(s) }}
                >
                  <Popup><b>{s.nameEn}</b><br />{s.name}<br />{s.city}, {s.district}<br />{s.corporation} · {s.routeCount || 0} routes</Popup>
                </CircleMarker>
              ))
              : filteredStands.map(s => (
                <Marker key={s.id} position={[s.lat, s.lng]} icon={standIcon} eventHandlers={{ click: () => setSelectedStand(s) }}>
                  <Popup><b>{s.nameEn}</b><br />{s.name}<br />{s.city}, {s.district}<br />{s.corporation}{s.platforms ? `<br/>${s.platforms} Platforms` : ''}</Popup>
                </Marker>
              ))}
            {selectedStand && filteredStands.length > 100 && (
              <Marker position={[selectedStand.lat, selectedStand.lng]} icon={standIcon}>
                <Popup><b>{selectedStand.nameEn}</b><br />{selectedStand.city}, {selectedStand.district}</Popup>
              </Marker>
            )}
            {selectedStand && <FitMap pos={[selectedStand.lat, selectedStand.lng]} zoom={12} />}
          </MapContainer>
        </div>
      </div>
    </section>
  )
}

// ── Main App ──────────────────────────────────────────────────────────────────
function App() {
  const [tab, setTab] = useState('search')

  // Search tab state
  const todayStr = useMemo(() => getISTDateStr(), [])
  const [buses, setBuses] = useState([])
  const [busLimit, setBusLimit] = useState(40)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [travelDate, setTravelDate] = useState(() => getISTDateStr())
  const [travelTime, setTravelTime] = useState('')
  const [corporation, setCorp] = useState('ALL')
  const [category, setCategory] = useState('ALL')
  const [rtoFilter, setRtoFilter] = useState('ALL')
  const [rtos, setRtos] = useState([])
  const [selected, setSelected] = useState(null)
  const [loading, setLoading] = useState(false)
  const [stats, setStats] = useState(null)
  const [runningOnly, setRunningOnly] = useState(false)
  const [sortBy, setSortBy] = useState('default')

  // Tracking handoff
  const [trackTarget, setTrackTarget] = useState({ id: null, tripIdx: null })

  // One-step navigation history stack (synced with browser Back/Forward history)
  const [navHistory, setNavHistory] = useState([])

  // Stands tab state
  const [stands, setStands] = useState([])
  const [clock, setClock] = useState(() => getISTClock())

  // Districts & Places tab state
  const [districts, setDistricts] = useState([])
  const [places, setPlaces] = useState([])
  const [placeSearch, setPlaceSearch] = useState('')
  const [regionFilter, setRegionFilter] = useState('ALL')
  const [selDistrict, setSelDist] = useState(null)

  const loadBuses = useCallback(async () => {
    setLoading(true)
    try {
      const p = new URLSearchParams()
      if (from) p.set('from', from)
      if (to) p.set('to', to)
      if (travelDate) p.set('date', travelDate)
      if (travelTime) p.set('time', travelTime)
      if (corporation !== 'ALL') p.set('corporation', corporation)
      if (category !== 'ALL') p.set('category', category)
      if (rtoFilter !== 'ALL') p.set('rto', rtoFilter)
      const r = await fetch(`${API}/buses?${p}`)
      const d = await r.json()
      setBuses(d.buses)
      setSelected(cur => d.buses.find(b => b.id === cur?.id) || d.buses[0] || null)
    } catch {
      setBuses([])
    }
    setLoading(false)
  }, [from, to, travelDate, travelTime, corporation, category, rtoFilter])

  useEffect(() => {
    loadBuses()
    fetch(`${API}/stats`).then(r => r.json()).then(setStats).catch(() => {})
    fetch(`${API}/busstands`).then(r => r.json()).then(d => setStands(d.busStands)).catch(() => {})
    fetch(`${API}/districts`).then(r => r.json()).then(d => setDistricts(d.districts)).catch(() => {})
    fetch(`${API}/places`).then(r => r.json()).then(d => setPlaces(d.places)).catch(() => {})
    fetch(`${API}/rtos`).then(r => r.json()).then(d => setRtos(d.rtos || [])).catch(() => {})
  }, [])

  useEffect(() => {
    const t = setTimeout(() => { loadBuses() }, 180)
    return () => clearTimeout(t)
  }, [from, to, travelDate, travelTime, corporation, category, rtoFilter, loadBuses])

  useEffect(() => {
    const clockTimer = setInterval(() => setClock(getISTClock()), 1000)
    const busTimer = setInterval(loadBuses, 10000)
    return () => {
      clearInterval(clockTimer)
      clearInterval(busTimer)
    }
  }, [loadBuses])

  const captureSnapshot = useCallback(() => ({
    tab,
    from,
    to,
    travelDate,
    travelTime,
    corporation,
    category,
    rtoFilter,
    selDistrictId: selDistrict?.id || null,
    trackTarget: { ...trackTarget }
  }), [tab, from, to, travelDate, travelTime, corporation, category, rtoFilter, selDistrict, trackTarget])

  const pushNavStep = useCallback((customSnapshot = null) => {
    const snap = customSnapshot || captureSnapshot()
    setNavHistory(h => [...h.slice(-24), snap])
    try {
      window.history.pushState({ findMyBusStep: true }, '')
    } catch {
      // ignore if restricted
    }
  }, [captureSnapshot])

  const restoreSnapshot = useCallback((prev) => {
    if (!prev) return
    setTab(prev.tab)
    setFrom(prev.from)
    setTo(prev.to)
    setTravelDate(prev.travelDate)
    setTravelTime(prev.travelTime)
    setCorp(prev.corporation)
    setCategory(prev.category)
    setRtoFilter(prev.rtoFilter)
    setTrackTarget(prev.trackTarget || { id: null, tripIdx: null })
    if (prev.selDistrictId) {
      setSelDist(districts.find(d => d.id === prev.selDistrictId) || null)
    } else {
      setSelDist(null)
    }
  }, [districts])

  const stepBack = useCallback(() => {
    setNavHistory(h => {
      if (h.length === 0) return h
      const prev = h[h.length - 1]
      restoreSnapshot(prev)
      return h.slice(0, -1)
    })
  }, [restoreSnapshot])

  useEffect(() => {
    const onPopState = () => {
      setNavHistory(h => {
        if (h.length === 0) return h
        const prev = h[h.length - 1]
        restoreSnapshot(prev)
        return h.slice(0, -1)
      })
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [restoreSnapshot])

  const switchTab = useCallback((nextTab) => {
    if (nextTab === tab) return
    pushNavStep()
    setTab(nextTab)
  }, [tab, pushNavStep])

  const openTracking = useCallback((busId, tripIdx = null) => {
    if (tab !== 'tracking' || trackTarget.id !== busId || trackTarget.tripIdx !== tripIdx) {
      pushNavStep()
    }
    setTrackTarget({ id: busId, tripIdx })
    setTab('tracking')
  }, [tab, trackTarget.id, trackTarget.tripIdx, pushNavStep])

  const clearTrackingSelection = useCallback(() => {
    if (trackTarget.id) pushNavStep()
    setTrackTarget({ id: null, tripIdx: null })
  }, [trackTarget.id, pushNavStep])

  const searchPlaceFromDirectory = useCallback((placeName) => {
    pushNavStep()
    setFrom(placeName)
    setTo('')
    setTab('search')
  }, [pushNavStep])

  const routePoints = useMemo(() => (selected?.stops || []).map(s => [s.lat, s.lng]), [selected])

  const displayedBuses = useMemo(() => {
    let list = runningOnly ? buses.filter(b => b.tripState === 'RUNNING') : buses
    if (sortBy === 'fare') {
      list = [...list].sort((a, b) => (a.matchedSegment?.fare ?? a.fare) - (b.matchedSegment?.fare ?? b.fare))
    } else if (sortBy === 'distance') {
      list = [...list].sort((a, b) => (a.matchedSegment?.distanceKm ?? a.distanceKm) - (b.matchedSegment?.distanceKm ?? b.distanceKm))
    } else if (sortBy === 'departure') {
      list = [...list].sort((a, b) => (toMins(a.activeDeparture || a.stops[0]?.sch) ?? 9999) - (toMins(b.activeDeparture || b.stops[0]?.sch) ?? 9999))
    }
    return list
  }, [buses, runningOnly, sortBy])

  const regions = useMemo(() => {
    const r = Array.from(new Set(districts.map(d => d.region).filter(Boolean)))
    return ['ALL', ...r]
  }, [districts])

  const filteredDistricts = useMemo(() => {
    const q = placeSearch.trim().toLowerCase()
    return districts.filter(d => {
      if (regionFilter !== 'ALL' && d.region !== regionFilter) return false
      if (!q) return true
      return (
        d.nameEn.toLowerCase().includes(q) ||
        d.name.toLowerCase().includes(q) ||
        d.hq.toLowerCase().includes(q) ||
        d.taluks.some(t => t.toLowerCase().includes(q)) ||
        (d.towns || []).some(t => t.toLowerCase().includes(q)) ||
        (d.villages || []).some(v => v.toLowerCase().includes(q))
      )
    })
  }, [districts, placeSearch, regionFilter])

  const uniquePlaceNames = useMemo(() => {
    const s = new Set()
    for (const p of places) {
      if (p.nameEn) s.add(p.nameEn)
      if (p.name && p.name !== p.nameEn) s.add(p.name)
    }
    return Array.from(s)
  }, [places])

  const tabs = [
    { id: 'search', icon: <Search size={15} />, label: 'ಬಸ್ ಹುಡುಕಿ' },
    { id: 'tracking', icon: <Radio size={15} />, label: 'ಲೈವ್ ಟ್ರ್ಯಾಕಿಂಗ್' },
    { id: 'stands', icon: <Building2 size={15} />, label: 'ನಿಲ್ದಾಣಗಳು', count: stands.length },
    { id: 'districts', icon: <Compass size={15} />, label: 'ಜಿಲ್ಲೆ/ತಾಲ್ಲೂಕು/ಗ್ರಾಮ', count: districts.length },
    { id: 'shakti', icon: <Sparkles size={15} />, label: 'ಶಕ್ತಿ ಯೋಜನೆ' },
    { id: 'student', icon: <GraduationCap size={15} />, label: 'ವಿದ್ಯಾರ್ಥಿ ಪಾಸ್' },
  ]

  return (
    <div className="app-shell">
      <datalist id="places-datalist">
        {uniquePlaceNames.map(name => <option key={name} value={name} />)}
      </datalist>

      <header className="topbar">
        <div className="brand">
          <div className="brand-icon"><BusFront size={23} /></div>
          <div>
            <b>Find My Bus <span className="brand-ka-tag">ಕರ್ನಾಟಕ</span></b>
            <span className="brand-sub">KSRTC · BMTC · NWKRTC · KKRTC ಸಾರಿಗೆ ಮಾರ್ಗ ಮತ್ತು ವೇಳಾಪಟ್ಟಿ</span>
          </div>
        </div>
        <div className="live-pill">
          <span className="live-dot" />
          <span>{clock} IST</span>
          <span className="demo-chip">DEMO</span>
        </div>
      </header>

      <main>
        <div className="tabs">
          <button
            className={`tab-btn step-back-btn ${navHistory.length === 0 ? 'disabled' : ''}`}
            disabled={navHistory.length === 0}
            onClick={stepBack}
            title="Go one step back"
          >
            <ArrowLeft size={15} /> Back
          </button>
          {tabs.map(t => (
            <button key={t.id} className={`tab-btn ${tab === t.id ? 'active' : ''}`} onClick={() => switchTab(t.id)}>
              {t.icon} {t.label}
              {t.count > 0 && <span className="tab-count">{t.count}</span>}
            </button>
          ))}
        </div>

        {/* ── SEARCH TAB ── */}
        {tab === 'search' && (
          <>
            <section className="hero-banner">
              <div className="hero-copy">
                <h1>🚌 ಕರ್ನಾಟಕ ಸಾರ್ವಜನಿಕ ಬಸ್ ಸೇವೆ</h1>
                <p>ನಗರ, ತಾಲ್ಲೂಕು ಮತ್ತು ಗ್ರಾಮಗಳ ನಡುವೆ ಬಸ್ ವೇಳಾಪಟ್ಟಿ, ನೇರ/ಸಂಪರ್ಕ ಮಾರ್ಗಗಳು ಹಾಗೂ ಲೈವ್ ಟ್ರ್ಯಾಕಿಂಗ್ (Simulated Demo)</p>
              </div>
              {stats && (
                <div className="hero-stats">
                  <div className="stat-pill"><b>{stats.totalBuses}</b><span>ಬಸ್ ಮಾರ್ಗಗಳು</span></div>
                  <div className="stat-pill"><b>{stats.totalBusStands}</b><span>ಬಸ್ ನಿಲ್ದಾಣಗಳು</span></div>
                  <div className="stat-pill"><b>{stats.totalDistricts}</b><span>ಜಿಲ್ಲೆಗಳು</span></div>
                  <div className="stat-pill"><b>{stats.totalRTOs}</b><span>RTO ಕೋಡ್‌ಗಳು</span></div>
                  <div className="stat-pill"><b>{stats.totalTaluks + stats.totalTowns + stats.totalVillages}</b><span>ಸ್ಥಳಗಳು</span></div>
                </div>
              )}
            </section>

            <section className="search-panel">
              <div className="field">
                <label>ಎಲ್ಲಿಂದ (City / Town / Village)</label>
                <MapPin size={17} />
                <input list="places-datalist" value={from} onChange={e => setFrom(e.target.value)} onKeyDown={e => e.key === 'Enter' && loadBuses()} placeholder="ಉದಾ: Bengaluru, Mahalingpur, Mysuru" />
              </div>
              <button
                className="swap-btn"
                title="Swap From / To"
                onClick={() => { pushNavStep(); const tmp = from; setFrom(to); setTo(tmp) }}
              >
                <ArrowLeftRight size={16} />
              </button>
              <div className="field">
                <label>ಎಲ್ಲಿಗೆ (City / Town / Village)</label>
                <Navigation size={17} />
                <input list="places-datalist" value={to} onChange={e => setTo(e.target.value)} onKeyDown={e => e.key === 'Enter' && loadBuses()} placeholder="ಉದಾ: Belagavi, Hampi, Dharmasthala" />
              </div>
              <div className="field">
                <label>ದಿನಾಂಕ (Date)</label>
                <Calendar size={17} />
                <input type="date" min={todayStr} value={travelDate} onChange={e => setTravelDate(e.target.value)} />
              </div>
              <div className="field">
                <label>ಸಮಯ (Time)</label>
                <Clock3 size={17} />
                <input type="time" value={travelTime} onChange={e => setTravelTime(e.target.value)} title="Filter buses departing at or after this time" />
              </div>
              <div className="field corp-field">
                <label>ಸಾರಿಗೆ ಸಂಸ್ಥೆ</label>
                <BusFront size={17} />
                <select value={corporation} onChange={e => setCorp(e.target.value)}>
                  {corporations.map(([v, l]) => <option value={v} key={v}>{l}</option>)}
                </select>
              </div>
              <button className="search-btn" onClick={loadBuses}><Search size={18} /> ಬಸ್ ಹುಡುಕಿ</button>
            </section>

            <div className="corp-strip">
              {[
                ['ALL', 'ಎಲ್ಲಾ ಸಂಸ್ಥೆಗಳು', stats?.totalBuses, '#0b2240'],
                ['KSRTC', 'KSRTC', stats?.byCorportion?.KSRTC, '#dc2626'],
                ['BMTC', 'BMTC', stats?.byCorportion?.BMTC, '#2563eb'],
                ['NWKRTC', 'NWKRTC', stats?.byCorportion?.NWKRTC, '#059669'],
                ['KKRTC', 'KKRTC', stats?.byCorportion?.KKRTC, '#7c3aed']
              ].map(([code, label, count, dotColor]) => (
                <button
                  key={code}
                  className={`corp-chip ${corporation === code ? 'active' : ''}`}
                  onClick={() => setCorp(code)}
                >
                  <span className="corp-dot" style={{ background: dotColor }} />
                  <span>{label}</span>
                  {count > 0 && <span className="corp-chip-count">{count}</span>}
                </button>
              ))}
            </div>

            <div className="quick-routes">
              <span className="quick-routes-label"><Sparkles size={13} /> ಜನಪ್ರಿಯ ಮಾರ್ಗಗಳು:</span>
              {QUICK_ROUTES.map(qr => (
                <button
                  key={qr.label}
                  className="quick-route-chip"
                  onClick={() => { pushNavStep(); setFrom(qr.from); setTo(qr.to) }}
                >
                  {qr.label}
                </button>
              ))}
            </div>

            <div className="category-row">
              <div className="category-pills">
                {categories.map(([v, label]) => (
                  <button
                    key={v}
                    className={`cat-pill ${category === v ? 'active' : ''}`}
                    onClick={() => setCategory(v)}
                  >
                    {label}
                  </button>
                ))}
                <button
                  className={`cat-pill live-filter-pill ${runningOnly ? 'active' : ''}`}
                  onClick={() => setRunningOnly(r => !r)}
                  title="Show only buses running right now"
                >
                  <span className="pulse-dot" /> ಈಗ ಚಾಲನೆಯಲ್ಲಿ (Running)
                </button>
                {rtos.length > 0 && (
                  <select className="rto-select" value={rtoFilter} onChange={e => setRtoFilter(e.target.value)} title="Filter by Karnataka RTO Office">
                    <option value="ALL">🏛 ಎಲ್ಲಾ RTOಗಳು ({rtos.length})</option>
                    {rtos.map(r => (
                      <option key={r.rtoCode} value={r.rtoCode}>{r.rtoCode} · {r.primaryCity}</option>
                    ))}
                  </select>
                )}
                <select className="rto-select" value={sortBy} onChange={e => setSortBy(e.target.value)} title="Sort buses">
                  <option value="default">↕ Sort: Default</option>
                  <option value="departure">🕒 Soonest Departure</option>
                  <option value="fare">₹ Lowest Fare</option>
                  <option value="distance">📏 Shortest Distance</option>
                </select>
              </div>
              {(from || to || travelTime || travelDate !== todayStr || corporation !== 'ALL' || category !== 'ALL' || rtoFilter !== 'ALL' || runningOnly || sortBy !== 'default') && (
                <button
                  className="clear-filters-btn"
                  onClick={() => { pushNavStep(); setFrom(''); setTo(''); setTravelDate(todayStr); setTravelTime(''); setCorp('ALL'); setCategory('ALL'); setRtoFilter('ALL'); setRunningOnly(false); setSortBy('default') }}
                >
                  ✕ Clear
                </button>
              )}
            </div>

            <section className="content-grid">
              <div className="list-panel">
                <div className="panel-heading">
                  <div>
                    <h2>ಬಸ್‌ಗಳು ಮತ್ತು ವೇಳಾಪಟ್ಟಿ</h2>
                    <p>
                      {displayedBuses.length} ಬಸ್‌ಗಳು · 📅 {travelDate}
                      {travelTime ? ` · 🕒 ${formatTime12(travelTime)} IST+` : ' · ಎಲ್ಲಾ ಸಮಯ (IST)'}
                    </p>
                  </div>
                  <button className="icon-btn" onClick={loadBuses} title="Refresh"><RefreshCw size={17} /></button>
                </div>
                {loading && buses.length === 0 && (
                  <div className="skeleton-stack">
                    <div className="skeleton-card" />
                    <div className="skeleton-card" />
                    <div className="skeleton-card" />
                  </div>
                )}
                {!loading && displayedBuses.length === 0 && <div className="empty">ಬಸ್ ಕಂಡುಬಂದಿಲ್ಲ. ಬೇರೆ ನಗರ, ಪಟ್ಟಣ ಅಥವಾ ಗ್ರಾಮದ ಹೆಸರಿನಿಂದ ಹುಡುಕಿ.</div>}
                <div className="bus-list">
                  {displayedBuses.slice(0, busLimit).map(bus => {
                    const seg = bus.matchedSegment
                    const corpCode = bus.corporation.split('+')[0]
                    const dep24 = bus.activeDeparture || bus.stops[0]?.sch
                    const arr24 = bus.activeArrival || bus.stops[bus.stops.length - 1]?.sch
                    const dep12 = bus.activeDeparture12 || formatTime12(dep24)
                    const arr12 = bus.activeArrival12 || formatTime12(arr24)
                    const durLabel = calcDurationLabel(dep24, arr24)
                    return (
                      <div key={bus.id} className={`bus-card corp-accent-${corpCode} ${bus.isTransfer ? 'transfer-card' : ''} ${selected?.id === bus.id ? 'active' : ''}`} onClick={() => setSelected(bus)}>
                        <div className="bus-card-top">
                          <div className="tag-group">
                            <span className={`corp-tag corp-${corpCode}`}>{bus.corporation}</span>
                            {bus.rtoCode && <span className="rto-tag" title={bus.rtoOffice || bus.rtoCode}>🏛 {bus.rtoCode}</span>}
                            <span className={`cat-tag ${bus.isTransfer ? 'xfer-tag' : ''}`}>{bus.category}</span>
                            <span className="type-tag">{bus.type}</span>
                            <span className={`trip-state-pill state-${(bus.tripState || 'UPCOMING').toLowerCase()}`}>
                              {bus.tripState === 'RUNNING' ? <><span className="pulse-dot" /> Running Now</> : bus.tripState === 'COMPLETED' ? '✓ Done' : `🕒 Next ${bus.activeDeparture12 || formatTime12(bus.activeDeparture)}`}
                            </span>
                          </div>
                          <div className="tag-group">
                            {bus.shaktiEligible && <span className="shakti-badge-sm" title="Shakti Free for Women">🌸</span>}
                            {bus.studentDiscount > 0 && <span className="student-badge-sm" title="Student Pass">🎓</span>}
                          </div>
                        </div>
                        <div className="bus-card-header-row">
                          <div>
                            <h3>{bus.from} <span>→</span> {bus.to}</h3>
                            <p className="bus-type">
                              {bus.isTransfer ? 'Connecting Route (1 Transfer)' : <span className="bus-id-mono">{bus.id}</span>} · {bus.fromEn} → {bus.toEn}
                            </p>
                          </div>
                          <span className="fare-badge">₹{seg ? seg.fare : bus.fare}</span>
                        </div>

                        <div className="route-connector">
                          <div className="rc-end">
                            <b>{dep12}</b>
                            <span>{bus.fromEn}</span>
                          </div>
                          <div className="rc-line-wrap">
                            <span className="rc-pill">{durLabel ? `${durLabel} · ` : ''}{seg ? seg.distanceKm : bus.distanceKm} km · {bus.stops.length} stops</span>
                            <div className="rc-line"><i /><i /></div>
                          </div>
                          <div className="rc-end right">
                            <b>{arr12}</b>
                            <span>{bus.toEn}</span>
                          </div>
                        </div>

                        <p className="bus-via">via: {bus.stops.slice(1, -1).map(s => s.name).join(' · ') || 'Direct'}</p>
                        {seg && (
                          <div className="segment-banner">
                            🧭 Board <b>{seg.boardName}</b> ({seg.boardTime12}) → <b>{seg.alightName}</b> ({seg.alightTime12} IST) · {seg.distanceKm} km · ₹{seg.fare}
                          </div>
                        )}
                        {bus.isTransfer && bus.legs && (
                          <div className="transfer-legs">
                            {bus.legs.map((leg, lIdx) => (
                              <div key={`${bus.id}-leg-${lIdx}`} className="transfer-leg-row">
                                <span><b>Leg {lIdx + 1}:</b> {leg.busId} ({leg.corporation}) · {leg.fromEn} → {leg.toEn} · {leg.departure12} – {leg.arrival12}</span>
                                <button
                                  className="mini-track-btn"
                                  onClick={e => { e.stopPropagation(); openTracking(leg.busId, leg.tripIdx) }}
                                >
                                  Track Leg {lIdx + 1}
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                        {bus.statusText && <div className="card-live-status">{bus.statusText}</div>}

                        {bus.frequency && <div className="freq-line">🔄 {bus.frequency}</div>}

                        {!bus.isTransfer && (
                          <div className="timings-strip">
                            {(bus.allTripsStatus || (bus.timings || []).map((t, idx) => ({ idx, departure: t, state: 'UPCOMING' }))).map(t => (
                              <button
                                key={`${t.idx}-${t.departure}`}
                                className={`time-chip clickable trip-${t.state.toLowerCase()} ${bus.activeTripIdx === t.idx ? 'selected-trip' : ''}`}
                                title={`${t.boardDeparture12 || t.departure12 || formatTime12(t.departure)}${t.alightArrival12 || t.arrival12 || t.arrival ? ` – ${t.alightArrival12 || t.arrival12 || formatTime12(t.arrival)}` : ''} IST (${t.state})`}
                                onClick={e => { e.stopPropagation(); openTracking(bus.id, t.idx) }}
                              >
                                {t.state === 'RUNNING' ? '● ' : ''}{t.boardDeparture12 || t.departure12 || formatTime12(t.departure)}
                              </button>
                            ))}
                          </div>
                        )}

                        <div className="bus-meta">
                          <span><Clock3 size={14} /> {bus.activeDeparture12 || formatTime12(bus.activeDeparture || bus.stops[0]?.sch)} – {bus.activeArrival12 || formatTime12(bus.activeArrival || bus.stops[bus.stops.length - 1]?.sch)} IST</span>
                          <span><Route size={14} /> {seg ? seg.distanceKm : bus.distanceKm} km</span>
                          <span>₹{seg ? seg.fare : bus.fare}</span>
                          {!bus.isTransfer && (
                            <button
                              className="mini-track-btn"
                              onClick={e => { e.stopPropagation(); openTracking(bus.id, bus.activeTripIdx) }}
                            >
                              📍 ಲೈವ್ ಟ್ರ್ಯಾಕ್
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  })}
                  {displayedBuses.length > busLimit && (
                    <button className="load-more-btn" onClick={() => setBusLimit(l => l + 50)}>
                      Show more buses ({busLimit} of {displayedBuses.length})
                    </button>
                  )}
                </div>
              </div>

              <div className="map-panel sticky-map">
                <div className="map-title">
                  <div><h2>ನಕ್ಷೆಯಲ್ಲಿ ಬಸ್ ಮಾರ್ಗ</h2><p>{selected ? `${selected.fromEn} → ${selected.toEn} (${selected.stops.length} stops)` : 'ಬಸ್ ಆಯ್ಕೆ ಮಾಡಿ'}</p></div>
                  <span className="map-live">● Demo GPS</span>
                </div>
                <MapContainer center={[15.3173, 75.7139]} zoom={7} scrollWheelZoom className="map">
                  <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  {selected && (
                    <>
                      <FitRouteBounds points={routePoints} routeKey={selected.id} />
                      {selected.isTransfer && selected.transferStop ? (
                        <>
                          <Polyline positions={routePoints.slice(0, selected.transferStop.leg1SplitIdx + 1)} color="#f97316" weight={10} opacity={0.22} />
                          <Polyline positions={routePoints.slice(0, selected.transferStop.leg1SplitIdx + 1)} color="#ea580c" weight={4} />
                          <Polyline positions={routePoints.slice(selected.transferStop.leg1SplitIdx)} color="#0ea5e9" weight={10} opacity={0.18} />
                          <Polyline positions={routePoints.slice(selected.transferStop.leg1SplitIdx)} color="#0284c7" weight={4} dashArray="6 6" />
                        </>
                      ) : (
                        <>
                          <Polyline positions={routePoints} color="#f97316" weight={10} opacity={0.22} />
                          <Polyline positions={routePoints} color="#ea580c" weight={4} />
                        </>
                      )}
                      {selected.stops.map((s, idx) => {
                        const isTransferHub = selected.isTransfer && selected.transferStop && idx === selected.transferStop.leg1SplitIdx
                        const isBoardOrAlight = selected.matchedSegment && (idx === selected.matchedSegment.fromIdx || idx === selected.matchedSegment.toIdx)
                        const dotColor = isTransferHub ? '#0284c7' : isBoardOrAlight ? '#16a34a' : '#143d5b'
                        const size = isTransferHub || isBoardOrAlight ? 15 : 11
                        return (
                          <Marker
                            key={idx}
                            position={[s.lat, s.lng]}
                            icon={new L.DivIcon({
                              className: 'bus-marker',
                              html: `<div style="width:${size}px;height:${size}px;border-radius:50%;background:${dotColor};border:2px solid white;box-shadow:0 1px 4px #0004"></div>`,
                              iconSize: [size, size],
                              iconAnchor: [size / 2, size / 2]
                            })}
                          >
                            <Popup>
                              <b>{s.name}</b> ({s.kind}){isTransferHub ? ' · 🔄 Transfer Stand' : ''}<br />
                              {s.nameEn}<br />
                              Sch: {s.sch12 || formatTime12(s.sch)} IST · {s.dist} km
                            </Popup>
                          </Marker>
                        )
                      })}
                      <Marker position={[selected.lat, selected.lng]} icon={busIcon}>
                        <Popup><b>{selected.id}</b><br />{selected.from} → {selected.to}<br />₹{selected.fare}</Popup>
                      </Marker>
                    </>
                  )}
                </MapContainer>
                <div className="map-legend">
                  <span><i className="legend-swatch" style={{ background: '#ef7b35' }} /> Direct Route</span>
                  <span><i className="legend-swatch" style={{ background: '#0284c7' }} /> Transfer Leg / Hub</span>
                  <span><i className="legend-swatch" style={{ background: '#16a34a' }} /> Boarding / Alighting</span>
                </div>
                {selected && (
                  <div className="selected-info">
                    <b>{selected.isTransfer ? `Transfer via ${selected.transferStop?.nameEn}` : selected.id}</b>
                    <span>{selected.corporation} · {selected.type}</span>
                    <strong>ಮುಂದಿನ ನಿಲ್ದಾಣ: {selected.nextStop}</strong>
                    <button
                      className="mini-track-btn"
                      onClick={() => openTracking(selected.isTransfer ? selected.legs[0].busId : selected.id, selected.isTransfer ? selected.legs[0].tripIdx : selected.activeTripIdx)}
                    >
                      {selected.isTransfer ? 'Track Leg 1 →' : 'Find My Bus View →'}
                    </button>
                  </div>
                )}
              </div>
            </section>
          </>
        )}

        {/* ── TRACKING TAB ── */}
        {tab === 'tracking' && (
          <TrackingTab
            trackTarget={trackTarget}
            onSelectTrack={(id, idx) => openTracking(id, idx)}
            onClearTrack={clearTrackingSelection}
            onStepBack={stepBack}
            canStepBack={navHistory.length > 0}
          />
        )}

        {/* ── STANDS TAB ── */}
        {tab === 'stands' && (
          <BusStandsTab
            stands={stands}
            onRefresh={() => fetch(`${API}/busstands`).then(r => r.json()).then(d => setStands(d.busStands))}
            onTrackBus={openTracking}
            onSearchCity={searchPlaceFromDirectory}
          />
        )}

        {/* ── DISTRICTS, TALUKS, TOWNS & VILLAGES TAB ── */}
        {tab === 'districts' && (
          <div className="districts-tab">
            <div className="dir-header">
              <div>
                <h2>🗺️ ಕರ್ನಾಟಕದ ಎಲ್ಲಾ 31 ಜಿಲ್ಲೆಗಳು, ತಾಲ್ಲೂಕುಗಳು, ಪಟ್ಟಣಗಳು ಮತ್ತು ಗ್ರಾಮಗಳು</h2>
                <p>ಯಾವುದೇ ಜಿಲ್ಲೆ, ತಾಲ್ಲೂಕು, ಪಟ್ಟಣ (ಉದಾ: Mahalingpur) ಅಥವಾ ಗ್ರಾಮವನ್ನು ಹುಡುಕಿ ಮತ್ತು ಕ್ಲಿಕ್ ಮಾಡಿ ಬಸ್‌ಗಳನ್ನು ನೋಡಿ</p>
              </div>
              <div className="stand-search dir-search">
                <Search size={16} />
                <input
                  value={placeSearch}
                  onChange={e => setPlaceSearch(e.target.value)}
                  placeholder="ಜಿಲ್ಲೆ / ತಾಲ್ಲೂಕು / ಪಟ್ಟಣ / ಗ್ರಾಮ ಹುಡುಕಿ (e.g. Mahalingpur, Hampi, Gokak)..."
                />
              </div>
              <div className="region-pills">
                {regions.map(reg => (
                  <button
                    key={reg}
                    className={`cat-pill ${regionFilter === reg ? 'active' : ''}`}
                    onClick={() => setRegionFilter(reg)}
                  >
                    {reg === 'ALL' ? 'ಎಲ್ಲಾ ಪ್ರದೇಶಗಳು (All)' : reg}
                  </button>
                ))}
              </div>
            </div>

            <div className="districts-grid">
              {filteredDistricts.map(d => {
                const isOpen = selDistrict?.id === d.id || placeSearch.trim().length >= 2
                const corpKey = (d.corporation || 'KSRTC').split('/')[0]
                return (
                  <div
                    key={d.id}
                    className={`district-card corp-accent-${corpKey} ${isOpen ? 'active' : ''}`}
                    onClick={() => setSelDist(selDistrict?.id === d.id ? null : d)}
                  >
                    <div className="dist-header">
                      <b>{d.name} ({d.nameEn})</b>
                      <span className={`corp-tag corp-${corpKey}`}>{d.corporation}</span>
                    </div>
                    <small>HQ: {d.hq} · {d.region} Karnataka · {d.taluks.length} Taluks</small>
                    {isOpen && (
                      <div className="taluks-list" onClick={e => e.stopPropagation()}>
                        <div className="place-group">
                          <strong>🏛️ ತಾಲ್ಲೂಕುಗಳು ({d.taluks.length}):</strong>
                          <div className="taluk-chips">
                            {d.taluks.map(t => (
                              <button key={t} className="taluk-chip" onClick={() => searchPlaceFromDirectory(t)}>{t}</button>
                            ))}
                          </div>
                        </div>
                        {d.towns && d.towns.length > 0 && (
                          <div className="place-group">
                            <strong>🏘️ ಪಟ್ಟಣಗಳು / Towns ({d.towns.length}):</strong>
                            <div className="taluk-chips">
                              {d.towns.map(t => (
                                <button key={t} className="taluk-chip town-chip" onClick={() => searchPlaceFromDirectory(t)}>{t}</button>
                              ))}
                            </div>
                          </div>
                        )}
                        {d.villages && d.villages.length > 0 && (
                          <div className="place-group">
                            <strong>🌾 ಗ್ರಾಮಗಳು / Villages ({d.villages.length}):</strong>
                            <div className="taluk-chips">
                              {d.villages.map(v => (
                                <button key={v} className="taluk-chip village-chip" onClick={() => searchPlaceFromDirectory(v)}>{v}</button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* ── SHAKTI TAB ── */}
        {tab === 'shakti' && <ShaktiTab onTrackBus={openTracking} />}

        {/* ── STUDENT TAB ── */}
        {tab === 'student' && <StudentPassTab onTrackBus={openTracking} />}

        <footer>Find My Bus · KSRTC · BMTC · NWKRTC · KKRTC (Demo GPS &amp; Schedules)</footer>
      </main>
    </div>
  )
}

export default App
