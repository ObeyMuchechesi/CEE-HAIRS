/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        plum: { 50: '#f7f5f1', 100: '#eee9df', 200: '#d9cfc1', 400: '#977877', 500: '#765464', 600: '#604152', 700: '#503344', 800: '#402938', 900: '#30212a' },
        gold: { 300: '#e2ba8b', 400: '#d3a173', 500: '#c59367' },
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['Inter', '"Segoe UI"', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
