import { useCallback, useEffect, useId, useState, type FormEvent, type ReactNode } from 'react';
import { Check, Copy, Hash, KeyRound, Mic, RefreshCw, ShieldOff } from 'lucide-react';
import Aviso from './admin/Aviso';
import Boton from './admin/Boton';
import Insignia, { type TonoInsignia } from './admin/Insignia';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const getHeaders = (): Record<string, string> => ({
  Authorization: `Bearer ${localStorage.getItem('pierreposteria_token')}`,
  'Content-Type': 'application/json',
});

interface AccesoVozProps {
  /** Cuenta cuyo acceso por voz se administra (empleado, gerencia o dirección) */
  usuarioId: number;
  /** Es la cuenta de quien tiene la sesión: los textos van en segunda persona */
  propia?: boolean;
  /** Con false no pinta su título (p. ej. dentro del diálogo «Mi acceso por voz», que ya lo lleva) */
  conTitulo?: boolean;
  /** Se llama tras cada cambio guardado (p. ej. para un aviso flotante) */
  alAvisar?: (texto: string) => void;
}

/** Campos de voz de GET /api/usuarios/:id (contrato Diseno_Panel_Personal.md §4.8) */
interface DatosVoz {
  codigo: number | null;
  tienePin: boolean;
  pinActualizadoAt: string | null;
  pinBloqueadoHasta: string | null;
  intentosFallidos: number;
}

interface RespuestaApi {
  success?: boolean;
  message?: string;
}

interface RespuestaUsuario extends RespuestaApi {
  usuario?: {
    codigo_empleado?: unknown;
    tiene_pin?: unknown;
    pin_actualizado_at?: unknown;
    pin_bloqueado_hasta?: unknown;
    intentos_pin_fallidos?: unknown;
  };
}

type Modo = 'nada' | 'configurar' | 'codigo' | 'confirmarPin' | 'confirmarRevocar';

/** Mismo rango que valida PUT /api/auth/asignar-codigo */
const CODIGO_MIN = 100;
const CODIGO_MAX = 999999;

// PIN de 6 dígitos con el generador criptográfico del navegador. Se descartan
// los valores del último tramo incompleto de 32 bits para que los 900 000 PIN
// posibles salgan con la misma probabilidad (sin el sesgo del módulo).
const RANGO_PIN = 900000;
const TOPE_PIN = Math.floor(0x100000000 / RANGO_PIN) * RANGO_PIN;

function pinAleatorio(): string {
  const caja = new Uint32Array(1);
  for (;;) {
    crypto.getRandomValues(caja);
    if (caja[0] < TOPE_PIN) return String(100000 + (caja[0] % RANGO_PIN));
  }
}

const textoONulo = (valor: unknown): string | null => (typeof valor === 'string' && valor !== '' ? valor : null);

const enteroONulo = (valor: unknown): number | null => {
  const n = typeof valor === 'number' ? valor : typeof valor === 'string' && /^\d+$/.test(valor) ? Number(valor) : NaN;
  return Number.isInteger(n) ? n : null;
};

const leerDatos = (u: NonNullable<RespuestaUsuario['usuario']>): DatosVoz => ({
  codigo: enteroONulo(u.codigo_empleado),
  tienePin: u.tiene_pin === true,
  pinActualizadoAt: textoONulo(u.pin_actualizado_at),
  pinBloqueadoHasta: textoONulo(u.pin_bloqueado_hasta),
  intentosFallidos: enteroONulo(u.intentos_pin_fallidos) ?? 0,
});

