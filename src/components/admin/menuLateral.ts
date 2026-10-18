import { useSyncExternalStore } from 'react';

// Estado del menú lateral de los paneles, compartido entre SidebarAdmin (el
// menú), EncabezadoAdmin (el botón que lo abre en teléfono) y el Layout (el
// margen del contenido). Son hermanos en cada Layout, por eso vive aquí y no
// en un estado local.
//   abierto: el cajón de teléfono y tableta (< 1024 px) está desplegado.
//   angosto: en escritorio el menú está contraído a solo íconos (72 px).

export interface EstadoMenuLateral {
  abierto: boolean;
  angosto: boolean;
}

let estado: EstadoMenuLateral = { abierto: false, angosto: false };
const oyentes = new Set<() => void>();

const publicar = (cambios: Partial<EstadoMenuLateral>) => {
  estado = { ...estado, ...cambios };
  oyentes.forEach((oyente) => oyente());
};

export const abrirMenuLateral = () => {
  if (!estado.abierto) publicar({ abierto: true });
};

export const cerrarMenuLateral = () => {
  if (estado.abierto) publicar({ abierto: false });
};

export const alternarMenuAngosto = () => publicar({ angosto: !estado.angosto });

const suscribir = (oyente: () => void) => {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
};

const leer = () => estado;

export const useMenuLateral = (): EstadoMenuLateral => useSyncExternalStore(suscribir, leer, leer);
