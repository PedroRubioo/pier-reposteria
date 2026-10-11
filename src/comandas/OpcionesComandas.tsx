import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArchiveRestore,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CakeSlice,
  Check,
  ChevronDown,
  Gauge,
  Info,
  Loader2,
  Palette,
  Pencil,
  Plus,
  PowerOff,
  RefreshCw,
  Ruler,
  Save,
  Shapes,
  SlidersHorizontal,
  Undo2,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import EncabezadoPagina from '../components/admin/EncabezadoPagina';
import { useAutoRefresh } from '../hooks/useAutoRefresh';
import { mensajeError, pedir } from './api';
import type { Ajustes, OpcionAdmin, RespuestaCatalogo, Semaforo, TipoOpcion } from './tipos';
import { ESTILO_SEMAFORO, ETIQUETA_SEMAFORO, useBaseComandas } from './utilidades';
import Aviso from './formulario/Aviso';
import { BOTON_ICONO, BOTON_ICONO_PELIGRO, BOTON_PRIMARIO, BOTON_SECUNDARIO, claseEntrada } from './formulario/estilos';
import { mismoTexto } from './formulario/formato';
import { useAviso } from './formulario/useAviso';

// Opciones de comandas (§5.4 "Opciones"), solo gerencia y dirección:
// tamaños, sabores, formas y decoración que se eligen al capturar un
// pastel, y los ajustes de anticipo y del semáforo de la agenda.

interface RespuestaOpciones {
  success: true;
  opciones: OpcionAdmin[];
}

interface RespuestaOpcion {
  success: true;
  opcion: OpcionAdmin;
  message?: string;
}

interface RespuestaBaja {
  success: true;
  opcion?: OpcionAdmin;
  message?: string;
}

interface RespuestaAjustes {
  success: true;
  ajustes: Ajustes;
  message?: string;
}

interface MetaTipo {
  tipo: TipoOpcion;
  titulo: string;
  descripcion: string;
  ejemplo: string;
  icono: LucideIcon;
}

const TIPOS: MetaTipo[] = [
  { tipo: 'tamano', titulo: 'Tamaños', descripcion: 'Para cuántas personas alcanza', ejemplo: 'Ej. 25 personas', icono: Ruler },
  { tipo: 'sabor', titulo: 'Sabores', descripcion: 'Pan y relleno', ejemplo: 'Ej. Doble chocolate', icono: CakeSlice },
  { tipo: 'forma', titulo: 'Formas', descripcion: 'Silueta del pastel', ejemplo: 'Ej. Corazón', icono: Shapes },
  { tipo: 'decoracion', titulo: 'Decoración', descripcion: 'Acabado y técnica', ejemplo: 'Ej. Fondant', icono: Palette },
];

const MAX_NOMBRE = 80;

/** Tarjeta con un cambio en curso */
type Ocupacion = TipoOpcion | 'ajustes';

const ESPERA = 'Espera a que termine el cambio anterior';

const porOrden = (a: OpcionAdmin, b: OpcionAdmin) => a.orden - b.orden || a.nombre.localeCompare(b.nombre, 'es-MX');
const porNombre = (a: OpcionAdmin, b: OpcionAdmin) => a.nombre.localeCompare(b.nombre, 'es-MX');

/** Problema con un nombre nuevo o renombrado, o null si se puede mandar */
function revisarNombre(nombre: string, activas: OpcionAdmin[], exceptoId: number | null): string | null {
  const limpio = nombre.trim();
  if (limpio === '') return 'Escribe un nombre';
  if (limpio.length > MAX_NOMBRE) return `Máximo ${MAX_NOMBRE} caracteres`;
  if (activas.some((o) => o.id !== exceptoId && mismoTexto(o.nombre, limpio))) return `Ya existe «${limpio}»`;
  return null;
}

// ── Tarjeta de un tipo de opción ──

interface TarjetaOpcionesProps {
  meta: MetaTipo;
  opciones: OpcionAdmin[];
  ocupado: boolean;
  onAgregar: (nombre: string) => Promise<string | null>;
  onRenombrar: (opcion: OpcionAdmin, nombre: string) => Promise<string | null>;
  onMover: (opcion: OpcionAdmin, direccion: -1 | 1) => void;
  onCambiarActivo: (opcion: OpcionAdmin, activo: boolean) => void;
}

interface Edicion {
  id: number;
  texto: string;
  error: string | null;
}

