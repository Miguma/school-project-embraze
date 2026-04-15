import { createContext, useContext, useState, useRef } from 'react'
import { CheckCircleIcon, XCircleIcon, InformationCircleIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline'

const ToastContext = createContext()

export function ToastProvider({ children, hasActiveAlert = false, onResolveAlert = null, onViewOnMap = null, onEditDetails = null, isDetailsOpen = false, hasActiveRelief = false, onViewRelief = null, onEditRelief = null, isReliefDetailsOpen = false, isAnyPanelOpen = false, isFirebaseConnected = true, isAuthScreen = false }) {
  const [toast, setToast] = useState(null)
  const timeoutRef = useRef(null)

  const addToast = (message, type = 'info', duration = 3000) => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }

    const id = Date.now()
    setToast({ id, message, type })

    if (duration > 0) {
      timeoutRef.current = setTimeout(() => {
        removeToast()
      }, duration)
    }
  }

  const removeToast = () => {
    setToast(null)
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
      timeoutRef.current = null
    }
  }

  return (
    <ToastContext.Provider value={{ addToast, hasToast: !!toast }}>
      {children}
      {/* Connection indicator - shows when disconnected */}
      {!isFirebaseConnected && !toast && !hasActiveAlert && !hasActiveRelief && (
        <ConnectionIndicator isAuthScreen={isAuthScreen} />
      )}
      {toast ? (
        <ToastNotification toast={toast} isAuthScreen={isAuthScreen} />
      ) : hasActiveAlert ? (
        <ActiveAlertBanner onResolve={onResolveAlert} onViewOnMap={onViewOnMap} onEditDetails={onEditDetails} isDetailsOpen={isDetailsOpen} isAnyPanelOpen={isAnyPanelOpen} />
      ) : hasActiveRelief ? (
        <ActiveReliefBanner onView={onViewRelief} onEdit={onEditRelief} isDetailsOpen={isReliefDetailsOpen} isAnyPanelOpen={isAnyPanelOpen} />
      ) : null}
    </ToastContext.Provider>
  )
}

function ConnectionIndicator({ isAuthScreen }) {
  return (
    <div className={`fixed top-3 sm:top-4 z-[2000] pointer-events-none ${isAuthScreen ? 'right-3 sm:right-4' : 'left-0 right-0 flex justify-center px-3'}`}>
      <div className="bg-orange-500 rounded-full shadow-lg animate-slide-in-top pointer-events-auto w-fit">
        <div className="flex items-center gap-2 px-4 py-2">
          {/* Animated pulse indicator */}
          <div className="relative flex-shrink-0">
            <div className="w-2 h-2 rounded-full bg-white"></div>
            <div className="absolute inset-0 w-2 h-2 rounded-full bg-white animate-ping opacity-75"></div>
          </div>

          {/* Text */}
          <span className="text-xs sm:text-sm text-white font-medium">
            Reconnecting...
          </span>
        </div>
      </div>
    </div>
  )
}

function ToastNotification({ toast, isAuthScreen }) {
  const config = {
    success: {
      Icon: CheckCircleIcon,
      iconBg: 'bg-green-500',
      bgColor: 'bg-white',
      borderColor: 'border-green-200'
    },
    error: {
      Icon: XCircleIcon,
      iconBg: 'bg-red-500',
      bgColor: 'bg-white',
      borderColor: 'border-red-200'
    },
    warning: {
      Icon: ExclamationTriangleIcon,
      iconBg: 'bg-orange-500',
      bgColor: 'bg-white',
      borderColor: 'border-orange-200'
    },
    info: {
      Icon: InformationCircleIcon,
      iconBg: 'bg-blue-500',
      bgColor: 'bg-white',
      borderColor: 'border-blue-200'
    }
  }

  const { Icon, iconBg, bgColor, borderColor } = config[toast.type] || config.info

  return (
    <div className={`fixed top-3 sm:top-4 z-[2000] pointer-events-none ${isAuthScreen ? 'right-3 sm:right-4' : 'left-0 right-0 flex justify-center px-4'}`}>
      <div className={`${bgColor} border ${borderColor} rounded-2xl shadow-xl animate-slide-in-top pointer-events-auto w-fit max-w-[calc(100vw-2rem)] sm:max-w-md overflow-hidden`}>
        <div className="flex items-center gap-3 px-3 sm:px-4 py-2.5 sm:py-3">
          {/* Icon */}
          <div className={`${iconBg} w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center flex-shrink-0`}>
            <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white stroke-[2.5]" />
          </div>

          {/* Message */}
          <span className="text-xs sm:text-sm text-gray-900 font-medium leading-snug flex-1 min-w-0">
            {toast.message}
          </span>
        </div>

        {/* Progress bar */}
        <div className="h-0.5 bg-gray-100">
          <div className={`h-full ${iconBg} animate-toast-progress`}></div>
        </div>
      </div>
    </div>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider')
  }
  return context
}

