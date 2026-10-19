import { useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ErrorApi, leerToken } from '../api/http';
import { useRecurso } from '../api/useRecurso';
import { EncabezadoPagina } from '../componentes/EncabezadoPagina';
import { Esqueleto } from '../componentes/Esqueleto';
import { EstadoError } from '../componentes/EstadoError';
import { CONTENEDOR } from '../layout/contenedor';
import { Aparecer } from '../movimiento/Aparecer';
import { BotonMovimiento } from '../movimiento/BotonMovimiento';
import { TARJETA, TITULO_SECCION } from '../movimiento/clases';
import { obtenerPerfil } from '../perfil/api';
import type { UsuarioActualizado } from '../perfil/api';
import { DatosPersonales } from '../perfil/DatosPersonales';
import { FormularioContrasena } from '../perfil/FormularioContrasena';
import { FotoPerfil } from '../perfil/FotoPerfil';
import { TarjetaAlexa } from '../perfil/TarjetaAlexa';
import { mesYAnio } from '../utilidades/texto';

// Mi perfil (Diseno_Panel_Cliente.md §4.12): foto, datos, contraseña,
// Alexa y cerrar sesión, con los datos de la propia cuenta
// (GET /api/usuarios/:id). Al guardar, la sesión se actualiza con
// iniciarSesion: el encabezado y el menú cambian al instante.

function EsqueletoPerfil() {
  return (
    <div aria-busy="true" className="grid gap-4 sm:gap-6 lg:grid-cols-2 lg:items-start">
      <p className="sr-only">Cargando tu perfil</p>
      {[0, 1].map((columna) => (
        <div key={columna} className="grid gap-4 sm:gap-6">
          <div className={`${TARJETA} space-y-4 p-5 sm:p-6`}>
            <Esqueleto className="h-6 w-32 rounded" />
            <div className="flex items-center gap-4">
              <Esqueleto className="h-24 w-24 shrink-0 rounded-full" />
              <div className="flex-1 space-y-2">
                <Esqueleto className="h-4 w-2/3 rounded" />
                <Esqueleto className="h-3 w-1/2 rounded" />
              </div>
            </div>
          </div>
          <div className={`${TARJETA} space-y-3 p-5 sm:p-6`}>
            <Esqueleto className="h-6 w-28 rounded" />
            <Esqueleto className="h-4 w-full rounded" />
            <Esqueleto className="h-4 w-4/5 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

const Perfil = () => {
  const { user, iniciarSesion, logout } = useAuth();
  const navigate = useNavigate();
  const idSesion = useId();
  const idUsuario = user?.id ?? null;
  const [saliendo, setSaliendo] = useState(false);

  const { datos, error, cargando, recargar, actualizar } = useRecurso(
    (signal) =>
      idUsuario === null
        ? Promise.reject(new ErrorApi('No encontramos tu cuenta. Vuelve a iniciar sesión.', 0, {}))
        : obtenerPerfil(idUsuario, signal),
    [idUsuario],
  );

  // Lo guardado pasa a la página y a la sesión (encabezado y menú)
  const alGuardar = (actualizado: UsuarioActualizado) => {
    actualizar((previo) => ({
      ...previo,
      nombre: actualizado.nombre,
      apellido: actualizado.apellido,
      telefono: actualizado.telefono,
      avatar_url: actualizado.avatar_url,
    }));
    const token = leerToken();
    if (user && token) {
      iniciarSesion(token, {
        ...user,
        nombre: actualizado.nombre,
        apellido: actualizado.apellido,
        telefono: actualizado.telefono ?? undefined,
        avatar_url: actualizado.avatar_url ?? undefined,
      });
    }
  };

  const cerrarSesion = async () => {
    setSaliendo(true);
    await logout();
    navigate('/');
  };

  let detalle;
  if (datos) detalle = `Cliente desde ${mesYAnio(datos.created_at)}`;
  else if (cargando) detalle = <Esqueleto className="h-[22px] w-56 rounded" />;

  let contenido;
  if (datos === null && cargando) {
    contenido = <EsqueletoPerfil />;
  } else if (datos === null) {
    contenido = (
      <EstadoError
        titulo="No pudimos cargar tu perfil"
        mensaje={error ?? 'Revisa tu conexión y vuelve a intentarlo.'}
        onReintentar={recargar}
      />
    );
  } else {
    contenido = (
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2 lg:items-start">
        <div className="grid gap-4 sm:gap-6">
          <FotoPerfil usuario={datos} alGuardar={alGuardar} />
          <DatosPersonales usuario={datos} alGuardar={alGuardar} retraso={0.05} />
        </div>
        <div className="grid gap-4 sm:gap-6">
          <FormularioContrasena correo={datos.email} conGoogle={Boolean(datos.google_id)} retraso={0.1} />
          <TarjetaAlexa retraso={0.15} />
          <Aparecer como="section" retraso={0.2} aria-labelledby={idSesion} className={`${TARJETA} p-5 sm:p-6`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 id={idSesion} className={TITULO_SECCION}>
                  Sesión
                </h2>
                <p className="mt-1 text-[14px] text-gray-600">Cierra la sesión en este dispositivo.</p>
              </div>
              <BotonMovimiento variante="secundario" cargando={saliendo} onClick={() => void cerrarSesion()}>
                Cerrar sesión
              </BotonMovimiento>
            </div>
          </Aparecer>
        </div>
      </div>
    );
  }

  return (
    <div className={`${CONTENEDOR} py-6 sm:py-8`}>
      <div className="mx-auto max-w-5xl">
        <EncabezadoPagina titulo="Mi perfil" detalle={detalle} />
        {contenido}
      </div>
    </div>
  );
};

export default Perfil;
