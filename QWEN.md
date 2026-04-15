# Embraze - Project Context

## Project Overview

**Embraze** is a real-time community emergency alert web application for Cebu, Philippines. The platform enables users to report emergencies, coordinate responders, and monitor live incidents across the entire province of Cebu.

### Core Features

- **Real-time Alert System**: Users can create and view emergency alerts on an interactive map
- **AI-Powered Alert Creation**: Conversational alert creation through "Braze" AI assistant (powered by Groq/LLaMA)
- **Multiple Authentication Methods**: 
  - AWS Cognito (email/password)
  - Firebase (Google OAuth)
- **Relief Request System**: Community members can request and offer relief assistance
- **Live Statistics Dashboard**: Real-time emergency statistics
- **Dark Mode Support**: Full theme switching capability
- **Mobile-First Design**: Optimized for mobile emergency use

### Technology Stack

| Category | Technology |
|----------|------------|
| **Frontend Framework** | React 19.2 with Vite 8 (beta) |
| **Styling** | Tailwind CSS 3.4 |
| **Maps** | Leaflet 1.9, MapLibre GL 5.19 |
| **Backend Services** | Firebase Realtime Database, AWS Cognito |
| **AI Integration** | Groq SDK (LLaMA 3.3 70B) |
| **Deployment** | Vercel |
| **Icons** | Lucide React, Heroicons, Font Awesome |
| **Animations** | Lottie Web |

## Project Structure

```
embraze/
├── public/                 # Static assets (favicons, logos, sounds)
├── src/
│   ├── App.jsx            # Main application component (3200+ lines)
│   ├── Map.jsx            # Interactive map with Leaflet/MapLibre
│   ├── Sidebar.jsx        # Collapsible sidebar navigation
│   ├── firebase.js        # Firebase configuration & exports
│   ├── cognito.js         # AWS Cognito authentication handlers
│   ├── UserContext.jsx    # User state management
│   ├── ToastContext.jsx   # Toast notification system
│   ├── ProductTour.jsx    # First-time user onboarding
│   ├── SplashScreen.jsx   # App loading splash screen
│   │
│   # Feature Panels
│   ├── AIChatPanel.jsx    # AI assistant chat interface
│   ├── AlertsPanel.jsx    # Alert list & management
│   ├── AlertDetailsPanel.jsx
│   ├── AlertFormModal.jsx
│   ├── ReliefPanel.jsx    # Relief request management
│   ├── ReliefFormModal.jsx
│   ├── ReliefRequestDetailsPanel.jsx
│   ├── ProfilePanel.jsx   # User profile settings
│   ├── StatisticsPanel.jsx # Emergency statistics
│   ├── ClusterPanel.jsx   # Alert clustering UI
│   ├── HelpPanel.jsx      # Help & support
│   │
│   # Legal
│   ├── TermsOfService.jsx
│   └── PrivacyPolicy.jsx
│
├── index.html             # HTML entry point with SEO meta tags
├── package.json           # Dependencies & scripts
├── vite.config.js         # Vite configuration (React Compiler enabled)
├── tailwind.config.js     # Tailwind CSS configuration
├── eslint.config.js       # ESLint configuration
├── vercel.json            # Vercel deployment config
└── firebase-database-rules.json
```

## Building and Running

### Prerequisites

- Node.js 18+ (Vite 8 beta requires modern Node)
- npm or yarn

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

Runs the development server with hot module replacement (HMR).

### Production Build

```bash
npm run build
```

Builds the production bundle to `dist/` directory.

### Preview Production Build

```bash
npm run preview
```

### Linting

```bash
npm run lint
```

## Environment Variables

The application requires the following environment variables (configured in `.env` or Vercel):

### Firebase Configuration
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_DATABASE_URL`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`

### AWS Cognito
- `VITE_COGNITO_USER_POOL_ID`
- `VITE_COGNITO_CLIENT_ID`

### AI & Services
- `VITE_GROQ_API_KEY` - Groq AI API key for Braze assistant
- `VITE_RECAPTCHA_SITE_KEY` - Google reCAPTCHA v3 site key

