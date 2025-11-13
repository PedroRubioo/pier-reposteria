import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';

// Layout
import LayoutPublico from './publico/layout/LayoutPublico';

// Páginas públicas
import Inicio from './publico/paginas/Inicio';
import Login from './publico/paginas/Login';
import Registro from './publico/paginas/Registro';
import RecuperarContrasena from './publico/paginas/RecuperarContrasena';
import GoogleSuccess from './publico/paginas/GoogleSuccess'; // ← CORREGIDO: GoogleSuccess en lugar de GoogleCallback

// Dashboards
import DashboardCliente from './cliente/paginas/DashboardCliente';
import DashboardEmpleado from './trabajador/paginas/DashboardEmpleado';
import DashboardGerencia from './gerencia/paginas/DashboardGerencia';
import DashboardDireccion from './direccion/paginas/DashboardDireccion';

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
      {/* Rutas públicas con Layout */}
      <Route element={<LayoutPublico />}>
        <Route path="/" element={<Inicio />} />
        <Route path="/login" element={<Login />} />
        <Route path="/registro" element={<Registro />} />
        <Route path="/recuperar-contrasena" element={<RecuperarContrasena />} />
      </Route>

      {/* Ruta de éxito de Google (SIN Layout porque es temporal) */}
      <Route path="/auth/google/success" element={<GoogleSuccess />} /> {/* ← CORREGIDO: GoogleSuccess */}

      {/* Rutas protegidas - Cliente */}
      <Route
        path="/cliente/dashboard"
        element={
          <ProtectedRoute allowedRoles={['cliente']}>
            <DashboardCliente />
          </ProtectedRoute>
        }
      />

      {/* Rutas protegidas - Empleado */}
      <Route
        path="/empleado/dashboard"
        element={
          <ProtectedRoute allowedRoles={['empleado']}>
            <DashboardEmpleado />
          </ProtectedRoute>
        }
      />

      {/* Rutas protegidas - Gerencia */}
      <Route
        path="/gerencia/dashboard"
        element={
          <ProtectedRoute allowedRoles={['gerencia']}>
            <DashboardGerencia />
          </ProtectedRoute>
        }
      />

      {/* Rutas protegidas - Dirección General */}
      <Route
        path="/direccion/dashboard"
        element={
          <ProtectedRoute allowedRoles={['direccion_general']}>
            <DashboardDireccion />
          </ProtectedRoute>
        }
      />

      {/* Ruta 404 */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;