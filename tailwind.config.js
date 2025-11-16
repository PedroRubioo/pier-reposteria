/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'pier-verde': '#6b7c3e',
        'pier-verde-oscuro': '#556332',
        'pier-verde-claro': '#8a9b5e',
        'pier-dorado': '#d4a574',
        'pier-dorado-oscuro': '#b8894f',
        'pier-dorado-claro': '#e8c9a0',
        'pier-arena': '#f5f1ed',
        'pier-arena-oscuro': '#e8e0d5',
        'pier-blanco': '#ffffff',
      },
      fontFamily: {
        'heading': ['Playfair Display', 'Georgia', 'serif'],
        'body': ['Poppins', 'Helvetica Neue', 'Arial', 'sans-serif'],
      },
      animation: {
        "border-beam": "border-beam calc(var(--duration)*1s) infinite linear",
      },
      keyframes: {
        "border-beam": {
          "100%": {
            "offset-distance": "100%",
          },
        },
      },
    },
  },
  plugins: [],
}