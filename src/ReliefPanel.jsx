import { useState } from 'react'
import { X, HandHeart, Clock, Package, UtensilsCrossed, Droplets, Pill, BedDouble, Tent, Shirt, Sparkles, User } from 'lucide-react'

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

function ReliefPanel({ isOpen, onClose, reliefRequests, onFulfill, onNavigate, onYourRequests, onRequestRelief, onViewDetails, currentUserId }) {
  const [cityFilter, setCityFilter] = useState('all')

  if (!isOpen) return null

  // Active (unfulfilled) requests only
  const activeRequests = reliefRequests.filter(r => r.status !== 'fulfilled' && r.status !== 'cancelled')

  // Current user's active request
  const myRequest = reliefRequests.find(r => r.userId === currentUserId && r.status !== 'cancelled' && r.status !== 'fulfilled')

  // Build city list from active requests only
  const cities = ['all', ...Array.from(new Set(activeRequests.map(r => r.city).filter(Boolean))).sort()]

  const filteredRequests = cityFilter === 'all'
    ? activeRequests
    : activeRequests.filter(r => r.city === cityFilter)

  return (
    <>
      {/* Desktop panel */}
      <div className={`hidden sm:flex fixed left-[68px] top-0 h-screen w-96 bg-white shadow-2xl z-[999] flex-col transition-transform duration-300 border-r border-gray-100 ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <PanelContent
          cityFilter={cityFilter} setCityFilter={setCityFilter}
          cities={cities} filteredRequests={filteredRequests}
          onClose={onClose} onFulfill={onFulfill}
          onNavigate={onNavigate} onYourRequests={onYourRequests}
          onRequestRelief={onRequestRelief}
          onViewDetails={onViewDetails}
          myRequest={myRequest}
          currentUserId={currentUserId}
        />
      </div>

      {/* Mobile bottom sheet */}
      <div className={`sm:hidden fixed inset-x-0 bottom-0 z-[900] bg-white dark:bg-gray-900 rounded-t-2xl shadow-2xl transition-transform duration-300 max-h-[85vh] flex flex-col ${isOpen ? 'translate-y-0' : 'translate-y-full'}`} style={{ minHeight: '75vh' }}>
        <PanelContent
          cityFilter={cityFilter} setCityFilter={setCityFilter}
          cities={cities} filteredRequests={filteredRequests}
          onClose={onClose} onFulfill={onFulfill}
          onNavigate={onNavigate} onYourRequests={onYourRequests}
          onRequestRelief={onRequestRelief}
          onViewDetails={onViewDetails}
          myRequest={myRequest}
          currentUserId={currentUserId}
        />
      </div>

      {/* Backdrop */}
      <div className={`fixed inset-0 z-[850] bg-black/20 backdrop-blur-sm transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} onClick={onClose} />
    </>
  )
}

function PanelContent({ cityFilter, setCityFilter, cities, filteredRequests, onClose, onFulfill, onNavigate, onYourRequests, onRequestRelief, onViewDetails, myRequest, currentUserId }) {
  return (
    <>
      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-gray-100 dark:border-gray-800 shrink-0">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">Relief & Donations</h2>
        </div>
        <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
          <X className="w-5 h-5 text-gray-500" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-4 py-3 min-h-0 flex flex-col">
        <RequestsTab
          cityFilter={cityFilter} setCityFilter={setCityFilter}
          cities={cities} filteredRequests={filteredRequests}
          onFulfill={onFulfill} onNavigate={onNavigate}
          onViewDetails={onViewDetails}
          currentUserId={currentUserId}
        />
      </div>

      {/* Footer button */}
      <div className="px-4 pb-5 pt-2 shrink-0 border-t border-gray-100 dark:border-gray-800">
        <button
          onClick={myRequest ? onYourRequests : onRequestRelief}
          className={`w-full py-2.5 rounded-full font-semibold text-sm transition-all active:scale-[0.98] flex items-center justify-center gap-2 group
            ${myRequest
              ? 'bg-blue-500 hover:bg-blue-600 text-white shadow-md shadow-blue-200 dark:shadow-blue-900/40'
              : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700 hover:border-blue-400 dark:hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400'
            }`}
        >
          {myRequest ? (
            'Your Request — Active'
          ) : (
            <>
              <HandHeart className="w-4 h-4" />
              Request Relief
            </>
          )}
        </button>
      </div>
    </>
  )
}

