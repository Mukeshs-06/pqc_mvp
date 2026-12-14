/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"IBM Plex Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        lab: {
          bg: '#0E1116',
          panel: '#14171D',
          tile: '#1A1E26',
          border: '#272C36',
          cyan: '#00D4FF',
          amber: '#F59E0B',
          emerald: '#10B981',
          red: '#EF4444',
        },
      },
    },
  },
  plugins: [],
};
