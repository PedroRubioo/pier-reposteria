import { BrowserRouter, Routes, Route, Navigate, useSearchParams } from 'react-router-dom';
import type { ReactNode } from 'react';
import { lazy, Suspense } from 'react';
import { MotionConfig } from 'motion/react';
import { AuthProvider, useAuth } from './context/AuthContext';
import type { UserRole } from './types/user';
import { rutaInicioPorRol } from './utils/rutaInicioPorRol';
import { TemaProvider } from './temas/TemaProvider';
import AvisoActualizacion from './pwa/AvisoActualizacion';
import IndicadorConexion from './pwa/IndicadorConexion';
import LimiteErrores from './pwa/LimiteErrores';

// El layout público y la portada son lo único que se carga de inmediato:
// es lo que ve un visitante nuevo. Todo lo demás se parte en chunks que el
// navegador solo descarga cuando se entra a esa ruta (React.lazy), para que
// el arranque no cargue los paneles de los 6 roles, recharts, leaflet ni Stripe.
import LayoutPublico from './publico/layout/LayoutPublico';
import Inicio from './publico/paginas/Inicio';
// Contenido editable de las páginas públicas (Dirección → Editor del sitio)
import { ContenidoSitioProvider } from './sitio/ContenidoSitioProvider';
import { ES_VISTA_PREVIA } from './sitio/vistaPrevia';

// Layouts por rol
const LayoutCliente = lazy(() => import('./cliente/layout/LayoutCliente'));
const LayoutEmpleado = lazy(() => import('./Empleado/layout/LayoutEmpleado'));
const LayoutGerencia = lazy(() => import('./gerencia/layout/LayoutGerencia'));
const LayoutRepartidor = lazy(() => import('./repartidor/layout/LayoutRepartidor'));
const LayoutDireccion = lazy(() => import('./direccion/layout/LayoutDireccion'));
const LayoutProduccion = lazy(() => import('./produccion/LayoutProduccion'));

// Páginas públicas
const Login = lazy(() => import('./publico/paginas/Login'));
const Registro = lazy(() => import('./publico/paginas/Registro'));
const RecuperarContrasena = lazy(() => import('./publico/paginas/RecuperarContrasena'));
const GoogleSuccess = lazy(() => import('./publico/paginas/GoogleSuccess'));
const Productos = lazy(() => import('./publico/paginas/Productos'));
const Nosotros = lazy(() => import('./publico/paginas/Nosotros'));
const Contacto = lazy(() => import('./publico/paginas/Contacto'));
const FAQ = lazy(() => import('./publico/paginas/FAQ'));
const Legales = lazy(() => import('./publico/paginas/Legales'));
const EliminarCuenta = lazy(() => import('./publico/paginas/EliminarCuenta'));
const Conocenos = lazy(() => import('./publico/paginas/Conocenos'));
const DetalleProductoPublico = lazy(() => import('./publico/paginas/DetalleProductoPublico'));

// Páginas de error
const PaginaNo404 = lazy(() => import('./components/errores/PaginaNo404'));
const PaginaError400 = lazy(() => import('./components/errores/PaginaError400'));
const PaginaError500 = lazy(() => import('./components/errores/PaginaError500'));

// Páginas de Cliente
const DashboardCliente = lazy(() => import('./cliente/paginas/DashboardCliente'));
const ProductosCliente = lazy(() => import('./cliente/paginas/ProductosCliente'));
const DetalleProductoCliente = lazy(() => import('./cliente/paginas/DetalleProductoCliente'));
const Carrito = lazy(() => import('./cliente/paginas/Carrito'));
const Checkout = lazy(() => import('./cliente/paginas/Checkout'));
const MisPedidos = lazy(() => import('./cliente/paginas/MisPedidos'));
const Perfil = lazy(() => import('./cliente/paginas/Perfil'));
const Favoritos = lazy(() => import('./cliente/paginas/Favoritos'));
const Notificaciones = lazy(() => import('./cliente/paginas/Notificaciones'));
const Reembolsos = lazy(() => import('./cliente/paginas/Reembolsos'));
const Resenas = lazy(() => import('./cliente/paginas/Resenas'));
const Quejas = lazy(() => import('./cliente/paginas/Quejas'));

