import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import { MotionConfig } from 'motion/react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { TemaProvider } from './temas/TemaProvider';

// Layouts
import LayoutPublico from './publico/layout/LayoutPublico';
import LayoutCliente from './cliente/layout/LayoutCliente';
import LayoutEmpleado from './Empleado/layout/LayoutEmpleado';
import LayoutGerencia from './gerencia/layout/LayoutGerencia';

// Páginas públicas
import Inicio from './publico/paginas/Inicio';
import Login from './publico/paginas/Login';
import Registro from './publico/paginas/Registro';
import RecuperarContrasena from './publico/paginas/RecuperarContrasena';
import GoogleSuccess from './publico/paginas/GoogleSuccess';
import Productos from './publico/paginas/Productos';
import Nosotros from './publico/paginas/Nosotros';
import Contacto from './publico/paginas/Contacto';
import FAQ from './publico/paginas/FAQ';
import Legales from './publico/paginas/Legales';
import Conocenos from './publico/paginas/Conocenos';
import DetalleProductoPublico from './publico/paginas/DetalleProductoPublico';

// Páginas de error
import PaginaNo404 from './components/errores/PaginaNo404';
import PaginaError400 from './components/errores/PaginaError400';
import PaginaError500 from './components/errores/PaginaError500';

// Páginas de Cliente
import DashboardCliente from './cliente/paginas/DashboardCliente';
import ProductosCliente from './cliente/paginas/ProductosCliente';
import DetalleProductoCliente from './cliente/paginas/DetalleProductoCliente';
import Carrito from './cliente/paginas/Carrito';
import Checkout from './cliente/paginas/Checkout';
import MisPedidos from './cliente/paginas/MisPedidos';
import Perfil from './cliente/paginas/Perfil';
import Favoritos from './cliente/paginas/Favoritos';
import Notificaciones from './cliente/paginas/Notificaciones';
import Reembolsos from './cliente/paginas/Reembolsos';
import Resenas from './cliente/paginas/Resenas';
import Quejas from './cliente/paginas/Quejas';

// Páginas de Empleado
import DashboardEmpleado from './Empleado/paginas/DashboardEmpleado';
import GestionCategorias from './Empleado/paginas/GestionCategorias';
import GestionProductos from './Empleado/paginas/GestionProductos';
import GestionPromociones from './Empleado/paginas/GestionPromociones';
import GestionPedidos from './Empleado/paginas/GestionPedidos';
import GestionPagos from './Empleado/paginas/GestionPagos';
import GestionReembolsos from './Empleado/paginas/GestionReembolsos';
import GestionQuejas from './Empleado/paginas/GestionQuejas';
import GestionResenas from './Empleado/paginas/GestionResenas';
import ReportesOperativos from './Empleado/paginas/ReportesOperativos';
import NotificacionesEmpleado from './Empleado/paginas/NotificacionesEmpleado';

// Páginas de Repartidor
import LayoutRepartidor from './repartidor/layout/LayoutRepartidor';
import MisEntregas from './repartidor/paginas/MisEntregas';
import PerfilRepartidor from './repartidor/paginas/PerfilRepartidor';

// Páginas de Gerencia
import DashboardGerencia from './gerencia/paginas/DashboardGerencia';
import GestionUsuarios from './gerencia/paginas/GestionUsuarios';
import SupervisionOperaciones from './gerencia/paginas/SupervisionOperaciones';
import ReportesGerenciales from './gerencia/paginas/ReportesGerenciales';
import SorteosRifas from './gerencia/paginas/SorteosRifas';
import SimuladorProduccion from './gerencia/paginas/SimuladorProduccion';

// Páginas de Dirección General
import DashboardDireccion from './direccion/paginas/DashboardDireccion';
import GestionUsuariosRoles from './direccion/paginas/GestionUsuariosRoles';
import Configuracion from './direccion/paginas/Configuracion';
import ZonasEnvio from './direccion/paginas/ZonasEnvio';
import Integraciones from './direccion/paginas/Integraciones';
import ReportesAuditoria from './direccion/paginas/ReportesAuditoria';
import LayoutDireccion from './direccion/layout/LayoutDireccion';
import Backups from './direccion/paginas/Backups';
import SeguridadBD from './direccion/paginas/SeguridadBD';
import MonitoreoBD from './direccion/paginas/MonitoreoBD';
import MineriaDatos from './direccion/paginas/MineriaDatos';
import ActividadEquipo from './direccion/paginas/ActividadEquipo';
import GaleriaLocal from './direccion/paginas/GaleriaLocal';
import PrediccionDemanda from './direccion/paginas/PrediccionDemanda';
import DemandaNoAtendida from './direccion/paginas/DemandaNoAtendida';
// Componente WhatsApp flotante (se usa dentro de LayoutPublico y LayoutCliente)

