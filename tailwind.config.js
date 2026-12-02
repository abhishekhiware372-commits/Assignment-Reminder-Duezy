/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        duezy: {
          black: '#171717',
          cream: '#F6EFE6',
          'cream-soft': '#FBF7F2',
          'cream-deep': '#ECE2D4',
          espresso: '#413A39',
          mauve: '#D9B8C7',
          sage: '#B8C9B2',
          apricot: '#E8C49A',
          lavender: '#C8B7E2',
          rose: '#D9A7A0',
          charcoal: '#1C1918',
          'charcoal-elevated': '#252120',
          'charcoal-border': '#332D2B',
        },
      },
      fontFamily: {
        display: ['"Fraunces"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        bubble: '0 4px 12px -2px rgba(23, 23, 23, 0.08), inset 0 1px 1px rgba(255, 255, 255, 0.65)',
        'bubble-hover': '0 10px 24px -4px rgba(23, 23, 23, 0.14), inset 0 1px 2px rgba(255, 255, 255, 0.8)',
        'bubble-dark': '0 6px 16px -2px rgba(0, 0, 0, 0.4), inset 0 1px 1px rgba(255, 255, 255, 0.16)',
        card: '0 2px 12px -2px rgba(65, 58, 57, 0.06)',
        'card-hover': '0 10px 28px -6px rgba(65, 58, 57, 0.1)',
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
        '4xl': '2rem',
      },
    },
  },
  plugins: [],
}
