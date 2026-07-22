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
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        // Librerías hoja pesadas en sus propios chunks: el inicio carga
        // menos JS y el navegador cachea cada vendor por separado
        manualChunks(id: string) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('node_modules/three') || id.includes('@react-three') || id.includes('node_modules/ogl')) return 'vendor-3d';
          if (id.includes('node_modules/recharts')) return 'vendor-graficas';
          if (id.includes('node_modules/leaflet')) return 'vendor-mapa';
          if (id.includes('framer-motion') || id.includes('node_modules/motion') || id.includes('node_modules/gsap')) return 'vendor-animacion';
          return undefined;
        },
      },
    },
  },
});