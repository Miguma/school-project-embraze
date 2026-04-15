import { useState, useEffect, useRef } from 'react'
import { signInWithPopup, signOut, onAuthStateChanged, signInAnonymously } from 'firebase/auth'
import { ref as dbRef, push, set, onValue, update, remove, get } from 'firebase/database'
import { auth, googleProvider, database } from './firebase'
import { requestEmailOtp, verifyEmailOtp, verifyPasswordResetCode } from './cognito'
import { Eye, EyeOff } from 'lucide-react'
import Map from './Map'
import { InputOTP, InputOTPGroup, InputOTPSlot, InputOTPSeparator } from './OtpInput'
import Sidebar from './Sidebar'
import ProfilePanel from './ProfilePanel'
import AlertsPanel from './AlertsPanel'
import AlertDetailsPanel from './AlertDetailsPanel'
import AIChatPanel from './AIChatPanel'
import HelpPanel from './HelpPanel'
import StatisticsPanel from './StatisticsPanel'
import ReliefPanel from './ReliefPanel'
import ReliefFormModal from './ReliefFormModal'
import ReliefRequestDetailsPanel from './ReliefRequestDetailsPanel'
import ClusterPanel from './ClusterPanel'
import SplashScreen from './SplashScreen'
import AuthScreen from './AuthScreen'
import TermsOfService from './TermsOfService'
import PrivacyPolicy from './PrivacyPolicy'
import ProductTour from './ProductTour'
import NameSetupModal from './NameSetupModal'
import { useUser } from './UserContext'
import { useToast, ToastProvider } from './ToastContext'

// Retry a Firebase write with exponential backoff (for poor connections)
const withRetry = async (fn, maxAttempts = 3) => {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn()
    } catch (err) {
      if (attempt === maxAttempts) throw err
      const delay = Math.min(1000 * Math.pow(2, attempt - 1), 8000) // 1s, 2s, 4s...
      await new Promise(resolve => setTimeout(resolve, delay))
    }
  }
}

// Play a short success chime when an alert is resolved
const playResolveSound = () => {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)()
    const notes = [523.25, 659.25, 783.99, 1046.5] // C5, E5, G5, C6
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.type = 'sine'
      osc.frequency.value = freq
      const start = ctx.currentTime + i * 0.13
      gain.gain.setValueAtTime(0.4, start)
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35)
      osc.start(start)
      osc.stop(start + 0.35)
    })
  } catch (e) {
    console.warn('Could not play resolve sound:', e)
  }
}

