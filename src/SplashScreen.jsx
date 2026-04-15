import { useEffect, useState } from 'react'

export default function SplashScreen({ onDone }) {
  const [visible, setVisible] = useState(false)
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    const show = requestAnimationFrame(() => setVisible(true))
    const fadeOut = setTimeout(() => setLeaving(true), 1200)
    const done = setTimeout(() => onDone(), 1800)

    return () => {
      cancelAnimationFrame(show)
      clearTimeout(fadeOut)
      clearTimeout(done)
    }
  }, [])

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-white px-4"
      style={{ transition: 'opacity 0.5s ease', opacity: leaving ? 0 : 1 }}
    >
      <div
        className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3 select-none text-center sm:text-left"
        style={{
          transition: 'opacity 0.7s ease, transform 0.7s ease',
          opacity: visible ? 1 : 0,
          transform: visible ? 'translateY(0)' : 'translateY(8px)',
        }}
      >
        <span className="text-xl sm:text-2xl font-semibold tracking-tight text-blue-600">Embraze</span>
        <span className="text-xl sm:text-2xl font-normal tracking-widest text-blue-400">Community Safety</span>
      </div>
    </div>
  )
}
