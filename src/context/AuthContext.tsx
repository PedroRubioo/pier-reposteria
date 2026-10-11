import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { ReactNode } from 'react';
import type { User, RegisterData } from '../types/user';
import authService from '../services/authService';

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
        const user = JSON.parse(userData);
        setUser(user);
      }
    } catch (error) {
      console.error('Error checking auth:', error);
      logout();
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    try {
      const response = await authService.login({ email, password });
      
      if (response.success && response.user && response.token) {
        setUser(response.user);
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
  }, []);

  // 🔥 ACTUALIZADO: Logout ahora es async y llama al backend
  const logout = async () => {
    try {
      // Llamar al backend para invalidar el token
      await authService.logout();
      
      // Actualizar estado local
      setUser(null);
      
      console.log('✅ Logout exitoso');
    } catch (error) {
      console.error('Error en logout:', error);
      // Aunque falle, limpiar el estado local
      setUser(null);
    }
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