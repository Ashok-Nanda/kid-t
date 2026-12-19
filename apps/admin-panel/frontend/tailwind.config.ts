import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          green: '#0F4C3A',
          dark: '#0A3528',
          light: '#E8F3EE',
        },
      },
    },
  },
  plugins: [],
};

export default config;
