import express from 'express'
import cors from 'cors'
import { buses, busStands, districts } from './data.js'

const app = express()
app.use(cors())
app.use(express.json())

// Live bus state
const liveBuses = buses.map(b => ({
  ...b,
  stops: b.stops.map(s => ({ ...s }))
}))

// Build flat searchable places index (Districts, Taluks, Towns, Villages, Bus Stands)
const allPlaces = (() => {
  const map = new Map()
  const addPlace = (nameEn, nameKn, kind, district, extra = {}) => {
    const key = `${nameEn.toLowerCase()}|${kind}`
    if (!map.has(key)) {
      map.set(key, { nameEn, name: nameKn || nameEn, kind, district, ...extra })
    }
  }
  for (const d of districts) {
    addPlace(d.hq, d.name, 'City', d.nameEn, { corporation: d.corporation })
    for (const t of d.taluks) addPlace(t, t, 'Taluk', d.nameEn, { corporation: d.corporation })
    for (const t of d.towns || []) addPlace(t, t, 'Town', d.nameEn, { corporation: d.corporation })
    for (const v of d.villages || []) addPlace(v, v, 'Village', d.nameEn, { corporation: d.corporation })
  }
  for (const b of busStands) {
    addPlace(b.city, b.name, 'Bus Stand', b.district, { standName: b.nameEn, lat: b.lat, lng: b.lng, corporation: b.corporation })
  }
  for (const bus of buses) {
    for (const s of bus.stops) {
      addPlace(s.nameEn, s.name, s.kind || 'Stop', '', { lat: s.lat, lng: s.lng })
    }
  }
  return Array.from(map.values())
})()

function getISTNow() {
  const now = new Date()
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    }).formatToParts(now).map(p => [p.type, p.value])
  )
  const hours = Number(parts.hour === '24' ? 0 : parts.hour)
  const minutes = Number(parts.minute)
  const seconds = Number(parts.second)
  const curMins = hours * 60 + minutes + seconds / 60
  return {
    now,
    dateStr: `${parts.year}-${parts.month}-${parts.day}`,
    hours,
    minutes,
    seconds,
    curMins,
    time12: formatAmPm(hours * 60 + minutes)
  }
}

function toMins(t) {
  if (!t) return null
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}

function formatMins(mins) {
  const m = ((Math.round(mins) % 1440) + 1440) % 1440
  const hh = String(Math.floor(m / 60)).padStart(2, '0')
  const mm = String(m % 60).padStart(2, '0')
  return `${hh}:${mm}`
}

function formatAmPm(mins) {
  const m = ((Math.round(mins) % 1440) + 1440) % 1440
  const h24 = Math.floor(m / 60)
  const mm = String(m % 60).padStart(2, '0')
  const period = h24 >= 12 ? 'PM' : 'AM'
  const h12 = String(h24 % 12 || 12).padStart(2, '0')
  return `${h12}:${mm} ${period}`
}

function getStopOffsets(bus) {
  const baseStartMins = toMins(bus.stops[0]?.sch) ?? 480
  let prevRaw = baseStartMins
  const offsets = bus.stops.map((s, idx) => {
    let raw = toMins(s.sch) ?? prevRaw
    if (idx > 0 && raw < prevRaw) raw += 1440
    prevRaw = raw
    return raw - baseStartMins
  })
  const totalDuration = Math.max(offsets[offsets.length - 1] || 60, 15)
  return { baseStartMins, offsets, totalDuration }
}

/**
 * Evaluates a single scheduled departure against current local time,
 * handling trips that cross midnight cleanly.
 */
function evaluateTripWindow(depMins, totalDuration, curMins) {
  let elapsed = curMins - depMins
  if (elapsed < 0 && curMins < 600 && depMins + totalDuration >= 1440) {
    // Early morning continuation of previous night's departure
    const overnightElapsed = curMins + 1440 - depMins
    if (overnightElapsed >= 0 && overnightElapsed <= totalDuration) {
      elapsed = overnightElapsed
    }
  }
  if (elapsed >= 0 && elapsed <= totalDuration) {
    return { state: 'RUNNING', elapsed, startsInMins: 0 }
  }
  const startsInMins = depMins > curMins ? depMins - curMins : (1440 - curMins) + depMins
  const completedToday = depMins < curMins && elapsed > totalDuration
  return {
    state: completedToday ? 'COMPLETED' : 'UPCOMING',
    elapsed: completedToday ? totalDuration : 0,
    startsInMins: Math.round(startsInMins)
  }
}

/**
 * Computes accurate trip status, GPS coordinates, stop states, and ETAs for a bus.
 */
