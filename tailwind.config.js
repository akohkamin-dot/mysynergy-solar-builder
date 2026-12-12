/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        /* Primary ink and canvas. Amber is the only chromatic accent. */
        ink: '#09090B',
        navy: '#18181B',
        dusk: '#F4F4F5',
        roof: '#3F3F46',
        amber: {
          DEFAULT: '#D97706',
          bright: '#F59E0B',
          deep: '#92400E',
          soft: '#FFFBEB',
          line: '#FDE68A',
        },
        mist: '#FAFAFA',
        canvas: '#FAFAFA',
        line: '#E4E4E7',
        slate: '#52525B',
      },
      fontFamily: {
        display: ['Inter', '"Noto Sans TC"', 'system-ui', 'sans-serif'],
        sans: ['Inter', '"Noto Sans TC"', 'system-ui', 'sans-serif'],
      },
      maxWidth: {
        workbench: '1360px',
      },
    },
  },
  plugins: [],
};
