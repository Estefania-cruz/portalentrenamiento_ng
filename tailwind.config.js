/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts,scss}",
  ],
  theme: {
    extend: {
      colors: {
        'brand-red': '#be0f34',
        'brand-red-O': '#990c2b',
        'brand-gray': '#656861',
        'brand-black': '#000000',
        'fuel-blue': '#0072cf',
        'card-green': '#6d6e65',
        'food-yellow': '#ffb60f',
        'pantry-green': '#66bc29',
        'holiday-red': '#c64e52',
        'text-navbar': '#44546f',
        'gray-ef': '#f3f2f0',
      },
      fontFamily: {
        sans: ['"Benton Sans"', 'sans-serif'],
      },
      fontSize: {
        sm: ['14px', '20px'],
        sm_m: ['11px', '20px'],
        table: ['14px'],
        nav: ['15px']
      },
      fontStyle: {
        normal: 'normal !important'
      },
      animation: {
        spin: 'spin 1s linear infinite',
        dot_blink: 'dotBlink 1.5s steps(1, end) infinite',
        scale_up: 'scaleUp 2s ease-in-out infinite',
      },
      spacing: {
        '16': '4rem', // Ya está en Tailwind por defecto.
        '20': '5rem', // Igual.
      },
      screens: {
        'sm': '640px',
        'md': '768px',
        'lg': '1024px',
        'xl': '1280px',
      },
      zIndex: {
        '1050': '1050',
      },
      keyframes: {
        dotBlink: {
          '0%': { content: '"."' },
          '33%': { content: '".."' },
          '66%': { content: '"..."' },
          '100%': { content: '"."' },
        },
        scaleUp: {
          '0%, 100%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.3)' },
        },
      },
    },
  },
  plugins: [],
}

