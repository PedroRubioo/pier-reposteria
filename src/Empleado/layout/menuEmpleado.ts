import { ClipboardList, ClipboardPen, LayoutDashboard, LayoutTemplate, Megaphone, MessagesSquare, Newspaper, Package, Receipt } from 'lucide-react';
import type { AdminNavGrupo } from '../../components/admin/SidebarAdmin';
import type { MigaAdmin } from '../../components/admin/EncabezadoAdmin';

// Menú del panel de empleado (contrato Diseno_Panel_Personal.md §2.2). Es la
// única fuente: el menú lateral pinta estos grupos (con los contadores del
// turno) y el encabezado saca de aquí el título y las migas "Grupo / Página"
// de cada ruta.
export const gruposMenuEmpleado: AdminNavGrupo[] = [
  {
    items: [{ name: 'Hoy', path: '/empleado/dashboard', icon: LayoutDashboard }],
  },
  {
    titulo: 'Turno',
    items: [
      { name: 'Pedidos', path: '/empleado/pedidos', icon: ClipboardList },
      { name: 'Comandas', path: '/empleado/comandas', icon: ClipboardPen },
      { name: 'Corte del día', path: '/empleado/corte', icon: Receipt },
    ],
  },
  {
    titulo: 'Tienda',
    items: [
      { name: 'Productos', path: '/empleado/productos', icon: Package },
      // La misma página de gerencia y dirección (las temporadas siguen siendo de dirección)
      { name: 'Promociones', path: '/empleado/promociones', icon: Megaphone },
      { name: 'Publicaciones', path: '/empleado/publicaciones', icon: Newspaper },
      // El mismo editor de dirección: la clienta pidió que también lo use el empleado
      { name: 'Editor del sitio', path: '/empleado/sitio', icon: LayoutTemplate },
    ],
  },
  {
    titulo: 'Clientes',
    items: [{ name: 'Atención a clientes', path: '/empleado/atencion', icon: MessagesSquare }],
  },
];

const comandas: MigaAdmin[] = [{ texto: 'Turno' }, { texto: 'Comandas', ruta: '/empleado/comandas' }];

/** Título de cada ruta (el detalle y la edición de una comanda toman el de la agenda) */
export const titulosEmpleado: Record<string, string> = {
  ...Object.fromEntries(
    gruposMenuEmpleado.flatMap((grupo) => grupo.items.map((item): [string, string] => [item.path, item.name])),
  ),
  '/empleado/comandas/nueva': 'Nueva comanda',
  '/empleado/cuenta': 'Mi cuenta',
};

/** Niveles de las migas antes del título: el grupo del menú (y la agenda, en Nueva comanda) */
export const migasEmpleado: Record<string, MigaAdmin[]> = {
  ...Object.fromEntries(
    gruposMenuEmpleado.flatMap((grupo): [string, MigaAdmin[]][] => {
      const { titulo } = grupo;
      return titulo ? grupo.items.map((item): [string, MigaAdmin[]] => [item.path, [{ texto: titulo }]]) : [];
    }),
  ),
  '/empleado/comandas/nueva': comandas,
};
