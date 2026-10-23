import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { ReactNode } from 'react';
import type { User, RegisterData } from '../types/user';
import authService from '../services/authService';
// Datos guardados sin conexión: la caché privada es de quien tiene la sesión
// y se borra al cerrar sesión, al arrancar sin sesión y al entrar otra persona
import { avisarSesion, enviarPendientesAntesDeSalir, limpiarDatosPrivados, precargarDatosDelRol } from '../pwa/sesion';

interface AuthContextType {
  user: Omit<User, 'password'> | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; message?: string; needsVerification?: boolean }>;
  register: (data: RegisterData) => Promise<{ success: boolean; message?: string }>;
  logout: () => Promise<void>; // 🔥 CAMBIO: Ahora es async
  /** Guarda una sesión obtenida fuera de login() (Google, verificación de correo) */
  iniciarSesion: (token: string, datos: Omit<User, 'password'>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Lo más que espera el cierre de sesión al servidor. Si no responde (Render
// dormido o señal sin datos), la sesión del dispositivo ya se borró
// (authService.logout) y el aviso sigue en segundo plano: cuando llegue,
// el servidor pone el token en la lista negra
const ESPERA_MAXIMA_LOGOUT = 5000;

const esperar = (ms: number) =>
  new Promise<void>((resolver) => {
    window.setTimeout(resolver, ms);
  });

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<Omit<User, 'password'> | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Verificar autenticación al cargar
  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = () => {
    try {
      const token = localStorage.getItem('pierreposteria_token');
      const userData = localStorage.getItem('pierreposteria_current_user');
      
      if (token && userData) {
        const user = JSON.parse(userData) as Omit<User, 'password'>;
        setUser(user);
        void avisarSesion(user);
      } else {
        // Sin sesión (o vencida: cerrarSesionVencida recarga sin ella) no
        // queda nada privado de nadie en el dispositivo
        void limpiarDatosPrivados();
      }
    } catch (error) {
      console.error('Error checking auth:', error);
      void logout();
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    try {
      const response = await authService.login({ email, password });
      
      if (response.success && response.user && response.token) {
        const usuario = response.user;
        setUser(usuario);
        void avisarSesion(usuario).then(() => precargarDatosDelRol(usuario.rol));
        return { success: true };
      } else {
        return {
          success: false,
          message: response.message || 'Error en el login',
          needsVerification: response.needsVerification,
        };
      }
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Error de conexión'
      };
    }
  };

  const register = async (data: RegisterData) => {
    try {
      const response = await authService.register(data);
      
      if (response.success && response.user) {
        // Para registro, no hacemos login automático a menos que incluya verificación
        return { success: true };
      } else {
        return {
          success: false,
          message: response.message || 'Error en el registro'
        };
      }
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Error de conexión'
      };
    }
  };

  // El contexto solo lee localStorage al montarse. Las páginas que reciben
  // la sesión por otra vía (retorno de Google, verificación de correo) deben
  // pasar por aquí: si solo escribieran en localStorage, el contexto seguiría
  // sin usuario y las rutas protegidas las mandarían de vuelta a /login.
  const iniciarSesion = useCallback((token: string, datos: Omit<User, 'password'>) => {
    localStorage.setItem('pierreposteria_token', token);
    localStorage.setItem('pierreposteria_current_user', JSON.stringify(datos));
    setUser(datos);
    void avisarSesion(datos).then(() => precargarDatosDelRol(datos.rol));
  }, []);

  // Cierre de sesión (Diseno_PWA.md §3.1). El orden importa:
  //  1. Los cambios pendientes de la cola salen ANTES del logout, porque
  //     usan el token y el logout lo pone en la lista negra.
  //  2. POST /api/auth/logout (borra la sesión local antes de enviarlo y no
  //     se espera más de ESPERA_MAXIMA_LOGOUT: con el servidor sin responder,
  //     «Salir sin enviarlos» debe cerrar la sesión de todos modos).
  //  3. Se borran los datos guardados de la persona y la insignia, y el SW
  //     descarta lo que no salió de la cola.
  //  4. Recién entonces la app queda sin usuario.
  const logout = async () => {
    try {
      await enviarPendientesAntesDeSalir();
    } catch (error) {
      console.error('No se pudieron enviar los cambios pendientes:', error);
    }
    try {
      await Promise.race([authService.logout(), esperar(ESPERA_MAXIMA_LOGOUT)]);
    } catch (error) {
      console.error('Error en logout:', error);
    }
    await limpiarDatosPrivados();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        register,
        logout,
        iniciarSesion
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// El hook convive con el Provider a propósito: separarlo rompería ~30 imports
// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth debe ser usado dentro de un AuthProvider');
  }
  return context;
};