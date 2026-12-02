/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef6ff',
          100: '#d9ebff',
          200: '#bcdbff',
          300: '#8ec3ff',
          400: '#58a0ff',
          500: '#307bff',
          600: '#195bf5',
          700: '#1346e1',
          800: '#1638b6',
          900: '#17348f',
          950: '#122057',
        },
      },
    },
  },
  plugins: [],
}
