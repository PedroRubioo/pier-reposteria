// Registro silencioso de demanda no atendida: qué busca la gente y qué
// intentan comprar cuando está agotado. Nunca bloquea ni interrumpe al
// cliente; si el registro falla, la navegación sigue igual.

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function usuarioActual(): number | null {
  try {
    const crudo = localStorage.getItem('pierreposteria_current_user');
    if (!crudo) return null;
    const u = JSON.parse(crudo);
    return typeof u?.id === 'number' ? u.id : null;
  } catch { return null; }
}

/** Registra un término buscado y cuántos resultados dio (0 = oro puro) */
export function registrarBusqueda(texto: string, numResultados: number): void {
  const limpio = texto.trim();
  if (limpio.length < 2) return;
  fetch(`${API_URL}/api/busquedas`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ texto: limpio, num_resultados: numResultados, usuario_id: usuarioActual() }),
    keepalive: true,
  }).catch(() => {});
}

/** Registra el interés en un producto que está agotado */
export function registrarClicAgotado(productoId: number): void {
  fetch(`${API_URL}/api/clics-agotados`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ producto_id: productoId, usuario_id: usuarioActual() }),
    keepalive: true,
  }).catch(() => {});
}
