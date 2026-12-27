/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eaf2ee',
          100: '#d6e7de',
          200: '#b3d1c2',
          300: '#84b39c',
          400: '#508e72',
          500: '#276d50',
          600: '#0f4c3a',
          700: '#0b3b2d',
          800: '#092f24',
          900: '#07241b',
        },
        ivory: {
          50: '#fafaf8',
          100: '#f7f7f4',
          200: '#f2f1ec',
          300: '#e5e4de',
          400: '#d4d3cb',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['var(--font-outfit)', 'Outfit', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
