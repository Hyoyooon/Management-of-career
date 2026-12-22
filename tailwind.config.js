/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cb: {
          primary: '#0052ff',
          'primary-active': '#003ecc',
          'primary-disabled': '#a8b8cc',
          ink: '#0a0b0d',
          body: '#5b616e',
          muted: '#7c828a',
          'muted-soft': '#a8acb3',
          hairline: '#dee1e6',
          'hairline-soft': '#eef0f3',
          canvas: '#ffffff',
          'surface-soft': '#f7f7f7',
          'surface-strong': '#eef0f3',
          'surface-dark': '#0a0b0d',
          'surface-dark-elevated': '#16181c',
          up: '#05b169',
          down: '#cf202f',
          yellow: '#f4b000',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          'Pretendard',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'Helvetica',
          'Arial',
          'sans-serif',
        ],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      borderRadius: {
        xs: '4px',
        sm: '8px',
        md: '12px',
        lg: '16px',
        xl: '24px',
        pill: '100px',
      },
      boxShadow: {
        'cb-soft': '0 4px 12px rgba(0, 0, 0, 0.04)',
      },
    },
  },
  plugins: [],
};
