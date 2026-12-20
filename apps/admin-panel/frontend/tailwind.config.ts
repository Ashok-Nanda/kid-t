import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        navi: {
          plum: '#26043A',
          plumHover: '#380954',
          plumDark: '#1A0229',
          mint: '#00C853',
          mintDeep: '#10B981',
          mintSoft: '#E6FBF0',
          lavender: '#F3E8FF',
          lavenderDeep: '#EDE9FE',
          lavenderBorder: '#A855F7',
          gold: '#F59E0B',
          goldBright: '#FACC15',
          border: '#E5E7EB',
          canvas: '#F8F9FB',
        },
      },
      boxShadow: {
        card: '0 1px 3px 0 rgba(38, 4, 58, 0.05), 0 1px 2px -1px rgba(38, 4, 58, 0.03)',
        'card-hover':
          '0 10px 25px -5px rgba(38, 4, 58, 0.08), 0 4px 10px -4px rgba(38, 4, 58, 0.04)',
        plum: '0 8px 20px -4px rgba(38, 4, 58, 0.28)',
        mint: '0 6px 18px -4px rgba(0, 200, 83, 0.35)',
      },
    },
  },
  plugins: [],
};

export default config;
