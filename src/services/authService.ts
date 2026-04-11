import type { LoginCredentials, RegisterData, AuthResponse, User, VerifyEmailData } from '../types/user';

// 🔥 CONFIGURACIÓN DINÁMICA: Detecta automáticamente si es local o producción
const BASE_URL = import.meta.env.VITE_API_URL ||
                (window.location.hostname === 'localhost'
                  ? 'http://localhost:5000'
                  : 'https://pier-reposteria-backend.onrender.com');
const API_URL = BASE_URL.endsWith('/api') ? BASE_URL : `${BASE_URL}/api`;

const TOKEN_KEY = 'pierreposteria_token';
const CURRENT_USER_KEY = 'pierreposteria_current_user';

class AuthService {
  // Registrar nuevo usuario
  async register(data: RegisterData): Promise<AuthResponse> {
    try {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (result.success && result.token) {
        localStorage.setItem(TOKEN_KEY, result.token);
        localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(result.user));
      }

      return result;
    } catch (error) {
      console.error('Error en registro:', error);
      return {
        success: false,
        message: 'Error de conexión. Verifica que el servidor esté corriendo.',
      };
    }
  }

  // Verificar email con código
  async verifyEmail(data: VerifyEmailData): Promise<AuthResponse> {
    try {
      const response = await fetch(`${API_URL}/auth/verify-email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (result.success && result.token) {
        localStorage.setItem(TOKEN_KEY, result.token);
        localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(result.user));
      }

      return result;
    } catch (error) {
      console.error('Error en verificación de email:', error);
      return {
        success: false,
        message: 'Error de conexión. Verifica que el servidor esté corriendo.',
      };
    }
  }

  // Reenviar código de verificación
  async resendVerificationCode(email: string): Promise<AuthResponse> {
    try {
      const response = await fetch(`${API_URL}/auth/resend-verification`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      const result = await response.json();
      return result;
    } catch (error) {
      console.error('Error al reenviar código:', error);
      return {
        success: false,
        message: 'Error de conexión.',
      };
    }
  }

  // Iniciar sesión
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(credentials),
      });

      const result = await response.json();

      if (result.success && result.token) {
        localStorage.setItem(TOKEN_KEY, result.token);
        localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(result.user));
      }

      return result;
    } catch (error) {
      console.error('Error en login:', error);
      return {
        success: false,
        message: 'Error de conexión. Verifica que el servidor esté corriendo.',
      };
    }
  }

  // 🔥 Cerrar sesión (llama al backend para invalidar token)
  async logout(): Promise<AuthResponse> {
    try {
      const token = this.getToken();
      
      if (!token) {
        this.clearLocalStorage();
        return {
          success: true,
          message: 'Sesión cerrada'
        };
      }

      console.log('🔐 Enviando logout a:', `${API_URL}/auth/logout`);

      // Llamar al backend para invalidar el token
      const response = await fetch(`${API_URL}/auth/logout`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const result = await response.json();

      // Limpiar localStorage independientemente de la respuesta
      this.clearLocalStorage();

      console.log('✅ Logout exitoso - Token invalidado en backend');

      return result;
      
    } catch (error) {
      console.error('Error en logout:', error);
      // Aunque falle el backend, limpiar localStorage
      this.clearLocalStorage();
      return {
        success: true,
        message: 'Sesión cerrada localmente'
      };
    }
  }

  // Método auxiliar para limpiar localStorage
  private clearLocalStorage(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(CURRENT_USER_KEY);
  }

  // Obtener usuario actual
  getCurrentUser(): Omit<User, 'password'> | null {
    const userStr = localStorage.getItem(CURRENT_USER_KEY);
    return userStr ? JSON.parse(userStr) : null;
  }

  // Verificar si está autenticado
  isAuthenticated(): boolean {
    return !!localStorage.getItem(TOKEN_KEY);
  }

  // Obtener token
  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  // Recuperar contraseña (enviar código)
  async requestPasswordReset(email: string): Promise<AuthResponse> {
    try {
      const response = await fetch(`${API_URL}/auth/request-password-reset`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      const result = await response.json();
      return result;
    } catch (error) {
      console.error('Error en recuperación:', error);
      return {
        success: false,
        message: 'Error de conexión',
      };
    }
  }

  // Restablecer contraseña
  async resetPassword(email: string, codigo: string, nuevaPassword: string): Promise<AuthResponse> {
    try {
      const response = await fetch(`${API_URL}/auth/reset-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, codigo, nuevaPassword }),
      });

      const result = await response.json();
      return result;
    } catch (error) {
      console.error('Error al restablecer contraseña:', error);
      return {
        success: false,
        message: 'Error de conexión',
      };
    }
  }

  // Obtener perfil del usuario desde el servidor
  async getProfile(): Promise<AuthResponse> {
    try {
      const token = this.getToken();
      
      if (!token) {
        return {
          success: false,
          message: 'No hay token de autenticación',
        };
      }

      const response = await fetch(`${API_URL}/auth/profile`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const result = await response.json();

      if (result.success && result.user) {
        localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(result.user));
      }

      return result;
    } catch (error) {
      console.error('Error obteniendo perfil:', error);
      return {
        success: false,
        message: 'Error de conexión',
      };
    }
  }
}

export default new AuthService();