## Key Implementation Details

### Authentication Flow

1. **Cognito (Primary)**: Email/password authentication with email verification
2. **Firebase Anonymous**: Used for database access even for Cognito users
3. **Google OAuth**: Alternative sign-in via Firebase Auth

### Real-time Data Synchronization

- Firebase Realtime Database listeners for alerts, relief requests, and notifications
- Connection state monitoring with automatic reconnection
- LocalStorage for caching seen alert/relief IDs

### AI Alert Creation

The Braze AI assistant can create alerts conversationally:
- AI responds with `CREATE_ALERT:{...}` JSON trigger
- Supports: Road Accident, Emergency Rescue, Fire Alarm
- Auto-extracts phone numbers and emergency type from natural language
- Falls back to traditional form if AI cannot parse data

### Map Features

- User location tracking with geolocation API
- Alert markers with clustering support
- Multiple map tile themes (positron, dark matter, etc.)
- Reverse geocoding via OpenStreetMap Nominatim

### Notification System

- Toast notifications via `ToastContext`
- Audio alerts for new emergencies (siren) and responder updates (chime)
- Push-style in-app notifications for real-time events

## Development Conventions

### Code Style

- **ESLint**: Strict React Hooks and React Refresh rules
- **Component Naming**: PascalCase for components, descriptive prop names
- **State Management**: React Context for global state (`UserContext`, `ToastContext`)
- **Event Handlers**: `handleXxx` naming convention

### React Patterns

- **React Compiler**: Babel plugin enabled for automatic memoization
- **Hooks**: Heavy use of `useEffect`, `useRef`, `useState`, `useCallback`
- **Refs**: Used for parent-child communication (map methods via `useImperativeHandle`)

### File Organization

- One component per file
- Context providers in separate files (`*Context.jsx`)
- CSS alongside components (`App.css`, `index.css`)

## Deployment

### Vercel Configuration

```json
{
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "framework": "vite"
}
```

### Deployment Steps

1. Push code to connected Git repository
2. Vercel auto-deploys on push to main branch
3. Ensure all 11 environment variables are configured in Vercel Dashboard
4. Redeploy after adding new environment variables

## Known Features & Capabilities

| Feature | Status |
|---------|--------|
| User Authentication (Cognito) | ✅ Active |
| User Authentication (Google) | ✅ Active |
| Alert Creation (Form) | ✅ Active |
| Alert Creation (AI) | ✅ Active |
| Real-time Alert Updates | ✅ Active |
| Relief Request System | ✅ Active |
| Statistics Dashboard | ✅ Active |
| Dark Mode | ✅ Active |
| Mobile Responsive | ✅ Active |
| Product Tour | ✅ Active |
| Email Verification | ✅ Active |
| Password Reset | ✅ Active |

## Common Commands Reference

```bash
# Development
npm run dev          # Start dev server

# Build & Test
npm run build        # Production build
npm run lint         # Run ESLint
npm run preview      # Preview production build

# Git
git status
git diff HEAD
git log -n 3
```

## Important Notes

1. **Firebase Anonymous Auth**: Even Cognito users sign in anonymously to Firebase for database access, but use Cognito username as the actual userId
2. **Minimum Loading Time**: Splash screen enforces 500ms minimum for perceived performance
3. **Audio Context**: Requires user interaction to unlock (iOS/Android requirement)
4. **One Alert Per User**: Users can only have one active (unresolved) alert at a time
5. **Geo-Region**: Application is geo-targeted to Cebu, Philippines (10.3157, 123.8854)

## Related Documentation Files

- `README.md` - Project overview and quick start
- `DEPLOYMENT.md` - Detailed deployment guide
- `IMPLEMENTATION_SUMMARY.md` - AI alert creation implementation
- `VERCEL_ENV_VARIABLES.txt` - Environment variable reference
- `firebase-database-rules.json` - Firebase security rules
- `AI_ALERT_CREATION.md` - AI-powered alert creation documentation
- `AGENTS.md` - Agentic coding guidelines
