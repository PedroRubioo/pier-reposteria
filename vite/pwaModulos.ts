// =====================================================================
// Módulos por rol para el service worker (Diseno_PWA.md §2.1).
//
// plugin (build de la app, generateBundle al final):
//  1. Verifica la precarga: un archivo que se precarga solo puede importar
//     de forma estática (imports y CSS) archivos que también se precargan;
//     si no, no funcionaría sin conexión y la compilación se detiene.
//  2. Calcula, con el grafo de Rollup, los archivos fuera de la precarga que
//     necesita cada rol, partiendo de sus páginas (src/pwa/modulosPorRol.ts):
//     sigue imports siempre y los import() solo desde archivos fuera de la
//     precarga (el chunk de entrada importa todas las páginas).
//  3. Controles: una página listada sin chunk, o un assets/panel/*.js que no
//     está en ningún rol, detienen la compilación. Así nadie agrega una
//     pantalla privada sin precargarla.
//  4. Imprime una línea por rol y guarda las listas.
//
// pluginSw (build del service worker, que vite-plugin-pwa hace en su
// closeBundle, después del generateBundle de la app): resuelve
// virtual:pier-modulos-por-rol con esas listas y la VERSION.
// =====================================================================
import path from 'node:path';
import type { Plugin, Rollup } from 'vite';

export interface OpcionesPwaModulos {
  /** rol → páginas, con rutas relativas a la raíz del proyecto y '/' */
  paginasPorRol: Readonly<Record<string, readonly string[]>>;
  /** true si el archivo del build NO entra a la precarga (debe coincidir con globIgnores) */
  fueraDePrecarga: (archivo: string) => boolean;
}

interface ListasModulos {
  porRol: Record<string, string[]>;
  todos: string[];
}

const ID_VIRTUAL = 'virtual:pier-modulos-por-rol';
const ID_RESUELTO = `\0${ID_VIRTUAL}`;

/** 7 caracteres del commit que despliega Vercel, o local-AAAAMMDDThhmm (UTC) */
function calcularVersion(): string {
  const sha = process.env.VERCEL_GIT_COMMIT_SHA;
  if (sha) return sha.slice(0, 7);
  const iso = new Date().toISOString();
  return `local-${iso.slice(0, 10).replace(/-/g, '')}T${iso.slice(11, 16).replace(':', '')}`;
}

const bytesDe = (archivo: Rollup.OutputChunk | Rollup.OutputAsset | undefined): number => {
  if (!archivo) return 0;
  if (archivo.type === 'chunk') return Buffer.byteLength(archivo.code);
  return typeof archivo.source === 'string' ? Buffer.byteLength(archivo.source) : archivo.source.byteLength;
};

