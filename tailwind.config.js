import { fileURLToPath } from 'node:url';
/** @type {import('tailwindcss').Config} */
export default {
  content: [fileURLToPath(new URL('./index.html', import.meta.url)), fileURLToPath(new URL('./src/**/*.{ts,tsx}', import.meta.url))],
  theme: {
    extend: {
      colors: {
        paper: '#F6F3EE', card: '#EFEBE4', line: '#E2DDD3', ink: '#1F1F1D',
        mute: '#7C776E', soft: '#A8A298', accent: '#6B5D4A', warn: '#9A5B2E', danger: '#A33B2E',
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['Inter', '-apple-system', 'system-ui', 'sans-serif'],
      },
      letterSpacing: { wide2: '0.14em' },
    },
  },
  plugins: [],
};
