/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Geist"', 'system-ui', 'sans-serif'],
        mono: ['"Geist Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        gag: {
          bg: 'var(--bg)',
          card: 'var(--surface)',
          cardHover: 'var(--surface-2)',
          fill: 'var(--fill)',
          fillStrong: 'var(--fill-2)',
          border: 'var(--border)',
          text: 'var(--text)',
          muted: 'var(--muted)',
          subtle: 'var(--subtle)',
          accent: 'var(--accent)',
          accentHover: 'var(--accent-strong)',
          green: 'var(--good)',
          red: 'var(--bad)',
        },
      },
      boxShadow: {
        card: '0 1px 2px rgba(0,0,0,0.18)',
        lift: '0 14px 34px -14px rgba(0,0,0,0.45)',
        pop: '0 18px 48px -16px rgba(0,0,0,0.5)',
      },
      animation: {
        'fade-in': 'fadeIn 0.25s ease-out',
        'scale-in': 'scaleIn 0.16s cubic-bezier(0.16,1,0.3,1)',
        'slide-up': 'slideUp 0.28s cubic-bezier(0.16,1,0.3,1)',
        'wave': 'wave 1s ease-in-out infinite',
        'spin-slow': 'spin 0.8s linear infinite',
      },
      keyframes: {
        fadeIn: { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.97)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        wave: { '0%,100%': { height: '30%' }, '50%': { height: '100%' } },
      },
    },
  },
  plugins: [],
}
