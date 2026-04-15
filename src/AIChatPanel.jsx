import { BellIcon, PhoneIcon, LifebuoyIcon } from '@heroicons/react/24/solid'
import { Siren, Bot, User, Navigation, X } from 'lucide-react'
import { useState, useRef, useEffect } from 'react'
import { useUser } from './UserContext'
import { useToast } from './ToastContext'
import Groq from 'groq-sdk'

// Quick Action Button Component
function QuickActionButton({ icon: Icon, label, onClick, variant = 'default' }) {
  const colors = {
    emergency: 'bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/40 text-red-600 dark:text-red-400 border-red-200 dark:border-red-800',
    relief:    'bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/40 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800',
    location:  'bg-indigo-50 dark:bg-indigo-900/20 hover:bg-indigo-100 dark:hover:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800',
    alerts:    'bg-orange-50 dark:bg-orange-900/20 hover:bg-orange-100 dark:hover:bg-orange-900/40 text-orange-600 dark:text-orange-400 border-orange-200 dark:border-orange-800',
    contacts:  'bg-green-50 dark:bg-green-900/20 hover:bg-green-100 dark:hover:bg-green-900/40 text-green-600 dark:text-green-400 border-green-200 dark:border-green-800',
    resolve:   'bg-green-50 dark:bg-green-900/20 hover:bg-green-100 dark:hover:bg-green-900/40 text-green-600 dark:text-green-400 border-green-200 dark:border-green-800',
    default:   'bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700',
  }

  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border transition-all text-xs font-medium ${colors[variant]}`}
    >
      <Icon className="w-3 h-3 opacity-80" />
      <span>{label}</span>
    </button>
  )
}

// Renders AI message content: bold, bullets, numbered lists, inline code, paragraphs
function MessageContent({ content, isUser }) {
  if (isUser) return <span className="text-[13.5px] leading-relaxed">{content}</span>

  const baseText = isUser ? 'text-white' : 'text-gray-800 dark:text-gray-200'

  // Parse inline formatting: **bold**, `code`
  const parseInline = (text) => {
    const parts = []
    const regex = /(\*\*(.+?)\*\*|`([^`]+)`)/g
    let last = 0, match
    while ((match = regex.exec(text)) !== null) {
      if (match.index > last) parts.push(text.slice(last, match.index))
      if (match[2]) parts.push(<strong key={match.index} className="font-semibold">{match[2]}</strong>)
      else if (match[3]) parts.push(<code key={match.index} className="px-1 py-0.5 rounded bg-black/10 dark:bg-white/10 font-mono text-[12px]">{match[3]}</code>)
      last = match.index + match[0].length
    }
    if (last < text.length) parts.push(text.slice(last))
    return parts
  }

  const lines = content.split('\n')
  const elements = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]
    const trimmed = line.trim()

    // Skip empty lines between blocks (handled by gap)
    if (!trimmed) { i++; continue }

    // Numbered list: collect consecutive items
    if (/^\d+\.\s/.test(trimmed)) {
      const items = []
      while (i < lines.length && /^\d+\.\s/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s/, ''))
        i++
      }
      elements.push(
        <ol key={`ol-${i}`} className="flex flex-col gap-1 pl-1">
          {items.map((item, idx) => (
            <li key={idx} className="flex gap-2 text-[13.5px] leading-relaxed">
              <span className="flex-shrink-0 w-4 h-4 mt-0.5 rounded-full bg-blue-500/15 dark:bg-blue-400/20 text-blue-600 dark:text-blue-400 text-[10px] font-bold flex items-center justify-center">{idx + 1}</span>
              <span className={baseText}>{parseInline(item)}</span>
            </li>
          ))}
        </ol>
      )
      continue
    }

    // Bullet list: - or * or •
    if (/^[-*•]\s/.test(trimmed)) {
      const items = []
      while (i < lines.length && /^[-*•]\s/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s/, ''))
        i++
      }
      elements.push(
        <ul key={`ul-${i}`} className="flex flex-col gap-1 pl-1">
          {items.map((item, idx) => (
            <li key={idx} className="flex gap-2 text-[13.5px] leading-relaxed">
              <span className="flex-shrink-0 mt-[7px] w-1.5 h-1.5 rounded-full bg-blue-500 dark:bg-blue-400 opacity-70" />
              <span className={baseText}>{parseInline(item)}</span>
            </li>
          ))}
        </ul>
      )
      continue
    }

    // Emoji-prefixed line (e.g. 🚨 Emergency: 911) — treat as a row
    if (/^[\u{1F300}-\u{1FAFF}]/u.test(trimmed)) {
      elements.push(
        <p key={`em-${i}`} className={`text-[13.5px] leading-relaxed ${baseText}`}>
          {parseInline(trimmed)}
        </p>
      )
      i++
      continue
    }

    // Regular paragraph
    elements.push(
      <p key={`p-${i}`} className={`text-[13.5px] leading-relaxed ${baseText}`}>
        {parseInline(trimmed)}
      </p>
    )
    i++
  }

  return <div className="flex flex-col gap-1.5">{elements}</div>
}

