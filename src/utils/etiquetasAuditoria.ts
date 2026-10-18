import {
  Activity, Bell, CalendarHeart, ClipboardList, ClipboardPen, Database, Gift, History, LayoutTemplate,
  ListTree, Megaphone, MessageCircle, MessageSquareWarning, Newspaper, Package, RotateCcw, Settings,
  Shield, SlidersHorizontal, Star, Tags, Truck, Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { UserRole } from '../types/user';

// Catálogo único de la bitácora (core.tblauditoria): cómo se ve cada
// `entidad` en Reportes y Auditoría, Usuarios y Roles y Actividad del equipo.
// La API manda la clave tal como se registró (singular, minúsculas,
// snake_case y sin acentos: Diseno_Bitacora.md §2); aquí se vuelve legible.
// Los íconos son los mismos del menú lateral de cada módulo.

export interface EstiloEntidad {
  /** Nombre legible, con acentos */
  etiqueta: string;
  icono: LucideIcon;
  /** Fondo y texto del chip y del recuadro del ícono */
  chip: string;
}

export type EntidadAuditoria =
  | 'usuario'
  | 'configuracion'
  | 'zona_envio'
  | 'sorteo'
  | 'queja'
  | 'reembolso'
  | 'resena'
  | 'categoria'
  | 'categoria_opcion'
  | 'notificacion'
  | 'pedido'
  | 'backup'
  | 'producto'
  | 'promocion'
  | 'fecha_especial'
  | 'comanda'
  | 'comanda_opcion'
  | 'publicacion'
  | 'comentario'
  | 'contenido'
  | 'seguridad'
  | 'monitoreo';

// Record<EntidadAuditoria, …>: si se agrega una entidad, el compilador exige su estilo
const ENTIDADES: Record<EntidadAuditoria, EstiloEntidad> = {
  usuario: { etiqueta: 'Usuario', icono: Users, chip: 'bg-blue-50 text-blue-700' },
  configuracion: { etiqueta: 'Configuración', icono: Settings, chip: 'bg-purple-50 text-purple-700' },
  zona_envio: { etiqueta: 'Zona de envío', icono: Truck, chip: 'bg-teal-50 text-teal-700' },
  sorteo: { etiqueta: 'Sorteo', icono: Gift, chip: 'bg-fuchsia-50 text-fuchsia-700' },
  queja: { etiqueta: 'Queja', icono: MessageSquareWarning, chip: 'bg-orange-50 text-orange-700' },
  reembolso: { etiqueta: 'Reembolso', icono: RotateCcw, chip: 'bg-red-50 text-red-700' },
  resena: { etiqueta: 'Reseña', icono: Star, chip: 'bg-yellow-50 text-yellow-800' },
  categoria: { etiqueta: 'Categoría', icono: Tags, chip: 'bg-lime-50 text-lime-800' },
  categoria_opcion: { etiqueta: 'Opción de categoría', icono: ListTree, chip: 'bg-lime-50 text-lime-800' },
  notificacion: { etiqueta: 'Notificación', icono: Bell, chip: 'bg-sky-50 text-sky-700' },
  pedido: { etiqueta: 'Pedido', icono: ClipboardList, chip: 'bg-amber-50 text-amber-800' },
  backup: { etiqueta: 'Respaldo', icono: Database, chip: 'bg-slate-100 text-slate-700' },
  producto: { etiqueta: 'Producto', icono: Package, chip: 'bg-emerald-50 text-emerald-700' },
  promocion: { etiqueta: 'Promoción', icono: Megaphone, chip: 'bg-rose-50 text-rose-700' },
  fecha_especial: { etiqueta: 'Fecha especial', icono: CalendarHeart, chip: 'bg-violet-50 text-violet-700' },
  comanda: { etiqueta: 'Comanda', icono: ClipboardPen, chip: 'bg-cyan-50 text-cyan-800' },
  comanda_opcion: { etiqueta: 'Opción de comanda', icono: SlidersHorizontal, chip: 'bg-cyan-50 text-cyan-800' },
  publicacion: { etiqueta: 'Publicación', icono: Newspaper, chip: 'bg-indigo-50 text-indigo-700' },
  comentario: { etiqueta: 'Comentario', icono: MessageCircle, chip: 'bg-indigo-50 text-indigo-700' },
  // Editor del sitio: una fila por bloque publicado que cambió ('<Página> · <Etiqueta>')
  contenido: { etiqueta: 'Contenido del sitio', icono: LayoutTemplate, chip: 'bg-pink-50 text-pink-700' },
  // Técnicas: solo las ve dirección
  seguridad: { etiqueta: 'Seguridad', icono: Shield, chip: 'bg-slate-100 text-slate-700' },
  monitoreo: { etiqueta: 'Monitoreo', icono: Activity, chip: 'bg-slate-100 text-slate-700' },
};

/** Filas sin entidad (registros viejos) */
const SIN_ENTIDAD: EstiloEntidad = { etiqueta: 'General', icono: History, chip: 'bg-gray-100 text-gray-600' };

const esEntidadConocida = (entidad: string): entidad is EntidadAuditoria =>
  Object.prototype.hasOwnProperty.call(ENTIDADES, entidad);

/** Clave sin catálogo, legible: 'otra_cosa' → 'Otra cosa' */
const claveLegible = (clave: string): string => {
  const texto = clave.replaceAll('_', ' ').trim();
  return texto.charAt(0).toUpperCase() + texto.slice(1);
};

/** Estilo de una entidad; una nula o desconocida (p. ej. 'sistema') cae en el neutro */
export function estiloEntidad(entidad: string | null | undefined): EstiloEntidad {
  if (!entidad) return SIN_ENTIDAD;
  if (esEntidadConocida(entidad)) return ENTIDADES[entidad];
  return { ...SIN_ENTIDAD, etiqueta: claveLegible(entidad) };
}

export const etiquetaEntidad = (entidad: string | null | undefined): string => estiloEntidad(entidad).etiqueta;

// Nombre legible del rol (la API manda la clave: "decoracion" sin acento).
// Record<UserRole, …>: si se agrega un rol, el compilador exige su etiqueta.
const ROLES: Record<UserRole, string> = {
  cliente: 'Cliente',
  empleado: 'Empleado',
  repartidor: 'Repartidor',
  hornos: 'Hornos',
  decoracion: 'Decoración',
  gerencia: 'Gerencia',
  direccion_general: 'Dirección',
};

const esRolConocido = (rol: string): rol is UserRole => Object.prototype.hasOwnProperty.call(ROLES, rol);

/** Rol legible; uno desconocido se muestra legible y uno nulo como texto vacío */
export function etiquetaRol(rol: string | null | undefined): string {
  if (!rol) return '';
  return esRolConocido(rol) ? ROLES[rol] : claveLegible(rol);
}

/** Quién hizo el movimiento; sin usuario (procesos del sistema) → 'Sistema' */
export const nombreActor = (nombre: string | null | undefined, apellido: string | null | undefined): string =>
  [nombre, apellido].filter(Boolean).join(' ').trim() || 'Sistema';

// El sanitizador global del backend (validator.escape) guarda el texto
// escapado: 'Pan & café "Rosa"' llega como 'Pan &amp; café &quot;Rosa&quot;'.
// Se deshacen SOLO las entidades que él mete (más &#39;, el apóstrofo en
// decimal) y en una sola pasada: '&amp;lt;' vuelve a ser '&lt;', que es lo
// que se escribió. El resultado se pinta como texto (React lo escapa).
const ENTIDADES_SANITIZADOR = new Map<string, string>([
  ['&amp;', '&'],
  ['&lt;', '<'],
  ['&gt;', '>'],
  ['&quot;', '"'],
  ['&#x27;', "'"],
  ['&#39;', "'"],
  ['&#x2F;', '/'],
  ['&#x5C;', '\\'],
  ['&#96;', '`'],
]);

const PATRON_SANITIZADOR = /&(?:amp|lt|gt|quot|#x27|#39|#x2F|#x5C|#96);/g;

/** Texto tal como se escribió, sin el escapado del sanitizador (función pura) */
export const decodificarSanitizado = (texto: string): string =>
  texto.replace(PATRON_SANITIZADOR, entidad => ENTIDADES_SANITIZADOR.get(entidad) ?? entidad);

/**
 * `detalles` siempre como texto legible. La API ya lo manda como texto
 * (a.detalles #>> '{}'), pero una respuesta anterior a ese cambio trae el
 * objeto jsonb de las filas técnicas: se muestra como JSON en lugar de romper
 * la pantalla. En ambos casos sin el escapado del sanitizador.
 */
export function detallesLegibles(valor: unknown): string | null {
  if (valor === null || valor === undefined) return null;
  const texto = typeof valor === 'string' ? valor : JSON.stringify(valor);
  return texto.trim() === '' ? null : decodificarSanitizado(texto);
}
