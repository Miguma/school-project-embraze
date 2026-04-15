import { XMarkIcon, ExclamationTriangleIcon, MapPinIcon, PhoneIcon, BellIcon } from '@heroicons/react/24/outline'
import { useUser } from './UserContext'
import { useState, useEffect } from 'react'
import { Route, Car, Siren, X } from 'lucide-react'

// Helper function to get relative time
function getRelativeTime(timestamp) {
  if (!timestamp) return 'Just now'
  
  const now = Date.now()
  const diff = now - timestamp
  
  const seconds = Math.floor(diff / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)
  
  if (seconds < 60) return 'just now'
  if (minutes < 60) return `${minutes}m ago`
  if (hours < 24) return `${hours}hr ago`
  if (days === 1) return 'yesterday'
  return `${days}d ago`
}

function AlertsPanel({ isOpen, onClose, alerts, onShowDetails, onNavigate, onFlyTo, currentUserId, initialFilter = 'active', onSendAlert, onYourAlert }) {
  const { user } = useUser()
  const [locationFilter, setLocationFilter] = useState('all') // 'all' or specific city
  const [expandedCards, setExpandedCards] = useState({}) // Track expanded state for each card section

  const myAlert = alerts.find(a => a.userId === currentUserId && !a.resolved)
  
  // Extract unique cities from alerts
  const getUniqueCities = (alertsList) => {
    const cities = new Set()
    alertsList.forEach(alert => {
      // Safety check for address
      if (!alert || !alert.address) return
      
      // Extract city from address
      const addressParts = alert.address.split(',').map(part => part.trim())
      
      // Look for parts that contain "City" or known Cebu cities/municipalities
      const cebuCities = [
        'Cebu City', 'Mandaue City', 'Lapu-Lapu City', 'Talisay City',
        'Danao City', 'Toledo City', 'Naga City', 'Carcar City',
        'Bogo City', 'Minglanilla', 'Consolacion', 'Liloan', 'Compostela',
        'Cordova', 'Argao', 'Dalaguete', 'Alcoy', 'Boljoon', 'Oslob',
        'Santander', 'Samboan', 'Ginatilan', 'Malabuyoc', 'Alegria',
        'Badian', 'Moalboal', 'Alcantara', 'Ronda', 'Dumanjug',
        'Barili', 'Aloguinsan', 'Pinamungajan', 'Toledo', 'Balamban',
        'Asturias', 'Tuburan', 'Tabuelan', 'Borbon', 'Sogod',
        'Catmon', 'Carmen', 'Danao', 'San Fernando', 'Sibonga'
      ]
      
      // Find matching city
      for (const part of addressParts) {
        const matchedCity = cebuCities.find(city => 
          part.toLowerCase().includes(city.toLowerCase())
        )
        if (matchedCity) {
          cities.add(matchedCity)
          break
        }
      }
    })
    return Array.from(cities).sort()
  }
  
  // Filter only active alerts (not resolved) and exclude alerts without names
  // Also filter out alerts older than 4 hours (should have been auto-deleted)
  const activeAlerts = alerts.filter(alert => {
    if (alert.resolved) return false
    if (!alert.name || alert.name.trim() === '') return false
    
    // Filter out alerts older than 4 hours
    if (alert.createdAt) {
      const fourHoursInMs = 4 * 60 * 60 * 1000
      const timeSinceCreated = Date.now() - alert.createdAt
      if (timeSinceCreated >= fourHoursInMs) return false
    }
    
    return true
  }).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))

  // Apply location filter
  const filterByLocation = (alertsList) => {
    if (locationFilter === 'all') return alertsList
    return alertsList.filter(alert => {
      // Safety check for address
      if (!alert || !alert.address) return false
      
      const addressParts = alert.address.split(',').map(part => part.trim())
      
      // Look for matching city in address
      const cebuCities = [
        'Cebu City', 'Mandaue City', 'Lapu-Lapu City', 'Talisay City',
        'Danao City', 'Toledo City', 'Naga City', 'Carcar City',
        'Bogo City', 'Minglanilla', 'Consolacion', 'Liloan', 'Compostela',
        'Cordova', 'Argao', 'Dalaguete', 'Alcoy', 'Boljoon', 'Oslob',
        'Santander', 'Samboan', 'Ginatilan', 'Malabuyoc', 'Alegria',
        'Badian', 'Moalboal', 'Alcantara', 'Ronda', 'Dumanjug',
        'Barili', 'Aloguinsan', 'Pinamungajan', 'Toledo', 'Balamban',
        'Asturias', 'Tuburan', 'Tabuelan', 'Borbon', 'Sogod',
        'Catmon', 'Carmen', 'Danao', 'San Fernando', 'Sibonga'
      ]
      
      for (const part of addressParts) {
        if (part.toLowerCase().includes(locationFilter.toLowerCase())) {
          return true
        }
      }
      return false
    })
  }

  const filteredActiveAlerts = filterByLocation(activeAlerts)

  // Get unique cities for the dropdown
  const activeCities = getUniqueCities(activeAlerts)

  // Get city-specific stats
  const getCityStats = () => {
    if (locationFilter === 'all') {
      // Get top 3 cities with most alerts
      const cityCounts = {}
      activeAlerts.forEach(alert => {
        // Safety check for address
        if (!alert || !alert.address) return
        
        const addressParts = alert.address.split(',').map(part => part.trim())
        const cebuCities = [
          'Cebu City', 'Mandaue City', 'Lapu-Lapu City', 'Talisay City',
          'Danao City', 'Toledo City', 'Naga City', 'Carcar City',
          'Bogo City', 'Minglanilla', 'Consolacion', 'Liloan', 'Compostela',
          'Cordova', 'Argao', 'Dalaguete', 'Alcoy', 'Boljoon', 'Oslob',
          'Santander', 'Samboan', 'Ginatilan', 'Malabuyoc', 'Alegria',
          'Badian', 'Moalboal', 'Alcantara', 'Ronda', 'Dumanjug',
          'Barili', 'Aloguinsan', 'Pinamungajan', 'Toledo', 'Balamban',
          'Asturias', 'Tuburan', 'Tabuelan', 'Borbon', 'Sogod',
          'Catmon', 'Carmen', 'Danao', 'San Fernando', 'Sibonga'
        ]
        
        for (const part of addressParts) {
          const matchedCity = cebuCities.find(city => 
            part.toLowerCase().includes(city.toLowerCase())
          )
          if (matchedCity) {
            cityCounts[matchedCity] = (cityCounts[matchedCity] || 0) + 1
            break
          }
        }
      })
      
      const topCities = Object.entries(cityCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
      
      return { total: activeAlerts.length, topCities }
    } else {
      // Get stats for selected city
      const now = Date.now()
      const oneHourAgo = now - (60 * 60 * 1000)
      const recentAlerts = filteredActiveAlerts.filter(alert => alert.createdAt >= oneHourAgo)
      
      return { 
        total: filteredActiveAlerts.length, 
        recent: recentAlerts.length,
        city: locationFilter 
      }
    }
  }

  const cityStats = getCityStats()

  const renderAlertCard = (alert, index, isMyAlert = false, showResolvedBadge = true, showYouBadge = true) => {
    // Explicitly check if resolved is true (handles undefined/null/false)
    const isResolved = alert.resolved === true
    
    // Get expanded state for this specific card
    const cardKey = `${alert.id || index}`
    const expandedSituation = expandedCards[`${cardKey}-situation`] || false
    const expandedLocation = expandedCards[`${cardKey}-location`] || false
    
    const toggleSituation = (e) => {
      e.stopPropagation()
      setExpandedCards(prev => ({
        ...prev,
        [`${cardKey}-situation`]: !prev[`${cardKey}-situation`]
      }))
    }
    
    const toggleLocation = (e) => {
      e.stopPropagation()
      setExpandedCards(prev => ({
        ...prev,
        [`${cardKey}-location`]: !prev[`${cardKey}-location`]
      }))
    }
    
    // Determine alert type from situation
    const getAlertType = () => {
      if (alert.situation?.includes('Road Accident')) return 'ROAD ACCIDENT'
      if (alert.situation?.includes('Emergency Rescue')) return 'EMERGENCY RESCUE'
      if (alert.situation?.includes('Fire Alarm')) return 'FIRE ALARM'
      if (alert.situation?.includes('Crime')) return 'CRIME'
      return 'EMERGENCY ALERT'
    }
    
    const alertType = getAlertType()
    
    // Determine colors based on alert type
    const getAlertColors = () => {
      if (isResolved) {
        return {
          border: 'border-gray-200',
          icon: 'bg-gray-50',
          text: 'text-gray-600',
          iconColor: 'text-gray-500',
          badge: 'bg-gray-500'
        }
      }
      
      if (alert.situation?.includes('Road Accident')) {
        return {
          border: 'border-gray-200',
          icon: 'bg-blue-50',
          text: 'text-blue-600',
          iconColor: 'text-blue-500',
          badge: 'bg-blue-500'
        }
      }
      
      if (alert.situation?.includes('Emergency Rescue')) {
        return {
          border: 'border-gray-200',
          icon: 'bg-red-50',
          text: 'text-red-600',
          iconColor: 'text-red-500',
          badge: 'bg-red-500'
        }
      }
      
      if (alert.situation?.includes('Fire Alarm')) {
        return {
          border: 'border-gray-200',
          icon: 'bg-orange-50',
          text: 'text-orange-600',
          iconColor: 'text-orange-500',
          badge: 'bg-orange-500'
        }
      }

      if (alert.situation?.includes('Crime')) {
        return {
          border: 'border-gray-200',
          icon: 'bg-violet-50',
          text: 'text-violet-600',
          iconColor: 'text-violet-500',
          badge: 'bg-violet-500'
        }
      }

      // Default Emergency
      return {
        border: 'border-gray-200',
        icon: 'bg-red-50',
        text: 'text-red-600',
        iconColor: 'text-red-500',
        badge: 'bg-red-500'
      }
    }
    
    const colors = getAlertColors()
    
    // Calculate time waiting and urgency level
    const getTimeWaiting = () => {
      if (!alert.createdAt) return { text: 'Just now', urgency: 'normal' }
      
      const now = Date.now()
      const diff = now - alert.createdAt
      const minutes = Math.floor(diff / 60000)
      
      let urgency = 'normal' // 0-5 min
      let urgencyColor = 'bg-blue-100 text-blue-700 border-blue-200'
      
      if (minutes >= 15) {
        urgency = 'critical' // 15+ min
        urgencyColor = 'bg-red-100 text-red-700 border-red-300'
      } else if (minutes >= 5) {
        urgency = 'warning' // 5-15 min
        urgencyColor = 'bg-orange-100 text-orange-700 border-orange-200'
      }
      
      let timeText = ''
      if (minutes < 1) timeText = 'Just now'
      else if (minutes < 60) timeText = `${minutes}m ago`
      else {
        const hours = Math.floor(minutes / 60)
        timeText = `${hours}h ago`
      }
      
      return { text: timeText, urgency, urgencyColor }
    }
    
    const timeInfo = getTimeWaiting()
    
    // Determine icon based on alert type
    const getAlertIcon = () => {
      if (alert.situation?.includes('Road Accident')) {
        return <Car className="w-4 h-4 text-blue-500 stroke-[2]" />
      }
      if (alert.situation?.includes('Emergency Rescue')) {
        return <Siren className="w-4 h-4 text-red-500 stroke-[2]" />
      }
      if (alert.situation?.includes('Fire Alarm')) {
        return <ExclamationTriangleIcon className="w-4 h-4 text-orange-500 stroke-[2]" />
      }
      if (alert.situation?.includes('Crime')) {
        return <Siren className="w-4 h-4 text-violet-500 stroke-[2]" />
      }
      if (isResolved) {
        return <ExclamationTriangleIcon className="w-4 h-4 text-gray-500 stroke-[2]" />
      }
      return <ExclamationTriangleIcon className="w-4 h-4 text-red-500 stroke-[2]" />
    }
    
    return (
      <div
        key={index}
        onClick={() => onFlyTo ? onFlyTo(alert) : onNavigate(alert)}
        className={`bg-white rounded-xl p-4 shadow-sm border border-gray-100 cursor-pointer hover:shadow-md transition-all ${colors.border}`}
      >
        {/* Alert Header */}
        <div className="flex items-start gap-2">
          <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${colors.icon}`}>
            {getAlertIcon()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-0.5">
              <div className="flex items-start gap-1.5 flex-wrap">
                <h3 className="font-semibold text-gray-900 text-xs break-words max-w-[140px]">{alert.name}</h3>
                {isResolved && showResolvedBadge && (
                  <span className={`px-1.5 py-0.5 ${alert.timedOut ? 'bg-orange-500' : colors.badge} text-white text-xs font-bold rounded-full flex-shrink-0`}>
                    {alert.timedOut ? 'TIMED OUT' : 'RESOLVED'}
                  </span>
                )}
                {!isResolved && alert.responders && Object.keys(alert.responders).length > 0 && (
                  <span className="px-1.5 py-0.5 bg-green-100 text-green-700 text-xs font-semibold rounded-full flex-shrink-0">
                    {Object.keys(alert.responders).length} {Object.keys(alert.responders).length === 1 ? 'response' : 'responses'}
                  </span>
                )}
              </div>
              {/* Timestamp */}
              {!isResolved && (
                <span className="text-xs text-gray-500 flex-shrink-0">
                  {timeInfo.text}
                </span>
              )}
              {isResolved && (
                <span className="text-xs text-gray-400 flex-shrink-0">
                  {timeInfo.text}
                </span>
              )}
            </div>
            <p className={`text-xs font-medium ${colors.text} truncate`}>
              {alertType}
            </p>
          </div>
        </div>

        {/* Action Button */}
        <div className="pt-1.5 border-t border-gray-100">
          <button 
            onClick={(e) => {
              e.stopPropagation()
              onShowDetails(alert)
            }}
            className="w-full py-1.5 bg-gray-50 hover:bg-gray-100 text-gray-700 rounded-full font-medium text-xs transition-colors border border-gray-200 hover:border-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-300"
          >
            View Details
          </button>
        </div>
      </div>
    )
  }

  return (
    <>
      {/* Backdrop — mobile only */}
      <div 
        className={`fixed inset-0 bg-black/20 backdrop-blur-sm z-[999] transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
      />

      {/* Desktop Panel - Side Panel */}
      <div 
        className={`hidden sm:block fixed left-[68px] top-0 h-screen w-96 bg-white shadow-2xl z-[999] transition-transform duration-300 ease-out border-r border-gray-100 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-gray-100">
            <h2 className="text-base font-semibold text-gray-900">Active Alerts</h2>
            <button
              onClick={onClose}
              className="p-1 rounded-full hover:bg-gray-100 transition-colors"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>

          {/* Alerts List */}
          <div className="flex-1 overflow-y-auto p-5 flex flex-col">
            {filteredActiveAlerts.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-gray-400">
                <ExclamationTriangleIcon className="w-12 h-12 mb-3" />
                <p className="text-sm">No alerts at the moment</p>
              </div>
            ) : (
              <>
                {/* Location Filter */}
                {activeCities.length > 0 && (
                  <div className="mb-3">
                    <select
                      value={locationFilter}
                      onChange={(e) => setLocationFilter(e.target.value)}
                      className="w-full px-3 py-2.5 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-gray-400 transition-colors appearance-none cursor-pointer shadow-sm"
                      style={{
                        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%236b7280'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E")`,
                        backgroundRepeat: 'no-repeat',
                        backgroundPosition: 'right 0.5rem center',
                        backgroundSize: '1.25rem'
                      }}
                    >
                      <option value="all">All Locations</option>
                      {activeCities.map(city => (
                        <option key={city} value={city}>{city}</option>
                      ))}
                    </select>
                  </div>
                )}

                {/* All Active Alerts */}
                <div className="space-y-2.5">
                  {filteredActiveAlerts.map((alert, index) => renderAlertCard(alert, index))}
                </div>

                {/* Empty state after filter */}
                {filteredActiveAlerts.length === 0 && (
                  <div className="h-full flex flex-col items-center justify-center text-gray-400">
                    <ExclamationTriangleIcon className="w-12 h-12 mb-3" />
                    <p className="text-sm font-medium text-gray-600">No active alerts</p>
                    <p className="text-xs text-gray-500 mt-1">{locationFilter === 'all' ? 'All clear in your area' : `No alerts in ${locationFilter}`}</p>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Footer button */}
          <div className="px-5 pb-5 pt-2 shrink-0 border-t border-gray-100">
            <button
              onClick={myAlert ? onYourAlert : onSendAlert}
              className={`w-full py-2.5 rounded-full font-semibold text-sm transition-all active:scale-[0.98] flex items-center justify-center gap-2
                ${myAlert
                  ? 'bg-red-500 hover:bg-red-600 text-white shadow-md shadow-red-200'
                  : 'bg-gray-100 hover:bg-gray-100 text-gray-600 border border-gray-200 hover:border-red-400 hover:text-red-600'
                }`}
            >
              {myAlert ? 'Your Alert — Active' : (
                <><Siren className="w-4 h-4" />Send Alert</>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Bottom Sheet */}
      <div 
        className={`sm:hidden fixed bottom-0 left-0 right-0 bg-white rounded-t-3xl shadow-2xl z-[999] transition-transform duration-300 ease-out flex flex-col ${
          isOpen ? 'translate-y-0' : 'translate-y-full'
        }`}
        style={{ maxHeight: '85vh', minHeight: '75vh' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-gray-100 flex-shrink-0">
          <h2 className="text-base font-semibold text-gray-900">Active Alerts</h2>
          <button
            onClick={onClose}
            className="p-1 rounded-full hover:bg-gray-100 transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Alerts List */}
        <div className="flex-1 overflow-y-auto px-4 pt-3 min-h-0 flex flex-col">
          {/* Location Filter */}
          {activeCities.length > 0 && (
            <div className="mb-3">
              <select
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                className="w-full px-3 py-2.5 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-gray-400 transition-colors appearance-none cursor-pointer shadow-sm"
                style={{
                  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%236b7280'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E")`,
                  backgroundRepeat: 'no-repeat',
                  backgroundPosition: 'right 0.5rem center',
                  backgroundSize: '1.25rem'
                }}
              >
                <option value="all">All Locations</option>
                {activeCities.map(city => (
                  <option key={city} value={city}>{city}</option>
                ))}
              </select>
            </div>
          )}
          {filteredActiveAlerts.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-gray-400">
              <ExclamationTriangleIcon className="w-12 h-12 mb-3" />
              <p className="text-sm">No alerts at the moment</p>
            </div>
          ) : (
            <>
              {/* All Active Alerts */}
              <div className="space-y-2.5">
                {filteredActiveAlerts.map((alert, index) => renderAlertCard(alert, index))}
              </div>

              {/* Empty state after filter */}
              {filteredActiveAlerts.length === 0 && (
                <div className="flex-1 flex flex-col items-center justify-center text-gray-400">
                  <ExclamationTriangleIcon className="w-12 h-12 mb-3" />
                  <p className="text-sm font-medium text-gray-600">No active alerts</p>
                  <p className="text-xs text-gray-500 mt-1">{locationFilter === 'all' ? 'All clear in your area' : `No alerts in ${locationFilter}`}</p>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer button */}
        <div className="px-4 pb-5 pt-2 shrink-0 border-t border-gray-100">
          <button
            onClick={myAlert ? onYourAlert : onSendAlert}
            className={`w-full py-2.5 rounded-full font-semibold text-sm transition-all active:scale-[0.98] flex items-center justify-center gap-2
              ${myAlert
                ? 'bg-red-500 hover:bg-red-600 text-white shadow-md shadow-red-200'
                : 'bg-gray-100 hover:bg-gray-100 text-gray-600 border border-gray-200 hover:border-red-400 hover:text-red-600'
              }`}
          >
            {myAlert ? 'Your Alert — Active' : (
              <><Siren className="w-4 h-4" />Send Alert</>
            )}
          </button>
        </div>
      </div>
    </>
  )
}

export default AlertsPanel

