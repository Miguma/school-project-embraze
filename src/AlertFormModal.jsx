import { useState, useRef, useEffect } from 'react'
import { X, Wand2, Loader2, Paperclip, ChevronRight, ChevronLeft, Car, Flame, ShieldAlert, ShieldCheck, Siren } from 'lucide-react'
import Groq from 'groq-sdk'

const ALERT_TYPES = [
  { id: 'Road Accident',    label: 'Road Accident',    icon: Car,         color: 'blue'   },
  { id: 'Emergency Rescue', label: 'Emergency Rescue', icon: ShieldAlert, color: 'red'    },
  { id: 'Fire Alarm',       label: 'Fire Alarm',       icon: Flame,       color: 'orange' },
  { id: 'Crime',           label: 'Crime',           icon: ShieldCheck, color: 'violet' },
]

const TYPE_COLORS = {
  blue:   { active: 'bg-blue-500 text-white border-blue-500',     inactive: 'bg-transparent border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-900/20 dark:hover:text-blue-400' },
  red:    { active: 'bg-red-500 text-white border-red-500',       inactive: 'bg-transparent border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:border-red-300 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20 dark:hover:text-red-400'   },
  orange: { active: 'bg-orange-500 text-white border-orange-500', inactive: 'bg-transparent border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:border-orange-300 hover:bg-orange-50 hover:text-orange-600 dark:hover:bg-orange-900/20 dark:hover:text-orange-400' },
  violet: { active: 'bg-violet-500 text-white border-violet-500', inactive: 'bg-transparent border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-600 dark:hover:bg-violet-900/20 dark:hover:text-violet-400' },
}

const groq = new Groq({
  apiKey: import.meta.env.VITE_GROQ_API_KEY,
  dangerouslyAllowBrowser: true
})

const ALERT_KEYWORD_MAP = {
  'Road Accident':    ['accident', 'crash', 'collision', 'car crash', 'vehicle', 'road', 'hit', 'ran over', 'traffic', 'motorcycle', 'truck', 'bus'],
  'Emergency Rescue': ['rescue', 'trapped', 'missing', 'drowning', 'flood', 'landslide', 'collapsed', 'stuck', 'stranded', 'help', 'emergency', 'injured', 'unconscious'],
  'Fire Alarm':       ['fire', 'burning', 'smoke', 'flame', 'blaze', 'explosion', 'gas leak', 'arson'],
  'Crime':           ['crime', 'robbery', 'theft', 'assault', 'fight', 'shooting', 'stabbing', 'suspect', 'police', 'violence', 'break in', 'intruder', 'threat'],
}

const detectAlertTypeFromText = (text) => {
  const lower = text.toLowerCase()
  for (const [type, keywords] of Object.entries(ALERT_KEYWORD_MAP)) {
    if (keywords.some(kw => lower.includes(kw))) return type
  }
  return null
}

const validatePhone = (phone) => {
  const cleaned = phone.replace(/[\s\-\(\)]/g, '')
  return [/^\+639\d{9}$/, /^639\d{9}$/, /^09\d{9}$/, /^9\d{9}$/].some(p => p.test(cleaned))
}

