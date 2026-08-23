/** @type {import('tailwindcss').Config} */
export default {
  // Scope to admin panel only — never bleeds into the front-end.
  important: '#zento-ai-app',
  content: ['./src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#f0f4ff',
          100: '#dde7ff',
          200: '#c3d3ff',
          300: '#9eb5ff',
          400: '#748bff',
          500: '#4f5fff',
          600: '#3a41f5',
          700: '#2f33de',
          800: '#282db4',
          900: '#272d8d',
          950: '#181b54',
        },
      },
    },
  },
  plugins: [],
};
