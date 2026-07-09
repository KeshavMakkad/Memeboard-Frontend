/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Inter"', 'system-ui', 'sans-serif'],
        body: ['"Inter"', 'system-ui', 'sans-serif'],
      },
      colors: {
        gag: {
          bg: '#0a0b0e',                       // base (cool near-black)
          card: 'rgba(255,255,255,0.035)',     // glass panel
          cardHover: 'rgba(255,255,255,0.065)',
          nav: '#0b0c10',                       // solid, used with opacity utils
          border: 'rgba(255,255,255,0.08)',     // hairline
          borderStrong: 'rgba(255,255,255,0.14)',
          text: '#e7e8ec',
          muted: '#8b909b',
          subtle: '#565b66',
          accent: '#3b82f6',                    // electric blue
          accentHover: '#5a9bff',
          accent2: '#22d3ee',                   // cyan (gradient partner)
          green: '#34d399',
          red: '#fb7185',
          amber: '#fbbf24',
        },
      },
      boxShadow: {
        card: '0 1px 2px rgba(0,0,0,0.4)',
        lift: '0 20px 50px -18px rgba(0,0,0,0.8)',
        pop: '0 24px 60px -16px rgba(0,0,0,0.75)',
        glow: '0 6px 30px -6px rgba(59,130,246,0.55)',
      },
      animation: {
        'fade-in': 'fadeIn 0.25s ease-out',
        'scale-in': 'scaleIn 0.18s cubic-bezier(0.16,1,0.3,1)',
        'slide-up': 'slideUp 0.3s cubic-bezier(0.16,1,0.3,1)',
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
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        wave: { '0%,100%': { height: '30%' }, '50%': { height: '100%' } },
      },
    },
  },
  plugins: [],
}
