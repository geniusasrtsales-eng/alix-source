/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        alix: {
          navy: '#101B35',          // Deep Navy primary dark background
          blue: '#2563EB',          // Electric Blue primary interactive
          emerald: '#16C784',       // Emerald brand accent
          mint: '#48E0B0',          // Mint secondary accent
          grey: '#F3F5F7',          // Soft Grey light background
          darkSurface: '#162344',   // Elevated dark surface
          darkBorder: '#1F2E54',    // Dark mode borders
          lightBorder: '#E2E8F0',   // Light mode borders
          darkHover: '#1C2C55',     // Dark mode hover state
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      animation: {
        'pulse-subtle': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'spin-slow': 'spin 12s linear infinite',
      }
    },
  },
  plugins: [],
}
