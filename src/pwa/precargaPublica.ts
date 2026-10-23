// =====================================================================
// Precarga de los datos públicos (Diseno_PWA.md §2.6)
//
// Cubre el hueco de la primera visita: lo que la página pidió antes de que
// el service worker la controlara no quedó guardado. La hace la página
// porque una URL depende del contenido publicado (los testimonios).
//  - La primera vez que llega controllerchange (primera instalación o una
//    versión nueva que toma el control).
//  - En cada arranque con service worker y conexión, como máximo cada 6 h
//    (localStorage pier-precarga-publica), salvo que la copia del catálogo
//    ya no esté (p. ej. una versión nueva cambió el nombre de la caché).
// Siempre 2 s después de load, sin token y 3 peticiones a la vez: pasan por
// las rutas públicas del service worker y quedan en sus cachés.
// =====================================================================

import { URL_API } from '../cliente/api/http';
import { obtenerContenido } from '../sitio/api';
import { resolverBloque } from '../sitio/catalogo';
import type { ContenidoSitio } from '../sitio/catalogo';
import { hayServiceWorker, marcarPrecargaPublicaLista } from './estadoPwa';

const CLAVE_ULTIMA_PRECARGA = 'pier-precarga-publica';
const INTERVALO_MINIMO = 6 * 60 * 60 * 1000;
const ESPERA_TRAS_CARGA = 2000;
const PETICIONES_A_LA_VEZ = 3;

/**
 * Foto de respaldo del catálogo en sus tres tamaños (Productos.tsx,
 * DetalleProductoPublico.tsx y Recomendaciones.tsx): 70 de los 91 productos
 * no tienen foto propia.
 */
const FOTOS_RESPALDO = [
  'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400',
  'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600',
  'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=100',
] as const;

/** Las mismas URL que piden las páginas, para que coincidan con su copia */
const RUTAS_PUBLICAS = [
  '/api/configuracion/personalizacion',
  '/api/productos',
  '/api/categorias',
  '/api/filtros',
  '/api/promociones/activas',
  '/api/productos-destacados',
  '/api/zonas-envio/colonias',
  '/api/resenas/destacadas?limite=3',
] as const;

type Tarea = () => Promise<boolean>;

let programada = false;
let enCurso: Promise<void> | null = null;

function precargaReciente(): boolean {
  try {
    const ultima = Number(localStorage.getItem(CLAVE_ULTIMA_PRECARGA));
    return Number.isFinite(ultima) && ultima > 0 && Date.now() - ultima < INTERVALO_MINIMO;
  } catch {
    return false;
  }
}

function guardarHoraPrecarga(): void {
  try {
    localStorage.setItem(CLAVE_ULTIMA_PRECARGA, String(Date.now()));
  } catch {
    // Sin almacenamiento: se repetirá en el siguiente arranque
  }
}

async function hayCopiaDelCatalogo(): Promise<boolean> {
  try {
    return (await caches.match(`${URL_API}/api/productos`)) !== undefined;
  } catch {
    return false;
  }
}

/** GET sin token; true si respondió bien (de la red o de la copia) */
async function pedir(url: string): Promise<boolean> {
  try {
    const respuesta = await fetch(url);
    await respuesta.arrayBuffer();
    return respuesta.ok;
  } catch {
    return false;
  }
}

/** Ejecuta las tareas con `limite` a la vez; devuelve el resultado de cada una en su orden */
async function enParalelo(tareas: readonly Tarea[], limite: number): Promise<boolean[]> {
  const resultados = tareas.map(() => false);
  let siguiente = 0;
  const trabajador = async () => {
    while (siguiente < tareas.length) {
      const indice = siguiente;
      siguiente += 1;
      resultados[indice] = await tareas[indice]();
    }
  };
  await Promise.all(Array.from({ length: Math.min(limite, tareas.length) }, trabajador));
  return resultados;
}

/** Pide todo; true si llegaron todos los datos (las fotos no cuentan: sin ellas se ve la sustituta) */
async function pedirTodo(): Promise<boolean> {
  let entregarContenido: (contenido: ContenidoSitio | null) => void = () => undefined;
  const contenido = new Promise<ContenidoSitio | null>((resolver) => {
    entregarContenido = resolver;
  });

  const datos: Tarea[] = [
    // La misma petición que ContenidoSitioProvider
    async () => {
      try {
        const respuesta = await obtenerContenido();
        entregarContenido(respuesta.contenido);
        return true;
      } catch {
        entregarContenido(null);
        return false;
      }
    },
    ...RUTAS_PUBLICAS.map((ruta): Tarea => () => pedir(`${URL_API}${ruta}`)),
    // Testimonios del inicio público: la misma URL que arma Inicio.tsx con el bloque publicado
    async () => {
      const publicado = await contenido;
      if (publicado === null) return false;
      const testimonios = resolverBloque('inicio.testimonios', publicado);
      return pedir(
        `${URL_API}/api/resenas/destacadas?limite=${testimonios.cantidad}&min_rating=${testimonios.min_estrellas}`,
      );
    },
  ];
  const fotos = FOTOS_RESPALDO.map((url): Tarea => () => pedir(url));

  const resultados = await enParalelo([...datos, ...fotos], PETICIONES_A_LA_VEZ);
  return resultados.slice(0, datos.length).every(Boolean);
}

/** `forzar`: sin el límite de 6 h (primer control de la página por un service worker) */
function precargar(forzar: boolean): Promise<void> {
  if (enCurso) return enCurso;
  enCurso = (async () => {
    try {
      if (!navigator.onLine) return;
      if (!forzar && precargaReciente() && (await hayCopiaDelCatalogo())) {
        marcarPrecargaPublicaLista();
        return;
      }
      if (await pedirTodo()) {
        guardarHoraPrecarga();
        marcarPrecargaPublicaLista();
      }
    } catch (error) {
      console.error('No se pudo guardar el catálogo para usarlo sin conexión:', error);
    } finally {
      enCurso = null;
    }
  })();
  return enCurso;
}

function despuesDeCargar(accion: () => void): void {
  const programar = () => {
    window.setTimeout(accion, ESPERA_TRAS_CARGA);
  };
  if (document.readyState === 'complete') programar();
  else window.addEventListener('load', programar, { once: true });
}

/** La llama AvisoActualizacion en onRegisteredSW (una sola vez por página) */
export function programarPrecargaPublica(): void {
  if (programada || !hayServiceWorker() || !('caches' in window)) return;
  programada = true;

  navigator.serviceWorker.addEventListener(
    'controllerchange',
    () => despuesDeCargar(() => void precargar(true)),
    { once: true },
  );

  if (navigator.serviceWorker.controller && navigator.onLine) {
    despuesDeCargar(() => void precargar(false));
  }
}
