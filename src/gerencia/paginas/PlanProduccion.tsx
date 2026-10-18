import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CakeSlice, PackageOpen, Printer, RefreshCw } from 'lucide-react';
import Aviso from '../../components/admin/Aviso';
import Boton from '../../components/admin/Boton';
import EncabezadoPagina from '../../components/admin/EncabezadoPagina';
import EstadoVacio from '../../components/admin/EstadoVacio';
import FranjaKpi, { type CifraKpi } from '../../components/admin/FranjaKpi';
import Insignia from '../../components/admin/Insignia';
import Segmentado, { type OpcionSegmentado } from '../../components/admin/Segmentado';
import { clasesTabla } from '../../components/admin/clasesTabla';
import type { AreaProduccion } from '../../comandas/tipos';
import { AREAS, ETIQUETA_AREA, horaLegible } from '../../comandas/utilidades';
import {
  API_URL, aNumero, aTexto, diasDelRango, encabezados, entero, esAborto, fechaLarga, hoyNegocio, sumarDias, textoError,
} from '../../direccion/componentes/ventas/utilidadesVentas';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import { decodificarSanitizado } from '../../utils/etiquetasAuditoria';

// Plan de producción (contrato Diseno_Panel_Personal.md §3.14 y §4.7): qué
// preparar el día elegido. Junta la venta en línea que estima el modelo
// oficial, lo apartado en pedidos y comandas para ese día y los pasteles por
// encargo. El día vive en ?fecha= (por defecto, mañana) y llega hasta 60 días
// después, el mismo horizonte que la agenda de comandas. Al imprimir sale una
// hoja: los productos en columnas compactas y sin controles.

const AREA = '/gerencia';
/** Días hacia adelante que acepta GET /api/demanda/plan */
const HORIZONTE_DIAS = 60;
const REFRESCO_MS = 60000;
const FECHA_ISO = /^\d{4}-\d{2}-\d{2}$/;

// ── Datos ──

interface TotalesPlan {
  estimado: number;
  apartadoPedidos: number;
  apartadoComandas: number;
  aPreparar: number;
  pasteles: number;
}

interface ProductoPlan {
  productoId: number;
  nombre: string;
  categoria: string;
  estimado: number;
  apartadoPedidos: number;
  apartadoComandas: number;
  aPreparar: number;
  /** Existencia de venta en línea ahora: solo de referencia */
  existencia: number;
}

interface PastelPlan {
  comandaId: number;
  folio: number;
  /** 'HH:MM' */
  hora: string;
  cliente: string;
  cantidad: number;
  sabor: string;
  tamano: string;
  forma: string;
  pisos: number;
  decoracion: string;
  leyenda: string | null;
  enterado: Record<AreaProduccion, boolean>;
}

interface PlanDia {
  /** Nombre del festivo si el día lo es; null si no */
  festivo: string | null;
  /** La fecha queda fuera del periodo con que se entrenó el modelo */
  fueraDeHorizonte: boolean;
  totales: TotalesPlan;
  /** Ordenados por a_preparar desc y nombre (el servidor ya los ordena) */
  productos: ProductoPlan[];
  /** Por hora de entrega y folio */
  pasteles: PastelPlan[];
}

/** Respuesta tal como llega (los montos y conteos pueden venir como texto) */
interface RespuestaPlan {
  success?: boolean;
  message?: string;
  calendario?: { festivo?: unknown; nombre_festivo?: unknown } | null;
  horizonte?: { fuera?: unknown } | null;
  totales?: {
    estimado?: unknown;
    apartado_pedidos?: unknown;
    apartado_comandas?: unknown;
    a_preparar?: unknown;
    pasteles?: unknown;
  } | null;
  productos?: {
    producto_id?: unknown;
    nombre?: unknown;
    categoria?: unknown;
    estimado?: unknown;
    apartado_pedidos?: unknown;
    apartado_comandas?: unknown;
    a_preparar?: unknown;
    existencia?: unknown;
  }[] | null;
  pasteles?: {
    comanda_id?: unknown;
    folio?: unknown;
    hora_entrega?: unknown;
    cliente_nombre?: unknown;
    cantidad?: unknown;
    sabor?: unknown;
    tamano?: unknown;
    forma?: unknown;
    num_pisos?: unknown;
    decoracion?: unknown;
    leyenda?: unknown;
    enterado?: { hornos?: unknown; decoracion?: unknown } | null;
  }[] | null;
}

