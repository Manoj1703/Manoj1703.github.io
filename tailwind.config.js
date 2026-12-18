/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'color-mix(in srgb, var(--bg) calc(<alpha-value> * 100%), transparent)', fg: 'color-mix(in srgb, var(--fg) calc(<alpha-value> * 100%), transparent)', line: 'color-mix(in srgb, var(--line) calc(<alpha-value> * 100%), transparent)',
        accent: 'color-mix(in srgb, var(--accent) calc(<alpha-value> * 100%), transparent)', signal: 'color-mix(in srgb, var(--signal) calc(<alpha-value> * 100%), transparent)', warm: 'color-mix(in srgb, var(--warm) calc(<alpha-value> * 100%), transparent)',
        muted: 'color-mix(in srgb, var(--muted) calc(<alpha-value> * 100%), transparent)', card: 'color-mix(in srgb, var(--card) calc(<alpha-value> * 100%), transparent)',
      },
      fontFamily: {
        display: ['"Clash Display"', '"Archivo Variable"', 'system-ui', 'sans-serif'],
        body: ['"General Sans"', '"Inter Variable"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      transitionTimingFunction: { expo: 'cubic-bezier(0.16, 1, 0.3, 1)' },
    },
  },
  plugins: [],
}
