// vite.config.ts
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// Carpetas cuyo código solo lo usa personal o clientes con sesión. Sus
// chunks se emiten en assets/panel/ para excluirlos de la precarga del
// service worker: un visitante no tiene por qué descargar los paneles.
const AREAS_PRIVADAS = [
  '/src/cliente/',
  '/src/Empleado/',
  '/src/gerencia/',
  '/src/direccion/',
  '/src/repartidor/',
  '/src/components/admin/',
  // Módulo interno de comandas y el panel de hornos/decoración
  '/src/comandas/',
  '/src/produccion/',
];

const esAreaPrivada = (id: string) => {
  const ruta = id.replace(/\\/g, '/');
  return AREAS_PRIVADAS.some((area) => ruta.includes(area));
};

const esDependencia = (id: string) => id.replace(/\\/g, '/').includes('/node_modules/');

// Protección de la precarga: un chunk público que importa de forma
// estática uno de assets/panel/ no funcionaría sin conexión (el de panel
// no se precarga). Pasa cuando una página pública usa un componente que
// vive en una carpeta privada; si ocurre, la compilación se detiene y
// dice cuál es, para moverlo a src/components/compartido/.
const verificarPaneles: Plugin = {
  name: 'pier-verificar-paneles',
  apply: 'build',
  generateBundle(_opciones, bundle) {
    for (const archivo of Object.values(bundle)) {
      if (archivo.type !== 'chunk' || archivo.fileName.startsWith('assets/panel/')) continue;
      const privados = archivo.imports.filter((importado) => importado.startsWith('assets/panel/'));
      if (privados.length > 0) {
        this.error(
          `${archivo.fileName} se precarga pero importa ${privados.join(', ')}, que no se precarga. ` +
          'Mueve el componente compartido fuera de las carpetas de AREAS_PRIVADAS.'
        );
      }
    }
  },
};

export default defineConfig({
  plugins: [
    react({
      include: '**/*.tsx',
    }),
    verificarPaneles,
    VitePWA({
      // injectManifest: el service worker es código propio (src/sw.ts) y el
      // plugin solo le inyecta la lista de archivos a precargar
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      // La versión nueva no se activa sola: la app muestra un aviso y el
      // usuario decide cuándo actualizar (src/pwa/AvisoActualizacion.tsx)
      registerType: 'prompt',
      // El registro lo hace la app con el hook useRegisterSW
      injectRegister: false,
      // Los iconos del manifest no se precargan: el navegador los pide por
      // su cuenta al instalar y no hacen falta para funcionar sin conexión
      includeManifestIcons: false,
      manifest: {
        id: '/',
        name: 'Pier Repostería',
        short_name: 'Pier',
        description: 'Repostería artesanal en Huejutla de Reyes, Hidalgo. Consulta el catálogo, arma tu carrito y da seguimiento a tus pedidos.',
        lang: 'es-MX',
        dir: 'ltr',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        display_override: ['standalone', 'minimal-ui'],
        theme_color: '#6B7C3E',
        background_color: '#FFFFFF',
        categories: ['food', 'shopping'],
        icons: [
          { src: '/icons/pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: '/icons/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icons/maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          {
            name: 'Ver productos',
            short_name: 'Productos',
            url: '/productos',
            icons: [{ src: '/icons/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
          },
          {
            name: 'Mi carrito',
            short_name: 'Carrito',
            url: '/cliente/carrito',
            icons: [{ src: '/icons/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
          },
          {
            name: 'Mis pedidos',
            short_name: 'Pedidos',
            url: '/cliente/pedidos',
            icons: [{ src: '/icons/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
          },
        ],
        screenshots: [
          {
            src: '/screenshots/escritorio.webp',
            sizes: '1440x900',
            type: 'image/webp',
            form_factor: 'wide',
            label: 'Portada de Pier Repostería en escritorio',
          },
          {
            src: '/screenshots/movil.webp',
            sizes: '412x915',
            type: 'image/webp',
            form_factor: 'narrow',
            label: 'Portada de Pier Repostería en el teléfono',
          },
        ],
      },
      injectManifest: {
        // Qué entra en la precarga (app shell público)
        globPatterns: ['**/*.{js,css,html,webp,png,svg,woff2}'],
        globIgnores: [
          '**/node_modules/**/*',
          'sw.js',
          // Paneles de los roles y librerías que la parte pública no usa al
          // arrancar: se guardan en caché solo si alguien los visita
          'assets/panel/**',
          'assets/vendor-3d-*.js',
          'assets/vendor-graficas-*.js',
          'assets/vendor-mapa-*.js',
          'assets/vendor-mapa-*.css',
          'assets/vendor-pagos-*.js',
          // Archivos que usa el navegador o la skill de Alexa, no la app
          'icons/**',
          'screenshots/**',
          'alexa-*',
          'pierLogo-skill.png',
          'politica-privacidad.html',
          // Resto de la plantilla de Vite que ya no se usa
          'vite.svg',
        ],
      },
    }),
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
        // Chunks de páginas privadas en su propia carpeta (ver AREAS_PRIVADAS).
        // Un chunk de página se clasifica por su módulo de entrada; uno
        // compartido, solo si TODO su código propio es privado. Las librerías
        // no cuentan: Rollup junta con el código de un panel los módulos que
        // solo ese panel usa (p. ej. sus íconos de lucide), y eso no lo vuelve
        // público. Si un chunk público llegara a importarlo,
        // pier-verificar-paneles detiene la compilación.
        chunkFileNames(chunk) {
          const ids = chunk.facadeModuleId
            ? [chunk.facadeModuleId]
            : chunk.moduleIds.filter((id) => !esDependencia(id));
          const privado = ids.length > 0 && ids.every(esAreaPrivada);
          return privado ? 'assets/panel/[name]-[hash].js' : 'assets/[name]-[hash].js';
        },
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
          // (MotionConfig y la transición de página) y gsap solo lo usa
          // el ScrollStack de la portada.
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
