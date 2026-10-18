import {
  Activity, BarChart3, CalendarDays, ChartPie, ClipboardList, ClipboardPen, DatabaseBackup, Gauge, Gift,
  LayoutDashboard, LayoutTemplate, Megaphone, MessagesSquare, Newspaper, Package, ScrollText, SearchX, Shield,
  Truck, Users, UsersRound,
} from 'lucide-react';
import type { AdminNavGrupo } from '../../components/admin/SidebarAdmin';
import type { MigaAdmin } from '../../components/admin/EncabezadoAdmin';

// Menú de Dirección General (contrato Diseno_Panel_Direccion.md §2). Es la
// única fuente: el menú lateral pinta estos grupos y el encabezado saca de
// aquí el título y las migas "Grupo / Página" de cada ruta.
export const gruposMenuDireccion: AdminNavGrupo[] = [
  {
    items: [{ name: 'Resumen', path: '/direccion/dashboard', icon: LayoutDashboard }],
  },
  {
    titulo: 'Ventas',
    items: [
      { name: 'Pedidos', path: '/direccion/pedidos', icon: ClipboardList },
      { name: 'Comandas', path: '/direccion/comandas', icon: ClipboardPen },
      { name: 'Reportes', path: '/direccion/reportes', icon: BarChart3 },
    ],
  },
  {
    titulo: 'Catálogo',
    items: [
      { name: 'Productos', path: '/direccion/productos', icon: Package },
      { name: 'Promociones', path: '/direccion/promociones', icon: Megaphone },
      { name: 'Zonas de envío', path: '/direccion/zonas-envio', icon: Truck },
    ],
  },
  {
    titulo: 'Clientes',
    items: [
      { name: 'Atención a clientes', path: '/direccion/atencion', icon: MessagesSquare },
      { name: 'Publicaciones', path: '/direccion/publicaciones', icon: Newspaper },
      { name: 'Sorteos', path: '/direccion/sorteos', icon: Gift },
      { name: 'Segmentos de clientes', path: '/direccion/segmentos', icon: ChartPie },
    ],
  },
  {
    titulo: 'Equipo',
    items: [
      { name: 'Usuarios y roles', path: '/direccion/usuarios', icon: Users },
      { name: 'Actividad del equipo', path: '/direccion/actividad', icon: UsersRound },
      { name: 'Bitácora', path: '/direccion/bitacora', icon: ScrollText },
    ],
  },
  {
    titulo: 'Planeación',
    items: [
      { name: 'Predicción de demanda', path: '/direccion/demanda', icon: CalendarDays },
      { name: 'Demanda no atendida', path: '/direccion/demanda-no-atendida', icon: SearchX },
    ],
  },
  {
    titulo: 'Sitio web',
    items: [{ name: 'Editor del sitio', path: '/direccion/sitio', icon: LayoutTemplate }],
  },
  {
    // Lo técnico de la escuela: no se borra, va plegado al final
    titulo: 'Sistema',
    plegable: true,
    items: [
      { name: 'Estado del sistema', path: '/direccion/sistema', icon: Gauge },
      { name: 'Respaldos', path: '/direccion/backups', icon: DatabaseBackup },
      { name: 'Seguridad BD', path: '/direccion/seguridad-bd', icon: Shield },
      { name: 'Monitoreo BD', path: '/direccion/monitoreo', icon: Activity },
    ],
  },
];

const comandas: MigaAdmin[] = [{ texto: 'Ventas' }, { texto: 'Comandas', ruta: '/direccion/comandas' }];

/** Título de cada ruta (las subrutas sin título propio toman el de su ruta padre) */
export const titulosDireccion: Record<string, string> = {
  ...Object.fromEntries(
    gruposMenuDireccion.flatMap((grupo) => grupo.items.map((item): [string, string] => [item.path, item.name])),
  ),
  '/direccion/comandas/nueva': 'Nueva comanda',
  '/direccion/comandas/opciones': 'Opciones de comandas',
  '/direccion/cuenta': 'Mi cuenta',
};

/** Niveles de las migas antes del título: el grupo del menú (y la lista, en subpáginas) */
export const migasDireccion: Record<string, MigaAdmin[]> = {
  ...Object.fromEntries(
    gruposMenuDireccion.flatMap((grupo): [string, MigaAdmin[]][] => {
      const { titulo } = grupo;
      return titulo ? grupo.items.map((item): [string, MigaAdmin[]] => [item.path, [{ texto: titulo }]]) : [];
    }),
  ),
  '/direccion/comandas/nueva': comandas,
  '/direccion/comandas/opciones': comandas,
};
