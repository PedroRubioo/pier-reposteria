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
}

export interface AuthResponse {
  success: boolean;
  message: string;
  user?: Omit<User, 'password'>;
  token?: string;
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