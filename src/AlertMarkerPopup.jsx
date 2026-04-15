import { X, MapPin, Phone, Clock, User, Check, Car, Ambulance, AlertTriangle, HandHeart } from 'lucide-react'
import { useState, useEffect } from 'react'
import { useUser } from './UserContext'

function AlertMarkerPopup({ alert, isOpen, onClose, onViewDetails, onNavigate, onUpdateAlert, onRespond, position }) {
  const [isVisible, setIsVisible] = useState(false)
  const [isResponding, setIsResponding] = useState(false)
  const { user } = useUser()

  useEffect(() => {
    if (isOpen) {
      setIsVisible(true)
    } else {
      const timer = setTimeout(() => setIsVisible(false), 300)
      return () => clearTimeout(timer)
    }
  }, [isOpen])

  // Sync responding state from alert data
  useEffect(() => {
    if (alert && user) {
      const currentUserId = alert.responders && Object.keys(alert.responders).find(
        id => alert.responders[id]?.userId === user.uid || id === user.uid
      )
      setIsResponding(!!currentUserId)
    }
  }, [alert, user])

  if (!isVisible || !alert) return null

  // Check if this is the user's own alert
  const isMyAlert = alert.name === user?.name

  // Helper function to get relative time
  const getRelativeTime = (timestamp) => {
    if (!timestamp) return 'Unknown'
    
    const now = Date.now()
    const diff = now - timestamp
    
    const seconds = Math.floor(diff / 1000)
    const minutes = Math.floor(seconds / 60)
    const hours = Math.floor(minutes / 60)
    
    if (seconds < 60) return 'just now'
    if (minutes < 60) return `${minutes}m ago`
    if (hours < 24) return `${hours}hr ago`
    return `${Math.floor(hours / 24)}d ago`
  }

  // Determine alert type and colors (similar to AlertsPanel)
  const getAlertType = () => {
    if (alert.situation?.includes('Road Accident')) return 'ROAD ACCIDENT'
    if (alert.situation?.includes('Emergency Rescue')) return 'EMERGENCY RESCUE'
    if (alert.situation?.includes('Fire Alarm')) return 'FIRE ALARM'
    if (alert.situation?.includes('Crime')) return 'CRIME'
    return 'SOS ALERT'
  }

  const alertType = getAlertType()

  // Get colors based on alert type
  const getAlertColors = () => {
    if (alert.resolved) {
      return {
        textColor: 'text-gray-600'
      }
    }
    
    if (alert.situation?.includes('Road Accident')) {
      return { textColor: 'text-blue-600' }
    }
    if (alert.situation?.includes('Fire Alarm')) {
      return { textColor: 'text-orange-600' }
    }
    if (alert.situation?.includes('Crime')) {
      return { textColor: 'text-violet-600' }
    }
    return { textColor: 'text-red-600' }
  }

  const colors = getAlertColors()

  // Determine icon based on alert type (similar to AlertsPanel)
  const getAlertIcon = () => {
    if (alert.situation?.includes('Road Accident')) {
      return <Car className="w-4 h-4 text-blue-500 stroke-[2]" />
    }
    if (alert.situation?.includes('Emergency Rescue')) {
      return <Ambulance className="w-4 h-4 text-red-500 stroke-[2]" />
    }
    if (alert.situation?.includes('Fire Alarm')) {
      return <AlertTriangle className="w-4 h-4 text-orange-500 stroke-[2]" />
    }
    if (alert.situation?.includes('Crime')) {
      return <Ambulance className="w-4 h-4 text-violet-500 stroke-[2]" />
    }
    if (alert.resolved) {
      return <AlertTriangle className="w-4 h-4 text-gray-500 stroke-[2]" />
    }
    return <AlertTriangle className="w-4 h-4 text-red-500 stroke-[2]" />
  }

  return (
    <>
      {/* Backdrop */}
      <div 
        className={`fixed inset-0 z-[1000] transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
      />

      {/* Popup */}
      <div 
        className={`fixed z-[1001] bg-white rounded-xl shadow-xl border border-gray-200 transition-all duration-300 ease-out ${
          isOpen ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none'
        }`}
        style={{
          left: position?.x ? `${Math.min(Math.max(position.x, 10), window.innerWidth - 260)}px` : '50%',
          top: position?.y ? `${Math.max(position.y - 20, 10)}px` : '50%',
          transform: position?.x && position?.y ? 'translate(-50%, -100%)' : 'translate(-50%, -50%)',
          width: window.innerWidth < 640 ? 'calc(100vw - 20px)' : '250px',
          maxWidth: 'calc(100vw - 20px)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Anchor Arrow - Points down to the marker */}
        {position?.x && position?.y && (
          <>
            {/* Shadow for the arrow */}
            <div 
              className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-3 h-3 bg-gray-200 rotate-45 z-0"
            />
            {/* Main arrow */}
            <div 
              className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 w-4 h-4 bg-white border-r border-b border-gray-200 rotate-45 z-10"
            />
          </>
        )}
        {/* Close button - positioned absolutely in top right */}
        <button 
          onClick={onClose}
          className="absolute top-2 right-2 z-30 p-1 hover:bg-gray-100 rounded-md transition-colors"
        >
          <X className="w-4 h-4 text-gray-500" />
        </button>

        {/* Content */}
        <div className="relative z-20 p-3 pr-10 space-y-2.5 bg-white rounded-t-xl">
          {/* Alert Header - Similar to alert card */}
          <div className="flex items-start gap-2">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
              alert.resolved ? 'bg-gray-100 border border-gray-200' : `${alert.situation?.includes('Road Accident') ? 'bg-orange-50' : 'bg-red-50'} border border-gray-200`
            }`}>
              {getAlertIcon()}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2 mb-0.5">
                <h3 className="font-semibold text-gray-900 text-sm truncate">{alert.name}</h3>
                <span className="text-xs text-gray-500 flex-shrink-0">{getRelativeTime(alert.createdAt)}</span>
              </div>
              <p className={`text-xs font-medium ${colors.textColor} truncate`}>
                {alertType}
              </p>
            </div>
          </div>

          {/* Situation - Similar to alert card format */}
          <div className="bg-gray-50 rounded-md p-2">
            <div className="flex items-start gap-2">
              <span className="text-[9px] text-gray-400 font-semibold uppercase tracking-wide flex-shrink-0 mt-0.5">Situation</span>
              <p className="text-xs text-gray-800 font-medium leading-relaxed flex-1" style={{
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden'
              }}>{alert.situation}</p>
            </div>
          </div>

          {/* Location - Similar to alert card format */}
          <div className="bg-gray-50 rounded-md p-2">
            <div className="flex items-start gap-2">
              <span className="text-[9px] text-gray-400 font-semibold uppercase tracking-wide flex-shrink-0 mt-0.5">Location</span>
              <p className="text-xs text-gray-800 font-medium leading-relaxed flex-1" style={{
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden'
              }}>{alert.address}</p>
            </div>
          </div>

          {/* Contact Info (if available) */}
          {alert.phone && (
            <div className="bg-gray-50 rounded-md p-2">
              <div className="flex items-center gap-2">
                <span className="text-[9px] text-gray-400 font-semibold uppercase tracking-wide flex-shrink-0">Contact</span>
                <p className="text-xs text-gray-800 font-medium">{alert.phone}</p>
              </div>
            </div>
          )}

          {/* Responder count */}
          {!isMyAlert && (() => {
            const count = alert.responders ? Object.keys(alert.responders).length : 0
            return count > 0 ? (
              <div className="flex items-center gap-1.5 px-1">
                <div className="w-4 h-4 rounded-full bg-green-500 flex items-center justify-center flex-shrink-0">
                  <Check className="w-2.5 h-2.5 text-white" />
                </div>
                <p className="text-xs text-green-700 font-medium">
                  {count} {count === 1 ? 'person is' : 'people are'} responding
                </p>
              </div>
            ) : null
          })()}
        </div>

        {/* Actions */}
        <div className="relative z-20 flex gap-1.5 p-3 border-t border-gray-100 bg-white rounded-b-xl">
          {isMyAlert ? (
            // User's own alert - show Resolve button instead of Navigate
            <>
              <button 
                onClick={() => onViewDetails && onViewDetails(alert)}
                className="flex-1 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-medium text-xs transition-colors"
              >
                Details
              </button>
              {onUpdateAlert && (
                <button 
                  onClick={(e) => {
                    e.stopPropagation()
                    onUpdateAlert(alert.id, { resolved: true })
                    onClose() // Close popup after resolving
                  }}
                  className="flex-1 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg font-medium text-xs transition-colors flex items-center justify-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  Resolve
                </button>
              )}
            </>
          ) : (
            // Other user's alert - show Navigate, Responding, and Details
            <>
              <button 
                onClick={() => onNavigate && onNavigate(alert)}
                className="flex-1 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium text-xs transition-colors flex items-center justify-center gap-1.5"
              >
                <MapPin className="w-3.5 h-3.5" />
                Navigate
              </button>
              <button
                onClick={() => {
                  if (!isResponding && onRespond) {
                    onRespond(alert)
                    setIsResponding(true)
                  }
                }}
                disabled={isResponding}
                className={`flex-1 py-2 rounded-lg font-medium text-xs transition-colors flex items-center justify-center gap-1.5 ${
                  isResponding
                    ? 'bg-green-100 text-green-700 cursor-default'
                    : 'bg-green-500 hover:bg-green-600 text-white'
                }`}
              >
                <Check className="w-3.5 h-3.5" />
                {isResponding ? 'Responding' : 'Respond'}
              </button>
              <button 
                onClick={() => onViewDetails && onViewDetails(alert)}
                className="flex-1 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-medium text-xs transition-colors"
              >
                Details
              </button>
            </>
          )}
        </div>
      </div>
    </>
  )
}

export default AlertMarkerPopup