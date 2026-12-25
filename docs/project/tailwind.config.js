/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      // Set in src/index.css, for light and dark.
      colors: {
        page: 'var(--page)',
        ink: 'var(--ink)',
        soft: 'var(--soft)',
        line: 'var(--line)',
        fill: 'var(--fill)',
      },
      fontFamily: { sans: ['"Rubik Variable"', 'system-ui', 'sans-serif'] },
      opacity: { 45: '0.45' },
    },
  },
  plugins: [],
};
