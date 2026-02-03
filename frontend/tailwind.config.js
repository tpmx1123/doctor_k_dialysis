/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'doctor-red': '#FF4444',
        'doctor-blue': '#1e3a8a',
        'doctor-blue-light': '#3b82f6',
        'doctor-blue-lighter': '#60a5fa',
      },
      fontFamily: {
        'poppins': ['Poppins', 'sans-serif'],
      },
    },
  },
  plugins: [],
}

