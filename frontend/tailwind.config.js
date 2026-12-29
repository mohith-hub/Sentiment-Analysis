/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Sora"', 'system-ui', 'sans-serif'],
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
      },
      colors: {
        cinema: {
          950: '#05060f',
          900: '#070814',
          850: '#0b0e20',
          800: '#0e1126',
          700: '#161b38',
        },
      },
      boxShadow: {
        'glow-positive': '0 0 40px -8px rgba(168, 85, 247, 0.45)',
        'glow-negative': '0 0 40px -8px rgba(249, 115, 22, 0.45)',
        'glow-neutral': '0 0 40px -8px rgba(100, 116, 139, 0.4)',
        'glow-brand': '0 0 32px -6px rgba(139, 92, 246, 0.5)',
      },
      animation: {
        'float-slow': 'floatSlow 9s ease-in-out infinite',
        'pulse-soft': 'pulseSoft 4s ease-in-out infinite',
        shimmer: 'shimmer 2.4s linear infinite',
      },
      keyframes: {
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px) rotate(0deg)' },
          '50%': { transform: 'translateY(-14px) rotate(2deg)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '0.55' },
          '50%': { opacity: '0.9' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
    },
  },
  plugins: [],
};
