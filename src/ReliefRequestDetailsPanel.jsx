import { useState } from 'react'
import { X, Check, Package, UtensilsCrossed, Droplets, Pill, BedDouble, Tent, Shirt, Sparkles } from 'lucide-react'
import { ref as dbRef, remove } from 'firebase/database'
import { database } from './firebase'
import { useToast } from './ToastContext'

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

function getRelativeTime(ts) {
  if (!ts) return 'just now'
  const diff = Date.now() - ts
  const m = Math.floor(diff / 60000)
  const h = Math.floor(m / 60)
  const d = Math.floor(h / 24)
  if (m < 1) return 'just now'
  if (m < 60) return `${m}m ago`
  if (h < 24) return `${h}hr ago`
  return `${d}d ago`
}

function ReliefRequestDetailsPanel({ isOpen, onClose, request, onCancel, onCommitToHelp, onFulfill, onConfirmReceived, onNavigate, currentUserId }) {
  const [showCancelConfirm, setShowCancelConfirm] = useState(false)
  const [showCancelHelpConfirm, setShowCancelHelpConfirm] = useState(false)
  const { addToast } = useToast()

  if (!request) return null

  const types = request.types || [request.type]
  const isOwn = request.userId === currentUserId
  const fulfillerCount = request.fulfillers ? Object.keys(request.fulfillers).length : 0
  const alreadyFulfilling = request.fulfillers && request.fulfillers[currentUserId]
  const isFulfilled = request.status === 'fulfilled'

  const handleCancel = () => {
    setShowCancelConfirm(false)
    onCancel(request.id)
    onClose()
  }

  const handleCancelHelp = () => {
    setShowCancelHelpConfirm(false)
    // Remove user from fulfillers
    if (!currentUserId || !request.id) return
    const fulfillerRef = dbRef(database, `reliefRequests/${request.id}/fulfillers/${currentUserId}`)
    remove(fulfillerRef)
      .then(() => {
        addToast('Help cancelled', 'success')
        onClose()
      })
      .catch((error) => {
        console.error('Error cancelling help:', error)
        addToast('Failed to cancel help', 'error')
      })
  }

  const handleMarkDelivered = () => {
    // This now cancels help - removes user from fulfillers
    if (!currentUserId || !request.id) return
    const fulfillerRef = dbRef(database, `reliefRequests/${request.id}/fulfillers/${currentUserId}`)
    remove(fulfillerRef).catch(() => {})
    onClose()
  }

  const content = (isMobile = false) => (
    <div className={`flex-1 overflow-y-auto py-5 space-y-4 ${isMobile ? 'px-5' : 'px-6'}`}>

      {/* Fulfiller status card */}
      <div className={`${isMobile ? 'bg-gray-50 rounded-lg p-3.5' : 'bg-white rounded-xl p-4 shadow-sm border border-gray-100'}`}>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center shrink-0">
            <Check className="w-4 h-4 text-purple-600 dark:text-purple-400" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-gray-900 dark:text-white">
              {isFulfilled
                ? 'Request fulfilled'
                : fulfillerCount > 0
                  ? `${fulfillerCount} ${fulfillerCount === 1 ? 'person is' : 'people are'} helping`
                  : 'Waiting for donations'}
            </p>
            <p className="text-[11px] text-gray-400 mt-0.5">
              {isFulfilled
                ? 'Supplies have been delivered'
                : fulfillerCount > 0
                  ? 'Help is on the way'
                  : 'Your request is visible to the community'}
            </p>
          </div>
          {alreadyFulfilling && !isOwn && (
            <span className="px-2 py-1 bg-green-100 text-green-700 rounded-lg text-[11px] font-semibold shrink-0">
              Helping
            </span>
          )}
        </div>
      </div>

      {/* Name */}
      <div className={`${isMobile ? 'bg-gray-50 rounded-lg p-3.5' : 'bg-white rounded-xl p-4 shadow-sm border border-gray-100'}`}>
        <div className="flex gap-2">
          <p className="text-xs text-gray-500 whitespace-nowrap">Name:</p>
          <p className="text-xs font-semibold text-gray-900 dark:text-white">{request.name}</p>
        </div>
      </div>

      {/* Supply needed */}
      <div className={`${isMobile ? 'bg-gray-50 rounded-lg p-3.5' : 'bg-white rounded-xl p-4 shadow-sm border border-gray-100'}`}>
        <p className="text-xs text-gray-500 mb-2">Supply Needed</p>
        <div className="flex flex-wrap gap-2">
          {types.map((t, i) => {
            const s = SUPPLY_LABELS[t] || SUPPLY_LABELS.other
            const Icon = s.icon
            return (
              <span key={t} className="flex items-center gap-1">
                {i > 0 && <span className="text-gray-300 dark:text-gray-600 text-[10px]">·</span>}
                <Icon className="w-3.5 h-3.5 text-purple-500 dark:text-purple-400" strokeWidth={1.75} />
                <span className="text-xs font-semibold text-gray-900 dark:text-white">{s.label}</span>
              </span>
            )
          })}
        </div>
        {request.quantity && (
          <p className="text-xs text-gray-500 mt-1.5">{request.quantity}</p>
        )}
      </div>

      {/* Location */}
      <div className={`${isMobile ? 'bg-gray-50 rounded-lg p-3.5' : 'bg-white rounded-xl p-4 shadow-sm border border-gray-100'}`}>
        <p className="text-xs text-gray-500 mb-1.5">Location</p>
        <p className="text-xs font-medium text-gray-900 dark:text-white leading-relaxed">{request.address || request.city || 'Unknown'}</p>
      </div>

      {/* Contact */}
      <div className={`${isMobile ? 'bg-gray-50 rounded-lg p-3.5' : 'bg-white rounded-xl p-4 shadow-sm border border-gray-100'}`}>
        <div className="flex gap-2">
          <p className="text-xs text-gray-500 whitespace-nowrap">Contact:</p>
          {request.phone
            ? <p className="text-xs font-medium text-gray-900 dark:text-white">{request.phone}</p>
            : <p className="text-xs text-gray-400 italic">Not provided</p>
          }
        </div>
      </div>

      {/* Notes */}
      {request.notes && (
        <div className={`${isMobile ? 'bg-gray-50 rounded-lg p-3.5' : 'bg-white rounded-xl p-4 shadow-sm border border-gray-100'}`}>
          <p className="text-xs text-gray-500 mb-1.5">Additional Notes</p>
          <p className="text-xs text-gray-800 dark:text-gray-200">{request.notes}</p>
        </div>
      )}

      {/* Photos */}
      {request.photos?.length > 0 && (
        <div className={`${isMobile ? 'bg-gray-50 rounded-lg p-3.5' : 'bg-white rounded-xl p-4 shadow-sm border border-gray-100'}`}>
          <p className="text-xs text-gray-500 mb-3">Photos</p>
          <div className="grid grid-cols-2 gap-3">
            {request.photos.map((photo, i) => (
              <div key={i} className="aspect-square rounded-xl overflow-hidden border border-gray-200">
                <img src={photo} alt={`Photo ${i + 1}`} className="w-full h-full object-cover" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Timestamp */}
      <div className={`${isMobile ? 'pt-3.5 border-t border-gray-200' : 'bg-gradient-to-r from-gray-50 to-white rounded-xl p-4 border border-gray-100'}`}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-gray-500">Requested</p>
            {request.timestamp && (
              <p className={`${isMobile ? 'text-sm' : 'text-xs'} text-gray-800 font-medium mt-1`}>{request.timestamp}</p>
            )}
          </div>
          <p className="text-xs font-semibold text-gray-700">{getRelativeTime(request.createdAt)}</p>
        </div>
      </div>

      {/* Actions */}
      <div className="space-y-2 pt-1">
        {/* Helpers flow */}
        {!isOwn && !isFulfilled && (
          <div className="flex flex-col gap-2">
            {!alreadyFulfilling ? (
              /* Not yet committed — show "I can help" button */
              <button
                onClick={() => {
                  if (onCommitToHelp) onCommitToHelp(request)
                }}
                className="w-full py-2 bg-green-500 hover:bg-green-600 text-white rounded-full font-medium text-sm transition-all shadow-sm hover:shadow-md flex items-center justify-center gap-2"
              >
                <Check className="w-4 h-4" />
                I Can Help
              </button>
            ) : (
              /* Already committed — show directions + cancel help */
              <>
                <button
                  onClick={() => { onNavigate(request); onClose() }}
                  className="w-full py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-full font-medium text-sm transition-all shadow-sm hover:shadow-md flex items-center justify-center gap-2"
                >
                  <i className="fa-solid fa-route text-sm" />
                  Get Directions
                </button>
                <div className="relative">
                  <button
                    onClick={() => setShowCancelHelpConfirm(!showCancelHelpConfirm)}
                    className="w-full py-2 bg-white hover:bg-red-50 text-red-500 border border-red-400 hover:border-red-500 rounded-full font-medium text-sm transition-all flex items-center justify-center gap-2"
                  >
                    <X className="w-4 h-4" />
                    Cancel Help
                  </button>

                  {showCancelHelpConfirm && (
                    <>
                      <div className="fixed inset-0 z-[1000]" onClick={() => setShowCancelHelpConfirm(false)} />
                      <div className="absolute bottom-full left-0 right-0 mb-2 bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 py-2 z-[1001]">
                        <div className="px-3 py-2 border-b border-gray-200 dark:border-gray-700">
                          <p className="text-xs font-semibold text-gray-700 dark:text-gray-300">Cancel your help?</p>
                        </div>
                        <div className="px-3 py-3">
                          <p className="text-xs text-gray-600 dark:text-gray-400 mb-3">
                            Are you sure you want to cancel your commitment to help with this relief request?
                          </p>
                          <div className="flex gap-2">
                            <button
                              onClick={() => setShowCancelHelpConfirm(false)}
                              className="flex-1 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-full font-medium text-xs transition-colors"
                            >
                              Keep Helping
                            </button>
                            <button
                              onClick={handleCancelHelp}
                              className="flex-1 py-2 bg-white hover:bg-red-500 hover:text-white text-red-500 border border-red-400 hover:border-red-500 rounded-full font-medium text-xs transition-colors"
                            >
                              Yes, cancel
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

        {/* Cancel — owner only */}
        {isOwn && !isFulfilled && (
          <div className="space-y-2">
            {/* Received supplies button */}
            {onConfirmReceived && (
              <button
                onClick={() => { onConfirmReceived(request); onClose() }}
                className="w-full py-2 bg-green-500 hover:bg-green-600 text-white rounded-full font-medium text-sm transition-all flex items-center justify-center gap-2"
              >
                <Check className="w-4 h-4" />
                I Received the Supplies
              </button>
            )}

            {/* Cancel request */}
            <div className="relative">
              <button
                onClick={() => setShowCancelConfirm(!showCancelConfirm)}
                className="w-full py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 border border-gray-300 rounded-full font-medium text-sm transition-all"
              >
                Cancel Request
              </button>

              {showCancelConfirm && (
                <>
                  <div className="fixed inset-0 z-[1000]" onClick={() => setShowCancelConfirm(false)} />
                  <div className="absolute bottom-full left-0 right-0 mb-2 bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 py-2 z-[1001]">
                    <div className="px-3 py-2 border-b border-gray-200 dark:border-gray-700">
                      <p className="text-xs font-semibold text-gray-700 dark:text-gray-300">Cancel this request?</p>
                    </div>
                    <div className="px-3 py-3">
                      <p className="text-xs text-gray-600 dark:text-gray-400 mb-3">
                        Are you sure you want to cancel your relief request?
                      </p>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setShowCancelConfirm(false)}
                          className="flex-1 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 border border-gray-300 rounded-full font-medium text-xs transition-colors"
                        >
                          Keep it
                        </button>
                        <button
                          onClick={handleCancel}
                          className="flex-1 py-2 bg-red-500 hover:bg-red-600 text-white rounded-full font-medium text-xs transition-colors"
                        >
                          Yes, cancel
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-black/20 backdrop-blur-sm z-[998] transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
      />

      {/* Desktop — right side panel */}
      <div className={`hidden sm:block fixed right-0 top-0 h-screen w-96 bg-white dark:bg-gray-900 shadow-2xl z-[999] transition-transform duration-300 ease-out ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}>
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200/50 dark:border-gray-800/50 shrink-0">
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
              {isOwn ? 'Your Request Details' : 'Request Details'}
            </h2>
            <button onClick={onClose} className="p-1 hover:opacity-70 transition-opacity">
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>
          {content(false)}
        </div>
      </div>

      {/* Mobile — bottom sheet */}
      <div
        className={`sm:hidden fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-900 rounded-t-3xl shadow-2xl z-[999] transition-transform duration-300 ease-out flex flex-col ${isOpen ? 'translate-y-0' : 'translate-y-full'}`}
        style={{ maxHeight: '85vh' }}
      >
        <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-gray-100 shrink-0">
          <h2 className="text-base font-semibold text-gray-900">
            {isOwn ? 'Your Request Details' : 'Request Details'}
          </h2>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-100 transition-colors">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>
        {content(true)}
      </div>
    </>
  )
}

export default ReliefRequestDetailsPanel
