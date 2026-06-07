/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        primary: {
          50: '#E6EDF8',
          100: '#C0D0ED',
          200: '#97B4E1',
          300: '#6E98D5',
          400: '#5083CC',
          500: '#3E92CC',
          600: '#2A75A8',
          700: '#1A5785',
          800: '#0F3D63',
          900: '#0A2463',
          950: '#06153E',
        },
        accent: {
          orange: '#FF6B35',
          green: '#2EC4B6',
          red: '#E71D36',
          warning: '#FF9F1C',
          success: '#2EC4B6',
          danger: '#E71D36',
          info: '#3E92CC',
        },
        dark: {
          bg: '#0F172A',
          card: '#1E293B',
          border: '#334155',
        }
      },
      fontFamily: {
        sans: ['"Source Han Sans"', '"Noto Sans SC"', 'system-ui', 'sans-serif'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float': 'float 6s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        }
      }
    },
  },
  plugins: [],
};
