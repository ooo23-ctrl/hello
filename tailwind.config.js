/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef5ff',
          100: '#d9e9ff',
          200: '#bcd8ff',
          300: '#8ebdff',
          400: '#5a98fc',
          500: '#3678f2',
          600: '#245be0',
          700: '#1d47c4',
          800: '#1d3c9e',
          900: '#1d377d',
          950: '#14234d'
        },
        navy: {
          50: '#f2f5f9',
          100: '#e2e9f2',
          200: '#c8d6e8',
          300: '#9dbad3',
          400: '#6b95b8',
          500: '#4877a0',
          600: '#375e86',
          700: '#2e4c6d',
          800: '#29405b',
          900: '#26374c',
          950: '#161f2c'
        },
        accent: {
          50: '#fff7ed',
          100: '#ffedd5',
          200: '#fed7aa',
          300: '#fdba74',
          400: '#fb923c',
          500: '#f97316',
          600: '#ea580c',
          700: '#c2410c',
          800: '#9a3412',
          900: '#7c2d12'
        },
        teal: {
          50: '#effefa',
          100: '#c7fff1',
          200: '#90ffe5',
          300: '#51f4d9',
          400: '#1ee0c3',
          500: '#04c3ac',
          600: '#009d8d',
          700: '#037d72',
          800: '#09635c',
          900: '#0b524d',
          950: '#003331'
        },
        lavender: {
          50: '#f7f4fe',
          100: '#efeafd',
          200: '#ded7fb',
          300: '#c6bbf7',
          400: '#a995ef',
          500: '#8e72e5',
          600: '#7c53da',
          700: '#6b43c3',
          700: '#6b43c3',
          800: '#58389f',
          900: '#48307f',
          950: '#2b1c4d'
        },
        coral: {
          50: '#fff1f1',
          100: '#ffe1e0',
          200: '#ffc7c6',
          300: '#ff9f9d',
          400: '#fb6f6f',
          500: '#f3464a',
          600: '#e02a33',
          700: '#bd1e28',
          800: '#9d1c25',
          900: '#821d24'
        },
        gold: {
          50: '#fefbea',
          100: '#fdf6c5',
          200: '#fdeaa0',
          300: '#fad974',
          400: '#f7c64d',
          500: '#f3ad23',
          600: '#e08719',
          700: '#b96115',
          800: '#994e19',
          900: '#7d4118'
        },
        ink: {
          50: '#f6f7f8',
          100: '#eceef1',
          200: '#d4d9e0',
          300: '#b0b9c5',
          400: '#8494a6',
          500: '#65778c',
          600: '#505f73',
          700: '#414d5d',
          700: '#414d5d',
          800: '#38414e',
          900: '#1d232c',
          950: '#12161c'
        }
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        display: ['Sora', 'system-ui', 'sans-serif']
      },
      boxShadow: {
        soft: '0 1px 2px rgba(16,24,40,.06), 0 1px 3px rgba(16,24,40,.1)',
        lift: '0 10px 30px -12px rgba(16,24,40,.18)',
        card: '0 2px 10px rgba(16,24,40,.06)',
        brand: '0 8px 24px -8px rgba(36,91,224,.45)',
        accent: '0 8px 24px -8px rgba(249,115,22,.45)'
      },
      borderRadius: { xl2: '1.1rem' },
      keyframes: {
        'fade-up': { from: { opacity: '0', transform: 'translateY(10px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'scale-in': { from: { opacity: '0', transform: 'scale(.97)' }, to: { opacity: '1', transform: 'scale(1)' } },
        shimmer: { '100%': { transform: 'translateX(100%)' } },
        'pulse-soft': { '0%,100%': { opacity: '1' }, '50%': { opacity: '.55' } }
      },
      animation: {
        'fade-up': 'fade-up .5s ease both',
        'fade-in': 'fade-in .4s ease both',
        'scale-in': 'scale-in .18s ease both',
        'pulse-soft': 'pulse-soft 1.6s ease-in-out infinite'
      }
    }
  },
  plugins: []
};
