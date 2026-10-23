// =====================================================================
// Lectura del JWT sin verificar la firma (Diseno_PWA.md §2.5). Solo sirve
// para separar las cachés por persona: el servidor sigue validando cada
// petición. Lo usan la app y el service worker (atob y TextDecoder existen
// en los dos).
// =====================================================================

export interface JwtLeido {
  /** userId del payload: entero positivo */
  usuarioId: number;
  /** rol del payload ('' si no trae) */
  rol: string;
  /** exp del payload en segundos desde 1970, o null si no trae */
  exp: number | null;
}

/**
 * Acepta la cabecera Authorization ('Bearer …') o el token solo, como se
 * guarda en localStorage. Devuelve null si no es un JWT legible o si su
 * userId no es un entero positivo.
 */
export function leerJwt(cabecera: string | null | undefined): JwtLeido | null {
  if (!cabecera) return null;
  const token = cabecera.replace(/^Bearer\s+/i, '').trim();
  const partes = token.split('.');
  if (partes.length !== 3 || !partes[1]) return null;
  try {
    const base64 = partes[1].replace(/-/g, '+').replace(/_/g, '/');
    const binario = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4));
    const bytes = new Uint8Array(binario.length);
    for (let i = 0; i < binario.length; i += 1) bytes[i] = binario.charCodeAt(i);
    const datos: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (typeof datos !== 'object' || datos === null || Array.isArray(datos)) return null;
    const { userId, rol, exp } = datos as Record<string, unknown>;
    if (typeof userId !== 'number' || !Number.isInteger(userId) || userId <= 0) return null;
    return {
      usuarioId: userId,
      rol: typeof rol === 'string' ? rol : '',
      exp: typeof exp === 'number' && Number.isFinite(exp) ? exp : null,
    };
  } catch {
    return null;
  }
}

/** true si el JWT ya venció (exp pasado). Un token sin exp no vence aquí: lo decide el servidor */
export const jwtVencido = (jwt: JwtLeido, ahoraMs: number = Date.now()): boolean =>
  jwt.exp !== null && jwt.exp * 1000 <= ahoraMs;
