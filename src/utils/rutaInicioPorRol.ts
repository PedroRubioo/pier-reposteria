// Ruta de aterrizaje tras iniciar sesión, según el rol del usuario.
// Único lugar donde se decide: lo usan Login, GoogleSuccess y GoogleCallback.
const RUTAS_POR_ROL: Record<string, string> = {
  cliente: '/cliente/dashboard',
  empleado: '/empleado/dashboard',
  repartidor: '/repartidor/entregas',
  gerencia: '/gerencia/dashboard',
  direccion_general: '/direccion/dashboard',
};

export const rutaInicioPorRol = (rol: string): string => RUTAS_POR_ROL[rol] || '/';
