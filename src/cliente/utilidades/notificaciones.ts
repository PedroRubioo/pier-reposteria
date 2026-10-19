import { AlertTriangle, Bell, Clock, CreditCard, Info, MessageSquare, Package, Tag } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Notificacion, TipoNotificacion } from '../api/tipos';
import { legible, normalizarTexto } from './texto';

// Ícono y destino de cada notificación (Diseno_Panel_Cliente.md §4.0). Los
// títulos salen del backend (pedidos, entregas, reembolsos, quejas y
// reseñas); se comparan sin mayúsculas ni acentos.

const ICONOS: Record<TipoNotificacion, LucideIcon> = {
  pedido: Package,
  pago: CreditCard,
  promocion: Tag,
  sistema: Info,
  aviso: Bell,
  recordatorio: Clock,
  personalizada: MessageSquare,
  alerta: AlertTriangle,
};

/** Ícono lucide del tipo (se pinta a 16 px, en línea con el título) */
export const iconoNotificacion = (tipo: TipoNotificacion): LucideIcon => ICONOS[tipo] ?? Bell;

/** A dónde lleva tocar la notificación; null = solo se marca leída */
export function destinoNotificacion(n: Pick<Notificacion, 'tipo' | 'titulo'>): string | null {
  const titulo = normalizarTexto(legible(n.titulo));
  if (titulo.startsWith('reembolso')) return '/cliente/reembolsos';
  if (titulo.startsWith('tu queja')) return '/cliente/quejas';
  if (titulo.includes('resena') || titulo.includes('opinion')) return '/cliente/resenas';
  if (n.tipo === 'pedido' || n.tipo === 'pago' || n.tipo === 'alerta') return '/cliente/pedidos';
  if (n.tipo === 'promocion') return '/cliente/productos';
  return null;
}
