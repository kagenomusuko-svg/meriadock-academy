/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        institutional: {
          dark: '#1E4C45',
          light: '#D9D9D9',
        }
      },
      fontFamily: {
        sans: ['"EB Garamond"', 'Garamond', '"Times New Roman"', 'Times', 'serif'],
        serif: ['"EB Garamond"', 'Garamond', '"Times New Roman"', 'Times', 'serif'],
        mono: ['"EB Garamond"', 'Garamond', '"Times New Roman"', 'Times', 'serif'],
      },
    },
  },
  plugins: [],
}
