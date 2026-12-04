// Bebidas frías o calientes (migración 013): cómo se nombra la temperatura
// de un renglón en el carrito, el checkout y los pedidos (cliente y personal).

export type ValorTemperatura = 'caliente' | 'fria' | 'sin_elegir';

const ETIQUETAS: Record<ValorTemperatura, string> = {
  caliente: 'Caliente',
  fria: 'Fría',
  // Llega de la app o de Alexa mientras no la pidan: el personal pregunta
  sin_elegir: 'Fría o caliente: sin elegir',
};

/** Texto de la temperatura; null si el renglón no tiene */
export function etiquetaTemperatura(valor: string | null | undefined): string | null {
  return valor === 'caliente' || valor === 'fria' || valor === 'sin_elegir' ? ETIQUETAS[valor] : null;
}