const leerPlan = (d: RespuestaPlan): PlanDia => {
  const t = d.totales ?? {};
  return {
    festivo: d.calendario?.festivo === true ? aTexto(d.calendario.nombre_festivo, 'un día festivo') : null,
    fueraDeHorizonte: d.horizonte?.fuera === true,
    totales: {
      estimado: aNumero(t.estimado),
      apartadoPedidos: aNumero(t.apartado_pedidos),
      apartadoComandas: aNumero(t.apartado_comandas),
      aPreparar: aNumero(t.a_preparar),
      pasteles: aNumero(t.pasteles),
    },
    // Los nombres del catálogo se guardan con el escapado del sanitizador
    productos: (d.productos ?? []).map((p) => ({
      productoId: aNumero(p.producto_id),
      nombre: decodificarSanitizado(aTexto(p.nombre, 'Producto sin nombre')),
      categoria: decodificarSanitizado(aTexto(p.categoria, 'Sin categoría')),
      estimado: aNumero(p.estimado),
      apartadoPedidos: aNumero(p.apartado_pedidos),
      apartadoComandas: aNumero(p.apartado_comandas),
      aPreparar: aNumero(p.a_preparar),
      existencia: aNumero(p.existencia),
    })),
    // Los textos de comandas llegan tal cual (esa ruta no pasa por el sanitizador)
    pasteles: (d.pasteles ?? []).map((p) => ({
      comandaId: aNumero(p.comanda_id),
      folio: aNumero(p.folio),
      hora: aTexto(p.hora_entrega),
      cliente: aTexto(p.cliente_nombre, 'Cliente sin nombre'),
      cantidad: aNumero(p.cantidad),
      sabor: aTexto(p.sabor),
      tamano: aTexto(p.tamano),
      forma: aTexto(p.forma),
      pisos: aNumero(p.num_pisos),
      decoracion: aTexto(p.decoracion),
      leyenda: aTexto(p.leyenda) || null,
      enterado: { hornos: p.enterado?.hornos === true, decoracion: p.enterado?.decoracion === true },
    })),
  };
};

async function pedirPlan(fecha: string, signal: AbortSignal): Promise<PlanDia> {
  const res = await fetch(`${API_URL}/api/demanda/plan?fecha=${encodeURIComponent(fecha)}`, { headers: encabezados(), signal });
  let datos: RespuestaPlan | null = null;
  try {
    datos = (await res.json()) as RespuestaPlan;
  } catch (e) {
    if (esAborto(e)) throw e;
  }
  if (!res.ok || !datos?.success) {
    throw new Error(datos?.message || 'No se pudo calcular el plan de producción. Intenta de nuevo.');
  }
  return leerPlan(datos);
}

// ── Fechas ──

/** 'YYYY-MM-DD' real (no 31 de febrero) entre desde y hasta, ambos incluidos */
const fechaEnRango = (valor: string, desde: string, hasta: string): boolean =>
  FECHA_ISO.test(valor) && sumarDias(valor, 0) === valor && valor >= desde && valor <= hasta;

type Atajo = 'hoy' | 'manana' | 'pasado' | 'otro';

// 'otro' no es opción: con un día del calendario ninguna queda marcada
const ATAJOS: readonly OpcionSegmentado<Atajo>[] = [
  { valor: 'hoy', etiqueta: 'Hoy' },
  { valor: 'manana', etiqueta: 'Mañana' },
  { valor: 'pasado', etiqueta: 'Pasado mañana' },
];

const DIAS_ATAJO: Record<Exclude<Atajo, 'otro'>, number> = { hoy: 0, manana: 1, pasado: 2 };

/** "1 × Tres leches · 25 personas · Circular · 2 pisos · Elaborada" */
const descripcionPastel = (p: PastelPlan): string =>
  [
    `${entero(p.cantidad)} × ${p.sabor || 'Pastel'}`,
    p.tamano,
    p.forma,
    p.pisos > 0 ? (p.pisos === 1 ? '1 piso' : `${entero(p.pisos)} pisos`) : '',
    p.decoracion,
  ].filter(Boolean).join(' · ');

/** "2 en pedidos · 1 en comandas" */
const desgloseApartado = (p: ProductoPlan): string =>
  [
    p.apartadoPedidos > 0 ? `${entero(p.apartadoPedidos)} en pedidos` : '',
    p.apartadoComandas > 0 ? `${entero(p.apartadoComandas)} en comandas` : '',
  ].filter(Boolean).join(' · ');

const RenglonesGrises = ({ cuantos }: { cuantos: number }) => (
  <div className="space-y-4 px-5 py-4" aria-hidden="true">
    {Array.from({ length: cuantos }, (_, i) => <div key={i} className="h-4 rounded bg-stone-100" />)}
  </div>
);