function TarjetaOpciones({ meta, opciones, ocupado, onAgregar, onRenombrar, onMover, onCambiarActivo }: TarjetaOpcionesProps) {
  const activas = opciones.filter((o) => o.activo).sort(porOrden);
  const inactivas = opciones.filter((o) => !o.activo).sort(porNombre);
  const [nuevo, setNuevo] = useState('');
  const [errorNuevo, setErrorNuevo] = useState<string | null>(null);
  const [edicion, setEdicion] = useState<Edicion | null>(null);
  const [verInactivas, setVerInactivas] = useState(false);
  const idBase = `opciones-${meta.tipo}`;
  const Icono = meta.icono;

  const agregar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const problema = revisarNombre(nuevo, activas, null);
    if (problema) {
      setErrorNuevo(problema);
      return;
    }
    const error = await onAgregar(nuevo.trim());
    if (error) {
      setErrorNuevo(error);
    } else {
      setNuevo('');
      setErrorNuevo(null);
    }
  };

  const renombrar = async (e: FormEvent<HTMLFormElement>, opcion: OpcionAdmin) => {
    e.preventDefault();
    if (!edicion) return;
    const nombre = edicion.texto.trim();
    if (nombre === opcion.nombre) {
      setEdicion(null);
      return;
    }
    const problema = revisarNombre(nombre, activas, opcion.id);
    if (problema) {
      setEdicion({ ...edicion, error: problema });
      return;
    }
    const error = await onRenombrar(opcion, nombre);
    if (error) setEdicion((actual) => (actual ? { ...actual, error } : actual));
    else setEdicion(null);
  };

  return (
    <section aria-labelledby={`${idBase}-titulo`} className="tarjeta-admin flex flex-col p-4 sm:p-5">
      <div className="mb-4 flex items-start gap-3">
        <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-pier-dorado/15 text-pier-dorado-oscuro">
          <Icono size={20} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 id={`${idBase}-titulo`} className="font-bold text-gray-800">
            {meta.titulo}
          </h3>
          <p className="text-xs text-gray-500">
            {meta.descripcion} · {activas.length === 1 ? '1 activa' : `${activas.length} activas`}
          </p>
        </div>
        {ocupado && (
          <span role="status" className="mt-1 flex-shrink-0">
            <Loader2 size={18} className="animate-spin text-gray-400" aria-hidden="true" />
            <span className="sr-only">Guardando {meta.titulo.toLowerCase()}…</span>
          </span>
        )}
      </div>

      {activas.length === 0 ? (
        <p className="rounded-xl border border-dashed border-gray-200 px-3 py-6 text-center text-sm text-gray-400">
          Sin opciones activas. Agrega la primera abajo.
        </p>
      ) : (
        <ol className="space-y-1.5">
          {activas.map((opcion, i) => {
            const editando = edicion?.id === opcion.id ? edicion : null;
            const idEdicion = `renombrar-${opcion.id}`;
            return (
              <li
                key={opcion.id}
                className="flex flex-wrap items-center gap-x-2 gap-y-1.5 rounded-xl border border-gray-100 bg-white py-1.5 pl-3 pr-1.5"
              >
                <span className="w-5 flex-shrink-0 text-center text-xs font-bold tabular-nums text-gray-400">{i + 1}</span>
                {editando ? (
                  <form onSubmit={(e) => void renombrar(e, opcion)} className="flex min-w-0 flex-1 items-start gap-1.5">
                    <div className="min-w-0 flex-1">
                      <input
                        id={idEdicion}
                        autoFocus
                        value={editando.texto}
                        maxLength={MAX_NOMBRE}
                        onChange={(e) => setEdicion({ ...editando, texto: e.target.value, error: null })}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') {
                            e.preventDefault();
                            setEdicion(null);
                          }
                        }}
                        aria-label={`Nuevo nombre para ${opcion.nombre}`}
                        aria-invalid={Boolean(editando.error)}
                        aria-describedby={editando.error ? `${idEdicion}-error` : undefined}
                        className={`${claseEntrada(Boolean(editando.error), 'px-3')} py-2`}
                      />
                      {editando.error && (
                        <p id={`${idEdicion}-error`} className="mt-1 text-xs font-medium text-red-600">
                          {editando.error}
                        </p>
                      )}
                    </div>
                    <button type="submit" disabled={ocupado} aria-label="Guardar el nombre" title="Guardar" className={BOTON_ICONO}>
                      <Check size={16} aria-hidden="true" />
                    </button>
                    <button type="button" onClick={() => setEdicion(null)} aria-label="Cancelar" title="Cancelar" className={BOTON_ICONO}>
                      <X size={16} aria-hidden="true" />
                    </button>
                  </form>
                ) : (
                  <>
                    {/* En pantallas angostas los botones bajan a otra línea en lugar de desbordarse */}
                    <span className="min-w-[7rem] flex-1 truncate text-sm font-medium text-gray-800" title={opcion.nombre}>
                      {opcion.nombre}
                    </span>
                    <div className="ml-auto flex flex-shrink-0 items-center gap-1">
                      <button
                        id={`mover-${opcion.id}-arriba`}
                        type="button"
                        onClick={() => onMover(opcion, -1)}
                        disabled={ocupado || i === 0}
                        aria-label={`Subir ${opcion.nombre}`}
                        title="Subir"
                        className={BOTON_ICONO}
                      >
                        <ArrowUp size={15} aria-hidden="true" />
                      </button>
                      <button
                        id={`mover-${opcion.id}-abajo`}
                        type="button"
                        onClick={() => onMover(opcion, 1)}
                        disabled={ocupado || i === activas.length - 1}
                        aria-label={`Bajar ${opcion.nombre}`}
                        title="Bajar"
                        className={BOTON_ICONO}
                      >
                        <ArrowDown size={15} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEdicion({ id: opcion.id, texto: opcion.nombre, error: null })}
                        disabled={ocupado}
                        aria-label={`Renombrar ${opcion.nombre}`}
                        title="Renombrar"
                        className={BOTON_ICONO}
                      >
                        <Pencil size={15} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onCambiarActivo(opcion, false)}
                        disabled={ocupado || activas.length <= 1}
                        aria-label={`Desactivar ${opcion.nombre}`}
                        title={activas.length <= 1 ? 'Debe quedar al menos una opción activa' : 'Desactivar'}
                        className={BOTON_ICONO_PELIGRO}
                      >
                        <PowerOff size={15} aria-hidden="true" />
                      </button>
                    </div>
                  </>
                )}
              </li>
            );
          })}
        </ol>
      )}

      <form onSubmit={(e) => void agregar(e)} className="mt-4 flex items-start gap-2" noValidate>
        <div className="min-w-0 flex-1">
          <label htmlFor={`${idBase}-nuevo`} className="sr-only">
            Agregar a {meta.titulo.toLowerCase()}
          </label>
          <input
            id={`${idBase}-nuevo`}
            value={nuevo}
            maxLength={MAX_NOMBRE}
            onChange={(e) => {
              setNuevo(e.target.value);
              setErrorNuevo(null);
            }}
            placeholder={meta.ejemplo}
            autoComplete="off"
            aria-invalid={Boolean(errorNuevo)}
            aria-describedby={errorNuevo ? `${idBase}-nuevo-error` : undefined}
            className={claseEntrada(Boolean(errorNuevo))}
          />
          {errorNuevo && (
            <p id={`${idBase}-nuevo-error`} className="mt-1.5 text-xs font-medium text-red-600">
              {errorNuevo}
            </p>
          )}
        </div>
        <button type="submit" disabled={ocupado} className={`${BOTON_PRIMARIO} min-h-[2.75rem] px-4`}>
          <Plus size={16} aria-hidden="true" />
          <span className="sr-only sm:not-sr-only">Agregar</span>
        </button>
      </form>

      {inactivas.length > 0 && (
        <div className="mt-4 border-t border-gray-100 pt-3">
          <button
            type="button"
            onClick={() => setVerInactivas((v) => !v)}
            aria-expanded={verInactivas}
            aria-controls={`${idBase}-inactivas`}
            className="flex w-full items-center justify-between rounded-lg py-1 text-xs font-semibold text-gray-500 transition-colors hover:text-gray-800"
          >
            <span>Desactivadas ({inactivas.length})</span>
            <ChevronDown size={16} aria-hidden="true" className={`transition-transform ${verInactivas ? 'rotate-180' : ''}`} />
          </button>
          {verInactivas && (
            <ul id={`${idBase}-inactivas`} className="mt-2 space-y-1.5">
              {inactivas.map((opcion) => (
                <li key={opcion.id} className="flex items-center justify-between gap-2 rounded-xl bg-gray-50 py-1.5 pl-3 pr-1.5">
                  <span className="min-w-0 truncate text-sm text-gray-500" title={opcion.nombre}>
                    {opcion.nombre}
                  </span>
                  <button
                    type="button"
                    onClick={() => onCambiarActivo(opcion, true)}
                    disabled={ocupado}
                    className={`${BOTON_SECUNDARIO} min-h-[2.5rem] flex-shrink-0 px-3 py-1.5 text-xs`}
                  >
                    <ArchiveRestore size={14} aria-hidden="true" /> Reactivar
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}

// ── Tarjeta de ajustes ──

type CampoAjuste = keyof Ajustes;
type ValoresAjustes = Record<CampoAjuste, string>;

const aTexto = (a: Ajustes): ValoresAjustes => ({
  anticipo_minimo_pct: String(a.anticipo_minimo_pct),
  dias_anticipacion_minima: String(a.dias_anticipacion_minima),
  semaforo_rojo_dias: String(a.semaforo_rojo_dias),
  semaforo_naranja_dias: String(a.semaforo_naranja_dias),
  semaforo_amarillo_dias: String(a.semaforo_amarillo_dias),
});

const mismosValores = (a: ValoresAjustes, b: ValoresAjustes): boolean =>
  (Object.keys(a) as CampoAjuste[]).every((c) => a[c].trim() === b[c].trim());

/** Mismas reglas que PUT /api/comandas/ajustes */
function validarAjustes(v: ValoresAjustes): { errores: Partial<Record<CampoAjuste, string>>; ajustes: Ajustes | null } {
  const errores: Partial<Record<CampoAjuste, string>> = {};
  const leer = (campo: CampoAjuste, min: number, max: number): number | null => {
    const t = v[campo].trim();
    if (t === '') {
      errores[campo] = 'Escribe un número';
      return null;
    }
    if (!/^\d+$/.test(t)) {
      errores[campo] = 'Usa un número entero, sin decimales';
      return null;
    }
    const n = Number(t);
    if (n < min || n > max) {
      errores[campo] = `Debe estar entre ${min} y ${max}`;
      return null;
    }
    return n;
  };

  const pct = leer('anticipo_minimo_pct', 0, 100);
  const anticipacion = leer('dias_anticipacion_minima', 0, 60);
  const rojo = leer('semaforo_rojo_dias', 0, 90);
  const naranja = leer('semaforo_naranja_dias', 0, 90);
  const amarillo = leer('semaforo_amarillo_dias', 0, 90);
  if (rojo !== null && naranja !== null && naranja <= rojo) {
    errores.semaforo_naranja_dias = `Debe ser mayor que «${ETIQUETA_SEMAFORO.rojo}» (${rojo})`;
  }
  if (naranja !== null && amarillo !== null && amarillo <= naranja) {
    errores.semaforo_amarillo_dias = `Debe ser mayor que «${ETIQUETA_SEMAFORO.naranja}» (${naranja})`;
  }

  if (pct === null || anticipacion === null || rojo === null || naranja === null || amarillo === null || Object.keys(errores).length > 0) {
    return { errores, ajustes: null };
  }
  return {
    errores,
    ajustes: {
      anticipo_minimo_pct: pct,
      dias_anticipacion_minima: anticipacion,
      semaforo_rojo_dias: rojo,
      semaforo_naranja_dias: naranja,
      semaforo_amarillo_dias: amarillo,
    },
  };
}

/** Texto del rango de días de un color del semáforo */
function rango(desde: number, hasta: number): string {
  if (desde === hasta) return desde === 0 ? 'Se entrega hoy' : desde === 1 ? 'Se entrega mañana' : `Faltan ${desde} días`;
  if (desde === 0) return hasta === 1 ? 'Se entrega hoy o mañana' : `De hoy a ${hasta} días`;
  if (hasta === desde + 1) return `Faltan ${desde} o ${hasta} días`;
  return `Faltan de ${desde} a ${hasta} días`;
}

function VistaPreviaSemaforo({ ajustes }: { ajustes: Ajustes | null }) {
  if (!ajustes) {
    return (
      <div className="flex items-start gap-2 rounded-2xl border border-dashed border-gray-200 p-4 text-sm text-gray-500">
        <AlertTriangle size={16} className="mt-0.5 flex-shrink-0 text-amber-500" aria-hidden="true" />
        Corrige los valores marcados para ver cómo se pintará la agenda.
      </div>
    );
  }
  const { semaforo_rojo_dias: r, semaforo_naranja_dias: n, semaforo_amarillo_dias: a } = ajustes;
  const niveles: { semaforo: Semaforo; texto: string; peso: number }[] = [
    { semaforo: 'vencida', texto: 'La fecha de entrega ya pasó', peso: 2 },
    { semaforo: 'rojo', texto: rango(0, r), peso: r + 1 },
    { semaforo: 'naranja', texto: rango(r + 1, n), peso: n - r },
    { semaforo: 'amarillo', texto: rango(n + 1, a), peso: a - n },
    { semaforo: 'verde', texto: `Faltan más de ${a} días`, peso: Math.max(3, Math.round((a + 1) / 3)) },
  ];

  return (
    <div className="rounded-2xl border border-gray-100 bg-gray-50/70 p-4">
      <p className="text-sm font-semibold text-gray-700">Vista previa</p>
      <p className="mb-3 text-xs text-gray-500">Así se pintan las comandas activas en la agenda según los días que faltan.</p>
      <div className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
        {niveles.map((nivel) => (
          <div
            key={nivel.semaforo}
            className={ESTILO_SEMAFORO[nivel.semaforo].franja}
            style={{ flexGrow: nivel.peso, flexBasis: 0, minWidth: '0.75rem' }}
          />
        ))}
      </div>
      <ul className="mt-4 space-y-2">
        {niveles.map((nivel) => (
          <li key={nivel.semaforo} className="flex items-center justify-between gap-3">
            <span className={`flex-shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${ESTILO_SEMAFORO[nivel.semaforo].chip}`}>
              {ETIQUETA_SEMAFORO[nivel.semaforo]}
            </span>
            <span className="text-right text-sm text-gray-600">{nivel.texto}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface CampoNumeroProps {
  id: string;
  etiqueta: string;
  valor: string;
  sufijo: string;
  error?: string;
  ayuda?: string;
  punto?: string;
  onCambio: (valor: string) => void;
}

function CampoNumero({ id, etiqueta, valor, sufijo, error, ayuda, punto, onCambio }: CampoNumeroProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 flex items-center gap-2 text-sm font-semibold text-gray-700">
        {punto && <span className={`h-2.5 w-2.5 flex-shrink-0 rounded-full ${punto}`} aria-hidden="true" />}
        {etiqueta}
      </label>
      <div className="flex items-center gap-2">
        {/* Ancho fijo: el campo es de 1 a 3 cifras y el sufijo queda en una línea */}
        <div className="w-24 flex-none">
          <input
            id={id}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={valor}
            maxLength={3}
            onChange={(e) => onCambio(e.target.value.replace(/\D/g, ''))}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${id}-error` : ayuda ? `${id}-ayuda` : undefined}
            className={`${claseEntrada(Boolean(error), 'px-3')} text-center font-semibold tabular-nums`}
          />
        </div>
        <span className="text-sm text-gray-500">{sufijo}</span>
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-xs font-medium text-red-600">
          {error}
        </p>
      ) : ayuda ? (
        <p id={`${id}-ayuda`} className="mt-1.5 text-xs text-gray-500">
          {ayuda}
        </p>
      ) : null}
    </div>
  );
}

interface TarjetaAjustesProps {
  ajustes: Ajustes;
  onGuardar: (ajustes: Ajustes) => Promise<boolean>;
}

const SEMAFORO_CAMPOS: { campo: CampoAjuste; semaforo: Semaforo }[] = [
  { campo: 'semaforo_rojo_dias', semaforo: 'rojo' },
  { campo: 'semaforo_naranja_dias', semaforo: 'naranja' },
  { campo: 'semaforo_amarillo_dias', semaforo: 'amarillo' },
];

function TarjetaAjustes({ ajustes, onGuardar }: TarjetaAjustesProps) {
  const [valores, setValores] = useState<ValoresAjustes>(() => aTexto(ajustes));
  const [base, setBase] = useState<Ajustes>(ajustes);
  const [guardando, setGuardando] = useState(false);

  // Si llegan ajustes nuevos del servidor y no hay cambios sin guardar, se muestran
  if (ajustes !== base) {
    if (mismosValores(valores, aTexto(base))) setValores(aTexto(ajustes));
    setBase(ajustes);
  }

  const { errores, ajustes: validos } = validarAjustes(valores);
  const sucio = !mismosValores(valores, aTexto(ajustes));
  const cambiar = (campo: CampoAjuste, valor: string) => setValores((v) => ({ ...v, [campo]: valor }));

  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validos || !sucio || guardando) return;
    setGuardando(true);
    const ok = await onGuardar(validos);
    setGuardando(false);
    if (ok) setValores(aTexto(validos));
  };

  return (
    <section aria-labelledby="ajustes-titulo" className="tarjeta-admin p-4 anim-aparicion sm:p-6">
      <div className="mb-5 flex items-start gap-3">
        <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-pier-verde/10 text-pier-verde-oscuro">
          <Gauge size={20} aria-hidden="true" />
        </span>
        <div>
          <h3 id="ajustes-titulo" className="font-bold text-gray-800">
            Ajustes
          </h3>
          <p className="text-xs text-gray-500">Anticipo mínimo, días de anticipación y colores del semáforo de la agenda</p>
        </div>
      </div>

      <form onSubmit={(e) => void enviar(e)} noValidate>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <CampoNumero
                id="ajuste-anticipo"
                etiqueta="Anticipo mínimo"
                sufijo="% del total"
                valor={valores.anticipo_minimo_pct}
                error={errores.anticipo_minimo_pct}
                ayuda="Al capturar, el anticipo no puede ser menor"
                onCambio={(v) => cambiar('anticipo_minimo_pct', v)}
              />
              <CampoNumero
                id="ajuste-anticipacion"
                etiqueta="Anticipación recomendada"
                sufijo="días"
                valor={valores.dias_anticipacion_minima}
                error={errores.dias_anticipacion_minima}
                ayuda="Con menos días se avisa al capturar (no se bloquea)"
                onCambio={(v) => cambiar('dias_anticipacion_minima', v)}
              />
            </div>

            <fieldset>
              <legend className="mb-1 text-sm font-bold text-gray-800">Semáforo de la agenda</legend>
              <p className="mb-3 text-xs text-gray-500">
                Hasta cuántos días antes de la entrega se pinta cada color. Cada número debe ser mayor que el anterior (máximo 90).
              </p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {SEMAFORO_CAMPOS.map(({ campo, semaforo }) => (
                  <CampoNumero
                    key={campo}
                    id={`ajuste-${semaforo}`}
                    etiqueta={`${ETIQUETA_SEMAFORO[semaforo]} hasta`}
                    sufijo="días"
                    punto={ESTILO_SEMAFORO[semaforo].punto}
                    valor={valores[campo]}
                    error={errores[campo]}
                    onCambio={(v) => cambiar(campo, v)}
                  />
                ))}
              </div>
            </fieldset>
          </div>

          <VistaPreviaSemaforo ajustes={validos} />
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2 border-t border-gray-100 pt-4 sm:flex-row sm:items-center sm:justify-end">
          {sucio && (
            <button type="button" onClick={() => setValores(aTexto(ajustes))} disabled={guardando} className={BOTON_SECUNDARIO}>
              <Undo2 size={16} aria-hidden="true" /> Deshacer cambios
            </button>
          )}
          <button type="submit" disabled={!sucio || !validos || guardando} className={`${BOTON_PRIMARIO} min-h-[2.75rem]`}>
            {guardando ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Save size={16} aria-hidden="true" />}
            {guardando ? 'Guardando…' : 'Guardar ajustes'}
          </button>
        </div>
      </form>
    </section>
  );
}

// ── Página ──

export default function OpcionesComandas() {
  const base = useBaseComandas();
  const [opciones, setOpciones] = useState<OpcionAdmin[]>([]);
  const [ajustes, setAjustes] = useState<Ajustes | null>(null);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  // Qué tarjetas tienen un cambio en curso. Cada tarjeta se bloquea sola: un
  // cambio en Sabores no libera ni bloquea a Tamaños.
  const [ocupados, setOcupados] = useState<ReadonlySet<Ocupacion>>(() => new Set());
  const ocupadosRef = useRef(new Set<Ocupacion>());
  /** Sube con cada cambio propio: un refresco que salió antes ya no debe pisarlo */
  const cambiosPropios = useRef(0);
  const { aviso, mostrar, cerrar } = useAviso();

  const cargar = useCallback(async (silencioso = false) => {
    if (!silencioso) {
      setCargando(true);
      setErrorCarga(null);
    }
    const generacion = cambiosPropios.current;
    try {
      const [respOpciones, respCatalogo] = await Promise.all([
        pedir<RespuestaOpciones>('/opciones'),
        pedir<RespuestaCatalogo>('/catalogo'),
      ]);
      // Si mientras tanto hubo un cambio aquí, sus datos ganan: el siguiente refresco trae lo demás
      if (silencioso && (ocupadosRef.current.size > 0 || generacion !== cambiosPropios.current)) return;
      setOpciones(respOpciones.opciones);
      setAjustes(respCatalogo.ajustes);
    } catch (error) {
      if (!silencioso) setErrorCarga(mensajeError(error));
    } finally {
      if (!silencioso) setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  // Si otra persona cambia opciones, aparecen solas (sin pisar un cambio en curso)
  useAutoRefresh(() => {
    if (ocupadosRef.current.size === 0) void cargar(true);
  }, 60000);

  /** Marca la tarjeta como ocupada; false si ya tenía un cambio en curso */
  const ocupar = (que: Ocupacion): boolean => {
    if (ocupadosRef.current.has(que)) return false;
    ocupadosRef.current.add(que);
    cambiosPropios.current += 1;
    setOcupados(new Set(ocupadosRef.current));
    return true;
  };

  const liberar = (que: Ocupacion) => {
    ocupadosRef.current.delete(que);
    setOcupados(new Set(ocupadosRef.current));
  };

  const reemplazar = (opcion: OpcionAdmin) =>
    setOpciones((lista) => (lista.some((o) => o.id === opcion.id) ? lista.map((o) => (o.id === opcion.id ? opcion : o)) : [...lista, opcion]));

  const agregar = async (tipo: TipoOpcion, nombre: string): Promise<string | null> => {
    if (!ocupar(tipo)) return ESPERA;
    try {
      const r = await pedir<RespuestaOpcion>('/opciones', { metodo: 'POST', cuerpo: { tipo, nombre } });
      reemplazar(r.opcion);
      mostrar(r.message ?? `Se agregó «${r.opcion.nombre}»`, 'exito');
      return null;
    } catch (error) {
      return mensajeError(error);
    } finally {
      liberar(tipo);
    }
  };

  const renombrar = async (opcion: OpcionAdmin, nombre: string): Promise<string | null> => {
    if (!ocupar(opcion.tipo)) return ESPERA;
    try {
      const r = await pedir<RespuestaOpcion>(`/opciones/${opcion.id}`, { metodo: 'PUT', cuerpo: { nombre } });
      reemplazar(r.opcion);
      mostrar('Nombre actualizado. Las comandas ya capturadas conservan el nombre anterior.', 'exito');
      return null;
    } catch (error) {
      return mensajeError(error);
    } finally {
      liberar(opcion.tipo);
    }
  };

  const mover = async (opcion: OpcionAdmin, direccion: -1 | 1) => {
    const activas = opciones.filter((o) => o.tipo === opcion.tipo && o.activo).sort(porOrden);
    const i = activas.findIndex((o) => o.id === opcion.id);
    const j = i + direccion;
    if (i < 0 || j < 0 || j >= activas.length || !ocupar(opcion.tipo)) return;
    const nuevas = [...activas];
    [nuevas[i], nuevas[j]] = [nuevas[j], nuevas[i]];
    // Se numeran de nuevo 1, 2, 3…: así también se corrigen órdenes repetidos
    const cambios = nuevas.map((o, k) => ({ opcion: o, orden: k + 1 })).filter((c) => c.opcion.orden !== c.orden);
    const nuevoOrden = new Map(cambios.map((c) => [c.opcion.id, c.orden]));
    setOpciones((lista) => lista.map((o) => (nuevoOrden.has(o.id) ? { ...o, orden: nuevoOrden.get(o.id) ?? o.orden } : o)));

    try {
      for (const c of cambios) {
        await pedir<RespuestaOpcion>(`/opciones/${c.opcion.id}`, { metodo: 'PUT', cuerpo: { orden: c.orden } });
      }
    } catch (error) {
      mostrar(mensajeError(error), 'error');
      liberar(opcion.tipo);
      // Lo que sí se guardó y lo que no: se vuelve a leer del servidor
      await cargar(true);
      return;
    }
    liberar(opcion.tipo);
    // El foco vuelve al mismo botón (o al otro si este quedó deshabilitado)
    window.requestAnimationFrame(() => {
      const mismo = document.getElementById(`mover-${opcion.id}-${direccion < 0 ? 'arriba' : 'abajo'}`);
      const otro = document.getElementById(`mover-${opcion.id}-${direccion < 0 ? 'abajo' : 'arriba'}`);
      if (mismo instanceof HTMLButtonElement && !mismo.disabled) mismo.focus();
      else otro?.focus();
    });
  };

  const cambiarActivo = async (opcion: OpcionAdmin, activo: boolean) => {
    if (!ocupar(opcion.tipo)) {
      mostrar(ESPERA, 'info');
      return;
    }
    try {
      if (activo) {
        const r = await pedir<RespuestaOpcion>(`/opciones/${opcion.id}`, { metodo: 'PUT', cuerpo: { activo: true } });
        reemplazar(r.opcion);
        mostrar(`«${r.opcion.nombre}» vuelve a aparecer al capturar`, 'exito');
      } else {
        const r = await pedir<RespuestaBaja>(`/opciones/${opcion.id}`, { metodo: 'DELETE' });
        reemplazar(r.opcion ?? { ...opcion, activo: false });
        mostrar(`«${opcion.nombre}» ya no aparecerá al capturar`, 'exito', {
          etiqueta: 'Deshacer',
          alHacer: () => void cambiarActivo({ ...opcion, activo: false }, true),
        });
      }
    } catch (error) {
      // p. ej. 400 "Debe quedar al menos una opción…" o 409 si ya existe una activa con ese nombre
      mostrar(mensajeError(error), 'error');
    } finally {
      liberar(opcion.tipo);
    }
  };

  const guardarAjustes = async (nuevos: Ajustes): Promise<boolean> => {
    if (!ocupar('ajustes')) return false;
    try {
      const r = await pedir<RespuestaAjustes>('/ajustes', { metodo: 'PUT', cuerpo: nuevos });
      setAjustes(r.ajustes);
      mostrar(r.message ?? 'Ajustes guardados', 'exito');
      return true;
    } catch (error) {
      mostrar(mensajeError(error), 'error');
      return false;
    } finally {
      liberar('ajustes');
    }
  };

  const volver = (
    <Link to={`${base}/comandas`} className={BOTON_SECUNDARIO}>
      <ArrowLeft size={16} aria-hidden="true" /> Volver a comandas
    </Link>
  );

  if (cargando) {
    return (
      <div className="space-y-6" role="status" aria-label="Cargando las opciones de comandas">
        <div className="h-16 esqueleto" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="h-72 esqueleto" />
          <div className="h-72 esqueleto" />
          <div className="h-72 esqueleto" />
          <div className="h-72 esqueleto" />
        </div>
        <div className="h-80 esqueleto" />
      </div>
    );
  }

  if (errorCarga) {
    return (
      <div className="space-y-6">
        <EncabezadoPagina titulo="Opciones de comandas" icono={SlidersHorizontal} acento="bg-pier-dorado/15 text-pier-dorado-oscuro" acciones={volver} />
        <div className="tarjeta-admin mx-auto max-w-lg p-8 text-center anim-aparicion" role="alert">
          <AlertTriangle size={40} className="mx-auto mb-3 text-amber-500" aria-hidden="true" />
          <h3 className="text-lg font-bold text-gray-800">No se pudieron cargar las opciones</h3>
          <p className="mt-1 text-sm text-gray-500">{errorCarga}</p>
          <button type="button" onClick={() => void cargar()} className={`${BOTON_PRIMARIO} mt-5`}>
            <RefreshCw size={16} aria-hidden="true" /> Reintentar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Opciones de comandas"
        subtitulo="Lo que se elige al capturar un pastel y las reglas de anticipo y del semáforo"
        icono={SlidersHorizontal}
        acento="bg-pier-dorado/15 text-pier-dorado-oscuro"
        acciones={volver}
      />

      <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-3 text-sm text-blue-900 anim-aparicion">
        <Info size={18} className="mt-0.5 flex-shrink-0 text-blue-600" aria-hidden="true" />
        <p>
          Renombrar o desactivar una opción no cambia las comandas ya capturadas: conservan el texto con el que se tomaron. El
          orden de cada lista es el que se ve al capturar.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lista-escalonada">
        {TIPOS.map((meta) => (
          <TarjetaOpciones
            key={meta.tipo}
            meta={meta}
            opciones={opciones.filter((o) => o.tipo === meta.tipo)}
            ocupado={ocupados.has(meta.tipo)}
            onAgregar={(nombre) => agregar(meta.tipo, nombre)}
            onRenombrar={renombrar}
            onMover={(opcion, direccion) => void mover(opcion, direccion)}
            onCambiarActivo={(opcion, activo) => void cambiarActivo(opcion, activo)}
          />
        ))}
      </div>

      {ajustes && <TarjetaAjustes ajustes={ajustes} onGuardar={guardarAjustes} />}

      <Aviso aviso={aviso} onCerrar={cerrar} />
    </div>
  );
}
