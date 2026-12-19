import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          forest: '#0B3B31',
          green: '#0F4C3A',
          dark: '#082E26',
          teal: '#0D9488',
          emerald: '#10B981',
          light: '#ECFDF5',
        },
      },
    },
  },
  plugins: [],
};

export default config;