const CLASE_FECHA =
  'h-9 rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-900 focus:border-acento focus:outline-none focus:ring-1 focus:ring-acento';

// ── Página ──

const PlanProduccion = () => {
  const idFecha = useId();
  const idDia = useId();
  const idProductos = useId();
  const idImpresion = useId();
  const idPasteles = useId();
  const [params, setParams] = useSearchParams();

  const hoy = hoyNegocio();
  const manana = sumarDias(hoy, 1);
  const maximo = sumarDias(hoy, HORIZONTE_DIAS);
  const crudo = params.get('fecha') ?? '';
  // Un día ya pasado o más allá del horizonte (p. ej. un enlace viejo) cae en mañana
  const fecha = fechaEnRango(crudo, hoy, maximo) ? crudo : manana;
  const diasAdelante = diasDelRango(hoy, fecha) - 1;
  const atajo: Atajo = diasAdelante === 0 ? 'hoy' : diasAdelante === 1 ? 'manana' : diasAdelante === 2 ? 'pasado' : 'otro';
  const relativo = diasAdelante === 0
    ? 'Hoy'
    : diasAdelante === 1
      ? 'Mañana'
      : diasAdelante === 2 ? 'Pasado mañana' : `Dentro de ${entero(diasAdelante)} días`;

  const cambiarFecha = useCallback((nueva: string) => {
    setParams(
      (previos) => {
        const siguientes = new URLSearchParams(previos);
        siguientes.set('fecha', nueva);
        return siguientes;
      },
      { replace: true },
    );
  }, [setParams]);

  // El campo de fecha guarda lo que se teclea (al escribir el año pasa por
  // 0002, 0020…) y solo mueve el plan con un día válido del rango
  const [borrador, setBorrador] = useState(fecha);
  const [fechaMostrada, setFechaMostrada] = useState(fecha);
  if (fecha !== fechaMostrada) {
    setFechaMostrada(fecha);
    setBorrador(fecha);
  }
  const alEscribirFecha = (valor: string) => {
    setBorrador(valor);
    if (fechaEnRango(valor, hoy, maximo)) cambiarFecha(valor);
  };
  const borradorFuera = FECHA_ISO.test(borrador) && borrador >= '2000-01-01' && !fechaEnRango(borrador, hoy, maximo);

  // Cada respuesta se guarda con el día que se pidió: al cambiar de día no
  // se muestra el plan de otro día mientras llega el nuevo
  const [datos, setDatos] = useState<{ fecha: string; plan: PlanDia } | null>(null);
  const [falla, setFalla] = useState<{ fecha: string; mensaje: string } | null>(null);
  const controlador = useRef<AbortController | null>(null);
  const secuencia = useRef(0);
  const enVuelo = useRef(false);

  const cargar = useCallback(async (dia: string) => {
    controlador.current?.abort();
    const ctrl = new AbortController();
    controlador.current = ctrl;
    const turno = ++secuencia.current;
    enVuelo.current = true;
    try {
      const plan = await pedirPlan(dia, ctrl.signal);
      if (turno !== secuencia.current) return;
      setDatos({ fecha: dia, plan });
      setFalla(null);
    } catch (e) {
      if (esAborto(e) || turno !== secuencia.current) return;
      setFalla({ fecha: dia, mensaje: textoError(e) });
    } finally {
      if (turno === secuencia.current) enVuelo.current = false;
    }
  }, []);

  useEffect(() => {
    void cargar(fecha);
  }, [fecha, cargar]);

  useEffect(() => () => {
    // Invalida la respuesta pendiente al salir de la página
    secuencia.current += 1;
    controlador.current?.abort();
  }, []);

  // Refresco silencioso: si falla, se queda el plan que ya está en pantalla
  useAutoRefresh(() => {
    if (!enVuelo.current) void cargar(fecha);
  }, REFRESCO_MS);

  const reintentar = () => {
    setFalla(null);
    void cargar(fecha);
  };

  const plan = datos && datos.fecha === fecha ? datos.plan : null;
  const error = plan === null && falla && falla.fecha === fecha ? falla.mensaje : null;
  const t = plan?.totales;

  const cifras: CifraKpi[] = t
    ? [
        {
          etiqueta: 'A preparar (unidades)',
          valor: entero(t.aPreparar),
          nota: 'Lo que se pedirá en línea ese día, más lo ya apartado para ese día',
        },
        { etiqueta: 'Venta en línea estimada', valor: entero(t.estimado) },
        {
          etiqueta: 'Apartado en pedidos y comandas',
          valor: entero(t.apartadoPedidos + t.apartadoComandas),
          nota: `Pedidos ${entero(t.apartadoPedidos)} · comandas ${entero(t.apartadoComandas)}`,
        },
        { etiqueta: 'Pasteles por encargo', valor: entero(t.pasteles) },
      ]
    : [];

  return (
    <div className="space-y-6 print:space-y-3">
      <EncabezadoPagina
        titulo="Plan de producción"
        subtitulo={<span className="print:hidden">Lo que hay que preparar para el día que elijas.</span>}
        acciones={
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <Segmentado
              opciones={ATAJOS}
              valor={atajo}
              alCambiar={(elegido) => {
                if (elegido !== 'otro') cambiarFecha(sumarDias(hoy, DIAS_ATAJO[elegido]));
              }}
              etiqueta="Día del plan"
            />
            <label htmlFor={idFecha} className="sr-only">Otro día (hasta {HORIZONTE_DIAS} días después)</label>
            <input
              id={idFecha}
              type="date"
              min={hoy}
              max={maximo}
              value={borrador}
              onChange={(e) => alEscribirFecha(e.target.value)}
              aria-invalid={borradorFuera || undefined}
              className={CLASE_FECHA}
            />
            <Boton variante="secundario" icono={Printer} onClick={() => window.print()} disabled={plan === null}>
              Imprimir
            </Boton>
          </div>
        }
      />

      {borradorFuera && (
        <Aviso tono="aviso" className="print:hidden">
          Elige un día entre hoy y el {fechaLarga(maximo).toLowerCase()}.
        </Aviso>
      )}

      <section aria-labelledby={idDia} className="space-y-4 print:space-y-2">
        <h2 id={idDia} className="text-[15px] font-semibold text-stone-900">
          {fechaLarga(fecha)} <span className="font-normal text-stone-500">· {relativo}</span>
        </h2>

        {error ? (
          <Aviso
            tono="error"
            titulo="No se pudo calcular el plan"
            accion={<Boton variante="secundario" icono={RefreshCw} onClick={reintentar}>Reintentar</Boton>}
          >
            {error}
          </Aviso>
        ) : (
          <>
            {plan?.festivo && (
              <Aviso tono="info" className="print:py-1">Es {plan.festivo}: la estimación ya lo considera.</Aviso>
            )}
            {plan?.fueraDeHorizonte && (
              <Aviso tono="aviso" className="print:py-1">
                Esta fecha está fuera del periodo con que se entrenó el modelo: tómalo como orientación.
              </Aviso>
            )}
            <div className="print:hidden">
              <FranjaKpi cifras={cifras} cargando={plan === null} celdasCargando={4} etiqueta="Totales del plan" />
            </div>
            {/* En papel, las cifras en una sola línea */}
            {t && (
              <p className="hidden text-sm text-stone-700 print:block">
                A preparar: <strong className="tabular-nums">{entero(t.aPreparar)}</strong> unidades · Estimado en
                línea: <span className="tabular-nums">{entero(t.estimado)}</span> · Apartado:{' '}
                <span className="tabular-nums">{entero(t.apartadoPedidos + t.apartadoComandas)}</span> · Pasteles por
                encargo: <span className="tabular-nums">{entero(t.pasteles)}</span>
              </p>
            )}
          </>
        )}
      </section>

      {!error && (
        <>
          {/* En pantalla: tabla completa */}
          <section aria-labelledby={idProductos} className="tarjeta-admin min-w-0 overflow-hidden print:hidden">
            <div className="border-b border-stone-200 px-5 py-4">
              <h2 id={idProductos} className="text-[15px] font-semibold text-stone-900">Productos</h2>
              <p className="mt-0.5 text-sm text-stone-500">Ordenados por lo que hay que preparar.</p>
            </div>
            {plan === null ? (
              <RenglonesGrises cuantos={5} />
            ) : plan.productos.length === 0 ? (
              <EstadoVacio icono={PackageOpen} titulo="Sin producción estimada para este día" />
            ) : (
              <div className={clasesTabla.contenedorInterno}>
                <table className={clasesTabla.tabla}>
                  <thead className={clasesTabla.cabecera}>
                    <tr>
                      <th scope="col" className={clasesTabla.th}>Producto</th>
                      <th scope="col" className={`${clasesTabla.thNumero} hidden sm:table-cell`}>Estimado en línea</th>
                      <th scope="col" className={clasesTabla.thNumero}>Apartado</th>
                      <th scope="col" className={clasesTabla.thNumero}>A preparar</th>
                      <th scope="col" className={`${clasesTabla.thNumero} hidden md:table-cell`}>Existencia en línea ahora</th>
                    </tr>
                  </thead>
                  <tbody className={clasesTabla.cuerpo}>
                    {plan.productos.map((p) => {
                      const apartado = p.apartadoPedidos + p.apartadoComandas;
                      return (
                        <tr key={p.productoId} className={clasesTabla.fila}>
                          <td className="px-4 py-3">
                            <p className="font-medium text-stone-900">{p.nombre}</p>
                            <p className="text-xs text-stone-500">{p.categoria}</p>
                          </td>
                          <td className={`${clasesTabla.tdNumero} hidden sm:table-cell`}>{entero(p.estimado)}</td>
                          <td className={clasesTabla.tdNumero}>
                            {entero(apartado)}
                            {apartado > 0 && <p className="text-xs text-stone-500">{desgloseApartado(p)}</p>}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-stone-900">
                            {entero(p.aPreparar)}
                          </td>
                          <td className="hidden whitespace-nowrap px-4 py-3 text-right tabular-nums text-stone-500 md:table-cell">
                            {entero(p.existencia)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Al imprimir: lo que hay que preparar, en columnas compactas para que quepa en una hoja */}
          {plan && (
            <section aria-labelledby={idImpresion} className="hidden print:block">
              <h2 id={idImpresion} className="text-sm font-semibold text-stone-900">Productos a preparar</h2>
              {plan.productos.length === 0 ? (
                <p className="mt-1 text-sm text-stone-700">Sin producción estimada para este día.</p>
              ) : (
                <ul className="mt-1 columns-3 gap-x-6 text-xs text-stone-900">
                  {plan.productos.map((p) => (
                    <li
                      key={p.productoId}
                      className="flex break-inside-avoid items-baseline justify-between gap-2 border-b border-stone-200 py-px"
                    >
                      <span className="min-w-0">{p.nombre}</span>
                      <span className="font-semibold tabular-nums">{entero(p.aPreparar)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          <section
            aria-labelledby={idPasteles}
            className="tarjeta-admin min-w-0 overflow-hidden print:break-inside-avoid print:rounded-none print:border-0"
          >
            <div className="border-b border-stone-200 px-5 py-4 print:border-0 print:px-0 print:py-1">
              <h2 id={idPasteles} className="text-[15px] font-semibold text-stone-900 print:text-sm">Pasteles por encargo</h2>
            </div>
            {plan === null ? (
              <RenglonesGrises cuantos={2} />
            ) : plan.pasteles.length === 0 ? (
              <>
                <div className="print:hidden">
                  <EstadoVacio icono={CakeSlice} titulo="Sin pasteles por encargo para este día" />
                </div>
                <p className="hidden text-sm text-stone-700 print:block">Sin pasteles por encargo para este día.</p>
              </>
            ) : (
              <ul className="divide-y divide-stone-100">
                {plan.pasteles.map((p, i) => (
                  <li
                    key={`${p.comandaId}-${i}`}
                    className="flex flex-col gap-2 px-5 py-3 text-sm sm:flex-row sm:items-start sm:gap-4 print:flex-row print:gap-4 print:px-0 print:py-1"
                  >
                    <span className="flex-shrink-0 font-semibold tabular-nums text-stone-900 sm:w-20 print:w-20">
                      {horaLegible(p.hora)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-baseline gap-x-2">
                        <Link
                          to={`${AREA}/comandas/${p.comandaId}`}
                          className="font-semibold tabular-nums text-stone-900 hover:underline"
                        >
                          #{p.folio}
                        </Link>
                        <span className="min-w-0 break-words text-stone-700">{p.cliente}</span>
                      </p>
                      <p className="mt-0.5 break-words text-stone-700">{descripcionPastel(p)}</p>
                      {p.leyenda && (
                        <p className="mt-0.5 whitespace-pre-wrap break-words text-stone-500">Leyenda: «{p.leyenda}»</p>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-1.5 sm:flex-col sm:items-end print:flex-col print:items-end">
                      {AREAS.map((area) => (
                        <span key={area} className="inline-flex items-center gap-1.5 text-xs text-stone-500">
                          {ETIQUETA_AREA[area]}
                          <Insignia tono={p.enterado[area] ? 'positivo' : 'aviso'}>
                            {p.enterado[area] ? 'Enterado' : 'Sin enterado'}
                          </Insignia>
                        </span>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <p className="text-sm text-stone-500 print:text-xs">
            No incluye la venta de mostrador, que no se registra en el sistema. Ajusta con lo que quede en vitrina.
          </p>
        </>
      )}
    </div>
  );
};

export default PlanProduccion;
