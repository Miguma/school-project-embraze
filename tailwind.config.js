/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      keyframes: {
        'slide-up': {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
        'theme-menu': {
          from: { opacity: '0', transform: 'translateX(-8px)' },
          to:   { opacity: '1', transform: 'translateX(0)' },
        },
        'slide-in-right': {
          from: { opacity: '0', transform: 'translateX(24px)' },
          to:   { opacity: '1', transform: 'translateX(0)' },
        },
        'slide-in-left': {
          from: { opacity: '0', transform: 'translateX(-24px)' },
          to:   { opacity: '1', transform: 'translateX(0)' },
        },
        'caret-blink': {
          '0%,70%,100%': { opacity: '1' },
          '20%,50%':     { opacity: '0' },
        },
      },
      animation: {
        'slide-up':       'slide-up 0.18s cubic-bezier(0.4, 0, 0.2, 1)',
        'theme-menu':     'theme-menu 0.18s cubic-bezier(0.4, 0, 0.2, 1)',
        'slide-in-right': 'slide-in-right 0.22s cubic-bezier(0.4, 0, 0.2, 1)',
        'slide-in-left':  'slide-in-left 0.22s cubic-bezier(0.4, 0, 0.2, 1)',
        'caret-blink':    'caret-blink 1.25s ease-out infinite',
      },
    },
  },
  plugins: [],
}
