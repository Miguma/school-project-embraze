# AGENTS.md

Agentic coding guidelines for the Embraze project (emergency response/disaster relief app).

## Build Commands

```bash
npm install          # Install dependencies
npm run dev          # Start dev server (http://localhost:5173)
npm run build        # Production build to /dist
npm run preview      # Preview production build
npm run lint         # Run ESLint on entire codebase
```

**Single file operations:**
```bash
npx eslint src/App.jsx              # Lint specific file
npx eslint src/components/*.jsx     # Lint directory
npx eslint --fix src/File.jsx       # Auto-fix issues
```

**Note:** No test framework is currently configured.

## Tech Stack

React 19 + Vite (beta) | Tailwind CSS 3.4 | Firebase Realtime Database | AWS Cognito | Leaflet + MapLibre GL | Lucide React (primary) + Heroicons (secondary) | Framer Motion | Groq AI SDK

## File Naming

- Components: `PascalCase.jsx` (e.g., `AlertsPanel.jsx`)
- Utilities: `lowercase.js` (e.g., `firebase.js`)
- Contexts: `PascalCase.jsx`
- One component per file, default exports

## Naming Conventions

| Type | Convention | Examples |
|------|------------|----------|
| Components | PascalCase | `AlertDetailsPanel` |
| Functions/variables | camelCase | `handleSubmit`, `isLoading` |
| Constants | UPPER_SNAKE_CASE | `TWO_MINUTES`, `ALERT_TYPES` |
| State | `isXxx`, `hasXxx`, `xxxCount` | `isOpen`, `hasError` |
| Props (handlers) | `onXxx` | `onClose`, `onSubmit` |
| Props (setters) | `setXxx` | `setIsOpen`, `setAlerts` |

## Import Order (strict)

1. React/core imports
2. External libraries (Firebase, Lucide, Heroicons)
3. Internal utilities
4. Internal components (alphabetically)
5. Context providers/hooks

```jsx
import { useState, useEffect } from 'react'
import { signInWithPopup } from 'firebase/auth'
import { ref as dbRef, onValue } from 'firebase/database'
import { auth, database } from './firebase'
import { Eye } from 'lucide-react'
import { XMarkIcon } from '@heroicons/react/24/outline'
import Map from './Map'
import AlertsPanel from './AlertsPanel'
import { useUser } from './UserContext'
import { useToast } from './ToastContext'
```

## Component Structure

```jsx
import { useState, useEffect } from 'react'
import { SomeIcon } from 'lucide-react'

export function ComponentName({ prop1, prop2 = 'default' }) {
  const [isLoading, setIsLoading] = useState(false)
  
  useEffect(() => {
    // cleanup with return
  }, [dep])
  
  return (
    <div className="...">
      {/* JSX */}
    </div>
  )
}

export default ComponentName
```

## Props Pattern

- Destructure props with defaults for optional ones
- Use `onXxx` naming (not `handleXxx`)
- Use `=== true` for explicit boolean checks: `if (alert.resolved === true)`

## State Management

- Global: React Context (`UserContext`, `ToastContext`)
- Local: `useState`
- Refs: `useRef` for DOM elements
- Functional updates: `setAlerts(prev => [...prev, newAlert])`

### Lazy Initialization
```jsx
const [seenAlertIds, setSeenAlertIds] = useState(() => {
  const saved = localStorage.getItem('seenAlertIds')
  return saved ? JSON.parse(saved) : []
})
```

## Async/Await & Error Handling

Always use try/catch with async functions. Show feedback via toast:

```jsx
const handleSubmit = async (data) => {
  try {
    setIsSubmitting(true)
    await saveToDatabase(data)
    addToast('Success', 'success')
  } catch (error) {
    console.error('Error saving:', error)
    addToast(`Failed: ${error.message}`, 'error')
  } finally {
    setIsSubmitting(false)
  }
}
```

For silent failures: `.remove(ref).catch(() => {})`

## Firebase Patterns

```jsx
// Database reference alias
import { ref as dbRef, onValue, set, update, remove, get } from 'firebase/database'

// Always return unsubscribe for cleanup
const unsubscribe = onValue(dbRef(database, 'alerts'), 
  (snapshot) => { /* handle data */ },
  (error) => { console.error('Firebase error:', error) }
)
return () => unsubscribe()
```

## CSS/Tailwind

- All styling: Tailwind CSS (no inline styles unless dynamic)
- Dark mode: `class` strategy with `dark:` prefix
- Z-index: Panels `z-[999]`, Toasts `z-[2000]`
- Icon sizing: Lucide `w-4 h-4` to `w-6 h-6`, stroke-[2]; Heroicons `stroke-[2.5]`

## Accessibility

- Semantic HTML
- `aria-label` for icon-only buttons
- Focus states: `focus:outline-none focus:ring-2 focus:ring-gray-300`
- Touch targets: minimum 44x44px

## ESLint

`eslint.config.js` (flat config). Key rule: `no-unused-vars` errors except variables starting with uppercase or underscore.

## Environment Variables

Use `VITE_` prefix: `import.meta.env.VITE_VARIABLE_NAME`

## Key Files

| File | Purpose |
|------|---------|
| `src/App.jsx` | Main app, auth logic |
| `src/firebase.js` | Firebase initialization |
| `src/cognito.js` | AWS Cognito auth |
| `src/UserContext.jsx` | User state |
| `src/ToastContext.jsx` | Toast notifications |
| `src/Map.jsx` | Map with markers |
| `src/AlertsPanel.jsx` | Alert list panel |

## Common Patterns

### Panel/Modal (desktop + mobile)
```jsx
{/* Backdrop */}
<div className={`fixed inset-0 bg-black/20 backdrop-blur-sm z-[999] ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} onClick={onClose} />
{/* Desktop panel */}
<div className="hidden sm:block fixed left-16 top-0 h-screen w-96 z-[999]">{/* content */}</div>
{/* Mobile bottom sheet */}
<div className="sm:hidden fixed bottom-0 left-0 right-0 z-[999]">{/* content */}</div>
```

### Firebase data to array
```jsx
const array = Object.entries(data)
  .map(([id, item]) => ({ ...item, id }))
  .sort((a, b) => b.createdAt - a.createdAt)
```

### Cognito Auth Error Handling
```jsx
if (error.code === 'UserNotFoundException') {
  addToast('No account found. Sign up first', 'error')
} else if (error.code === 'NotAuthorizedException') {
  addToast('Incorrect email or password', 'error')
} else if (error.code === 'UsernameExistsException') {
  addToast('Email already exists', 'error')
} else if (error.code === 'CodeMismatchException') {
  addToast('Invalid verification code', 'error')
}
```

### Stable Refs for Listeners
Use refs to avoid re-subscribing when userId changes:
```jsx
const currentUserIdRef = useRef(null)
useEffect(() => { currentUserIdRef.current = currentUserId }, [currentUserId])

// In listener
const userId = currentUserIdRef.current
```

### Audio Context (Mobile)
```jsx
useEffect(() => {
  const unlock = async () => {
    const ctx = new (window.AudioContext || window.webkitAudioContext)()
    if (ctx.state === 'suspended') await ctx.resume()
    // ... preload audio
  }
  document.addEventListener('touchstart', unlock, { once: true })
  document.addEventListener('click', unlock, { once: true })
  return () => {
    document.removeEventListener('touchstart', unlock)
    document.removeEventListener('click', unlock)
  }
}, [])
```