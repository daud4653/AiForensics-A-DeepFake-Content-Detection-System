/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        blue: {
          300: '#93c5fd',
          400: '#60a5fa',
          600: '#2563eb',
          700: '#1d4ed8',
        },
        gray: {
          900: '#111827',
        },
        black: '#000000',
        white: '#ffffff',
      },
    },
  },
  plugins: [],
}