import { useCallback, useEffect, useId, useState, type FormEvent } from 'react';
import { Check, Copy, Mic, Pencil, RefreshCw } from 'lucide-react';
import EncabezadoPagina from '../../components/admin/EncabezadoPagina';
import Boton from '../../components/admin/Boton';
import Aviso from '../../components/admin/Aviso';
import Dialogo from '../../components/admin/Dialogo';
import { formatoTiempo, useCodigoAlexa } from '../../hooks/useCodigoAlexa';
import { useAuth } from '../../context/AuthContext';
import { decodificarSanitizado, etiquetaRol } from '../../utils/etiquetasAuditoria';
import { telefonoEditable, telefonoLegible } from '../../utils/telefono';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const getHeaders = (): Record<string, string> => ({
  'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}`,
  'Content-Type': 'application/json',
});

// Fila de GET /api/usuarios/:id (solo los campos que se muestran)
interface DatosCuenta {
  id: number;
  nombre: string;
  apellido: string;
  email: string;
  telefono: string | null;
  rol: string;
  puesto: string | null;
  created_at: string;
}

interface RespuestaCuenta {
  success: boolean;
  message?: string;
  usuario?: DatosCuenta;
}

// PUT /api/usuarios/perfil/actualizar devuelve la fila actualizada como `user`
interface RespuestaPerfil {
  success: boolean;
  message?: string;
  user?: { nombre: string; apellido: string; telefono: string | null };
}

interface FormularioCuenta {
  nombre: string;
  apellido: string;
  telefono: string;
}

/** Mensaje para la persona: el del servidor o uno de conexión (fetch falla con TypeError en inglés) */
const textoError = (e: unknown): string =>
  e instanceof Error && !(e instanceof TypeError) && e.message
    ? e.message
    : 'No se pudo conectar con el servidor. Revisa tu conexión e intenta de nuevo.';

const fechaLarga = (iso: string) =>
  new Date(iso).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });

const Dato = ({ etiqueta, valor, vacio }: { etiqueta: string; valor: string | null; vacio?: string }) => (
  <div className="min-w-0">
    <dt className="text-xs text-stone-500">{etiqueta}</dt>
    <dd className={`mt-0.5 break-words text-sm ${valor ? 'text-stone-900' : 'text-stone-400'}`}>{valor || vacio}</dd>
  </div>
);

// "Vincular con Alexa" con el estilo del panel (la misma lógica que la
// sección del sitio, components/VincularAlexa, que no puede usar estas piezas)
const SeccionAlexa = () => {
  const { codigo, segundos, generando, error, copiado, generar, copiar } = useCodigoAlexa();
  const idTitulo = useId();

  return (
    <section aria-labelledby={idTitulo} className="tarjeta-admin p-5 sm:p-6">
      <h2 id={idTitulo} className="text-[15px] font-semibold text-stone-900">Vincular con Alexa</h2>
      <p className="mt-1 text-sm text-stone-700">
        Genera un código de un solo uso (vence en 5 minutos) y dile a tu Alexa
        «Alexa, abre pier asistente» y luego «vincula mi cuenta con el código…».
      </p>

      {error && <Aviso tono="error" className="mt-4">{error}</Aviso>}

      <div aria-live="polite">
        {codigo ? (
          <div className="mt-4 rounded-lg border border-stone-200 bg-stone-50 p-4">
            <p className="text-xs font-medium text-stone-500">Tu código de vinculación</p>
            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-2">
              <p className="text-3xl font-semibold tabular-nums tracking-[0.25em] text-stone-900">{codigo}</p>
              <Boton variante="secundario" icono={copiado ? Check : Copy} onClick={copiar}>
                {copiado ? 'Copiado' : 'Copiar'}
              </Boton>
            </div>
            <p className="mt-3 text-sm text-stone-600">
              Vence en <span className="font-medium tabular-nums text-stone-900">{formatoTiempo(segundos)}</span> · un solo uso
            </p>
            <p className="mt-1 text-sm text-stone-600">Dile: «vincula mi cuenta con el código {codigo.split('').join(' ')}»</p>
          </div>
        ) : (
          <Boton icono={Mic} cargando={generando} onClick={generar} className="mt-4">
            {generando ? 'Generando…' : 'Generar código de vinculación'}
          </Boton>
        )}
      </div>

      <p className="mt-4 text-xs text-stone-500">
        Para desvincular, dile a tu Alexa «cierra sesión»: tu cuenta se desconecta de ese dispositivo al instante.
      </p>
    </section>
  );
};