// Páginas de Empleado (menú agrupado del contrato Diseno_Panel_Personal.md
// §2.2; los grupos viven en Empleado/layout/menuEmpleado.ts). Hoy y el Corte
// del día son del empleado; Productos, Atención a clientes y Mi cuenta son
// las páginas de dirección (más abajo), que deciden por el área
const HoyEmpleado = lazy(() => import('./Empleado/paginas/HoyEmpleado'));
const CorteDia = lazy(() => import('./Empleado/turno/CorteDia'));
const GestionPromociones = lazy(() => import('./Empleado/paginas/GestionPromociones'));
// Publicaciones del inicio del cliente: la misma página se monta en
// empleado, gerencia y dirección
const GestionPublicaciones = lazy(() => import('./Empleado/paginas/GestionPublicaciones'));
const GestionPedidos = lazy(() => import('./Empleado/paginas/GestionPedidos'));

// Páginas de Repartidor
const MisEntregas = lazy(() => import('./repartidor/paginas/MisEntregas'));
const PerfilRepartidor = lazy(() => import('./repartidor/paginas/PerfilRepartidor'));

// Páginas de Gerencia (menú agrupado del contrato Diseno_Panel_Personal.md
// §2.3; los grupos viven en gerencia/layout/menuGerencia.ts). Sorteos es de
// Dirección General aunque su archivo viva aquí
const HoyGerencia = lazy(() => import('./gerencia/paginas/HoyGerencia'));
const PlanProduccion = lazy(() => import('./gerencia/paginas/PlanProduccion'));
const SorteosRifas = lazy(() => import('./gerencia/paginas/SorteosRifas'));

// Páginas de Dirección General (menú agrupado del contrato
// Diseno_Panel_Direccion.md §2; los grupos viven en direccion/layout/menuDireccion.ts)
const DashboardDireccion = lazy(() => import('./direccion/paginas/DashboardDireccion'));
const ReportesVentas = lazy(() => import('./direccion/paginas/ReportesVentas'));
const ProductosDireccion = lazy(() => import('./direccion/paginas/ProductosDireccion'));
const ZonasEnvio = lazy(() => import('./direccion/paginas/ZonasEnvio'));
const AtencionClientes = lazy(() => import('./direccion/paginas/AtencionClientes'));
const MineriaDatos = lazy(() => import('./direccion/paginas/MineriaDatos'));
const GestionUsuariosRoles = lazy(() => import('./direccion/paginas/GestionUsuariosRoles'));
const ActividadEquipo = lazy(() => import('./direccion/paginas/ActividadEquipo'));
const Bitacora = lazy(() => import('./direccion/paginas/Bitacora'));
const PrediccionDemanda = lazy(() => import('./direccion/paginas/PrediccionDemanda'));
const DemandaNoAtendida = lazy(() => import('./direccion/paginas/DemandaNoAtendida'));
// Textos y fotos de las páginas públicas, con vista previa real
const EditorSitio = lazy(() => import('./direccion/paginas/EditorSitio'));
const EstadoSistema = lazy(() => import('./direccion/paginas/EstadoSistema'));
const Backups = lazy(() => import('./direccion/paginas/Backups'));
const SeguridadBD = lazy(() => import('./direccion/paginas/SeguridadBD'));
const MonitoreoBD = lazy(() => import('./direccion/paginas/MonitoreoBD'));
const MiCuenta = lazy(() => import('./direccion/paginas/MiCuenta'));

// Comandas en persona: las mismas páginas se montan en empleado, gerencia,
// dirección y producción; cada una arma sus enlaces con la base del área
// (useBaseComandas). La hoja de impresión va fuera de los layouts.
const AgendaComandas = lazy(() => import('./comandas/AgendaComandas'));
const DetalleComanda = lazy(() => import('./comandas/DetalleComanda'));
const FormularioComanda = lazy(() => import('./comandas/FormularioComanda'));
const OpcionesComandas = lazy(() => import('./comandas/OpcionesComandas'));
const ImpresionComanda = lazy(() => import('./comandas/ImpresionComanda'));

// Indicador mientras se descarga el chunk de la ruta. role="status" +
// aria-label para que un lector de pantalla anuncie la carga.
function CargandoRuta() {
  return (
    <div
      className="min-h-screen flex items-center justify-center bg-gray-50"
      role="status"
      aria-label="Cargando contenido"
    >
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pier-verde"></div>
    </div>
  );
}

