export type UserRole = 'cliente' | 'empleado' | 'gerencia' | 'direccion_general';

export interface User {
  _id?: string;
  nombre: string;
  apellido: string;
  email: string;
  password: string;
  telefono: string;
  rol: UserRole;
  activo: boolean;
  fechaRegistro: Date;
  ultimoAcceso?: Date;
  emailVerificado?: boolean;
  googleId?: string;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  user?: Omit<User, 'password'>;
  token?: string;
  needsVerification?: boolean;
  email?: string;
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