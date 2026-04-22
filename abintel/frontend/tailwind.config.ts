import type { Config } from 'tailwindcss'

const config: Config = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['var(--font-display)', 'Syne', 'sans-serif'],
        body: ['var(--font-body)', 'Inter', 'sans-serif'],
        mono: ['var(--font-mono)', 'JetBrains Mono', 'monospace'],
      },
      colors: {
        bg: {
          DEFAULT: '#060910',
          2: '#0d1117',
          3: '#111827',
          4: '#161e2e',
        },
        border: {
          DEFAULT: '#1e2d40',
          2: '#263447',
        },
        text: {
          DEFAULT: '#e8edf5',
          2: '#8b9cb8',
          3: '#4a5568',
        },
        brand: {
          blue: '#3b82f6',
          green: '#10b981',
          amber: '#f59e0b',
          red: '#ef4444',
          purple: '#8b5cf6',
          cyan: '#06b6d4',
          pink: '#ec4899',
        },
      },
      borderRadius: {
        card: '12px',
        xl2: '16px',
      },
      animation: {
        'pulse-dot': 'pulse-dot 2s ease infinite',
        'fade-up': 'fade-up 0.3s ease forwards',
      },
    },
  },
  plugins: [],
}

export default config
