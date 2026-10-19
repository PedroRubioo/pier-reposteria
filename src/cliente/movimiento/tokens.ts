import type { Transition } from 'motion/react';

// Tokens de movimiento del área cliente (Diseno_Panel_Cliente.md §2.2).
// Todas las primitivas de esta carpeta y las páginas del cliente los usan:
// así una entrada, una salida o un resorte se sienten igual en todas partes.

/** Segundos */
export const DURACION = { toque: 0.12, corta: 0.18, media: 0.28, larga: 0.45, celebracion: 0.9 } as const;

type Curva = [number, number, number, number];
export const CURVA: { entrada: Curva; salida: Curva; estandar: Curva } = {
  entrada: [0.22, 1, 0.36, 1], // la de TransicionPagina e index.css
  salida: [0.4, 0, 1, 1],
  estandar: [0.2, 0, 0, 1],
};

export const RESORTE = {
  ui: { type: 'spring', stiffness: 420, damping: 34, mass: 0.9 }, // ≈0.3 s sin rebote visible
  rebote: { type: 'spring', stiffness: 600, damping: 14 }, // corazón, insignias, palomitas
  hoja: { type: 'spring', stiffness: 320, damping: 32 }, // hojas inferiores en teléfono
} satisfies Record<string, Transition>;

/** Solo los primeros 8 elementos de una lista se escalonan: el total nunca pasa de 0.33 s */
export const ESCALON = { paso: 0.04, retrasoInicial: 0.05, maximo: 8 } as const;
export const retrasoEscalon = (indice: number): number =>
  indice < ESCALON.maximo ? ESCALON.retrasoInicial + indice * ESCALON.paso : 0;
