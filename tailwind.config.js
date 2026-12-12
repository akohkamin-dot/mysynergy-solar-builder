/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#0B1426',
        navy: '#13203A',
        dusk: '#1D2D4F',
        roof: '#2A3A5C',
        amber: { DEFAULT: '#F5A524', deep: '#9A5B00', soft: '#FDF1DA' },
        mist: '#F2F4F7',
        line: '#DCE2EA',
        slate: '#5B6B82',
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', '"Noto Sans TC"', 'system-ui', 'sans-serif'],
        sans: ['"Noto Sans TC"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
