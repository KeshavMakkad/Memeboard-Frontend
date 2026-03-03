/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Fredoka"', 'sans-serif'],
        body: ['"Nunito"', 'sans-serif'],
      },
      colors: {
        gag: {
          bg: '#0b0b0b',
          card: '#1a1a1a',
          cardHover: '#222222',
          nav: '#111111',
          border: '#2a2a2a',
          text: '#e8e8e8',
          muted: '#888888',
          blue: '#0098f8',
          green: '#2ecc71',
          orange: '#ff6600',
          red: '#e74c3c',
          yellow: '#f1c40f',
          pink: '#ff69b4',
          accent: '#0098f8',
        },
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out',
        'pulse-soft': 'pulseSoft 2s ease-in-out infinite',
        'glow': 'glow 1.5s ease-in-out infinite',
        'ripple': 'ripple 1.5s ease-out infinite',
        'wave': 'wave 1s ease-in-out infinite',
        'bounce-in': 'bounceIn 0.4s cubic-bezier(0.68,-0.55,0.27,1.55)',
        'pop': 'pop 0.2s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.7' },
        },
        glow: {
          '0%, 100%': { boxShadow: '0 0 15px rgba(0, 152, 248, 0.3)' },
          '50%': { boxShadow: '0 0 30px rgba(0, 152, 248, 0.5)' },
        },
        ripple: {
          '0%': { width: '20px', height: '20px', opacity: '0.8' },
          '100%': { width: '200px', height: '200px', opacity: '0' },
        },
        wave: {
          '0%, 100%': { height: '50%' },
          '50%': { height: '100%' },
        },
        bounceIn: {
          '0%': { transform: 'scale(0.3)', opacity: '0' },
          '50%': { transform: 'scale(1.05)' },
          '70%': { transform: 'scale(0.95)' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        pop: {
          '0%': { transform: 'scale(0.95)' },
          '50%': { transform: 'scale(1.05)' },
          '100%': { transform: 'scale(1)' },
        },
      },
    },
  },
  plugins: [],
}
