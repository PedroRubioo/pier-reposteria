import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { DatabaseBackup, Download, FileDown, Lock, Play, RefreshCw, Trash2, Upload } from 'lucide-react';
import EncabezadoPagina from '../../components/admin/EncabezadoPagina';
import Aviso from '../../components/admin/Aviso';
import type { TonoAviso } from '../../components/admin/Aviso';
import Boton from '../../components/admin/Boton';
import Dialogo from '../../components/admin/Dialogo';
import EstadoVacio from '../../components/admin/EstadoVacio';
import { clasesTabla } from '../../components/admin/clasesTabla';

// Dirección → Sistema → Respaldos (/direccion/backups).
//  - Automáticos: GitHub Actions corre pg_dump de toda la base dos veces al
//    día (00:00 y 12:00, hora del centro de México), lo restaura en una base
//    de prueba, lo cifra y lo guarda 90 días (.github/workflows/backup-neon.yml).
//    La lista se pide al abrir la página; el servidor manda además cómo van los
//    automáticos para avisar aquí si fallan o si GitHub apagó la programación.
//    Los cifrados se descargan ya descifrados como .sql (el servidor tiene la
//    llave); los de antes del 5-dic-2026, y cualquiera si falta la llave en el
//    servidor, llegan como .zip.
//  - Por tablas: descarga un .sql con los INSERT de las tablas de core elegidas.
//  - Restaurar: el servidor solo ejecuta INSERT INTO core.<tabla> (y BEGIN,
//    COMMIT, SET); cualquier otra cosa la rechaza con 400 y aquí se explica.

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const SIN_CONEXION = 'No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.';

/** Los mismos valores del workflow backup-neon.yml */
const HORAS_RESPALDO = '00:00 y 12:00';
const DIAS_QUE_SE_GUARDAN = 90;

/** El respaldo se crea, se prueba y se cifra: tarda unos 3 minutos en aparecer */
const ESPERA_RESPALDO_MS = 210000;

/** Se hace cada 12 h; con 26 h sin uno nuevo ya se perdieron dos seguidos */
const HORAS_SIN_RESPALDO_PARA_AVISAR = 26;

interface Respaldo {
  id: number;
  nombre: string;
  creado: string;
  tamaño: string;
  /** Cifrado en GitHub (desde el 5-dic-2026) */
  cifrado?: boolean;
}

interface EstadoAutomatico {
  programacion_activa: boolean;
  en_curso: boolean;
  ultima: { resultado: string | null; fecha: string; url: string } | null;
  ultimo_exito: string | null;
}

interface Tabla {
  nombre: string;
  registros: number;
}

interface ArchivoSql {
  nombre: string;
  sql: string;
}

interface Toast {
  id: number;
  tono: TonoAviso;
  texto: string;
}

interface ResultadoRestaurar {
  ok: boolean;
  texto: string;
  /** El servidor rechazó el archivo (400/403): se explica qué acepta */
  rechazado: boolean;
}

class ErrorPeticion extends Error {
  readonly status: number;
  constructor(mensaje: string, status: number) {
    super(mensaje);
    this.status = status;
  }
}

const esObjeto = (valor: unknown): valor is Record<string, unknown> =>
  typeof valor === 'object' && valor !== null && !Array.isArray(valor);

const encabezados = () => ({
  Authorization: `Bearer ${localStorage.getItem('pierreposteria_token')}`,
  'Content-Type': 'application/json',
});

async function pedir(ruta: string, opciones: RequestInit = {}): Promise<Response> {
  let respuesta: Response;
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, { ...opciones, headers: encabezados() });
  } catch {
    throw new ErrorPeticion(SIN_CONEXION, 0);
  }
  if (respuesta.ok) return respuesta;
  const datos: unknown = await respuesta.json().catch(() => null);
  const mensaje = esObjeto(datos) && typeof datos.message === 'string' ? datos.message : '';
  throw new ErrorPeticion(mensaje || `El servidor respondió con un error (${respuesta.status}).`, respuesta.status);
}

