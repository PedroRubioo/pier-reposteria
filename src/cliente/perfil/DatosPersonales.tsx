import { useEffect, useId, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { mensajeError } from '../api/http';
import { useAvisos } from '../componentes/Avisos';
import { Aparecer } from '../movimiento/Aparecer';
import { BotonMovimiento } from '../movimiento/BotonMovimiento';
import { CAMPO, CAMPO_ERROR, ERROR_CAMPO, ETIQUETA_CAMPO, TARJETA, TITULO_SECCION } from '../movimiento/clases';
import { CURVA, DURACION } from '../movimiento/tokens';
import { legible } from '../utilidades/texto';
import { telefonoEditable, telefonoLegible } from '../../utils/telefono';
import { actualizarPerfil } from './api';
import type { CambiosPerfil, UsuarioActualizado, UsuarioPerfil } from './api';

// «Tus datos» de Mi perfil (Diseno_Panel_Cliente.md §4.12 y §5.11): nombre,
// apellido, correo (solo lectura) y teléfono. Ver y editar cruzan con
// opacidad; «Guardar» termina con palomita. Se manda solo lo que cambió (el
// servidor solo valida lo que cambia) y un teléfono borrado va como ''.
// El relleno 0000000000 de las cuentas de Google se muestra vacío.

type Campo = 'nombre' | 'apellido' | 'telefono';
type Errores = Partial<Record<Campo, string>>;

const MAX_NOMBRE = 60;
/** La regla del servidor: letras (con acentos), apóstrofo (también el tipográfico del teléfono), espacio, punto y guion */
const NOMBRE_VALIDO = /^[\p{L}\p{M}'’ .-]+$/u;

/** Solo dígitos; con lada de país (52 + 10 dígitos) deja los últimos 10, como el servidor */
function normalizarTelefono(valor: string): string {
  const digitos = valor.replace(/\D/g, '');
  return digitos.length === 12 && digitos.startsWith('52') ? digitos.slice(2) : digitos;
}

function errorDeNombre(valor: string, que: 'nombre' | 'apellido'): string | undefined {
  if (valor === '') return que === 'nombre' ? 'Escribe tu nombre.' : 'Escribe tu apellido.';
  if (Array.from(valor).length > MAX_NOMBRE) return `Usa hasta ${MAX_NOMBRE} caracteres.`;
  if (!NOMBRE_VALIDO.test(valor)) return `Escribe tu ${que} solo con letras.`;
  return undefined;
}

const CRUCE = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0, transition: { duration: DURACION.media, ease: CURVA.entrada } },
  exit: { opacity: 0, transition: { duration: DURACION.corta, ease: CURVA.salida } },
} as const;

interface Props {
  usuario: UsuarioPerfil;
  alGuardar: (usuario: UsuarioActualizado) => void;
  retraso?: number;
}

