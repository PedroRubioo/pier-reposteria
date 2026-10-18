import {
  BarChart3, CalendarDays, ChefHat, ClipboardList, ClipboardPen, LayoutDashboard, Megaphone, MessagesSquare, Newspaper,
  Package, Receipt, ScrollText, SearchX, TrendingUp, Users, UsersRound,
} from 'lucide-react';
import type { AdminNavGrupo } from '../../components/admin/SidebarAdmin';
import type { MigaAdmin } from '../../components/admin/EncabezadoAdmin';

// Menú del panel de gerencia (contrato Diseno_Panel_Personal.md §2.3). Es la
// única fuente: el menú lateral pinta estos grupos (con los contadores del
// turno) y el encabezado saca de aquí el título y las migas "Grupo / Página"
// de cada ruta.
export const gruposMenuGerencia: AdminNavGrupo[] = [
  {
    items: [{ name: 'Hoy', path: '/gerencia/dashboard', icon: LayoutDashboard }],
  },
  {
    titulo: 'Ventas',
    items: [
      { name: 'Resumen de ventas', path: '/gerencia/resumen', icon: TrendingUp },
      { name: 'Pedidos', path: '/gerencia/pedidos', icon: ClipboardList },
      { name: 'Comandas', path: '/gerencia/comandas', icon: ClipboardPen },
      { name: 'Corte del día', path: '/gerencia/corte', icon: Receipt },
      { name: 'Reportes', path: '/gerencia/reportes', icon: BarChart3 },
    ],
  },
  {
    titulo: 'Catálogo',
    items: [
      { name: 'Productos', path: '/gerencia/productos', icon: Package },
      { name: 'Promociones', path: '/gerencia/promociones', icon: Megaphone },
    ],
  },
  {
    titulo: 'Clientes',
    items: [
      { name: 'Atención a clientes', path: '/gerencia/atencion', icon: MessagesSquare },
      { name: 'Publicaciones', path: '/gerencia/publicaciones', icon: Newspaper },
    ],
  },
  {
    titulo: 'Equipo',
    items: [
      { name: 'Personal', path: '/gerencia/personal', icon: Users },
      { name: 'Actividad del equipo', path: '/gerencia/actividad', icon: UsersRound },
      { name: 'Bitácora', path: '/gerencia/bitacora', icon: ScrollText },
    ],
  },
  {
    titulo: 'Planeación',
    items: [
      { name: 'Plan de producción', path: '/gerencia/plan', icon: ChefHat },
      { name: 'Predicción de demanda', path: '/gerencia/demanda', icon: CalendarDays },
      { name: 'Demanda no atendida', path: '/gerencia/demanda-no-atendida', icon: SearchX },
    ],
  },
];

const comandas: MigaAdmin[] = [{ texto: 'Ventas' }, { texto: 'Comandas', ruta: '/gerencia/comandas' }];

/** Título de cada ruta (el detalle y la edición de una comanda toman el de la agenda) */
export const titulosGerencia: Record<string, string> = {
  ...Object.fromEntries(
    gruposMenuGerencia.flatMap((grupo) => grupo.items.map((item): [string, string] => [item.path, item.name])),
  ),
  '/gerencia/comandas/nueva': 'Nueva comanda',
  '/gerencia/comandas/opciones': 'Opciones de comandas',
  '/gerencia/cuenta': 'Mi cuenta',
};

/** Niveles de las migas antes del título: el grupo del menú (y la agenda, en sus subpáginas) */
export const migasGerencia: Record<string, MigaAdmin[]> = {
  ...Object.fromEntries(
    gruposMenuGerencia.flatMap((grupo): [string, MigaAdmin[]][] => {
      const { titulo } = grupo;
      return titulo ? grupo.items.map((item): [string, MigaAdmin[]] => [item.path, [{ texto: titulo }]]) : [];
    }),
  ),
  '/gerencia/comandas/nueva': comandas,
  '/gerencia/comandas/opciones': comandas,
};
