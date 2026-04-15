import { Car, Siren, AlertTriangle, HandHeart, Package, UtensilsCrossed, Droplets, Pill, BedDouble, Tent, Shirt, Sparkles, X } from 'lucide-react'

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
  if (m < 1) return 'just now'
  if (m < 60) return `${m}m ago`
  if (h < 24) return `${h}hr ago`
  return `${Math.floor(h / 24)}d ago`
}

function AlertCard({ alert, onShowDetails }) {
  if (!alert) return null

  const getColors = () => {
    if (alert.situation?.includes('Road Accident'))   return { icon: 'bg-blue-50',   text: 'text-blue-600' }
    if (alert.situation?.includes('Fire Alarm'))      return { icon: 'bg-orange-50', text: 'text-orange-600' }
    if (alert.situation?.includes('Crime'))          return { icon: 'bg-violet-50', text: 'text-violet-600' }
    return                                                   { icon: 'bg-red-50',    text: 'text-red-600' }
  }

  const getIcon = () => {
    if (alert.situation?.includes('Road Accident'))   return <Car className="w-4 h-4 text-blue-500 stroke-[2]" />
    if (alert.situation?.includes('Fire Alarm'))      return <AlertTriangle className="w-4 h-4 text-orange-500 stroke-[2]" />
    if (alert.situation?.includes('Crime'))          return <Siren className="w-4 h-4 text-violet-500 stroke-[2]" />
    return <Siren className="w-4 h-4 text-red-500 stroke-[2]" />
  }

  const getLabel = () => {
    if (alert.situation?.includes('Road Accident'))    return 'ROAD ACCIDENT'
    if (alert.situation?.includes('Emergency Rescue')) return 'EMERGENCY RESCUE'
    if (alert.situation?.includes('Fire Alarm'))       return 'FIRE ALARM'
    if (alert.situation?.includes('Crime'))           return 'CRIME'
    return 'EMERGENCY ALERT'
  }

  const c = getColors()

  return (
    <div className={`bg-white border border-gray-200 rounded-xl p-3 space-y-2 shadow-sm transition-all`}>
      <div className="flex items-start gap-2">
        <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${c.icon}`}>
          {getIcon()}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 mb-0.5">
            <h3 className="font-semibold text-gray-900 text-xs break-words max-w-[140px]">{alert.name}</h3>
            <span className="text-xs text-gray-500 flex-shrink-0">{getRelativeTime(alert.createdAt)}</span>
          </div>
          <p className={`text-xs font-medium ${c.text} truncate`}>{getLabel()}</p>
        </div>
      </div>
      <div className="pt-1.5 border-t border-gray-100">
        <button
          onClick={() => onShowDetails(alert)}
          className="w-full py-1.5 bg-gray-50 hover:bg-gray-100 text-gray-700 rounded-full font-medium text-xs transition-colors border border-gray-200 hover:border-gray-300 focus:outline-none"
        >
          View Details
        </button>
      </div>
    </div>
  )
}

function ReliefCard({ req, onViewDetails }) {
  if (!req) return null
  const types = req.types || [req.type]

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-3 space-y-2 shadow-sm transition-all">
      <div className="flex items-start gap-2">
        <div className="w-7 h-7 rounded-full bg-purple-50 flex items-center justify-center flex-shrink-0">
          <HandHeart className="w-4 h-4 text-purple-500 stroke-[2]" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 mb-0.5">
            <p className="text-xs font-semibold text-gray-900 break-words max-w-[140px]">{req.name}</p>
            <span className="text-xs text-gray-500 flex-shrink-0">{getRelativeTime(req.createdAt)}</span>
          </div>
          <div className="flex flex-wrap gap-1 mt-0.5">
            {types.map((t, i) => {
              const s = SUPPLY_LABELS[t] || SUPPLY_LABELS.other
              return (
                <span key={t} className="text-[10px] font-medium text-purple-600 uppercase tracking-wide">
                  {i > 0 && <span className="text-gray-300 mr-1">·</span>}{s.label}
                </span>
              )
            })}
          </div>
        </div>
      </div>
      <div className="pt-1.5 border-t border-gray-100">
        <button
          onClick={() => onViewDetails(req)}
          className="w-full py-1.5 bg-gray-50 hover:bg-gray-100 text-gray-700 rounded-full font-medium text-xs transition-colors border border-gray-200 hover:border-gray-300 focus:outline-none"
        >
          View Details
        </button>
      </div>
    </div>
  )
}

function ClusterPanel({ isOpen, onClose, items, onShowAlertDetails, onShowReliefDetails }) {
  if (!items || items.length === 0) return null

  const alerts = items.filter(i => i.type === 'alert' && i.alert)
  const reliefs = items.filter(i => i.type === 'relief' && i.relief)
  const total = alerts.length + reliefs.length

  const listContent = (
    <div className="flex-1 overflow-y-auto p-5 space-y-4">
      {alerts.length > 0 && (
        <div className="space-y-2.5">
          <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Alerts</p>
          {alerts.map((item, i) => (
            <AlertCard
              key={item.alert?.id || i}
              alert={item.alert}
              onShowDetails={(a) => { onClose(); onShowAlertDetails(a) }}
            />
          ))}
        </div>
      )}
      {reliefs.length > 0 && (
        <div className="space-y-2.5">
          <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Relief Requests</p>
          {reliefs.map((item, i) => (
            <ReliefCard
              key={item.relief?.id || i}
              req={item.relief}
              onViewDetails={(r) => { onClose(); onShowReliefDetails(r) }}
            />
          ))}
        </div>
      )}
    </div>
  )

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-black/20 backdrop-blur-sm z-[999] transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
      />

      {/* Desktop — slides in from right */}
      <div
        className={`hidden sm:block fixed right-0 top-0 h-screen w-96 bg-gradient-to-b from-white to-gray-50 shadow-2xl z-[999] transition-transform duration-300 ease-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-gray-100">
            <div>
              <h2 className="text-base font-semibold text-gray-900">At this location</h2>
              <p className="text-xs text-gray-400 mt-0.5">{total} {total === 1 ? 'item' : 'items'} nearby</p>
            </div>
            <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-100 transition-colors">
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>

          {listContent}
        </div>
      </div>

      {/* Mobile — bottom sheet (same as AlertsPanel) */}
      <div
        className={`sm:hidden fixed bottom-0 left-0 right-0 bg-white rounded-t-3xl shadow-2xl z-[999] transition-transform duration-300 ease-out flex flex-col ${
          isOpen ? 'translate-y-0' : 'translate-y-full'
        }`}
        style={{ maxHeight: '85vh', minHeight: '75vh' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-gray-100 flex-shrink-0">
          <div>
            <h2 className="text-base font-semibold text-gray-900">At this location</h2>
            <p className="text-xs text-gray-400 mt-0.5">{total} {total === 1 ? 'item' : 'items'} nearby</p>
          </div>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-100 transition-colors">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {listContent}
      </div>
    </>
  )
}

export default ClusterPanel