function RequestsTab({ cityFilter, setCityFilter, cities, filteredRequests, onFulfill, onNavigate, onViewDetails, currentUserId }) {
  return (
    <div className="space-y-3 pt-1 flex-1 flex flex-col">
      {/* City filter dropdown */}
      {filteredRequests.length > 0 && cities.length > 1 && (
        <select
          value={cityFilter}
          onChange={e => setCityFilter(e.target.value)}
          className="w-full px-3 py-2.5 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-gray-400 transition-colors appearance-none cursor-pointer shadow-sm"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%236b7280'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E")`,
            backgroundRepeat: 'no-repeat',
            backgroundPosition: 'right 0.5rem center',
            backgroundSize: '1.25rem'
          }}
        >
          {cities.map(city => (
            <option key={city} value={city}>
              {city === 'all' ? 'All Locations' : city}
            </option>
          ))}
        </select>
      )}

      {filteredRequests.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-gray-400 dark:text-gray-600">
          <Package className="w-10 h-10 mx-auto mb-2 opacity-40" />
          <p className="text-sm">No active relief requests</p>
        </div>
      ) : (
        filteredRequests.map(req => (
          <RequestCard key={req.id} req={req} onFulfill={onFulfill} onNavigate={onNavigate} onViewDetails={onViewDetails} currentUserId={currentUserId} />
        ))
      )}
    </div>
  )
}

function RequestCard({ req, onFulfill, onNavigate, onViewDetails, currentUserId }) {
  const types = req.types || [req.type]
  const primarySupply = SUPPLY_LABELS[types[0]] || SUPPLY_LABELS.other
  const PrimaryIcon = primarySupply.icon
  const isOwn = req.userId === currentUserId
  const alreadyFulfilling = req.fulfillers && req.fulfillers[currentUserId]
  const fulfillerCount = req.fulfillers ? Object.keys(req.fulfillers).length : 0

  return (
    <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 hover:shadow-md transition-all">
      {/* Card Header */}
      <div className="flex items-start gap-2">
        <div className="w-7 h-7 rounded-full bg-purple-50 dark:bg-purple-900/30 flex items-center justify-center shrink-0">
          <User className="w-4 h-4 text-purple-500 dark:text-purple-400" strokeWidth={2} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 mb-0.5">
            <div className="flex items-start gap-1.5 flex-wrap">
              <p className="text-xs font-semibold text-gray-900 dark:text-white break-words max-w-[140px]">{req.name}</p>
              {fulfillerCount > 0 && (
                <span className="px-1.5 py-0.5 bg-green-100 text-green-700 text-xs font-semibold rounded-full flex-shrink-0">
                  {fulfillerCount} {fulfillerCount === 1 ? 'helper' : 'helpers'}
                </span>
              )}
            </div>
            <span className="text-xs text-gray-400 shrink-0">{getRelativeTime(req.createdAt)}</span>
          </div>
          <div className="flex flex-wrap gap-1 mt-0.5">
            {types.map(t => {
              const s = SUPPLY_LABELS[t] || SUPPLY_LABELS.other
              return (
                <span key={t} className="text-[10px] font-medium text-purple-600 dark:text-purple-400 uppercase tracking-wide">
                  {s.label}
                </span>
              )
            }).reduce((acc, el, i) => i === 0 ? [el] : [...acc, <span key={`sep-${i}`} className="text-[10px] text-gray-300 dark:text-gray-600">·</span>, el], [])}
          </div>
        </div>
      </div>

      {/* Action row */}
      <div className="pt-1.5 border-t border-gray-100">
        <button
          onClick={() => onViewDetails(req)}
          className="w-full py-1.5 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-full font-medium text-xs transition-colors border border-gray-200 dark:border-gray-700"
        >
          View Details
        </button>
      </div>
    </div>
  )
}

export default ReliefPanel
