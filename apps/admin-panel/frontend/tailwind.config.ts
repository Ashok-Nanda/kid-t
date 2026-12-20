import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          navy: '#0F2942',
          navyDark: '#0B1F33',
          teal: '#0EA5A4',
          tealActive: '#129B9A',
          blue: '#1A73E8',
          blueHover: '#155CC0',
          canvas: '#F4F7FA',
          surface: '#FFFFFF',
          border: '#E5ECF3',
        },
      },
      boxShadow: {
        card: '0 1px 3px 0 rgba(15, 41, 66, 0.04), 0 1px 2px -1px rgba(15, 41, 66, 0.03)',
        'card-hover':
          '0 6px 18px -4px rgba(15, 41, 66, 0.08), 0 2px 6px -2px rgba(15, 41, 66, 0.04)',
      },
    },
  },
  plugins: [],
};

export default config;
