/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        booth: {
          base: '#09090B',
          elevated: '#18181B',
          accent: '#0A84FF',
          accentHover: '#409CFF',
          tc: '#4ADE80',
          saved: '#10B981',
          edited: '#FBBF24',
          show: '#F43F5E',
          flagAttention: '#F59E0B',
          flagCritical: '#F43F5E'
        }
      },
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'sans-serif'
        ],
        mono: [
          '"JetBrains Mono"',
          '"SF Mono"',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'Monaco',
          'Consolas',
          'monospace'
        ]
      }
    }
  },
  plugins: []
};
