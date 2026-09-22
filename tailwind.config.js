/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Design tokens: los valores viven en variables CSS (src/index.css)
        // y el tema activo los cambia en runtime sin tocar componentes
        'pier-verde': 'rgb(var(--pier-verde) / <alpha-value>)',
        'pier-verde-oscuro': 'rgb(var(--pier-verde-oscuro) / <alpha-value>)',
        'pier-verde-claro': 'rgb(var(--pier-verde-claro) / <alpha-value>)',
        'pier-dorado': 'rgb(var(--pier-dorado) / <alpha-value>)',
        'pier-dorado-oscuro': 'rgb(var(--pier-dorado-oscuro) / <alpha-value>)',
        'pier-dorado-claro': 'rgb(var(--pier-dorado-claro) / <alpha-value>)',
        'pier-arena': 'rgb(var(--pier-arena) / <alpha-value>)',
        'pier-arena-oscuro': 'rgb(var(--pier-arena-oscuro) / <alpha-value>)',
        // Derivado en index.css (no admite /opacidad porque no es tripleta)
        'pier-footer': 'var(--pier-footer)',
        'pier-blanco': '#ffffff',
      },
      fontFamily: {
        'heading': ['Playfair Display', 'Georgia', 'serif'],
        'body': ['Poppins', 'Helvetica Neue', 'Arial', 'sans-serif'],
      },
      animation: {
        "border-beam": "border-beam calc(var(--duration)*1s) infinite linear",
        ripple: "ripple var(--duration,2s) ease calc(var(--i, 0)*.2s) infinite",
      },
      keyframes: {
        "border-beam": {
          "100%": {
            "offset-distance": "100%",
          },
        },
        ripple: {
          "0%, 100%": {
            transform: "translate(-50%, -50%) scale(1)",
          },
          "50%": {
            transform: "translate(-50%, -50%) scale(0.9)",
          },
        },
      },
    },
  },
  plugins: [],
}