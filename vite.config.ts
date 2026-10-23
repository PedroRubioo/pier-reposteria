// vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { pierPwaModulos } from './vite/pwaModulos';
import { PAGINAS_POR_ROL } from './src/pwa/modulosPorRol';

// Carpetas cuyo código solo lo usa personal o clientes con sesión. Sus
// chunks se emiten en assets/panel/ para excluirlos de la precarga del
// service worker: un visitante no tiene por qué descargar los paneles.
// Cada rol descarga los suyos al iniciar sesión (vite/pwaModulos.ts).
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
  // Solo lo usa el checkout del cliente e importa vendor-mapa (no precargado)
  '/src/components/SelectorUbicacionMapa.tsx',
];

const esAreaPrivada = (id: string) => {
  const ruta = id.replace(/\\/g, '/');
  return AREAS_PRIVADAS.some((area) => ruta.includes(area));
};

const esDependencia = (id: string) => id.replace(/\\/g, '/').includes('/node_modules/');

// Lo que NO entra a la precarga del service worker. DEBE coincidir con los
// globIgnores de assets/ de injectManifest (abajo): los paneles de los roles
// y las librerías que la parte pública no usa. Cada rol baja los suyos al
// iniciar sesión.
const fueraDePrecarga = (archivo: string): boolean =>
  archivo.startsWith('assets/panel/') ||
  (archivo.startsWith('assets/vendor-graficas-') && archivo.endsWith('.js')) ||
  (archivo.startsWith('assets/vendor-mapa-') && (archivo.endsWith('.js') || archivo.endsWith('.css'))) ||
  (archivo.startsWith('assets/vendor-pagos-') && archivo.endsWith('.js'));

// Protección de la precarga (un archivo precargado que importa uno que no lo
// está no funcionaría sin conexión) y listas de módulos por rol que se
// incrustan en el SW. Ver vite/pwaModulos.ts
const pwaModulos = pierPwaModulos({ paginasPorRol: PAGINAS_POR_ROL, fueraDePrecarga });

export default defineConfig({
  plugins: [
    react({
      include: '**/*.tsx',
    }),
    pwaModulos.plugin,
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
      // Los iconos del manifest no se agregan solos a la precarga: el 64 y el
      // 192 (favicon e ícono sin red) entran por globPatterns y los demás
      // los pide el navegador al instalar (ver globIgnores)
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
        // PNG: Chrome no acepta WebP en el diálogo de instalación enriquecido
        screenshots: [
          {
            src: '/screenshots/escritorio.png',
            sizes: '1440x900',
            type: 'image/png',
            form_factor: 'wide',
            label: 'Portada de Pier Repostería en escritorio',
          },
          {
            src: '/screenshots/movil.png',
            sizes: '412x915',
            type: 'image/png',
            form_factor: 'narrow',
            label: 'Portada de Pier Repostería en el teléfono',
          },
        ],
      },
      injectManifest: {
        // Qué entra en la precarga (app shell público, incluidos vendor-3d de
        // Conócenos, las fuentes, offline.html y sin-foto.svg)
        globPatterns: ['**/*.{js,css,html,webp,png,svg,woff2}'],
        globIgnores: [
          '**/node_modules/**/*',
          'sw.js',
          // Paneles de los roles y librerías que la parte pública no usa: cada
          // rol los descarga al iniciar sesión. DEBEN coincidir con fueraDePrecarga
          'assets/panel/**',
          'assets/vendor-graficas-*.js',
          'assets/vendor-mapa-*.js',
          'assets/vendor-mapa-*.css',
          'assets/vendor-pagos-*.js',
          // Íconos que solo pide el navegador al instalar (el 64 y el 192 sí se
          // precargan: favicon e ícono sin red)
          'icons/pwa-512x512.png',
          'icons/maskable-512x512.png',
          'icons/apple-touch-icon-180x180.png',
          // Archivos que usa el navegador o la skill de Alexa, no la app
          'screenshots/**',
          'alexa-*',
          'pierLogo-skill.png',
          'politica-privacidad.html',
          // Resto de la plantilla de Vite que ya no se usa
          'vite.svg',
        ],
        // El SW se compila en el closeBundle de vite-plugin-pwa, después del
        // generateBundle de la app: ahí ya están las listas de módulos por rol
        buildPlugins: {
          vite: [pwaModulos.pluginSw],
        },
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
        // público. Si un chunk público llegara a importarlo, pier-pwa-modulos
        // detiene la compilación.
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
