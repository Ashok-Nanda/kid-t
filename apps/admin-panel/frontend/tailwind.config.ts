import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        kidt: {
          canvas: '#F7F7F5',
          surface: '#FFFFFF',
          muted: '#F1F1EE',
          border: '#E8E8E4',
          ink: '#111315',
          inkSecondary: '#5C626B',
          inkMuted: '#8C939D',
          brand: '#26043A',
          brandHover: '#380954',
          brandTint: '#F4EEF8',
          positive: '#16A34A',
          warning: '#D97706',
          danger: '#DC2626',
        },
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
        card: '0 1px 2px 0 rgba(17, 19, 21, 0.03)',
        'card-hover':
          '0 8px 20px -6px rgba(17, 19, 21, 0.08), 0 2px 6px -2px rgba(17, 19, 21, 0.04)',
        drawer: '-12px 0 32px -12px rgba(17, 19, 21, 0.16)',
        plum: '0 8px 20px -4px rgba(38, 4, 58, 0.24)',
        mint: '0 6px 18px -4px rgba(0, 200, 83, 0.28)',
      },
    },
  },
  plugins: [],
};

export default config;
