// =====================================================================
// Páginas de cada rol (Diseno_PWA.md §2.1). Salen de los lazy() de
// src/App.tsx. El build (vite/pwaModulos.ts) parte de estas páginas, sigue
// el grafo de Rollup y mete en el service worker la lista de archivos que
// cada rol necesita sin conexión; el SW los descarga al iniciar sesión.
//
// También lo importa vite.config.ts: es dato puro, sin APIs del navegador.
// Rutas relativas a la raíz del proyecto, con '/'. Si se agrega una página
// privada en App.tsx y no se lista aquí, el build se detiene y dice cuál.
// =====================================================================
import type { UserRole } from '../types/user';

const CLIENTE: readonly string[] = [
  'src/cliente/layout/LayoutCliente.tsx',
  ...[
    'DashboardCliente', 'ProductosCliente', 'DetalleProductoCliente', 'Carrito', 'Checkout', 'MisPedidos',
    'Perfil', 'Favoritos', 'Notificaciones', 'Reembolsos', 'Resenas', 'Quejas',
  ].map((pagina) => `src/cliente/paginas/${pagina}.tsx`),
];

/** Lo del empleado que también usan gerencia y dirección */
const MOSTRADOR: readonly string[] = [
  'src/Empleado/paginas/GestionPedidos.tsx',
  'src/Empleado/paginas/GestionPublicaciones.tsx',
  'src/Empleado/turno/CorteDia.tsx',
  'src/comandas/AgendaComandas.tsx',
  'src/comandas/FormularioComanda.tsx',
  'src/comandas/DetalleComanda.tsx',
  'src/comandas/ImpresionComanda.tsx',
  'src/direccion/paginas/ProductosDireccion.tsx',
  'src/direccion/paginas/AtencionClientes.tsx',
  'src/direccion/paginas/MiCuenta.tsx',
];

const EMPLEADO: readonly string[] = [
  'src/Empleado/layout/LayoutEmpleado.tsx',
  'src/Empleado/paginas/HoyEmpleado.tsx',
  'src/direccion/paginas/EditorSitio.tsx',
  ...MOSTRADOR,
];

const GERENCIA: readonly string[] = [
  ...MOSTRADOR,
  'src/gerencia/layout/LayoutGerencia.tsx',
  'src/gerencia/paginas/HoyGerencia.tsx',
  'src/gerencia/paginas/PlanProduccion.tsx',
  'src/comandas/OpcionesComandas.tsx',
  'src/Empleado/paginas/GestionPromociones.tsx',
  ...[
    'DashboardDireccion', 'ReportesVentas', 'GestionUsuariosRoles', 'ActividadEquipo', 'Bitacora',
    'PrediccionDemanda', 'DemandaNoAtendida',
  ].map((pagina) => `src/direccion/paginas/${pagina}.tsx`),
];

/** Dirección hereda todo /gerencia/* (App.tsx:299) */
const DIRECCION: readonly string[] = [
  ...GERENCIA,
  'src/direccion/layout/LayoutDireccion.tsx',
  'src/gerencia/paginas/SorteosRifas.tsx',
  ...['ZonasEnvio', 'MineriaDatos', 'EditorSitio', 'EstadoSistema', 'Backups', 'SeguridadBD', 'MonitoreoBD'].map(
    (pagina) => `src/direccion/paginas/${pagina}.tsx`
  ),
];

const REPARTIDOR: readonly string[] = [
  'src/repartidor/layout/LayoutRepartidor.tsx',
  'src/repartidor/paginas/MisEntregas.tsx',
  'src/repartidor/paginas/PerfilRepartidor.tsx',
];

/** Hornos y decoración: la misma lista */
const PRODUCCION: readonly string[] = [
  'src/produccion/LayoutProduccion.tsx',
  'src/comandas/AgendaComandas.tsx',
  'src/comandas/DetalleComanda.tsx',
];

export const PAGINAS_POR_ROL: Readonly<Record<UserRole, readonly string[]>> = {
  cliente: CLIENTE,
  empleado: EMPLEADO,
  gerencia: GERENCIA,
  direccion_general: DIRECCION,
  repartidor: REPARTIDOR,
  hornos: PRODUCCION,
  decoracion: PRODUCCION,
};
