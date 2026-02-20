/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./App.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        slate: {
          accent: '#475569',
          'accent-light': '#E2E8F0',
          'accent-dark': '#334155',
        },
        surface: {
          primary: '#FFFFFF',
          secondary: '#F8F9FA',
        },
        recording: {
          active: '#DC2626',
          idle: '#9CA3AF',
        },
      },
      fontFamily: {
        sans: ['System'],
        mono: ['Menlo'],
      },
    },
  },
  plugins: [],
};
