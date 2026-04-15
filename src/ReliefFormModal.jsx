import { useState, useEffect, useRef } from 'react'
import { X, UtensilsCrossed, Droplets, Pill, BedDouble, Tent, Shirt, Sparkles, Package, MapPin, Wand2, Loader2, Paperclip, ChevronRight, ChevronLeft, HandHeart } from 'lucide-react'
import Groq from 'groq-sdk'

const SUPPLY_TYPES = [
  { id: 'food',     label: 'Food',     icon: UtensilsCrossed },
  { id: 'water',    label: 'Water',    icon: Droplets },
  { id: 'medicine', label: 'Medicine', icon: Pill },
  { id: 'blankets', label: 'Blankets', icon: BedDouble },
  { id: 'tent',     label: 'Shelter',  icon: Tent },
  { id: 'clothing', label: 'Clothing', icon: Shirt },
  { id: 'hygiene',  label: 'Hygiene',  icon: Sparkles },
  { id: 'other',    label: 'Other',    icon: Package },
]

// Keyword map for instant client-side detection (no AI call needed for basic matches)
const KEYWORD_MAP = {
  food:     ['food', 'eat', 'meal', 'rice', 'hungry', 'starving', 'bread', 'cook', 'nutrition', 'snack', 'groceries'],
  water:    ['water', 'drink', 'thirsty', 'hydrat', 'liquid', 'fluid'],
  medicine: ['medicine', 'medical', 'drug', 'pill', 'tablet', 'sick', 'ill', 'injury', 'wound', 'pain', 'fever', 'health', 'treatment', 'first aid'],
  blankets: ['blanket', 'warm', 'cold', 'freeze', 'freezing', 'cover', 'quilt', 'bedding'],
  tent:     ['tent', 'shelter', 'roof', 'house', 'home', 'displaced', 'evacuate', 'evacuation', 'homeless', 'sleep'],
  clothing: ['cloth', 'wear', 'shirt', 'pants', 'shoes', 'dress', 'jacket', 'outfit', 'garment'],
  hygiene:  ['hygiene', 'soap', 'sanit', 'clean', 'toilet', 'toothbrush', 'shampoo', 'diaper', 'feminine'],
  other:    ['other', 'misc', 'general', 'supply', 'supplies', 'help', 'assist', 'support'],
}

const QUANTITY_CHIPS = ['1 person', 'Family of 3', 'Family of 5', '10 people', '20+ people']

const groq = new Groq({
  apiKey: import.meta.env.VITE_GROQ_API_KEY,
  dangerouslyAllowBrowser: true
})

const validatePhone = (phone) => {
  const cleaned = phone.replace(/[\s\-\(\)]/g, '')
  return [/^\+639\d{9}$/, /^639\d{9}$/, /^09\d{9}$/, /^9\d{9}$/].some(p => p.test(cleaned))
}

// Fast client-side keyword detection — returns matched type IDs
const detectTypesFromText = (text) => {
  const lower = text.toLowerCase()
  return SUPPLY_TYPES
    .filter(({ id }) => KEYWORD_MAP[id]?.some(kw => lower.includes(kw)))
    .map(({ id }) => id)
    .slice(0, 3)
}

