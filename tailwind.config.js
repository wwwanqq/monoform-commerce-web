/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#FAFAF8',
        surface: '#F3F3F1',
        ink: '#191919',
        muted: '#737373',
        line: '#E8E8E5',
        brand: {
          DEFAULT: '#304236',
          hover: '#243329',
          soft: '#EEF2EF',
        },
        obsidian: '#141514',
      },
      fontFamily: {
        sans: [
          'Inter',
          '"Noto Sans SC"',
          '"PingFang SC"',
          '"Hiragino Sans GB"',
          '"Microsoft YaHei"',
          'sans-serif',
        ],
        serif: [
          'Newsreader',
          '"Noto Serif SC"',
          'Georgia',
          'serif',
        ],
      },
      maxWidth: {
        editorial: '1440px',
      },
      borderRadius: {
        sm: '4px',
        DEFAULT: '6px',
        md: '8px',
        lg: '10px',
        xl: '12px',
      },
      transitionDuration: {
        180: '180ms',
        220: '220ms',
        260: '260ms',
      },
    },
  },
  plugins: [],
};