function AppContent({ onSetMapViewCallback, onSetEditDetailsCallback, onSetCloseDetailsCallback, onDetailsOpenChange, onSetOpenReliefCallback, onSetOpenReliefDetailsCallback, onReliefDetailsOpenChange, onAnyPanelOpenChange, onCurrentUserIdChange, onFirebaseConnectionChange, onLoadingChange, isFirebaseConnected }) {
  const { user, updateUser, formatName } = useUser()
  const { addToast } = useToast()
  const mapRef = useRef(null)
  const [showSplash, setShowSplash] = useState(true)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [isAlertsOpen, setIsAlertsOpen] = useState(false)
  const [alertsInitialFilter, setAlertsInitialFilter] = useState('active') // Control which tab to show in alerts panel
  const [isDetailsOpen, setIsDetailsOpen] = useState(false)
  const [isAIChatOpen, setIsAIChatOpen] = useState(false)
  const [isStatisticsOpen, setIsStatisticsOpen] = useState(false)
  const [isHelpOpen, setIsHelpOpen] = useState(false)
  const [selectedAlert, setSelectedAlert] = useState(null)
  const [alerts, setAlerts] = useState([])
  const [showTerms, setShowTerms] = useState(false)
  const [showPrivacy, setShowPrivacy] = useState(false)
  const [mapTheme, setMapTheme] = useState('positron')
  const [showProductTour, setShowProductTour] = useState(false)
  const [showNameSetup, setShowNameSetup] = useState(false)
  const [pendingCognitoData, setPendingCognitoData] = useState(null)
  const [isOtpFlow, setIsOtpFlow] = useState(false) // Flag to prevent onAuthStateChanged interference
  const isOtpFlowRef = useRef(false) // Stable ref for immediate access in listeners
  const [seenAlertIds, setSeenAlertIds] = useState(() => {
    // Load seen alerts from localStorage
    const saved = localStorage.getItem('seenAlertIds')
    return saved ? JSON.parse(saved) : []
  })
  const [seenReliefIds, setSeenReliefIds] = useState(() => {
    const saved = localStorage.getItem('seenReliefIds')
    return saved ? JSON.parse(saved) : []
  })
  const [currentUserId, setCurrentUserId] = useState(null)
  const currentUserIdRef = useRef(null) // stable ref so listeners don't re-subscribe on userId change
  const reliefRequestsRef = useRef([]) // stable ref for notifications listener
  const alertsRef = useRef([]) // stable ref for notifications listener
  const [aiAutoMessage, setAiAutoMessage] = useState(null)
  const [isReliefOpen, setIsReliefOpen] = useState(false)
  const [showReliefForm, setShowReliefForm] = useState(false)
  const [reliefRequests, setReliefRequests] = useState([])
  const [reliefSupplies, setReliefSupplies] = useState([])
  const [selectedReliefRequest, setSelectedReliefRequest] = useState(null)
  const [isReliefDetailsOpen, setIsReliefDetailsOpen] = useState(false)
  const [_showWelcomeModal, _setShowWelcomeModal] = useState(false)
  const [aiReliefPrefill, setAiReliefPrefill] = useState(null)
  const [clusterPanelOpen, setClusterPanelOpen] = useState(false)
  const [isNavigating, setIsNavigating] = useState(false)
  const [clusterPanelItems, setClusterPanelItems] = useState([])
  const [respondingAlertId, setRespondingAlertId] = useState(null) // track active respond+navigate
  const [weather, setWeather] = useState(null)
  const suppressSirenRef = useRef(false) // suppress siren when responder initiates response
  const audioCtxRef = useRef(null)
  const alertAudioBufferRef = useRef(null)
  const reconnectAttemptRef = useRef(0) // Track reconnection attempts

  // Unlock audio context on first user interaction (required for iOS/Android)
  useEffect(() => {
    const unlock = async () => {
      try {
        if (!audioCtxRef.current) {
          audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)()
        }
        if (audioCtxRef.current.state === 'suspended') {
          await audioCtxRef.current.resume()
        }
        if (!alertAudioBufferRef.current) {
          const res = await fetch('/google-pixel-emergency-sos-sound.mp3')
          const arrayBuffer = await res.arrayBuffer()
          alertAudioBufferRef.current = await audioCtxRef.current.decodeAudioData(arrayBuffer)
        }
      } catch (_) {}
    }
    document.addEventListener('touchstart', unlock, { once: true })
    document.addEventListener('click', unlock, { once: true })
    return () => {
      document.removeEventListener('touchstart', unlock)
      document.removeEventListener('click', unlock)
    }
  }, [])

  // Monitor Firebase connection state
  useEffect(() => {
    if (!isAuthenticated) return
    if (!isAuthenticated) return
    
    const connectedRef = dbRef(database, '.info/connected')
    const unsubscribe = onValue(connectedRef, (snapshot) => {
      const connected = snapshot.val() === true
      if (onFirebaseConnectionChange) {
        onFirebaseConnectionChange(connected)
      }
      if (connected) {
        // Show reconnection toast only if we were previously disconnected
        if (reconnectAttemptRef.current > 0) {
          addToast('Connection restored', 'success')
        }
        reconnectAttemptRef.current = 0
      } else {
        reconnectAttemptRef.current += 1
        if (reconnectAttemptRef.current === 1) {
          addToast('Connection lost. Reconnecting...', 'warning')
        }
      }
    })
    
    return () => unsubscribe()
  }, [isAuthenticated, onFirebaseConnectionChange])
  
  // Notify parent of loading state changes
  useEffect(() => {
    if (onLoadingChange) {
      onLoadingChange(isLoading)
    }
  }, [isLoading, onLoadingChange])
  
  // Preload logo to prevent delay on logout - run immediately
  useEffect(() => {
    // Preload both logos
    const logos = ['/embrazelogo.png', '/Elogo.png']
    logos.forEach(src => {
      const img = new Image()
      img.src = src
    })
  }, [])
  
  // Cognito authentication states
  const [authMode, setAuthMode] = useState('signin') // 'signin', 'signup', 'verify', 'forgot', 'reset', 'emailotp', 'emailotp-verify'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [name, setName] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [phoneError, setPhoneError] = useState('')
  const [verificationCode, setVerificationCode] = useState('')
  const otpCognitoUserRef = useRef(null)
  const isReturningOtpUserRef = useRef(false) // Track if user is returning (already confirmed)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isGoogleSigningIn, setIsGoogleSigningIn] = useState(false)
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState('')
  const [resendCooldown, setResendCooldown] = useState(0)
  const [resetCode, setResetCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [passwordStrength, setPasswordStrength] = useState({ score: 0, feedback: '' })
  const [emailError, setEmailError] = useState('')
  const [nameError, setNameError] = useState('')
  const [emailSuggestion, setEmailSuggestion] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  // Save seen alerts to localStorage whenever it changes
  useEffect(() => {
    // Clear old bloated alerts key if it exists
    try { localStorage.removeItem('alerts') } catch (_) {}
    try { localStorage.setItem('seenAlertIds', JSON.stringify(seenAlertIds)) } catch (_) {}
  }, [seenAlertIds])

  // Save seen relief requests to localStorage whenever it changes
  useEffect(() => {
    try { localStorage.setItem('seenReliefIds', JSON.stringify(seenReliefIds)) } catch (_) {}
  }, [seenReliefIds])

  // Notify parent when any panel open state changes (for banner hide/show)
  useEffect(() => {
    if (onAnyPanelOpenChange) {
      const anyOpen = isProfileOpen || isAlertsOpen || isDetailsOpen || isAIChatOpen || isStatisticsOpen || isHelpOpen || isReliefOpen || isReliefDetailsOpen || clusterPanelOpen
      onAnyPanelOpenChange(anyOpen)
    }
  }, [isProfileOpen, isAlertsOpen, isDetailsOpen, isAIChatOpen, isStatisticsOpen, isHelpOpen, isReliefOpen, isReliefDetailsOpen, clusterPanelOpen])

  // Keep currentUserIdRef in sync so listeners can read latest value without re-subscribing
  useEffect(() => {
    currentUserIdRef.current = currentUserId
  }, [currentUserId])

  useEffect(() => { reliefRequestsRef.current = reliefRequests }, [reliefRequests])
  useEffect(() => { alertsRef.current = alerts }, [alerts])

  // Notify parent when currentUserId changes
  useEffect(() => {
    console.log('ðŸ”„ AppContent: currentUserId changed to:', currentUserId)
    if (onCurrentUserIdChange) {
      onCurrentUserIdChange(currentUserId)
    }
  }, [currentUserId, onCurrentUserIdChange])

  // Set up map view callback for banner
  useEffect(() => {
    if (onSetMapViewCallback && mapRef.current) {
      onSetMapViewCallback(() => {
        if (mapRef.current && mapRef.current.flyToUserMarker) {
          mapRef.current.flyToUserMarker()
        }
      })
    }
  }, [onSetMapViewCallback, mapRef.current])

  // Register open-relief callback for banner
  useEffect(() => {
    if (onSetOpenReliefCallback) {
      onSetOpenReliefCallback(() => {
        setIsReliefOpen(true)
      })
    }
  }, [onSetOpenReliefCallback])

  // Register open-relief-details callback for banner
  useEffect(() => {
    if (onSetOpenReliefDetailsCallback) {
      onSetOpenReliefDetailsCallback(() => {
        const myRequest = reliefRequests.find(r =>
          r.userId === currentUserId && r.status !== 'cancelled' && r.status !== 'fulfilled'
        )
        if (myRequest) {
          setSelectedReliefRequest(myRequest)
          setIsReliefOpen(false)
          setIsReliefDetailsOpen(prev => {
            const next = !prev
            if (onReliefDetailsOpenChange) onReliefDetailsOpenChange(next)
            return next
          })
        }
      })
    }
  }, [onSetOpenReliefDetailsCallback, reliefRequests, currentUserId])

  // Set up edit details callback for banner
  useEffect(() => {
    if (onSetEditDetailsCallback) {
      onSetEditDetailsCallback(() => {
        // Find the user's active alert
        const userAlert = alerts.find(alert => 
          alert.name === user.name && !alert.resolved
        )
        
        if (userAlert) {
          // Close all sidebar panels first
          setIsProfileOpen(false)
          setIsAlertsOpen(false)
          setIsAIChatOpen(false)
          setIsStatisticsOpen(false)
          setIsHelpOpen(false)
          setIsReliefOpen(false)
          setIsReliefDetailsOpen(false)
          // Open the alert details panel
          setSelectedAlert(userAlert)
          setIsDetailsOpen(true)
          if (onDetailsOpenChange) onDetailsOpenChange(true)
        }
      })
    }
  }, [onSetEditDetailsCallback, alerts, user.name, onDetailsOpenChange])

  // Set up close details callback for banner
  useEffect(() => {
    if (onSetCloseDetailsCallback) {
      onSetCloseDetailsCallback(() => {
        setIsDetailsOpen(false)
        if (onDetailsOpenChange) onDetailsOpenChange(false)
      })
    }
  }, [onSetCloseDetailsCallback, onDetailsOpenChange])

  // Listen to Firebase auth state changes and check Cognito session
  useEffect(() => {
    const startTime = Date.now()
    const minLoadingTime = 500 // Reduced from 800ms to 500ms for faster load
    
    // Check Cognito session first
    const checkCognitoSession = async () => {
      try {
        const cognitoUser = getCurrentUser()
        if (cognitoUser) {
          const attributes = await getUserAttributes()
          const userName = attributes.find(attr => attr.Name === 'name')?.Value || 'User'
          const userEmail = attributes.find(attr => attr.Name === 'email')?.Value || ''
          const rawPhone = attributes.find(attr => attr.Name === 'phone_number')?.Value || ''
          const userPhone = rawPhone.startsWith('+63') ? '0' + rawPhone.slice(3) : rawPhone

          updateUser({
            name: formatName(userName),
            email: userEmail,
            phone: userPhone,
            location: user.location || 'Cebu, Philippines',
            photoURL: null
          })

          setCurrentUserId(cognitoUser.username)
          setIsAuthenticated(true)
          
          // Welcome back toast on session restore (once per browser session)
          if (!sessionStorage.getItem('embraze_welcomed')) {
            sessionStorage.setItem('embraze_welcomed', '1')
            const firstName = formatName(attributes.find(attr => attr.Name === 'name')?.Value || 'User').split(' ')[0]
            addToast(`Welcome back, ${firstName}!`, 'success')
          }
          
          // Ensure minimum loading time
          const elapsedTime = Date.now() - startTime
          const remainingTime = Math.max(0, minLoadingTime - elapsedTime)
          setTimeout(() => setIsLoading(false), remainingTime)
          
          return true
        }
      } catch (_) {
        console.log('No Cognito session found')
      }
      return false
    }

    // Check Cognito first, then Firebase
    checkCognitoSession().then(async hasCognitoSession => {
      if (hasCognitoSession) {
        const cognitoUser = getCurrentUser()
        
        // Sign in to Firebase anonymously to enable database access for Cognito users
        // IMPORTANT: We use anonymous auth just for database access, but we use Cognito username as the actual userId
        try {
          // Check if already signed in to Firebase
          if (!auth.currentUser) {
            await signInAnonymously(auth)
            console.log('âœ… Firebase anonymous auth successful for Cognito user')
          } else {
            console.log('âœ… Already signed in to Firebase')
          }
        } catch (error) {
          console.error('âŒ Firebase anonymous auth failed:', error)
          // Continue anyway - we'll use Cognito username for all operations
        }
        
        // Save Cognito user to Firebase (non-blocking)
        if (cognitoUser) {
          getUserAttributes().then(attributes => {
            const userName = attributes.find(attr => attr.Name === 'name')?.Value || 'User'
            const userEmail = attributes.find(attr => attr.Name === 'email')?.Value || ''
            const rawPhone = attributes.find(attr => attr.Name === 'phone_number')?.Value || ''
            const userPhone = rawPhone.startsWith('+63') ? '0' + rawPhone.slice(3) : rawPhone

            // Use Cognito username as the key (not Firebase UID)
            const userRef = dbRef(database, `users/${cognitoUser.username}`)
            set(userRef, {
              name: formatName(userName),
              email: userEmail,
              phone: userPhone,
              location: user.location || 'Cebu, Philippines',
              photoURL: null,
              authProvider: 'cognito',
              cognitoUsername: cognitoUser.username, // Store Cognito username
              lastLogin: Date.now()
            }).catch((error) => {
              console.error('âŒ Failed to save user to Firebase:', error)
            })
          }).catch(() => {})
        }
        return
      }

      // If no Cognito session, check Firebase
      const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
        // Skip this listener if we're in OTP flow (name setup modal will handle auth)
        if (isOtpFlowRef.current) {
          console.log('⏭️ Skipping onAuthStateChanged - OTP flow in progress (ref check)')
          return
        }
        
        if (firebaseUser) {
          // User is signed in with Google
          console.log('👤 onAuthStateChanged - Firebase user detected:', firebaseUser.uid)
          setCurrentUserId(firebaseUser.uid)
          
          // Load existing user data from Firebase first
          const userRef = dbRef(database, `users/${firebaseUser.uid}`)
          const snapshot = await get(userRef)
          const existingData = snapshot.val()
          
          const formattedName = formatName(firebaseUser.displayName || 'User')
          const userData = {
            name: existingData?.name || formattedName,
            email: firebaseUser.email || '',
            phone: existingData?.phone || '',
            location: existingData?.location || 'Cebu, Philippines',
            photoURL: firebaseUser.photoURL || null,
            avatarUrl: existingData?.avatarUrl || ''
          }
          updateUser(userData)
          setIsAuthenticated(true)
          
          // Show welcome toast â€” new user if no existing data in Firebase
          if (!sessionStorage.getItem('embraze_welcomed')) {
            sessionStorage.setItem('embraze_welcomed', '1')
            const firstName = (existingData?.name || formattedName).split(' ')[0]
            if (!existingData) {
              addToast(`Welcome, ${firstName}!`, 'success')
              // Show product tour for first-time users
              setTimeout(() => setShowProductTour(true), 1000)
            } else if (!existingData.tourCompleted) {
              // Returning user who hasn't completed tour
              addToast(`Welcome back, ${firstName}!`, 'success')
              setTimeout(() => setShowProductTour(true), 1000)
            } else {
              addToast(`Welcome back, ${firstName}!`, 'success')
            }
          }
          
          // Update Firebase with latest data (non-blocking)
          set(userRef, {
            ...userData,
            authProvider: 'google',
            lastLogin: Date.now()
          }).catch(() => {})
        } else {
          // User is signed out
          setCurrentUserId(null)
          setIsAuthenticated(false)
        }
        
        // Ensure minimum loading time
        const elapsedTime = Date.now() - startTime
        const remainingTime = Math.max(0, minLoadingTime - elapsedTime)
        setTimeout(() => setIsLoading(false), remainingTime)
      })

      return () => unsubscribe()
    })
  }, [])

  // Listen to alerts from Firebase in real-time
  useEffect(() => {
    if (!isAuthenticated) return

    console.log('ðŸ”„ Setting up alerts listener for userId:', currentUserId)
    
    const alertsRef = dbRef(database, 'alerts')
    const unsubscribe = onValue(alertsRef, (snapshot) => {
      const receiveTime = Date.now()
      console.log('ðŸ“¥ Alerts snapshot received at:', new Date(receiveTime).toISOString())
      
      const data = snapshot.val()
      if (data) {
        // Convert object to array and sort by timestamp (newest first)
        const alertsArray = Object.entries(data).map(([id, alert]) => ({
          ...alert,
          id
        })).sort((a, b) => b.timestamp - a.timestamp)
        
        console.log('ðŸ“Š Alerts received:', alertsArray.length, 'total')
        console.log('ðŸ“Š My userId:', currentUserId)
        console.log('ðŸ“Š Alert userIds:', alertsArray.map(a => ({ id: a.id, userId: a.userId, resolved: a.resolved })))
        
        // Check for new alerts from other users using functional updater to avoid stale closure
        setAlerts(prev => {
          const TWO_MINUTES = 2 * 60 * 1000
          const now = Date.now()
          
          console.log('ðŸ“Š Previous alerts count:', prev.length)
          console.log('ðŸ“Š New alerts count:', alertsArray.length)
          
          if (prev.length > 0) {
            // Real-time new alerts while logged in â€” use userId to identify own alerts (not name)
            const newAlerts = alertsArray.filter(alert => 
              alert.userId !== currentUserIdRef.current &&
              !prev.some(existingAlert => existingAlert.id === alert.id)
            )
            
            console.log('ðŸ†• New alerts detected:', newAlerts.length)
            
            if (newAlerts.length > 0 && !suppressSirenRef.current) {
              console.log('ðŸ”” Playing notification for new alerts')
              playNotificationSound()
              addToast(`${newAlerts.length} new alert${newAlerts.length > 1 ? 's' : ''} received`, 'info')
            }
          } else {
            // On login â€” only notify for alerts created within the last 2 minutes
            const recentAlerts = alertsArray.filter(alert =>
              alert.userId !== currentUserIdRef.current &&
              !alert.resolved &&
              alert.createdAt && (now - alert.createdAt) <= TWO_MINUTES
            )
            
            console.log('ðŸ†• Recent alerts on login:', recentAlerts.length)
            
            if (recentAlerts.length > 0 && !suppressSirenRef.current) {
              console.log('ðŸ”” Playing notification for recent alerts')
              playNotificationSound()
              addToast(`${recentAlerts.length} active alert${recentAlerts.length > 1 ? 's' : ''} nearby`, 'info')
            }
          }
          return alertsArray
        })
      } else {
        console.log('ðŸ“Š No alerts in database')
        setAlerts([])
      }
    }, (error) => {
      // Error callback for connection issues
      console.error('âŒ Firebase alerts listener error:', error)
      console.error('âŒ Error code:', error.code)
      console.error('âŒ Error message:', error.message)
      
      if (error.code === 'PERMISSION_DENIED') {
        addToast('Database access denied. Refresh.', 'error')
      } else {
        addToast('Connection issue. Retrying...', 'warning')
      }
      
      if (onFirebaseConnectionChange) {
        onFirebaseConnectionChange(false)
      }
    })

    return () => {
      console.log('ðŸ”Œ Unsubscribing from alerts listener')
      unsubscribe()
    }
  }, [isAuthenticated])

  // Keep selectedAlert in sync with alerts updates
  useEffect(() => {
    if (selectedAlert && alerts.length > 0) {
      const updated = alerts.find(a => a.id === selectedAlert.id)
      if (updated) {
        setSelectedAlert(updated)
        // If the alert was resolved by someone else, close the panel
        if (updated.resolved && !selectedAlert.resolved) {
          setIsDetailsOpen(false)
          addToast('Alert resolved', 'info')
        }
      } else {
        // Alert was removed
        setSelectedAlert(null)
        setIsDetailsOpen(false)
      }
    }
  }, [alerts])

  // Listen for incoming responder notifications (for alert owner)
  useEffect(() => {
    if (!isAuthenticated || !currentUserId) return

    const notifRef = dbRef(database, `notifications/${currentUserId}`)
    const unsubscribe = onValue(notifRef, (snapshot) => {
      const data = snapshot.val()
      if (!data) return

      // Find unread notifications
      const unread = Object.entries(data).filter(([, notif]) => !notif.read)
      if (unread.length > 0) {
        // Validate notifications before showing them
        const validUnread = []
        unread.forEach(([id, notif]) => {
          // For relief help notifications, verify the helper is still in fulfillers
          if (notif.type === 'relief_help' && notif.requestId) {
            const request = reliefRequestsRef.current.find(r => r.id === notif.requestId)
            // Only show if request exists and has fulfillers
            if (request && request.fulfillers && Object.keys(request.fulfillers).length > 0) {
              validUnread.push([id, notif])
            } else {
              // Mark as read since it's no longer valid
              update(dbRef(database, `notifications/${currentUserId}/${id}`), { read: true })
            }
          } 
          // For alert responder notifications, verify the responder is still in responders list
          else if (notif.type === 'responder' && notif.alertId) {
            const alert = alertsRef.current.find(a => a.id === notif.alertId)
            // Only show if alert exists and has responders
            if (alert && alert.responders && Object.keys(alert.responders).length > 0) {
              validUnread.push([id, notif])
            } else {
              // Mark as read since it's no longer valid
              update(dbRef(database, `notifications/${currentUserId}/${id}`), { read: true })
            }
          } 
          else {
            // Non-relief/responder notifications are always valid
            validUnread.push([id, notif])
          }
        })

        if (validUnread.length > 0) {
          // 'responder' type = someone is coming to help â†’ soft chime
          // 'alert' type or alertId without type = new alert â†’ siren
          const hasEmergencyNotif = validUnread.some(([, notif]) => notif.type === 'alert' || (!notif.type && !!notif.alertId))
          const hasSoftNotif = validUnread.some(([, notif]) => notif.type === 'responder' || notif.type === 'relief_help' || !!notif.requestId)
          if (hasEmergencyNotif && !suppressSirenRef.current) playNotificationSound()
          if (hasSoftNotif && !hasEmergencyNotif) playAlertCreatedSound()
          validUnread.forEach(([id, notif]) => {
            addToast(notif.message, 'info')
            update(dbRef(database, `notifications/${currentUserId}/${id}`), { read: true })
          })
        }
      }
    })

    return () => unsubscribe()
  }, [isAuthenticated, currentUserId])

  // Listen to relief requests in real-time
  useEffect(() => {
    if (!isAuthenticated) return
    const ref = dbRef(database, 'reliefRequests')
    const unsubscribe = onValue(ref, (snapshot) => {
      const data = snapshot.val()
      if (data) {
        const arr = Object.entries(data)
          .map(([id, r]) => ({ ...r, id }))
          .filter(r => r.status !== 'cancelled' && r.status !== 'fulfilled')
          .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))

        // Detect new requests from other users
        setReliefRequests(prev => {
          if (prev.length > 0) {
            const newRequests = arr.filter(r =>
              r.userId !== currentUserIdRef.current &&
              !prev.some(existing => existing.id === r.id)
            )
            if (newRequests.length > 0) {
              playAlertCreatedSound()
              addToast(`${newRequests.length} new relief request${newRequests.length > 1 ? 's' : ''}`, 'info')
            }
          }
          return arr
        })
      } else {
        setReliefRequests([])
      }
    })
    return () => unsubscribe()
  }, [isAuthenticated])

  // Keep selectedReliefRequest in sync with reliefRequests updates
  useEffect(() => {
    if (selectedReliefRequest && reliefRequests.length > 0) {
      const updated = reliefRequests.find(r => r.id === selectedReliefRequest.id)
      if (updated) {
        setSelectedReliefRequest(updated)
      } else {
        // Request was removed (cancelled or fulfilled)
        setSelectedReliefRequest(null)
        setIsReliefDetailsOpen(false)
      }
    }
  }, [reliefRequests, selectedReliefRequest])

  // Listen to fulfilled supplies (transparency)
  useEffect(() => {
    if (!isAuthenticated) return
    const ref = dbRef(database, 'reliefSupplies')
    const unsubscribe = onValue(ref, (snapshot) => {
      const data = snapshot.val()
      if (data) {
        setReliefSupplies(Object.values(data))
      } else {
        setReliefSupplies([])
      }
    })
    return () => unsubscribe()
  }, [isAuthenticated])

  // Clean up stale markers on login â€” remove any marker with no matching active alert
  useEffect(() => {
    if (!isAuthenticated || alerts.length === 0) return
    const markersRef = dbRef(database, 'markers')
    get(markersRef).then(snapshot => {
      const data = snapshot.val()
      if (!data) return
      Object.entries(data).forEach(([userId, markerData]) => {
        if (!markerData.sosActive) {
          // No active SOS â€” safe to remove
          remove(dbRef(database, `markers/${userId}`)).catch(() => {})
          return
        }
        // Has sosActive â€” check if there's a matching unresolved alert
        const hasAlert = alerts.some(a => a.userId === userId && !a.resolved)
        if (!hasAlert) {
          console.log('ðŸ—‘ï¸ Removing stale marker for user:', userId)
          remove(dbRef(database, `markers/${userId}`)).catch(() => {})
        }
      })
    }).catch(() => {})
  }, [isAuthenticated, alerts])

  // Auto-resolve alerts after 2 hours (timed out)
  useEffect(() => {
    if (!isAuthenticated || alerts.length === 0) return

    const checkAlerts = () => {
      const now = Date.now()
      const twoHoursInMs = 2 * 60 * 60 * 1000
      const fourHoursInMs = 4 * 60 * 60 * 1000

      alerts.forEach(alert => {
        if (!alert.createdAt) return

        const timeSinceCreated = now - alert.createdAt

        if (timeSinceCreated >= fourHoursInMs) {
          const statisticsRef = dbRef(database, `statistics/${alert.id}`)
          set(statisticsRef, {
            ...alert,
            expiredAt: now,
            autoExpired: true
          }).then(() => {
            const alertRef = dbRef(database, `alerts/${alert.id}`)
            remove(alertRef).catch(error => {
              console.error('Error removing expired alert:', error)
            })
          }).catch(error => {
            console.error('Error moving alert to statistics:', error)
          })

          if (alert.userId) {
            const markerRef = dbRef(database, `markers/${alert.userId}`)
            remove(markerRef).catch(error => {
              console.error('Error removing marker:', error)
            })
          }

          return
        }

        if (!alert.resolved && timeSinceCreated >= twoHoursInMs) {
          const alertRef = dbRef(database, `alerts/${alert.id}`)
          update(alertRef, {
            resolved: true,
            resolvedAt: now,
            resolvedBy: 'System (Timed Out)',
            timedOut: true,
            notes: alert.notes ? `${alert.notes}\n\n[Auto-resolved after 2 hours]` : '[Auto-resolved after 2 hours]'
          }).catch(error => {
            console.error('Error auto-resolving alert:', error)
          })

          if (alert.userId) {
            const markerRef = dbRef(database, `markers/${alert.userId}`)
            update(markerRef, {
              sosActive: false,
              resolved: false,
              timestamp: Date.now()
            }).catch(error => {
              console.error('Error updating marker:', error)
            })
          }
        }
      })
    }

    // Run immediately on load to catch alerts that expired while app was closed
    checkAlerts()

    const checkInterval = setInterval(checkAlerts, 60000)
    return () => clearInterval(checkInterval)
  }, [isAuthenticated, alerts])

  // Play notification sound (for other users' alerts)
  const playNotificationSound = () => {
    try {
      // Use pre-loaded AudioBuffer if available (works on mobile after user interaction)
      if (audioCtxRef.current && alertAudioBufferRef.current) {
        if (audioCtxRef.current.state === 'suspended') {
          audioCtxRef.current.resume().then(() => {
            const source = audioCtxRef.current.createBufferSource()
            source.buffer = alertAudioBufferRef.current
            source.connect(audioCtxRef.current.destination)
            source.start(0)
          })
        } else {
          const source = audioCtxRef.current.createBufferSource()
          source.buffer = alertAudioBufferRef.current
          source.connect(audioCtxRef.current.destination)
          source.start(0)
        }
        return
      }
      // Fallback for desktop
      const audio = new Audio('/google-pixel-emergency-sos-sound.mp3')
      audio.volume = 0.7
      audio.play().catch(() => {})
    } catch (_) {}
  }

  // Play alert created sound (for user's own alerts)
  const playAlertCreatedSound = () => {
    try {
      const audioContext = new (window.AudioContext || window.webkitAudioContext)()
      
      // Create oscillator for a success notification tone
      const oscillator = audioContext.createOscillator()
      const gainNode = audioContext.createGain()
      
      oscillator.connect(gainNode)
      gainNode.connect(audioContext.destination)
      
      // Set frequency for a pleasant success sound (C-E-G chord progression)
      oscillator.frequency.setValueAtTime(523.25, audioContext.currentTime) // C note
      oscillator.frequency.setValueAtTime(659.25, audioContext.currentTime + 0.1) // E note
      oscillator.frequency.setValueAtTime(783.99, audioContext.currentTime + 0.2) // G note
      
      // Set volume envelope
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.4)
      
      // Play the sound
      oscillator.start(audioContext.currentTime)
      oscillator.stop(audioContext.currentTime + 0.4)
    } catch (error) {
      console.error('Error playing alert created sound:', error)
    }
  }

  // Calculate unread count (active alerts from other users that haven't been seen)
  const unreadCount = alerts.filter(alert => 
    !alert.resolved &&
    alert.userId !== currentUserId && 
    !seenAlertIds.includes(alert.id)
  ).length

  // Calculate unread relief count (requests from other users that haven't been seen)
  const unreadReliefCount = reliefRequests.filter(r =>
    r.userId !== currentUserId && !seenReliefIds.includes(r.id)
  ).length

  const handleSignIn = async () => {
    setIsGoogleSigningIn(true)
    try {
      await signInWithPopup(auth, googleProvider)
      // Show loading state while Firebase initializes
      setIsLoading(true)
      setTimeout(() => {
        setIsLoading(false)
        setIsGoogleSigningIn(false)
      }, 800)
      // onAuthStateChanged will handle the rest
    } catch (error) {
      console.error('Error signing in:', error)
      addToast('Sign in failed', 'error')
      setIsGoogleSigningIn(false)
      setIsLoading(false)
    }
  }

  // Cognito Sign Up
  const handleCognitoSignUp = async (e) => {
    e.preventDefault()
    
    if (!name || !email || !password || !confirmPassword || !phoneNumber) {
      addToast('All fields required', 'error')
      return
    }

    const trimmedName = name.trim()
    if (trimmedName.length < 2 || trimmedName.length > 50) {
      addToast('Name: 2-50 characters', 'error'); return
    }
    if (!/^[a-zA-Z\s]+$/.test(trimmedName)) {
      addToast('Name: letters and spaces only', 'error'); return
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email.trim())) {
      addToast('Invalid email address', 'error'); return
    }

    // Phone validation â€” accept PH format 09XXXXXXXXX, convert to E.164
    const cleanPhone = phoneNumber.trim()
    if (!/^09\d{9}$/.test(cleanPhone)) {
      addToast('Enter a valid PH number (09XXXXXXXXX)', 'error'); return
    }
    const e164Phone = '+63' + cleanPhone.slice(1)

    if (password !== confirmPassword) {
      addToast('Passwords don\'t match', 'error'); return
    }
    if (password.length < 8) { addToast('Password: min 8 characters', 'error'); return }
    if (password.length > 128) { addToast('Password: max 128 characters', 'error'); return }
    if (!/[A-Z]/.test(password)) { addToast('Password needs uppercase', 'error'); return }
    if (!/[a-z]/.test(password)) { addToast('Password needs lowercase', 'error'); return }
    if (!/[0-9]/.test(password)) { addToast('Password needs a number', 'error'); return }
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) { addToast('Password needs special char', 'error'); return }

    setIsSubmitting(true)
    try {
      await signUpUser(email.trim(), password, trimmedName, e164Phone)
      setPendingVerificationEmail(email.trim())
      localStorage.setItem('embraze_new_user', email.trim())
      setAuthMode('verify')
      addToast('Account created! Check email', 'success')
    } catch (error) {
      console.error('Sign up error:', error)
      if (error.code === 'UsernameExistsException') {
        addToast('Email already exists', 'error')
      } else if (error.code === 'InvalidPasswordException') {
        addToast('Password too weak', 'error')
      } else if (error.code === 'InvalidParameterException') {
        addToast('Invalid input â€” check phone format', 'error')
      } else {
        addToast(error.message || 'Sign up failed', 'error')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  // Forgot Password â€” send reset code
  const handleForgotPassword = async (e) => {
    e.preventDefault()
    if (!email) { addToast('Enter your email', 'error'); return }
    setIsSubmitting(true)
    try {
      await forgotPassword(email)
      addToast('Reset code sent to email', 'success')
      setAuthMode('reset')
    } catch (error) {
      if (error.code === 'UserNotFoundException') {
        addToast('No account found. Try Google sign in.', 'error')
      } else if (error.code === 'LimitExceededException') {
        addToast('Too many attempts. Try later.', 'error')
      } else {
        addToast(error.message || 'Failed to send reset code.', 'error')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  // Reset Password â€” confirm with code + new password
  const handleResetPassword = async (e) => {
    e.preventDefault()
    if (!resetCode || !newPassword) { addToast('Fill in all fields', 'error'); return }
    if (newPassword.length < 8) { addToast('Password: min 8 characters', 'error'); return }
    setIsSubmitting(true)
    try {
      await confirmForgotPassword(email, resetCode.trim(), newPassword)
      addToast('Password reset successfully', 'success')
      setAuthMode('signin')
      setResetCode('')
      setNewPassword('')
      setEmail('')
    } catch (error) {
      if (error.code === 'CodeMismatchException') {
        addToast('Invalid reset code', 'error')
      } else if (error.code === 'ExpiredCodeException') {
        addToast('Reset code expired. Request a new one.', 'error')
      } else {
        addToast(error.message || 'Password reset failed.', 'error')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  // Cognito Sign In
  const handleCognitoSignIn = async (e) => {    e.preventDefault()
    
    // Validation - Check all fields
    if (!email || !password) {
      addToast('Enter email and password', 'error')
      return
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email.trim())) {
      addToast('Invalid email address', 'error')
      return
    }

    // Password length check (basic)
    if (password.length < 8) {
      addToast('Password: min 8 characters', 'error')
      return
    }

    setIsSubmitting(true)
    try {
      // Proceed with sign in
      const result = await signInUser(email.trim(), password)
      
      // Sign in to Firebase anonymously to enable database access
      await signInAnonymously(auth)
      console.log('Firebase anonymous auth successful')
      
      // Get user attributes
      const attributes = await getUserAttributes()
      const userName = attributes.find(attr => attr.Name === 'name')?.Value || 'User'
      const userEmail = attributes.find(attr => attr.Name === 'email')?.Value || email
      const rawPhone = attributes.find(attr => attr.Name === 'phone_number')?.Value || ''
      const userPhone = rawPhone.startsWith('+63') ? '0' + rawPhone.slice(3) : rawPhone

      const formattedName = formatName(userName)
      const userData = {
        name: formattedName,
        email: userEmail,
        phone: userPhone,
        location: user.location || 'Cebu, Philippines',
        photoURL: null
      }

      // Update user context
      updateUser(userData)

      // Save user data to Firebase (now with Firebase auth)
      const userId = result.user.username
      const userRef = dbRef(database, `users/${userId}`)
      set(userRef, {
        ...userData,
        authProvider: 'cognito',
        lastLogin: Date.now()
      }).catch(error => {
        console.error('Error saving to Firebase:', error)
      })

      setCurrentUserId(userId)
      setIsAuthenticated(true)
      const firstName = formattedName.split(' ')[0]
      const isNewUser = localStorage.getItem('embraze_new_user') === email.trim()
      if (isNewUser) {
        localStorage.removeItem('embraze_new_user')
        addToast(`Welcome, ${firstName}!`, 'success')
        // Show product tour for first-time users
        setTimeout(() => setShowProductTour(true), 1500)
      } else {
        addToast(`Welcome back, ${firstName}!`, 'success')
      }
      
      // Show loading state while Firebase initializes
      setIsLoading(true)
      setTimeout(() => setIsLoading(false), 800)
    } catch (error) {
      console.error('Sign in error:', error.code, error.message)
      setIsLoading(false) // Stop loading on error
      if (error.code === 'UserNotConfirmedException') {
        setPendingVerificationEmail(email.trim())
        setAuthMode('verify')
        addToast('Email not verified. Check inbox', 'info')
      } else if (error.code === 'NotAuthorizedException') {
        addToast('Incorrect email or password', 'error')
      } else if (error.code === 'UserNotFoundException') {
        addToast('No account found. Sign up first', 'error')
      } else if (error.code === 'TooManyRequestsException') {
        addToast('Too many attempts. Try later', 'error')
      } else {
        addToast('Sign in failed: ' + (error.code || error.message), 'error')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  // Verify Email
  const handleVerifyEmail = async (e) => {
    e.preventDefault()
    
    // Validation
    if (!verificationCode) {
      addToast('Enter the verification code', 'error')
      return
    }

    // Remove spaces and validate format
    const cleanCode = verificationCode.trim().replace(/\s/g, '')
    
    // Code format validation (6 digits)
    if (!/^\d{6}$/.test(cleanCode)) {
      addToast('Verification code must be 6 digits', 'error')
      return
    }

    setIsSubmitting(true)
    try {
      await verifyEmail(pendingVerificationEmail, cleanCode)
      addToast('Email verified! You can sign in.', 'success')
      setAuthMode('signin')
      // Clear form fields after verification
      setEmail('')
      setPassword('')
      setName('')
      setVerificationCode('')
      setConfirmPassword('')
    } catch (error) {
      console.error('Verification error:', error)
      if (error.code === 'CodeMismatchException') {
        addToast('Invalid verification code', 'error')
      } else if (error.code === 'ExpiredCodeException') {
        addToast('Verification code expired', 'error')
      } else if (error.code === 'LimitExceededException') {
        addToast('Too many attempts. Wait a moment.', 'error')
      } else {
        addToast(error.message || 'Verification failed. Please try again.', 'error')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  // Resend Verification Code
  const handleResendCode = async () => {
    if (resendCooldown > 0) {
      addToast(`Wait ${resendCooldown}s before resending`, 'info')
      return
    }

    try {
      await resendVerificationCode(pendingVerificationEmail)
      addToast('Verification code resent!', 'success')
      
      // Start 60 second cooldown
      setResendCooldown(60)
    } catch (error) {
      console.error('Resend error:', error)
      addToast(error.message || 'Failed to resend code', 'error')
    }
  }

  // Email OTP — Step 1: initiate CUSTOM_AUTH, Lambda emails the code
  const handleRequestEmailOtp = async (e) => {
    e.preventDefault()
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!email || !emailRegex.test(email.trim())) {
      addToast('Enter a valid email address', 'error')
      return
    }
    setIsSubmitting(true)
    try {
      const result = await requestEmailOtp(email.trim())
      console.log('📧 requestEmailOtp result:', result)
      
      const { cognitoUser, alreadyConfirmed, isNewUser, needsPasswordReset } = result
      
      if (alreadyConfirmed) {
        // Returning user - code sent via forgot password flow
        otpCognitoUserRef.current = cognitoUser
        isReturningOtpUserRef.current = true
        console.log('🔄 Returning OTP user - isReturningOtpUserRef.current set to:', isReturningOtpUserRef.current)
        addToast('Verification code sent to your email', 'success')
        setVerificationCode('')
        setAuthMode('emailotp-verify')
        setIsSubmitting(false)
        return
      }
      
      otpCognitoUserRef.current = cognitoUser
      isReturningOtpUserRef.current = false
      console.log('🆕 New OTP user - isReturningOtpUserRef.current set to:', isReturningOtpUserRef.current)
      addToast('Verification code sent to your email', 'success')
      setVerificationCode('')
      setAuthMode('emailotp-verify')
    } catch (error) {
      if (error.code === 'UserNotFoundException') {
        addToast('No account found with that email', 'error')
      } else if (error.code === 'LimitExceededException') {
        addToast('Too many attempts. Try later.', 'error')
      } else {
        addToast(error.message || 'Failed to send code', 'error')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  // Email OTP — Step 2: verify code via CUSTOM_AUTH challenge
  const handleVerifyEmailOtp = async (e) => {
    e.preventDefault()
    const cleanCode = verificationCode.trim().replace(/\s/g, '')
    if (!cleanCode) { addToast('Enter the verification code', 'error'); return }
    if (!otpCognitoUserRef.current) { addToast('Session expired. Request a new code.', 'error'); setAuthMode('emailotp'); return }
    setIsSubmitting(true)
    try {
      const isReturningUser = isReturningOtpUserRef.current
      let result
      
      console.log('🔍 Verifying OTP code - isReturningUser:', isReturningUser)
      
      if (isReturningUser) {
        // Returning user - use password reset flow
        const tempPassword = `Embraze#${Date.now()}!`
        console.log('🔄 Using password reset verification for returning user')
        result = await verifyPasswordResetCode(otpCognitoUserRef.current, cleanCode, tempPassword)
      } else {
        // New user - use confirmation flow
        console.log('🆕 Using confirmation verification for new user')
        result = await verifyEmailOtp(otpCognitoUserRef.current, cleanCode)
      }
      
      const userEmail = email.trim()
      // Use the userId from result (Cognito sub or sanitized email)
      const userId = result.userId || result.user.username.replace(/[.#$[\]]/g, '_')
      
      console.log('🔍 OTP verification - userId:', userId, 'email:', userEmail, 'isReturningUser:', isReturningUser)
      
      // CRITICAL: Sign in to Firebase FIRST before checking database (Firebase rules require auth)
      // Set OTP flow flag BEFORE signInAnonymously to prevent onAuthStateChanged interference
      isOtpFlowRef.current = true
      setIsOtpFlow(true)
      console.log('🚦 Set isOtpFlowRef.current = true to block onAuthStateChanged')
      
      // Sign in anonymously - onAuthStateChanged will be blocked
      await signInAnonymously(auth)
      console.log('✅ signInAnonymously completed, now checking Firebase for existing user data')
      
      // NOW check if user already exists in Firebase (after authentication)
      const userRef = dbRef(database, `users/${userId}`)
      const snapshot = await get(userRef)
      const existingData = snapshot.val()
      
      console.log('🔍 OTP verification - checking user data:', { userId, existingData })
      
      if (existingData && existingData.name && existingData.name !== userEmail.split('@')[0]) {
        // Returning user with a proper name - log in directly
        console.log('✅ Returning user with proper name, logging in directly')
        
        // Clear OTP flow flag since we're not showing name setup modal
        isOtpFlowRef.current = false
        setIsOtpFlow(false)
        
        const userData = {
          name: existingData.name,
          email: userEmail,
          phone: existingData.phone || '',
          location: existingData.location || 'Cebu, Philippines',
          photoURL: existingData.photoURL || null,
          avatarUrl: existingData.avatarUrl || ''
        }
        updateUser(userData)
        
        set(userRef, {
          ...userData,
          authProvider: 'cognito-otp',
          lastLogin: Date.now()
        }).catch(console.error)
        
        setCurrentUserId(userId)
        setIsAuthenticated(true)
        
        const firstName = existingData.name.split(' ')[0]
        addToast(`Welcome back, ${firstName}!`, 'success')
        
        setIsLoading(true)
        setTimeout(() => setIsLoading(false), 800)
      } else {
        // New user or user without proper name - show name setup modal
        console.log('🆕 New user or no proper name - showing name setup modal')
        
        setPendingCognitoData({
          userId,
          email: userEmail,
          authProvider: 'cognito-otp'
        })
        
        console.log('📝 Setting showNameSetup to true')
        setShowNameSetup(true)
      }
      
      setIsSubmitting(false)
    } catch (error) {
      console.error('Email OTP verify error:', error)
      if (error.code === 'CodeMismatchException') {
        addToast('Invalid verification code', 'error')
      } else if (error.code === 'NotAuthorizedException') {
        addToast('Code expired. Request a new one.', 'error')
        setAuthMode('emailotp')
      } else {
        addToast(error.message || 'Verification failed', 'error')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  // Cooldown timer for resend code
  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => {
        setResendCooldown(resendCooldown - 1)
      }, 1000)
      return () => clearTimeout(timer)
    }
  }, [resendCooldown])

  // Real-time password strength checker
  const checkPasswordStrength = (pwd) => {
    if (!pwd) {
      setPasswordStrength({ score: 0, feedback: '' })
      return
    }

    let score = 0
    let feedback = []

    if (pwd.length >= 8) score++
    else feedback.push('8+ chars')

    if (/[A-Z]/.test(pwd)) score++
    else feedback.push('uppercase letter')

    if (/[a-z]/.test(pwd)) score++
    else feedback.push('lowercase letter')

    if (/[0-9]/.test(pwd)) score++
    else feedback.push('number')

    if (/[!@#$%^&*(),.?":{}|<>]/.test(pwd)) score++
    else feedback.push('special character')

    const strengthText = score === 0 ? '' : 
                        score <= 2 ? 'Weak' :
                        score === 3 ? 'Fair' :
                        score === 4 ? 'Good' : 'Strong'

    setPasswordStrength({ 
      score, 
      feedback: feedback.length > 0 ? `Need: ${feedback.join(', ')}` : strengthText
    })
  }

  // Real-time email validation
  const validateEmail = (emailValue) => {
    if (!emailValue) {
      setEmailError('')
      setEmailSuggestion('')
      return
    }

    // Email autocomplete suggestion
    const commonDomains = [
      '@gmail.com',
      '@yahoo.com',
      '@outlook.com',
      '@hotmail.com',
      '@icloud.com',
      '@proton.me',
      '@aol.com'
    ]

    // Check if user is typing and hasn't completed the domain
    if (emailValue.includes('@') && !emailValue.includes('.')) {
      const [localPart, domainPart] = emailValue.split('@')
      if (domainPart) {
        const matchingDomain = commonDomains.find(domain => 
          domain.toLowerCase().startsWith('@' + domainPart.toLowerCase())
        )
        if (matchingDomain) {
          setEmailSuggestion(localPart + matchingDomain)
        } else {
          setEmailSuggestion('')
        }
      }
    } else if (emailValue.includes('@') && emailValue.includes('.')) {
      setEmailSuggestion('')
    } else if (!emailValue.includes('@')) {
      // Suggest @gmail.com as default when no @ yet
      const matchingDomain = commonDomains[0] // gmail as default
      setEmailSuggestion(emailValue + matchingDomain)
    } else {
      setEmailSuggestion('')
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(emailValue)) {
      setEmailError('Invalid email format')
    } else {
      setEmailError('')
    }
  }

  // Real-time name validation
  const validateName = (nameValue) => {
    if (!nameValue) {
      setNameError('')
      return
    }
    const trimmedName = nameValue.trim()
    if (trimmedName.length < 3) {
      setNameError('Name must be at least 3 characters')
    } else if (trimmedName.length > 50) {
      setNameError('Name is too long (max 50 characters)')
    } else if (!/^[a-zA-Z\s]+$/.test(trimmedName)) {
      setNameError('Name can only contain letters and spaces')
    } else {
      setNameError('')
    }
  }

  const handleLogout = async () => {
    try {
      // Sign out from Firebase
      await signOut(auth)
      
      // Manually update state immediately
      setIsAuthenticated(false)
      setCurrentUserId(null)
      setAuthMode('signin') // Set to sign-in form after logout
      updateUser({
        name: '',
        email: '',
        phone: '',
        location: '',
        photoURL: null
      })
      
      addToast('Logged out successfully', 'success')
    } catch (error) {
      console.error('Error signing out:', error)
      addToast('Failed to logout', 'error')
    }
  }

  const handleNameSetupComplete = (fullName) => {
    if (!pendingCognitoData) return
    
    const formattedName = formatName(fullName)
    const userData = {
      name: formattedName,
      email: pendingCognitoData.email,
      phone: '',
      location: 'Cebu, Philippines',
      photoURL: null,
      avatarUrl: ''
    }
    
    console.log('📧 Name setup complete - updating user with:', userData)
    
    // Update user context first
    updateUser(userData)
    
    // Save to Firebase
    const userRef = dbRef(database, `users/${pendingCognitoData.userId}`)
    set(userRef, {
      ...userData,
      authProvider: pendingCognitoData.authProvider,
      lastLogin: Date.now()
    }).catch(console.error)
    
    // Set authentication state
    setCurrentUserId(pendingCognitoData.userId)
    setShowNameSetup(false)
    setPendingCognitoData(null)
    
    // Clear OTP flow flag now that name setup is complete
    isOtpFlowRef.current = false
    setIsOtpFlow(false)
    console.log('🚦 Set isOtpFlowRef.current = false - name setup complete')
    
    // Show loading briefly to ensure state updates
    setIsLoading(true)
    
    // Then authenticate and show welcome
    setTimeout(() => {
      setIsAuthenticated(true)
      setIsLoading(false)
      
      const firstName = formattedName.split(' ')[0]
      addToast(`Welcome, ${firstName}!`, 'success')
      
      // Show product tour for first-time users
      setTimeout(() => setShowProductTour(true), 1000)
    }, 500)
  }

  const handleAddAlert = async (alertData) => {
    const alertStartTime = Date.now()
    console.log('ðŸš¨ handleAddAlert called with data:', alertData)
    console.log('ðŸ”‘ currentUserId:', currentUserId)
    console.log('ðŸ”¥ Firebase auth.currentUser:', auth.currentUser)
    console.log('ðŸ”¥ Firebase auth.currentUser?.uid:', auth.currentUser?.uid)
    console.log('ðŸŒ Firebase connected:', isFirebaseConnected)
    
    if (!currentUserId) {
      console.error('âŒ Cannot create alert: No currentUserId')
      addToast('Sign in to create an alert', 'error')
      return Promise.reject(new Error('No currentUserId'))
    }

    // Check Firebase connection state
    if (!isFirebaseConnected) {
      console.warn('âš ï¸ Firebase disconnected, alert may be delayed')
      addToast('Weak connection. Alert may take longer...', 'warning')
    }

    // For Cognito users, ensure Firebase auth is initialized
    if (!auth.currentUser) {
      console.warn('âš ï¸ No Firebase auth detected, attempting anonymous sign-in...')
      const authStartTime = Date.now()
      try {
        await signInAnonymously(auth)
        const authEndTime = Date.now()
        console.log('âœ… Firebase anonymous sign-in successful in:', authEndTime - authStartTime, 'ms')
        // Continue with alert creation after successful sign-in
      } catch (error) {
        const authEndTime = Date.now()
        console.error('âŒ Firebase anonymous sign-in failed after:', authEndTime - authStartTime, 'ms', error)
        // Continue anyway - we can still use Cognito username for userId
        console.log('âš ï¸ Continuing alert creation without Firebase auth (using Cognito username)')
      }
    }

    console.log('âœ… Auth checks passed, proceeding with alert creation')
    console.log('ðŸ“ Creating/updating alert with userId:', currentUserId)
    console.log('â±ï¸ Time spent on auth checks:', Date.now() - alertStartTime, 'ms')

    // Check if user already has an active alert
    const existingAlert = alerts.find(a => a.userId === currentUserId && !a.resolved)
    
    if (existingAlert) {
      // Update existing alert instead of creating new one
      console.log('â™»ï¸ Updating existing alert:', existingAlert.id)
      const updateStartTime = Date.now()
      const alertRef = dbRef(database, `alerts/${existingAlert.id}`)
      
      const updatedAlert = {
        ...alertData,
        userId: currentUserId,
        notes: alertData.notes || existingAlert.notes || '',
        photos: alertData.photos || existingAlert.photos || [null, null],
        resolved: false,
        createdAt: Date.now() // Update timestamp
      }
      
      console.log('ðŸ“¤ Sending update to Firebase:', updatedAlert)
      
      // Return a Promise that resolves when update is complete
      return update(alertRef, updatedAlert)
        .then(() => {
          const updateEndTime = Date.now()
          console.log('âœ… Alert updated successfully with ID:', existingAlert.id)
          console.log('â±ï¸ Update took:', updateEndTime - updateStartTime, 'ms')
          console.log('â±ï¸ Total handleAddAlert time:', updateEndTime - alertStartTime, 'ms')
          const alertType = alertData.situation.includes('Road Accident') ? 'Road Accident' :
                           alertData.situation.includes('Emergency Rescue') ? 'Emergency Rescue' :
                           alertData.situation.includes('Fire Alarm') ? 'Fire Alarm' :
                           alertData.situation.includes('Crime') ? 'Crime' : 'Emergency'
          addToast(`${alertType} alert updated`, 'success')
          return existingAlert.id // Return the ID when promise resolves
        })
        .catch((error) => {
          const updateEndTime = Date.now()
          console.error('âŒ Error updating alert after:', updateEndTime - updateStartTime, 'ms')
          console.error('âŒ Error code:', error.code)
          console.error('âŒ Error message:', error.message)
          addToast(`Failed to update alert: ${error.message}`, 'error')
          throw error // Re-throw so caller knows it failed
        })
    }

    // Create new alert with retry for poor connections
    const alertsRef = dbRef(database, 'alerts')
    const newAlertRef = push(alertsRef)
    const newAlert = {
      ...alertData,
      userId: currentUserId,
      notes: alertData.notes || '',
      photos: alertData.photos || [null, null],
      resolved: false
    }
    try {
      await withRetry(() => set(newAlertRef, newAlert))
      const alertType = alertData.situation.includes('Road Accident') ? 'Road Accident' :
                       alertData.situation.includes('Emergency Rescue') ? 'Emergency Rescue' :
                       alertData.situation.includes('Fire Alarm') ? 'Fire Alarm' :
                       alertData.situation.includes('Crime') ? 'Crime' : 'Emergency'
      addToast(`${alertType} alert sent`, 'success')
      return newAlertRef.key
    } catch (error) {
      if (error.code === 'PERMISSION_DENIED') {
        addToast('Permission denied. Please refresh and try again.', 'error')
      } else if (error.code === 'NETWORK_ERROR' || error.message?.includes('network')) {
        addToast('Network error. Alert not sent — please retry.', 'error')
      } else {
        addToast('Failed to send alert. Please try again.', 'error')
      }
      throw error
    }
  }

  const handleUpdateAlert = (alertId, updates) => {
    // Special case: if alertId is null but userId is provided, find the user's active alert
    if (!alertId && updates.userId) {
      const userAlert = alerts.find(a => a.userId === updates.userId && !a.resolved)
      if (userAlert) {
        alertId = userAlert.id
      } else {
        // Fallback: find by name if userId doesn't match
        const userAlertByName = alerts.find(a => a.name === updates.userName && !a.resolved)
        if (userAlertByName) {
          alertId = userAlertByName.id
        }
      }
      // Remove the search fields from updates
      delete updates.userId
      delete updates.userName
    }
    
    if (!alertId) {
      console.error('No alert ID found to update')
      return
    }
    
    const alertRef = dbRef(database, `alerts/${alertId}`)
    
    // If updating an alert without userId, add it
    const alert = alerts.find(a => a.id === alertId)
    if (alert && !alert.userId && currentUserId) {
      updates.userId = currentUserId
    }
    
    update(alertRef, updates)
      .then(() => {
        addToast('Alert updated successfully', 'success')
        
        // If resolving an alert, reset the marker to normal state (no SOS, no resolved flag)
        if (updates.resolved === true) {
          playResolveSound()
          // Use the alert's userId if available, otherwise use currentUserId
          const userIdToUpdate = alert?.userId || currentUserId
          
          console.log('ðŸ”„ Attempting to remove marker for user:', userIdToUpdate)
          console.log('ðŸ”„ Alert data:', alert)
          console.log('ðŸ”„ Current user ID:', currentUserId)
          
          if (userIdToUpdate) {
            const markerRef = dbRef(database, `markers/${userIdToUpdate}`)
            
            // Remove the marker completely from Firebase so it disappears from the map
            remove(markerRef)
              .then(() => {
                console.log('âœ… Marker removed from Firebase for user:', userIdToUpdate)
              })
              .catch(error => {
                console.error('âŒ Error removing marker:', error)
                console.error('âŒ Error code:', error.code)
                console.error('âŒ Error message:', error.message)
              })
          } else {
            console.warn('âš ï¸ No userId found to remove marker')
          }
        }
      })
      .catch((error) => {
        console.error('Error updating alert:', error)
        addToast('Failed to update alert', 'error')
      })
  }

  const handleRespond = (alert) => {
    if (!currentUserId || !alert?.id) return

    // Suppress siren on responder's device for 3s while Firebase writes propagate
    suppressSirenRef.current = true
    setTimeout(() => { suppressSirenRef.current = false }, 3000)

    const responderRef = dbRef(database, `alerts/${alert.id}/responders/${currentUserId}`)
    set(responderRef, {
      timestamp: Date.now()
    }).then(() => {
      addToast('You are now responding to this alert', 'success')

      // Notify the alert owner via a notification node in Firebase
      if (alert.userId && alert.userId !== currentUserId) {
        const notifRef = dbRef(database, `notifications/${alert.userId}`)
        push(notifRef, {
          message: `${user.name} is on their way to help you`,
          alertId: alert.id,
          type: 'responder',
          timestamp: Date.now(),
          read: false
        })
      }
    }).catch(() => {
      addToast('Failed to register response', 'error')
    })
  }

  const handleDeleteAlert = (alertId) => {
    const alertRef = dbRef(database, `alerts/${alertId}`)
    remove(alertRef)
      .then(() => {
        addToast('Alert deleted successfully', 'success')
        setIsDetailsOpen(false)
      })
      .catch((error) => {
        console.error('Error deleting alert:', error)
        addToast('Failed to delete alert', 'error')
      })
  }

  const handleShowDetails = (alert) => {
    setSelectedAlert(alert)
    // Close all other panels and open details
    setIsProfileOpen(false)
    setIsAlertsOpen(false)
    setIsAIChatOpen(false)
    setIsStatisticsOpen(false)
    setIsHelpOpen(false)
    setIsReliefOpen(false)
    setIsReliefDetailsOpen(false)
    setIsDetailsOpen(true)
    if (onDetailsOpenChange) onDetailsOpenChange(true)
  }

  const handleNavigateToAlert = async (alert) => {
    if (!mapRef.current) return
    
    // If it's your own alert, just fly to it (don't start navigation)
    const isOwnAlert = alert.userId === currentUserId || alert.name === user.name
    if (isOwnAlert) {
      handleFlyToAlert(alert)
      setIsAlertsOpen(false)
      setIsDetailsOpen(false)
      return
    }
    
    // Save helper info to Firebase (someone is coming to help)
    if (alert.id && currentUserId) {
      try {
        const helperRef = dbRef(database, `alerts/${alert.id}/helpers/${currentUserId}`)
        await set(helperRef, {
          name: user.name,
          timestamp: Date.now(),
          status: 'on_the_way'
        })
        addToast('Alert creator notified - you\'re on the way!', 'success')
      } catch (error) {
        console.error('Error saving helper info:', error)
      }
    }
    
    // Debug: Show the address format
    console.log('=== NAVIGATION DEBUG ===')
    console.log('Alert object:', alert)
    console.log('Alert address:', alert.address)
    console.log('Alert coordinates:', alert.coordinates)
    console.log('=======================')
    
    // Try to parse coordinates from the coordinates field first (new format)
    let lat, lng
    
    if (alert.coordinates) {
      const coordMatch = alert.coordinates.match(/Lat:\s*([-\d.]+),\s*Lng:\s*([-\d.]+)/)
      if (coordMatch) {
        lat = parseFloat(coordMatch[1])
        lng = parseFloat(coordMatch[2])
        console.log('Parsed coordinates from coordinates field:', { lat, lng })
      }
    } else if (alert.address) {
      // Fallback: try to parse from address field (legacy format)
      const addressMatch = alert.address.match(/Lat:\s*([-\d.]+),\s*Lng:\s*([-\d.]+)/)
      if (addressMatch) {
        lat = parseFloat(addressMatch[1])
        lng = parseFloat(addressMatch[2])
        console.log('Parsed coordinates from address field (legacy):', { lat, lng })
      } else {
        console.error('Address does not contain coordinates. Address format:', alert.address)
        // Show message to user
        window.alert(`This alert doesn't have coordinate data.\n\nAddress: ${alert.address}\n\nPlease create a new alert to use navigation.`)
        addToast('Old alert format - navigation not available', 'error')
        return
      }
    }
    
    if (lat && lng) {
      mapRef.current.navigateToLocation(lat, lng, alert.name)
      // Close alerts panel to show the map
      setIsAlertsOpen(false)
      setIsDetailsOpen(false)
    } else {
      console.error('Unable to get coordinates from alert')
      addToast('Unable to parse location coordinates', 'error')
    }
  }

  const handleFlyToAlert = (alert) => {
    if (!mapRef.current) return
    
    // Try to parse coordinates from the coordinates field first (new format)
    let lat, lng
    
    if (alert.coordinates) {
      const coordMatch = alert.coordinates.match(/Lat:\s*([-\d.]+),\s*Lng:\s*([-\d.]+)/)
      if (coordMatch) {
        lat = parseFloat(coordMatch[1])
        lng = parseFloat(coordMatch[2])
      }
    } else if (alert.address) {
      // Fallback: try to parse from address field (legacy format)
      const addressMatch = alert.address.match(/Lat:\s*([-\d.]+),\s*Lng:\s*([-\d.]+)/)
      if (addressMatch) {
        lat = parseFloat(addressMatch[1])
        lng = parseFloat(addressMatch[2])
      }
    }
    
    if (lat && lng) {
      // Just fly to location without starting navigation
      mapRef.current.flyTo(lat, lng)
      // Close alerts panel to show the map
      setIsAlertsOpen(false)
      const isOwnAlert = alert.userId === currentUserId || alert.name === user.name
      addToast(isOwnAlert ? 'Flying to your location' : `Flying to ${alert.name}'s location`, 'info')
    } else {
      console.error('Alert address format:', alert.address)
      console.error('Alert coordinates:', alert.coordinates)
      addToast('Unable to parse location coordinates', 'error')
    }
  }

  const handleCancelRespond = (alertId) => {
    const id = alertId || respondingAlertId
    if (!id || !currentUserId) return
    const responderRef = dbRef(database, `alerts/${id}/responders/${currentUserId}`)
    remove(responderRef).catch(() => {})
    setRespondingAlertId(null)
    addToast('Response cancelled', 'info')
  }

  const handleCancelReliefRequest = async (requestId) => {
    await update(dbRef(database, `reliefRequests/${requestId}`), { status: 'cancelled' })
    addToast('Relief request cancelled', 'info')
  }

  const handleOpenYourRequests = () => {
    const myRequest = reliefRequests.find(r => r.userId === currentUserId && r.status !== 'cancelled')
    if (myRequest) {
      setSelectedReliefRequest(myRequest)
      setIsReliefOpen(false)
      setIsReliefDetailsOpen(true)
    } else {
      addToast('You have no active relief requests', 'info')
    }
  }

  const handleNavigateToRelief = async (req) => {
    if (!mapRef.current || !req.coordinates) {
      addToast('Location not available for this request', 'error')
      return
    }
    const { lat, lng } = req.coordinates
    mapRef.current.navigateToLocation(lat, lng, req.name)
    setIsReliefOpen(false)
    addToast(`Navigating to ${req.name}'s location`, 'info')

    // Notify the requester and record fulfiller as "on the way"
    if (currentUserId && req.userId && req.userId !== currentUserId) {
      try {
        // Mark this user as a fulfiller (on the way)
        await update(dbRef(database, `reliefRequests/${req.id}/fulfillers/${currentUserId}`), {
          name: user.name,
          status: 'on_the_way',
          timestamp: Date.now(),
        })

        // Push notification to requester
        const notifRef = dbRef(database, `notifications/${req.userId}`)
        push(notifRef, {
          message: `${user.name} is on the way to help with your relief request`,
          requestId: req.id,
          read: false,
          timestamp: Date.now(),
        })
      } catch (error) {
        console.error('Error notifying relief requester:', error)
      }
    }
  }

  const handleReliefClick = () => {
    setIsProfileOpen(false)
    setIsAlertsOpen(false)
    setIsDetailsOpen(false)
    setIsAIChatOpen(false)
    setIsStatisticsOpen(false)
    setIsHelpOpen(false)
    setIsReliefDetailsOpen(false)
    setIsReliefOpen(!isReliefOpen)

    // Mark all current relief requests as seen
    if (!isReliefOpen) {
      const allIds = reliefRequests.map(r => r.id)
      setSeenReliefIds(prev => [...new Set([...prev, ...allIds])])
    }
  }

  const handleSubmitReliefRequest = async ({ types, type, quantity, phone, notes, photos }) => {
    if (!currentUserId || !mapRef.current) return
    let userLocation = mapRef.current.getUserLocation()

    // Fallback: get location from browser if map doesn't have it yet
    if (!userLocation) {
      userLocation = await new Promise((resolve) => {
        if (!('geolocation' in navigator)) return resolve(null)
        navigator.geolocation.getCurrentPosition(
          (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
          () => resolve(null),
          { enableHighAccuracy: true, timeout: 8000 }
        )
      })
    }

    if (!userLocation) {
      addToast('Could not get your location. Please enable location access and try again.', 'error')
      return
    }

    // Reverse geocode to get city
    let address = 'Cebu, Philippines'
    let city = 'Cebu'
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${userLocation.lat}&lon=${userLocation.lng}&zoom=10&addressdetails=1`,
        { headers: { 'User-Agent': 'Embraze Emergency Alert System' } }
      )
      if (res.ok) {
        const data = await res.json()
        address = data.display_name || address
        const addr = data.address || {}
        city = addr.city || addr.town || addr.municipality || addr.county || 'Cebu'
      }
    } catch (_) {}

    const requestRef = dbRef(database, 'reliefRequests')
    const reliefData = {
      userId: currentUserId,
      name: user.name,
      phone,
      type,
      types: types || [type],
      quantity,
      notes,
      photos: photos || [],
      address,
      city,
      coordinates: { lat: userLocation.lat, lng: userLocation.lng },
      status: 'active',
      createdAt: Date.now(),
    }
    try {
      await withRetry(() => push(requestRef, reliefData))
      mapRef.current?.hideLocationPin()
      addToast('Relief request submitted', 'success')
      playAlertCreatedSound()
    } catch (_err) {
      addToast('Failed to submit relief request. Please try again.', 'error')
    }
  }

  const handleFulfillRelief = async (req) => {
    if (!currentUserId) return
    const alreadyFulfilling = req.fulfillers && req.fulfillers[currentUserId]
    if (alreadyFulfilling) return

    // Mark user as fulfilling
    await update(dbRef(database, `reliefRequests/${req.id}/fulfillers/${currentUserId}`), {
      name: user.name,
      timestamp: Date.now(),
    })

    // Record in transparency log
    const supplyRef = dbRef(database, 'reliefSupplies')
    await push(supplyRef, {
      requestId: req.id,
      fulfilledBy: currentUserId,
      fulfillerName: user.name,
      type: req.type,
      types: req.types || [req.type],
      quantity: req.quantity,
      city: req.city,
      address: req.address,
      fulfilledAt: Date.now(),
    })

    // Mark request as fulfilled
    await update(dbRef(database, `reliefRequests/${req.id}`), { status: 'fulfilled' })

    addToast('Thank you for your donation!', 'success')
  }

  // New handler: just commit to help (add to fulfillers) without marking as fulfilled
  const handleCommitToHelp = async (req) => {
    if (!currentUserId) return
    const alreadyFulfilling = req.fulfillers && req.fulfillers[currentUserId]
    if (alreadyFulfilling) return

    // Add user to fulfillers list
    await update(dbRef(database, `reliefRequests/${req.id}/fulfillers/${currentUserId}`), {
      name: user.name,
      timestamp: Date.now(),
    })

    // Notify requester
    if (req.userId && req.userId !== currentUserId) {
      const notifRef = dbRef(database, `notifications/${req.userId}`)
      await push(notifRef, {
        message: `${user.name} is on the way to help with your relief request`,
        requestId: req.id,
        type: 'relief_help',
        read: false,
        timestamp: Date.now(),
      })
    }

    addToast('You committed to help. Get directions to deliver supplies.', 'success')
  }

  // Called by the requester themselves when they've received the supplies
  const handleRequesterConfirmReceived = async (req) => {
    if (!currentUserId || req.userId !== currentUserId) return

    try {
      const now = Date.now()
      const supplyRef = dbRef(database, 'reliefSupplies')

      // Save one entry per fulfiller so the reports panel shows each donator
      const fulfillers = req.fulfillers ? Object.entries(req.fulfillers) : []
      if (fulfillers.length > 0) {
        await Promise.all(fulfillers.map(([fulfillerId, fulfillerData]) =>
          push(supplyRef, {
            requestId: req.id,
            requesterId: currentUserId,
            requesterName: user.name,
            fulfilledBy: fulfillerId,
            fulfillerName: fulfillerData.name || 'Anonymous',
            type: req.type,
            types: req.types || [req.type],
            quantity: req.quantity,
            city: req.city,
            address: req.address,
            confirmedByRequester: true,
            fulfilledAt: now,
          })
        ))
      } else {
        // No recorded fulfillers â€” save a general entry
        await push(supplyRef, {
          requestId: req.id,
          requesterId: currentUserId,
          requesterName: user.name,
          type: req.type,
          types: req.types || [req.type],
          quantity: req.quantity,
          city: req.city,
          address: req.address,
          confirmedByRequester: true,
          fulfilledAt: now,
        })
      }

      // Mark request as fulfilled
      await update(dbRef(database, `reliefRequests/${req.id}`), {
        status: 'fulfilled',
        confirmedByRequester: true,
        fulfilledAt: now,
      })

      playResolveSound()
      addToast('Glad you received the supplies! Request marked as fulfilled.', 'success')
    } catch (error) {
      console.error('Error confirming received:', error)
      addToast('Failed to confirm. Please try again.', 'error')
    }
  }

  const handleProfileClick = () => {
    // Close other panels and toggle profile
    setIsAlertsOpen(false)
    setIsDetailsOpen(false)
    setIsAIChatOpen(false)
    setIsStatisticsOpen(false)
    setIsHelpOpen(false)
    setIsReliefOpen(false)
    setIsReliefDetailsOpen(false)
    setIsProfileOpen(!isProfileOpen)
  }

  const handleAlertsClick = () => {
    // Close other panels and toggle alerts
    setIsProfileOpen(false)
    setIsDetailsOpen(false)
    setIsAIChatOpen(false)
    setIsStatisticsOpen(false)
    setIsHelpOpen(false)
    setIsReliefOpen(false)
    setIsReliefDetailsOpen(false)
    setAlertsInitialFilter('active') // Default to "Active" tab when clicking alerts button
    
    // Mark all current alerts as seen when opening alerts panel
    if (!isAlertsOpen) {
      const allAlertIds = alerts.map(alert => alert.id)
      setSeenAlertIds(prev => {
        const newSeen = [...new Set([...prev, ...allAlertIds])]
        return newSeen
      })
    }
    
    setIsAlertsOpen(!isAlertsOpen)
  }

  const handleAIChatClick = () => {
    // Close other panels and toggle AI chat
    setIsProfileOpen(false)
    setIsAlertsOpen(false)
    setIsDetailsOpen(false)
    setIsStatisticsOpen(false)
    setIsHelpOpen(false)
    setIsReliefOpen(false)
    setIsReliefDetailsOpen(false)
    setAiAutoMessage(null) // Clear auto message when manually opening
    setIsAIChatOpen(!isAIChatOpen)
  }

  const handleAIChatWithMessage = (message) => {
    // Close other panels and open AI chat with auto message
    setIsProfileOpen(false)
    setIsAlertsOpen(false)
    setIsDetailsOpen(false)
    setIsStatisticsOpen(false)
    setIsHelpOpen(false)
    setIsReliefOpen(false)
    setIsReliefDetailsOpen(false)
    setAiAutoMessage(message)
    setIsAIChatOpen(true)
  }

  const handleCreateAlertFromAI = async (alertData) => {
    if (!currentUserId) {
      console.error('Cannot create alert: No currentUserId')
      addToast('Please sign in to create an alert', 'error')
      return false
    }

    if (!auth.currentUser) {
      console.error('Cannot create alert: No Firebase authentication')
      addToast('Authentication error. Please try signing in again.', 'error')
      return false
    }

    // Get user's current location from map
    if (!mapRef.current) {
      addToast('Unable to get your location. Please try again.', 'error')
      return false
    }

    const userLocation = mapRef.current.getUserLocation()
    if (!userLocation) {
      addToast('Please enable location access to create an alert', 'error')
      return false
    }

    // Get human-readable address using reverse geocoding
    let humanReadableAddress = `Lat: ${userLocation.lat.toFixed(6)}, Lng: ${userLocation.lng.toFixed(6)}`
    
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${userLocation.lat}&lon=${userLocation.lng}&zoom=18&addressdetails=1`,
        {
          headers: {
            'User-Agent': 'Embraze Emergency Alert System'
          }
        }
      )
      
      if (response.ok) {
        const data = await response.json()
        if (data.display_name) {
          // Use the full display name from OpenStreetMap
          humanReadableAddress = data.display_name
        } else if (data.address) {
          // Fallback: construct address from components
          const addr = data.address
          const parts = [
            addr.road || addr.street,
            addr.suburb || addr.neighbourhood,
            addr.city || addr.town || addr.municipality,
            addr.state || addr.province,
            addr.country
          ].filter(Boolean)
          
          if (parts.length > 0) {
            humanReadableAddress = parts.join(', ')
          }
        }
      }
    } catch (error) {
      console.error('Error fetching address:', error)
      // Continue with coordinates if geocoding fails
    }

    // Check if user already has an active alert
    const existingAlert = alerts.find(a => a.userId === currentUserId && !a.resolved)
    
    // Map alert type to situation string
    const situationMap = {
      'Road Accident': 'Road Accident',
      'Emergency Rescue': 'Emergency Rescue',
      'Fire Alarm': 'Fire Alarm'
    }
    
    const situation = situationMap[alertData.alertType] || 'Emergency Rescue'
    
    // Create alert data structure
    const newAlertData = {
      name: user.name,
      phone: alertData.phone,
      situation: situation,
      address: humanReadableAddress,
      coordinates: `Lat: ${userLocation.lat.toFixed(6)}, Lng: ${userLocation.lng.toFixed(6)}`, // Store coordinates separately for navigation
      timestamp: Date.now(),
      createdAt: Date.now(),
      notes: alertData.notes || '',
      photos: [],
      userId: currentUserId,
      resolved: false
    }

    if (existingAlert) {
      // Update existing alert
      console.log('Updating existing alert from AI:', existingAlert.id)
      const alertRef = dbRef(database, `alerts/${existingAlert.id}`)
      
      update(alertRef, newAlertData)
        .then(() => {
          console.log('Alert details updated successfully from AI')
          addToast('Details updated', 'success')
          
          // Update marker position to ensure it's visible on the map
          const markerRef = dbRef(database, `markers/${currentUserId}`)
          set(markerRef, {
            position: { lat: userLocation.lat, lng: userLocation.lng },
            sosActive: true,
            resolved: false,
            timestamp: Date.now(),
            name: user.name
          }).then(() => {
            console.log('âœ… Marker updated in Firebase for AI alert')
            
            // Play notification sound
            playAlertCreatedSound()
            
            // Fly to the alert location on the map
            if (mapRef.current) {
              mapRef.current.flyTo(userLocation.lat, userLocation.lng)
            }
          }).catch(error => {
            console.error('âŒ Error updating marker in Firebase:', error)
          })
        })
        .catch((error) => {
          console.error('Error updating alert from AI:', error)
          addToast(`Failed to update alert: ${error.message}`, 'error')
        })
      
      return 'updated' // Return 'updated' to indicate it was an update
    }

    // Create new alert
    const alertsRef = dbRef(database, 'alerts')
    const newAlertRef = push(alertsRef)
    
    set(newAlertRef, newAlertData)
      .then(() => {
        console.log('Alert created successfully from AI with ID:', newAlertRef.key)
        
        // Save marker position to Firebase so the marker appears on the map
        const markerRef = dbRef(database, `markers/${currentUserId}`)
        set(markerRef, {
          position: { lat: userLocation.lat, lng: userLocation.lng },
          sosActive: true,
          resolved: false,
          timestamp: Date.now(),
          name: user.name
        }).then(() => {
          console.log('âœ… Marker saved to Firebase for AI alert')
          
          // Play notification sound
          playAlertCreatedSound()
          
          // Fly to the alert location on the map
          if (mapRef.current) {
            mapRef.current.flyTo(userLocation.lat, userLocation.lng)
          }
        }).catch(error => {
          console.error('âŒ Error saving marker to Firebase:', error)
        })
      })
      .catch((error) => {
        console.error('Error creating alert from AI:', error)
        addToast(`Failed to create alert: ${error.message}`, 'error')
      })
    
    return 'created' // Return 'created' to indicate it was a new alert
  }

  const handleStatisticsClick = () => {
    // Close other panels and toggle statistics
    setIsProfileOpen(false)
    setIsAlertsOpen(false)
    setIsDetailsOpen(false)
    setIsAIChatOpen(false)
    setIsHelpOpen(false)
    setIsReliefOpen(false)
    setIsReliefDetailsOpen(false)
    setIsStatisticsOpen(!isStatisticsOpen)
  }

  const handleHelpClick = () => {
    // Close other panels and toggle help
    setIsProfileOpen(false)
    setIsAlertsOpen(false)
    setIsDetailsOpen(false)
    setIsAIChatOpen(false)
    setIsStatisticsOpen(false)
    setIsReliefOpen(false)
    setIsReliefDetailsOpen(false)
    setIsHelpOpen(!isHelpOpen)
  }

  // Show loading state
  if (showSplash) {
    return <SplashScreen onDone={() => setShowSplash(false)} />
  }

  // Show name setup modal for OTP users (before loading/auth)
  if (showNameSetup) {
    console.log('🎯 Rendering NameSetupModal with email:', pendingCognitoData?.email)
    return (
      <NameSetupModal
        isOpen={showNameSetup}
        onComplete={handleNameSetupComplete}
        userEmail={pendingCognitoData?.email}
      />
    )
  }

  if (isLoading) {
    return (
      <div className="relative h-screen flex items-center justify-center bg-white animate-auth-enter px-4">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 sm:w-14 sm:h-14 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
          <div className="text-center space-y-1">
            <p className="text-lg sm:text-xl font-bold text-blue-900 tracking-tight">Embraze</p>
            <p className="text-xs sm:text-sm text-blue-500">Loading your session...</p>
          </div>
        </div>
      </div>
    )
  }

  // Show Terms of Service page
  if (showTerms) {
    return <TermsOfService onBack={() => setShowTerms(false)} isAuthenticated={isAuthenticated} />
  }

  // Show Privacy Policy page
  if (showPrivacy) {
    return <PrivacyPolicy onBack={() => setShowPrivacy(false)} isAuthenticated={isAuthenticated} />
  }

  // Show auth screen if not authenticated
  if (!isAuthenticated) {
    return (
      <AuthScreen onShowTerms={() => setShowTerms(true)} onShowPrivacy={() => setShowPrivacy(true)}>
        <div className="animate-auth-enter">
          {authMode === 'emailotp' ? (
            <>
              <div className="mb-6">
                <button type="button" onClick={() => { setAuthMode('signin'); setEmail('') }} className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-gray-600 mb-3 transition-colors">
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
                  Back
                </button>
                <h2 className="text-xl sm:text-2xl font-bold text-blue-900 leading-tight">Sign In</h2>
                <p className="text-gray-500 text-sm sm:text-base mt-1">Sign in with email verification code.</p>
              </div>
              <form onSubmit={handleRequestEmailOtp} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Email address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-md text-sm transition-colors hover:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full px-4 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white rounded-full font-semibold text-sm transition-all duration-200"
                >
                  {isSubmitting ? 'Sending...' : 'Send Code'}
                </button>
              </form>
            </>
          ) : authMode === 'emailotp-verify' ? (
            <>
              <div className="mb-6">
                <button type="button" onClick={() => { setAuthMode('emailotp'); setVerificationCode('') }} className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-gray-600 mb-3 transition-colors">
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
                  Back
                </button>
                <h2 className="text-xl sm:text-2xl font-bold text-blue-900 leading-tight">Check your email</h2>
                <p className="text-gray-500 text-sm sm:text-base mt-1">Enter the 6-digit code sent to <span className="text-gray-700 font-medium">{email}</span></p>
              </div>
              <form onSubmit={handleVerifyEmailOtp} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">Verification code</label>
                  <div className="flex justify-center">
                    <InputOTP
                      maxLength={6}
                      value={verificationCode}
                      onChange={val => setVerificationCode(val)}
                    >
                      <InputOTPGroup>
                        <InputOTPSlot index={0} />
                        <InputOTPSlot index={1} />
                        <InputOTPSlot index={2} />
                      </InputOTPGroup>
                      <InputOTPSeparator />
                      <InputOTPGroup>
                        <InputOTPSlot index={3} />
                        <InputOTPSlot index={4} />
                        <InputOTPSlot index={5} />
                      </InputOTPGroup>
                    </InputOTP>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full px-4 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white rounded-full font-semibold text-sm transition-all duration-200"
                >
                  {isSubmitting ? 'Verifying...' : 'Verify & Sign In'}
                </button>
                <button
                  type="button"
                  onClick={handleRequestEmailOtp}
                  disabled={isSubmitting}
                  className="w-full text-sm text-gray-400 hover:text-gray-600 transition-colors py-2"
                >
                  Resend code
                </button>
              </form>
            </>
          ) : (
            <>
              <div className="flex flex-col space-y-0.5 mb-4">
                <h1 className="text-xl sm:text-2xl font-bold tracking-wide text-blue-900">Welcome to Embraze</h1>
                <p className="text-gray-500 text-sm sm:text-base mt-1">Sign in or create an account to continue.</p>
              </div>
              <div className="space-y-2">
                {/* Continue with Google */}
                <button
                  type="button"
                  onClick={handleSignIn}
                  disabled={isGoogleSigningIn}
                  className="auth-btn w-full h-11 px-8 border rounded-full font-medium text-sm transition-all duration-200 flex items-center justify-center gap-2"
                  style={{ "--auth-btn-bg": "#ffffff", "--auth-btn-bg-hover": "#f9fafb", "--auth-btn-color": "#111827", "--auth-btn-border": "#d1d5db" }}
                >
                  <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                  </svg>
                  {isGoogleSigningIn ? 'Signing in...' : 'Continue with Google'}
                </button>
              </div>

              {/* OR Divider */}
              <div className="flex w-full items-center justify-center my-3">
                <div className="bg-gray-200 h-px w-full" />
                <span className="text-gray-400 px-2 text-xs">OR</span>
                <div className="bg-gray-200 h-px w-full" />
              </div>

              {/* Email OTP form */}
              <form onSubmit={handleRequestEmailOtp} className="space-y-2">
                <div className="relative h-10">
                  {/* Ghost suggestion text */}
                  {email && !email.includes('@') && (
                    <div className="pointer-events-none absolute inset-y-0 left-9 flex items-center text-sm text-gray-300 whitespace-pre overflow-hidden pr-3">
                      <span className="invisible">{email}</span>
                      <span>@gmail.com</span>
                    </div>
                  )}
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    onKeyDown={e => {
                      if ((e.key === 'Tab' || e.key === 'ArrowRight') && email && !email.includes('@')) {
                        e.preventDefault()
                        setEmail(email + '@gmail.com')
                      }
                    }}
                    placeholder="your.email@example.com"
                    autoComplete="email"
                    className="w-full h-10 pl-9 pr-3 border border-gray-300 rounded-md text-sm transition-colors hover:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-transparent"
                  />
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="4"/><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-3.92 7.94"/>
                    </svg>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="auth-btn w-full h-11 px-8 border rounded-full font-medium text-sm transition-all duration-200"
                  style={{ "--auth-btn-bg": "#ffffff", "--auth-btn-bg-hover": "#f9fafb", "--auth-btn-color": "#111827", "--auth-btn-border": "#d1d5db" }}
                >
                  {isSubmitting ? 'Sending...' : 'Continue With Email'}
                </button>
              </form>
            </>
          )}
        </div>
      </AuthScreen>
    )
  }
  // Check if user has active alerts
  const _myActiveAlerts = alerts.filter(alert => alert.name === user.name && !alert.resolved)

  return (
    <div className="relative">
      <Sidebar
        onProfileClick={handleProfileClick} 
        onAlertsClick={handleAlertsClick}
        onAIChatClick={handleAIChatClick}
        onStatisticsClick={handleStatisticsClick}
        onHelpClick={handleHelpClick}
        onReliefClick={handleReliefClick}
        onThemeChange={setMapTheme}
        currentTheme={mapTheme}
        unreadCount={unreadCount}
        unreadReliefCount={unreadReliefCount}
        isProfileOpen={isProfileOpen}
        isAlertsOpen={isAlertsOpen}
        isAIChatOpen={isAIChatOpen}
        isStatisticsOpen={isStatisticsOpen}
        isHelpOpen={isHelpOpen}
        isDetailsOpen={isDetailsOpen}
        isReliefOpen={isReliefOpen}
        isReliefDetailsOpen={isReliefDetailsOpen}
        clusterPanelOpen={clusterPanelOpen}
        navigationActive={isNavigating}
        hideAssistance={
          alerts.some(a => a.name === user.name && !a.resolved) ||
          reliefRequests.some(r => r.userId === currentUserId && r.status !== 'cancelled' && r.status !== 'fulfilled')
        }
      />
      <ProfilePanel isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} onLogout={handleLogout} />
      <AIChatPanel 
        isOpen={isAIChatOpen} 
        onClose={() => setIsAIChatOpen(false)} 
        alerts={alerts}
        weather={weather}
        autoMessage={aiAutoMessage}
        reliefRequests={reliefRequests}
        onSendSOS={() => {
          setIsAIChatOpen(false)
          mapRef.current?.triggerSOS()
        }}
        onFindLocation={() => {
          setIsAIChatOpen(false)
          mapRef.current?.triggerFindLocation()
        }}
        onOpenAlerts={() => {
          setIsAIChatOpen(false)
          handleAlertsClick()
        }}
        onResolveAlert={handleUpdateAlert}
        onCreateAlert={handleCreateAlertFromAI}
        onRequestRelief={(reliefData) => {
          const hasActiveAlert = alerts.some(a => a.name === user.name && !a.resolved)
          if (hasActiveAlert) {
            addToast('You cannot request relief while you have an active alert.', 'error')
            return
          }
          const hasActive = reliefRequests.some(r => r.userId === currentUserId && r.status !== 'cancelled' && r.status !== 'fulfilled')
          if (hasActive) {
            addToast('You already have an active relief request.', 'info')
            return
          }
          setAiReliefPrefill(reliefData)
          setShowReliefForm(true)
        }}
      />
      <StatisticsPanel 
        isOpen={isStatisticsOpen} 
        onClose={() => setIsStatisticsOpen(false)} 
        alerts={alerts}
        reliefSupplies={reliefSupplies}
      />
      <HelpPanel 
        isOpen={isHelpOpen} 
        onClose={() => setIsHelpOpen(false)}
        onOpenPrivacyPolicy={() => setShowPrivacy(true)}
        onOpenTermsOfService={() => setShowTerms(true)}
      />
      <AlertsPanel 
        isOpen={isAlertsOpen} 
        onClose={() => setIsAlertsOpen(false)} 
        alerts={alerts}
        onShowDetails={handleShowDetails}
        onNavigate={handleNavigateToAlert}
        onFlyTo={handleFlyToAlert}
        currentUserId={currentUserId}
        initialFilter={alertsInitialFilter}
        onSendAlert={() => mapRef.current?.triggerSOS()}
        onYourAlert={() => {
          const myAlert = alerts.find(a => a.userId === currentUserId && !a.resolved)
          if (myAlert) { handleShowDetails(myAlert) }
        }}
      />
      <ReliefPanel
        isOpen={isReliefOpen}
        onClose={() => setIsReliefOpen(false)}
        reliefRequests={reliefRequests}
        onFulfill={handleFulfillRelief}
        onNavigate={handleNavigateToRelief}
        onYourRequests={handleOpenYourRequests}
        onViewDetails={(req) => {
          setSelectedReliefRequest(req)
          setIsReliefOpen(false)
          setIsReliefDetailsOpen(true)
          if (onReliefDetailsOpenChange) onReliefDetailsOpenChange(true)
        }}
        onRequestRelief={() => {
          const hasActiveAlert = alerts.some(a => a.userId === currentUserId && !a.resolved)
          if (hasActiveAlert) {
            addToast('You cannot request relief while you have an active alert.', 'error')
            return
          }
          const hasActive = reliefRequests.some(r => r.userId === currentUserId && r.status !== 'cancelled' && r.status !== 'fulfilled')
          if (hasActive) {
            handleOpenYourRequests()
          } else {
            setShowReliefForm(true)
          }
        }}
        currentUserId={currentUserId}
      />
      <ReliefRequestDetailsPanel
        isOpen={isReliefDetailsOpen}
        onClose={() => { setIsReliefDetailsOpen(false); if (onReliefDetailsOpenChange) onReliefDetailsOpenChange(false) }}
        request={selectedReliefRequest}
        onCancel={handleCancelReliefRequest}
        onCommitToHelp={handleCommitToHelp}
        onFulfill={handleFulfillRelief}
        onConfirmReceived={handleRequesterConfirmReceived}
        onNavigate={handleNavigateToRelief}
        currentUserId={currentUserId}
      />
      <ClusterPanel
        isOpen={clusterPanelOpen}
        onClose={() => setClusterPanelOpen(false)}
        items={clusterPanelItems}
        onShowAlertDetails={(alert) => {
          setClusterPanelOpen(false)
          setSelectedAlert(alert)
          setIsDetailsOpen(true)
          if (onDetailsOpenChange) onDetailsOpenChange(true)
        }}
        onShowReliefDetails={(req) => {
          setClusterPanelOpen(false)
          setSelectedReliefRequest(req)
          setIsReliefDetailsOpen(true)
          if (onReliefDetailsOpenChange) onReliefDetailsOpenChange(true)
        }}
      />
      <ReliefFormModal
        isOpen={showReliefForm}
        onClose={() => { setShowReliefForm(false); setAiReliefPrefill(null) }}
        onSubmit={handleSubmitReliefRequest}
        userPhone={user.phone || ''}
        prefill={aiReliefPrefill}
      />
      <AlertDetailsPanel 
        isOpen={isDetailsOpen} 
        onClose={() => {
          setIsDetailsOpen(false)
          if (onDetailsOpenChange) onDetailsOpenChange(false)
        }}
        alert={selectedAlert}
        alertIndex={selectedAlert ? alerts.filter(a => !a.resolved).findIndex(a => a.id === selectedAlert.id) : -1}
        onUpdateAlert={handleUpdateAlert}
        onDeleteAlert={handleDeleteAlert}
        onNavigate={handleNavigateToAlert}
        onRespond={handleRespond}
        onCancelRespond={handleCancelRespond}
        respondingAlertId={respondingAlertId}
        onSetRespondingAlertId={setRespondingAlertId}
        currentUserId={currentUserId}
      />
      <Map ref={mapRef} onAddAlert={handleAddAlert} onUpdateAlert={handleUpdateAlert} theme={mapTheme} onOpenAIChat={handleAIChatWithMessage} onOpenProfile={handleProfileClick} onOpenAlerts={handleAlertsClick} onOpenStatistics={handleStatisticsClick} alerts={alerts} onShowAlertDetails={handleShowDetails} onNavigateToAlert={handleNavigateToAlert} onRespond={handleRespond} reliefRequests={reliefRequests} onShowReliefDetails={(req) => {
          setSelectedReliefRequest(req)
          setIsReliefOpen(false)
          setIsReliefDetailsOpen(true)
          if (onReliefDetailsOpenChange) onReliefDetailsOpenChange(true)
        }} currentUserId={currentUserId} hideAssistance={alerts.some(a => a.userId === currentUserId && !a.resolved) || reliefRequests.some(r => r.userId === currentUserId && r.status !== 'cancelled' && r.status !== 'fulfilled')} onRequestRelief={() => {
          const hasActiveAlert = alerts.some(a => a.userId === currentUserId && !a.resolved)
          if (hasActiveAlert) {
            addToast('You cannot request relief while you have an active alert.', 'error')
            return
          }
          const hasActive = reliefRequests.some(r => r.userId === currentUserId && r.status !== 'cancelled' && r.status !== 'fulfilled')
          if (hasActive) {
            handleOpenYourRequests()
          } else {
            setShowReliefForm(true)
          }
        }} onShowCluster={(items) => {
          setClusterPanelItems(items)
          setClusterPanelOpen(true)
        }} onCancelNavigation={handleCancelRespond} onNavigationChange={setIsNavigating} onWeatherUpdate={setWeather} />
      <ProductTour 
        isOpen={showProductTour} 
        onClose={() => {
          setShowProductTour(false)
          // Save tour completion to Firebase for this user
          const userId = auth.currentUser?.uid
          if (userId) {
            const userRef = dbRef(database, `users/${userId}`)
            update(userRef, { tourCompleted: true }).catch(console.error)
          }
        }}
        userName={user.name}
      />
    </div>
  )
}

// Wrapper component that provides ToastProvider with access to alerts
function App() {
  const { user } = useUser()
  const [alerts, setAlerts] = useState([])
  const [reliefRequests, setReliefRequests] = useState([])
  const mapRefCallback = useRef(null)
  const editDetailsCallback = useRef(null)
  const closeDetailsCallback = useRef(null)
  const openReliefCallback = useRef(null)
  const openReliefDetailsCallback = useRef(null)
  const [isDetailsOpen, setIsDetailsOpen] = useState(false)
  const [isReliefDetailsOpen, setIsReliefDetailsOpen] = useState(false)
  const [isAnyPanelOpen, setIsAnyPanelOpen] = useState(false)
  const [currentUserId, setCurrentUserId] = useState(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isFirebaseConnected, setIsFirebaseConnected] = useState(true) // Track Firebase connection state
  const [isLoading, setIsLoading] = useState(true) // Track loading state from AppContent
  const isAuthScreen = !isAuthenticated

  // Listen to Firebase for alerts
  useEffect(() => {
    const alertsRef = dbRef(database, 'alerts')
    const unsubscribe = onValue(alertsRef, (snapshot) => {
      const data = snapshot.val()
      if (data) {
        const alertsArray = Object.keys(data).map(key => ({
          id: key,
          ...data[key]
        }))
        setAlerts(alertsArray)
      } else {
        setAlerts([])
      }
    })
    return () => unsubscribe()
  }, [])

  // Listen to Firebase for relief requests
  useEffect(() => {
    const ref = dbRef(database, 'reliefRequests')
    const unsubscribe = onValue(ref, (snapshot) => {
      const data = snapshot.val()
      if (data) {
        setReliefRequests(Object.entries(data).map(([id, r]) => ({ ...r, id })))
      } else {
        setReliefRequests([])
      }
    })
    return () => unsubscribe()
  }, [])

  // Track current user id and auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        // Don't set currentUserId here - it will come from AppContent
        // This just tracks authentication state
        setIsAuthenticated(true)
      } else {
        setCurrentUserId(null)
        setIsAuthenticated(false)
      }
    })
    return () => unsubscribe()
  }, [])

  // Check if user has active alerts - use userId for reliable identification
  // Only show banners when not loading
  const myActiveAlerts = (isAuthenticated && !isLoading) ? alerts.filter(alert => alert.userId === currentUserId && !alert.resolved) : []
  const hasActiveAlert = myActiveAlerts.length > 0

  // Debug logging for banner issues
  console.log('ðŸŽ¯ Banner calculation:', {
    isAuthenticated,
    isLoading,
    currentUserId,
    alertsCount: alerts.length,
    myActiveAlertsCount: myActiveAlerts.length,
    hasActiveAlert,
    alerts: alerts.map(a => ({ id: a.id, userId: a.userId, resolved: a.resolved }))
  })

  // Check if user has active relief request
  // Only show banners when not loading
  const myActiveRelief = (isAuthenticated && !isLoading) ? reliefRequests.find(r =>
    r.userId === currentUserId && r.status !== 'cancelled' && r.status !== 'fulfilled'
  ) : null
  const hasActiveRelief = !!myActiveRelief && !hasActiveAlert

  // Handle resolving alert from banner
  const handleResolveFromBanner = () => {
    if (myActiveAlerts.length > 0) {
      const activeAlert = myActiveAlerts[0] // Get the first active alert
      const alertRef = dbRef(database, `alerts/${activeAlert.id}`)
      
      console.log('ðŸŽ¯ Banner: Resolving alert:', activeAlert.id)
      
      update(alertRef, { 
        resolved: true,
        resolvedAt: Date.now(),
        resolvedBy: user.name
      })
        .then(() => {
          console.log('âœ… Banner: Alert updated successfully')
          playResolveSound()
          // Update marker to reset state
          const userId = auth.currentUser?.uid
          console.log('ðŸŽ¯ Banner: Updating marker for userId:', userId)
          
          if (userId) {
            const markerRef = dbRef(database, `markers/${userId}`)
            
            // Use set to ensure complete overwrite of sosActive and resolved
            update(markerRef, {
              sosActive: false,
              resolved: false,
              timestamp: Date.now()
            })
              .then(() => {
                console.log('âœ… Banner: Marker updated successfully - sosActive: false, resolved: false')
              })
              .catch((error) => {
                console.error('âŒ Banner: Error updating marker:', error)
              })
          } else {
            console.error('âŒ Banner: No userId found')
          }
        })
        .catch((error) => {
          console.error('âŒ Banner: Error resolving alert:', error)
        })
    }
  }

  const handleViewOnMapFromBanner = () => {
    if (mapRefCallback.current) {
      mapRefCallback.current()
    }
  }

  const handleEditDetailsFromBanner = () => {
    if (isDetailsOpen) {
      // If already open, close it
      if (closeDetailsCallback.current) {
        closeDetailsCallback.current()
      }
    } else {
      // If closed, open it
      if (editDetailsCallback.current) {
        editDetailsCallback.current()
      }
    }
  }

  return (
    <ToastProvider
      hasActiveAlert={hasActiveAlert}
      onResolveAlert={handleResolveFromBanner}
      onViewOnMap={handleViewOnMapFromBanner}
      onEditDetails={handleEditDetailsFromBanner}
      isDetailsOpen={isDetailsOpen}
      hasActiveRelief={hasActiveRelief}
      onViewRelief={() => {
        if (openReliefCallback.current) openReliefCallback.current()
      }}
      onEditRelief={() => {
        if (openReliefDetailsCallback.current) openReliefDetailsCallback.current()
      }}
      isReliefDetailsOpen={isReliefDetailsOpen}
      isAnyPanelOpen={isAnyPanelOpen}
      isFirebaseConnected={isFirebaseConnected}
      isAuthScreen={isAuthScreen}
    >
      <AppContent 
        onSetMapViewCallback={(callback) => { mapRefCallback.current = callback }} 
        onSetEditDetailsCallback={(callback) => { editDetailsCallback.current = callback }}
        onSetCloseDetailsCallback={(callback) => { closeDetailsCallback.current = callback }}
        onSetOpenReliefCallback={(callback) => { openReliefCallback.current = callback }}
        onSetOpenReliefDetailsCallback={(callback) => { openReliefDetailsCallback.current = callback }}
        onDetailsOpenChange={setIsDetailsOpen}
        onReliefDetailsOpenChange={setIsReliefDetailsOpen}
        onAnyPanelOpenChange={setIsAnyPanelOpen}
        onCurrentUserIdChange={setCurrentUserId}
        onFirebaseConnectionChange={setIsFirebaseConnected}
        onLoadingChange={setIsLoading}
        isFirebaseConnected={isFirebaseConnected}
      />
    </ToastProvider>
  )
}

export default App