export function DatosPersonales({ usuario, alGuardar, retraso = 0 }: Props) {
  const { avisar } = useAvisos();
  const idTitulo = useId();
  const idNombre = useId();
  const idApellido = useId();
  const idCorreo = useId();
  const idNotaCorreo = useId();
  const idTelefono = useId();
  const idNotaTelefono = useId();
  const idErrorNombre = useId();
  const idErrorApellido = useId();
  const idErrorTelefono = useId();

  const guardados = {
    nombre: legible(usuario.nombre),
    apellido: legible(usuario.apellido),
    telefono: telefonoEditable(usuario.telefono),
  };
  const telefonoVisible = telefonoLegible(usuario.telefono);

  const [editando, setEditando] = useState(false);
  const [campos, setCampos] = useState(guardados);
  const [errores, setErrores] = useState<Errores>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [exito, setExito] = useState(false);

  const temporizador = useRef<number | undefined>(undefined);
  const editarRef = useRef<HTMLButtonElement>(null);
  /** Campo que recibe el foco al abrir la edición (el formulario monta después del cruce) */
  const enfocar = useRef<Campo | null>(null);
  const devolverFoco = useRef(false);

  useEffect(() => () => window.clearTimeout(temporizador.current), []);

  // Al volver a «ver», el foco regresa a «Editar»
  useEffect(() => {
    if (!editando && devolverFoco.current) {
      devolverFoco.current = false;
      editarRef.current?.focus({ preventScroll: true });
    }
  }, [editando]);

  const refEnfocable = (campo: Campo) => (elemento: HTMLInputElement | null) => {
    if (elemento && enfocar.current === campo) {
      enfocar.current = null;
      elemento.focus({ preventScroll: true });
    }
  };

  const empezar = (campo: Campo = 'nombre') => {
    window.clearTimeout(temporizador.current);
    setCampos(guardados);
    setErrores({});
    setErrorGeneral(null);
    setExito(false);
    enfocar.current = campo;
    setEditando(true);
  };

  const terminar = () => {
    window.clearTimeout(temporizador.current);
    devolverFoco.current = true;
    setExito(false);
    setEditando(false);
  };

  const cambiar = (campo: Campo, valor: string) => {
    setCampos((previo) => ({ ...previo, [campo]: valor }));
    if (errores[campo]) setErrores((previo) => ({ ...previo, [campo]: undefined }));
  };

  const guardar = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    if (guardando) return;
    const nombre = campos.nombre.trim();
    const apellido = campos.apellido.trim();
    const telefono = normalizarTelefono(campos.telefono);

    // Como el servidor: solo se valida lo que cambia
    const cambios: CambiosPerfil = {};
    const nuevos: Errores = {};
    if (nombre !== guardados.nombre) {
      nuevos.nombre = errorDeNombre(nombre, 'nombre');
      cambios.nombre = nombre;
    }
    if (apellido !== guardados.apellido) {
      nuevos.apellido = errorDeNombre(apellido, 'apellido');
      cambios.apellido = apellido;
    }
    if (telefono !== guardados.telefono) {
      if (telefono !== '' && telefono.length !== 10) nuevos.telefono = 'El teléfono debe tener 10 dígitos.';
      cambios.telefono = telefono;
    }
    setErrores(nuevos);
    const primero = (['nombre', 'apellido', 'telefono'] as const).find((campo) => nuevos[campo]);
    if (primero) {
      document.getElementById({ nombre: idNombre, apellido: idApellido, telefono: idTelefono }[primero])?.focus();
      return;
    }
    if (Object.keys(cambios).length === 0) {
      terminar();
      return;
    }

    setGuardando(true);
    setErrorGeneral(null);
    try {
      const actualizado = await actualizarPerfil(cambios);
      alGuardar(actualizado);
      avisar('Guardamos tus datos');
      setExito(true);
      temporizador.current = window.setTimeout(terminar, 1200);
    } catch (falla) {
      const mensaje = mensajeError(falla);
      if (/apellido/i.test(mensaje)) setErrores({ apellido: mensaje });
      else if (/nombre/i.test(mensaje)) setErrores({ nombre: mensaje });
      else if (/tel[eé]fono/i.test(mensaje)) setErrores({ telefono: mensaje });
      else setErrorGeneral(mensaje);
    } finally {
      setGuardando(false);
    }
  };

  const campoTexto = (campo: 'nombre' | 'apellido', id: string, idError: string, etiqueta: string, autocompletar: string) => (
    <div>
      <label htmlFor={id} className={ETIQUETA_CAMPO}>
        {etiqueta}
      </label>
      <input
        ref={refEnfocable(campo)}
        id={id}
        type="text"
        value={campos[campo]}
        maxLength={Math.max(MAX_NOMBRE, guardados[campo].length)}
        autoComplete={autocompletar}
        onChange={(e) => cambiar(campo, e.target.value)}
        aria-invalid={Boolean(errores[campo])}
        aria-describedby={errores[campo] ? idError : undefined}
        className={`${CAMPO} ${errores[campo] ? CAMPO_ERROR : ''}`}
      />
      {errores[campo] && (
        <p id={idError} className={ERROR_CAMPO}>
          {errores[campo]}
        </p>
      )}
    </div>
  );

  return (
    <Aparecer como="section" retraso={retraso} aria-labelledby={idTitulo} className={`${TARJETA} p-5 sm:p-6`}>
      <div className="flex items-center justify-between gap-3">
        <h2 id={idTitulo} className={TITULO_SECCION}>
          Tus datos
        </h2>
        {!editando && (
          <BotonMovimiento ref={editarRef} variante="fantasma" tamano="sm" onClick={() => empezar()} className="-mr-2">
            Editar
          </BotonMovimiento>
        )}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {editando ? (
          <motion.form key="editar" {...CRUCE} onSubmit={(e) => void guardar(e)} noValidate className="mt-4 space-y-4">
            {errorGeneral && (
              <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-[14px] text-red-800 ring-1 ring-red-200">
                {errorGeneral}
              </p>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              {campoTexto('nombre', idNombre, idErrorNombre, 'Nombre', 'given-name')}
              {campoTexto('apellido', idApellido, idErrorApellido, 'Apellido', 'family-name')}
            </div>
            <div>
              <label htmlFor={idCorreo} className={ETIQUETA_CAMPO}>
                Correo
              </label>
              <input
                id={idCorreo}
                type="email"
                value={usuario.email}
                readOnly
                aria-describedby={idNotaCorreo}
                className={`${CAMPO} cursor-default bg-gray-50 text-gray-600 focus:border-gray-300 focus:ring-0`}
              />
              <p id={idNotaCorreo} className="mt-1 text-[13px] text-gray-500">
                El correo no se puede cambiar.
              </p>
            </div>
            <div>
              <label htmlFor={idTelefono} className={ETIQUETA_CAMPO}>
                Teléfono
              </label>
              <input
                ref={refEnfocable('telefono')}
                id={idTelefono}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={campos.telefono}
                maxLength={20}
                placeholder="10 dígitos"
                onChange={(e) => cambiar('telefono', e.target.value)}
                aria-invalid={Boolean(errores.telefono)}
                aria-describedby={errores.telefono ? `${idErrorTelefono} ${idNotaTelefono}` : idNotaTelefono}
                className={`${CAMPO} tabular-nums ${errores.telefono ? CAMPO_ERROR : ''}`}
              />
              {errores.telefono && (
                <p id={idErrorTelefono} className={ERROR_CAMPO}>
                  {errores.telefono}
                </p>
              )}
              <p id={idNotaTelefono} className="mt-1 text-[13px] text-gray-500">
                Déjalo vacío si no quieres guardar un teléfono.
              </p>
            </div>
            <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
              <BotonMovimiento variante="secundario" onClick={terminar} disabled={guardando}>
                Cancelar
              </BotonMovimiento>
              <BotonMovimiento type="submit" cargando={guardando} exito={exito} textoExito="Guardado">
                Guardar
              </BotonMovimiento>
            </div>
          </motion.form>
        ) : (
          <motion.dl key="ver" {...CRUCE} className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-2">
            <div className="min-w-0">
              <dt className="text-[13px] text-gray-500">Nombre</dt>
              <dd className="mt-0.5 break-words text-[15px] text-gray-900">{guardados.nombre || 'Sin nombre'}</dd>
            </div>
            <div className="min-w-0">
              <dt className="text-[13px] text-gray-500">Apellido</dt>
              <dd className="mt-0.5 break-words text-[15px] text-gray-900">{guardados.apellido || 'Sin apellido'}</dd>
            </div>
            <div className="min-w-0">
              <dt className="text-[13px] text-gray-500">Correo</dt>
              <dd className="mt-0.5 break-all text-[15px] text-gray-900">{usuario.email}</dd>
            </div>
            <div className="min-w-0">
              <dt className="text-[13px] text-gray-500">Teléfono</dt>
              <dd className="mt-0.5 text-[15px] text-gray-900">
                {telefonoVisible ? (
                  <span className="tabular-nums">{telefonoVisible}</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => empezar('telefono')}
                    className="-ml-1 rounded-md px-1 font-semibold text-pier-verde-oscuro underline-offset-2 hover:underline"
                  >
                    Agrega tu teléfono
                  </button>
                )}
              </dd>
            </div>
          </motion.dl>
        )}
      </AnimatePresence>
    </Aparecer>
  );
}
