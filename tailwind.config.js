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

        // Tokens FIJOS de los paneles internos (no cambian con el tema de
        // temporada; pier-* queda para el sitio público y el cliente).
        // Contrato: Diseno_Panel_Direccion.md §1
        morado: {
          50: '#F6F4FA',
          100: '#EBE6F4',
          200: '#DAD2E9',
          300: '#BFB2D7',
          400: '#9E8BC1',
          500: '#7A60A9',
          600: '#5C4488',
          700: '#432E6B',
          800: '#2D1B4E',
          900: '#21133A',
        },
        oliva: {
          50: '#F6F8F2',
          100: '#EBEFE1',
          200: '#D9E1C7',
          300: '#BFCB9F',
          400: '#A2B474',
          500: '#889E52',
          600: '#6B7C3E',
          700: '#556332',
          800: '#404B26',
          900: '#2C331A',
        },
        miel: {
          50: '#FCF8F3',
          100: '#F7EEE3',
          200: '#EFDDC8',
          300: '#E2C4A1',
          400: '#D4A574',
          500: '#C39055',
          600: '#AB793F',
          700: '#8A6534',
          800: '#684A27',
          900: '#46321B',
        },
        lienzo: '#F7F5F2',
        // Acento del panel que muestra la página (dirección morado, gerencia
        // azul marino, empleado oliva): cada Layout pone
        // document.documentElement.dataset.panel y index.css fija la tripleta
        acento: 'rgb(var(--acento-panel) / <alpha-value>)',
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