// Mi cuenta (contrato §2): los datos de la persona que inició sesión, con la
// opción de corregir nombre y teléfono, y la vinculación con Alexa.
const MiCuenta = () => {
  const { user, iniciarSesion } = useAuth();
  const idUsuario = user?.id;
  const [datos, setDatos] = useState<DatosCuenta | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editando, setEditando] = useState(false);
  const [form, setForm] = useState<FormularioCuenta>({ nombre: '', apellido: '', telefono: '' });
  const [errorForm, setErrorForm] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  // Contador para el toast: cada guardado lo vuelve a montar (y reinicia su tiempo)
  const [avisoGuardado, setAvisoGuardado] = useState(0);
  const idTitulo = useId();
  const idForm = useId();

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      if (!idUsuario) throw new Error('No encontramos tu sesión. Vuelve a iniciar sesión.');
      const res = await fetch(`${API_URL}/api/usuarios/${idUsuario}`, { headers: getHeaders() });
      let data: RespuestaCuenta | null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }
      if (!res.ok || !data?.success || !data.usuario) throw new Error(data?.message || 'No se pudieron cargar tus datos.');
      setDatos(data.usuario);
    } catch (e) {
      setError(textoError(e));
    } finally {
      setCargando(false);
    }
  }, [idUsuario]);

  useEffect(() => { cargar(); }, [cargar]);

  const abrirEdicion = () => {
    if (!datos) return;
    setForm({
      nombre: decodificarSanitizado(datos.nombre),
      apellido: decodificarSanitizado(datos.apellido),
      telefono: telefonoEditable(datos.telefono),
    });
    setErrorForm(null);
    setEditando(true);
  };

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    const nombre = form.nombre.trim();
    const apellido = form.apellido.trim();
    const telefono = form.telefono.replace(/\D/g, '');
    if (nombre.length < 2 || apellido.length < 2) {
      setErrorForm('Escribe tu nombre y tu apellido.');
      return;
    }
    if (telefono && telefono.length !== 10) {
      setErrorForm('El teléfono debe tener 10 dígitos (o déjalo vacío).');
      return;
    }
    setGuardando(true);
    setErrorForm(null);
    try {
      const res = await fetch(`${API_URL}/api/usuarios/perfil/actualizar`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ nombre, apellido, telefono }),
      });
      let data: RespuestaPerfil | null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }
      if (!res.ok || !data?.success || !data.user) throw new Error(data?.message || 'No se pudieron guardar tus datos.');
      const guardado = data.user;
      setDatos(previo => (previo ? { ...previo, nombre: guardado.nombre, apellido: guardado.apellido, telefono: guardado.telefono } : previo));
      // El encabezado del panel toma el nombre de la sesión: se actualiza ahí también
      const token = localStorage.getItem('pierreposteria_token');
      if (user && token) {
        iniciarSesion(token, { ...user, nombre: guardado.nombre, apellido: guardado.apellido, telefono: guardado.telefono ?? undefined });
      }
      setEditando(false);
      setAvisoGuardado(n => n + 1);
    } catch (err) {
      setErrorForm(textoError(err));
    } finally {
      setGuardando(false);
    }
  };

  const claseCampo =
    'h-9 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-acento focus:outline-none focus:ring-1 focus:ring-acento';

  return (
    <div className="space-y-6">
      <EncabezadoPagina titulo="Mi cuenta" subtitulo="Tus datos y la vinculación con Alexa." />

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section aria-labelledby={idTitulo} className="tarjeta-admin">
          <div className="flex items-center justify-between gap-3 border-b border-stone-200 px-5 py-4 sm:px-6">
            <h2 id={idTitulo} className="text-[15px] font-semibold text-stone-900">Tus datos</h2>
            <Boton variante="secundario" icono={Pencil} onClick={abrirEdicion} disabled={!datos}>
              Editar
            </Boton>
          </div>

          {cargando ? (
            <p role="status" className="px-5 py-10 text-center text-sm text-stone-500 sm:px-6">Cargando tus datos…</p>
          ) : error ? (
            <div className="p-5 sm:p-6">
              <Aviso
                tono="error"
                titulo="No pudimos cargar tus datos"
                accion={<Boton variante="secundario" icono={RefreshCw} onClick={() => cargar()}>Reintentar</Boton>}
              >
                {error}
              </Aviso>
            </div>
          ) : datos && (
            <dl className="grid gap-x-6 gap-y-4 px-5 py-5 sm:grid-cols-2 sm:px-6">
              <Dato etiqueta="Nombre" valor={decodificarSanitizado(`${datos.nombre} ${datos.apellido}`)} />
              <Dato etiqueta="Correo" valor={datos.email} />
              <Dato etiqueta="Teléfono" valor={telefonoLegible(datos.telefono)} vacio="Sin teléfono" />
              <Dato etiqueta="Rol" valor={datos.rol === 'direccion_general' ? 'Dirección general' : etiquetaRol(datos.rol)} />
              <Dato etiqueta="Puesto" valor={datos.puesto ? decodificarSanitizado(datos.puesto) : null} vacio="Sin puesto" />
              <Dato etiqueta="Cuenta creada" valor={fechaLarga(datos.created_at)} />
            </dl>
          )}
        </section>

        <SeccionAlexa />
      </div>

      <Dialogo
        abierto={editando}
        alCerrar={() => setEditando(false)}
        titulo="Editar tus datos"
        descripcion="El correo no cambia: es con el que inicias sesión."
        bloqueado={guardando}
        pie={
          <>
            <Boton variante="secundario" onClick={() => setEditando(false)} disabled={guardando}>Cancelar</Boton>
            <Boton type="submit" form={idForm} cargando={guardando}>Guardar</Boton>
          </>
        }
      >
        <form id={idForm} onSubmit={guardar} noValidate className="space-y-4">
          {errorForm && <Aviso tono="error">{errorForm}</Aviso>}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={`${idForm}-nombre`} className="mb-1 block text-sm font-medium text-stone-700">Nombre</label>
              <input
                id={`${idForm}-nombre`}
                type="text"
                autoComplete="given-name"
                maxLength={50}
                value={form.nombre}
                onChange={(e) => setForm(f => ({ ...f, nombre: e.target.value }))}
                className={claseCampo}
              />
            </div>
            <div>
              <label htmlFor={`${idForm}-apellido`} className="mb-1 block text-sm font-medium text-stone-700">Apellido</label>
              <input
                id={`${idForm}-apellido`}
                type="text"
                autoComplete="family-name"
                maxLength={50}
                value={form.apellido}
                onChange={(e) => setForm(f => ({ ...f, apellido: e.target.value }))}
                className={claseCampo}
              />
            </div>
          </div>
          <div>
            <label htmlFor={`${idForm}-telefono`} className="mb-1 block text-sm font-medium text-stone-700">Teléfono</label>
            <input
              id={`${idForm}-telefono`}
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              maxLength={14}
              placeholder="10 dígitos"
              value={form.telefono}
              onChange={(e) => setForm(f => ({ ...f, telefono: e.target.value }))}
              className={claseCampo}
            />
          </div>
        </form>
      </Dialogo>

      {avisoGuardado > 0 && (
        <Aviso key={avisoGuardado} tono="exito" flotante autoCerrarMs={4000} alCerrar={() => setAvisoGuardado(0)}>
          Tus datos se guardaron.
        </Aviso>
      )}
    </div>
  );
};

export default MiCuenta;
