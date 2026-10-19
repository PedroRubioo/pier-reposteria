import type { Appearance, CssFontSource } from '@stripe/stripe-js';

// Apariencia del Payment Element con el tema vigente (§4.5). El color sale
// de la variable --pier-verde que pone el tema de temporada («107 124 62»)
// convertida a hex: no se verificó si Stripe acepta rgb() con espacios, y
// en el cliente nunca se escribe un hex de la marca a mano.

/** «107 124 62» → «#6b7c3e»; null si la variable no trae tres números de 0 a 255 */
export function tripletaAHex(tripleta: string): string | null {
  const partes = tripleta.trim().split(/[\s,]+/).map(Number);
  if (partes.length !== 3 || partes.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return null;
  return `#${partes.map((n) => n.toString(16).padStart(2, '0')).join('')}`;
}

/** Poppins dentro del iframe de Stripe (la página no puede prestarle sus fuentes) */
export const FUENTES_STRIPE: CssFontSource[] = [
  { cssSrc: 'https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600&display=swap' },
];

export function aparienciaStripe(reducido: boolean): Appearance {
  const verde = tripletaAHex(getComputedStyle(document.documentElement).getPropertyValue('--pier-verde'));
  return {
    theme: 'stripe',
    disableAnimations: reducido,
    variables: {
      ...(verde ? { colorPrimary: verde } : {}),
      borderRadius: '12px',
      fontFamily: 'Poppins, system-ui, sans-serif',
      fontSizeBase: '15px',
    },
  };
}
