/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        snowflake: {
          blue: '#29B5E8',
          dark: '#1D3557',
          light: '#F1FAEE'
        }
      }
    },
  },
  plugins: [],
}
