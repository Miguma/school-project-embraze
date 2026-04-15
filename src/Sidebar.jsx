import { useState, useEffect } from 'react'
import {
  BellIcon,
  SparklesIcon,
  QuestionMarkCircleIcon,
  MapIcon,
  MoonIcon,
  SunIcon,
} from '@heroicons/react/24/outline'
import { BarChart3, HandHeart } from 'lucide-react'
import { useUser } from './UserContext'

// Nav items for the rail
const NAV_ITEMS = [
  { id: 'alerts',     icon: BellIcon,                label: 'Alerts' },
  { id: 'relief',     icon: HandHeart,               label: 'Relief',    isLucide: true },
  { id: 'assistant',  icon: SparklesIcon,             label: 'Assistant', isAI: true },
  { id: 'reports',    icon: BarChart3,                label: 'Reports',   isLucide: true },
  { id: 'help',       icon: QuestionMarkCircleIcon,   label: 'Help' },
]

const THEMES = [
  { id: 'positron', name: 'Positron',    icon: MapIcon,  isDefault: true },
  { id: 'light',    name: 'Voyager',     icon: SunIcon },
  { id: 'dark',     name: 'Dark Matter', icon: MoonIcon },
]

function Sidebar({
  onProfileClick, onAlertsClick, onAIChatClick, onStatisticsClick, onHelpClick,
  onReliefClick, onThemeChange, currentTheme,
  unreadCount = 0, unreadReliefCount = 0,
  isProfileOpen, isAlertsOpen, isAIChatOpen, isStatisticsOpen, isHelpOpen,
  isDetailsOpen, isReliefOpen, isReliefDetailsOpen, clusterPanelOpen,
  navigationActive = false, hideAssistance = false,
}) {
  const { user, getInitials } = useUser()
  const [showThemeMenu, setShowThemeMenu] = useState(false)

  // Derive active item from open-state props
  const activeItem =
    isAlertsOpen     ? 'alerts'    :
    isReliefOpen     ? 'relief'    :
    isAIChatOpen     ? 'assistant' :
    isStatisticsOpen ? 'reports'   :
    isHelpOpen       ? 'help'      : null

  const handleNavClick = (id) => {
    if (id === 'alerts')    onAlertsClick?.()
    if (id === 'relief')    onReliefClick?.()
    if (id === 'assistant') onAIChatClick?.()
    if (id === 'reports')   onStatisticsClick?.()
    if (id === 'help')      onHelpClick?.()
  }

  const handleThemeSelect = (theme) => {
    onThemeChange(theme.id)
    setShowThemeMenu(false)
  }

  // Close theme menu on outside click
  useEffect(() => {
    if (!showThemeMenu) return
    const handler = (e) => {
      if (!e.target.closest('.theme-menu-container')) setShowThemeMenu(false)
    }
    document.addEventListener('click', handler)
    return () => document.removeEventListener('click', handler)
  }, [showThemeMenu])

  const anyPanelOpen = isProfileOpen || isAlertsOpen || isAIChatOpen || isStatisticsOpen ||
    isHelpOpen || isDetailsOpen || isReliefOpen || isReliefDetailsOpen || clusterPanelOpen

  return (
    <>
      {/* ── Desktop Rail ─────────────────────────────────────── */}
      <div className="sidebar-container hidden sm:flex flex-col fixed left-0 top-0 h-screen w-[68px] bg-white border-r border-gray-100 shadow-sm z-[1000] justify-between py-3 px-1.5">

        {/* Hidden SVG defs for AI gradient */}
        <svg width="0" height="0" style={{ position: 'absolute', overflow: 'hidden' }}>
          <defs>
            <linearGradient id="ai-grad-sidebar" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#06b6d4" />
              <stop offset="50%" stopColor="#3b82f6" />
              <stop offset="100%" stopColor="#ec4899" />
            </linearGradient>
          </defs>
        </svg>

        {/* Rail top */}
        <div className="flex flex-col items-center gap-0.5">
          {/* Profile avatar */}
          <button
            onClick={onProfileClick}
            className="w-12 flex flex-col items-center justify-center gap-1 py-1.5 px-1 transition-all active:scale-95"
          >
            <div className={`rounded-full border-2 transition-all ${isProfileOpen ? 'border-gray-300' : 'border-transparent hover:border-gray-200'}`}>
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.name} className="w-8 h-8 rounded-full object-cover" />
              ) : user.photoURL ? (
                <img src={user.photoURL} alt={user.name} className="w-8 h-8 rounded-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white font-bold text-xs">
                  {getInitials(user.name)}
                </div>
              )}
            </div>
            <span className="text-[9.5px] font-medium text-gray-500 leading-none">Profile</span>
          </button>

          {/* Divider */}
          <div className="w-7 h-px bg-gray-100 my-1.5" />

          {/* Nav items */}
          <nav className="flex flex-col items-center gap-0.5 w-full">
            {NAV_ITEMS.map((item) => {
              const isActive = activeItem === item.id
              const buttonClass = item.id === 'alerts' ? 'alerts-button' : item.id === 'assistant' ? 'ai-button' : ''
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  className={`${buttonClass} w-12 flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-full transition-all active:scale-95 relative ${
                    isActive
                      ? 'bg-blue-50 text-blue-600'
                      : 'text-gray-500 hover:bg-gray-100 hover:text-gray-800'
                  }`}
                >
                  {item.isAI ? (
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="url(#ai-grad-sidebar)" xmlns="http://www.w3.org/2000/svg">
                      <path d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.892 20.567L16.5 21.75l-.392-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.392a2.25 2.25 0 001.423-1.423l.392-1.183.392 1.183a2.25 2.25 0 001.423 1.423l1.183.392-1.183.392a2.25 2.25 0 00-1.423 1.423z" />
                    </svg>
                  ) : item.isLucide ? (
                    <item.icon className="w-5 h-5 stroke-[2]" />
                  ) : (
                    <item.icon className="w-5 h-5 stroke-[2]" />
                  )}

                  {/* Label */}
                  {item.isAI ? (
                    <span className="text-[9.5px] font-medium leading-none" style={{ background: 'linear-gradient(to right,#06b6d4,#ec4899)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                      {item.label}
                    </span>
                  ) : (
                    <span className="text-[9.5px] font-medium leading-none">{item.label}</span>
                  )}

                  {/* Unread badge */}
                  {item.id === 'alerts' && unreadCount > 0 && (
                    <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                  {item.id === 'relief' && unreadReliefCount > 0 && (
                    <span className="absolute top-1 right-1 w-4 h-4 bg-blue-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                      {unreadReliefCount > 9 ? '9+' : unreadReliefCount}
                    </span>
                  )}
                </button>
              )
            })}
          </nav>
        </div>

        {/* Rail bottom — map theme toggle */}
        <div className="flex flex-col items-center theme-menu-container relative">
          <button
            onClick={() => setShowThemeMenu(m => !m)}
            className="w-12 flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-full text-gray-500 hover:bg-gray-100 hover:text-gray-800 transition-all active:scale-95"
          >
            <MapIcon className="w-5 h-5 stroke-[2]" />
            <span className="text-[9.5px] font-medium leading-none">Map</span>
          </button>

          {showThemeMenu && (
            <div className="absolute bottom-0 left-[calc(100%+10px)] bg-white rounded-[14px] shadow-[0_12px_40px_rgba(0,0,0,0.12),0_2px_8px_rgba(0,0,0,0.06)] border border-black/[0.11] p-1.5 min-w-[152px] z-[1001] animate-theme-menu">
              <p className="px-3 pt-1 pb-1.5 text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Map Styles</p>
              {THEMES.map((theme) => (
                <button
                  key={theme.id}
                  onClick={() => handleThemeSelect(theme)}
                  className={`w-full text-left px-3 py-[9px] rounded-[6px] text-[13px] font-medium transition-colors ${
                    currentTheme === theme.id
                      ? 'bg-blue-50 text-blue-600'
                      : 'text-gray-800 hover:bg-gray-100'
                  }`}
                >
                  {theme.name}
                  {theme.isDefault && (
                    <span className="ml-1.5 text-[10px] font-semibold text-gray-400">Default</span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Mobile bottom nav bar ─────────────────────────────── */}
      <div className={`mobile-bottom-nav sm:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-[0_-4px_20px_rgba(0,0,0,0.1)] z-[1000] transition-transform duration-300 ${anyPanelOpen ? 'translate-y-full' : 'translate-y-0'}`}>
        <div className="flex items-center justify-around px-2 py-2">
          {/* Alerts */}
          <button onClick={onAlertsClick} className="mobile-alerts-button flex flex-col items-center gap-1 p-2 active:scale-95 relative" style={{ WebkitTapHighlightColor: 'transparent' }}>
            <BellIcon className={`w-6 h-6 stroke-[2] ${isAlertsOpen ? 'text-blue-600' : 'text-gray-600'}`} />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
            <span className={`text-[10px] font-medium ${isAlertsOpen ? 'text-blue-600' : 'text-gray-600'}`}>Alerts</span>
          </button>

          {/* Relief */}
          <button onClick={onReliefClick} className="mobile-relief-button flex flex-col items-center gap-1 p-2 active:scale-95 relative" style={{ WebkitTapHighlightColor: 'transparent' }}>
            <HandHeart className={`w-6 h-6 stroke-[2] ${isReliefOpen ? 'text-blue-600' : 'text-gray-600'}`} />
            {unreadReliefCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-blue-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                {unreadReliefCount > 9 ? '9+' : unreadReliefCount}
              </span>
            )}
            <span className={`text-[10px] font-medium ${isReliefOpen ? 'text-blue-600' : 'text-gray-600'}`}>Relief</span>
          </button>

          {/* Reports */}
          <button onClick={onStatisticsClick} className="mobile-reports-button flex flex-col items-center gap-1 p-2 active:scale-95" style={{ WebkitTapHighlightColor: 'transparent' }}>
            <BarChart3 className={`w-6 h-6 stroke-[2] ${isStatisticsOpen ? 'text-blue-600' : 'text-gray-600'}`} />
            <span className={`text-[10px] font-medium ${isStatisticsOpen ? 'text-blue-600' : 'text-gray-600'}`}>Reports</span>
          </button>

          {/* Assistant */}
          <button onClick={onAIChatClick} className="mobile-ai-button flex flex-col items-center gap-1 p-2 active:scale-95" style={{ WebkitTapHighlightColor: 'transparent' }}>
            <svg className="w-6 h-6" viewBox="0 0 24 24" fill="url(#ai-grad-mobile)" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="ai-grad-mobile" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#06b6d4" />
                  <stop offset="50%" stopColor="#3b82f6" />
                  <stop offset="100%" stopColor="#ec4899" />
                </linearGradient>
              </defs>
              <path d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.892 20.567L16.5 21.75l-.392-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.392a2.25 2.25 0 001.423-1.423l.392-1.183.392 1.183a2.25 2.25 0 001.423 1.423l1.183.392-1.183.392a2.25 2.25 0 00-1.423 1.423z" />
            </svg>
            <span className="text-[10px] font-medium" style={{ background: 'linear-gradient(to right,#06b6d4,#ec4899)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Assistant</span>
          </button>

          {/* Profile */}
          <button onClick={onProfileClick} className="mobile-profile-button flex flex-col items-center gap-1 p-2 active:scale-95" style={{ WebkitTapHighlightColor: 'transparent' }}>
            <div className={`rounded-full border-2 transition-all ${isProfileOpen ? 'border-blue-500' : 'border-transparent'}`}>
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.name} className="w-6 h-6 rounded-full object-cover" />
              ) : user.photoURL ? (
                <img src={user.photoURL} alt={user.name} className="w-6 h-6 rounded-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <div className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white font-bold text-[10px]">
                  {getInitials(user.name)}
                </div>
              )}
            </div>
            <span className={`text-[10px] font-medium ${isProfileOpen ? 'text-blue-600' : 'text-gray-600'}`}>Profile</span>
          </button>
        </div>
      </div>
    </>
  )
}

export default Sidebar
