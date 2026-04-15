import { useState, useEffect, useRef, useImperativeHandle, useMemo } from 'react'
import { MapContainer, TileLayer, Marker, Polyline, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Loader2, Plus, Minus } from 'lucide-react'
import { TruckIcon, FireIcon, ShieldCheckIcon, HeartIcon } from '@heroicons/react/24/solid'
import { ref as dbRef, set, onValue } from 'firebase/database'
import { database, auth } from './firebase'
import { useUser } from './UserContext'
import { useToast } from './ToastContext'
import AlertFormModal from './AlertFormModal'
import WeatherWidget from './WeatherWidget'

// Fix leaflet default icon paths broken by bundlers
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

const CEBU_CENTER = [10.3157, 123.8854]

const TILE_URLS = {
  light: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
  dark: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
  positron: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
}

// Build a colored dot divIcon
// Each icon is defined as an array of path strings (Heroicons solid, 24x24 viewBox)
// Rendered inside the pin head via SVG <g> with a clipping circle
const PIN_ICONS = {
  // Lucide Car icon (stroke-based) — Road Accident
  roadAccident: {
    type: 'stroke',
    elements: [
      `<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
      `<circle cx="7" cy="17" r="2" stroke="white" stroke-width="2" fill="none"/>`,
      `<path d="M9 17h6" stroke="white" stroke-width="2" stroke-linecap="round" fill="none"/>`,
      `<circle cx="17" cy="17" r="2" stroke="white" stroke-width="2" fill="none"/>`,
    ]
  },
  // FireIcon (solid)
  fireAlarm: {
    type: 'fill',
    elements: ['M12.963 2.286a.75.75 0 00-1.071-.136 9.742 9.742 0 00-3.539 6.177A7.547 7.547 0 016.648 6.61a.75.75 0 00-1.152-.082A9 9 0 1015.68 4.534a7.46 7.46 0 01-2.717-2.248zM15.75 14.25a3.75 3.75 0 11-7.313-1.172c.628.465 1.35.81 2.133 1a5.99 5.99 0 011.925-3.545 3.75 3.75 0 013.255 3.717z']
  },
  // ShieldCheckIcon (solid)
  police: {
    type: 'fill',
    elements: ['M12.516 2.17a.75.75 0 00-1.032 0 11.209 11.209 0 01-7.877 3.08.75.75 0 00-.722.515A12.74 12.74 0 002.25 9.75c0 5.942 4.064 10.933 9.563 12.348a.749.749 0 00.374 0c5.499-1.415 9.563-6.406 9.563-12.348 0-1.39-.223-2.73-.635-3.985a.75.75 0 00-.722-.516l-.143.001c-2.996 0-5.717-1.17-7.734-3.08zm3.094 8.016a.75.75 0 10-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 00-1.06 1.06l2.25 2.25a.75.75 0 001.14-.094l3.75-5.25z']
  },
  // HeartIcon (solid)
  heart: {
    type: 'fill',
    elements: ['M11.645 20.91l-.007-.003-.022-.012a15.247 15.247 0 01-.383-.218 25.18 25.18 0 01-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0112 5.052 5.5 5.5 0 0116.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 01-4.244 3.17 15.247 15.247 0 01-.383.219l-.022.012-.007.004-.003.001a.752.752 0 01-.704 0l-.003-.001z']
  },
  // ExclamationTriangleIcon (solid) — Emergency Rescue
  emergency: {
    type: 'fill',
    elements: ['M9.401 3.003c1.155-2 4.043-2 5.197 0l7.355 12.748c1.154 2-.29 4.5-2.599 4.5H4.645c-2.309 0-3.752-2.5-2.598-4.5L9.4 3.003zM12 8.25a.75.75 0 01.75.75v3.75a.75.75 0 01-1.5 0V9a.75.75 0 01.75-.75zm0 8.25a.75.75 0 100-1.5.75.75 0 000 1.5z']
  },
}

function makePinIcon(color, type = 'alert', responderCount = 0, situation = '') {
  let icon = PIN_ICONS.emergency
  if (type === 'relief') icon = PIN_ICONS.heart
  else if (situation?.includes('Road Accident')) icon = PIN_ICONS.roadAccident
  else if (situation?.includes('Fire Alarm')) icon = PIN_ICONS.fireAlarm
  else if (situation?.includes('Crime')) icon = PIN_ICONS.police

  const badge = responderCount > 0
    ? `<div style="position:absolute;top:-3px;right:-3px;width:13px;height:13px;border-radius:50%;background:#22c55e;border:1.5px solid white;display:flex;align-items:center;justify-content:center;font-size:7px;font-weight:700;color:white;z-index:10;">${responderCount > 9 ? '9+' : responderCount}</div>`
    : ''

  const pathsHtml = icon.type === 'stroke'
    ? icon.elements.join('')
    : icon.elements.map(d => `<path d="${d}" fill="white" fill-rule="evenodd" clip-rule="evenodd"/>`).join('')

  const html = `<div style="position:relative;width:40px;height:60px;">
    <svg xmlns="http://www.w3.org/2000/svg" width="40" height="60" viewBox="0 0 40 60"
      style="filter:drop-shadow(0 3px 6px rgba(0,0,0,0.3));overflow:visible;">
      <!-- Pole/stick -->
      <line x1="20" y1="42" x2="20" y2="58" stroke="#999" stroke-width="2" stroke-linecap="round"/>
      <!-- Teardrop pin shape -->
      <path d="M20 2 C11 2 4 9 4 18 C4 27 20 42 20 42 C20 42 36 27 36 18 C36 9 29 2 20 2 Z"
        fill="${color}"/>
      <!-- Inner circle border for depth -->
      <circle cx="20" cy="18" r="10" fill="none" stroke="rgba(0,0,0,0.1)" stroke-width="1.5"/>
      <!-- Highlight for 3D effect -->
      <ellipse cx="20" cy="18" rx="14" ry="14" fill="url(#shine)" opacity="0.3"/>
      <!-- Icon in center -->
      <svg x="12" y="10" width="16" height="16" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        ${pathsHtml}
      </svg>
      <!-- Gradient for shine effect -->
      <defs>
        <radialGradient id="shine" cx="30%" cy="30%">
          <stop offset="0%" style="stop-color:white;stop-opacity:1" />
          <stop offset="100%" style="stop-color:white;stop-opacity:0" />
        </radialGradient>
      </defs>
    </svg>
    ${badge}
  </div>`

  return L.divIcon({ html, className: '', iconSize: [40, 60], iconAnchor: [20, 58] })
}

// Cluster icon
function makeClusterIcon(members) {
  const primary = members.find(m => m.isOwn) || members[0]
  const count = members.length
  const html = `<div style="width:34px;height:34px;border-radius:50%;background:${primary.color};border:3px solid white;box-shadow:0 2px 10px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;color:white;font-size:11px;font-weight:700;">${count > 9 ? '9+' : count}</div>`
  return L.divIcon({ html, className: '', iconSize: [34, 34], iconAnchor: [17, 17] })
}

// Location pin icon
const locationIcon = L.divIcon({
  html: `<div style="position:relative;width:28px;height:28px;">
    <div style="position:absolute;inset:0;border-radius:50%;background:#4285f4;opacity:0.22;animation:locPulse 2s ease-out infinite;"></div>
    <div style="position:absolute;inset:4px;border-radius:50%;background:#4285f4;border:2.5px solid white;box-shadow:0 2px 8px rgba(66,133,244,0.65);"></div>
  </div>`,
  className: '',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
})

// Motorcycle navigation icon (3D style)
const motorcycleIcon = L.divIcon({
  html: `<div style="position:relative;width:48px;height:48px;">
    <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48"
      style="filter:drop-shadow(0 4px 8px rgba(0,0,0,0.4));">
      <!-- Shadow/base -->
      <ellipse cx="24" cy="42" rx="16" ry="3" fill="rgba(0,0,0,0.2)"/>
      <!-- Motorcycle body (3D effect) -->
      <g transform="translate(24, 24)">
        <!-- Back wheel -->
        <circle cx="-8" cy="8" r="6" fill="#2d3748" stroke="#1a202c" stroke-width="1.5"/>
        <circle cx="-8" cy="8" r="3" fill="#4a5568"/>
        <!-- Front wheel -->
        <circle cx="8" cy="8" r="6" fill="#2d3748" stroke="#1a202c" stroke-width="1.5"/>
        <circle cx="8" cy="8" r="3" fill="#4a5568"/>
        <!-- Body frame -->
        <path d="M-8 8 L-2 0 L6 0 L8 8" fill="#3b82f6" stroke="#2563eb" stroke-width="1.5" stroke-linejoin="round"/>
        <!-- Seat -->
        <rect x="-6" y="-2" width="8" height="3" rx="1.5" fill="#1e40af"/>
        <!-- Handlebar -->
        <path d="M4 0 L6 -3 M6 0 L8 -3" stroke="#4a5568" stroke-width="2" stroke-linecap="round"/>
        <!-- Headlight -->
        <circle cx="6" cy="0" r="1.5" fill="#fbbf24"/>
        <!-- Highlight for 3D effect -->
        <ellipse cx="0" cy="2" rx="10" ry="8" fill="white" opacity="0.15"/>
      </g>
      <!-- Direction indicator (arrow) -->
      <path d="M24 4 L28 10 L24 9 L20 10 Z" fill="#ef4444" stroke="white" stroke-width="1"/>
    </svg>
  </div>`,
  className: '',
  iconSize: [48, 48],
  iconAnchor: [24, 24],
})

// Helper: fly map to position
function FlyTo({ position, zoom = 15 }) {
  const map = useMap()
  useEffect(() => {
    if (position) map.flyTo(position, zoom, { duration: 1.5 })
  }, [position, zoom, map])
  return null
}

// Helper: fit map to bounds
function FitBounds({ bounds }) {
  const map = useMap()
  useEffect(() => {
    if (bounds) map.fitBounds(bounds, { padding: [80, 80], duration: 1.5 })
  }, [bounds, map])
  return null
}

// Animated Polyline component for navigation route
function AnimatedPolyline({ positions, color = '#3b82f6' }) {
  const map = useMap()
  const layerGroupRef = useRef(null)
  const startTimeRef = useRef(null)
  const animationFrameRef = useRef(null)
  const ANIMATION_DURATION = 6000 // 6 seconds

  useEffect(() => {
    if (!positions || positions.length < 2) return

    // Create a layer group to hold both lines
    const layerGroup = L.layerGroup().addTo(map)
    layerGroupRef.current = layerGroup

    // Background dashed line (gray) - shows full route
    const backgroundLine = L.polyline(positions, {
      color: '#e5e7eb',
      weight: 6,
      opacity: 0.5,
      dashArray: '15, 15',
      lineCap: 'round'
    })

    // Animated line (blue solid) - will fill progressively
    const animatedLine = L.polyline(positions, {
      color: color,
      weight: 6,
      opacity: 1,
      lineCap: 'round'
    })

    // Add both lines to layer group
    backgroundLine.addTo(layerGroup)
    animatedLine.addTo(layerGroup)

    // Animation function using requestAnimationFrame
    const animate = () => {
      const animatedElement = animatedLine.getElement()
      if (!animatedElement) return

      if (!startTimeRef.current) {
        startTimeRef.current = Date.now()
      }

      const elapsed = Date.now() - startTimeRef.current
      const progress = Math.min(elapsed / ANIMATION_DURATION, 1)
      
      // Get current path length (updates with zoom)
      const length = animatedElement.getTotalLength()
      
      // Calculate offset based on progress
      const offset = length * (1 - progress)
      
      // Apply animation state
      animatedElement.style.strokeDasharray = `${length}`
      animatedElement.style.strokeDashoffset = `${offset}`

      // Continue animation if not complete
      if (progress < 1) {
        animationFrameRef.current = requestAnimationFrame(animate)
      } else {
        // Ensure final state
        animatedElement.style.strokeDashoffset = '0'
      }
    }

    // Start animation
    animationFrameRef.current = requestAnimationFrame(animate)

    return () => {
      // Cleanup
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
      if (layerGroupRef.current) {
        map.removeLayer(layerGroupRef.current)
      }
      startTimeRef.current = null
    }
  }, [positions, color, map])

  return null
}

// Expose map instance via ref
function MapRefCapture({ mapRef }) {
  const map = useMap()
  useEffect(() => { mapRef.current = map }, [map, mapRef])
  return null
}

function getAlertColor(alert, isOwn) {
  if (alert?.situation?.includes('Road Accident')) return isOwn ? '#1d4ed8' : '#3b82f6'
  if (alert?.situation?.includes('Fire Alarm'))    return isOwn ? '#c2410c' : '#f97316'
  if (alert?.situation?.includes('Crime'))        return isOwn ? '#6d28d9' : '#8b5cf6'
  return isOwn ? '#b91c1c' : '#ef4444'
}

const Map = ({
  onAddAlert, onUpdateAlert, theme, onOpenAIChat, onOpenProfile, onOpenAlerts, onOpenStatistics,
  alerts, onShowAlertDetails, onNavigateToAlert, onRequestRelief, onRespond,
  reliefRequests = [], onShowReliefDetails, onShowCluster,
  currentUserId: currentUserIdProp, onNavigationChange, onWeatherUpdate,
  ref
}) => {
  const { user } = useUser()
  const { addToast, hasToast } = useToast()

  const leafletMapRef = useRef(null)
  const [isLocating, setIsLocating] = useState(false)
  const [sosActive, setSosActive] = useState(false)
  const [markerPosition, setMarkerPosition] = useState(null)
  const [isResolved, setIsResolved] = useState(false)
  const [showAlertForm, setShowAlertForm] = useState(false)
  const [allMarkers, setAllMarkers] = useState({})
  const [markerDataLoaded, setMarkerDataLoaded] = useState(false)
  const [showLocationPin, setShowLocationPin] = useState(false)
  const [navigationRoute, setNavigationRoute] = useState(null)
  const [navigationSteps, setNavigationSteps] = useState([])
  const [navigationInfo, setNavigationInfo] = useState(null)
  const [navigationDestination, setNavigationDestination] = useState(null)
  const [isNavigationMinimized, setIsNavigationMinimized] = useState(false)
  const [flyTarget, setFlyTarget] = useState(null)
  const [fitTarget, setFitTarget] = useState(null)

  // Own marker from Firebase
  useEffect(() => {
    if (!currentUserIdProp) return
    const unsubscribe = onValue(dbRef(database, `markers/${currentUserIdProp}`), (snap) => {
      const data = snap.val()
      if (data) {
        setMarkerPosition(data.position)
        setSosActive(data.sosActive === true)
        setIsResolved(data.resolved === true)
      } else {
        setSosActive(false)
        setIsResolved(false)
      }
      setMarkerDataLoaded(true)
    })
    return () => unsubscribe()
  }, [currentUserIdProp])

  // All markers from Firebase
  useEffect(() => {
    const unsubscribe = onValue(dbRef(database, 'markers'), (snap) => {
      setAllMarkers(snap.val() || {})
    })
    return () => unsubscribe()
  }, [])

  // Auto-locate on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const newPos = { lat: pos.coords.latitude, lng: pos.coords.longitude }
            setMarkerPosition(newPos)
            setFlyTarget({ pos: [newPos.lat, newPos.lng], zoom: 15 })
          },
          () => {},
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
        )
      }
    }, 800)
    return () => clearTimeout(timer)
  }, [])

  const saveMarkerToFirebase = (position, sosState, resolvedState = false) => {
    const userId = currentUserIdProp || auth.currentUser?.uid
    if (!userId) return
    set(dbRef(database, `markers/${userId}`), {
      position, sosActive: sosState, resolved: resolvedState, timestamp: Date.now()
    }).catch(e => console.error('Marker save error:', e))
  }

  const playAlertCreatedSound = () => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)()
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain); gain.connect(ctx.destination)
      osc.frequency.setValueAtTime(523.25, ctx.currentTime)
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.1)
      osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.2)
      gain.gain.setValueAtTime(0.3, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4)
      osc.start(ctx.currentTime); osc.stop(ctx.currentTime + 0.4)
    } catch {}
  }

  const getManeuverInstruction = (maneuver) => {
    const { type, modifier } = maneuver
    if (type === 'turn') {
      if (modifier === 'left') return 'Turn left'
      if (modifier === 'right') return 'Turn right'
      if (modifier === 'slight left') return 'Slight left'
      if (modifier === 'slight right') return 'Slight right'
      if (modifier === 'sharp left') return 'Sharp left'
      if (modifier === 'sharp right') return 'Sharp right'
    }
    if (type === 'roundabout') return 'Enter roundabout'
    if (type === 'merge') return 'Merge'
    if (type === 'fork') return 'Take fork'
    if (type === 'continue') return 'Continue straight'
    return 'Continue'
  }

  const handleCancelNavigation = () => {
    setNavigationRoute(null); setNavigationSteps([]); setNavigationInfo(null)
    setNavigationDestination(null); setIsNavigationMinimized(false)
    if (onNavigationChange) onNavigationChange(false)
    addToast('Navigation cancelled', 'info')
  }

  const handleFindLocation = () => {
    setIsLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const newPos = { lat: pos.coords.latitude, lng: pos.coords.longitude }
        setMarkerPosition(newPos)
        if (sosActive) saveMarkerToFirebase(newPos, sosActive, isResolved)
        setShowLocationPin(true)
        setFlyTarget({ pos: [newPos.lat, newPos.lng], zoom: 15 })
        setIsLocating(false)
      },
      () => { addToast('Location unavailable', 'error'); setIsLocating(false) }
    )
  }

  const handleSOS = () => {
    setShowAlertForm(true)
  }

  const handleAlertFormSubmit = (formData) => {
    // Returns a Promise so AlertFormModal can await it and show its loading screen
    return new Promise((resolve, reject) => {
      const alertType = formData.alertType || 'Emergency Rescue'
      if (sosActive) { addToast('Resolve current alert first', 'warning'); resolve(); return }
      setIsLocating(true)
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const { latitude, longitude } = pos.coords
          const newPos = { lat: latitude, lng: longitude }
          setMarkerPosition(newPos); setIsResolved(false); setSosActive(true); setShowLocationPin(false)
          setFlyTarget({ pos: [latitude, longitude], zoom: 16 })
          setIsLocating(false)
          const coordString = `Lat: ${latitude.toFixed(6)}, Lng: ${longitude.toFixed(6)}`
          const alertData = {
            name: user.name, situation: alertType, address: coordString, coordinates: coordString,
            phone: formData.phone, notes: formData.notes || '', photos: formData.photos || [],
            timestamp: new Date().toLocaleString(), createdAt: Date.now()
          }
          try {
            const alertId = await onAddAlert(alertData)
            if (alertId) {
              saveMarkerToFirebase(newPos, true, false)
              playAlertCreatedSound()
              addToast(`${alertType} alert sent`, 'success')
              Promise.race([
                fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`).then(r => r.json()),
                new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 2000))
              ]).then(data => {
                if (data.display_name && alertId) onUpdateAlert(alertId, { address: `${data.display_name} (${coordString})` })
              }).catch(() => {})
              resolve()
            } else {
              addToast('Alert creation failed', 'error'); setSosActive(false); setMarkerPosition(null)
              resolve()
            }
          } catch {
            addToast('Failed to create alert', 'error'); setSosActive(false); setMarkerPosition(null)
            resolve()
          }
          setShowAlertForm(false)
        },
        (err) => {
          const msgs = { 1: 'Location permission denied.', 2: 'Location unavailable.', 3: 'Location timeout.' }
          addToast(msgs[err.code] || 'Location unavailable', 'error'); setIsLocating(false)
          resolve()
          setShowAlertForm(false)
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
      )
    })
  }

  const handleZoomIn = () => leafletMapRef.current?.zoomIn()
  const handleZoomOut = () => leafletMapRef.current?.zoomOut()

  // Expose imperative API to parent
  useImperativeHandle(ref, () => ({
    triggerSOS: handleSOS,
    triggerFindLocation: handleFindLocation,
    getUserLocation: () => markerPosition,
    flyTo: (lat, lng) => setFlyTarget({ pos: [lat, lng], zoom: 16 }),
    flyToUserMarker: () => { if (markerPosition) setFlyTarget({ pos: [markerPosition.lat, markerPosition.lng], zoom: 16 }) },
    navigateToLocation: async (lat, lng, destinationName = null) => {
      if (sosActive && !isResolved) { addToast('Resolve your alert first', 'error'); return }
      if (!markerPosition) { addToast('Set your location first', 'error'); return }
      addToast('Calculating route...', 'info')
      setNavigationDestination(destinationName)
      try {
        const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${markerPosition.lng},${markerPosition.lat};${lng},${lat}?overview=full&geometries=geojson&steps=true`)
        if (!res.ok) throw new Error('Route fetch failed')
        const data = await res.json()
        if (data.code === 'Ok' && data.routes?.length) {
          const route = data.routes[0]
          const coords = route.geometry.coordinates.map(([lng, lat]) => [lat, lng])
          setNavigationRoute(coords)
          if (onNavigationChange) onNavigationChange(true)
          setNavigationInfo({ distance: (route.distance / 1000).toFixed(1), duration: Math.round(route.duration / 60) })
          const steps = []
          route.legs.forEach(leg => leg.steps.forEach(step => {
            if (step.maneuver?.type !== 'depart' && step.maneuver?.type !== 'arrive') {
              steps.push({ instruction: step.maneuver.instruction || getManeuverInstruction(step.maneuver), distance: (step.distance / 1000).toFixed(1), duration: Math.round(step.duration / 60) })
            }
          }))
          setNavigationSteps(steps)
          setFitTarget([[markerPosition.lat, markerPosition.lng], [lat, lng]])
          addToast(`${(route.distance / 1000).toFixed(1)} km, ~${Math.round(route.duration / 60)} min`, 'success')
        } else throw new Error('No route')
      } catch {
        const coords = [[markerPosition.lat, markerPosition.lng], [lat, lng]]
        setNavigationRoute(coords)
        if (onNavigationChange) onNavigationChange(true)
        setFitTarget(coords)
        addToast('Direct route shown', 'info')
      }
    },
    clearNavigation: () => { setNavigationRoute(null); setNavigationSteps([]); setNavigationInfo(null); setNavigationDestination(null) },
    hideLocationPin: () => setShowLocationPin(false)
  }))

  // Build marker groups (same logic as before, adapted for Leaflet)
  const markerGroups = useMemo(() => {
    const currentUserId = auth.currentUser?.uid
    if (!currentUserId) return {}
    const entries = []

    if (markerPosition && sosActive && !isResolved) {
      const ownAlert = alerts?.find(a => (a.userId === currentUserIdProp || a.userId === currentUserId) && !a.resolved)
      entries.push({
        type: 'alert', userId: currentUserIdProp || currentUserId,
        lat: markerPosition.lat, lng: markerPosition.lng, isOwn: true,
        color: getAlertColor(ownAlert, true),
        alert: ownAlert || { id: currentUserIdProp, userId: currentUserIdProp, situation: 'Emergency', createdAt: Date.now() },
        responderCount: ownAlert?.responders ? Object.keys(ownAlert.responders).length : 0,
      })
    }

    Object.entries(allMarkers).forEach(([userId, md]) => {
      if (userId === currentUserIdProp || userId === currentUserId) return
      const { position, sosActive: sos, resolved } = md
      if (!position || resolved || !sos) return
      const alert = alerts?.find(a => a.userId === userId && !a.resolved)
      if (!alert) return
      if (alert.createdAt && Date.now() - alert.createdAt >= 4 * 60 * 60 * 1000) return
      entries.push({
        type: 'alert', userId, lat: position.lat, lng: position.lng, isOwn: false,
        color: getAlertColor(alert, false), alert,
        responderCount: alert.responders ? Object.keys(alert.responders).length : 0,
      })
    })

    reliefRequests.forEach(req => {
      if (!req.coordinates) return
      if (req.status === 'cancelled' || req.status === 'fulfilled') return
      const isOwn = req.userId === currentUserIdProp
      entries.push({
        type: 'relief', id: req.id, lat: req.coordinates.lat, lng: req.coordinates.lng,
        isOwn, color: isOwn ? '#2563eb' : '#3b82f6', relief: req,
        fulfillerCount: req.fulfillers ? Object.keys(req.fulfillers).length : 0,
      })
    })

    const groups = {}
    entries.forEach(e => {
      const key = `${e.lat.toFixed(3)},${e.lng.toFixed(3)}`
      if (!groups[key]) groups[key] = []
      groups[key].push(e)
    })
    return groups
  }, [allMarkers, alerts, markerPosition, sosActive, isResolved, reliefRequests, currentUserIdProp])

  const tileUrl = TILE_URLS[theme] || TILE_URLS.positron

  return (
    <div className="relative w-full h-[100dvh]">
      <MapContainer
        center={CEBU_CENTER}
        zoom={11}
        scrollWheelZoom
        zoomControl={false}
        className="w-full h-[100dvh]"
        style={{ zIndex: 0 }}
      >
        <MapRefCapture mapRef={leafletMapRef} />
        {flyTarget && <FlyTo key={JSON.stringify(flyTarget)} position={flyTarget.pos} zoom={flyTarget.zoom} />}
        {fitTarget && <FitBounds key={JSON.stringify(fitTarget)} bounds={fitTarget} />}

        <TileLayer url={tileUrl} subdomains="abcd" maxZoom={20} attribution="" />

        {/* Location pin */}
        {markerPosition && showLocationPin && markerDataLoaded && (
          <Marker position={[markerPosition.lat, markerPosition.lng]} icon={locationIcon} />
        )}

        {/* Motorcycle marker - appears during navigation */}
        {navigationRoute && markerPosition && markerDataLoaded && (
          <Marker 
            position={[markerPosition.lat, markerPosition.lng]} 
            icon={motorcycleIcon}
            zIndexOffset={1000}
          />
        )}

        {/* Navigation route with water-filling animation */}
        {navigationRoute && (
          <AnimatedPolyline positions={navigationRoute} color="#3b82f6" />
        )}

        {/* Alert & relief markers */}
        {Object.entries(markerGroups).map(([key, members]) => {
          const { lat, lng } = members[0]
          const icon = members.length === 1
            ? makePinIcon(members[0].color, members[0].type, members[0].type === 'alert' ? members[0].responderCount : members[0].fulfillerCount, members[0].type === 'alert' ? members[0].alert?.situation : '')
            : makeClusterIcon(members)

          const handleClick = () => {
            if (members.length > 1) {
              if (onShowCluster) {
                onShowCluster(members.map(m => m.type === 'alert' ? { type: 'alert', alert: m.alert } : { type: 'relief', relief: m.relief }))
              }
            } else {
              const m = members[0]
              if (m.type === 'alert' && onShowAlertDetails) onShowAlertDetails(m.alert)
              else if (m.type === 'relief' && onShowReliefDetails) onShowReliefDetails(m.relief)
            }
          }

          return (
            <Marker key={key} position={[lat, lng]} icon={icon} eventHandlers={{ click: handleClick }} />
          )
        })}
      </MapContainer>

      {/* Weather Widget */}
      <div className="absolute top-4 right-4 z-[500] flex flex-col items-end">
        <WeatherWidget onWeatherUpdate={onWeatherUpdate} />
      </div>

      {/* Map Controls */}
      <div className="fixed right-4 top-[68%] -translate-y-1/2 z-[500] flex flex-col items-center gap-2">
        {/* Find my location — standalone circle */}
        <div className="group relative">
          <button
            onClick={handleFindLocation}
            disabled={isLocating}
            aria-label="Find my location"
            className="map-ctrl-btn w-11 h-11 sm:w-10 sm:h-10 bg-white/95 backdrop-blur-sm rounded-full shadow-lg border border-white/60 flex items-center justify-center text-gray-600 hover:bg-gray-50 hover:text-blue-500 hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed transition-all focus:outline-none"
          >
            {isLocating
              ? <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />
              : <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 11l19-9-9 19-2-8-8-2z" /></svg>
            }
          </button>
          {/* Tooltip */}
          <div className="absolute bottom-full right-0 mb-2 px-2.5 py-1 bg-gray-900 text-white text-[11px] font-medium rounded-lg shadow-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap">
            Find My Location
            <div className="absolute top-full right-3.5 -mt-px border-4 border-transparent border-t-gray-900" />
          </div>
        </div>

        {/* Zoom controls */}
        <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-lg border border-white/60 overflow-hidden flex flex-col">
          <button
            onClick={handleZoomIn}
            aria-label="Zoom in"
            className="map-ctrl-btn w-11 h-11 sm:w-10 sm:h-10 flex items-center justify-center text-gray-600 hover:bg-gray-50 hover:text-gray-900 active:scale-95 transition-all focus:outline-none"
          >
            <Plus className="w-5 h-5 sm:w-4 sm:h-4 stroke-[2.5]" />
          </button>
          <div className="h-px bg-gray-200 mx-2" />
          <button
            onClick={handleZoomOut}
            aria-label="Zoom out"
            className="map-ctrl-btn w-11 h-11 sm:w-10 sm:h-10 flex items-center justify-center text-gray-600 hover:bg-gray-50 hover:text-gray-900 active:scale-95 transition-all focus:outline-none"
          >
            <Minus className="w-5 h-5 sm:w-4 sm:h-4 stroke-[2.5]" />
          </button>
        </div>
      </div>

      {/* Navigation Banner */}
      {navigationRoute && !hasToast && (
        <div className="fixed bottom-28 sm:top-3 left-1/2 -translate-x-1/2 z-[500]">
          <div className="bg-white rounded-2xl px-4 py-2.5 shadow-lg border border-gray-100 flex items-center gap-3">
            {navigationDestination && (
              <><span className="text-xs font-semibold text-gray-900 max-w-[120px] truncate">{navigationDestination}</span><div className="w-px h-4 bg-gray-200" /></>
            )}
            {navigationInfo ? (
              <div className="flex items-center gap-3">
                <div className="flex items-baseline gap-1"><span className="text-sm font-semibold text-gray-900">{navigationInfo.distance}</span><span className="text-[10px] text-gray-400">km</span></div>
                <div className="w-px h-4 bg-gray-200" />
                <div className="flex items-baseline gap-1"><span className="text-sm font-semibold text-gray-900">{navigationInfo.duration}</span><span className="text-[10px] text-gray-400">min</span></div>
              </div>
            ) : <span className="text-xs font-medium text-gray-600">Navigating...</span>}
            <div className="w-px h-4 bg-gray-200" />
            <button onClick={handleCancelNavigation}
              onMouseEnter={e => { e.currentTarget.style.background='#ef4444'; e.currentTarget.style.color='white' }}
              onMouseLeave={e => { e.currentTarget.style.background='transparent'; e.currentTarget.style.color='#ef4444' }}
              className="text-xs font-medium px-2 py-1 rounded-lg border transition-all active:scale-95"
              style={{ color: '#ef4444', background: 'transparent', borderColor: '#ef4444' }}>
              End
            </button>
          </div>
        </div>
      )}

      {/* Alert Form Modal */}
      {showAlertForm && (
        <AlertFormModal
          isOpen={showAlertForm}
          onSubmit={handleAlertFormSubmit}
          onClose={() => setShowAlertForm(false)}
          userPhone={user.phone || ''}
        />
      )}
    </div>
  )
}

Map.displayName = 'Map'
export default Map

