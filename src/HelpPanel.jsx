import { useState, useRef, useLayoutEffect } from 'react'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { Phone, ChevronDown } from 'lucide-react'

const HOTLINES = [
  { name: '911 Emergency Hotline', number: '911' },
  { name: 'Philippine National Police', number: '117' },
  { name: 'Bureau of Fire Protection', number: '160' },
  { name: 'Philippine Red Cross', number: '143' },
  { name: 'DSWD Hotline', number: '1551' },
]

const FAQS = [
  {
    q: 'How do I send an SOS alert?',
    a: 'Tap the blue "Ask Assistance" button at the bottom of the map. Choose your emergency type and your location will be shared with responders.'
  },
  {
    q: 'What do the alert colors mean?',
    a: 'Blue: New (0–5 min) · Orange: Waiting (5–15 min) · Red: Critical (15+ min) · Green: Resolved'
  },
  {
    q: 'How do I mark an alert as resolved?',
    a: 'Open your alert details and tap the green "RESOLVED" button. This updates your status for all users.'
  },
  {
    q: 'What happens if no one responds?',
    a: 'Alerts auto-resolve after 2 hours. Always call 911 for life-threatening emergencies.'
  },
  {
    q: 'Can I see other people\'s alerts?',
    a: 'Yes. All active alerts appear in the Alerts panel. You can view details and navigate to their location.'
  },
  {
    q: 'How do I update my profile?',
    a: 'Click your profile avatar in the sidebar, then tap "Edit Profile" to update your name, phone, and email.'
  },
  {
    q: 'What can the AI assistant help with?',
    a: 'The AI can give emergency guidance, safety tips, help you find nearby services, and answer questions about the app.'
  },
  {
    q: 'How is my data protected?',
    a: 'We use Firebase Authentication and HTTPS encryption. Your data is only shared when you create an alert. See our Privacy Policy for details.'
  },
]

const TIPS = [
  'Tap the map to drop a pin for your alert location',
  'Use the theme toggle in the sidebar to switch map styles',
  'Your location is shown as a blue pulsing dot on the map',
  'Long-press an alert marker to see quick actions',
  'The AI assistant can suggest nearby hospitals and hotlines',
]

function HelpPanel({ isOpen, onClose, onOpenPrivacyPolicy, onOpenTermsOfService }) {
  const [expandedFaq, setExpandedFaq] = useState(null)
  const desktopScrollRef = useRef(null)
  const mobileScrollRef = useRef(null)
  const savedScrollRef = useRef({})

  useLayoutEffect(() => {
    if (savedScrollRef.current.desktop != null && desktopScrollRef.current) {
      desktopScrollRef.current.scrollTop = savedScrollRef.current.desktop
      savedScrollRef.current.desktop = null
    }
    if (savedScrollRef.current.mobile != null && mobileScrollRef.current) {
      mobileScrollRef.current.scrollTop = savedScrollRef.current.mobile
      savedScrollRef.current.mobile = null
    }
  })

  const toggleFaq = (index) => {
    if (desktopScrollRef.current) savedScrollRef.current.desktop = desktopScrollRef.current.scrollTop
    if (mobileScrollRef.current) savedScrollRef.current.mobile = mobileScrollRef.current.scrollTop
    setExpandedFaq(prev => prev === index ? null : index)
  }

  const content = (
    <div className="space-y-4">
      {/* Emergency Hotlines */}
      <div>
        <h3 className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 px-1">
          Emergency Hotlines
        </h3>
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 overflow-hidden divide-y divide-gray-100 dark:divide-gray-700">
          {HOTLINES.map((h, i) => (
            <div key={i} className="flex items-center justify-between px-4 py-2.5">
              <span className="text-xs text-gray-700 dark:text-gray-300">{h.name}</span>
              <a
                href={`tel:${h.number}`}
                className="flex items-center gap-1 text-xs font-semibold text-blue-500 hover:text-blue-600 transition-colors"
              >
                <Phone className="w-3 h-3" />
                {h.number}
              </a>
            </div>
          ))}
        </div>
      </div>

      {/* FAQs */}
      <div>
        <h3 className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 px-1">
          Frequently Asked Questions
        </h3>
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 overflow-hidden divide-y divide-gray-100 dark:divide-gray-700">
          {FAQS.map((faq, i) => {
            const isOpen = expandedFaq === i
            return (
              <div key={i}>
                <button
                  onMouseDown={e => e.preventDefault()}
                  onClick={() => toggleFaq(i)}
                  className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                >
                  <span className={`text-xs font-medium pr-3 ${isOpen ? 'text-blue-600 dark:text-blue-400' : 'text-gray-800 dark:text-gray-200'}`}>
                    {faq.q}
                  </span>
                  <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180 text-blue-500' : 'text-gray-400'}`} />
                </button>
                <div className={`grid transition-all duration-200 ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
                  <div className="min-h-0 overflow-hidden">
                    <p className="px-4 pb-3 text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                      {faq.a}
                    </p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Quick Tips */}
      <div>
        <h3 className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 px-1">
          Quick Tips
        </h3>
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700">
          {TIPS.map((tip, i) => (
            <div key={i} className="flex gap-2.5 px-4 py-2.5">
              <span className="mt-[5.5px] w-1.5 h-1.5 rounded-full bg-blue-400 shrink-0" />
              <span className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed flex-1">{tip}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Legal */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 overflow-hidden divide-y divide-gray-100 dark:divide-gray-700">
        <button
          onClick={() => { onClose(); onOpenPrivacyPolicy?.() }}
          className="w-full text-left px-4 py-3 text-xs text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
        >
          Privacy Policy
        </button>
        <button
          onClick={() => { onClose(); onOpenTermsOfService?.() }}
          className="w-full text-left px-4 py-3 text-xs text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
        >
          Terms of Service
        </button>
      </div>

      <div className="pb-2" />
    </div>
  )

  return (
    <>
      {/* Mobile backdrop */}
      <div
        className={`fixed inset-0 bg-black/20 backdrop-blur-sm z-[999] transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
      />

      {/* Desktop panel */}
      <div className={`hidden sm:flex flex-col fixed left-[68px] top-0 h-screen w-96 bg-gray-50 dark:bg-gray-900 shadow-2xl z-[999] transition-transform duration-300 ease-out ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-gray-100 dark:border-gray-800 shrink-0">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">Help & Support</h2>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
            <XMarkIcon className="w-5 h-5 text-gray-500 dark:text-gray-400" strokeWidth={2.5} />
          </button>
        </div>
        <div ref={desktopScrollRef} className="flex-1 overflow-y-auto p-4 min-h-0">
          {content}
        </div>
      </div>

      {/* Mobile bottom sheet */}
      <div
        className={`sm:hidden fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-900 rounded-t-3xl shadow-2xl z-[999] transition-transform duration-300 ease-out flex flex-col ${isOpen ? 'translate-y-0' : 'translate-y-full'}`}
        style={{ maxHeight: '85vh', minHeight: '75vh' }}
      >
        <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-gray-100 dark:border-gray-800 shrink-0">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">Help & Support</h2>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
            <XMarkIcon className="w-5 h-5 text-gray-500 dark:text-gray-400" strokeWidth={2.5} />
          </button>
        </div>
        <div ref={mobileScrollRef} className="flex-1 overflow-y-auto p-4 min-h-0">
          {content}
        </div>
      </div>
    </>
  )
}

export default HelpPanel
