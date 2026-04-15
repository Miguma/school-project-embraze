import { MapPin, X, ChevronLeft, ChevronRight, UtensilsCrossed, Droplets, Pill, BedDouble, Tent, Shirt, Sparkles, Package } from 'lucide-react'
import { useState, useMemo, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'

const SUPPLY_LABELS = {
  food:     { label: 'Food',     icon: UtensilsCrossed },
  water:    { label: 'Water',    icon: Droplets },
  medicine: { label: 'Medicine', icon: Pill },
  blankets: { label: 'Blankets', icon: BedDouble },
  tent:     { label: 'Shelter',  icon: Tent },
  clothing: { label: 'Clothing', icon: Shirt },
  hygiene:  { label: 'Hygiene',  icon: Sparkles },
  other:    { label: 'Other',    icon: Package },
}

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

function formatTimeAgo(timestamp) {
  if (!timestamp) return '-'
  const now = Date.now()
  const diff = now - timestamp
  const mins = Math.floor(diff / 60000)
  const hrs = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  if (hrs < 24) return `${hrs}h ago`
  return `${days}d ago`
}

// Calendar picker for filtering incidents by date
function IncidentCalendar({ allAlerts, selectedDay, onSelectDay, onClose, anchorRect }) {
  const now = new Date()

  // Find the most recent month with data to use as default view
  const defaultView = useMemo(() => {
    if (selectedDay) return { year: selectedDay.year, month: selectedDay.month }
    // Find the latest timestamp in allAlerts
    let latest = null
    allAlerts.forEach(a => {
      if (a.createdAt && (!latest || a.createdAt > latest)) latest = a.createdAt
    })
    if (latest) {
      const d = new Date(latest)
      return { year: d.getFullYear(), month: d.getMonth() }
    }
    return { year: now.getFullYear(), month: now.getMonth() }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const [viewYear, setViewYear] = useState(defaultView.year)
  const [viewMonth, setViewMonth] = useState(defaultView.month)

  const CALENDAR_W = 240
  const CALENDAR_H = 260 // approximate height

  const pos = useMemo(() => {
    if (!anchorRect) return { top: 0, left: 0 }
    const vw = window.innerWidth
    const vh = window.innerHeight
    // Prefer opening below the trigger, fall back to above if not enough room
    const spaceBelow = vh - anchorRect.bottom
    const top = spaceBelow >= CALENDAR_H + 8
      ? anchorRect.bottom + 4
      : anchorRect.top - CALENDAR_H - 4
    // Align right edge to trigger right, but clamp so it doesn't go off-screen left
    let right = vw - anchorRect.right
    if (anchorRect.right - CALENDAR_W < 8) right = vw - Math.min(anchorRect.right, vw - 8) - CALENDAR_W + anchorRect.right - 8
    // On very small screens just center it
    if (vw < CALENDAR_W + 16) return { top: Math.max(top, 8), left: 8, right: 8, width: 'calc(100vw - 16px)' }
    return { top: Math.max(top, 8), right: Math.max(right, 8) }
  }, [anchorRect])

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()
  const firstDay = new Date(viewYear, viewMonth, 1).getDay()

  // All year-month combos that have data
  const monthsWithData = useMemo(() => {
    const set = new Set()
    allAlerts.forEach(a => {
      if (!a.createdAt) return
      const d = new Date(a.createdAt)
      set.add(`${d.getFullYear()}-${d.getMonth()}`)
    })
    return set
  }, [allAlerts])

  const daysWithAlerts = useMemo(() => {
    const set = new Set()
    allAlerts.forEach(a => {
      if (!a.createdAt) return
      const d = new Date(a.createdAt)
      if (d.getFullYear() === viewYear && d.getMonth() === viewMonth) {
        set.add(d.getDate())
      }
    })
    return set
  }, [allAlerts, viewYear, viewMonth])

  // Determine prev/next month targets and whether they have data
  const prevTarget = viewMonth === 0 ? { y: viewYear - 1, m: 11 } : { y: viewYear, m: viewMonth - 1 }
  const nextTarget = viewMonth === 11 ? { y: viewYear + 1, m: 0 } : { y: viewYear, m: viewMonth + 1 }
  const canGoPrev = monthsWithData.has(`${prevTarget.y}-${prevTarget.m}`)
  const canGoNext = monthsWithData.has(`${nextTarget.y}-${nextTarget.m}`)

  // Only allow navigating to months that actually have data
  const prevMonth = (e) => {
    e.stopPropagation()
    if (!canGoPrev) return
    setViewMonth(prevTarget.m)
    setViewYear(prevTarget.y)
  }

  const nextMonth = (e) => {
    e.stopPropagation()
    if (!canGoNext) return
    setViewMonth(nextTarget.m)
    setViewYear(nextTarget.y)
  }

  const isSelected = (day) => selectedDay && selectedDay.date === day && selectedDay.month === viewMonth && selectedDay.year === viewYear

  const calendar = (
    <div
      data-calendar-portal
      className="fixed bg-white rounded-xl shadow-lg border border-gray-200 p-3 z-[1100]"
      style={{ width: pos.width || '240px', top: pos.top, right: pos.right, left: pos.left }}
      onClick={e => e.stopPropagation()}
    >
      <div className="flex items-center justify-between mb-2">
        <button
          onClick={prevMonth}
          disabled={!canGoPrev}
          className={`p-1 rounded transition-colors ${canGoPrev ? 'hover:bg-gray-100 text-gray-600' : 'text-gray-200 cursor-not-allowed'}`}
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="text-xs font-semibold text-gray-900">{MONTHS[viewMonth]} {viewYear}</span>
        <button
          onClick={nextMonth}
          disabled={!canGoNext}
          className={`p-1 rounded transition-colors ${canGoNext ? 'hover:bg-gray-100 text-gray-600' : 'text-gray-200 cursor-not-allowed'}`}
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {['S','M','T','W','T','F','S'].map(d => <div key={d} className="text-center text-[10px] text-gray-400 font-medium py-1">{d}</div>)}
        {Array.from({ length: firstDay }).map((_, i) => <div key={`empty-${i}`} />)}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const day = i + 1
          const hasAlert = daysWithAlerts.has(day)
          const selected = isSelected(day)
          return (
            <button
              key={day}
              disabled={!hasAlert}
              onClick={() => { if (hasAlert) { onSelectDay({ year: viewYear, month: viewMonth, date: day }); onClose() } }}
              className={`flex items-center justify-center h-7 w-7 mx-auto rounded-full text-xs transition-colors ${
                selected ? 'bg-blue-500 text-white font-semibold' :
                hasAlert ? 'text-blue-600 font-semibold hover:bg-blue-50' :
                'text-gray-300 cursor-not-allowed'
              }`}
            >
              {day}
            </button>
          )
        })}
      </div>
    </div>
  )

  return createPortal(calendar, document.body)
}

