import { DocumentTextIcon, CameraIcon } from '@heroicons/react/24/outline'
import { useUser } from './UserContext'
import { useState, useEffect } from 'react'
import { X, Check } from 'lucide-react'

// Helper function to get relative time
function getRelativeTime(timestamp) {
  if (!timestamp) return 'Unknown'
  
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

function AlertDetailsPanel({ isOpen, onClose, alert, alertIndex, onUpdateAlert, onDeleteAlert, onNavigate, onRespond, onCancelRespond, respondingAlertId, onSetRespondingAlertId, currentUserId }) {
  const { user } = useUser()
  const [notes, setNotes] = useState('')
  const [photos, setPhotos] = useState([null, null])
  const [showResolveConfirm, setShowResolveConfirm] = useState(false)
  const [showCancelConfirm, setShowCancelConfirm] = useState(false)
  const [hasChanges, setHasChanges] = useState(false)

  // Check ownership by userId (new alerts) or name (legacy alerts)
  const isMyAlert = alert ? (alert.userId ? alert.userId === currentUserId : alert.name === user.name) : false

  // Derive responding state directly from live alert prop — always in sync
  const isResponding = !!(alert?.responders && currentUserId && alert.responders[currentUserId])

  // Update local state when alert changes
  useEffect(() => {
    if (alert) {
      setNotes(alert.notes || '')
      setPhotos(alert.photos || [null, null])
      setHasChanges(false)
    }
  }, [alert?.id, alert?.notes, alert?.photos?.[0], alert?.photos?.[1]])

  const handleNotesChange = (e) => {
    setNotes(e.target.value)
    setHasChanges(true)
  }

  const handleSave = () => {
    if (isMyAlert && alert) {
      onUpdateAlert(alert.id, { notes })
      setHasChanges(false)
    }
  }

  const handleResolveAlert = () => {
    if (!alert) return
    setShowResolveConfirm(false)
    onUpdateAlert(alert.id, { resolved: true })
    onClose()
  }

  return (
    <>
      {/* Backdrop */}
      <div 
        className={`fixed inset-0 bg-black/20 backdrop-blur-sm z-[998] transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
      />

      {/* Desktop Panel - Right Side */}
      <div 
        className={`hidden sm:block fixed right-0 top-0 h-screen w-96 bg-white dark:bg-gray-900 shadow-2xl z-[999] transition-transform duration-300 ease-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {alert && (
          <div className="flex flex-col h-full">
            {/* Header */}
            <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-gray-100 dark:border-gray-800 flex-shrink-0">
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {isMyAlert ? "Your Emergency Details" : "Alert Details"}
              </h2>
              <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {/* Details Sections */}
              <div className="space-y-4">

                {/* Responder count card - only for other users' active alerts */}
                {!isMyAlert && !alert.resolved && (() => {
                  const count = alert.responders ? Object.keys(alert.responders).length : 0
                  return (
                    <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                          <Check className="w-4 h-4 text-green-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-gray-900">
                            {count > 0
                              ? `${count} ${count === 1 ? 'person is' : 'people are'} responding`
                              : 'No one has responded yet'}
                          </p>
                          <p className="text-[11px] text-gray-400 mt-0.5">
                            {count > 0 ? 'Help is on the way' : 'Be the first to respond'}
                          </p>
                        </div>
                        {isResponding && (
                          <span className="px-2 py-1 bg-green-100 text-green-700 rounded-lg text-[11px] font-semibold flex-shrink-0">You're responding
                          </span>
                        )}
                      </div>
                    </div>
                  )
                })()}

                {/* Help on the way card - only for user's own active alert */}
                {isMyAlert && !alert.resolved && (() => {
                  const count = alert.responders ? Object.keys(alert.responders).length : 0
                  return count > 0 ? (
                    <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                          <Check className="w-4 h-4 text-green-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-gray-900">
                            {count} {count === 1 ? 'person is' : 'people are'} responding
                          </p>
                          <p className="text-[11px] text-gray-400 mt-0.5">Help is on the way</p>
                        </div>
                      </div>
                    </div>
                  ) : null
                })()}
                {/* Name */}
                <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
                  <div className="flex gap-2">
                    <p className="text-xs text-gray-500 whitespace-nowrap">Name:</p>
                    <p className="text-xs font-semibold text-gray-900">{alert.name}</p>
                  </div>
                </div>

                {/* Situation */}
                <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
                  <div className="flex gap-2">
                    <p className="text-xs text-gray-500 whitespace-nowrap">Situation:</p>
                    <p className="text-xs font-medium text-gray-900">{alert.situation}</p>
                  </div>
                </div>

                {/* Address */}
                <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
                  <div className="flex gap-2">
                    <p className="text-xs text-gray-500 whitespace-nowrap">Location:</p>
                    <p className="text-xs font-medium text-gray-900">{alert.address}</p>
                  </div>
                </div>

                {/* Phone */}
                <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
                  <div className="flex gap-2">
                    <p className="text-xs text-gray-500 whitespace-nowrap">Contact:</p>
                    {alert.phone ? (
                      <p className="text-xs font-medium text-gray-900">{alert.phone}</p>
                    ) : (
                      <p className="text-xs text-gray-400 italic">
                        {isMyAlert ? 'Provide your phone number' : 'Number not provided'}
                      </p>
                    )}
                  </div>
                </div>

                {/* Additional Notes */}
                <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
                  <p className="text-xs text-gray-500 mb-2">Additional Notes</p>
                  {isMyAlert ? (
                    <textarea
                      value={notes}
                      onChange={handleNotesChange}
                      placeholder="Add details about the situation..."
                      rows={3}
                      className="w-full px-3 py-2 text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition-all resize-none"
                    />
                  ) : (
                    <p className="text-xs text-gray-800">
                      {alert.notes || <span className="text-gray-400 italic">No additional notes</span>}
                    </p>
                  )}
                </div>

                {/* Photos */}
                <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
                  <p className="text-xs text-gray-500 mb-3">Emergency Photos</p>
                  <div className="grid grid-cols-2 gap-3">
                    {/* Photo 1 */}
                    <div 
                      className="aspect-square bg-gray-100 rounded-xl flex flex-col items-center justify-center border border-gray-200 overflow-hidden"
                    >
                      {photos[0] ? (
                        <img src={photos[0]} alt="Emergency photo 1" className="w-full h-full object-cover" />
                      ) : (
                        <>
                          <CameraIcon className="w-8 h-8 text-gray-400 mb-1.5" />
                          <p className="text-xs text-gray-500">No Photo</p>
                        </>
                      )}
                    </div>

                    {/* Photo 2 */}
                    <div 
                      className="aspect-square bg-gray-100 rounded-xl flex flex-col items-center justify-center border border-gray-200 overflow-hidden"
                    >
                      {photos[1] ? (
                        <img src={photos[1]} alt="Emergency photo 2" className="w-full h-full object-cover" />
                      ) : (
                        <>
                          <CameraIcon className="w-8 h-8 text-gray-400 mb-1.5" />
                          <p className="text-xs text-gray-500">No Photo</p>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Timestamp */}
                <div className="bg-gradient-to-r from-gray-50 to-white rounded-xl p-4 border border-gray-100">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Alert Created</p>
                      <p className="text-xs text-gray-800 font-medium">{alert.timestamp}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-semibold text-gray-700">{getRelativeTime(alert.createdAt)}</p>
                    </div>
                  </div>
                </div>

                {/* Save / Resolve — owner only, single toggling button */}
                {isMyAlert && !alert.resolved && (
                  <div className="relative">
                    <button
                      onClick={hasChanges ? handleSave : () => setShowResolveConfirm(!showResolveConfirm)}
                      className={`w-full py-2 rounded-full font-medium text-sm transition-all ${
                        hasChanges
                          ? 'bg-blue-500 hover:bg-blue-600 text-white'
                          : 'bg-blue-500 hover:bg-blue-600 text-white'
                      }`}
                    >
                      {hasChanges ? 'Save Changes' : 'Resolve Alert'}
                    </button>

                    {/* Resolve Confirmation Drop-up Menu */}
                    {showResolveConfirm && (
                      <>
                        {/* Backdrop */}
                        <div 
                          className="fixed inset-0 z-[1000]" 
                          onClick={() => setShowResolveConfirm(false)}
                        />
                        
                        {/* Drop-up Menu */}
                        <div className="absolute bottom-full left-0 right-0 mb-2 bg-white rounded-2xl shadow-2xl border border-gray-200 py-2 z-[1001]">
                          <div className="px-3 py-2 border-b border-gray-200">
                            <p className="text-xs font-semibold text-gray-700">Confirm Resolution</p>
                          </div>
                          <div className="px-3 py-3">
                            <p className="text-xs text-gray-600 mb-3">
                              Are you sure you want to mark your emergency alert as resolved?
                            </p>
                            <div className="flex gap-2">
                              <button
                                onClick={() => setShowResolveConfirm(false)}
                                className="flex-1 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 border border-gray-300 rounded-full font-medium text-xs transition-colors"
                              >
                                Cancel
                              </button>
                              <button
                                onClick={handleResolveAlert}
                                className="flex-1 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-full font-medium text-xs transition-colors"
                              >
                                Confirm
                              </button>
                            </div>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {/* View on Map — owner only */}
                {isMyAlert && !alert.resolved && (
                  <button
                    onClick={() => { onNavigate(alert); onClose() }}
                    className="w-full py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 border border-gray-200 hover:border-gray-300 rounded-full font-medium text-sm transition-all"
                  >
                    View on Map
                  </button>
                )}

                {/* Single Respond/Navigate button — other users' active alerts, desktop */}
                {!isMyAlert && !alert.resolved && (
                  <div className="flex flex-col gap-2">
                    {!isResponding ? (
                      <button
                        onClick={() => {
                          if (onRespond) onRespond(alert)
                          if (onSetRespondingAlertId) onSetRespondingAlertId(alert.id)
                        }}
                        className="w-full py-2 bg-green-500 hover:bg-green-600 text-white rounded-full font-medium text-sm transition-all shadow-sm hover:shadow-md flex items-center justify-center gap-2"
                      >
                        <Check className="w-4 h-4" />
                        Respond
                      </button>
                    ) : (
                      <>
                        <button
                          onClick={() => { onNavigate(alert); onClose() }}
                          className="w-full py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-full font-medium text-sm transition-all shadow-sm hover:shadow-md flex items-center justify-center gap-2"
                        >
                          <svg className="w-4 h-4" viewBox="0 0 512 512" fill="currentColor">
                            <path d="M512 96c0 50.2-59.1 125.1-84.6 155c-3.8 4.4-9.4 6.1-14.5 5H320c-17.7 0-32 14.3-32 32s14.3 32 32 32h96c53 0 96 43 96 96s-43 96-96 96H139.6c8.7-9.9 19.3-22.6 30-36.8c6.3-8.4 12.8-17.6 19-27.2H416c17.7 0 32-14.3 32-32s-14.3-32-32-32H320c-53 0-96-43-96-96s43-96 96-96h39.8c-21-31.5-39.8-67.7-39.8-96c0-53 43-96 96-96s96 43 96 96zM117.1 489.1c-3.8 4.3-7.2 8.1-10.1 11.3l-1.8 2-.2-.2c-6 4.6-14.6 4-20-1.8C59.8 473 0 402.5 0 352c0-53 43-96 96-96s96 43 96 96c0 30-21.1 67-43.5 97.9c-10.7 14.7-21.7 28-30.8 38.5l-.6 .7zM128 352a32 32 0 1 0 -64 0 32 32 0 1 0 64 0zM416 128a32 32 0 1 0 0-64 32 32 0 1 0 0 64z"/>
                          </svg>
                          Get Directions
                        </button>
                        <div className="relative">
                          <button
                            onClick={() => setShowCancelConfirm(true)}
                            className="w-full py-2 bg-white hover:bg-red-50 text-red-500 border border-red-400 hover:border-red-500 rounded-full font-medium text-sm transition-all flex items-center justify-center gap-2"
                          >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                            Cancel Response
                          </button>

                          {showCancelConfirm && (
                            <>
                              <div className="fixed inset-0 z-[1000]" onClick={() => setShowCancelConfirm(false)} />
                              <div className="absolute bottom-full left-0 right-0 mb-2 bg-white rounded-2xl shadow-2xl border border-gray-200 py-2 z-[1001]">
                                <div className="px-3 py-2 border-b border-gray-200">
                                  <p className="text-xs font-semibold text-gray-700">Cancel Response</p>
                                </div>
                                <div className="px-3 py-3">
                                  <p className="text-xs text-gray-600 mb-3">Are you sure you want to cancel your response to this alert?</p>
                                  <div className="flex gap-2">
                                    <button
                                      onClick={() => setShowCancelConfirm(false)}
                                      className="flex-1 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-full font-medium text-xs transition-colors"
                                    >
                                      Keep Responding
                                    </button>
                                    <button
                                      onClick={() => { setShowCancelConfirm(false); if (onCancelRespond) onCancelRespond(alert.id) }}
                                      className="flex-1 py-2 bg-white hover:bg-red-500 text-red-600 hover:text-white border border-red-500 rounded-full font-medium text-xs transition-colors"
                                    >
                                      Confirm
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Mobile Bottom Sheet */}
      <div 
        className={`sm:hidden fixed bottom-0 left-0 right-0 bg-white rounded-t-3xl shadow-2xl z-[999] transition-transform duration-300 ease-out flex flex-col ${
          isOpen ? 'translate-y-0' : 'translate-y-full'
        }`}
        style={{ maxHeight: '85vh' }}
      >
        {alert && (
          <>
            {/* Header */}
            <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-gray-100 flex-shrink-0">
              <h2 className="text-base font-semibold text-gray-900">
                {isMyAlert ? "Your Alert Details" : "Alert Details"}
              </h2>
              <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-100 transition-colors">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto px-5 py-5">
              {/* Details Sections */}
              <div className="space-y-4">

                {/* Responder count card - only for other users' active alerts */}
                {!isMyAlert && !alert.resolved && (() => {
                  const count = alert.responders ? Object.keys(alert.responders).length : 0
                  return (
                    <div className="bg-gray-50 rounded-lg p-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                          <Check className="w-3.5 h-3.5 text-green-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-gray-900">
                            {count > 0
                              ? `${count} ${count === 1 ? 'person is' : 'people are'} responding`
                              : 'No one has responded yet'}
                          </p>
                          <p className="text-[11px] text-gray-500 mt-0.5">
                            {count > 0 ? 'Help is on the way' : 'Be the first to respond'}
                          </p>
                        </div>
                        {isResponding && (
                          <span className="px-2 py-1 bg-green-100 text-green-700 rounded-lg text-[11px] font-semibold flex-shrink-0">You're responding
                          </span>
                        )}
                      </div>
                    </div>
                  )
                })()}

                {/* Help on the way card - only for user's own active alert */}
                {isMyAlert && !alert.resolved && (() => {
                  const count = alert.responders ? Object.keys(alert.responders).length : 0
                  return count > 0 ? (
                    <div className="bg-gray-50 rounded-lg p-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                          <Check className="w-3.5 h-3.5 text-green-600" />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-gray-900">Help is on the way</p>
                          <p className="text-[11px] text-gray-500 mt-0.5">
                            {count} {count === 1 ? 'person is' : 'people are'} responding to your alert
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : null
                })()}

                {/* Name */}
                <div className="bg-gray-50 rounded-lg p-3.5">
                  <div className="flex gap-2">
                    <p className="text-xs text-gray-500 whitespace-nowrap">Name:</p>
                    <p className="text-xs font-semibold text-gray-900">{alert.name}</p>
                  </div>
                </div>

                {/* Situation */}
                <div className="bg-gray-50 rounded-lg p-3.5">
                  <div className="flex gap-2">
                    <p className="text-xs text-gray-500 whitespace-nowrap">Situation:</p>
                    <p className="text-xs font-medium text-gray-900">{alert.situation}</p>
                  </div>
                </div>

                {/* Address */}
                <div className="bg-gray-50 rounded-lg p-3.5">
                  <div className="flex gap-2">
                    <p className="text-xs text-gray-500 whitespace-nowrap">Location:</p>
                    <p className="text-xs font-medium text-gray-900">{alert.address}</p>
                  </div>
                </div>

                {/* Phone */}
                <div className="bg-gray-50 rounded-lg p-3.5">
                  <div className="flex gap-2">
                    <p className="text-xs text-gray-500 whitespace-nowrap">Contact:</p>
                    {alert.phone ? (
                      <p className="text-xs font-medium text-gray-900">{alert.phone}</p>
                    ) : (
                      <p className="text-xs text-gray-400 italic">
                        {isMyAlert ? 'Provide your phone number' : 'Number not provided'}
                      </p>
                    )}
                  </div>
                </div>

                {/* Additional Notes */}
                <div className="bg-gray-50 rounded-lg p-3.5">
                  <p className="text-xs text-gray-500 mb-2">Additional Notes</p>
                  {isMyAlert ? (
                    <>
                      <textarea
                        value={notes}
                        onChange={handleNotesChange}
                        placeholder="Add details about the situation..."
                        rows={3}
                        className="w-full px-3 py-2 text-sm bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition-all resize-none"
                      />
                      {hasChanges && (
                        <button
                          onClick={handleSave}
                          className="mt-2 w-full py-1.5 bg-blue-500 hover:bg-blue-600 text-white rounded-full text-xs font-medium transition-colors"
                        >
                          Save
                        </button>
                      )}
                    </>
                  ) : (
                    <p className="text-sm text-gray-800">
                      {alert.notes || <span className="text-gray-400">No additional notes</span>}
                    </p>
                  )}
                </div>

                {/* Photos */}
                <div>
                  <p className="text-xs text-gray-500 mb-2.5">Emergency Photos</p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div 
                      className="aspect-square bg-gray-200 rounded-lg flex flex-col items-center justify-center border-2 border-gray-300 overflow-hidden"
                    >
                      {photos[0] ? (
                        <img src={photos[0]} alt="Emergency photo 1" className="w-full h-full object-cover" />
                      ) : (
                        <>
                          <CameraIcon className="w-7 h-7 text-gray-400 mb-1" />
                          <p className="text-xs text-gray-500">No Photo</p>
                        </>
                      )}
                    </div>

                    <div 
                      className="aspect-square bg-gray-200 rounded-lg flex flex-col items-center justify-center border-2 border-gray-300 overflow-hidden"
                    >
                      {photos[1] ? (
                        <img src={photos[1]} alt="Emergency photo 2" className="w-full h-full object-cover" />
                      ) : (
                        <>
                          <CameraIcon className="w-7 h-7 text-gray-400 mb-1" />
                          <p className="text-xs text-gray-500">No Photo</p>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Timestamp */}
                <div className="pt-3.5 border-t border-gray-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-gray-500">Alert Created</p>
                      <p className="text-sm text-gray-800 font-medium mt-1">{alert.timestamp}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-semibold text-gray-700">{getRelativeTime(alert.createdAt)}</p>
                    </div>
                  </div>
                </div>

                {/* Save / Resolve — owner only, single toggling button */}
                {isMyAlert && !alert.resolved && (
                  <button
                    onClick={hasChanges ? handleSave : () => setShowResolveConfirm(true)}
                    className={`w-full py-2 rounded-full font-medium text-sm transition-all active:scale-95 ${
                      hasChanges
                        ? 'bg-blue-500 hover:bg-blue-600 text-white'
                        : 'bg-blue-500 hover:bg-blue-600 text-white'
                    }`}
                  >
                    {hasChanges ? 'Save Changes' : 'Resolve Alert'}
                  </button>
                )}

                {/* View on Map — owner only */}
                {isMyAlert && !alert.resolved && (
                  <button
                    onClick={() => { onNavigate(alert); onClose() }}
                    className="w-full py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 border border-gray-200 hover:border-gray-300 rounded-full font-medium text-sm transition-all active:scale-95"
                  >
                    View on Map
                  </button>
                )}

                {/* Single Respond/Navigate button — other users' active alerts, mobile */}
                {!isMyAlert && !alert.resolved && (
                  <div className="flex flex-col gap-2">
                    {!isResponding ? (
                      <button
                        onClick={() => {
                          if (onRespond) onRespond(alert)
                          if (onSetRespondingAlertId) onSetRespondingAlertId(alert.id)
                        }}
                        className="w-full py-2 bg-green-500 hover:bg-green-600 text-white rounded-full font-medium text-sm transition-all shadow-sm active:scale-95 flex items-center justify-center gap-2"
                      >
                        <Check className="w-4 h-4" />
                        Respond
                      </button>
                    ) : (
                      <>
                        <button
                          onClick={() => { onNavigate(alert); onClose() }}
                          className="w-full py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-full font-medium text-sm transition-all shadow-sm active:scale-95 flex items-center justify-center gap-2"
                        >
                          <svg className="w-4 h-4" viewBox="0 0 512 512" fill="currentColor">
                            <path d="M512 96c0 50.2-59.1 125.1-84.6 155c-3.8 4.4-9.4 6.1-14.5 5H320c-17.7 0-32 14.3-32 32s14.3 32 32 32h96c53 0 96 43 96 96s-43 96-96 96H139.6c8.7-9.9 19.3-22.6 30-36.8c6.3-8.4 12.8-17.6 19-27.2H416c17.7 0 32-14.3 32-32s-14.3-32-32-32H320c-53 0-96-43-96-96s43-96 96-96h39.8c-21-31.5-39.8-67.7-39.8-96c0-53 43-96 96-96s96 43 96 96zM117.1 489.1c-3.8 4.3-7.2 8.1-10.1 11.3l-1.8 2-.2-.2c-6 4.6-14.6 4-20-1.8C59.8 473 0 402.5 0 352c0-53 43-96 96-96s96 43 96 96c0 30-21.1 67-43.5 97.9c-10.7 14.7-21.7 28-30.8 38.5l-.6 .7zM128 352a32 32 0 1 0 -64 0 32 32 0 1 0 64 0zM416 128a32 32 0 1 0 0-64 32 32 0 1 0 0 64z"/>
                          </svg>
                          Get Directions
                        </button>
                        <button
                          onClick={() => setShowCancelConfirm(true)}
                          className="w-full py-2 bg-white hover:bg-red-50 text-red-500 border border-red-400 hover:border-red-500 rounded-full font-medium text-sm transition-all active:scale-95 flex items-center justify-center gap-2"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                          Cancel Response
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* Resolve Confirmation Modal - Mobile */}
        {showResolveConfirm && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center p-4 rounded-t-3xl z-[1002]">
            <div className="bg-white rounded-2xl p-5 w-full max-w-sm">
              <h3 className="text-base font-semibold text-gray-800 mb-2">Confirm Resolution</h3>
              <p className="text-sm text-gray-600 mb-4">Are you sure you want to mark your emergency alert as resolved?</p>
              
              <div className="flex gap-2">
                <button
                  onClick={() => setShowResolveConfirm(false)}
                  className="flex-1 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 border border-gray-300 rounded-full font-medium transition-colors text-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={handleResolveAlert}
                  className="flex-1 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-full font-medium transition-colors text-sm"
                >
                  Confirm
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Cancel Response Confirmation Modal - Mobile */}
        {showCancelConfirm && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center p-4 rounded-t-3xl z-[1002]">
            <div className="bg-white rounded-2xl p-5 w-full max-w-sm">
              <h3 className="text-base font-semibold text-gray-800 mb-2">Cancel Response</h3>
              <p className="text-sm text-gray-600 mb-4">Are you sure you want to cancel your response to this alert?</p>
              
              <div className="flex gap-2">
                <button 
                  onClick={() => setShowCancelConfirm(false)}
                  className="flex-1 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-full font-medium transition-colors text-sm"
                >
                  Keep Responding
                </button>
                <button 
                  onClick={() => { setShowCancelConfirm(false); if (onCancelRespond) onCancelRespond(alert.id) }}
                  className="flex-1 py-2 bg-white hover:bg-red-500 text-red-600 hover:text-white border border-red-500 rounded-full font-medium transition-colors text-sm"
                >
                  Confirm
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  )
}

export default AlertDetailsPanel