function AlertFormModal({ isOpen, onClose, alertType: initialAlertType, onSubmit, userPhone = '' }) {
  const [step, setStep] = useState(1)
  const [selectedType, setSelectedType] = useState(initialAlertType || '')
  const [notes, setNotes] = useState('')
  const [phone, setPhone] = useState('')
  const [photos, setPhotos] = useState([null, null])
  const [errors, setErrors] = useState({})
  const [isGenerating, setIsGenerating] = useState(false)
  const [isDetecting, setIsDetecting] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const fileInputRef = useRef(null)
  const debounceRef = useRef(null)
  const aiDebounceRef = useRef(null)

  useEffect(() => {
    if (isOpen) {
      setSelectedType(initialAlertType || '')
    } else {
      setStep(1)
      setSelectedType('')
      setNotes('')
      setPhone('')
      setPhotos([null, null])
      setErrors({})
      setIsGenerating(false)
      setIsSubmitting(false)
    }
  }, [isOpen, initialAlertType])

  if (!isOpen) return null

  const handleNotesChange = (val) => {
    setNotes(val)
    setErrors(e => ({ ...e, type: '' }))

    // Tier 1: instant keyword detection
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      const detected = detectAlertTypeFromText(val)
      if (detected && !selectedType) setSelectedType(detected)
    }, 200)

    // Tier 2: AI detection for longer text
    clearTimeout(aiDebounceRef.current)
    if (val.trim().length > 15) {
      aiDebounceRef.current = setTimeout(async () => {
        setIsDetecting(true)
        try {
          const res = await groq.chat.completions.create({
            messages: [
              {
                role: 'system',
                content: `Identify the emergency type from the text. Valid types: "Road Accident", "Emergency Rescue", "Fire Alarm", "Crime". Return ONLY JSON: {"type":"Road Accident"}. If unclear, return {"type":null}. No explanation.`
              },
              { role: 'user', content: val.trim() }
            ],
            model: 'llama-3.3-70b-versatile',
            temperature: 0.1,
            max_tokens: 30
          })
          const raw = res.choices[0]?.message?.content?.trim()
          const match = raw?.match(/\{[\s\S]*\}/)
          if (match) {
            const parsed = JSON.parse(match[0])
            if (parsed.type && ALERT_TYPES.find(t => t.id === parsed.type)) {
              setSelectedType(parsed.type)
            }
          }
        } catch (_e) {
          // silent — keyword detection already ran
        } finally {
          setIsDetecting(false)
        }
      }, 900)
    } else {
      setIsDetecting(false)
    }
  }

  const handleGenerateNotes = async () => {
    if (!selectedType) return
    setIsGenerating(true)
    try {
      const res = await groq.chat.completions.create({
        model: 'llama-3.3-70b-versatile',
        temperature: 0.7,
        max_tokens: 80,
        messages: [
          { role: 'system', content: 'Write a short 1-2 sentence emergency description. Use "There is" or "I witnessed". Be concise and calm. No bullet points.' },
          { role: 'user', content: `Emergency type: ${selectedType}. Write a brief description.` }
        ]
      })
      const text = res.choices[0]?.message?.content?.trim()
      if (text) setNotes(text)
    } catch (e) {
      console.error('AI generate error:', e)
    } finally {
      setIsGenerating(false)
    }
  }

  const handlePhotoUpload = (e) => {
    const file = e.target.files[0]
    if (!file) return
    const nextSlot = photos.findIndex(p => p === null)
    if (nextSlot === -1) return
    const reader = new FileReader()
    reader.onloadend = () => {
      setPhotos(prev => {
        const next = [...prev]
        next[nextSlot] = reader.result
        return next
      })
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  const removePhoto = (index) => {
    setPhotos(prev => {
      const next = [...prev]
      next[index] = null
      return next
    })
  }

  const handleNext = () => {
    if (!selectedType) { setErrors({ type: 'Select an alert type.' }); return }
    setErrors({})
    setStep(2)
  }

  const handleBack = () => {
    setErrors({})
    setStep(1)
  }

  const handleSubmit = async () => {
    const newErrors = {}
    if (!phone.trim()) newErrors.phone = 'Phone number is required.'
    else if (!validatePhone(phone)) newErrors.phone = 'Invalid Philippine phone number.'
    const attachedPhotos = photos.filter(Boolean)
    if (attachedPhotos.length === 0) newErrors.photos = 'At least one photo is required.'
    if (Object.keys(newErrors).length > 0) { setErrors(newErrors); return }
    setErrors({})
    setIsSubmitting(true)
    try {
      await onSubmit({ alertType: selectedType, phone: phone.trim(), notes: notes.trim(), photos: attachedPhotos })
    } finally {
      setIsSubmitting(false)
    }
    onClose()
  }

  const handleCancel = () => {
    if (isSubmitting) return
    setErrors({})
    onClose()
  }

  // Loading screen — replaces modal content while submitting
  if (isSubmitting) {
    return (
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[9999] flex items-center justify-center p-3">
        <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-sm flex flex-col items-center justify-center py-12 px-6 gap-5">
          <div className="relative flex items-center justify-center">
            <span className="absolute w-16 h-16 rounded-full bg-red-100 dark:bg-red-900/30 animate-ping opacity-60" />
            <div className="relative w-14 h-14 rounded-full bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800 flex items-center justify-center">
              <Siren className="w-7 h-7 text-red-500" strokeWidth={1.75} />
            </div>
          </div>
          <div className="text-center space-y-1">
            <p className="text-sm font-semibold text-gray-900 dark:text-white">Sending Alert</p>
            <p className="text-xs text-gray-400 dark:text-gray-500">Dispatching your emergency report...</p>
          </div>
          <div className="flex items-center gap-1.5">
            {[0, 1, 2].map(i => (
              <span
                key={i}
                className="w-1.5 h-1.5 rounded-full bg-red-400"
                style={{ animation: `bounce 1.2s ease-in-out ${i * 0.2}s infinite` }}
              />
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[9999] flex items-center justify-center p-3" onClick={handleCancel}>
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden flex flex-col" onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-gray-50 to-white dark:from-gray-800 dark:to-gray-900 border-b border-gray-100 dark:border-gray-800">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Ask Assistance</h3>
          <button onClick={handleCancel} className="p-1 hover:opacity-70 transition-opacity">
            <X className="w-4 h-4 text-gray-600 dark:text-gray-400" />
          </button>
        </div>

        {/* Progress */}
        <div className="flex items-center px-4 pt-3 pb-1 gap-2">
          {[1, 2].map(s => (
            <div key={s} className="flex items-center gap-1.5 flex-1">
              <div className={`flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-semibold transition-all ${step === s ? 'bg-blue-500 text-white' : step > s ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400' : 'bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-600'}`}>{s}</div>
              <span className={`text-[10px] font-medium transition-all ${step === s ? 'text-gray-700 dark:text-gray-200' : 'text-gray-400 dark:text-gray-600'}`}>{s === 1 ? 'Details' : 'Contact & Photos'}</span>
              {s < 2 && <div className={`flex-1 h-px transition-all ${step > s ? 'bg-blue-400' : 'bg-gray-200 dark:bg-gray-700'}`} />}
            </div>
          ))}
        </div>

        {/* Sliding viewport — fixed height prevents jump when photos are attached */}
        <div className="overflow-hidden" style={{ height: '220px' }}>
          <div
            className="flex h-full transition-transform duration-300 ease-in-out"
            style={{ width: '200%', transform: step === 1 ? 'translateX(0%)' : 'translateX(-50%)' }}
          >
            {/* Step 1 */}
            <div className="w-1/2 h-full p-4 space-y-3 overflow-y-auto">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] font-medium text-gray-600 dark:text-gray-400">
                    What is the emergency? <span className="text-red-500">*</span>
                  </label>
                  <div className="flex items-center gap-1.5">
                    {isDetecting && (
                      <span className="flex items-center gap-1 text-[10px] text-blue-500">
                        <Loader2 className="w-3 h-3 animate-spin" /> Detecting...
                      </span>
                    )}
                    <button type="button" onClick={handleGenerateNotes} disabled={!selectedType || isGenerating}
                      className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 border border-purple-200 dark:border-purple-800 hover:bg-purple-100 disabled:opacity-40 disabled:cursor-not-allowed transition-all">
                      {isGenerating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Wand2 className="w-3 h-3" />}
                      Generate
                    </button>
                  </div>
                </div>
                <div className={`border rounded-xl overflow-hidden transition-all ${errors.type ? 'border-red-300' : 'border-gray-200 dark:border-gray-700 focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-100 dark:focus-within:ring-blue-900/30'}`}>
                  <textarea
                    value={notes}
                    onChange={e => handleNotesChange(e.target.value)}
                    placeholder="Describe the situation and the type will be auto-detected..."
                    rows={3}
                    className="w-full px-3 py-2 text-xs bg-gray-50 dark:bg-gray-800 focus:outline-none focus:bg-white dark:focus:bg-gray-700 transition-all resize-none dark:text-white dark:placeholder-gray-500"
                  />
                  <div className="flex flex-wrap gap-1 px-3 py-2 bg-gray-50 dark:bg-gray-800 border-t border-gray-100 dark:border-gray-700">
                    {ALERT_TYPES.map(({ id, label, icon: Icon, color }) => {
                      const isActive = selectedType === id
                      const colors = TYPE_COLORS[color]
                      return (
                        <button key={id} type="button"
                          onClick={() => { setSelectedType(isActive ? '' : id); setErrors(e => ({ ...e, type: '' })) }}
                          className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium border transition-all ${isActive ? colors.active : colors.inactive}`}>
                          <Icon className="w-3 h-3" strokeWidth={1.75} />
                          {label}
                        </button>
                      )
                    })}
                  </div>
                </div>
                <p className="text-[10px] text-red-500 mt-1 min-h-[14px]">{errors.type || ''}</p>
              </div>
            </div>

            {/* Step 2 */}
            <div className="w-1/2 h-full p-4 space-y-3 overflow-y-auto">
              <div>
                <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                  Phone Number <span className="text-red-500">*</span>
                </label>
                <input type="tel" value={phone} onChange={e => { setPhone(e.target.value); setErrors(ev => ({ ...ev, phone: '' })) }} placeholder="+63 912 345 6789"
                  className={`w-full px-3 py-2 text-xs bg-gray-50 dark:bg-gray-800 border rounded-xl focus:outline-none focus:bg-white dark:focus:bg-gray-700 focus:ring-2 transition-all dark:text-white dark:placeholder-gray-500 ${errors.phone ? 'border-red-300 focus:border-red-400 focus:ring-red-100' : 'border-gray-200 dark:border-gray-700 focus:border-blue-400 focus:ring-blue-100 dark:focus:ring-blue-900/30'}`} />
                {errors.phone ? (
                  <p className="text-[10px] text-red-500 mt-1 min-h-[14px]">{errors.phone}</p>
                ) : (
                  <div className="mt-1.5 min-h-[28px] flex items-center gap-1.5">
                    {userPhone && phone !== userPhone ? (
                      <>
                        <span className="text-[10px] text-gray-500 dark:text-gray-400">Saved:</span>
                        <button type="button" onClick={() => setPhone(userPhone)}
                          className="inline-flex items-center px-2.5 py-1 bg-gray-50 dark:bg-gray-800 hover:bg-blue-50 dark:hover:bg-blue-900/20 text-gray-700 dark:text-gray-300 hover:text-blue-600 border border-gray-200 dark:border-gray-700 hover:border-blue-300 rounded-lg text-[10px] font-medium transition-all">{userPhone}</button>
                      </>
                    ) : (
                      <p className="text-[10px] text-gray-400">Format: +63 XXX XXX XXXX or 09XX XXX XXXX</p>
                    )}
                  </div>
                )}
              </div>
              <div>
                <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                  Emergency Photos <span className="text-red-500">*</span>
                </label>
                <div className="flex items-center gap-2 flex-wrap">
                  <input ref={fileInputRef} type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                  {photos.filter(Boolean).length < 2 && (
                    <button type="button" onClick={() => fileInputRef.current?.click()}
                      className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-medium transition-all ${errors.photos ? 'text-red-500 bg-red-50 dark:bg-red-900/20 border border-red-300 hover:border-red-400' : 'text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:border-blue-400 hover:text-blue-600 hover:bg-blue-50'}`}>
                      <Paperclip className="w-3 h-3" /> Attach photo
                    </button>
                  )}
                  {photos.map((photo, index) => photo ? (
                    <div key={index} className="relative w-10 h-10 rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 shrink-0 group cursor-pointer" style={{ animation: 'photoIn 0.18s ease-out' }}>
                      <img src={photo} alt={`Photo ${index + 1}`} className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105" />
                      <button type="button" onClick={() => removePhoto(index)} className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                        <X className="w-4 h-4 text-white" strokeWidth={2.5} />
                      </button>
                    </div>
                  ) : null)}
                  {photos.some(Boolean) && <span className="text-[10px] text-gray-400 dark:text-gray-600">{photos.filter(Boolean).length}/2 photos</span>}
                </div>
                {errors.photos && <p className="text-[10px] text-red-500 mt-1">{errors.photos}</p>}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-2 px-4 py-3 bg-gray-50/50 dark:bg-gray-800/50 border-t border-gray-100 dark:border-gray-800">
          {step === 1 ? (
            <>
              <button onClick={handleCancel} className="flex-1 py-2 px-3 bg-gray-200 hover:bg-gray-300 text-gray-700 border border-gray-300 rounded-full text-xs font-medium transition-all">Cancel</button>
              <button onClick={handleNext} className="flex-1 py-2 px-3 bg-blue-500 hover:bg-blue-600 text-white border border-blue-500 rounded-full text-xs font-medium transition-all flex items-center justify-center gap-1">
                Next <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <>
              <button onClick={handleBack} className="flex-1 py-2 px-3 bg-gray-200 hover:bg-gray-300 text-gray-700 border border-gray-300 rounded-full text-xs font-medium transition-all flex items-center justify-center gap-1">
                <ChevronLeft className="w-3.5 h-3.5" /> Back
              </button>
              <button onClick={handleSubmit} className="flex-1 py-2 px-3 bg-red-500 hover:bg-red-600 text-white border border-red-500 rounded-full text-xs font-medium transition-all">
                Send Alert
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default AlertFormModal
