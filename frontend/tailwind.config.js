/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#182230',
        muted: '#667085',
        canvas: '#f6f7fb',
        brand: '#4169e1',
      },
      boxShadow: {
        soft: '0 12px 32px rgba(24, 34, 48, 0.06)',
      },
    },
  },
  plugins: [],
};