// Componente para rutas protegidas
function ProtectedRoute({ children, allowedRoles }: { children: ReactNode; allowedRoles?: string[] }) {
  const { isAuthenticated, user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pier-verde"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && user && !allowedRoles.includes(user.rol)) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Routes>
      {/* ============================================ */}
      {/* RUTAS PÚBLICAS CON LAYOUT PÚBLICO           */}
      {/* ============================================ */}
      <Route element={<LayoutPublico />}>
        <Route path="/" element={<Inicio />} />
        <Route path="/login" element={<Login />} />
        <Route path="/registro" element={<Registro />} />
        <Route path="/recuperar-contrasena" element={<RecuperarContrasena />} />
        <Route path="/productos" element={<Productos />} />
        <Route path="/nosotros" element={<Nosotros />} />
        <Route path="/contacto" element={<Contacto />} />
        <Route path="/preguntas-frecuentes" element={<FAQ />} />
        <Route path="/legales" element={<Legales />} />
        <Route path="/conocenos" element={<Conocenos />} />
        <Route path="/producto/:id" element={<DetalleProductoPublico />} />
      </Route>

      {/* Ruta de éxito de Google (SIN Layout porque es temporal) */}
      <Route path="/auth/google/success" element={<GoogleSuccess />} />

      {/* Páginas de error */}
      <Route path="/error-400" element={<PaginaError400 />} />
      <Route path="/error-500" element={<PaginaError500 />} />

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
        <Route path="/empleado/dashboard" element={<DashboardEmpleado />} />
        <Route path="/empleado/categorias" element={<GestionCategorias />} />
        <Route path="/empleado/productos" element={<GestionProductos />} />
        <Route path="/empleado/promociones" element={<GestionPromociones />} />
        <Route path="/empleado/pedidos" element={<GestionPedidos />} />
        <Route path="/empleado/pagos" element={<GestionPagos />} />
        <Route path="/empleado/reembolsos" element={<GestionReembolsos />} />
        <Route path="/empleado/quejas" element={<GestionQuejas />} />
        <Route path="/empleado/resenas" element={<GestionResenas />} />
        <Route path="/empleado/reportes" element={<ReportesOperativos />} />
        <Route path="/empleado/notificaciones" element={<NotificacionesEmpleado />} />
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
        <Route path="/gerencia/dashboard" element={<DashboardGerencia />} />
        <Route path="/gerencia/usuarios" element={<GestionUsuarios />} />
        <Route path="/gerencia/supervision" element={<SupervisionOperaciones />} />
        <Route path="/gerencia/reportes" element={<ReportesGerenciales />} />
        {/* Sorteos pasó a Dirección General */}
        <Route path="/gerencia/sorteos" element={<Navigate to="/direccion/sorteos" replace />} />
        <Route path="/gerencia/prediccion" element={<SimuladorProduccion />} />
        {/* Módulos operativos heredados del empleado (mismos componentes,
            el backend ya autoriza al rol gerencia) */}
        <Route path="/gerencia/pedidos" element={<GestionPedidos />} />
        <Route path="/gerencia/productos" element={<GestionProductos />} />
        <Route path="/gerencia/promociones" element={<GestionPromociones />} />
        <Route path="/gerencia/reembolsos" element={<GestionReembolsos />} />
        <Route path="/gerencia/quejas" element={<GestionQuejas />} />
        <Route path="/gerencia/resenas" element={<GestionResenas />} />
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
        <Route path="/direccion/dashboard" element={<DashboardDireccion />} />
        <Route path="/direccion/usuarios" element={<GestionUsuariosRoles />} />
        <Route path="/direccion/configuracion" element={<Configuracion />} />
        <Route path="/direccion/zonas-envio" element={<ZonasEnvio />} />
        <Route path="/direccion/integraciones" element={<Integraciones />} />
        <Route path="/direccion/reportes" element={<ReportesAuditoria />} />
        <Route path="/direccion/backups" element={<Backups />} />
        <Route path="/direccion/seguridad-bd" element={<SeguridadBD />} />
        <Route path="/direccion/monitoreo" element={<MonitoreoBD />} />
        <Route path="/direccion/mineria" element={<MineriaDatos />} />
        <Route path="/direccion/actividad" element={<ActividadEquipo />} />
        <Route path="/direccion/demanda" element={<PrediccionDemanda />} />
        <Route path="/direccion/demanda-no-atendida" element={<DemandaNoAtendida />} />
        <Route path="/direccion/galeria" element={<GaleriaLocal />} />
        {/* Rutas reubicadas: se conservan como redirecciones */}
        <Route path="/direccion/sorteos" element={<SorteosRifas />} />
        <Route path="/direccion/simulador" element={<Navigate to="/gerencia/prediccion" replace />} />
        <Route path="/direccion/personalizacion" element={<Navigate to="/direccion/configuracion" replace />} />
        <Route path="/direccion/contenido" element={<Navigate to="/direccion/configuracion" replace />} />
      </Route>

      {/* Ruta 404 - Catch all */}
      <Route path="*" element={<PaginaNo404 />} />
    </Routes>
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
            <AppRoutes />
          </MotionConfig>
        </TemaProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;