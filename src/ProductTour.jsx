import { useEffect, useRef } from 'react'
import { driver } from 'driver.js'
import 'driver.js/dist/driver.css'

function ProductTour({ isOpen, onClose, userName }) {
  const driverObjRef = useRef(null)
  const hasInitialized = useRef(false)

  useEffect(() => {
    if (!isOpen) {
      // Clean up when tour is closed
      if (driverObjRef.current) {
        driverObjRef.current.destroy()
        driverObjRef.current = null
        hasInitialized.current = false
      }
      return
    }

    // Prevent re-initialization if already running
    if (hasInitialized.current) return
    hasInitialized.current = true

    // Small delay to ensure DOM is ready
    const timer = setTimeout(() => {
      // Detect if mobile
      const isMobile = window.innerWidth < 640
      
      // Define steps based on device
      const steps = isMobile ? [
        {
          element: '.mobile-bottom-nav',
          popover: {
            title: `Welcome${userName ? `, ${userName.split(' ')[0]}` : ''}!`,
            description: "Let's take a quick tour of Embraze. This is your bottom navigation bar where you can access all features.",
            side: 'top',
            align: 'center'
          }
        },
        {
          popover: {
            title: 'Real-Time Emergency Map',
            description: 'This interactive map shows all active alerts and relief requests in your area. You can zoom, pan, and tap on markers to see details.',
            side: 'top',
            align: 'center'
          }
        },
        {
          element: '.mobile-alerts-button',
          popover: {
            title: 'View Alerts',
            description: 'Access all active and resolved emergency alerts from your community. You can respond to emergencies, offer help, or send your own SOS.',
            side: 'top',
            align: 'center'
          }
        },
        {
          element: '.mobile-ai-button',
          popover: {
            title: 'AI Assistant',
            description: 'Chat with our AI for emergency tips, safety advice, and quick actions. Get instant help 24/7.',
            side: 'top',
            align: 'center'
          }
        },
        {
          popover: {
            title: 'You\'re All Set!',
            description: 'Explore the app and stay safe. You can access your profile, view reports, and get help anytime from the bottom navigation.',
            side: 'top',
            align: 'center'
          }
        }
      ] : [
        {
          element: '.sidebar-container',
          popover: {
            title: `Welcome${userName ? `, ${userName.split(' ')[0]}` : ''}!`,
            description: "Let's take a quick tour of Embraze. This is your main navigation sidebar where you can access all features.",
            side: 'right',
            align: 'start'
          }
        },
        {
          popover: {
            title: 'Real-Time Emergency Map',
            description: 'This interactive map shows all active alerts and relief requests in your area. You can zoom, pan, and click on markers to see details.',
            side: 'top',
            align: 'center'
          }
        },
        {
          element: '.alerts-button',
          popover: {
            title: 'View Alerts',
            description: 'Access all active and resolved emergency alerts from your community. You can respond to emergencies, offer help, or send your own SOS.',
            side: 'right',
            align: 'start'
          }
        },
        {
          element: '.ai-button',
          popover: {
            title: 'AI Assistant',
            description: 'Chat with our AI for emergency tips, safety advice, and quick actions. Get instant help 24/7.',
            side: 'right',
            align: 'start'
          }
        },
        {
          popover: {
            title: 'You\'re All Set!',
            description: 'Explore the app and stay safe. You can access your profile, view statistics, and get help anytime from the sidebar.',
            side: 'top',
            align: 'center'
          }
        }
      ]
      
      driverObjRef.current = driver({
        showProgress: true,
        onHighlightStarted: (element, step, options) => {
          // Hide previous button on first step
          const prevBtn = document.querySelector('.driver-popover-prev-btn')
          if (prevBtn && options.state.activeIndex === 0) {
            prevBtn.style.display = 'none'
          } else if (prevBtn) {
            prevBtn.style.display = ''
          }
        },
        showButtons: ['next', 'previous', 'close'],
        popoverClass: 'embraze-tour-popover',
        steps,
        onDestroyStarted: () => {
          if (driverObjRef.current) {
            driverObjRef.current.destroy()
            driverObjRef.current = null
          }
          hasInitialized.current = false
          onClose()
        }
      })

      driverObjRef.current.drive()
    }, 100)

    return () => {
      clearTimeout(timer)
      if (driverObjRef.current) {
        driverObjRef.current.destroy()
        driverObjRef.current = null
      }
      hasInitialized.current = false
    }
  }, [isOpen])

  return (
    <>
      <style>{`
        /* Custom styling to match Embraze theme */
        
        /* Mobile-responsive popover */
        @media (max-width: 640px) {
          .driver-popover {
            max-width: calc(100vw - 32px) !important;
            margin: 0 16px !important;
          }
          
          .driver-popover-title {
            font-size: 16px !important;
          }
          
          .driver-popover-description {
            font-size: 13px !important;
          }
          
          .driver-popover-next-btn,
          .driver-popover-prev-btn {
            padding: 6px 16px !important;
            font-size: 13px !important;
          }
        }
        
        /* Pill-shaped buttons */
        .driver-popover-next-btn,
        .driver-popover-prev-btn {
          border-radius: 9999px !important;
          padding: 8px 20px !important;
          font-weight: 500 !important;
          font-size: 14px !important;
        }
        
        /* Next button - Solid blue matching app theme */
        .driver-popover-next-btn {
          background: #2563eb !important;
          color: white !important;
          box-shadow: 0 4px 12px rgba(37, 99, 235, 0.3) !important;
          border: none !important;
          text-shadow: none !important;
        }
        
        .driver-popover-next-btn:hover {
          background: #1d4ed8 !important;
          box-shadow: 0 8px 16px rgba(37, 99, 235, 0.4) !important;
        }
        
        /* Remove any pseudo-elements that might create duplicate text */
        .driver-popover-next-btn::before,
        .driver-popover-next-btn::after,
        .driver-popover-prev-btn::before,
        .driver-popover-prev-btn::after {
          display: none !important;
          content: none !important;
        }
        
        /* Hide arrow icons in buttons to prevent duplicate text */
        .driver-popover-next-btn svg,
        .driver-popover-prev-btn svg {
          display: none !important;
        }
        
        /* Ensure text has no background - target all possible elements */
        .driver-popover-next-btn,
        .driver-popover-next-btn *,
        .driver-popover-prev-btn,
        .driver-popover-prev-btn * {
          background-image: none !important;
        }
        
        .driver-popover-next-btn span,
        .driver-popover-next-btn svg,
        .driver-popover-prev-btn span,
        .driver-popover-prev-btn svg {
          background: none !important;
          background-color: transparent !important;
        }
        
        /* Previous button - Light gray */
        .driver-popover-prev-btn {
          background: #f3f4f6 !important;
          color: #374151 !important;
          border: none !important;
        }
        
        .driver-popover-prev-btn:hover {
          background: #e5e7eb !important;
        }
        
        /* Hide previous button on first step - try multiple selectors */
        .driver-active-element:first-child ~ .driver-popover .driver-popover-prev-btn,
        .driver-popover:has(.driver-popover-progress-text:contains("1 of")) .driver-popover-prev-btn,
        body:not(.driver-step-2):not(.driver-step-3):not(.driver-step-4):not(.driver-step-5) .driver-popover .driver-popover-prev-btn:first-of-type {
          display: none !important;
        }
        
        /* Close button styling */
        .driver-popover-close-btn {
          color: #9ca3af !important;
          font-size: 24px !important;
          font-weight: 400 !important;
          width: 32px !important;
          height: 32px !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
        }
        
        .driver-popover-close-btn:hover {
          color: #6b7280 !important;
          background: #f3f4f6 !important;
          border-radius: 8px !important;
        }
        
        /* Popover styling */
        .driver-popover {
          background: white !important;
          border-radius: 16px !important;
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15) !important;
          border: 1px solid #e5e7eb !important;
        }
        
        /* Title styling */
        .driver-popover-title {
          font-size: 18px !important;
          font-weight: 700 !important;
          color: #111827 !important;
        }
        
        /* Description styling */
        .driver-popover-description {
          font-size: 14px !important;
          color: #6b7280 !important;
          line-height: 1.5 !important;
        }
        
        /* Progress text */
        .driver-popover-progress-text {
          font-size: 12px !important;
          color: #9ca3af !important;
        }
      `}</style>
    </>
  )
}

export default ProductTour