async function pedirJson(ruta: string, opciones: RequestInit = {}): Promise<Record<string, unknown>> {
  const datos: unknown = await (await pedir(ruta, opciones)).json();
  return esObjeto(datos) ? datos : {};
}

async function descargar(
  ruta: string,
  nombreArchivo: string | ((tipo: string) => string),
  opciones: RequestInit = {},
): Promise<void> {
  const respuesta = await pedir(ruta, opciones);
  const blob = await respuesta.blob();
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = typeof nombreArchivo === 'string' ? nombreArchivo : nombreArchivo(respuesta.headers.get('Content-Type') ?? '');
  enlace.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const mensajeDe = (error: unknown): string => (error instanceof Error ? error.message : SIN_CONEXION);

const NUMERO = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1 });

/** "1534.20 KB" (así lo manda el servidor) → "1.5 MB" */
function tamanoLegible(texto: string): string {
  const kb = Number.parseFloat(texto);
  if (!Number.isFinite(kb)) return texto;
  return kb >= 1024 ? `${NUMERO.format(kb / 1024)} MB` : `${NUMERO.format(kb)} KB`;
}

const registrosTexto = (n: number): string => (n === 1 ? '1 registro' : `${NUMERO.format(n)} registros`);

const FECHA_HORA = new Intl.DateTimeFormat('es-MX', {
  timeZone: 'America/Mexico_City',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

const fechaHora = (iso: string): string => FECHA_HORA.format(new Date(iso));

const RESULTADOS_FALLIDOS = ['failure', 'timed_out', 'startup_failure', 'action_required'];

function leerEstadoAutomatico(valor: unknown): EstadoAutomatico | null {
  if (!esObjeto(valor) || typeof valor.programacion_activa !== 'boolean') return null;
  const ultima = esObjeto(valor.ultima) && typeof valor.ultima.fecha === 'string' && typeof valor.ultima.url === 'string'
    ? {
        resultado: typeof valor.ultima.resultado === 'string' ? valor.ultima.resultado : null,
        fecha: valor.ultima.fecha,
        url: valor.ultima.url,
      }
    : null;
  return {
    programacion_activa: valor.programacion_activa,
    en_curso: valor.en_curso === true,
    ultima,
    ultimo_exito: typeof valor.ultimo_exito === 'string' ? valor.ultimo_exito : null,
  };
}

interface ProblemaRespaldos {
  tono: TonoAviso;
  titulo: string;
  texto: string;
  url: string | null;
}

/** Qué decir si los automáticos no están funcionando; null si todo va bien */
function problemaDe(estado: EstadoAutomatico | null, ahora: number): ProblemaRespaldos | null {
  if (!estado) return null;
  const ultimoBueno = estado.ultimo_exito
    ? ` El último que salió bien es del ${fechaHora(estado.ultimo_exito)}.`
    : ' No hay ninguno reciente que haya salido bien.';
  if (!estado.programacion_activa) {
    return {
      tono: 'error',
      titulo: 'Los respaldos automáticos están apagados',
      texto: `GitHub apaga la programación cuando el repositorio pasa 60 días sin cambios. «Respaldar ahora» la vuelve a encender.${ultimoBueno}`,
      url: null,
    };
  }
  if (estado.ultima?.resultado && RESULTADOS_FALLIDOS.includes(estado.ultima.resultado)) {
    return {
      tono: 'error',
      titulo: 'El último respaldo automático falló',
      texto: `Falló el ${fechaHora(estado.ultima.fecha)}.${ultimoBueno} En GitHub se abrió un aviso con el detalle.`,
      url: estado.ultima.url,
    };
  }
  const horasSinRespaldo = estado.ultimo_exito ? (ahora - Date.parse(estado.ultimo_exito)) / 3600000 : Infinity;
  if (horasSinRespaldo > HORAS_SIN_RESPALDO_PARA_AVISAR && !estado.en_curso) {
    return {
      tono: 'aviso',
      titulo: 'No hay respaldos recientes',
      texto: `Se esperaba uno cada 12 horas.${ultimoBueno}`,
      url: null,
    };
  }
  return null;
}

export default function Backups() {
  // Respaldos automáticos
  const [respaldos, setRespaldos] = useState<Respaldo[] | null>(null);
  const [automatico, setAutomatico] = useState<EstadoAutomatico | null>(null);
  const [errorLista, setErrorLista] = useState<string | null>(null);
  const [cargandoLista, setCargandoLista] = useState(true);
  const [generando, setGenerando] = useState(false);
  const [descargandoId, setDescargandoId] = useState<number | null>(null);
  const [porEliminar, setPorEliminar] = useState<Respaldo | null>(null);
  const [eliminando, setEliminando] = useState(false);

  // Por tablas
  const [tablas, setTablas] = useState<Tabla[] | null>(null);
  const [errorTablas, setErrorTablas] = useState<string | null>(null);
  const [elegidas, setElegidas] = useState<string[]>([]);
  const [descargandoTablas, setDescargandoTablas] = useState(false);

  // Restaurar
  const [archivo, setArchivo] = useState<ArchivoSql | null>(null);
  const [errorArchivo, setErrorArchivo] = useState<string | null>(null);
  const [confirmarRestaurar, setConfirmarRestaurar] = useState(false);
  const [restaurando, setRestaurando] = useState(false);
  const [resultado, setResultado] = useState<ResultadoRestaurar | null>(null);

  const [toast, setToast] = useState<Toast | null>(null);
  const recarga = useRef<number | undefined>(undefined);

  const avisar = (tono: TonoAviso, texto: string) => setToast({ id: Date.now(), tono, texto });

  const cargarRespaldos = useCallback(async () => {
    setCargandoLista(true);
    setErrorLista(null);
    try {
      const datos = await pedirJson('/api/backups/list');
      const lista = Array.isArray(datos.backups) ? (datos.backups as Respaldo[]) : [];
      // Los id de GitHub crecen con el tiempo: el más nuevo primero
      setRespaldos([...lista].sort((a, b) => b.id - a.id));
      setAutomatico(leerEstadoAutomatico(datos.automatico));
    } catch (error) {
      setErrorLista(mensajeDe(error));
    } finally {
      setCargandoLista(false);
    }
  }, []);

  const cargarTablas = useCallback(async () => {
    setErrorTablas(null);
    try {
      const datos = await pedirJson('/api/backups/tablas');
      setTablas(Array.isArray(datos.tablas) ? (datos.tablas as Tabla[]) : []);
    } catch (error) {
      setErrorTablas(mensajeDe(error));
    }
  }, []);

  useEffect(() => {
    void cargarRespaldos();
    void cargarTablas();
    return () => window.clearTimeout(recarga.current);
  }, [cargarRespaldos, cargarTablas]);

  // ── Automáticos ──

  const generarAhora = async () => {
    setGenerando(true);
    try {
      const datos = await pedirJson('/api/backups/generar', { method: 'POST' });
      avisar('exito', typeof datos.message === 'string' ? datos.message : 'Respaldo iniciado.');
      window.clearTimeout(recarga.current);
      recarga.current = window.setTimeout(() => void cargarRespaldos(), ESPERA_RESPALDO_MS);
    } catch (error) {
      avisar('error', `No se pudo iniciar el respaldo: ${mensajeDe(error)}`);
    } finally {
      setGenerando(false);
    }
  };

  const descargarRespaldo = async (respaldo: Respaldo) => {
    setDescargandoId(respaldo.id);
    try {
      // Los cifrados llegan descifrados como .sql; los demás, como .zip
      await descargar(`/api/backups/download/${respaldo.id}`, (tipo) =>
        tipo.includes('sql') ? `${respaldo.nombre}.sql` : `${respaldo.nombre}.zip`,
      );
    } catch (error) {
      avisar('error', `No se pudo descargar el respaldo: ${mensajeDe(error)}`);
    } finally {
      setDescargandoId(null);
    }
  };

  const eliminarRespaldo = async () => {
    if (!porEliminar) return;
    setEliminando(true);
    try {
      await pedirJson(`/api/backups/delete/${porEliminar.id}`, { method: 'DELETE' });
      const id = porEliminar.id;
      setRespaldos((actuales) => actuales?.filter((r) => r.id !== id) ?? null);
      avisar('exito', 'Respaldo eliminado.');
      setPorEliminar(null);
    } catch (error) {
      avisar('error', `No se pudo eliminar: ${mensajeDe(error)}`);
    } finally {
      setEliminando(false);
    }
  };

  // ── Por tablas ──

  const alternarTabla = (nombre: string) =>
    setElegidas((actuales) => (actuales.includes(nombre) ? actuales.filter((t) => t !== nombre) : [...actuales, nombre]));

  const todasElegidas = tablas !== null && tablas.length > 0 && elegidas.length === tablas.length;

  const descargarTablas = async () => {
    if (elegidas.length === 0) return;
    setDescargandoTablas(true);
    try {
      await descargar('/api/backups/backup-selectivo', `respaldo-tablas-${new Date().toISOString().slice(0, 10)}.sql`, {
        method: 'POST',
        body: JSON.stringify({ tablas: elegidas }),
      });
      avisar('exito', elegidas.length === 1 ? 'Se descargó la tabla elegida.' : `Se descargaron las ${elegidas.length} tablas elegidas.`);
    } catch (error) {
      avisar('error', `No se pudo descargar: ${mensajeDe(error)}`);
    } finally {
      setDescargandoTablas(false);
    }
  };

  // ── Restaurar ──

  const elegirArchivo = async (evento: ChangeEvent<HTMLInputElement>) => {
    const elegido = evento.target.files?.[0];
    evento.target.value = '';
    if (!elegido) return;
    setResultado(null);
    if (!elegido.name.toLowerCase().endsWith('.sql')) {
      setArchivo(null);
      setErrorArchivo(`«${elegido.name}» no es un archivo .sql.`);
      return;
    }
    setErrorArchivo(null);
    setArchivo({ nombre: elegido.name, sql: await elegido.text() });
  };

  const restaurar = async () => {
    if (!archivo) return;
    setRestaurando(true);
    setResultado(null);
    try {
      const datos = await pedirJson('/api/backups/restaurar', { method: 'POST', body: JSON.stringify({ sql: archivo.sql }) });
      setResultado({
        ok: true,
        rechazado: false,
        texto: typeof datos.message === 'string' ? datos.message : 'Respaldo restaurado.',
      });
      setArchivo(null);
    } catch (error) {
      const status = error instanceof ErrorPeticion ? error.status : 0;
      setResultado({ ok: false, rechazado: status === 400 || status === 403, texto: mensajeDe(error) });
    } finally {
      setRestaurando(false);
      setConfirmarRestaurar(false);
    }
  };

  const ultimo = respaldos?.[0];
  const problema = problemaDe(automatico, Date.now());

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Respaldos"
        subtitulo="Copias de la base de datos: las automáticas de cada día, por tablas y restauración."
      />

      {/* ── Automáticos ── */}
      <section className="tarjeta-admin" aria-labelledby="titulo-automaticos">
        <div className="flex flex-col gap-3 border-b border-stone-200 px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h2 id="titulo-automaticos" className="text-[15px] font-semibold text-stone-900">
              Respaldos automáticos
            </h2>
            <p className="mt-1 text-sm text-stone-500">
              Copia completa de la base dos veces al día, a las {HORAS_RESPALDO} (hora del centro de México). Antes de
              guardarse se prueba restaurándola en una base aparte y se cifra; cada copia se guarda {DIAS_QUE_SE_GUARDAN}{' '}
              días.
              {ultimo && <> Última: {ultimo.creado}.</>}
              {automatico?.en_curso && <> Hay un respaldo en proceso.</>}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Boton variante="secundario" icono={RefreshCw} onClick={() => void cargarRespaldos()} cargando={cargandoLista}>
              Actualizar
            </Boton>
            <Boton icono={Play} onClick={() => void generarAhora()} cargando={generando}>
              Respaldar ahora
            </Boton>
          </div>
        </div>

        {!errorLista && problema && (
          <div className="px-5 pt-5">
            <Aviso tono={problema.tono} titulo={problema.titulo}>
              <p>{problema.texto}</p>
              {problema.url && (
                <p className="mt-1">
                  <a href={problema.url} target="_blank" rel="noreferrer" className="font-medium underline">
                    Ver el detalle en GitHub
                  </a>
                </p>
              )}
            </Aviso>
          </div>
        )}

        {errorLista && (
          <div className="p-5">
            <Aviso
              tono="error"
              titulo="No se pudo consultar la lista de respaldos"
              accion={
                <Boton variante="secundario" onClick={() => void cargarRespaldos()} disabled={cargandoLista}>
                  Reintentar
                </Boton>
              }
            >
              <p>{errorLista}</p>
              <p className="mt-1">Los respaldos se guardan en GitHub; si el problema sigue, avisa a quien administra el servidor.</p>
            </Aviso>
          </div>
        )}

        {!errorLista && respaldos === null && (
          <p role="status" className="px-5 py-6 text-sm text-stone-500">
            Cargando respaldos…
          </p>
        )}

        {!errorLista && respaldos?.length === 0 && (
          <EstadoVacio
            icono={DatabaseBackup}
            titulo="Aún no hay respaldos guardados"
            descripcion="El primero aparecerá después de las 00:00 o de las 12:00, o usa «Respaldar ahora»."
          />
        )}

        {!errorLista && respaldos && respaldos.length > 0 && (
          <div className={`${clasesTabla.contenedorInterno} max-h-[26rem] overflow-y-auto`}>
            <table className={clasesTabla.tabla}>
              <thead className={`${clasesTabla.cabecera} sticky top-0`}>
                <tr>
                  <th scope="col" className={clasesTabla.th}>Fecha</th>
                  <th scope="col" className={clasesTabla.thNumero}>Tamaño</th>
                  <th scope="col" className={`${clasesTabla.th} hidden sm:table-cell`}>Archivo</th>
                  <th scope="col" className={clasesTabla.thNumero}>
                    <span className="sr-only">Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody className={clasesTabla.cuerpo}>
                {respaldos.map((respaldo) => (
                  <tr key={respaldo.id} className={clasesTabla.fila}>
                    <td className={`${clasesTabla.tdPrincipal} whitespace-nowrap`}>{respaldo.creado}</td>
                    <td className={clasesTabla.tdNumero}>{tamanoLegible(respaldo.tamaño)}</td>
                    <td className={`${clasesTabla.td} hidden font-mono text-xs text-stone-500 sm:table-cell`}>
                      <span className="inline-flex items-center gap-1.5">
                        {respaldo.cifrado && <Lock size={12} className="flex-shrink-0 text-oliva-700" aria-label="Cifrado" />}
                        {respaldo.nombre}
                      </span>
                    </td>
                    <td className="px-4 py-2">
                      <div className="flex justify-end gap-2">
                        <Boton
                          variante="secundario"
                          icono={Download}
                          onClick={() => void descargarRespaldo(respaldo)}
                          cargando={descargandoId === respaldo.id}
                        >
                          Descargar
                        </Boton>
                        <Boton
                          variante="secundario"
                          icono={Trash2}
                          onClick={() => setPorEliminar(respaldo)}
                          aria-label={`Eliminar el respaldo del ${respaldo.creado}`}
                          title="Eliminar"
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ── Por tablas ── */}
      <section className="tarjeta-admin" aria-labelledby="titulo-tablas">
        <div className="border-b border-stone-200 px-5 py-4">
          <h2 id="titulo-tablas" className="text-[15px] font-semibold text-stone-900">
            Respaldo por tablas
          </h2>
          <p className="mt-1 text-sm text-stone-500">
            Descarga un archivo .sql con los registros de las tablas que elijas
            {tablas && tablas.length > 0 ? ` (hay ${tablas.length} en el esquema core)` : ''}. Ese archivo es el que se puede restaurar abajo.
          </p>
        </div>

        <div className="space-y-4 p-5">
          {errorTablas && (
            <Aviso
              tono="error"
              titulo="No se pudo consultar la lista de tablas"
              accion={
                <Boton variante="secundario" onClick={() => void cargarTablas()}>
                  Reintentar
                </Boton>
              }
            >
              {errorTablas}
            </Aviso>
          )}

          {!errorTablas && tablas === null && (
            <p role="status" className="text-sm text-stone-500">
              Cargando tablas…
            </p>
          )}

          {tablas && tablas.length > 0 && (
            <>
              <fieldset>
                <legend className="sr-only">Tablas para el respaldo</legend>
                <div className="grid max-h-80 gap-2 overflow-y-auto sm:grid-cols-2 xl:grid-cols-3">
                  {tablas.map((tabla) => (
                    <label
                      key={tabla.nombre}
                      className="flex cursor-pointer items-center gap-3 rounded-lg border border-stone-200 px-3 py-2 transition-colors hover:bg-stone-50 has-[:checked]:border-acento/40 has-[:checked]:bg-acento/5"
                    >
                      <input
                        type="checkbox"
                        checked={elegidas.includes(tabla.nombre)}
                        onChange={() => alternarTabla(tabla.nombre)}
                        className="h-4 w-4 shrink-0 accent-acento"
                      />
                      <span className="min-w-0 flex-1 truncate font-mono text-xs text-stone-800">{tabla.nombre}</span>
                      <span className="shrink-0 text-xs tabular-nums text-stone-500">{registrosTexto(tabla.registros)}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="flex flex-col gap-3 border-t border-stone-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-stone-500">
                  {elegidas.length} de {tablas.length} tablas elegidas
                </p>
                <div className="flex flex-wrap gap-2">
                  <Boton
                    variante="secundario"
                    onClick={() => setElegidas(todasElegidas ? [] : tablas.map((t) => t.nombre))}
                  >
                    {todasElegidas ? 'Quitar todas' : 'Elegir todas'}
                  </Boton>
                  <Boton
                    icono={FileDown}
                    onClick={() => void descargarTablas()}
                    disabled={elegidas.length === 0}
                    cargando={descargandoTablas}
                  >
                    Descargar .sql
                  </Boton>
                </div>
              </div>
            </>
          )}

          {tablas?.length === 0 && <p className="text-sm text-stone-500">El esquema core no tiene tablas.</p>}
        </div>
      </section>

      {/* ── Restaurar ── */}
      <section className="tarjeta-admin" aria-labelledby="titulo-restaurar">
        <div className="border-b border-stone-200 px-5 py-4">
          <h2 id="titulo-restaurar" className="text-[15px] font-semibold text-stone-900">
            Restaurar
          </h2>
          <p className="mt-1 text-sm text-stone-500">Vuelve a cargar registros desde un respaldo por tablas.</p>
        </div>

        <div className="space-y-4 p-5">
          <Aviso tono="aviso" titulo="Esto escribe en la base de datos real de la tienda">
            Solo se aceptan archivos de respaldo por tablas como los que se descargan arriba (sentencias INSERT INTO core.&lt;tabla&gt;).
            Antes de restaurar, descarga una copia de lo que hay ahora.
          </Aviso>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50 focus-within:ring-2 focus-within:ring-acento/40">
              <Upload size={16} aria-hidden="true" />
              {archivo ? 'Cambiar archivo' : 'Elegir archivo .sql'}
              <input type="file" accept=".sql" onChange={(e) => void elegirArchivo(e)} className="sr-only" disabled={restaurando} />
            </label>
            {archivo && (
              <p className="text-sm text-stone-700">
                <span className="font-medium">{archivo.nombre}</span>{' '}
                <span className="text-stone-500">({NUMERO.format(archivo.sql.length / 1024)} KB)</span>
              </p>
            )}
          </div>

          {errorArchivo && (
            <Aviso tono="error" titulo="Ese archivo no sirve para restaurar">
              {errorArchivo} Elige un respaldo por tablas descargado en esta página.
            </Aviso>
          )}

          {resultado?.ok && (
            <Aviso tono="exito" titulo="Respaldo restaurado" alCerrar={() => setResultado(null)}>
              {resultado.texto}
            </Aviso>
          )}
          {resultado && !resultado.ok && (
            <Aviso
              tono="error"
              titulo={resultado.rechazado ? 'El servidor rechazó el archivo' : 'No se pudo restaurar'}
              alCerrar={() => setResultado(null)}
            >
              <p>{resultado.texto}</p>
              {resultado.rechazado && (
                <p className="mt-1">
                  No se cambió nada en la base de datos.
                  {resultado.texto.startsWith('Error en SQL') && ' Si el archivo es un respaldo por tablas, puede que esos registros ya existan.'}
                </p>
              )}
            </Aviso>
          )}

          <div className="flex flex-wrap justify-end gap-2">
            {archivo && (
              <Boton
                variante="secundario"
                onClick={() => {
                  setArchivo(null);
                  setResultado(null);
                }}
                disabled={restaurando}
              >
                Quitar archivo
              </Boton>
            )}
            <Boton variante="peligro" icono={Upload} onClick={() => setConfirmarRestaurar(true)} disabled={!archivo || restaurando}>
              Restaurar
            </Boton>
          </div>
        </div>
      </section>

      <Dialogo
        abierto={porEliminar !== null}
        alCerrar={() => setPorEliminar(null)}
        titulo="¿Eliminar este respaldo?"
        descripcion={porEliminar ? `El respaldo del ${porEliminar.creado} se borra de GitHub y no se puede recuperar.` : undefined}
        tamano="sm"
        bloqueado={eliminando}
        pie={
          <>
            <Boton variante="secundario" onClick={() => setPorEliminar(null)} disabled={eliminando}>
              Cancelar
            </Boton>
            <Boton variante="peligro" onClick={() => void eliminarRespaldo()} cargando={eliminando}>
              Eliminar
            </Boton>
          </>
        }
      />

      <Dialogo
        abierto={confirmarRestaurar}
        alCerrar={() => setConfirmarRestaurar(false)}
        titulo={archivo ? `¿Restaurar «${archivo.nombre}»?` : '¿Restaurar?'}
        descripcion="Sus sentencias se ejecutan en la base de datos real de la tienda."
        tamano="sm"
        bloqueado={restaurando}
        pie={
          <>
            <Boton variante="secundario" onClick={() => setConfirmarRestaurar(false)} disabled={restaurando}>
              Cancelar
            </Boton>
            <Boton variante="peligro" onClick={() => void restaurar()} cargando={restaurando}>
              Restaurar
            </Boton>
          </>
        }
      />

      {toast && (
        <Aviso key={toast.id} tono={toast.tono} flotante autoCerrarMs={5000} alCerrar={() => setToast(null)}>
          {toast.texto}
        </Aviso>
      )}
    </div>
  );
}
