/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Geist"', 'system-ui', 'sans-serif'],
        mono: ['"Geist Mono"', 'ui-monospace', 'monospace'],
      },
      // Console palette — every value is a CSS var so light/dark both work.
      colors: {
        base: 'var(--bg)',
        panel: 'var(--panel)',
        raised: 'var(--raised)',
        fill: 'var(--fill)',
        fill2: 'var(--fill-2)',
        line: 'var(--line)',
        ink: 'var(--ink)',
        muted: 'var(--muted)',
        faint: 'var(--faint)',
        led: 'var(--led)',
        ledStrong: 'var(--led-strong)',
        ledInk: 'var(--led-ink)',
        go: 'var(--go)',
        stop: 'var(--stop)',
      },
      boxShadow: {
        card: '0 1px 2px rgba(0,0,0,0.18)',
        lift: '0 14px 34px -14px rgba(0,0,0,0.45)',
        pop: '0 18px 48px -16px rgba(0,0,0,0.5)',
        // The glow of a lit pad.
        led: '0 0 0 1px var(--led), 0 0 26px -6px color-mix(in srgb, var(--led) 65%, transparent)',
        go: '0 0 0 1px var(--go), 0 0 22px -6px color-mix(in srgb, var(--go) 60%, transparent)',
      },
      animation: {
        'fade-in': 'fadeIn 0.25s ease-out',
        'scale-in': 'scaleIn 0.16s cubic-bezier(0.16,1,0.3,1)',
        'slide-up': 'slideUp 0.28s cubic-bezier(0.16,1,0.3,1)',
        'vu': 'vu 0.9s ease-in-out infinite',
        'blink': 'blink 1.6s ease-in-out infinite',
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
        vu: { '0%,100%': { height: '30%' }, '50%': { height: '100%' } },
        blink: { '0%,100%': { opacity: '1' }, '50%': { opacity: '0.35' } },
      },
    },
  },
  plugins: [],
}
