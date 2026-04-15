import { useState } from 'react'

function NameSetupModal({ isOpen, onComplete, userEmail }) {
  const [name, setName] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = (e) => {
    e.preventDefault()
    const trimmedName = name.trim()
    
    if (!trimmedName) return
    
    setIsSubmitting(true)
    setTimeout(() => {
      onComplete(trimmedName)
      setIsSubmitting(false)
    }, 300)
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-[2001] flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 animate-scale-in">
        {/* Title */}
        <h2 className="text-xl font-semibold text-gray-900 mb-1">
          Welcome to <span className="text-blue-600">Embraze</span>
        </h2>
        <p className="text-sm text-gray-500 mb-5">
          What should we call you?
        </p>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your full name"
              autoFocus
              required
              disabled={isSubmitting}
              className="w-full px-4 py-2.5 rounded-lg border border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all text-gray-900 text-sm placeholder-gray-400 disabled:opacity-50 disabled:cursor-not-allowed"
            />
            {userEmail && (
              <p className="mt-1.5 text-xs text-gray-400">
                {userEmail}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={!name.trim() || isSubmitting}
            className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-full shadow-sm hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-blue-600 transition-all active:scale-[0.98]"
          >
            {isSubmitting ? 'Setting up...' : 'Continue'}
          </button>
        </form>
      </div>

      <style>{`
        @keyframes fade-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        
        @keyframes scale-in {
          from {
            opacity: 0;
            transform: scale(0.96);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
        
        .animate-fade-in {
          animation: fade-in 0.15s ease-out;
        }
        
        .animate-scale-in {
          animation: scale-in 0.2s ease-out;
        }
      `}</style>
    </div>
  )
}

export default NameSetupModal