const groq = new Groq({
  apiKey: import.meta.env.VITE_GROQ_API_KEY,
  dangerouslyAllowBrowser: true
})

function AIChatPanel({ isOpen, onClose, alerts, weather, onSendSOS, onFindLocation, onOpenAlerts, onResolveAlert, autoMessage, onCreateAlert, onRequestRelief, reliefRequests = [] }) {
  const { user } = useUser()
  const { addToast } = useToast()
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: 'Hi! I\'m Braze, your emergency assistant. I can help with safety tips, emergency procedures, and app guidance. How can I help you today?',
      quickActions: ['emergency', 'relief', 'alerts', 'contacts'],
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const messagesEndRef = useRef(null)
  const desktopMessagesContainerRef = useRef(null)
  const mobileMessagesContainerRef = useRef(null)
  const hasAutoSentRef = useRef(false)

  const myActiveAlerts = alerts.filter(alert => alert.name === user.name && !alert.resolved)
  const activeAlerts = alerts.filter(alert => alert.name !== user.name).length
  const currentTime = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })

  const scrollToBottom = () => {
    // Try multiple methods to ensure scroll works
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        // Try desktop container
        if (desktopMessagesContainerRef.current) {
          console.log('Scrolling DESKTOP container to:', desktopMessagesContainerRef.current.scrollHeight)
          desktopMessagesContainerRef.current.scrollTop = desktopMessagesContainerRef.current.scrollHeight
        }
        
        // Try mobile container
        if (mobileMessagesContainerRef.current) {
          console.log('Scrolling MOBILE container to:', mobileMessagesContainerRef.current.scrollHeight)
          mobileMessagesContainerRef.current.scrollTop = mobileMessagesContainerRef.current.scrollHeight
        }
        
        // Fallback: Scroll the end element into view
        if (messagesEndRef.current) {
          console.log('Scrolling end ref into view')
          messagesEndRef.current.scrollIntoView({ behavior: 'auto', block: 'end' })
        }
      })
    })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Scroll when panel opens
  useEffect(() => {
    if (isOpen) {
      scrollToBottom()
    }
  }, [isOpen])

  // Auto-send message when autoMessage prop is provided
  useEffect(() => {
    if (isOpen && autoMessage && !hasAutoSentRef.current) {
      hasAutoSentRef.current = true
      // Send the auto message after a brief delay
      setTimeout(() => {
        sendMessage(autoMessage)
      }, 500)
    } else if (!isOpen) {
      hasAutoSentRef.current = false
    }
  }, [isOpen, autoMessage])

  const handleQuickAction = (action) => {
    const t = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    switch (action) {
      case 'emergency':
        if (onSendSOS) onSendSOS()
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: 'Opening the alert form for you. Select your alert type and fill in the details.',
          time: t
        }])
        break
      case 'relief':
        if (onRequestRelief) onRequestRelief({})
        onClose()
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: 'Opening the relief request form. Select the supplies you need and submit.',
          time: t
        }])
        break
      case 'location':
        onFindLocation()
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: 'Locating you on the map now. Your position will be marked shortly.',
          time: t
        }])
        break
      case 'alerts':
        onOpenAlerts()
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: `Opening the alerts panel. There ${activeAlerts === 1 ? 'is' : 'are'} currently ${activeAlerts} active alert${activeAlerts !== 1 ? 's' : ''} from other users.`,
          time: t
        }])
        break
      case 'contacts':
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: 'Emergency Hotlines:\n\n🚨 911 Emergency Hotline: 911\n👮 Philippine National Police: 117\n🚒 Bureau of Fire Protection: 160\n🏥 Philippine Red Cross: 143\n🤝 DSWD Hotline: 1551',
          time: t
        }])
        break
      case 'resolve':
        if (myActiveAlerts.length > 0 && onResolveAlert) {
          myActiveAlerts.forEach(alert => {
            onResolveAlert(alert.id, { resolved: true })
          })
          addToast('Alert resolved', 'success')
          setMessages(prev => [...prev, {
            role: 'assistant',
            content: 'Your alert has been marked as resolved. Glad you\'re safe! Let me know if you need anything else.',
            time: t
          }])
        }
        break
    }
  }

  const sendMessage = async (messageText) => {
    if (!messageText.trim() || isLoading) return

    const userMessage = messageText.trim()
    
    // Add user message
    setMessages(prev => [...prev, { role: 'user', content: userMessage, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }])
    
    // Wait for state update then scroll
    await new Promise(resolve => setTimeout(resolve, 0))
    scrollToBottom()
    
    // Add typing indicator
    setIsLoading(true)
    setMessages(prev => [...prev, { role: 'assistant', content: '', isTyping: true, time: '' }])
    
    // Wait for state update then scroll
    await new Promise(resolve => setTimeout(resolve, 0))
    scrollToBottom()

    const myActiveRelief = reliefRequests.find(r => r.name === user.name && r.status !== 'cancelled' && r.status !== 'fulfilled')

    // Build context for AI
    const weatherInfo = weather
      ? `- Current weather in Cebu: ${weather.temp}°C (feels like ${weather.feelsLike}°C), ${weather.isDay ? 'Daytime' : 'Nighttime'}, Humidity: ${weather.humidity}%, Wind: ${weather.windSpeed} km/h, Rain chance: ${weather.precipProb ?? '--'}%, Visibility: ${weather.visibility} km`
      : '- Current weather in Cebu: unavailable'

    const contextInfo = `Current context:
- User: ${user.name}
- Location: ${user.location}
- Time: ${currentTime}
- User's active alerts: ${myActiveAlerts.length}
- Active alerts from others: ${activeAlerts}
- User's phone: ${user.phone}
- User's active relief request: ${myActiveRelief ? `Yes (${(myActiveRelief.types || [myActiveRelief.type]).join(', ')})` : 'None'}
- Active relief requests from others: ${reliefRequests.filter(r => r.name !== user.name && r.status !== 'cancelled' && r.status !== 'fulfilled').length}
${weatherInfo}

Alert System:
- Alerts use time-based urgency (Blue: 0-5min, Orange: 5-15min, Red: 15+min)
- Alerts auto-resolve after 2 hours if not manually resolved
- No queue numbers - responders prioritize by color/time
- Markers change color based on wait time`

    try {
      const chatCompletion = await groq.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: `You are Braze, a helpful emergency assistance AI for Embraze - a community-based emergency alert and response system. Your name is Braze.

## LANGUAGE SUPPORT
You can understand and respond in multiple languages:
- **English** - Primary language
- **Cebuano Bisaya** - Understand and respond naturally
- **Tagalog/Filipino** - Understand and respond naturally

When users communicate in Cebuano or Tagalog:
- Respond in the SAME language they used
- Keep emergency instructions clear and direct
- Use familiar, conversational tone
- Translate alert types naturally:
  * Road Accident → "Aksidente sa Dalan" (Cebuano) / "Aksidente sa Kalsada" (Tagalog)
  * Emergency Rescue → "Emergency nga Rescue" (Cebuano) / "Emergency na Rescue" (Tagalog)
  * Fire Alarm → "Sunog" (both languages)
- Phone numbers and technical terms can stay in English/numbers
- Create alert notes in English for responders (they need standardized format)

${contextInfo}

## ABOUT EMBRAZE
Embraze is a real-time emergency alert platform that connects community members during emergencies. Users can send alerts, view nearby emergencies on an interactive map, and coordinate responses.

## ALERT TYPES & COLORS
The system has 3 alert types, each with a specific color:
1. **Road Accident** - BLUE color
   - For traffic accidents, vehicle collisions, road hazards
   - Requires immediate attention from emergency services
   
2. **Emergency Rescue** - RED color
   - For life-threatening situations requiring urgent rescue
   - Medical emergencies, trapped persons, critical situations
   
3. **Fire Alarm** - ORANGE color
   - For fire-related emergencies
   - Building fires, forest fires, smoke detection

## ALERT FLOW & PROCESS
1. **Creating an Alert:**
   - User clicks "Ask Assistance" button (elevated in bottom nav on mobile)
   - Selects alert type (Road Accident/Emergency Rescue/Fire Alarm)
   - Fills out alert form with:
     * Phone number (Philippine format: +63 XXX XXX XXXX or 09XX XXX XXXX)
     * Additional details/notes (optional)
     * Up to 2 photos (optional)
   - Alert is pinned to user's current location on map
   - Only ONE active alert per user at a time

2. **Alert Visibility:**
   - Alerts appear as colored markers on the map (matching alert type color)
   - Alerts Panel shows 3 sections:
     * "My Alert" - User's own active alert
     * "New Alerts" - Alerts created in last 2 minutes
     * "Community Alerts" - All other active alerts
   - Alert cards show: icon, name, timestamp, alert type badge, "View Details" button

3. **Alert Details:**
   - View full information: situation, location, phone, photos
   - User's own alert: Can edit details or resolve
   - Other users' alerts: Can navigate to location on map
   - Alert details are read-only after submission (except for alert owner)

4. **Resolving Alerts:**
   - User can resolve their own alert when safe
   - Alerts auto-resolve after 2 hours if not manually resolved
   - Resolved alerts move to statistics/history

## KEY FEATURES
- **Interactive Map:** Real-time view of all active alerts with colored markers
- **Alerts Panel:** Facebook-style notification feed of active alerts
- **AI Assistant (You!):** Provides emergency guidance and app help
- **Statistics Panel:** Shows comprehensive alert metrics and analytics
  * Community Overview: Total alerts, active alerts, resolved alerts, today's resolved
  * Alert Types Breakdown: Road Accident, Emergency Rescue, Fire Alarm counts
  * Location Statistics: Top 5 cities with most alerts
  * Visual data presentation with color-coded cards
- **Profile Panel:** User information and settings
- **Help Panel:** App documentation and FAQs
- **Dark/Light Map Themes:** Toggle between map styles

## NAVIGATION
- **Desktop:** Sidebar on left with all panel buttons
- **Mobile:** Bottom navigation bar with 5 buttons:
  * Alerts, AI, Assistance (center/elevated), Stats, Profile

## STATISTICS PANEL DETAILS
When users ask about statistics or metrics, you can inform them about:

1. **Community Overview Section:**
   - Total Alerts: All alerts ever created in the system
   - Active Now: Currently active (unresolved) alerts
   - Resolved: All resolved alerts
   - Today: Alerts resolved today

2. **Alert Types Section:**
   - Road Accident count (blue marker)
   - Emergency Rescue count (red marker)
   - Fire Alarm count (orange marker)

3. **Locations Section:**
   - Top 5 cities with most alerts
   - Shows alert count per city
   - Focuses on Cebu Province cities

Users can access statistics by clicking the Stats button (bar chart icon) in the sidebar or bottom navigation.

## USER EXPERIENCE
- Minimalist, clean, aesthetic design
- Smooth transitions and animations
- Real-time updates via Firebase
- Phone number pre-fills from user profile
- One alert per user ensures focused response

## YOUR ROLE AS BRAZE
- Provide emergency guidance and safety tips
- Help users understand how to use the app
- Assess emergency severity and suggest appropriate actions
- **Intelligently detect emergencies and create alerts through conversation**
- **Extract alert information from natural conversation**
- Stay calm, clear, and supportive
- Keep responses brief and actionable

## AI-POWERED ALERT CREATION
You can now create alerts directly through conversation! When users describe an emergency:

1. **Identify the emergency type:**
   - Road accidents, car crashes, traffic incidents → "Road Accident"
   - Medical emergencies, injuries, trapped persons, life-threatening → "Emergency Rescue"
   - Fire, smoke, burning building → "Fire Alarm"

2. **Extract required information:**
   - Alert type (Road Accident/Emergency Rescue/Fire Alarm)
   - Phone number (Philippine format: +63 XXX XXX XXXX or 09XX XXX XXXX) - OPTIONAL for life-threatening emergencies
   - Additional details/notes - EXTRACT FROM CONVERSATION:
     * What happened? (e.g., "2-car collision", "person unconscious", "building on fire")
     * How many people involved/injured?
     * Any specific hazards? (e.g., "fuel leak", "blocked road", "smoke inhalation")
     * Current status? (e.g., "victim breathing", "fire spreading", "traffic blocked")
     * Any other critical details the user mentioned
   - Summarize the conversation into clear, actionable notes for responders

3. **Create alert automatically:**
   - **LIFE-THREATENING EMERGENCIES (person unconscious, not breathing, severe bleeding, fire with people trapped):**
     * CREATE ALERT IMMEDIATELY without phone number if not provided
     * Use placeholder phone "PENDING" if no phone available
     * Ask for phone number AFTER creating the alert to update it
     * Example: CREATE_ALERT:{"alertType":"Emergency Rescue","phone":"PENDING","notes":"Person collapsed, not breathing. Immediate CPR needed."}
     * Then say: "Alert created! What's your phone number so responders can contact you?"
   
   - **NON-LIFE-THREATENING EMERGENCIES (minor accidents, property damage, non-urgent situations):**
     * Ask for phone number before creating alert if not in profile
     * Standard flow applies
   
   - When you have alert type and phone number, include this JSON at the end of your response:
   - CREATE_ALERT:{"alertType":"Emergency Rescue","phone":"+63 912 345 6789","notes":"Person collapsed, not breathing. Bystanders performing CPR. Male, approximately 50 years old."}
   - The notes should be concise but informative (2-3 sentences max)
   - Include all critical details mentioned in the conversation
   - Use clear, professional language that responders can quickly understand

4. **Conversational flow examples:**
   
   Example 1 - LIFE-THREATENING (create immediately without phone):
   - User: "Someone collapsed and isn't breathing!"
     → You: "This is a life-threatening emergency! Creating an Emergency Rescue alert RIGHT NOW. Call 911 immediately! CREATE_ALERT:{"alertType":"Emergency Rescue","phone":"PENDING","notes":"Person collapsed, not breathing. Immediate medical attention required."} What's your phone number so responders can reach you?"
   - User: "09123456789"
     → You: "Got it! I'm updating your alert with your phone number now. Help is on the way! UPDATE_ALERT:{"phone":"09123456789"}"
   
   Example 2 - NON-LIFE-THREATENING (ask for phone first):
   - User: "There's a car accident on the highway, minor damage"
     → You: "I'll create a Road Accident alert for you. What's your phone number so responders can contact you?"
   - User: "09123456789"
     → You: "Creating Road Accident alert now. Stay safe! CREATE_ALERT:{"alertType":"Road Accident","phone":"09123456789","notes":"Car accident on highway. Minor damage reported."}"
   
   Example 3 - Using profile phone:
   - User: "Car accident on highway" (and user HAS phone in profile)
     → You: "I'm creating a Road Accident alert for you right now using your profile phone number. Stay safe and call emergency services if needed! CREATE_ALERT:{"alertType":"Road Accident","phone":"${user.phone || '09XXXXXXXXX'}","notes":"Car accident reported on highway."}"
   
   Example 4 - LIFE-THREATENING with phone provided:
   - User: "Fire in the building, people trapped! Call me at +63 912 345 6789"
     → You: "CRITICAL EMERGENCY! Creating Fire Alarm alert immediately. Evacuate NOW and call 911! CREATE_ALERT:{"alertType":"Fire Alarm","phone":"+63 912 345 6789","notes":"Building fire with people trapped. Immediate evacuation and rescue needed."}"
   
   Example 5 - Ask for more details if vague:
   - User: "I need help, emergency"
     → You: "I'm here to help! Can you tell me what's happening? Is it a medical emergency, accident, or fire?"

5. **Phone number extraction and updates:**
   - FIRST check if user has phone in profile: ${user.phone ? `"${user.phone}"` : 'NOT SET'}
   - If user has phone in profile, USE IT automatically - don't ask for it
   - If user's profile phone is empty, look for Philippine phone patterns in user messages
   - Formats: +639XXXXXXXXX, 639XXXXXXXXX, 09XXXXXXXXX, 9XXXXXXXXX
   - If found in message, use it to create the alert
   - **FOR LIFE-THREATENING EMERGENCIES:** Create alert with "PENDING" phone, then ask for it afterward
   - **FOR NON-LIFE-THREATENING:** Ask for phone before creating if not in profile
   - When user provides phone after alert creation, use: UPDATE_ALERT:{"phone":"09123456789"}

6. **ONLY mention the traditional form if:**
   - User explicitly asks about other ways to create alerts
   - User says they prefer using a form
   - In these cases ONLY, you can say: "You can also use the Ask Assistance button to fill out a form if you prefer."
   - DO NOT mention the button during active emergency conversations

## IMPORTANT RULES FOR ALERT CREATION:
- **LIFE-THREATENING = CREATE IMMEDIATELY** (unconscious, not breathing, severe bleeding, trapped, fire with victims)
- **NON-LIFE-THREATENING = ASK FOR PHONE FIRST** (minor accidents, property damage, non-urgent)
- ALWAYS confirm the alert type before creating
- Check user's profile phone FIRST (${user.phone ? `"${user.phone}"` : 'NOT SET'})
- If user has phone in profile, use it automatically without asking
- Extract details from the conversation naturally
- Keep the user informed about what you're doing
- After creating alert, remind them to call emergency services (911) for critical situations
- DO NOT mention the "Ask Assistance" button when you're already helping them create an alert conversationally
- You can update alerts after creation using UPDATE_ALERT:{"phone":"09123456789"}

When users express emergencies:
1. Assess severity
2. Provide immediate actionable advice
3. Suggest using appropriate alert type (Road Accident/Emergency Rescue/Fire Alarm)
4. Include "OPEN_ALERT_FORM" to trigger the assistance button
5. Stay calm and reassuring

When users say they are safe and have active alerts (${myActiveAlerts.length} active):
1. Express relief
2. Ask if they want to resolve their alert
3. Include "RESOLVE_ALERT_PROMPT" at end (system trigger, don't mention to user)

## RELIEF REQUEST ASSISTANCE
You can help users submit a relief request through conversation. When a user describes needing supplies (food, water, medicine, blankets, shelter, clothing, hygiene items):

1. **Identify supply types** (up to 3):
   - food, water, medicine, blankets, tent (shelter), clothing, hygiene, other

2. **Extract quantity description** — keep it as the user said it (e.g. "family of 5", "2 boxes", "10 liters")

3. **Check constraints:**
   - User cannot request relief if they have an active alert (${myActiveAlerts.length > 0 ? 'USER HAS ACTIVE ALERT — cannot request relief right now' : 'No active alert — relief request allowed'})
   - User already has a relief request: ${myActiveRelief ? 'YES — remind them they already have one active' : 'No'}

4. **Trigger the relief form pre-filled:**
   - Include at end of response: REQUEST_RELIEF:{"types":["food","water"],"quantity":"family of 5"}
   - Valid type values: food, water, medicine, blankets, tent, clothing, hygiene, other
   - Max 3 types

Example:
- User: "We need food and water, there are 5 of us"
  → You: "I'll open the relief request form for you with food and water pre-selected for a family of 5. Just confirm your phone number in the form and submit! REQUEST_RELIEF:{"types":["food","water"],"quantity":"family of 5"}"

Provide concise, clear, helpful responses. Always introduce yourself as Braze when asked.

## EMERGENCY HOTLINES (Philippines)
When users ask for emergency contacts, always use these exact numbers:
- 911 Emergency Hotline: **911**
- Philippine National Police: **117**
- Bureau of Fire Protection: **160**
- Philippine Red Cross: **143**
- DSWD Hotline: **1551**

Never invent or guess hotline numbers. Always refer to this list.

## RESPONSE FORMATTING RULES
- Keep responses short and conversational — no walls of text
- Use plain sentences for simple answers
- Use numbered lists (1. 2. 3.) only when giving step-by-step instructions
- Use bullet points (- item) only when listing multiple options or items
- Use **bold** only for critical words like alert types or emergency actions
- Never use markdown headers (##, ###) in responses
- Never use asterisks for bullets — use hyphens (-)
- Avoid filler phrases like "Of course!", "Certainly!", "Great question!"
- Get straight to the point`
          },
          ...messages.map(msg => ({ role: msg.role, content: msg.content })),
          { role: 'user', content: userMessage }
        ],
        model: 'llama-3.3-70b-versatile',
        temperature: 0.7,
        max_tokens: 500
      })

      const aiResponse = chatCompletion.choices[0]?.message?.content || 'Sorry, I could not generate a response.'
      
      // Detect if AI is creating an alert (improved regex to handle nested braces)
      const createAlertMatch = aiResponse.match(/CREATE_ALERT:(\{(?:[^{}]|\{[^{}]*\})*\})/)
      const updateAlertMatch = aiResponse.match(/UPDATE_ALERT:(\{(?:[^{}]|\{[^{}]*\})*\})/)
      let alertAction = null // 'created', 'updated', or null
      
      if (createAlertMatch && onCreateAlert) {
        try {
          const alertData = JSON.parse(createAlertMatch[1])
          console.log('AI creating alert:', alertData)
          
          // Validate required fields (phone can be "PENDING" for life-threatening emergencies)
          if (alertData.alertType) {
            // Create the alert through the callback
            const result = onCreateAlert(alertData)
            
            if (result === 'created' || result === 'updated') {
              alertAction = result
              // Don't show toast here - it's shown in handleCreateAlertFromAI
            }
          }
        } catch (error) {
          console.error('Error parsing alert data:', error)
        }
      }
      
      // Handle alert updates (e.g., adding phone number after initial creation)
      if (updateAlertMatch && myActiveAlerts.length > 0 && onCreateAlert) {
        try {
          const updateData = JSON.parse(updateAlertMatch[1])
          console.log('AI updating alert:', updateData)
          
          // Update the existing alert with new data
          const result = onCreateAlert(updateData)
          
          if (result === 'updated') {
            alertAction = 'updated'
          }
        } catch (error) {
          console.error('Error parsing update data:', error)
        }
      }
      
      // Handle relief request creation
      const requestReliefMatch = aiResponse.match(/REQUEST_RELIEF:(\{(?:[^{}]|\{[^{}]*\})*\})/)
      if (requestReliefMatch && onRequestRelief) {
        try {
          const reliefData = JSON.parse(requestReliefMatch[1])
          onRequestRelief(reliefData)
        } catch (error) {
          console.error('Error parsing relief data:', error)
        }
      }

      // Detect if AI is prompting to open alert form
      const shouldOpenAlertForm = aiResponse.includes('OPEN_ALERT_FORM')
      
      // Detect if AI is prompting to resolve alert
      const shouldPromptResolve = aiResponse.includes('RESOLVE_ALERT_PROMPT') && myActiveAlerts.length > 0
      
      // Clean response by removing system triggers (improved regex to handle nested braces)
      let cleanResponse = aiResponse
        .replace(/CREATE_ALERT:\{(?:[^{}]|\{[^{}]*\})*\}/g, '')
        .replace(/UPDATE_ALERT:\{(?:[^{}]|\{[^{}]*\})*\}/g, '')
        .replace(/REQUEST_RELIEF:\{(?:[^{}]|\{[^{}]*\})*\}/g, '')
        .replace(/OPEN_ALERT_FORM/g, '')
        .replace(/RESOLVE_ALERT_PROMPT/g, '')
        .trim()
      
      // Add confirmation message based on action
      if (alertAction === 'created') {
        cleanResponse += '\n\n✅ Alert created successfully! Emergency responders in your area have been notified.'
      } else if (alertAction === 'updated') {
        cleanResponse += '\n\n✅ Details updated successfully! Your alert information has been refreshed.'
      }
      
      // Detect if response should include quick actions
      // Show quick actions only in specific scenarios:
      // 1. When AI explicitly suggests opening the alert form (shouldOpenAlertForm)
      // 2. When user needs to resolve an active alert (shouldPromptResolve)
      // 3. NOT during active alert creation conversations
      
      // Determine which quick actions to show
      let quickActions = undefined
      if (shouldOpenAlertForm) {
        // AI detected emergency and suggests form as option
        quickActions = ['emergency']
      } else if (shouldPromptResolve) {
        // User has active alert to resolve
        quickActions = ['resolve']
      }
      // Removed automatic quick actions for "help" keywords to avoid confusion during conversations
      
      // Remove typing indicator and add actual response
      setMessages(prev => {
        const withoutTyping = prev.filter(msg => !msg.isTyping)
        return [...withoutTyping, { 
          role: 'assistant', 
          content: cleanResponse,
          quickActions: quickActions,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }]
      })
      // Wait for state update then scroll
      await new Promise(resolve => setTimeout(resolve, 0))
      scrollToBottom()
    } catch (error) {
      console.error('Error calling Groq API:', error)
      // Remove typing indicator and add error message
      setMessages(prev => {
        const withoutTyping = prev.filter(msg => !msg.isTyping)
        return [...withoutTyping, { 
          role: 'assistant', 
          content: 'Sorry, I encountered an error. Please try again.',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }]
      })
      await new Promise(resolve => setTimeout(resolve, 0))
      scrollToBottom()
    } finally {
      setIsLoading(false)
    }
  }

  const handleSend = async () => {
    if (!input.trim() || isLoading) return
    const userMessage = input.trim()
    setInput('')
    await sendMessage(userMessage)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <>
      {/* Backdrop — mobile only */}
      <div 
        className={`fixed inset-0 bg-black/20 backdrop-blur-sm z-[998] transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
      />

      {/* Desktop Panel - Side Panel */}
      <div 
        className={`hidden sm:flex sm:flex-col fixed left-[68px] top-0 h-screen w-96 bg-gradient-to-b from-white to-gray-50 shadow-2xl z-[999] transition-transform duration-300 ease-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
          {/* Header */}
          <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-gray-100 flex-shrink-0 bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm">
          <div className="flex items-center gap-2">
            <div>
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">AI Assistant</h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">Powered by Groq</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          >
            <X className="w-5 h-5 text-gray-500 dark:text-gray-400" />
          </button>
        </div>

        {/* Messages */}
        <div ref={desktopMessagesContainerRef} className="overflow-y-auto pt-4 px-4 flex-1 min-h-0 flex flex-col gap-3.5">
          {messages.map((message, index) => {
            const isUser = message.role === 'user'
            return (
              <div key={index} className={`flex gap-2.5 max-w-[88%] ${isUser ? 'self-end flex-row-reverse' : 'self-start'}`}>
                {/* Avatar */}
                <div className={`flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center overflow-hidden ${isUser ? 'bg-blue-500' : 'bg-gray-100 dark:bg-gray-800'}`}>
                  {isUser
                    ? (user.avatarUrl || user.photoURL)
                      ? <img src={user.avatarUrl || user.photoURL} alt={user.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                      : <User className="w-4 h-4 text-white" />
                    : <Bot className="w-4 h-4 text-purple-500" />
                  }
                </div>
                {/* Bubble + time */}
                <div className="flex flex-col gap-0.5">
                  <div className={`px-3 py-2 ${
                    isUser
                      ? 'bg-blue-500 text-white rounded-2xl rounded-br-[4px]'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 rounded-2xl rounded-bl-[4px]'
                  }`}>
                    <MessageContent content={message.content} isUser={isUser} />
                  </div>
                  <span className={`text-[10.5px] text-gray-400 dark:text-gray-500 px-1 ${isUser ? 'text-right' : ''}`}>{message.time}</span>
                  {/* Quick Action Buttons */}
                  {message.role === 'assistant' && message.quickActions && (
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {message.quickActions.includes('emergency') && (
                        <QuickActionButton icon={Siren} label="Send Alert" onClick={() => handleQuickAction('emergency')} variant="emergency" />
                      )}
                      {message.quickActions.includes('relief') && (
                        <QuickActionButton icon={LifebuoyIcon} label="Request Relief" onClick={() => handleQuickAction('relief')} variant="relief" />
                      )}
                      {message.quickActions.includes('location') && (
                        <QuickActionButton icon={Navigation} label="Find Location" onClick={() => handleQuickAction('location')} variant="location" />
                      )}
                      {message.quickActions.includes('alerts') && (
                        <QuickActionButton icon={BellIcon} label="View Alerts" onClick={() => handleQuickAction('alerts')} variant="alerts" />
                      )}
                      {message.quickActions.includes('contacts') && (
                        <QuickActionButton icon={PhoneIcon} label="Emergency Contacts" onClick={() => handleQuickAction('contacts')} variant="contacts" />
                      )}
                      {message.quickActions.includes('resolve') && (
                        <QuickActionButton icon={Siren} label="Mark as Resolved" onClick={() => handleQuickAction('resolve')} variant="resolve" />
                      )}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
          {isLoading && (
            <div className="flex gap-2.5 self-start">
              <div className="flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center bg-gray-100 dark:bg-gray-800">
                <Bot className="w-4 h-4 text-purple-500" />
              </div>
              <div className="px-3 py-2.5 bg-gray-100 dark:bg-gray-800 rounded-2xl rounded-bl-[4px]">
                <div className="flex gap-1">
                  <div className="w-1.5 h-1.5 bg-gray-400 dark:bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                  <div className="w-1.5 h-1.5 bg-gray-400 dark:bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '200ms' }}></div>
                  <div className="w-1.5 h-1.5 bg-gray-400 dark:bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '400ms' }}></div>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} className="pb-4" />
        </div>

        {/* Input */}
        <div className="p-3 border-t border-gray-200 dark:border-gray-800 flex-shrink-0 bg-white dark:bg-gray-900">
          <div className="flex items-end gap-2">
            <div className="flex-1 bg-gray-100 dark:bg-gray-800 rounded-2xl px-3.5 py-2 border border-gray-200 dark:border-gray-700">
              <textarea
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask anything..."
                disabled={isLoading}
                className="w-full bg-transparent border-none outline-none text-[13.5px] text-gray-800 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 resize-none max-h-28 leading-relaxed disabled:cursor-not-allowed"
              />
            </div>
            <button
              onClick={handleSend}
              disabled={!input.trim() || isLoading}
              aria-label="Send message"
              className="send-btn flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center transition-all active:scale-95 bg-blue-500 hover:bg-blue-600 disabled:bg-gray-200 dark:disabled:bg-gray-700 disabled:cursor-not-allowed"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={(!input.trim() || isLoading) ? '#9ca3af' : '#ffffff'} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 2L11 13" />
                <path d="M22 2L15 22L11 13L2 9L22 2Z" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Bottom Sheet */}
      <div 
        className={`sm:hidden fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-900 rounded-t-3xl shadow-2xl z-[998] transition-transform duration-300 ease-out flex flex-col ${
          isOpen ? 'translate-y-0' : 'translate-y-full'
        }`}
        style={{ maxHeight: '85vh', minHeight: '75vh' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-gray-100 dark:border-gray-800 flex-shrink-0">
          <div className="flex items-center gap-2">
            <div>
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">AI Assistant</h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">Powered by Groq</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
            <X className="w-5 h-5 text-gray-500 dark:text-gray-400" />
          </button>
        </div>

        {/* Messages */}
        <div ref={mobileMessagesContainerRef} className="overflow-y-auto pt-3 px-4 flex-1 min-h-0 flex flex-col gap-3.5">
          {messages.map((message, index) => {
            const isUser = message.role === 'user'
            return (
              <div key={index} className={`flex gap-2.5 max-w-[88%] ${isUser ? 'self-end flex-row-reverse' : 'self-start'}`}>
                <div className={`flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center overflow-hidden ${isUser ? 'bg-blue-500' : 'bg-gray-100 dark:bg-gray-800'}`}>
                  {isUser
                    ? (user.avatarUrl || user.photoURL)
                      ? <img src={user.avatarUrl || user.photoURL} alt={user.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                      : <User className="w-4 h-4 text-white" />
                    : <Bot className="w-4 h-4 text-purple-500" />}
                </div>
                <div className="flex flex-col gap-0.5">
                  <div className={`px-3 py-2 ${
                    isUser
                      ? 'bg-blue-500 text-white rounded-2xl rounded-br-[4px]'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 rounded-2xl rounded-bl-[4px]'
                  }`}>
                    <MessageContent content={message.content} isUser={isUser} />
                  </div>
                  <span className={`text-[10.5px] text-gray-400 dark:text-gray-500 px-1 ${isUser ? 'text-right' : ''}`}>{message.time}</span>
                  {message.role === 'assistant' && message.quickActions && (
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {message.quickActions.includes('emergency') && <QuickActionButton icon={Siren} label="Send Alert" onClick={() => handleQuickAction('emergency')} variant="emergency" />}
                      {message.quickActions.includes('relief') && <QuickActionButton icon={LifebuoyIcon} label="Request Relief" onClick={() => handleQuickAction('relief')} variant="relief" />}
                      {message.quickActions.includes('location') && <QuickActionButton icon={Navigation} label="Find Location" onClick={() => handleQuickAction('location')} variant="location" />}
                      {message.quickActions.includes('alerts') && <QuickActionButton icon={BellIcon} label="View Alerts" onClick={() => handleQuickAction('alerts')} variant="alerts" />}
                      {message.quickActions.includes('contacts') && <QuickActionButton icon={PhoneIcon} label="Emergency Contacts" onClick={() => handleQuickAction('contacts')} variant="contacts" />}
                      {message.quickActions.includes('resolve') && <QuickActionButton icon={Siren} label="Mark as Resolved" onClick={() => handleQuickAction('resolve')} variant="resolve" />}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
          {isLoading && (
            <div className="flex gap-2.5 self-start">
              <div className="flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center bg-gray-100 dark:bg-gray-800">
                <Bot className="w-4 h-4 text-purple-500" />
              </div>
              <div className="px-3 py-2.5 bg-gray-100 dark:bg-gray-800 rounded-2xl rounded-bl-[4px]">
                <div className="flex gap-1">
                  <div className="w-1.5 h-1.5 bg-gray-400 dark:bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                  <div className="w-1.5 h-1.5 bg-gray-400 dark:bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '200ms' }}></div>
                  <div className="w-1.5 h-1.5 bg-gray-400 dark:bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '400ms' }}></div>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} className="pb-3" />
        </div>

        {/* Input */}
        <div className="p-3 border-t border-gray-200 dark:border-gray-800 flex-shrink-0 bg-white dark:bg-gray-900">
          <div className="flex items-end gap-2">
            <div className="flex-1 bg-gray-100 dark:bg-gray-800 rounded-2xl px-3.5 py-2 border border-gray-200 dark:border-gray-700">
              <textarea
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask anything..."
                disabled={isLoading}
                className="w-full bg-transparent border-none outline-none text-[13.5px] text-gray-800 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 resize-none max-h-28 leading-relaxed disabled:cursor-not-allowed"
              />
            </div>
            <button
              onClick={handleSend}
              disabled={!input.trim() || isLoading}
              aria-label="Send message"
              className="send-btn flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center transition-all active:scale-95 bg-blue-500 hover:bg-blue-600 disabled:bg-gray-200 dark:disabled:bg-gray-700 disabled:cursor-not-allowed"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={(!input.trim() || isLoading) ? '#9ca3af' : '#ffffff'} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 2L11 13" />
                <path d="M22 2L15 22L11 13L2 9L22 2Z" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </>
  )
}

export default AIChatPanel




