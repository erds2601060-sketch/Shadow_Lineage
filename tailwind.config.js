/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        anime: ['Bangers', 'Impact', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        ninja: {
          bg: '#09090f',
          panel: '#141421',
          border: '#282840',
          purple: '#9b6bff',
          red: '#ff4d6d',
          blue: '#3fa0ff',
          gold: '#ffd45a',
        },
      },
    },
  },
  plugins: [],
};
