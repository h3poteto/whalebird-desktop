const colors = require('@mui/material/colors')

/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'selector',
  content: ['./renderer/pages/**/*.{js,ts,jsx,tsx}', './renderer/components/**/*.{js,ts,jsx,tsx}'],
  theme: {
    colors: {
      inherit: 'inherit',
      current: 'currentColor',
      transparent: 'transparent',
      white: colors.common.white,
      black: colors.common.black,
      gray: colors.grey,
      'blue-gray': colors.blueGrey,
      brown: colors.brown,
      'deep-orange': colors.deepOrange,
      orange: colors.orange,
      green: colors.green,
      teal: colors.teal,
      blue: { ...colors.blue, 950: '#0B2A68' },
      indigo: colors.indigo,
      'deep-purple': colors.deepPurple,
      purple: colors.purple,
      red: colors.red
    }
  },
  plugins: []
}
