import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';

// Layouts
import LayoutPublico from './publico/layout/LayoutPublico';
import LayoutCliente from './cliente/layout/LayoutCliente';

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

// Páginas de error
import PaginaNo404 from './components/errores/PaginaNo404';
import PaginaError400 from './components/errores/PaginaError400';
import PaginaError500 from './components/errores/PaginaError500';

// Páginas de Cliente
import DashboardCliente from './cliente/paginas/DashboardCliente';
import ProductosCliente from './cliente/paginas/ProductosCliente';
import DetalleProducto from './cliente/paginas/DetalleProducto';
import Carrito from './cliente/paginas/Carrito';
import Checkout from './cliente/paginas/Checkout';
import MisPedidos from './cliente/paginas/MisPedidos';
import Perfil from './cliente/paginas/Perfil';
import Favoritos from './cliente/paginas/Favoritos';
import Notificaciones from './cliente/paginas/Notificaciones';
import Reembolsos from './cliente/paginas/Reembolsos';
import Resenas from './cliente/paginas/Resenas';

// Dashboards de otros roles
import DashboardEmpleado from './trabajador/paginas/DashboardEmpleado';
import DashboardGerencia from './gerencia/paginas/DashboardGerencia';
import DashboardDireccion from './direccion/paginas/DashboardDireccion';

// Componente WhatsApp flotante
import BotonWhatsApp from './components/compartido/BotonWhatsApp';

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
        <Route path="/cliente/producto/:id" element={<DetalleProducto />} />
        <Route path="/cliente/carrito" element={<Carrito />} />
        <Route path="/cliente/checkout" element={<Checkout />} />
        <Route path="/cliente/pedidos" element={<MisPedidos />} />
        <Route path="/cliente/perfil" element={<Perfil />} />
        <Route path="/cliente/favoritos" element={<Favoritos />} />
        <Route path="/cliente/notificaciones" element={<Notificaciones />} />
        <Route path="/cliente/reembolsos" element={<Reembolsos />} />
        <Route path="/cliente/resenas" element={<Resenas />} />
      </Route>

      {/* ============================================ */}
      {/* RUTAS PROTEGIDAS - EMPLEADO                 */}
      {/* ============================================ */}
      <Route
        path="/empleado/dashboard"
        element={
          <ProtectedRoute allowedRoles={['empleado']}>
            <DashboardEmpleado />
          </ProtectedRoute>
        }
      />

      {/* ============================================ */}
      {/* RUTAS PROTEGIDAS - GERENCIA                 */}
      {/* ============================================ */}
      <Route
        path="/gerencia/dashboard"
        element={
          <ProtectedRoute allowedRoles={['gerencia']}>
            <DashboardGerencia />
          </ProtectedRoute>
        }
      />

      {/* ============================================ */}
      {/* RUTAS PROTEGIDAS - DIRECCIÓN GENERAL        */}
      {/* ============================================ */}
      <Route
        path="/direccion/dashboard"
        element={
          <ProtectedRoute allowedRoles={['direccion_general']}>
            <DashboardDireccion />
          </ProtectedRoute>
        }
      />

      {/* Ruta 404 - Catch all */}
      <Route path="*" element={<PaginaNo404 />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
        {/* Botón WhatsApp flotante global */}
        <BotonWhatsApp 
          telefono="527717750043" 
          mensaje="¡Hola! Me gustaría hacer un pedido en Pier Repostería 🍰"
        />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;