// Componente para rutas protegidas
function ProtectedRoute({ children, allowedRoles }: { children: ReactNode; allowedRoles?: UserRole[] }) {
  const { isAuthenticated, user, isLoading } = useAuth();

  if (isLoading) {
    return <CargandoRuta />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Rol sin acceso a esta área: a su propio panel, no a la portada (p. ej.
  // hornos que abre un enlace de /empleado/comandas cae en sus comandas)
  if (allowedRoles && user && !allowedRoles.includes(user.rol)) {
    return <Navigate to={rutaInicioPorRol(user.rol)} replace />;
  }

  return <>{children}</>;
}

// La PWA instalada en la cocina abre en "/": hornos y decoración van
// directo a sus comandas en lugar de la portada pública. Los demás roles
// (y los visitantes) ven la portada de siempre. Dentro de la vista previa
// del editor del sitio ninguna sesión saca de la portada.
function Portada() {
  const { user } = useAuth();

  if (!ES_VISTA_PREVIA && user && (user.rol === 'hornos' || user.rol === 'decoracion')) {
    return <Navigate to={rutaInicioPorRol(user.rol)} replace />;
  }

  return <Inicio />;
}

// Reportes de dirección es solo de ventas; el enlace viejo a la bitácora
// (/direccion/reportes?vista=auditoria) lleva a su página propia
function ReportesDireccion() {
  const [params] = useSearchParams();

  if (params.get('vista') === 'auditoria') {
    return <Navigate to="/direccion/bitacora" replace />;
  }

  return <ReportesVentas />;
}

function AppRoutes() {
  return (
    <Suspense fallback={<CargandoRuta />}>
      <Routes>
        {/* ============================================ */}
        {/* RUTAS PÚBLICAS CON LAYOUT PÚBLICO           */}
        {/* ============================================ */}
        {/* El contenido editable se pide una vez para todas las páginas
            públicas (y en la vista previa del editor recibe el borrador) */}
        <Route element={<ContenidoSitioProvider><LayoutPublico /></ContenidoSitioProvider>}>
          <Route path="/" element={<Portada />} />
          <Route path="/login" element={<Login />} />
          <Route path="/registro" element={<Registro />} />
          <Route path="/recuperar-contrasena" element={<RecuperarContrasena />} />
          <Route path="/productos" element={<Productos />} />
          <Route path="/nosotros" element={<Nosotros />} />
          <Route path="/contacto" element={<Contacto />} />
          <Route path="/preguntas-frecuentes" element={<FAQ />} />
          <Route path="/legales" element={<Legales />} />
          {/* Pública y sin sesión: es la URL de «Eliminación de datos» en Google Play */}
          <Route path="/eliminar-cuenta" element={<EliminarCuenta />} />
          <Route path="/conocenos" element={<Conocenos />} />
          <Route path="/producto/:id" element={<DetalleProductoPublico />} />
        </Route>

        {/* Ruta de éxito de Google (SIN Layout porque es temporal) */}
        <Route path="/auth/google/success" element={<GoogleSuccess />} />

        {/* Páginas de error */}
        <Route path="/error-400" element={<PaginaError400 />} />
        <Route path="/error-500" element={<PaginaError500 />} />

        {/* Hoja imprimible de una comanda: SIN layout (se abre en pestaña
            nueva desde el detalle). Solo quienes capturan pueden imprimir. */}
        <Route
          path="/comandas/:id/imprimir"
          element={
            <ProtectedRoute allowedRoles={['empleado', 'gerencia', 'direccion_general']}>
              <ImpresionComanda />
            </ProtectedRoute>
          }
        />

        {/* ============================================ */}
        {/* RUTAS PROTEGIDAS - CLIENTE CON LAYOUT       */}
        {/* ============================================ */}
        <Route
          element={
            <ProtectedRoute allowedRoles={['cliente']}>
              <LayoutCliente />
            </ProtectedRoute>
          }
        >
          <Route path="/cliente/dashboard" element={<DashboardCliente />} />
          <Route path="/cliente/productos" element={<ProductosCliente />} />
          <Route path="/cliente/producto/:id" element={<DetalleProductoCliente />} />
          <Route path="/cliente/carrito" element={<Carrito />} />
          <Route path="/cliente/checkout" element={<Checkout />} />
          <Route path="/cliente/pedidos" element={<MisPedidos />} />
          <Route path="/cliente/perfil" element={<Perfil />} />
          <Route path="/cliente/favoritos" element={<Favoritos />} />
          <Route path="/cliente/notificaciones" element={<Notificaciones />} />
          <Route path="/cliente/reembolsos" element={<Reembolsos />} />
          <Route path="/cliente/resenas" element={<Resenas />} />
          <Route path="/cliente/quejas" element={<Quejas />} />
        </Route>

        {/* ============================================ */}
        {/* RUTAS PROTEGIDAS - EMPLEADO CON LAYOUT      */}
        {/* ============================================ */}
        <Route
          element={
            <ProtectedRoute allowedRoles={['empleado']}>
              <LayoutEmpleado />
            </ProtectedRoute>
          }
        >
          {/* Hoy */}
          <Route path="/empleado/dashboard" element={<HoyEmpleado />} />
          {/* Turno. Comandas: las rutas fijas antes que /:id */}
          <Route path="/empleado/pedidos" element={<GestionPedidos />} />
          <Route path="/empleado/comandas" element={<AgendaComandas />} />
          <Route path="/empleado/comandas/nueva" element={<FormularioComanda />} />
          <Route path="/empleado/comandas/:id" element={<DetalleComanda />} />
          <Route path="/empleado/comandas/:id/editar" element={<FormularioComanda />} />
          <Route path="/empleado/corte" element={<CorteDia />} />
          {/* Tienda. Productos: Existencias · Productos (decide por el área) */}
          <Route path="/empleado/productos" element={<ProductosDireccion />} />
          <Route path="/empleado/publicaciones" element={<GestionPublicaciones />} />
          <Route path="/empleado/sitio" element={<EditorSitio />} />
          {/* Clientes. Atención: Mensajes · Reembolsos · Quejas · Reseñas · Reportes (?tab=) */}
          <Route path="/empleado/atencion" element={<AtencionClientes />} />
          {/* Menú del avatar */}
          <Route path="/empleado/cuenta" element={<MiCuenta />} />
          {/* Rutas reubicadas: se conservan como redirecciones */}
          <Route path="/empleado/categorias" element={<Navigate to="/empleado/productos" replace />} />
          <Route path="/empleado/promociones" element={<Navigate to="/empleado/dashboard" replace />} />
          <Route path="/empleado/pagos" element={<Navigate to="/empleado/corte" replace />} />
          <Route path="/empleado/reportes" element={<Navigate to="/empleado/corte" replace />} />
          <Route path="/empleado/notificaciones" element={<Navigate to="/empleado/pedidos" replace />} />
          <Route path="/empleado/reembolsos" element={<Navigate to="/empleado/atencion?tab=reembolsos" replace />} />
          <Route path="/empleado/quejas" element={<Navigate to="/empleado/atencion?tab=quejas" replace />} />
          <Route path="/empleado/resenas" element={<Navigate to="/empleado/atencion?tab=resenas" replace />} />
        </Route>

        {/* ============================================ */}
        {/* RUTAS PROTEGIDAS - REPARTIDOR CON LAYOUT    */}
        {/* ============================================ */}
        <Route
          element={
            <ProtectedRoute allowedRoles={['repartidor']}>
              <LayoutRepartidor />
            </ProtectedRoute>
          }
        >
          <Route path="/repartidor/entregas" element={<MisEntregas />} />
          <Route path="/repartidor/perfil" element={<PerfilRepartidor />} />
        </Route>

        {/* ============================================ */}
        {/* RUTAS PROTEGIDAS - GERENCIA CON LAYOUT      */}
        {/* Dirección General hereda el acceso operativo */}
        {/* ============================================ */}
        <Route
          element={
            <ProtectedRoute allowedRoles={['gerencia', 'direccion_general']}>
              <LayoutGerencia />
            </ProtectedRoute>
          }
        >
          {/* Hoy */}
          <Route path="/gerencia/dashboard" element={<HoyGerencia />} />
          {/* Ventas. Resumen y Reportes son los de dirección (Reportes
              directo, sin el envoltorio de /direccion/reportes); comandas:
              captura, supervisión y opciones (las rutas fijas antes que /:id) */}
          <Route path="/gerencia/resumen" element={<DashboardDireccion />} />
          <Route path="/gerencia/pedidos" element={<GestionPedidos />} />
          <Route path="/gerencia/comandas" element={<AgendaComandas />} />
          <Route path="/gerencia/comandas/nueva" element={<FormularioComanda />} />
          <Route path="/gerencia/comandas/opciones" element={<OpcionesComandas />} />
          <Route path="/gerencia/comandas/:id" element={<DetalleComanda />} />
          <Route path="/gerencia/comandas/:id/editar" element={<FormularioComanda />} />
          <Route path="/gerencia/corte" element={<CorteDia />} />
          <Route path="/gerencia/reportes" element={<ReportesVentas />} />
          {/* Catálogo. Productos: Productos · Existencias · Categorías */}
          <Route path="/gerencia/productos" element={<ProductosDireccion />} />
          <Route path="/gerencia/promociones" element={<GestionPromociones />} />
          {/* Clientes */}
          <Route path="/gerencia/atencion" element={<AtencionClientes />} />
          <Route path="/gerencia/publicaciones" element={<GestionPublicaciones />} />
          {/* Equipo: las páginas de dirección (sus enlaces siguen el área) */}
          <Route path="/gerencia/personal" element={<GestionUsuariosRoles />} />
          <Route path="/gerencia/actividad" element={<ActividadEquipo />} />
          <Route path="/gerencia/bitacora" element={<Bitacora />} />
          {/* Planeación */}
          <Route path="/gerencia/plan" element={<PlanProduccion />} />
          <Route path="/gerencia/demanda" element={<PrediccionDemanda />} />
          <Route path="/gerencia/demanda-no-atendida" element={<DemandaNoAtendida />} />
          {/* Menú del avatar */}
          <Route path="/gerencia/cuenta" element={<MiCuenta />} />
          {/* Rutas reubicadas: se conservan como redirecciones. Sorteos es
              de Dirección General: ya no rebota a /direccion/sorteos */}
          <Route path="/gerencia/usuarios" element={<Navigate to="/gerencia/personal" replace />} />
          <Route path="/gerencia/supervision" element={<Navigate to="/gerencia/dashboard" replace />} />
          <Route path="/gerencia/prediccion" element={<Navigate to="/gerencia/demanda" replace />} />
          <Route path="/gerencia/sorteos" element={<Navigate to="/gerencia/dashboard" replace />} />
          <Route path="/gerencia/reembolsos" element={<Navigate to="/gerencia/atencion?tab=reembolsos" replace />} />
          <Route path="/gerencia/quejas" element={<Navigate to="/gerencia/atencion?tab=quejas" replace />} />
          <Route path="/gerencia/resenas" element={<Navigate to="/gerencia/atencion?tab=resenas" replace />} />
        </Route>

        {/* ============================================ */}
        {/* RUTAS PROTEGIDAS - DIRECCIÓN CON LAYOUT     */}
        {/* ============================================ */}
        <Route
          element={
            <ProtectedRoute allowedRoles={['direccion_general']}>
              <LayoutDireccion />
            </ProtectedRoute>
          }
        >
          {/* Resumen */}
          <Route path="/direccion/dashboard" element={<DashboardDireccion />} />
          {/* Ventas. Pedidos es la misma página del empleado; comandas:
              captura, supervisión y opciones (las rutas fijas antes que /:id) */}
          <Route path="/direccion/pedidos" element={<GestionPedidos />} />
          <Route path="/direccion/comandas" element={<AgendaComandas />} />
          <Route path="/direccion/comandas/nueva" element={<FormularioComanda />} />
          <Route path="/direccion/comandas/opciones" element={<OpcionesComandas />} />
          <Route path="/direccion/comandas/:id" element={<DetalleComanda />} />
          <Route path="/direccion/comandas/:id/editar" element={<FormularioComanda />} />
          <Route path="/direccion/reportes" element={<ReportesDireccion />} />
          {/* Catálogo. Productos lleva la pestaña Categorías; Promociones es
              la página del empleado (con "Administrar temporadas") */}
          <Route path="/direccion/productos" element={<ProductosDireccion />} />
          <Route path="/direccion/promociones" element={<GestionPromociones />} />
          <Route path="/direccion/zonas-envio" element={<ZonasEnvio />} />
          {/* Clientes. Atención: Mensajes · Reembolsos · Quejas · Reseñas · Reportes
              (?tab=); Publicaciones del inicio: la página del empleado */}
          <Route path="/direccion/atencion" element={<AtencionClientes />} />
          <Route path="/direccion/publicaciones" element={<GestionPublicaciones />} />
          <Route path="/direccion/sorteos" element={<SorteosRifas />} />
          <Route path="/direccion/segmentos" element={<MineriaDatos />} />
          {/* Equipo */}
          <Route path="/direccion/usuarios" element={<GestionUsuariosRoles />} />
          <Route path="/direccion/actividad" element={<ActividadEquipo />} />
          <Route path="/direccion/bitacora" element={<Bitacora />} />
          {/* Planeación */}
          <Route path="/direccion/demanda" element={<PrediccionDemanda />} />
          <Route path="/direccion/demanda-no-atendida" element={<DemandaNoAtendida />} />
          {/* Sitio web */}
          <Route path="/direccion/sitio" element={<EditorSitio />} />
          {/* Sistema (plegado al final del menú) */}
          <Route path="/direccion/sistema" element={<EstadoSistema />} />
          <Route path="/direccion/backups" element={<Backups />} />
          <Route path="/direccion/seguridad-bd" element={<SeguridadBD />} />
          <Route path="/direccion/monitoreo" element={<MonitoreoBD />} />
          {/* Menú del avatar */}
          <Route path="/direccion/cuenta" element={<MiCuenta />} />
          {/* Rutas reubicadas: se conservan como redirecciones. Configuración
              (tema de temporada), Personalización, Contenido y Galería del
              Local pasaron al Editor del sitio */}
          <Route path="/direccion/configuracion" element={<Navigate to="/direccion/sitio" replace />} />
          <Route path="/direccion/personalizacion" element={<Navigate to="/direccion/sitio" replace />} />
          <Route path="/direccion/contenido" element={<Navigate to="/direccion/sitio" replace />} />
          <Route path="/direccion/galeria" element={<Navigate to="/direccion/sitio?pagina=conocenos" replace />} />
          <Route path="/direccion/simulador" element={<Navigate to="/direccion/reportes" replace />} />
          <Route path="/direccion/mineria" element={<Navigate to="/direccion/segmentos" replace />} />
          <Route path="/direccion/integraciones" element={<Navigate to="/direccion/sistema" replace />} />
        </Route>

        {/* ============================================ */}
        {/* RUTAS PROTEGIDAS - PRODUCCIÓN (HORNOS Y     */}
        {/* DECORACIÓN): solo comandas, sin menú lateral */}
        {/* ============================================ */}
        <Route
          element={
            <ProtectedRoute allowedRoles={['hornos', 'decoracion']}>
              <LayoutProduccion />
            </ProtectedRoute>
          }
        >
          <Route path="/produccion/comandas" element={<AgendaComandas />} />
          <Route path="/produccion/comandas/:id" element={<DetalleComanda />} />
        </Route>

        {/* Ruta 404 - Catch all */}
        <Route path="*" element={<PaginaNo404 />} />
      </Routes>
    </Suspense>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <TemaProvider>
          {/* reducedMotion="user": todas las animaciones de motion respetan
              la preferencia de accesibilidad del sistema */}
          <MotionConfig reducedMotion="user">
            {/* Si una sección no se puede cargar (sin conexión o tras un
                despliegue) muestra un mensaje en lugar de dejar la app en blanco */}
            <LimiteErrores>
              <AppRoutes />
            </LimiteErrores>
          </MotionConfig>
          {/* Avisos de la PWA (conexión y versión nueva), visibles en todas
              las rutas. Abajo a la izquierda para no tapar el botón de
              WhatsApp; en teléfono dejan libre su columna a la derecha.
              z-40: por encima del contenido, pero debajo de los modales
              (z-50 y z-[60]) para no tapar sus botones. */}
          <div className="fixed bottom-4 left-4 right-24 sm:right-auto sm:w-96 z-40 flex flex-col gap-2 pointer-events-none">
            <IndicadorConexion />
            <AvisoActualizacion />
          </div>
        </TemaProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
