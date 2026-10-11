// hornos y decoracion: personal de producción. Solo usan el módulo de
// comandas (ver Diseno_Modulo_Comandas.md §5.3).
export type UserRole =
  | 'cliente'
  | 'empleado'
  | 'repartidor'
  | 'gerencia'
  | 'direccion_general'
  | 'hornos'
  | 'decoracion';

export interface User {
  id?: number;
  _id?: string;
  nombre: string;
  apellido: string;
  email: string;
  password: string;
  telefono?: string;
  rol: UserRole;
  activo: boolean;
  email_verificado?: boolean;
  emailVerificado?: boolean;
  google_id?: string;
  googleId?: string;
  avatar_url?: string;
  puesto?: string;
  fechaRegistro?: Date;
  created_at?: string;
  ultimo_acceso?: string;
  ultimoAcceso?: Date;
}
export interface AuthResponse {
  success: boolean;
  message: string;
  user?: Omit<User, 'password'>;
  token?: string;
  needsVerification?: boolean;
  email?: string;
  errors?: string[];
  codigoVerificacion?: string; // Solo para desarrollo
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  nombre: string;
  apellido: string;
  email: string;
  password: string;
  telefono: string;
  rol?: UserRole;
}

export interface VerifyEmailData {
  email: string;
  codigo: string;
}

export interface PasswordResetRequest {
  email: string;
}

export interface PasswordResetData {
  email: string;
  codigo: string;
  nuevaPassword: string;
}