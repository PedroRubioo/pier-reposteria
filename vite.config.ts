// vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [
    react({
      include: '**/*.tsx',
    })
  ],
  build: {
    // Navegadores con soporte nativo de módulos ES: evita que Vite emita
    // los polyfills y las transformaciones heredadas que Lighthouse marca
    // como "legacy JavaScript" y que ningún navegador actual necesita.
    target: 'es2020',
    chunkSizeWarningLimit: 900,
    // Los source maps dejan depurar en producción y cierran el audit
    // "Missing source maps" de Lighthouse. Exponen el código fuente ya
    // legible (el bundle minificado de todos modos se descarga entero);
    // si algún día no se quiere, basta con poner false.
    sourcemap: true,
    rollupOptions: {
      output: {
        // Librerías hoja pesadas en sus propios chunks: el inicio carga
        // menos JS y el navegador cachea cada vendor por separado
        manualChunks(id: string) {
          if (!id.includes('node_modules')) return undefined;
          // Utilidades diminutas que usa TODA la app. Sin esta regla Rollup
          // las mete en el primer chunk que las pida (acabaron dentro de
          // recharts), y entonces la portada tenía que descargar los 395 kB
          // de las gráficas solo para poder usar clsx.
          if (id.includes('node_modules/clsx') || id.includes('node_modules/tailwind-merge')) return 'vendor-utils';
          if (id.includes('node_modules/three') || id.includes('@react-three') || id.includes('node_modules/ogl')) return 'vendor-3d';
          if (id.includes('node_modules/recharts') || id.includes('node_modules/d3-')) return 'vendor-graficas';
          if (id.includes('node_modules/leaflet')) return 'vendor-mapa';
          // gsap va aparte de motion: motion se necesita al arrancar
          // (MotionConfig y la transición de página), gsap solo lo usa el
          // ScrollStack, que vive debajo del pliegue y se carga diferido.
          if (id.includes('node_modules/gsap')) return 'vendor-gsap';
          if (id.includes('framer-motion') || id.includes('node_modules/motion')) return 'vendor-animacion';
          if (id.includes('@stripe')) return 'vendor-pagos';
          // React y el router cambian poco: en su propio chunk sobreviven
          // a cada despliegue en la caché del navegador
          if (id.includes('node_modules/react') || id.includes('node_modules/scheduler') || id.includes('react-router')) return 'vendor-react';
          return undefined;
        },
      },
    },
  },
});