export function pierPwaModulos({ paginasPorRol, fueraDePrecarga }: OpcionesPwaModulos): { plugin: Plugin; pluginSw: Plugin } {
  let raiz = process.cwd();
  let listas: ListasModulos | null = null;
  // Por qué se detuvo la compilación. Vite cierra el bundle aunque
  // generateBundle falle y vite-plugin-pwa compila el SW en ese cierre: sin
  // esto, el error del SW («no se calcularon») tapaba el que nombra la
  // página o el archivo
  let motivoFalla: string | null = null;
  const version = calcularVersion();

  const plugin: Plugin = {
    name: 'pier-pwa-modulos',
    apply: 'build',
    configResolved(config) {
      raiz = config.root;
    },
    generateBundle: {
      // Al final: Vite ya quitó los chunks de solo CSS y reescribió las precargas
      order: 'post',
      handler(_opciones, bundle) {
        const chunks = Object.values(bundle).filter((archivo): archivo is Rollup.OutputChunk => archivo.type === 'chunk');
        const buscar = (nombre: string): Rollup.OutputChunk | Rollup.OutputAsset | undefined => bundle[nombre];
        motivoFalla = null;
        // Guarda el motivo (lo repite pluginSw), lo imprime por si acaso y detiene la compilación
        const detener = (mensaje: string): never => {
          motivoFalla = `pier-pwa-modulos: ${mensaje}`;
          console.error(`\n${motivoFalla}\n`);
          return this.error(mensaje);
        };

        // 1. Verificar la precarga
        const rotos: string[] = [];
        for (const chunk of chunks) {
          if (fueraDePrecarga(chunk.fileName)) continue;
          const estaticos = [...chunk.imports, ...(chunk.viteMetadata?.importedCss ?? [])];
          const fuera = estaticos.filter(fueraDePrecarga);
          if (fuera.length > 0) rotos.push(`  ${chunk.fileName} → ${fuera.join(', ')}`);
        }
        if (rotos.length > 0) {
          detener(
            'Archivos de la precarga que importan de forma estática archivos que no se precargan ' +
              `(no funcionarían sin conexión):\n${rotos.join('\n')}\n` +
              'Mueve el componente a una carpeta pública o impórtalo con import().'
          );
        }

        // 2. Calcular los módulos por rol
        const porFachada = new Map<string, Rollup.OutputChunk>();
        for (const chunk of chunks) {
          if (chunk.facadeModuleId) porFachada.set(path.relative(raiz, chunk.facadeModuleId).replace(/\\/g, '/'), chunk);
        }

        const sinChunk: string[] = [];
        const porRol: Record<string, string[]> = {};
        const lineas: string[] = [];
        for (const [rol, paginas] of Object.entries(paginasPorRol)) {
          const archivos = new Set<string>();
          const vistos = new Set<string>();
          const pendientes: Rollup.OutputChunk[] = [];
          for (const pagina of paginas) {
            const chunk = porFachada.get(pagina);
            if (chunk) pendientes.push(chunk);
            else sinChunk.push(`  ${rol}: ${pagina}`);
          }
          for (let chunk = pendientes.pop(); chunk; chunk = pendientes.pop()) {
            if (vistos.has(chunk.fileName)) continue;
            vistos.add(chunk.fileName);
            const fuera = fueraDePrecarga(chunk.fileName);
            if (fuera) archivos.add(chunk.fileName);
            for (const css of chunk.viteMetadata?.importedCss ?? []) {
              if (fueraDePrecarga(css)) archivos.add(css);
            }
            const siguientes = fuera ? [...chunk.imports, ...chunk.dynamicImports] : chunk.imports;
            for (const nombre of siguientes) {
              const siguiente = buscar(nombre);
              if (siguiente?.type === 'chunk') pendientes.push(siguiente);
            }
          }
          const lista = [...archivos].sort();
          porRol[rol] = lista.map((archivo) => `/${archivo}`);
          const bytes = lista.reduce((suma, archivo) => suma + bytesDe(buscar(archivo)), 0);
          lineas.push(`Módulos sin conexión · ${rol}: ${lista.length} archivos, ${Math.round(bytes / 1024)} KiB`);
        }

        // 3. Controles
        if (sinChunk.length > 0) {
          detener(
            `Páginas de src/pwa/modulosPorRol.ts sin chunk en el build:\n${sinChunk.join('\n')}\n` +
              'Revisa la ruta (relativa a la raíz, con /) y que App.tsx la cargue con lazy().'
          );
        }
        const enAlgunRol = new Set(Object.values(porRol).flat());
        const huerfanos = chunks
          .map((chunk) => chunk.fileName)
          .filter((nombre) => nombre.startsWith('assets/panel/') && nombre.endsWith('.js') && !enAlgunRol.has(`/${nombre}`));
        if (huerfanos.length > 0) {
          detener(
            `Archivos de assets/panel/ que ningún rol descarga para usarse sin conexión:\n  ${huerfanos.join('\n  ')}\n` +
              'Agrega su página al rol que corresponda en src/pwa/modulosPorRol.ts.'
          );
        }

        // 4. Resultado
        listas = { porRol, todos: [...enAlgunRol].sort() };
        for (const linea of lineas) console.log(linea);
      },
    },
  };

  const pluginSw: Plugin = {
    name: 'pier-pwa-modulos-sw',
    resolveId(id) {
      return id === ID_VIRTUAL ? ID_RESUELTO : null;
    },
    load(id) {
      if (id !== ID_RESUELTO) return null;
      // Si la compilación de la app se detuvo, se repite su motivo y no este
      if (!listas) throw new Error(motivoFalla ?? 'pier-pwa-modulos: las listas de módulos por rol no se calcularon');
      return [
        `export const MODULOS_POR_ROL = ${JSON.stringify(listas.porRol)};`,
        `export const MODULOS_TODOS = ${JSON.stringify(listas.todos)};`,
        `export const VERSION = ${JSON.stringify(version)};`,
      ].join('\n');
    },
  };

  return { plugin, pluginSw };
}
