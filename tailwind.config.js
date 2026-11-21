/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: {
          bg: 'var(--canvas-bg)',
          dots: 'var(--canvas-dots)',
          frame: 'var(--canvas-frame)',
        },
        ui: {
          bg: 'var(--ui-bg)',
          panel: 'var(--ui-panel)',
          hover: 'var(--ui-hover)',
          active: 'var(--ui-active)',
          border: 'var(--ui-border)',
          text: 'var(--ui-text)',
          muted: 'var(--ui-muted)',
          accent: 'var(--ui-accent)',
          'accent-hover': 'var(--ui-accent-hover)',
          danger: 'var(--ui-danger)',
        }
      },
      fontFamily: {
        sans: ['Inter', 'Segoe UI', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['JetBrains Mono', 'Consolas', 'monospace'],
      }
    },
  },
  plugins: [],
}
