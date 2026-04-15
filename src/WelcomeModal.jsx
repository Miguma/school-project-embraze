import { XMarkIcon, ArrowRightIcon, ArrowLeftIcon, HandRaisedIcon, BellAlertIcon, MapPinIcon, ChatBubbleLeftRightIcon, UserGroupIcon } from '@heroicons/react/24/outline'
import { useState, useEffect } from 'react'

function WelcomeModal({ isOpen, onClose, onOpenAIChat, userName }) {
  const [currentPage, setCurrentPage] = useState(0)
  const [isTransitioning, setIsTransitioning] = useState(false)

  // Reset to first page when modal opens
  useEffect(() => {
    if (isOpen) {
      setCurrentPage(0)
    }
  }, [isOpen])

  if (!isOpen) return null

  const totalPages = 5

  const handleNext = () => {
    if (currentPage < totalPages - 1) {
      setIsTransitioning(true)
      setTimeout(() => {
        setCurrentPage(currentPage + 1)
        setIsTransitioning(false)
      }, 200)
    }
  }

  const handleBack = () => {
    if (currentPage > 0) {
      setIsTransitioning(true)
      setTimeout(() => {
        setCurrentPage(currentPage - 1)
        setIsTransitioning(false)
      }, 200)
    }
  }

  const pages = [
    {
      icon: HandRaisedIcon,
      iconColor: 'text-blue-600',
      bgColor: 'bg-blue-50',
      title: `Welcome${userName ? `, ${userName.split(' ')[0]}` : ''}!`,
      description: 'Your safety network is ready.',
      details: 'Embraze connects you with help when it matters most. Report emergencies, get real-time assistance, and stay safe.'
    },
    {
      icon: BellAlertIcon,
      iconColor: 'text-red-600',
      bgColor: 'bg-red-50',
      title: 'Send Emergency Alerts',
      description: 'Get help instantly with one tap.',
      details: 'Click the "Ask Assistance" button to send an SOS, report accidents, or request emergency rescue. Your location is shared automatically.'
    },
    {
      icon: MapPinIcon,
      iconColor: 'text-green-600',
      bgColor: 'bg-green-50',
      title: 'Real-Time Location Tracking',
      description: 'See active alerts on the map.',
      details: 'View all nearby emergencies in real-time. Navigate to locations, offer help, and stay informed about your community.'
    },
    {
      icon: ChatBubbleLeftRightIcon,
      iconColor: 'text-purple-600',
      bgColor: 'bg-purple-50',
      title: 'AI Assistant',
      description: 'Get instant guidance and support.',
      details: 'Chat with our AI for emergency tips and safety advice. Available 24/7 to help you stay safe.'
    },
    {
      icon: UserGroupIcon,
      iconColor: 'text-orange-600',
      bgColor: 'bg-orange-50',
      title: 'Community Response',
      description: 'Help others in need.',
      details: 'View alerts from your community, respond to emergencies, and be part of a network that cares. Together, we keep everyone safe.'
    }
  ]

  const currentPageData = pages[currentPage]
  const PageIcon = currentPageData.icon

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/40 backdrop-blur-md z-[9998] animate-fade-in"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full animate-slide-up overflow-hidden relative border border-gray-100">
          {/* Content Container - Fixed height */}
          <div className="relative h-[450px] flex flex-col">
            {/* Skip Button - Top Left */}
            <button
              onClick={onClose}
              className="absolute top-4 left-5 text-gray-400 hover:text-gray-600 text-xs font-light transition-all duration-200 tracking-wide"
            >
              Skip
            </button>

            {/* Close Button - Top Right */}
            <button
              onClick={onClose}
              className="absolute top-4 right-5 p-1 hover:bg-gray-100/50 rounded-full transition-all duration-200 group"
            >
              <XMarkIcon className="w-4 h-4 text-gray-400 group-hover:text-gray-600 transition-colors stroke-[2]" />
            </button>

            {/* Page Content - Centered */}
            <div className={`flex-1 flex flex-col justify-center px-6 py-10 text-center transition-opacity duration-300 ${isTransitioning ? 'opacity-0' : 'opacity-100'}`}>
              {/* Icon with gradient background */}
              <div className="mb-5 flex justify-center">
                <div className={`relative ${currentPageData.bgColor} p-5 rounded-2xl shadow-lg`}>
                  {/* Subtle gradient overlay */}
                  <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent rounded-2xl"></div>
                  <PageIcon className={`relative w-14 h-14 ${currentPageData.iconColor} stroke-[1.5]`} />
                </div>
              </div>

              {/* Title */}
              <h2 className="text-xl font-bold text-gray-900 mb-2 tracking-tight">
                {currentPageData.title}
              </h2>

              {/* Description */}
              <p className="text-sm text-gray-700 font-medium mb-2">
                {currentPageData.description}
              </p>

              {/* Details */}
              <p className="text-xs text-gray-500 leading-relaxed max-w-xs mx-auto mb-6">
                {currentPageData.details}
              </p>

              {/* Action Buttons - Side by Side */}
              <div className="flex gap-2 mt-5">
                {currentPage === totalPages - 1 ? (
                  // Last page - Get Started button only
                  <button
                    onClick={onClose}
                    className="flex-1 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-full font-medium transition-all duration-200 text-sm shadow-lg shadow-blue-500/30 hover:shadow-xl hover:shadow-blue-500/40"
                  >
                    Get Started
                  </button>
                ) : (
                  // Other pages - Back and Next buttons
                  <>
                    <button
                      onClick={handleBack}
                      disabled={currentPage === 0}
                      className={`flex-1 py-2.5 rounded-full font-medium transition-all duration-200 flex items-center justify-center gap-1.5 text-sm ${
                        currentPage === 0
                          ? 'bg-gray-50 text-gray-300 cursor-not-allowed'
                          : 'bg-gray-50 text-gray-700 hover:bg-gray-100 hover:shadow-md'
                      }`}
                    >
                      <ArrowLeftIcon className="w-3.5 h-3.5" />
                      Back
                    </button>
                    <button
                      onClick={handleNext}
                      className="flex-1 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-full font-medium transition-all duration-200 flex items-center justify-center gap-1.5 text-sm shadow-lg shadow-blue-500/30 hover:shadow-xl hover:shadow-blue-500/40"
                    >
                      Next
                      <ArrowRightIcon className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>

              {/* Page Indicators */}
              <div className="flex justify-center gap-2 mt-5">
                {Array.from({ length: totalPages }).map((_, index) => (
                  <button
                    key={index}
                    onClick={() => {
                      setIsTransitioning(true)
                      setTimeout(() => {
                        setCurrentPage(index)
                        setIsTransitioning(false)
                      }, 200)
                    }}
                    className={`rounded-full transition-all duration-300 ${
                      index === currentPage 
                        ? 'w-8 h-1.5 bg-gradient-to-r from-blue-600 to-blue-700' 
                        : 'w-1.5 h-1.5 bg-gray-300 hover:bg-gray-400 hover:w-3'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

export default WelcomeModal