function ActiveAlertBanner({ onResolve, onViewOnMap, onEditDetails, isDetailsOpen, isAnyPanelOpen }) {
  const [showConfirm, setShowConfirm] = useState(false)

  const handleResolve = () => {
    if (onResolve) {
      onResolve()
    }
    setShowConfirm(false)
  }

  return (
    <>
      <div className={`fixed bottom-24 sm:bottom-auto sm:top-4 left-0 right-0 flex justify-center px-3 z-[2000] pointer-events-none transition-all duration-300 ease-in-out ${isAnyPanelOpen ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
        <div className="bg-white/95 backdrop-blur-xl rounded-2xl shadow-2xl animate-slide-in-top pointer-events-auto w-fit border border-red-100">
          <div className="flex items-center gap-2.5 sm:gap-3 px-4 py-2.5 sm:px-5 sm:py-3">
            {/* Animated pulse indicator */}
            <div className="relative flex-shrink-0">
              <div className="w-2.5 h-2.5 rounded-full bg-red-500"></div>
              <div className="absolute inset-0 w-2.5 h-2.5 rounded-full bg-red-500 animate-ping opacity-75"></div>
            </div>
            
            {/* Text */}
            <span className="text-xs sm:text-sm text-red-600 font-semibold">
              Your Active Alert
            </span>
            
            {/* Edit Details button */}
            {onEditDetails && (
              <button
                onClick={onEditDetails}
                className="py-1.5 px-3 bg-white hover:bg-gray-100 text-gray-700 hover:text-gray-900 border border-gray-300 rounded-full text-xs font-medium transition-all duration-200 flex-shrink-0 shadow-sm whitespace-nowrap"
              >
                View Details
              </button>
            )}
            
            {/* View on Map button removed */}
          </div>
        </div>
      </div>
    </>
  )
}

function ActiveReliefBanner({ onView, onEdit, isDetailsOpen, isAnyPanelOpen }) {
  return (
    <div className={`fixed bottom-24 sm:bottom-auto sm:top-4 left-0 right-0 flex justify-center px-3 z-[2000] pointer-events-none transition-all duration-300 ease-in-out ${isAnyPanelOpen ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
      <div className="bg-white/95 backdrop-blur-xl rounded-2xl shadow-2xl animate-slide-in-top pointer-events-auto w-fit border border-purple-100">
        <div className="flex items-center gap-2.5 sm:gap-3 px-4 py-2.5 sm:px-5 sm:py-3">
          {/* Animated pulse indicator */}
          <div className="relative flex-shrink-0">
            <div className="w-2.5 h-2.5 rounded-full bg-purple-500"></div>
            <div className="absolute inset-0 w-2.5 h-2.5 rounded-full bg-purple-500 animate-ping opacity-75"></div>
          </div>

          {/* Text */}
          <span className="text-xs sm:text-sm text-purple-600 font-semibold">
            Your Active Relief Request
          </span>

          {/* Edit button */}
          {onEdit && (
            <button
              onClick={onEdit}
              className="py-1.5 px-3 bg-white hover:bg-gray-100 text-gray-700 hover:text-gray-900 border border-gray-300 rounded-full text-xs font-medium transition-all duration-200 flex-shrink-0 shadow-sm whitespace-nowrap"
            >
              View Details
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