function StatisticsPanel({ isOpen, onClose, alerts, reliefSupplies = [] }) {
  const [tab, setTab] = useState('incidents')
  const [selectedDay, setSelectedDay] = useState(null)
  const [calOpen, setCalOpen] = useState(false)
  const [calAnchorRect, setCalAnchorRect] = useState(null)
  const [reliefSelectedDay, setReliefSelectedDay] = useState(null)
  const [reliefCalOpen, setReliefCalOpen] = useState(false)
  const [reliefCalAnchorRect, setReliefCalAnchorRect] = useState(null)
  const [showAllIncidents, setShowAllIncidents] = useState(false)
  const [showAllSupplies, setShowAllSupplies] = useState(false)
  const calTriggerRef = useRef(null)
  const calJustClosedRef = useRef(false)
  const reliefCalTriggerRef = useRef(null)
  const reliefCalJustClosedRef = useRef(false)
  const incidentsRef = useRef(null)
  const seeMoreRef = useRef(null)

  const now = new Date()
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())

  // Close calendars on outside click/tap
  useEffect(() => {
    if (!calOpen && !reliefCalOpen) return
    const handler = (e) => {
      if (e.target.closest('[data-calendar-portal]')) return
      if (calOpen && calTriggerRef.current && !calTriggerRef.current.contains(e.target)) setCalOpen(false)
      if (reliefCalOpen && reliefCalTriggerRef.current && !reliefCalTriggerRef.current.contains(e.target)) setReliefCalOpen(false)
    }
    document.addEventListener('pointerdown', handler)
    return () => document.removeEventListener('pointerdown', handler)
  }, [calOpen, reliefCalOpen])

  const totalAlerts = alerts.length
  const activeToday = alerts.filter(a => a.createdAt && new Date(a.createdAt) >= todayStart && !a.resolved).length

  const hourlyData = Array.from({ length: 24 }, (_, i) => {
    const count = alerts.filter(a => {
      if (!a.createdAt) return false
      const d = new Date(a.createdAt)
      return d >= todayStart && d.getHours() === i
    }).length
    return { hour: i, count }
  })

  // TEMPORARY: Add mock data for testing visualization
  const mockHourlyData = [
    { hour: 0, count: 2 },
    { hour: 1, count: 1 },
    { hour: 2, count: 0 },
    { hour: 3, count: 0 },
    { hour: 4, count: 1 },
    { hour: 5, count: 3 },
    { hour: 6, count: 5 },
    { hour: 7, count: 4 },
    { hour: 8, count: 7 },
    { hour: 9, count: 6 },
    { hour: 10, count: 4 },
    { hour: 11, count: 3 },
    { hour: 12, count: 8 },
    { hour: 13, count: 5 },
    { hour: 14, count: 6 },
    { hour: 15, count: 4 },
    { hour: 16, count: 3 },
    { hour: 17, count: 9 },
    { hour: 18, count: 12 },
    { hour: 19, count: 7 },
    { hour: 20, count: 5 },
    { hour: 21, count: 3 },
    { hour: 22, count: 2 },
    { hour: 23, count: 1 },
  ]
  const testHourlyData = mockHourlyData // Use mock data for testing

  const peakHour = testHourlyData.reduce((max, h) => h.count > max.count ? h : max, { hour: 0, count: 0 })
  const maxCount = Math.max(...testHourlyData.map(h => h.count), 1)

  const sortedAlerts = [...alerts].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
  const filteredAlerts = selectedDay
    ? alerts.filter(a => {
        if (!a.createdAt) return false
        const d = new Date(a.createdAt)
        return d.getDate() === selectedDay.date && d.getMonth() === selectedDay.month && d.getFullYear() === selectedDay.year
      }).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
    : sortedAlerts

  const hasMoreIncidents = !selectedDay && filteredAlerts.length > 3

  const selectedDayLabel = selectedDay
    ? new Date(selectedDay.year, selectedDay.month, selectedDay.date).toLocaleDateString('default', { month: 'short', day: 'numeric', year: 'numeric' })
    : null

  // Relief stats
  const totalSupplies = reliefSupplies.length
  const suppliesToday = reliefSupplies.filter(s => s.fulfilledAt && new Date(s.fulfilledAt) >= todayStart).length

  const supplyHourlyData = Array.from({ length: 24 }, (_, i) => {
    const count = reliefSupplies.filter(s => {
      if (!s.fulfilledAt) return false
      const d = new Date(s.fulfilledAt)
      return d >= todayStart && d.getHours() === i
    }).length
    return { hour: i, count }
  })

  const supplyPeakHour = supplyHourlyData.reduce((max, h) => h.count > max.count ? h : max, { hour: 0, count: 0 })
  const supplyMaxCount = Math.max(...supplyHourlyData.map(h => h.count), 1)

  const supplyTypeTotals = useMemo(() => {
    const totals = {}
    reliefSupplies.forEach(s => {
      const types = s.types || [s.type]
      types.forEach(t => { if (t) totals[t] = (totals[t] || 0) + 1 })
    })
    return Object.entries(totals).sort((a, b) => b[1] - a[1])
  }, [reliefSupplies])

  const sortedSupplies = [...reliefSupplies].sort((a, b) => (b.fulfilledAt || 0) - (a.fulfilledAt || 0))

  const reliefSelectedDayLabel = reliefSelectedDay
    ? new Date(reliefSelectedDay.year, reliefSelectedDay.month, reliefSelectedDay.date).toLocaleDateString('default', { month: 'short', day: 'numeric', year: 'numeric' })
    : null

  const filteredSupplies = reliefSelectedDay
    ? reliefSupplies.filter(s => {
        if (!s.fulfilledAt) return false
        const d = new Date(s.fulfilledAt)
        return d.getDate() === reliefSelectedDay.date && d.getMonth() === reliefSelectedDay.month && d.getFullYear() === reliefSelectedDay.year
      }).sort((a, b) => (b.fulfilledAt || 0) - (a.fulfilledAt || 0))
    : sortedSupplies

  const tabs = (
    <div className="flex gap-1 px-5 pb-3 pt-1 shrink-0">
      <button onClick={() => setTab('incidents')}
        className={`flex-1 py-2 rounded-xl text-xs font-semibold transition-colors
          ${tab === 'incidents' ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>
        Incidents
      </button>
      <button onClick={() => setTab('relief')}
        className={`flex-1 py-2 rounded-xl text-xs font-semibold transition-colors
          ${tab === 'relief' ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>
        Relief
      </button>
    </div>
  )

  const incidentsContent = (
    <div className="space-y-4">
      <div className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 rounded-lg w-fit">
        <MapPin className="w-3 h-3 text-gray-500" />
        <span className="text-xs text-gray-600 font-medium">Cebu, Philippines</span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <p className="text-2xl font-bold text-gray-900">{totalAlerts}</p>
          <p className="text-xs text-gray-500 font-medium mt-0.5">Total Alerts</p>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <p className="text-2xl font-bold text-red-500">{activeToday}</p>
          <p className="text-xs text-gray-500 font-medium mt-0.5">Active Today</p>
        </div>
      </div>

      <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
        <h3 className="text-xs font-semibold text-gray-900 mb-3">Today's Activity</h3>
        <div className="relative h-32 flex items-end gap-[2px] px-1">
          {testHourlyData.map(({ hour, count }) => {
            const heightPercent = maxCount > 0 ? (count / maxCount) * 100 : 0
            const showLabel = hour % 6 === 0
            
            return (
              <div key={hour} className="flex-1 flex flex-col items-center gap-1">
                <div className="w-full flex flex-col justify-end" style={{ height: '112px' }}>
                  {count > 0 && (
                    <div 
                      className="w-full rounded-t-sm bg-gradient-to-t from-blue-500 to-blue-400 transition-all duration-300 hover:from-blue-600 hover:to-blue-500"
                      style={{ height: `${heightPercent}%`, minHeight: '4px' }}
                      title={`${hour}:00 - ${count} alert${count !== 1 ? 's' : ''}`}
                    />
                  )}
                </div>
                {showLabel && (
                  <span className="text-[9px] text-gray-400 font-medium whitespace-nowrap">
                    {hour === 0 ? '12a' : hour === 12 ? '12p' : hour < 12 ? `${hour}a` : `${hour - 12}p`}
                  </span>
                )}
              </div>
            )
          })}
        </div>
        
        {peakHour.count > 0 && (
          <p className="text-[10px] text-gray-500 mt-3">Peak at {peakHour.hour}:00 - {peakHour.count} alert{peakHour.count !== 1 ? 's' : ''}</p>
        )}
      </div>


      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="flex items-center justify-between p-4 border-b border-gray-100">
          <h3 className="text-xs font-semibold text-gray-900">
            {selectedDayLabel ? `Incidents - ${selectedDayLabel}` : 'Recent Incidents'}
          </h3>
          <div className="flex items-center gap-2" ref={calTriggerRef}>
            {selectedDay && (
              <button onClick={() => setSelectedDay(null)} className="text-[10px] text-blue-600 font-semibold hover:text-blue-700">
                Clear
              </button>
            )}
            <button
              onPointerDown={() => {
                if (calOpen) {
                  calJustClosedRef.current = true
                  setCalOpen(false)
                }
              }}
              onClick={(e) => {
                if (calJustClosedRef.current) {
                  calJustClosedRef.current = false
                  return
                }
                setCalAnchorRect(e.currentTarget.getBoundingClientRect())
                setCalOpen(true)
              }}
              className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-semibold transition-colors ${
                calOpen ? 'bg-blue-50 text-blue-600' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
              }`}
            >
              <svg width="11" height="11" viewBox="0 0 16 16" fill="none">
                <rect x="2" y="3" width="12" height="11" rx="2" stroke="currentColor" strokeWidth="1.5"/>
                <path d="M5 1v3M11 1v3M2 7h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
              {selectedDay ? selectedDayLabel : 'Calendar'}
            </button>
            {calOpen && (
              <IncidentCalendar
                allAlerts={alerts}
                selectedDay={selectedDay}
                onSelectDay={setSelectedDay}
                onClose={() => setCalOpen(false)}
                anchorRect={calAnchorRect}
              />
            )}
          </div>
        </div>

        {filteredAlerts.length === 0 ? (
          <p key={selectedDayLabel || 'all'} className="text-xs text-gray-400 text-center py-6 animate-fade-in">{selectedDay ? 'No incidents on this day.' : 'No incidents recorded yet.'}</p>
        ) : (
          <div key={selectedDayLabel || 'all'} ref={incidentsRef} className="animate-fade-in">
            {/* Always show first 3 */}
            <div className="divide-y divide-gray-50">
              {filteredAlerts.slice(0, 3).map((alert) => (
                <div key={alert.id} className="flex items-center gap-3 px-4 py-3">
                  <div className={`w-2 h-2 rounded-full flex-shrink-0 ${alert.resolved ? 'bg-gray-300' : 'bg-red-500'}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-gray-700">{alert.situation || 'Emergency Alert'}</span>
                      {alert.resolved && <span className="text-[9px] text-gray-400 font-semibold">Resolved</span>}
                    </div>
                    <span className="text-[10px] text-gray-400">{formatTimeAgo(alert.createdAt)}</span>
                  </div>
                  <span className="text-[10px] text-gray-400 font-mono">
                    {alert.coordinates ? alert.coordinates.split(',').map(c => parseFloat(c.split(':')[1]).toFixed(3)).join(', ') : '-'}
                  </span>
                </div>
              ))}
            </div>
            {/* Smooth expandable extra items */}
            {hasMoreIncidents && (
              <>
                <div
                  className="divide-y divide-gray-50 overflow-hidden transition-all duration-300 ease-in-out"
                  style={{ maxHeight: showAllIncidents ? `${(filteredAlerts.length - 3) * 64}px` : '0px', opacity: showAllIncidents ? 1 : 0 }}
                >
                  {filteredAlerts.slice(3).map((alert) => (
                    <div key={alert.id} className="flex items-center gap-3 px-4 py-3">
                      <div className={`w-2 h-2 rounded-full flex-shrink-0 ${alert.resolved ? 'bg-gray-300' : 'bg-red-500'}`} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-medium text-gray-700">{alert.situation || 'Emergency Alert'}</span>
                          {alert.resolved && <span className="text-[9px] text-gray-400 font-semibold">Resolved</span>}
                        </div>
                        <span className="text-[10px] text-gray-400">{formatTimeAgo(alert.createdAt)}</span>
                      </div>
                      <span className="text-[10px] text-gray-400 font-mono">
                        {alert.coordinates ? alert.coordinates.split(',').map(c => parseFloat(c.split(':')[1]).toFixed(3)).join(', ') : '-'}
                      </span>
                    </div>
                  ))}
                </div>
                <button
                  ref={seeMoreRef}
                  onClick={() => {
                    setShowAllIncidents(prev => !prev)
                    if (showAllIncidents) setTimeout(() => seeMoreRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 50)
                  }}
                  className="w-full py-2.5 text-xs text-blue-600 font-semibold hover:bg-blue-50 transition-colors border-t border-gray-100"
                >
                  {showAllIncidents ? 'Show less' : `See ${filteredAlerts.length - 3} more`}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )

  const reliefContent = (
    <div className="space-y-4">
      <div className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 rounded-lg w-fit">
        <MapPin className="w-3 h-3 text-gray-500" />
        <span className="text-xs text-gray-600 font-medium">Cebu, Philippines</span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <p className="text-2xl font-bold text-gray-900">{totalSupplies}</p>
          <p className="text-xs text-gray-500 font-medium mt-0.5">Total Supplies</p>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <p className="text-2xl font-bold text-blue-500">{suppliesToday}</p>
          <p className="text-xs text-gray-500 font-medium mt-0.5">Delivered Today</p>
        </div>
      </div>

      <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
        <h3 className="text-xs font-semibold text-gray-900 mb-3">Today's Deliveries</h3>
        <div className="relative h-32 flex items-end gap-[2px] px-1">
          {supplyHourlyData.map(({ hour, count }) => {
            const heightPercent = supplyMaxCount > 0 ? (count / supplyMaxCount) * 100 : 0
            const showLabel = hour % 6 === 0
            
            return (
              <div key={hour} className="flex-1 flex flex-col items-center gap-1">
                <div className="w-full flex flex-col justify-end" style={{ height: '112px' }}>
                  {count > 0 && (
                    <div 
                      className="w-full rounded-t-sm bg-gradient-to-t from-blue-500 to-blue-400 transition-all duration-300 hover:from-blue-600 hover:to-blue-500"
                      style={{ height: `${heightPercent}%`, minHeight: '4px' }}
                      title={`${hour}:00 - ${count} deliver${count !== 1 ? 'ies' : 'y'}`}
                    />
                  )}
                </div>
                {showLabel && (
                  <span className="text-[9px] text-gray-400 font-medium whitespace-nowrap">
                    {hour === 0 ? '12a' : hour === 12 ? '12p' : hour < 12 ? `${hour}a` : `${hour - 12}p`}
                  </span>
                )}
              </div>
            )
          })}
        </div>
        {supplyPeakHour.count > 0 && (
          <p className="text-[10px] text-gray-500 mt-3">Peak at {supplyPeakHour.hour}:00 - {supplyPeakHour.count} deliver{supplyPeakHour.count !== 1 ? 'ies' : 'y'}</p>
        )}
      </div>

      <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
        <h3 className="text-xs font-semibold text-gray-900 mb-3">Supplies by City</h3>
        {(() => {
          const citySupplies = {}
          reliefSupplies.forEach(s => {
            const city = s.city || 'Unknown'
            if (!citySupplies[city]) citySupplies[city] = {}
            const types = s.types || [s.type]
            types.forEach(t => { if (t) citySupplies[city][t] = (citySupplies[city][t] || 0) + 1 })
          })
          const cities = Object.entries(citySupplies).sort((a, b) => {
            const aTotal = Object.values(a[1]).reduce((sum, n) => sum + n, 0)
            const bTotal = Object.values(b[1]).reduce((sum, n) => sum + n, 0)
            return bTotal - aTotal
          })
          if (cities.length === 0) return <p className="text-xs text-gray-400 text-center py-3">No supply data</p>
          return (
            <div className="space-y-4">
              {cities.map(([city, supplies]) => {
                const totalInCity = Object.values(supplies).reduce((sum, n) => sum + n, 0)
                return (
                  <div key={city} className="border-l-2 border-blue-500 pl-3">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-xs font-semibold text-gray-900">{city}</h4>
                      <span className="text-[10px] text-gray-400 font-medium">{totalInCity} total</span>
                    </div>
                    <div className="space-y-1.5">
                      {Object.entries(supplies).sort((a, b) => b[1] - a[1]).map(([type, count]) => {
                        const supply = SUPPLY_LABELS[type] || SUPPLY_LABELS.other
                        return (
                          <div key={type} className="flex items-center justify-between">
                            <div className="flex items-center gap-1.5">
                              <supply.icon className="w-3 h-3 text-blue-500" strokeWidth={1.75} />
                              <span className="text-xs text-gray-600">{supply.label}</span>
                            </div>
                            <span className="text-xs font-semibold text-blue-600">{count}</span>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          )
        })()}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="flex items-center justify-between p-4 border-b border-gray-100">
          <h3 className="text-xs font-semibold text-gray-900">
            {reliefSelectedDayLabel ? `Supplies - ${reliefSelectedDayLabel}` : 'Recent Supplies'}
          </h3>
          <div className="flex items-center gap-2" ref={reliefCalTriggerRef}>
            {reliefSelectedDay && (
              <button onClick={() => setReliefSelectedDay(null)} className="text-[10px] text-blue-600 font-semibold hover:text-blue-700">
                Clear
              </button>
            )}
            <button
              onPointerDown={() => {
                if (reliefCalOpen) {
                  reliefCalJustClosedRef.current = true
                  setReliefCalOpen(false)
                }
              }}
              onClick={(e) => {
                if (reliefCalJustClosedRef.current) {
                  reliefCalJustClosedRef.current = false
                  return
                }
                setReliefCalAnchorRect(e.currentTarget.getBoundingClientRect())
                setReliefCalOpen(true)
              }}
              className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-semibold transition-colors ${
                reliefCalOpen ? 'bg-blue-50 text-blue-600' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
              }`}
            >
              <svg width="11" height="11" viewBox="0 0 16 16" fill="none">
                <rect x="2" y="3" width="12" height="11" rx="2" stroke="currentColor" strokeWidth="1.5"/>
                <path d="M5 1v3M11 1v3M2 7h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
              {reliefSelectedDay ? reliefSelectedDayLabel : 'Calendar'}
            </button>
            {reliefCalOpen && (
              <IncidentCalendar
                allAlerts={reliefSupplies.map(s => ({ ...s, createdAt: s.fulfilledAt }))}
                selectedDay={reliefSelectedDay}
                onSelectDay={setReliefSelectedDay}
                onClose={() => setReliefCalOpen(false)}
                anchorRect={reliefCalAnchorRect}
              />
            )}
          </div>
        </div>

        <div key={reliefSelectedDayLabel || 'all'} className="transition-all duration-200 ease-out animate-fade-in">
        {filteredSupplies.length === 0 ? (
          <p className="text-xs text-gray-400 text-center py-6">{reliefSelectedDay ? 'No supplies on this day.' : 'No supplies recorded yet.'}</p>
        ) : (
          <>
            <div className="divide-y divide-gray-50">
              {/* Always show first 4 */}
              {filteredSupplies.slice(0, 4).map(s => {
                const types = s.types || [s.type]
                return (
                  <div key={s.id} className="flex items-center gap-3 px-4 py-3">
                    <div className="w-2 h-2 rounded-full flex-shrink-0 bg-blue-400" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {types.filter(Boolean).map(t => {
                          const supply = SUPPLY_LABELS[t] || SUPPLY_LABELS.other
                          return <span key={t} className="text-xs font-medium text-gray-700">{supply.label}</span>
                        })}
                      </div>
                      <span className="text-[10px] text-gray-400">{formatTimeAgo(s.fulfilledAt)}{s.city ? ` - ${s.city}` : ''}</span>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Expandable extra items */}
            {filteredSupplies.length > 4 && (
              <>
                <div
                  className="divide-y divide-gray-50 overflow-hidden transition-all duration-300 ease-in-out"
                  style={{ maxHeight: showAllSupplies ? `${(filteredSupplies.length - 4) * 64}px` : '0px', opacity: showAllSupplies ? 1 : 0 }}
                >
                  {filteredSupplies.slice(4).map(s => {
                    const types = s.types || [s.type]
                    return (
                      <div key={s.id} className="flex items-center gap-3 px-4 py-3">
                        <div className="w-2 h-2 rounded-full flex-shrink-0 bg-blue-400" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {types.filter(Boolean).map(t => {
                              const supply = SUPPLY_LABELS[t] || SUPPLY_LABELS.other
                              return <span key={t} className="text-xs font-medium text-gray-700">{supply.label}</span>
                            })}
                          </div>
                          <span className="text-[10px] text-gray-400">{formatTimeAgo(s.fulfilledAt)}{s.city ? ` - ${s.city}` : ''}</span>
                        </div>
                      </div>
                    )
                  })}
                </div>
                <button
                  onClick={() => setShowAllSupplies(prev => !prev)}
                  className="w-full py-2.5 text-xs font-semibold text-blue-600 hover:text-blue-700 hover:bg-blue-50 transition-colors border-t border-gray-100"
                >
                  {showAllSupplies ? 'Show less' : `See ${filteredSupplies.length - 4} more`}
                </button>
              </>
            )}
          </>
        )}
        </div>
      </div>
    </div>
  )

  const header = (mobile = false) => (
    <div className="px-5 pt-5 pb-3 border-b border-gray-100 shrink-0">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-base font-semibold text-gray-900">Reports</h2>
        <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-100 transition-colors">
          <X className="w-5 h-5 text-gray-500" />
        </button>
      </div>
      {tabs}
    </div>
  )

  return (
    <>
      <div className={`fixed inset-0 bg-black/20 backdrop-blur-sm z-[999] transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose} />

      {/* Desktop */}
      <div className={`hidden sm:flex flex-col fixed left-[68px] top-0 h-screen w-96 bg-gradient-to-b from-white to-gray-50 shadow-2xl z-[999] transition-transform duration-300 ease-out ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        {header(false)}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'incidents' ? incidentsContent : reliefContent}
        </div>
      </div>

      {/* Mobile */}
      <div className={`sm:hidden fixed bottom-0 left-0 right-0 bg-white rounded-t-3xl shadow-2xl z-[999] transition-transform duration-300 ease-out flex flex-col ${isOpen ? 'translate-y-0' : 'translate-y-full'}`}
        style={{ maxHeight: '85vh', minHeight: '75vh' }}>
        {header(true)}
        <div className="flex-1 overflow-y-auto px-4 pt-3 pb-4 min-h-0">
          {tab === 'incidents' ? incidentsContent : reliefContent}
        </div>
      </div>
    </>
  )
}

export default StatisticsPanel