function computeTripSnapshot(bus, requestedTrip = null, simulateFuture = false) {
  const timings = bus.timings && bus.timings.length ? bus.timings : [bus.stops[0]?.sch || '08:00']
  const { offsets, totalDuration } = getStopOffsets(bus)
  const ist = getISTNow()
  const now = ist.now
  const curMins = ist.curMins

  const allTripsStatus = timings.map((t, idx) => {
    const dep = toMins(t) ?? 480
    const ev = evaluateTripWindow(dep, totalDuration, curMins)
    return {
      idx,
      departure: t,
      departure12: formatAmPm(dep),
      arrival: formatMins(dep + totalDuration),
      arrival12: formatAmPm(dep + totalDuration),
      state: ev.state,
      startsInMins: ev.startsInMins
    }
  })

  // Select requested trip or automatically pick RUNNING -> soonest UPCOMING -> last COMPLETED
  let tripIdx = 0
  if (requestedTrip !== null && !Number.isNaN(requestedTrip) && requestedTrip >= 0 && requestedTrip < timings.length) {
    tripIdx = requestedTrip
  } else {
    const running = allTripsStatus.find(t => t.state === 'RUNNING')
    if (running) {
      tripIdx = running.idx
    } else {
      const upcoming = allTripsStatus
        .filter(t => t.state === 'UPCOMING')
        .sort((a, b) => a.startsInMins - b.startsInMins)[0]
      tripIdx = upcoming ? upcoming.idx : allTripsStatus.length - 1
    }
  }

  const selectedDepMins = toMins(timings[tripIdx]) ?? 480
  const ev = evaluateTripWindow(selectedDepMins, totalDuration, curMins)
  const delayMins = bus.id.charCodeAt(bus.id.length - 1) % 3 === 0 ? 2 : 0

  let effectiveState = ev.state
  let simElapsed = ev.elapsed
  let isSimulatedPreview = false

  if (simulateFuture && ev.state !== 'RUNNING') {
    isSimulatedPreview = true
    effectiveState = 'RUNNING'
    simElapsed = (((Date.now() / 1000) % 150) / 150) * totalDuration * 0.85 + totalDuration * 0.08
  }

  let currentStopIdx = 0
  let nextStopIdx = 0
  let segFrac = 0

  if (effectiveState === 'UPCOMING') {
    currentStopIdx = 0
    nextStopIdx = Math.min(1, bus.stops.length - 1)
    segFrac = 0
  } else if (effectiveState === 'COMPLETED') {
    currentStopIdx = bus.stops.length - 1
    nextStopIdx = bus.stops.length - 1
    segFrac = 1
  } else {
    for (let i = 0; i < offsets.length; i++) {
      if (offsets[i] <= simElapsed) currentStopIdx = i
    }
    nextStopIdx = Math.min(currentStopIdx + 1, bus.stops.length - 1)
    const segStart = offsets[currentStopIdx]
    const segEnd = offsets[nextStopIdx]
    segFrac = segEnd > segStart ? Math.min(1, Math.max(0, (simElapsed - segStart) / (segEnd - segStart))) : 1
  }

  const sCur = bus.stops[currentStopIdx]
  const sNext = bus.stops[nextStopIdx]
  const liveLat = sCur.lat + (sNext.lat - sCur.lat) * segFrac
  const liveLng = sCur.lng + (sNext.lng - sCur.lng) * segFrac

  const kmCovered = effectiveState === 'UPCOMING'
    ? 0
    : effectiveState === 'COMPLETED'
      ? bus.distanceKm
      : Math.round(sCur.dist + (sNext.dist - sCur.dist) * segFrac)
  const kmRemaining = Math.max(0, bus.distanceKm - kmCovered)
  const progressPct = bus.distanceKm > 0 ? Math.min(100, Math.round((kmCovered / bus.distanceKm) * 100)) : 0
  const speedKmh = effectiveState === 'RUNNING'
    ? (bus.category === 'City Bus' ? 28 + (Math.floor(Date.now() / 5000) % 8) : 50 + (Math.floor(Date.now() / 5000) % 12))
    : 0

  const enrichedStops = bus.stops.map((stop, i) => {
    const tripStopMins = selectedDepMins + offsets[i]
    const estMins = tripStopMins + (effectiveState === 'UPCOMING' ? 0 : delayMins)
    let status = 'upcoming'
    if (effectiveState === 'COMPLETED') {
      status = i === bus.stops.length - 1 ? 'current' : 'departed'
    } else if (effectiveState === 'UPCOMING') {
      status = i === 0 ? 'current' : 'upcoming'
    } else {
      if (i < currentStopIdx) status = 'departed'
      else if (i === currentStopIdx) status = 'current'
    }

    let etaMinutes = null
    if (effectiveState === 'UPCOMING') {
      etaMinutes = Math.max(1, Math.round(ev.startsInMins + offsets[i]))
    } else if (status === 'upcoming') {
      etaMinutes = Math.max(1, Math.round(offsets[i] - simElapsed + delayMins))
    }

    return {
      ...stop,
      sch: formatMins(tripStopMins),
      sch12: formatAmPm(tripStopMins),
      est: formatMins(estMins),
      est12: formatAmPm(estMins),
      status,
      etaMinutes
    }
  })

  let statusText = ''
  if (effectiveState === 'UPCOMING') {
    const hrs = Math.floor(ev.startsInMins / 60)
    const mins = ev.startsInMins % 60
    const waitStr = hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`
    statusText = `Scheduled at ${allTripsStatus[tripIdx].departure12} IST • Departs in ${waitStr} from ${bus.stops[0].nameEn}`
  } else if (effectiveState === 'COMPLETED') {
    statusText = `Completed • Arrived at ${bus.stops[bus.stops.length - 1].nameEn} (${allTripsStatus[tripIdx].arrival12} IST)`
  } else if (currentStopIdx === bus.stops.length - 1) {
    statusText = `Arrived at ${sCur.nameEn} (${sCur.name})`
  } else {
    const kmToNext = Math.max(0, sNext.dist - kmCovered)
    const minsToNext = Math.max(1, Math.round(offsets[nextStopIdx] - simElapsed + delayMins))
    statusText = segFrac < 0.1
      ? `At ${sCur.nameEn} • Departing toward ${sNext.nameEn}`
      : `Crossed ${sCur.nameEn} • ${kmToNext} km to ${sNext.nameEn} (${minsToNext} min)`
  }

  return {
    bus: {
      id: bus.id,
      corporation: bus.corporation,
      category: bus.category,
      type: bus.type,
      from: bus.from,
      fromEn: bus.fromEn,
      to: bus.to,
      toEn: bus.toEn,
      distanceKm: bus.distanceKm,
      fare: bus.fare,
      timings,
      allTripsStatus,
      selectedTripIdx: tripIdx,
      selectedDeparture: timings[tripIdx],
      selectedDeparture12: allTripsStatus[tripIdx].departure12,
      selectedArrival: allTripsStatus[tripIdx].arrival,
      selectedArrival12: allTripsStatus[tripIdx].arrival12,
      shaktiEligible: bus.shaktiEligible,
      studentDiscount: bus.studentDiscount,
      frequency: bus.frequency || null
    },
    timezone: 'IST (Asia/Kolkata)',
    currentTimeIST: `${ist.time12} IST`,
    tripState: effectiveState,
    actualTripState: ev.state,
    isSimulatedPreview,
    startsInMins: ev.startsInMins,
    currentStopIdx,
    nextStopIdx,
    segFrac: Number(segFrac.toFixed(2)),
    currentStop: enrichedStops[currentStopIdx],
    nextStop: enrichedStops[nextStopIdx],
    lat: liveLat,
    lng: liveLng,
    kmCovered,
    kmRemaining,
    progressPct,
    speedKmh,
    delayMins: effectiveState === 'RUNNING' ? delayMins : 0,
    statusText,
    stops: enrichedStops,
    lastUpdated: now.toISOString()
  }
}

function stopMatchesStand(stop, stand) {
  if (stop.standId && stop.standId === stand.id) return true
  const sStand = (stop.stand || '').toLowerCase()
  const sNameEn = (stop.nameEn || '').toLowerCase()
  const stCity = stand.city.toLowerCase()
  const stNameEn = stand.nameEn.toLowerCase()
  const stNameKn = stand.name.toLowerCase()

  if (sStand && (stNameKn.includes(sStand) || sStand.includes(stNameKn.split(' ')[0]))) {
    if (sNameEn.includes(stCity) || stCity.includes(sNameEn.split(' ')[0])) return true
  }
  if (sNameEn === stNameEn || sNameEn === stCity || sNameEn.startsWith(`${stCity} (`)) return true
  if (stand.id === 'BS001' && (sNameEn.includes('majestic') || sNameEn.includes('bengaluru (majestic)'))) return true
  if (stand.id === 'BS006' && sNameEn.includes('mysuru city bus stand')) return true
  if (stand.id === 'BS008' && sNameEn.includes('state bank')) return true
  if (stand.id === 'BS007' && sNameEn === 'mangaluru') return true
  return false
}

// Canonicalize missing standIds on hand-crafted routes so all routes share stand IDs cleanly
for (const bus of liveBuses) {
  for (const st of bus.stops) {
    if (st.standId) continue
    let bestStand = null
    let bestKm = Infinity
    for (const stand of busStands) {
      if (!stopMatchesStand(st, stand)) continue
      const km = Math.hypot((st.lat - stand.lat) * 111, (st.lng - stand.lng) * 105)
      if (km < 15 && km < bestKm) {
        bestKm = km
        bestStand = stand
      }
    }
    if (bestStand) st.standId = bestStand.id
  }
}

// Pre-index all bus routes serving each bus stand for instant lookup & timeline generation
const standRoutesMap = (() => {
  const map = new Map()
  for (const stand of busStands) {
    const entries = []
    for (const bus of liveBuses) {
      const stopIdx = bus.stops.findIndex(st => stopMatchesStand(st, stand))
      if (stopIdx !== -1) entries.push({ bus, stopIdx })
    }
    map.set(stand.id, entries)
  }
  return map
})()

function busMatchesPlace(bus, query) {
  if (!query) return true
  const q = query.trim().toLowerCase()
  return (
    bus.from.toLowerCase().includes(q) ||
    (bus.fromEn || '').toLowerCase().includes(q) ||
    bus.to.toLowerCase().includes(q) ||
    (bus.toEn || '').toLowerCase().includes(q) ||
    bus.stops.some(s => s.name.toLowerCase().includes(q) || s.nameEn.toLowerCase().includes(q))
  )
}

function stopMatchesQuery(stop, q) {
  return (
    stop.name.toLowerCase().includes(q) ||
    stop.nameEn.toLowerCase().includes(q) ||
    (stop.stand || '').toLowerCase().includes(q) ||
    (q.startsWith('ka-') && (stop.rtoCode || '').toLowerCase().includes(q))
  )
}

function findBusSegment(bus, fromQuery, toQuery) {
  const qf = (fromQuery || '').trim().toLowerCase()
  const qt = (toQuery || '').trim().toLowerCase()
  const lastIdx = bus.stops.length - 1
  if (lastIdx < 1) return null

  const matchesFromAt = (idx) => {
    if (idx >= lastIdx) return false
    if (stopMatchesQuery(bus.stops[idx], qf)) return true
    if (idx === 0 && (bus.from.toLowerCase().includes(qf) || (bus.fromEn || '').toLowerCase().includes(qf))) return true
    return false
  }

  const matchesToAt = (idx) => {
    if (idx <= 0) return false
    if (stopMatchesQuery(bus.stops[idx], qt)) return true
    if (idx === lastIdx && (bus.to.toLowerCase().includes(qt) || (bus.toEn || '').toLowerCase().includes(qt))) return true
    return false
  }

  if (!qf && !qt) return { fromIdx: 0, toIdx: lastIdx }

  if (qf && !qt) {
    for (let i = 0; i < lastIdx; i++) {
      if (matchesFromAt(i)) return { fromIdx: i, toIdx: lastIdx }
    }
    return null
  }

  if (!qf && qt) {
    for (let j = 1; j <= lastIdx; j++) {
      if (matchesToAt(j)) return { fromIdx: 0, toIdx: j }
    }
    return null
  }

  // Require strictly directed match: boarding stop index < alighting stop index
  for (let i = 0; i < lastIdx; i++) {
    if (!matchesFromAt(i)) continue
    for (let j = i + 1; j <= lastIdx; j++) {
      if (matchesToAt(j)) return { fromIdx: i, toIdx: j }
    }
  }
  return null
}

function haversineApproxKm(a, b) {
  const toRad = d => (d * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}

function findTransferRoutes({ qFrom, qTo, qCorp, qCat, targetMins, isFutureDate, qDate, todayStr }) {
  if (!qFrom || !qTo) return []
  const qf = qFrom.trim().toLowerCase()
  const qt = qTo.trim().toLowerCase()
  if (qf === qt) return []

  const eligible = liveBuses.filter(bus =>
    (!qCorp || bus.corporation === qCorp) &&
    (!qCat || (bus.category || 'Intercity').toLowerCase() === qCat)
  )

  // Map transfer stops reachable from origin
  const hubArrivals = new Map()
  for (const b1 of eligible) {
    const seg1 = findBusSegment(b1, qFrom, '')
    if (!seg1) continue
    const fi = seg1.fromIdx
    const { offsets: off1 } = getStopOffsets(b1)
    for (let h = fi + 1; h < b1.stops.length; h++) {
      const stopH = b1.stops[h]
      const key = stopH.standId || stopH.nameEn.toLowerCase()
      if (!hubArrivals.has(key)) hubArrivals.set(key, [])
      hubArrivals.get(key).push({ bus: b1, fi, hubIdx: h, stop: stopH, offsets: off1 })
    }
  }

  const rawPairs = []
  for (const b2 of eligible) {
    const seg2 = findBusSegment(b2, '', qTo)
    if (!seg2) continue
    const ti = seg2.toIdx
    const { offsets: off2 } = getStopOffsets(b2)
    for (let h = 0; h < ti; h++) {
      const stopH2 = b2.stops[h]
      const key = stopH2.standId || stopH2.nameEn.toLowerCase()
      const entries1 = hubArrivals.get(key)
      if (!entries1) continue

      for (const e1 of entries1) {
        if (e1.bus.id === b2.id) continue
        if (haversineApproxKm(e1.stop, stopH2) > 6) continue
        const fromStop = e1.bus.stops[e1.fi]
        const toStop = b2.stops[ti]
        const leg1Km = Math.max(2, (e1.stop.dist ?? 0) - (fromStop.dist ?? 0))
        const leg2Km = Math.max(2, (toStop.dist ?? 0) - (stopH2.dist ?? 0))
        const directCrow = haversineApproxKm(fromStop, toStop) * 1.18
        if (directCrow > 15 && leg1Km + leg2Km > directCrow * 1.85) continue
        rawPairs.push({ e1, b2, hubIdx2: h, ti, off2, totalKm: leg1Km + leg2Km, leg1Km, leg2Km })
      }
    }
  }

  rawPairs.sort((a, b) => a.totalKm - b.totalKm)

  const seenTransfers = new Set()
  const results = []
  const { curMins } = getISTNow()

  for (const p of rawPairs) {
    if (results.length >= 10) break
    const dedupKey = `${p.e1.stop.nameEn.toLowerCase()}|${p.e1.bus.corporation}|${p.b2.corporation}`
    const exactBusPair = `${p.e1.bus.id}+${p.b2.id}`
    if (seenTransfers.has(exactBusPair) || seenTransfers.has(dedupKey) && results.length >= 5) continue

    const timings1 = p.e1.bus.timings?.length ? p.e1.bus.timings : [p.e1.bus.stops[0]?.sch || '08:00']
    const timings2 = p.b2.timings?.length ? p.b2.timings : [p.b2.stops[0]?.sch || '08:00']
    const leg1Dur = p.e1.offsets[p.e1.hubIdx] - p.e1.offsets[p.e1.fi]
    const leg2Dur = p.off2[p.ti] - p.off2[p.hubIdx2]

    let bestSchedule = null
    let bestScore = Infinity

    for (let i1 = 0; i1 < timings1.length; i1++) {
      const dep1 = toMins(timings1[i1]) ?? 480
      const board1 = dep1 + p.e1.offsets[p.e1.fi]
      const board1Mod = board1 % 1440
      if (targetMins !== null && board1Mod < targetMins - 10) continue

      const arrHub = board1 + leg1Dur
      for (let i2 = 0; i2 < timings2.length; i2++) {
        const dep2 = toMins(timings2[i2]) ?? 480
        let depHub = dep2 + p.off2[p.hubIdx2]
        let waitMins = depHub - arrHub
        while (waitMins < 0) waitMins += 1440
        if (waitMins < 12 || waitMins > 180) continue

        const upcomingBias = isFutureDate || targetMins !== null
          ? board1Mod
          : (board1Mod >= curMins - 5 ? board1Mod - curMins : 1440)
        const score = upcomingBias + waitMins + (leg1Dur + leg2Dur)
        if (score < bestScore) {
          const effectiveDepHub = arrHub + waitMins
          bestScore = score
          bestSchedule = { i1, i2, board1, arrHub, depHub: effectiveDepHub, arrDest: effectiveDepHub + leg2Dur, waitMins }
        }
      }
    }

    if (!bestSchedule) continue
    seenTransfers.add(exactBusPair)
    seenTransfers.add(dedupKey)

    const leg1Fare = Math.max(10, Math.round((p.e1.bus.fare * (p.leg1Km / Math.max(1, p.e1.bus.distanceKm))) / 5) * 5)
    const leg2Fare = Math.max(10, Math.round((p.b2.fare * (p.leg2Km / Math.max(1, p.b2.distanceKm))) / 5) * 5)
    const fromStop = p.e1.bus.stops[p.e1.fi]
    const hubStop = p.e1.stop
    const toStop = p.b2.stops[p.ti]

    const leg1Stops = p.e1.bus.stops.slice(p.e1.fi, p.e1.hubIdx + 1).map(s => ({ ...s, leg: 1 }))
    const leg2Stops = p.b2.stops.slice(p.hubIdx2 + 1, p.ti + 1).map(s => ({ ...s, leg: 2 }))
    const combinedStops = [...leg1Stops, ...leg2Stops]

    const dep12 = formatAmPm(bestSchedule.board1)
    const arr12 = formatAmPm(bestSchedule.arrDest)

    results.push({
      id: `XFER-${p.e1.bus.id}-${p.b2.id}`,
      isTransfer: true,
      corporation: p.e1.bus.corporation === p.b2.corporation ? p.e1.bus.corporation : `${p.e1.bus.corporation}+${p.b2.corporation}`,
      category: 'Connecting',
      type: `1 Transfer via ${hubStop.nameEn}`,
      from: fromStop.name,
      fromEn: fromStop.nameEn,
      to: toStop.name,
      toEn: toStop.nameEn,
      distanceKm: p.totalKm,
      fare: leg1Fare + leg2Fare,
      shaktiEligible: Boolean(p.e1.bus.shaktiEligible && p.b2.shaktiEligible),
      studentDiscount: Math.min(p.e1.bus.studentDiscount || 0, p.b2.studentDiscount || 0),
      lat: fromStop.lat,
      lng: fromStop.lng,
      nextStop: hubStop.nameEn,
      tripState: 'UPCOMING',
      activeTripIdx: bestSchedule.i1,
      activeDeparture: formatMins(bestSchedule.board1),
      activeDeparture12: dep12,
      activeArrival: formatMins(bestSchedule.arrDest),
      activeArrival12: arr12,
      waitMins: bestSchedule.waitMins,
      transferStop: {
        name: hubStop.name,
        nameEn: hubStop.nameEn,
        lat: hubStop.lat,
        lng: hubStop.lng,
        arrTime12: formatAmPm(bestSchedule.arrHub),
        depTime12: formatAmPm(bestSchedule.depHub),
        leg1SplitIdx: leg1Stops.length - 1
      },
      legs: [
        {
          busId: p.e1.bus.id,
          tripIdx: bestSchedule.i1,
          corporation: p.e1.bus.corporation,
          type: p.e1.bus.type,
          fromEn: fromStop.nameEn,
          toEn: hubStop.nameEn,
          departure12: dep12,
          arrival12: formatAmPm(bestSchedule.arrHub),
          distanceKm: p.leg1Km,
          fare: leg1Fare
        },
        {
          busId: p.b2.id,
          tripIdx: bestSchedule.i2,
          corporation: p.b2.corporation,
          type: p.b2.type,
          fromEn: hubStop.nameEn,
          toEn: toStop.nameEn,
          departure12: formatAmPm(bestSchedule.depHub),
          arrival12: arr12,
          distanceKm: p.leg2Km,
          fare: leg2Fare
        }
      ],
      statusText: `Via ${hubStop.nameEn} (${formatAmPm(bestSchedule.arrHub)} → ${formatAmPm(bestSchedule.depHub)}, ${bestSchedule.waitMins}m wait)`,
      allTripsStatus: [
        { idx: 0, departure: formatMins(bestSchedule.board1), departure12: dep12, arrival: formatMins(bestSchedule.arrDest), arrival12: arr12, state: 'UPCOMING' }
      ],
      timings: [formatMins(bestSchedule.board1)],
      selectedDate: qDate || todayStr,
      stops: combinedStops,
      _sortMins: bestSchedule.board1 % 1440
    })
  }

  if (results.length > 0) return results

  // Fallback: 2-transfer corridor connecting remote stands via regional hubs (e.g. Town -> HQ1 -> HQ2 -> Town)
  const fromCandidates = []
  const toCandidates = []
  for (const bus of eligible) {
    const segF = findBusSegment(bus, qFrom, '')
    if (segF) fromCandidates.push({ bus, fi: segF.fromIdx, offsets: getStopOffsets(bus).offsets })
    const segT = findBusSegment(bus, '', qTo)
    if (segT) toCandidates.push({ bus, ti: segT.toIdx, offsets: getStopOffsets(bus).offsets })
  }
  if (!fromCandidates.length || !toCandidates.length) return results

  const fromOrigin = fromCandidates[0].bus.stops[fromCandidates[0].fi]
  const toDest = toCandidates[0].bus.stops[toCandidates[0].ti]
  const directCrow = haversineApproxKm(fromOrigin, toDest) * 1.18

  // Hub1 map: standId -> best arrival leg1; Hub2 map: standId -> best arrival leg3
  const hub1Map = new Map()
  for (const fc of fromCandidates.slice(0, 30)) {
    for (let h1 = fc.fi + 1; h1 < fc.bus.stops.length; h1++) {
      const s1 = fc.bus.stops[h1]
      const k1 = s1.standId || s1.nameEn.toLowerCase()
      const km1 = Math.max(2, (s1.dist ?? 0) - (fc.bus.stops[fc.fi].dist ?? 0))
      const cur = hub1Map.get(k1)
      if (!cur || km1 < cur.km1) hub1Map.set(k1, { fc, h1, stop1: s1, km1 })
    }
  }
  const hub2Map = new Map()
  for (const tc of toCandidates.slice(0, 30)) {
    for (let h2 = 0; h2 < tc.ti; h2++) {
      const s2 = tc.bus.stops[h2]
      const k2 = s2.standId || s2.nameEn.toLowerCase()
      const km3 = Math.max(2, (tc.bus.stops[tc.ti].dist ?? 0) - (s2.dist ?? 0))
      const cur = hub2Map.get(k2)
      if (!cur || km3 < cur.km3) hub2Map.set(k2, { tc, h2, stop2: s2, km3 })
    }
  }

  const twoXferPairs = []
  for (const bMid of eligible) {
    for (let m1 = 0; m1 < bMid.stops.length - 1; m1++) {
      const k1 = bMid.stops[m1].standId || bMid.stops[m1].nameEn.toLowerCase()
      const left = hub1Map.get(k1)
      if (!left || left.fc.bus.id === bMid.id) continue
      for (let m2 = m1 + 1; m2 < bMid.stops.length; m2++) {
        const k2 = bMid.stops[m2].standId || bMid.stops[m2].nameEn.toLowerCase()
        const right = hub2Map.get(k2)
        if (!right || right.tc.bus.id === bMid.id || right.tc.bus.id === left.fc.bus.id) continue
        const km2 = Math.max(2, (bMid.stops[m2].dist ?? 0) - (bMid.stops[m1].dist ?? 0))
        const totalKm = left.km1 + km2 + right.km3
        if (directCrow > 20 && totalKm > directCrow * 2.0) continue
        twoXferPairs.push({ left, bMid, m1, m2, km2, right, totalKm })
      }
    }
  }

  twoXferPairs.sort((a, b) => a.totalKm - b.totalKm)
  const seen2 = new Set()

  for (const p of twoXferPairs) {
    if (results.length >= 5) break
    const dedup = `${p.left.stop1.nameEn}->${p.right.stop2.nameEn}`
    if (seen2.has(dedup)) continue
    seen2.add(dedup)

    const b1 = p.left.fc.bus
    const b2 = p.bMid
    const b3 = p.right.tc.bus
    const off2 = getStopOffsets(b2).offsets
    const b1Timings = b1.timings?.length ? b1.timings : [b1.stops[0]?.sch || '08:00']
    const timings2 = b2.timings?.length ? b2.timings : [b2.stops[0]?.sch || '08:00']
    const timings3 = b3.timings?.length ? b3.timings : [b3.stops[0]?.sch || '08:00']
    let matched2Xfer = null

    for (let k1 = 0; k1 < b1Timings.length && !matched2Xfer; k1++) {
      const dep1 = toMins(b1Timings[k1]) ?? 480
      const board1Cand = dep1 + p.left.fc.offsets[p.left.fc.fi]
      if (targetMins !== null && (board1Cand % 1440) < targetMins - 10) continue

      const arrH1Cand = board1Cand + (p.left.fc.offsets[p.left.h1] - p.left.fc.offsets[p.left.fc.fi])
      for (let k2 = 0; k2 < timings2.length && !matched2Xfer; k2++) {
        const cand2 = (toMins(timings2[k2]) ?? 480) + off2[p.m1]
        let w12 = cand2 - arrH1Cand
        while (w12 < 0) w12 += 1440
        if (w12 < 10 || w12 > 300) continue

        const depH1Cand = arrH1Cand + w12
        const arrH2Cand = depH1Cand + (off2[p.m2] - off2[p.m1])
        for (let k3 = 0; k3 < timings3.length; k3++) {
          const cand3 = (toMins(timings3[k3]) ?? 480) + p.right.tc.offsets[p.right.h2]
          let w23 = cand3 - arrH2Cand
          while (w23 < 0) w23 += 1440
          if (w23 < 10 || w23 > 300) continue
          matched2Xfer = { i1: k1, i2: k2, i3: k3, board1: board1Cand, arrH1: arrH1Cand, depH1: depH1Cand, arrH2: arrH2Cand, depH2: arrH2Cand + w23 }
          break
        }
      }
    }
    if (!matched2Xfer) continue
    const { i1, i2, i3, board1, arrH1, depH1, arrH2, depH2 } = matched2Xfer

    const arrDest = depH2 + (p.right.tc.offsets[p.right.tc.ti] - p.right.tc.offsets[p.right.h2])
    const s1List = b1.stops.slice(p.left.fc.fi, p.left.h1 + 1).map(s => ({ ...s, leg: 1 }))
    const s2List = b2.stops.slice(p.m1 + 1, p.m2 + 1).map(s => ({ ...s, leg: 2 }))
    const s3List = b3.stops.slice(p.right.h2 + 1, p.right.tc.ti + 1).map(s => ({ ...s, leg: 3 }))
    const f1 = Math.max(10, Math.round((b1.fare * (p.left.km1 / Math.max(1, b1.distanceKm))) / 5) * 5)
    const f2 = Math.max(15, Math.round((b2.fare * (p.km2 / Math.max(1, b2.distanceKm))) / 5) * 5)
    const f3 = Math.max(10, Math.round((b3.fare * (p.right.km3 / Math.max(1, b3.distanceKm))) / 5) * 5)
    const dep12 = formatAmPm(board1)
    const arr12 = formatAmPm(arrDest)

    results.push({
      id: `XFER2-${b1.id}-${b2.id}-${b3.id}`,
      isTransfer: true,
      corporation: `${b1.corporation}+${b2.corporation}`,
      category: 'Connecting',
      type: `2 Transfers (${p.left.stop1.nameEn} → ${p.right.stop2.nameEn})`,
      from: s1List[0].name,
      fromEn: s1List[0].nameEn,
      to: s3List[s3List.length - 1].name,
      toEn: s3List[s3List.length - 1].nameEn,
      distanceKm: p.totalKm,
      fare: f1 + f2 + f3,
      shaktiEligible: Boolean(b1.shaktiEligible && b2.shaktiEligible && b3.shaktiEligible),
      studentDiscount: Math.min(b1.studentDiscount || 0, b2.studentDiscount || 0, b3.studentDiscount || 0),
      lat: s1List[0].lat,
      lng: s1List[0].lng,
      nextStop: p.left.stop1.nameEn,
      tripState: 'UPCOMING',
      activeTripIdx: i1,
      activeDeparture: formatMins(board1),
      activeDeparture12: dep12,
      activeArrival: formatMins(arrDest),
      activeArrival12: arr12,
      waitMins: Math.round((depH1 - arrH1) + (depH2 - arrH2)),
      transferStop: {
        name: p.left.stop1.name,
        nameEn: p.left.stop1.nameEn,
        lat: p.left.stop1.lat,
        lng: p.left.stop1.lng,
        leg1SplitIdx: s1List.length - 1
      },
      legs: [
        { busId: b1.id, tripIdx: i1, corporation: b1.corporation, type: b1.type, fromEn: s1List[0].nameEn, toEn: p.left.stop1.nameEn, departure12: dep12, arrival12: formatAmPm(arrH1), distanceKm: p.left.km1, fare: f1 },
        { busId: b2.id, tripIdx: i2, corporation: b2.corporation, type: b2.type, fromEn: p.left.stop1.nameEn, toEn: p.right.stop2.nameEn, departure12: formatAmPm(depH1), arrival12: formatAmPm(arrH2), distanceKm: p.km2, fare: f2 },
        { busId: b3.id, tripIdx: i3, corporation: b3.corporation, type: b3.type, fromEn: p.right.stop2.nameEn, toEn: s3List[s3List.length - 1].nameEn, departure12: formatAmPm(depH2), arrival12: arr12, distanceKm: p.right.km3, fare: f3 }
      ],
      statusText: `Via ${p.left.stop1.nameEn} & ${p.right.stop2.nameEn}`,
      allTripsStatus: [{ idx: 0, departure: formatMins(board1), departure12: dep12, arrival: formatMins(arrDest), arrival12: arr12, state: 'UPCOMING' }],
      timings: [formatMins(board1)],
      selectedDate: qDate || todayStr,
      stops: [...s1List, ...s2List, ...s3List],
      _sortMins: board1 % 1440
    })
  }

  return results
}

// ── Health ──────────────────────────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  const ist = getISTNow()
  res.json({ ok: true, mode: 'DEMO GPS', timezone: 'Asia/Kolkata', serverTime: `${ist.time12} IST`, date: ist.dateStr })
})

// ── Stats ───────────────────────────────────────────────────────────────────
app.get('/api/stats', (_req, res) => {
  const corps = {}
  const categories = {}
  let totalTaluks = 0
  let totalVillages = 0
  let totalTowns = 0
  for (const b of liveBuses) {
    corps[b.corporation] = (corps[b.corporation] || 0) + 1
    categories[b.category || 'Intercity'] = (categories[b.category || 'Intercity'] || 0) + 1
  }
  for (const d of districts) {
    totalTaluks += d.taluks.length
    totalTowns += (d.towns || []).length
    totalVillages += (d.villages || []).length
  }
  const connectedBusStands = busStands.filter(st => (standRoutesMap.get(st.id)?.length || 0) > 0).length
  const totalRTOs = new Set(busStands.map(s => s.rtoCode).filter(Boolean)).size
  res.json({
    totalBuses: liveBuses.length,
    totalBusStands: busStands.length,
    connectedBusStands,
    totalDistricts: districts.length,
    totalRTOs,
    totalTaluks,
    totalTowns,
    totalVillages,
    byCorportion: corps,
    byCategory: categories
  })
})

// ── RTO Offices & Connected Network ─────────────────────────────────────────
app.get('/api/rtos', (req, res) => {
  const { q = '' } = req.query
  const term = String(q).trim().toLowerCase()
  const rtoMap = new Map()
  for (const s of busStands) {
    if (!s.rtoCode) continue
    if (!rtoMap.has(s.rtoCode)) {
      rtoMap.set(s.rtoCode, {
        rtoCode: s.rtoCode,
        rtoOffice: s.rtoOffice,
        districts: new Set(),
        stands: [],
        routeCount: 0
      })
    }
    const entry = rtoMap.get(s.rtoCode)
    entry.districts.add(s.district)
    entry.stands.push({ id: s.id, city: s.city, nameEn: s.nameEn })
    entry.routeCount += (standRoutesMap.get(s.id)?.length || 0)
  }
  const rtos = Array.from(rtoMap.values())
    .map(r => ({
      rtoCode: r.rtoCode,
      rtoOffice: r.rtoOffice,
      districts: Array.from(r.districts),
      standCount: r.stands.length,
      primaryCity: r.stands[0]?.city || '',
      stands: r.stands.slice(0, 6),
      routeCount: r.routeCount
    }))
    .filter(r => !term || r.rtoCode.toLowerCase().includes(term) || (r.rtoOffice || '').toLowerCase().includes(term) || r.districts.some(d => d.toLowerCase().includes(term)))
    .sort((a, b) => a.rtoCode.localeCompare(b.rtoCode))
  res.json({ total: rtos.length, rtos })
})

// ── Districts, Taluks & Places ──────────────────────────────────────────────
app.get('/api/districts', (req, res) => {
  const { q = '' } = req.query
  const term = String(q).trim().toLowerCase()
  const result = !term ? districts : districts.filter(d =>
    d.nameEn.toLowerCase().includes(term) ||
    d.name.toLowerCase().includes(term) ||
    d.taluks.some(t => t.toLowerCase().includes(term)) ||
    (d.towns || []).some(t => t.toLowerCase().includes(term)) ||
    (d.villages || []).some(v => v.toLowerCase().includes(term))
  )
  res.json({ total: result.length, districts: result })
})

app.get('/api/districts/:id', (req, res) => {
  const d = districts.find(x => x.id === req.params.id || x.nameEn.toLowerCase() === req.params.id.toLowerCase())
  if (!d) return res.status(404).json({ error: 'District not found' })
  res.json(d)
})

app.get('/api/places', (req, res) => {
  const { q = '', kind = '' } = req.query
  const term = String(q).trim().toLowerCase()
  const k = String(kind).trim().toLowerCase()
  const result = allPlaces.filter(p =>
    (!k || p.kind.toLowerCase() === k) &&
    (!term || p.nameEn.toLowerCase().includes(term) || p.name.toLowerCase().includes(term) || (p.district || '').toLowerCase().includes(term))
  )
  res.json({ total: result.length, places: result.slice(0, 800) })
})

app.get('/api/taluks', (req, res) => {
  const { district = '' } = req.query
  const qDist = String(district).trim().toLowerCase()
  const result = []
  for (const d of districts) {
    if (!qDist || d.nameEn.toLowerCase().includes(qDist) || d.name.includes(district)) {
      for (const t of d.taluks) {
        result.push({ taluk: t, district: d.nameEn, districtKn: d.name, hq: d.hq, corporation: d.corporation })
      }
    }
  }
  res.json({ total: result.length, taluks: result })
})

// ── Bus Stands & Bus Stand Timeline ─────────────────────────────────────────
app.get('/api/busstands', (req, res) => {
  const { district = '', corporation = '', city = '', rto = '' } = req.query
  const qDist = String(district).trim().toLowerCase()
  const qCorp = String(corporation).trim().toUpperCase()
  const qCity = String(city).trim().toLowerCase()
  const qRto = String(rto).trim().toLowerCase()

  const result = busStands
    .filter(s =>
      (!qDist || s.district.toLowerCase().includes(qDist)) &&
      (!qCorp || s.corporation.toUpperCase().includes(qCorp)) &&
      (!qRto || (s.rtoCode || '').toLowerCase().includes(qRto) || (s.rtoOffice || '').toLowerCase().includes(qRto)) &&
      (!qCity || s.city.toLowerCase().includes(qCity) || s.nameEn.toLowerCase().includes(qCity) || s.name.toLowerCase().includes(qCity) || s.district.toLowerCase().includes(qCity) || (s.rtoCode || '').toLowerCase().includes(qCity) || (s.rtoOffice || '').toLowerCase().includes(qCity))
    )
    .map(stand => {
      const servingEntries = standRoutesMap.get(stand.id) || []
      return {
        ...stand,
        routeCount: servingEntries.length,
        dailyTripsCount: servingEntries.reduce((sum, entry) => sum + (entry.bus.timings?.length || 1), 0)
      }
    })

  res.json({ total: result.length, busStands: result })
})

app.get('/api/busstands/:id', (req, res) => {
  const stand = busStands.find(s => s.id === req.params.id)
  if (!stand) return res.status(404).json({ error: 'Bus stand not found' })
  res.json(stand)
})

app.get('/api/busstands/:id/timeline', (req, res) => {
  const stand = busStands.find(s => s.id === req.params.id)
  if (!stand) return res.status(404).json({ error: 'Bus stand not found' })

  const ist = getISTNow()
  const curMins = ist.hours * 60 + ist.minutes
  const timeline = []
  const servingEntries = standRoutesMap.get(stand.id) || []

  for (const { bus, stopIdx } of servingEntries) {
    const stop = bus.stops[stopIdx]
    const { offsets } = getStopOffsets(bus)
    const offsetAtStand = offsets[stopIdx]
    const role = stopIdx === 0 ? 'Origin' : stopIdx === bus.stops.length - 1 ? 'Destination' : 'Passing'
    const timings = bus.timings && bus.timings.length ? bus.timings : [bus.stops[0].sch]

    timings.forEach((depStr, tripIdx) => {
      const depMins = toMins(depStr) ?? 480
      const standArrMinsRaw = depMins + offsetAtStand
      const standArrMins = ((standArrMinsRaw % 1440) + 1440) % 1440
      const haltMins = stop.haltMins || 0
      const standDepMins = ((standArrMins + haltMins) % 1440 + 1440) % 1440

      const diff = standArrMins - curMins
      let status = 'UPCOMING'
      let minsAway = diff
      if (diff >= -5 && diff <= haltMins + 4) {
        status = 'BOARDING'
        minsAway = 0
      } else if (diff < -5) {
        status = 'DEPARTED'
      } else if (diff <= 60) {
        status = 'ARRIVING'
      }

      timeline.push({
        busId: bus.id,
        tripIdx,
        corporation: bus.corporation,
        category: bus.category,
        type: bus.type,
        from: bus.from,
        fromEn: bus.fromEn,
        to: bus.to,
        toEn: bus.toEn,
        routeDeparture: depStr,
        routeDeparture12: formatAmPm(depMins),
        standArrival: formatMins(standArrMins),
        standArrival12: formatAmPm(standArrMins),
        standDeparture: formatMins(standDepMins),
        standDeparture12: formatAmPm(standDepMins),
        sortMins: standArrMins,
        platform: stop.platform || 'Main Bay',
        haltMins,
        role,
        status,
        minsAway,
        fare: bus.fare,
        shaktiEligible: bus.shaktiEligible
      })
    })
  }

  timeline.sort((a, b) => a.sortMins - b.sortMins)

  res.json({
    stand,
    timezone: 'IST (Asia/Kolkata)',
    currentTime: `${ist.time12} IST`,
    totalTrips: timeline.length,
    upcomingCount: timeline.filter(t => t.status === 'BOARDING' || t.status === 'ARRIVING' || t.status === 'UPCOMING').length,
    timeline
  })
})

// ── Buses ───────────────────────────────────────────────────────────────────
app.get('/api/buses', (req, res) => {
  const { from = '', to = '', corporation = '', type = '', category = '', rto = '', q = '', date = '', time = '' } = req.query
  const qFrom = String(from).trim()
  const qTo = String(to).trim()
  const qCorp = String(corporation).trim().toUpperCase()
  const qType = String(type).trim().toLowerCase()
  const qCat = String(category).trim().toLowerCase()
  const qRto = String(rto).trim().toLowerCase()
  const qAll = String(q).trim().toLowerCase()
  const qDate = String(date).trim()
  const qTime = String(time).trim()
  const targetMins = /^\d{2}:\d{2}$/.test(qTime) ? toMins(qTime) : null
  const todayStr = getISTNow().dateStr
  const isFutureDate = qDate && qDate > todayStr

  const directMatches = []
  for (const bus of liveBuses) {
    const matchesQ = !qAll ||
      bus.id.toLowerCase().includes(qAll) ||
      bus.type.toLowerCase().includes(qAll) ||
      bus.corporation.toLowerCase().includes(qAll) ||
      (bus.rtoCode || '').toLowerCase().includes(qAll) ||
      (bus.rtoOffice || '').toLowerCase().includes(qAll) ||
      busMatchesPlace(bus, qAll)
    if (!matchesQ) continue
    if (qCorp && bus.corporation !== qCorp) continue
    if (qType && !bus.type.toLowerCase().includes(qType)) continue
    if (qCat && (bus.category || 'Intercity').toLowerCase() !== qCat) continue
    if (qRto && !(bus.rtoCode || '').toLowerCase().includes(qRto) && !(bus.rtoOffice || '').toLowerCase().includes(qRto) && !bus.stops.some(s => (s.rtoCode || '').toLowerCase().includes(qRto))) continue

    const seg = findBusSegment(bus, qFrom, qTo)
    if (!seg) continue
    directMatches.push({ bus, seg })
  }

  let result = directMatches
    .map(({ bus, seg }) => {
      const snap = computeTripSnapshot(bus)
      const { offsets } = getStopOffsets(bus)
      const boardOff = offsets[seg.fromIdx] || 0
      const alightOff = offsets[seg.toIdx] || offsets[bus.stops.length - 1] || 0
      const boardStop = bus.stops[seg.fromIdx]
      const alightStop = bus.stops[seg.toIdx]
      const isSubSegment = seg.fromIdx > 0 || seg.toIdx < bus.stops.length - 1

      let allTrips = snap.bus.allTripsStatus.map(t => {
        const depMins = (toMins(t.departure) ?? 480) + boardOff
        const arrMins = (toMins(t.departure) ?? 480) + alightOff
        return {
          ...t,
          boardDeparture: formatMins(depMins),
          boardDeparture12: formatAmPm(depMins),
          alightArrival12: formatAmPm(arrMins),
          state: isFutureDate ? 'UPCOMING' : t.state
        }
      })

      let activeTripIdx = snap.bus.selectedTripIdx
      let activeDeparture = allTrips[activeTripIdx]?.boardDeparture || snap.bus.selectedDeparture
      let activeDeparture12 = allTrips[activeTripIdx]?.boardDeparture12 || snap.bus.selectedDeparture12
      let activeArrival = snap.bus.selectedArrival
      let activeArrival12 = allTrips[activeTripIdx]?.alightArrival12 || snap.bus.selectedArrival12
      let tripState = isFutureDate ? 'UPCOMING' : snap.tripState
      let statusText = snap.statusText
      let sortMins = toMins(activeDeparture) ?? 0

      if (targetMins !== null) {
        const match = allTrips.find(t => (toMins(t.boardDeparture) ?? 0) >= targetMins - 10)
        if (!match) return null
        activeTripIdx = match.idx
        activeDeparture = match.boardDeparture
        activeDeparture12 = match.boardDeparture12
        activeArrival = match.arrival
        activeArrival12 = match.alightArrival12
        tripState = isFutureDate ? 'UPCOMING' : match.state
        sortMins = toMins(match.boardDeparture) ?? 0
        statusText = isFutureDate
          ? `Scheduled on ${qDate} at ${match.boardDeparture12} → ${match.alightArrival12} IST`
          : match.state === 'RUNNING'
            ? snap.statusText
            : `Departs at ${match.boardDeparture12} → ${match.alightArrival12} IST`
      } else if (isFutureDate) {
        activeTripIdx = 0
        activeDeparture = allTrips[0]?.boardDeparture || allTrips[0]?.departure
        activeDeparture12 = allTrips[0]?.boardDeparture12 || allTrips[0]?.departure12
        activeArrival = allTrips[0]?.arrival
        activeArrival12 = allTrips[0]?.alightArrival12 || allTrips[0]?.arrival12
        statusText = `Scheduled on ${qDate} · First bus at ${activeDeparture12} IST`
      }

      const segDist = Math.max(2, (alightStop?.dist ?? bus.distanceKm) - (boardStop?.dist ?? 0))
      const segFare = Math.max(15, Math.round((bus.fare * (segDist / Math.max(1, bus.distanceKm))) / 5) * 5)

      return {
        ...bus,
        lat: snap.lat,
        lng: snap.lng,
        nextStop: snap.nextStop?.name || bus.nextStop,
        tripState,
        activeTripIdx,
        activeDeparture,
        activeDeparture12,
        activeArrival,
        activeArrival12,
        allTripsStatus: allTrips,
        statusText,
        selectedDate: qDate || todayStr,
        matchedSegment: isSubSegment ? {
          fromIdx: seg.fromIdx,
          toIdx: seg.toIdx,
          boardName: boardStop.nameEn,
          alightName: alightStop.nameEn,
          boardTime12: activeDeparture12,
          alightTime12: activeArrival12,
          distanceKm: segDist,
          fare: segFare
        } : null,
        _sortMins: sortMins
      }
    })
    .filter(Boolean)

  if (qFrom && qTo && !qAll && !qType && result.length < 3) {
    const transfers = findTransferRoutes({ qFrom, qTo, qCorp, qCat, targetMins, isFutureDate, qDate, todayStr })
    result = [...result, ...transfers]
  }

  if (targetMins !== null) {
    result.sort((a, b) => (a.isTransfer ? 1 : 0) - (b.isTransfer ? 1 : 0) || a._sortMins - b._sortMins)
  } else if (qFrom && qTo) {
    result.sort((a, b) => (a.isTransfer ? 1 : 0) - (b.isTransfer ? 1 : 0) || a.distanceKm - b.distanceKm)
  }
  result = result.map(({ _sortMins, ...rest }) => rest)

  res.json({
    mode: 'DEMO GPS — not official live data',
    date: qDate || todayStr,
    time: qTime || null,
    total: result.length,
    buses: result
  })
})

app.get('/api/buses/:id', (req, res) => {
  const bus = liveBuses.find(b => b.id === req.params.id)
  if (!bus) return res.status(404).json({ error: 'Bus not found' })
  res.json(bus)
})

// ── Accurate Live Tracking ──────────────────────────────────────────────────
app.get('/api/tracking/:id', (req, res) => {
  const bus = liveBuses.find(b => b.id === req.params.id)
  if (!bus) return res.status(404).json({ error: 'Bus not found' })
  const requestedTrip = req.query.trip !== undefined ? Number(req.query.trip) : null
  const simulateFuture = req.query.simulate === '1'
  res.json(computeTripSnapshot(bus, requestedTrip, simulateFuture))
})

// ── Shakti Yojana ───────────────────────────────────────────────────────────
app.get('/api/shakti', (req, res) => {
  const eligibleBuses = liveBuses.filter(b => b.shaktiEligible)
  const { from = '', to = '', corporation = '' } = req.query
  const qFrom = String(from).trim()
  const qTo = String(to).trim()
  const qCorp = String(corporation).trim().toUpperCase()
  const filtered = eligibleBuses.filter(bus =>
    findBusSegment(bus, qFrom, qTo) !== null &&
    (!qCorp || bus.corporation === qCorp)
  )
  res.json({
    scheme: 'ಶಕ್ತಿ ಯೋಜನೆ (Shakti Yojana)',
    totalEligibleBuses: filtered.length,
    buses: filtered
  })
})

// ── Student Pass ────────────────────────────────────────────────────────────
app.post('/api/studentpass', (req, res) => {
  const { name, school, class: cls, district, busRoute, idNumber, passType = 'Quarterly' } = req.body
  if (!name || !school || !cls || !district) {
    return res.status(400).json({ error: 'ದಯವಿಟ್ಟು ಹೆಸರು, ಶಾಲೆ/ಕಾಲೇಜು, ತರಗತಿ ಮತ್ತು ಜಿಲ್ಲೆಯನ್ನು ಭರ್ತಿ ಮಾಡಿ' })
  }
  const passId = `KA-STU-${Date.now().toString(36).toUpperCase()}`
  const expiry = new Date()
  expiry.setMonth(expiry.getMonth() + (passType === 'Annual' ? 10 : passType === 'Monthly' ? 1 : 3))
  const estimatedFee = passType === 'Annual' ? 1150 : passType === 'Monthly' ? 180 : 450
  res.json({
    pass: {
      passId,
      name,
      school,
      class: cls,
      district,
      passType,
      estimatedFee,
      busRoute: busRoute || 'ಎಲ್ಲಾ ಸಾಮಾನ್ಯ ಮಾರ್ಗಗಳು (All Ordinary/City Routes)',
      idNumber: idNumber || 'DEMO-ID',
      discount: { ordinary: '50% - 75%', express: '25%', cityBus: '50% (Free for Girls under Shakti)', airavat: '0%' },
      validFrom: new Date().toLocaleDateString('en-IN'),
      validUntil: expiry.toLocaleDateString('en-IN'),
      issuedAt: new Date().toISOString(),
      status: 'DEMO STUDENT PASS — ಅಧಿಕೃತ ಸೇವಾ ಸಿಂಧು ಪಾಸ್ ಅಲ್ಲ'
    }
  })
})

app.get('/api/studentpass/routes', (_req, res) => {
  const routes = liveBuses.filter(b => b.studentDiscount > 0).map(b => ({
    id: b.id,
    from: b.from,
    fromEn: b.fromEn,
    to: b.to,
    toEn: b.toEn,
    category: b.category,
    type: b.type,
    corporation: b.corporation,
    fare: b.fare,
    discountedFare: Math.round(b.fare * (1 - b.studentDiscount / 100)),
    discount: `${b.studentDiscount}%`,
    timings: b.timings
  }))
  res.json({ total: routes.length, routes })
})

const PORT = process.env.PORT || 4000
if (!process.env.VERCEL){
  app.listen(PORT, () => console.log(`Demo bus API running at http://localhost:${PORT}`))
}
export default app
