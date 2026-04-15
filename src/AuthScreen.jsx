import { useState } from 'react'
import GlobeCanvas from './GlobeCanvas'

const GoogleIcon = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" {...props}>
    <g>
      <path d="M12.479,14.265v-3.279h11.049c0.108,0.571,0.164,1.247,0.164,1.979c0,2.46-0.672,5.502-2.84,7.669C18.744,22.829,16.051,24,12.483,24C5.869,24,0.308,18.613,0.308,12S5.869,0,12.483,0c3.659,0,6.265,1.436,8.223,3.307L18.392,5.62c-1.404-1.317-3.307-2.341-5.913-2.341C7.65,3.279,3.873,7.171,3.873,12s3.777,8.721,8.606,8.721c3.132,0,4.916-1.258,6.059-2.401c0.927-0.927,1.537-2.251,1.777-4.059L12.479,14.265z" />
    </g>
  </svg>
)

function AuthScreen({ children, onShowTerms, onShowPrivacy }) {
  const [drawerOpen, setDrawerOpen] = useState(false)

  const TermsText = () => (
    <p className="mt-6 text-xs text-gray-400 text-left leading-relaxed">
      By continuing, you agree to our{' '}
      <button
        onClick={onShowTerms}
        className="text-blue-600 hover:text-blue-700 hover:underline underline-offset-2 font-medium transition-colors"
      >
        Terms of Service
      </button>
      {' '}and{' '}
      <button
        onClick={onShowPrivacy}
        className="text-blue-600 hover:text-blue-700 hover:underline underline-offset-2 font-medium transition-colors"
      >
        Privacy Policy
      </button>
      .
    </p>
  )

  return (
    <main className="relative lg:h-screen lg:overflow-hidden lg:grid lg:grid-cols-2">

      {/* ── Left Panel — fixed fullscreen on mobile/tablet, half on desktop ── */}
      <div className="bg-black fixed inset-0 lg:relative lg:inset-auto flex flex-col overflow-hidden">

        {/* Globe */}
        <div className="absolute inset-0 flex items-center justify-center">
          <GlobeCanvas className="w-full h-full" />
        </div>

        {/* Bottom fade */}
        <div className="absolute inset-x-0 bottom-0 h-56 z-10 bg-gradient-to-t from-black to-transparent pointer-events-none" />

        {/* Logo */}
        <div className="relative z-20 p-6 sm:p-8 lg:p-10">
          <img
            src="/logofinal.png"
            alt="Embraze Logo"
            className="h-8 sm:h-10 w-auto object-contain"
            onError={(e) => { e.target.src = '/embrazelogo.png' }}
          />
        </div>

        <div className="flex-1" />

        {/* Quote + Get Started */}
        <div className="relative z-20 px-6 sm:px-8 lg:px-10 pb-6 sm:pb-8 lg:pb-10 space-y-4">
          <blockquote className="space-y-1.5">
            <p className="text-base sm:text-lg lg:text-xl text-blue-100 leading-relaxed">
              &ldquo;In moments of crisis, connection saves lives. Embraze brings your community together when it matters most.&rdquo;
            </p>
            <footer className="text-xs sm:text-sm font-semibold text-blue-300/70" style={{ fontFamily: "'Inter', sans-serif" }}>~ The Embraze Team</footer>
          </blockquote>

          <button
            onClick={() => setDrawerOpen(true)}
            className="lg:hidden w-full py-3.5 rounded-full bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-semibold text-sm transition-all duration-200 shadow-lg"
          >
            Get Started
          </button>
        </div>
      </div>

      {/* ── Right Panel — desktop only ── */}
      <div className="hidden lg:flex relative flex-col justify-center p-8">
        <div aria-hidden className="absolute inset-0 isolate -z-10 opacity-60">
          <div className="absolute top-0 right-0 h-80 w-36 -translate-y-1/2 rounded-full bg-gradient-to-b from-gray-100 to-transparent blur-3xl" />
          <div className="absolute top-0 right-0 h-80 w-60 translate-x-1/4 -translate-y-1/2 rounded-full bg-gradient-to-b from-gray-50 to-transparent blur-2xl" />
        </div>
        <div className="mx-auto w-full max-w-sm space-y-4">
          {children}
          <TermsText />
        </div>
      </div>

      {/* ── Mobile/tablet Bottom Drawer ── */}
      <div
        className={`lg:hidden fixed inset-0 bg-black/50 backdrop-blur-sm z-[998] transition-opacity duration-300 ${drawerOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={() => setDrawerOpen(false)}
      />
      <div
        className={`lg:hidden fixed bottom-0 left-0 right-0 z-[999] bg-white rounded-t-3xl shadow-2xl transition-transform duration-300 ease-out ${drawerOpen ? 'translate-y-0' : 'translate-y-full'}`}
      >
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-gray-300" />
        </div>
        <div className="px-4 sm:px-8 pb-8 pt-3 overflow-y-auto max-h-[80vh]">
          <div className="mx-auto w-full max-w-sm">
            {children}
            <TermsText />
          </div>
        </div>
      </div>

    </main>
  )
}

export { GoogleIcon }
export default AuthScreen
