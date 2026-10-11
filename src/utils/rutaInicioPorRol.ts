import type { UserRole } from '../types/user';

// Ruta de aterrizaje tras iniciar sesión, según el rol del usuario.
// Único lugar donde se decide: lo usan Login, GoogleSuccess, GoogleCallback
// y las rutas protegidas (rol no permitido → su propio inicio).
// Record<UserRole, …>: si se agrega un rol, el compilador exige su ruta.
const RUTAS_POR_ROL: Record<UserRole, string> = {
  cliente: '/cliente/dashboard',
  empleado: '/empleado/dashboard',
  repartidor: '/repartidor/entregas',
  gerencia: '/gerencia/dashboard',
  direccion_general: '/direccion/dashboard',
  hornos: '/produccion/comandas',
  decoracion: '/produccion/comandas',
};

/**
 * El rol llega del backend o de localStorage: se valida antes de usarlo.
 * hasOwnProperty y no Object.hasOwn: las tabletas de cocina con iOS < 15.4
 * no tienen este último.
 */
const esRolConocido = (rol: string): rol is UserRole => Object.prototype.hasOwnProperty.call(RUTAS_POR_ROL, rol);

export const rutaInicioPorRol = (rol: string | null | undefined): string =>
  rol && esRolConocido(rol) ? RUTAS_POR_ROL[rol] : '/';