function ReliefFormModal({ isOpen, onClose, onSubmit, userPhone = '', prefill = null }) {
  const [step, setStep] = useState(1)
  const [slideDir, setSlideDir] = useState('forward') // 'forward' | 'back'
  const [notes, setNotes] = useState('')
  const [detectedTypes, setDetectedTypes] = useState([])   // AI/keyword auto-detected
  const [manualTypes, setManualTypes] = useState([])        // user manually toggled
  const [quantity, setQuantity] = useState('')
  const [phone, setPhone] = useState('')
  const [photos, setPhotos] = useState([null, null])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errors, setErrors] = useState({})
  const [isGenerating, setIsGenerating] = useState(false)
  const [isDetecting, setIsDetecting] = useState(false)
  const fileInputRef = useRef(null)
  const debounceRef = useRef(null)
  const aiDebounceRef = useRef(null)

  // Combined: manual overrides take priority, detected fills the rest (max 3)
  const activeTypes = [...new Set([...manualTypes, ...detectedTypes])].slice(0, 3)

  useEffect(() => {
    if (isOpen && prefill) {
      if (prefill.types) setManualTypes(prefill.types.slice(0, 3))
      if (prefill.quantity) setQuantity(prefill.quantity)
    }
    if (!isOpen) {
      setStep(1)
      setNotes('')
      setDetectedTypes([])
      setManualTypes([])
      setQuantity('')
      setPhone('')
      setPhotos([null, null])
      setErrors({})
    }
  }, [isOpen])

  if (!isOpen) return null

  const handleNotesChange = (e) => {
    const val = e.target.value
    setNotes(val)
    setErrors(ev => ({ ...ev, notes: '' }))

    // Instant keyword detection
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      const instant = detectTypesFromText(val)
      setDetectedTypes(instant)
    }, 200)

    // AI detection for ambiguous text (debounced longer)
    clearTimeout(aiDebounceRef.current)
    if (val.trim().length > 15) {
      aiDebounceRef.current = setTimeout(async () => {
        setIsDetecting(true)
        try {
          const res = await groq.chat.completions.create({
            messages: [
              {
                role: 'system',
                content: `Extract supply types and quantity from the text. Valid type IDs: food, water, medicine, blankets, tent, clothing, hygiene, other. Return ONLY JSON: {"types":["id1","id2"],"quantity":"family of 5"}. Max 3 types. If no quantity mentioned, use empty string. No explanation.`
              },
              { role: 'user', content: val.trim() }
            ],
            model: 'llama-3.3-70b-versatile',
            temperature: 0.1,
            max_tokens: 60
          })
          const raw = res.choices[0]?.message?.content?.trim()
          const match = raw?.match(/\{[\s\S]*\}/)
          if (match) {
            const parsed = JSON.parse(match[0])
            if (parsed.types?.length) setDetectedTypes(parsed.types.slice(0, 3))
            if (parsed.quantity) {
              setQuantity(parsed.quantity)
              setErrors(ev => ({ ...ev, quantity: '' }))
            }
          }
        } catch (e) {
          // silent — keyword detection already ran
        } finally {
          setIsDetecting(false)
        }
      }, 900)
    } else {
      setIsDetecting(false)
    }
  }

  const toggleManualType = (id) => {
    setErrors(e => ({ ...e, notes: '' }))
    setManualTypes(prev => {
      if (prev.includes(id)) return prev.filter(t => t !== id)
      // If already detected, just remove from detected instead
      if (detectedTypes.includes(id)) {
        setDetectedTypes(d => d.filter(t => t !== id))
        return prev
      }
      if (activeTypes.length >= 3) return prev
      return [...prev, id]
    })
  }

  const handleGenerate = async () => {
    if (activeTypes.length === 0) return
    setIsGenerating(true)
    try {
      const res = await groq.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'Write a short 1-2 sentence first-person relief request. Use "I need" or "We need". Be concise and human. No bullet points.'
          },
          {
            role: 'user',
            content: `Supplies: ${activeTypes.join(', ')}. Amount: ${quantity || 'unspecified'}.`
          }
        ],
        model: 'llama-3.3-70b-versatile',
        temperature: 0.6,
        max_tokens: 80
      })
      const text = res.choices[0]?.message?.content?.trim()
      if (text) {
        setNotes(text)
        // Re-run detection on generated text
        setDetectedTypes(detectTypesFromText(text))
      }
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
      const next = [...photos]
      next[nextSlot] = reader.result
      setPhotos(next)
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  const removePhoto = (index) => {
    const next = [...photos]
    next[index] = null
    setPhotos(next)
  }

  const handleNext = () => {
    const newErrors = {}
    if (!notes.trim()) newErrors.notes = 'Describe what you need.'
    if (!quantity.trim()) newErrors.quantity = 'Amount needed is required.'
    if (Object.keys(newErrors).length > 0) { setErrors(newErrors); return }
    setErrors({})
    setSlideDir('forward')
    setStep(2)
  }

  const handleBack = () => {
    setErrors({})
    setSlideDir('back')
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
    await onSubmit({
      types: activeTypes,
      type: activeTypes[0] || 'other',
      quantity: quantity.trim(),
      phone: phone.trim(),
      notes: notes.trim(),
      photos: attachedPhotos
    })
    setStep(1)
    setNotes('')
    setDetectedTypes([])
    setManualTypes([])
    setQuantity('')
    setPhone('')
    setPhotos([null, null])
    setIsSubmitting(false)
    onClose()
  }

  const handleCancel = () => {
    setStep(1)
    setNotes('')
    setDetectedTypes([])
    setManualTypes([])
    setQuantity('')
    setPhone('')
    setPhotos([null, null])
    setErrors({})
    onClose()
  }

  // Loading screen — replaces modal content while submitting
  if (isSubmitting) {
    return (
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[9999] flex items-center justify-center p-3">
        <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-sm flex flex-col items-center justify-center py-12 px-6 gap-5">
          <div className="relative flex items-center justify-center">
            <span className="absolute w-16 h-16 rounded-full bg-blue-100 dark:bg-blue-900/30 animate-ping opacity-60" />
            <div className="relative w-14 h-14 rounded-full bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 flex items-center justify-center">
              <HandHeart className="w-7 h-7 text-blue-500" strokeWidth={1.75} />
            </div>
          </div>
          <div className="text-center space-y-1">
            <p className="text-sm font-semibold text-gray-900 dark:text-white">Sending Request</p>
            <p className="text-xs text-gray-400 dark:text-gray-500">Submitting your relief request...</p>
          </div>
          <div className="flex items-center gap-1.5">
            {[0, 1, 2].map(i => (
              <span
                key={i}
                className="w-1.5 h-1.5 rounded-full bg-blue-400"
                style={{ animation: `bounce 1.2s ease-in-out ${i * 0.2}s infinite` }}
              />
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[9999] flex items-center justify-center p-3"
      onClick={handleCancel}
    >
      <div
        className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-gray-50 to-white dark:from-gray-800 dark:to-gray-900 border-b border-gray-100 dark:border-gray-800">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Request Relief Supply</h3>
          <button onClick={handleCancel} className="p-1 hover:opacity-70 transition-opacity">
            <X className="w-4 h-4 text-gray-600 dark:text-gray-400" />
          </button>
        </div>

        {/* Progress indicator */}
        <div className="flex items-center px-4 pt-3 pb-1 gap-2">
          {[1, 2].map(s => (
            <div key={s} className="flex items-center gap-1.5 flex-1">
              <div className={`flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-semibold transition-all ${
                step === s ? 'bg-blue-500 text-white' : step > s ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400' : 'bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-600'
              }`}>{s}</div>
              <span className={`text-[10px] font-medium transition-all ${step === s ? 'text-gray-700 dark:text-gray-200' : 'text-gray-400 dark:text-gray-600'}`}>
                {s === 1 ? 'Details' : 'Contact & Photos'}
              </span>
              {s < 2 && <div className={`flex-1 h-px transition-all ${step > s ? 'bg-blue-400' : 'bg-gray-200 dark:bg-gray-700'}`} />}
            </div>
          ))}
        </div>

        {/* Step 1 */}
        {step === 1 && (
          <div className={`p-4 space-y-3 flex-1 overflow-y-auto ${slideDir === 'back' ? 'animate-slide-in-right' : 'animate-slide-in-left'}`}>

            {/* Unified description field */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[11px] font-medium text-gray-600 dark:text-gray-400">
                  What do you need? <span className="text-red-500">*</span>
                </label>
                <div className="flex items-center gap-1">
                  {isDetecting && (
                    <span className="flex items-center gap-1 text-[10px] text-gray-400 dark:text-gray-500">
                      <Loader2 className="w-2.5 h-2.5 animate-spin" />
                      detecting...
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={handleGenerate}
                    disabled={activeTypes.length === 0 || isGenerating}
                    title="Generate description from highlighted supplies"
                    className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 border border-purple-200 dark:border-purple-800 hover:bg-purple-100 dark:hover:bg-purple-900/40 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                  >
                    {isGenerating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Wand2 className="w-3 h-3" />}
                    Generate
                  </button>
                </div>
              </div>
              <div className={`border rounded-xl overflow-hidden transition-all ${errors.notes ? 'border-red-300' : 'border-gray-200 dark:border-gray-700 focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-100 dark:focus-within:ring-blue-900/30'}`}>
                <textarea
                  value={notes}
                  onChange={handleNotesChange}
                  placeholder="e.g. We need food and water for a family of 5 displaced by flooding..."
                  rows={3}
                  className="w-full px-3 py-2 text-xs bg-gray-50 dark:bg-gray-800 focus:outline-none focus:bg-white dark:focus:bg-gray-700 transition-all resize-none dark:text-white dark:placeholder-gray-500"
                />
                {/* Supply badges inside the field */}
                <div className="flex flex-wrap gap-1 px-3 py-2 bg-gray-50 dark:bg-gray-800 border-t border-gray-100 dark:border-gray-700 min-h-[36px]">
                  {SUPPLY_TYPES.map(type => {
                    const isActive = activeTypes.includes(type.id)
                    const isDetected = detectedTypes.includes(type.id) && !manualTypes.includes(type.id)
                    const isManual = manualTypes.includes(type.id)
                    const isDisabled = !isActive && activeTypes.length >= 3
                    return (
                      <button
                        key={type.id}
                        type="button"
                        onClick={() => toggleManualType(type.id)}
                        disabled={isDisabled}
                        className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium border transition-all
                          ${isManual
                            ? 'bg-blue-500 text-white border-blue-500 shadow-sm'
                            : isDetected
                              ? 'bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-600'
                              : isDisabled
                                ? 'bg-transparent border-gray-200 dark:border-gray-700 text-gray-300 dark:text-gray-600 cursor-not-allowed opacity-40'
                                : 'bg-transparent border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:border-blue-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:hover:text-blue-400'
                          }`}
                      >
                        <type.icon className="w-3 h-3" strokeWidth={1.75} />
                        {type.label}
                      </button>
                    )
                  })}
                </div>
              </div>
              <p className="text-[10px] text-red-500 mt-1 min-h-[14px]">{errors.notes || ''}</p>
            </div>

            {/* Amount needed */}
            <div>
              <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                Amount needed <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={quantity}
                onChange={e => { setQuantity(e.target.value); setErrors(ev => ({ ...ev, quantity: '' })) }}
                placeholder="e.g. family of 5, 2 boxes, 10 liters"
                className={`w-full px-3 py-2 text-xs bg-gray-50 dark:bg-gray-800 border rounded-xl focus:outline-none focus:bg-white dark:focus:bg-gray-700 focus:ring-2 transition-all dark:text-white dark:placeholder-gray-500 ${errors.quantity ? 'border-red-300 focus:border-red-400 focus:ring-red-100' : 'border-gray-200 dark:border-gray-700 focus:border-blue-400 focus:ring-blue-100 dark:focus:ring-blue-900/30'}`}
              />
              <div className="flex flex-wrap gap-1 mt-1.5">
                {QUANTITY_CHIPS.map(chip => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => { setQuantity(chip); setErrors(ev => ({ ...ev, quantity: '' })) }}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-medium border transition-all
                      ${quantity === chip
                        ? 'bg-blue-500 text-white border-blue-500'
                        : 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:border-blue-300 hover:bg-blue-50 dark:hover:bg-blue-900/20'
                      }`}
                  >
                    {chip}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-red-500 mt-1 min-h-[14px]">{errors.quantity || ''}</p>
            </div>
          </div>
        )}

        {/* Step 2 */}
        {step === 2 && (
          <div className={`p-4 space-y-3 flex-1 overflow-y-auto ${slideDir === 'forward' ? 'animate-slide-in-right' : 'animate-slide-in-left'}`}>
            <div>
              <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                Phone Number <span className="text-red-500">*</span>
              </label>
              <input
                type="tel"
                value={phone}
                onChange={e => { setPhone(e.target.value); setErrors(ev => ({ ...ev, phone: '' })) }}
                placeholder="+63 912 345 6789"
                className={`w-full px-3 py-2 text-xs bg-gray-50 dark:bg-gray-800 border rounded-xl focus:outline-none focus:bg-white dark:focus:bg-gray-700 focus:ring-2 transition-all dark:text-white dark:placeholder-gray-500 ${errors.phone ? 'border-red-300 focus:border-red-400 focus:ring-red-100' : 'border-gray-200 dark:border-gray-700 focus:border-blue-400 focus:ring-blue-100 dark:focus:ring-blue-900/30'}`}
              />
              {errors.phone ? (
                <p className="text-[10px] text-red-500 mt-1 min-h-[14px]">{errors.phone}</p>
              ) : (
                <div className="mt-1.5 min-h-[28px] flex items-center gap-1.5">
                  {userPhone && phone !== userPhone ? (
                    <>
                      <span className="text-[10px] text-gray-500 dark:text-gray-400">Saved:</span>
                      <button
                        type="button"
                        onClick={() => setPhone(userPhone)}
                        className="inline-flex items-center px-2.5 py-1 bg-gray-50 dark:bg-gray-800 hover:bg-blue-50 dark:hover:bg-blue-900/20 text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 border border-gray-200 dark:border-gray-700 hover:border-blue-300 dark:hover:border-blue-800 rounded-lg text-[10px] font-medium transition-all"
                      >
                        {userPhone}
                      </button>
                    </>
                  ) : (
                    <p className="text-[10px] text-gray-400">Format: +63 XXX XXX XXXX or 09XX XXX XXXX</p>
                  )}
                </div>
              )}
            </div>

            <div>
              <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                Photos <span className="text-red-500">*</span>
              </label>
              <div className="flex items-center gap-2 flex-wrap">
                <input ref={fileInputRef} type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                {photos.filter(Boolean).length < 2 && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-medium transition-all ${
                      errors.photos
                        ? 'text-red-500 bg-red-50 dark:bg-red-900/20 border border-red-300 dark:border-red-800 hover:border-red-400'
                        : 'text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:border-green-400 hover:text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20'
                    }`}
                  >
                    <Paperclip className="w-3 h-3" />
                    Attach photo
                  </button>
                )}
                {photos.map((photo, index) =>
                  photo ? (
                    <div key={index} className="relative w-10 h-10 rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 shrink-0 group cursor-pointer">
                      <img src={photo} alt={`Photo ${index + 1}`} className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105" />
                      <button
                        type="button"
                        onClick={() => removePhoto(index)}
                        className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-150"
                      >
                        <X className="w-4 h-4 text-white" strokeWidth={2.5} />
                      </button>
                    </div>
                  ) : null
                )}
                {photos.some(Boolean) && (
                  <span className="text-[10px] text-gray-400 dark:text-gray-600">{photos.filter(Boolean).length}/2 photos</span>
                )}
              </div>
              {errors.photos && <p className="text-[10px] text-red-500 mt-1">{errors.photos}</p>}
            </div>

            <p className="text-[10px] text-gray-400 dark:text-gray-600 flex items-center gap-1">
              <MapPin className="w-3 h-3 shrink-0" />
              Your current location will be attached to this request.
            </p>
          </div>
        )}

        {/* Footer */}
        <div className="flex gap-2 px-4 py-3 bg-gray-50/50 dark:bg-gray-800/50 border-t border-gray-100 dark:border-gray-800">
          {step === 1 ? (
            <>
              <button onClick={handleCancel} className="flex-1 py-2 px-3 bg-gray-200 hover:bg-gray-300 text-gray-700 border border-gray-300 rounded-full text-xs font-medium transition-all shadow-sm">
                Cancel
              </button>
              <button onClick={handleNext} className="flex-1 py-2 px-3 bg-blue-500 hover:bg-blue-600 text-white border border-blue-500 rounded-full text-xs font-medium transition-all shadow-sm flex items-center justify-center gap-1">
                Next <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <>
              <button onClick={handleBack} className="flex-1 py-2 px-3 bg-gray-200 hover:bg-gray-300 text-gray-700 border border-gray-300 rounded-full text-xs font-medium transition-all shadow-sm flex items-center justify-center gap-1">
                <ChevronLeft className="w-3.5 h-3.5" /> Back
              </button>
              <button onClick={handleSubmit} disabled={isSubmitting} className="flex-1 py-2 px-3 bg-blue-500 hover:bg-blue-600 text-white border border-blue-500 rounded-full text-xs font-medium transition-all shadow-sm disabled:opacity-50">
                {isSubmitting ? 'Sending...' : 'Send Request'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default ReliefFormModal
