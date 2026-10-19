import { pedirApi } from '../api/http';

// Datos de Mi perfil (Diseno_Panel_Cliente.md §4.12 y §5.11): la propia
// cuenta (GET /api/usuarios/:id ya la permite) y su actualización. La
// contraseña tiene su propio endpoint (PUT /api/usuarios/perfil/contrasena).

/** Lo que usa Mi perfil de GET /api/usuarios/:id */
export interface UsuarioPerfil {
  id: number;
  nombre: string;
  apellido: string;
  email: string;
  telefono: string | null;
  avatar_url: string | null;
  /** No nulo si la cuenta se creó o se vinculó con Google */
  google_id: string | null;
  created_at: string;
}

/** `user` de PUT /api/usuarios/perfil/actualizar */
export interface UsuarioActualizado {
  id: number;
  nombre: string;
  apellido: string;
  email: string;
  telefono: string | null;
  avatar_url: string | null;
  rol: string;
}

/**
 * Solo lo que cambió. telefono '' lo borra; avatar_url null quita la foto
 * (una foto nueva debe venir de subirImagen: el servidor solo acepta URLs de
 * su cuenta de Cloudinary).
 */
export interface CambiosPerfil {
  nombre?: string;
  apellido?: string;
  telefono?: string;
  avatar_url?: string | null;
}

export async function obtenerPerfil(id: number, signal: AbortSignal): Promise<UsuarioPerfil> {
  const { usuario } = await pedirApi<{ success: true; usuario: UsuarioPerfil }>(`/api/usuarios/${id}`, { signal });
  return usuario;
}

export async function actualizarPerfil(cambios: CambiosPerfil): Promise<UsuarioActualizado> {
  const { user } = await pedirApi<{ success: true; user: UsuarioActualizado }>('/api/usuarios/perfil/actualizar', {
    metodo: 'PUT',
    cuerpo: cambios,
  });
  return user;
}

export async function cambiarContrasena(actual: string, nueva: string): Promise<void> {
  await pedirApi<{ success: true; message: string }>('/api/usuarios/perfil/contrasena', {
    metodo: 'PUT',
    cuerpo: { actual, nueva },
  });
}
