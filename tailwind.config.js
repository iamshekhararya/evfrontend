/** @type {import('tailwindcss').Config} */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        display: ['Sora', 'system-ui', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      colors: {
        app: v('app'),
        panel: v('panel'),
        panel2: v('panel2'),
        ink: v('ink'),
        mute: v('mute'),
        line: v('line'),
        brand: { DEFAULT: '#7c3aed', soft: '#a78bfa', deep: '#5b21b6' },
      },
      boxShadow: {
        glow: '0 10px 40px -10px rgb(124 58 237 / 0.55)',
        card: '0 1px 0 rgb(255 255 255 / 0.6) inset, 0 12px 32px -18px rgb(76 29 149 / 0.35)',
      },
    },
  },
  plugins: [],
}