/** Lee el JSON de la respuesta; si no lo es (p. ej. un 404 en HTML), null */
async function leerJson<T>(res: Response): Promise<T | null> {
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

/** Mensaje para la persona: el del servidor o uno de conexión (fetch falla con TypeError en inglés) */
const textoError = (e: unknown): string =>
  e instanceof Error && !(e instanceof TypeError) && e.message
    ? e.message
    : 'No se pudo conectar con el servidor. Revisa tu conexión e intenta de nuevo.';

/** PUT o DELETE de /api/auth/…; lanza Error con el mensaje del servidor si no sale bien */
async function enviar(ruta: string, metodo: 'PUT' | 'DELETE', cuerpo: object | undefined, respaldo: string): Promise<void> {
  const res = await fetch(`${API_URL}/api/auth/${ruta}`, {
    method: metodo,
    headers: getHeaders(),
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  const data = await leerJson<RespuestaApi>(res);
  if (!res.ok || !data?.success) throw new Error(data?.message || respaldo);
}

const FECHA_HORA = new Intl.DateTimeFormat('es-MX', {
  timeZone: 'America/Mexico_City', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
});

/** Instante de la API en hora de Huejutla: "18 oct 2026, 09:30" */
const fechaHora = (iso: string): string => {
  const fecha = new Date(iso);
  return Number.isNaN(fecha.getTime()) ? iso : FECHA_HORA.format(fecha);
};

const CLASE_CAMPO =
  'h-9 w-32 rounded-lg border border-stone-300 bg-white px-3 font-mono text-sm tabular-nums text-stone-900 placeholder:text-stone-400 focus:border-acento focus:outline-none focus:ring-1 focus:ring-acento';

const Dato = ({ etiqueta, children }: { etiqueta: string; children: ReactNode }) => (
  <div className="min-w-0">
    <dt className="text-xs text-stone-500">{etiqueta}</dt>
    <dd className="mt-0.5 text-sm text-stone-900">{children}</dd>
  </div>
);

// Acceso por voz de una cuenta (contrato Diseno_Panel_Personal.md §3.12 y
// §4.9): código de empleado y PIN con los que se inicia sesión por voz en
// Alexa. Lee sus datos de GET /api/usuarios/:id al montarse; el PIN nuevo se
// genera aquí con crypto.getRandomValues y se muestra una sola vez (en la base
// solo queda su hash).
const AccesoVoz = ({ usuarioId, propia = false, conTitulo = true, alAvisar }: AccesoVozProps) => {
  const idTitulo = useId();
  const idCodigo = useId();
  const idAyuda = useId();

  const [datos, setDatos] = useState<DatosVoz | null>(null);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [modo, setModo] = useState<Modo>('nada');
  const [valorCodigo, setValorCodigo] = useState('');
  const [pinNuevo, setPinNuevo] = useState<string | null>(null);
  const [copia, setCopia] = useState<'nada' | 'copiado' | 'error'>('nada');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async (signal?: AbortSignal) => {
    try {
      const res = await fetch(`${API_URL}/api/usuarios/${usuarioId}`, { headers: getHeaders(), signal });
      const data = await leerJson<RespuestaUsuario>(res);
      if (signal?.aborted) return;
      if (!res.ok || !data?.success || !data.usuario) throw new Error(data?.message || 'No se pudo cargar el acceso por voz.');
      setDatos(leerDatos(data.usuario));
      setErrorCarga(null);
    } catch (e) {
      if (signal?.aborted) return;
      setErrorCarga(textoError(e));
    }
  }, [usuarioId]);

  useEffect(() => {
    const ctrl = new AbortController();
    void cargar(ctrl.signal);
    return () => ctrl.abort();
  }, [cargar]);

  const reintentarCarga = () => {
    setErrorCarga(null);
    void cargar();
  };

  const abrir = (nuevo: Modo) => {
    const actual = datos?.codigo ?? null;
    setError(null);
    setValorCodigo(nuevo === 'codigo' && actual !== null ? String(actual) : '');
    setModo(nuevo);
  };

  const cerrar = () => {
    setError(null);
    setValorCodigo('');
    setModo('nada');
  };

  // Tras guardar, la pantalla refleja el cambio de inmediato (lo mismo que
  // deja el servidor) y luego se confirma con una nueva lectura
  const pinGuardado = (pin: string) => {
    setDatos((d) => (d ? { ...d, tienePin: true, pinActualizadoAt: new Date().toISOString(), pinBloqueadoHasta: null, intentosFallidos: 0 } : d));
    setPinNuevo(pin);
    setCopia('nada');
  };

  // Código nuevo o cambio de código. Al configurar por primera vez también
  // genera el PIN, para dejar el acceso listo en un solo paso.
  const guardarCodigo = async (e: FormEvent) => {
    e.preventDefault();
    const limpio = valorCodigo.trim();
    const codigo = /^\d{1,6}$/.test(limpio) ? Number(limpio) : NaN;
    if (!Number.isInteger(codigo) || codigo < CODIGO_MIN || codigo > CODIGO_MAX) {
      setError(`El código debe ser un número del ${CODIGO_MIN} al ${CODIGO_MAX}.`);
      return;
    }
    const conPin = modo === 'configurar';
    let codigoGuardado = false;
    setGuardando(true);
    setError(null);
    try {
      await enviar(`asignar-codigo/${usuarioId}`, 'PUT', { codigo_empleado: codigo }, 'No se pudo guardar el código.');
      codigoGuardado = true;
      setDatos((d) => (d ? { ...d, codigo } : d));
      if (conPin) {
        const pin = pinAleatorio();
        await enviar(`asignar-pin/${usuarioId}`, 'PUT', { pin }, 'No se pudo generar el PIN.');
        pinGuardado(pin);
      }
      setValorCodigo('');
      setModo('nada');
      alAvisar?.(conPin ? 'Acceso por voz configurado.' : 'Código actualizado.');
    } catch (err) {
      if (codigoGuardado) {
        // El código ya quedó: falta el PIN, que se genera con su propio botón
        setValorCodigo('');
        setModo('nada');
        setError(`El código se guardó, pero el PIN no: ${textoError(err)}`);
      } else {
        setError(textoError(err));
      }
    } finally {
      setGuardando(false);
      if (codigoGuardado) void cargar();
    }
  };

  const generarPin = async () => {
    const pin = pinAleatorio();
    setGuardando(true);
    setError(null);
    try {
      await enviar(`asignar-pin/${usuarioId}`, 'PUT', { pin }, 'No se pudo generar el PIN.');
      pinGuardado(pin);
      setModo('nada');
      alAvisar?.('PIN nuevo generado.');
      void cargar();
    } catch (err) {
      setError(textoError(err));
    } finally {
      setGuardando(false);
    }
  };

  const revocar = async () => {
    setGuardando(true);
    setError(null);
    try {
      await enviar(`revocar-acceso-voz/${usuarioId}`, 'DELETE', undefined, 'No se pudo revocar el acceso por voz.');
      setDatos((d) => (d ? { codigo: null, tienePin: false, pinActualizadoAt: null, pinBloqueadoHasta: null, intentosFallidos: 0 } : d));
      setPinNuevo(null);
      setModo('nada');
      alAvisar?.('Acceso por voz revocado.');
      void cargar();
    } catch (err) {
      setError(textoError(err));
    } finally {
      setGuardando(false);
    }
  };

  const copiarPin = async () => {
    if (!pinNuevo) return;
    try {
      await navigator.clipboard.writeText(pinNuevo);
      setCopia('copiado');
    } catch {
      setCopia('error');
    }
  };

  const bloqueado = datos?.pinBloqueadoHasta ? new Date(datos.pinBloqueadoHasta).getTime() > Date.now() : false;

  let estado: { tono: TonoInsignia; texto: string } | null = null;
  if (datos) {
    if (datos.codigo === null) estado = { tono: 'neutro', texto: 'Sin configurar' };
    else if (!datos.tienePin) estado = { tono: 'aviso', texto: 'Falta el PIN' };
    else if (bloqueado) estado = { tono: 'peligro', texto: 'Bloqueado' };
    else estado = { tono: 'positivo', texto: 'Configurado' };
  }

  const intentos = datos?.intentosFallidos ?? 0;
  const textoIntentos = intentos === 1 ? '1 intento fallido' : `${intentos} intentos fallidos`;

  return (
    <section
      aria-labelledby={conTitulo ? idTitulo : undefined}
      aria-label={conTitulo ? undefined : 'Acceso por voz'}
      className="space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        {conTitulo ? (
          <h3 id={idTitulo} className="text-sm font-semibold text-stone-900">Acceso por voz (Alexa)</h3>
        ) : (
          <p className="text-sm font-medium text-stone-700">Estado</p>
        )}
        {estado && <Insignia tono={estado.tono}>{estado.texto}</Insignia>}
      </div>
      {conTitulo && (
        <p className="text-sm text-stone-500">
          {propia
            ? 'Con tu código de empleado y tu PIN inicias sesión por voz en Alexa.'
            : 'Con su código de empleado y su PIN inicia sesión por voz en Alexa.'}
        </p>
      )}

      {datos === null ? (
        errorCarga ? (
          <Aviso
            tono="error"
            accion={<Boton variante="secundario" icono={RefreshCw} onClick={reintentarCarga}>Reintentar</Boton>}
          >
            {errorCarga}
          </Aviso>
        ) : (
          <div className="space-y-2" role="status" aria-label="Cargando el acceso por voz">
            <div className="h-4 w-40 rounded bg-stone-100" />
            <div className="h-4 w-56 rounded bg-stone-100" />
          </div>
        )
      ) : (
        <>
          {datos.codigo !== null && (
            <dl className="grid grid-cols-2 gap-4">
              <Dato etiqueta="Código de empleado">
                <span className="font-mono font-semibold tabular-nums">{datos.codigo}</span>
              </Dato>
              <Dato etiqueta="PIN">
                {datos.tienePin
                  ? datos.pinActualizadoAt ? `Asignado el ${fechaHora(datos.pinActualizadoAt)}` : 'Asignado'
                  : <span className="text-amber-800">Sin asignar</span>}
              </Dato>
            </dl>
          )}

          {bloqueado && datos.pinBloqueadoHasta && (
            <Aviso tono="error">
              Bloqueado hasta el {fechaHora(datos.pinBloqueadoHasta)} por {textoIntentos} con el PIN. Se desbloquea solo
              a esa hora o al generar un PIN nuevo.
            </Aviso>
          )}
          {!bloqueado && intentos > 0 && (
            <Aviso tono="aviso">{textoIntentos} con el PIN desde el último inicio de sesión.</Aviso>
          )}

          {error && <Aviso tono="error" alCerrar={() => setError(null)}>{error}</Aviso>}

          {pinNuevo && (
            <Aviso tono="exito" titulo="PIN nuevo: guárdalo, solo se muestra esta vez">
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <span className="select-all rounded-lg border border-stone-200 bg-white px-3 py-1.5 font-mono text-lg tracking-widest text-stone-900">
                  {pinNuevo}
                </span>
                <Boton variante="secundario" icono={copia === 'copiado' ? Check : Copy} onClick={copiarPin}>
                  {copia === 'copiado' ? 'Copiado' : 'Copiar'}
                </Boton>
              </div>
              {copia === 'error' && (
                <p className="mt-2 text-amber-800">No se pudo copiar automáticamente: selecciónalo y cópialo a mano.</p>
              )}
              {!propia && <p className="mt-2 text-stone-600">Compártelo con la persona en privado.</p>}
              <div className="mt-3">
                <Boton variante="secundario" onClick={() => setPinNuevo(null)}>Listo, ya lo guardé</Boton>
              </div>
            </Aviso>
          )}

          {(modo === 'configurar' || modo === 'codigo') && (
            <form onSubmit={guardarCodigo} noValidate className="space-y-1.5">
              <label htmlFor={idCodigo} className="block text-sm font-medium text-stone-700">
                {modo === 'configurar' ? 'Código de empleado' : 'Código nuevo'}
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  id={idCodigo}
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={6}
                  placeholder="Ej. 102"
                  value={valorCodigo}
                  onChange={(e) => setValorCodigo(e.target.value)}
                  aria-describedby={idAyuda}
                  disabled={guardando}
                  autoFocus
                  className={CLASE_CAMPO}
                />
                <Boton type="submit" cargando={guardando} disabled={valorCodigo.trim() === ''}>
                  {modo === 'configurar' ? 'Asignar código y PIN' : 'Guardar código'}
                </Boton>
                <Boton variante="secundario" onClick={cerrar} disabled={guardando}>Cancelar</Boton>
              </div>
              <p id={idAyuda} className="text-xs text-stone-500">
                Un número del {CODIGO_MIN} al {CODIGO_MAX} que nadie más tenga.
                {modo === 'configurar' && ' El PIN se genera solo y se muestra una vez.'}
              </p>
            </form>
          )}

          {(modo === 'confirmarPin' || modo === 'confirmarRevocar') && (
            <div className="space-y-3 rounded-lg border border-stone-200 bg-stone-50 p-3">
              <p className="text-sm text-stone-700">
                {modo === 'confirmarPin'
                  ? 'Se generará un PIN nuevo y el actual dejará de servir.'
                  : propia
                    ? 'Ya no podrás iniciar sesión por voz hasta que lo configures de nuevo.'
                    : 'Ya no podrá iniciar sesión por voz hasta que se configure de nuevo.'}
              </p>
              <div className="flex flex-wrap justify-end gap-2">
                <Boton variante="secundario" onClick={cerrar} disabled={guardando}>Cancelar</Boton>
                {modo === 'confirmarPin' ? (
                  <Boton cargando={guardando} onClick={generarPin}>Generar PIN nuevo</Boton>
                ) : (
                  <Boton variante="peligro" cargando={guardando} onClick={revocar}>Sí, revocar</Boton>
                )}
              </div>
            </div>
          )}

          {modo === 'nada' && !pinNuevo && (
            datos.codigo === null ? (
              <Boton variante="secundario" icono={Mic} onClick={() => abrir('configurar')} disabled={guardando}>
                Configurar acceso por voz
              </Boton>
            ) : (
              <div className="flex flex-wrap gap-2">
                <Boton variante="secundario" icono={Hash} onClick={() => abrir('codigo')} disabled={guardando}>
                  Cambiar código
                </Boton>
                <Boton
                  variante="secundario"
                  icono={KeyRound}
                  cargando={guardando}
                  onClick={() => {
                    if (datos.tienePin) abrir('confirmarPin');
                    else void generarPin();
                  }}
                >
                  {datos.tienePin ? 'Cambiar PIN' : 'Generar PIN'}
                </Boton>
                <Boton variante="secundario" icono={ShieldOff} onClick={() => abrir('confirmarRevocar')} disabled={guardando}>
                  Revocar
                </Boton>
              </div>
            )
          )}
        </>
      )}
    </section>
  );
};

export default AccesoVoz;
