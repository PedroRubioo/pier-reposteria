// Módulo virtual que arma vite/pwaModulos.ts (pluginSw) al compilar el SW:
// las listas de archivos de cada rol, calculadas con el grafo de Rollup de
// ESTA versión. Sin import: un .d.ts con import no puede declarar un
// módulo inexistente.
declare module 'virtual:pier-modulos-por-rol' {
  /** rol → URL con '/' inicial de los archivos que ese rol necesita fuera de la precarga */
  export const MODULOS_POR_ROL: Readonly<Record<string, readonly string[]>>;
  /** Unión de todas las listas */
  export const MODULOS_TODOS: readonly string[];
  /** 7 caracteres del commit (VERCEL_GIT_COMMIT_SHA) o local-AAAAMMDDThhmm */
  export const VERSION: string;
}
