import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Download, RefreshCw } from 'lucide-react';
import EncabezadoPagina from '../../components/admin/EncabezadoPagina';
import Segmentado, { type OpcionSegmentado } from '../../components/admin/Segmentado';
import FranjaKpi, { type CifraKpi } from '../../components/admin/FranjaKpi';
import Aviso from '../../components/admin/Aviso';
import Boton from '../../components/admin/Boton';
import EstadoVacio from '../../components/admin/EstadoVacio';
import { clasesTabla } from '../../components/admin/clasesTabla';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import { descargarCsv, lineaCsv } from '../../utils/csv';
import { decodificarSanitizado } from '../../utils/etiquetasAuditoria';
import BarrasVentas from '../componentes/ventas/BarrasVentas';
import GraficaVentas, { type PuntoVentas } from '../componentes/ventas/GraficaVentas';
import VentasPorCanal, { type CanalVentas } from '../componentes/ventas/VentasPorCanal';
import {
  API_URL, aNumero, aNumeroONulo, aTexto, diaHuejutla, diasDelRango, encabezados, entero, esAborto, fechaMedia, finDeMes,
  hoyNegocio, inicioDeMes, leerCanales, momentoNegocio, montoCsv, pesos, pesosCifra, rangoCorto,
  sumarDias, textoError, type CanalCrudo,
} from '../componentes/ventas/utilidadesVentas';

// Reportes de ventas de Dirección (contrato Diseno_Panel_Direccion.md §3 y
// §4.2): rango de fechas con atajos, cifras del rango, ventas por día,
// canal, categoría y producto, mejores clientes y CSV. Todo lo calcula el
// servidor (GET /api/reportes/ventas). La bitácora vive en /direccion/bitacora.

type Atajo = '7' | '30' | '90' | 'mes' | 'mes_anterior' | 'otro';

interface OpcionAtajo extends OpcionSegmentado<Atajo> {
  /** Texto del selector en pantallas angostas */
  larga: string;
}

const ATAJOS: readonly OpcionAtajo[] = [
  { valor: '7', etiqueta: '7 días', larga: 'Últimos 7 días' },
  { valor: '30', etiqueta: '30 días', larga: 'Últimos 30 días' },
  { valor: '90', etiqueta: '90 días', larga: 'Últimos 90 días' },
  { valor: 'mes', etiqueta: 'Este mes', larga: 'Este mes' },
  { valor: 'mes_anterior', etiqueta: 'Mes anterior', larga: 'Mes anterior' },
  { valor: 'otro', etiqueta: 'Otro rango', larga: 'Otro rango' },
];

interface Rango {
  desde: string;
  hasta: string;
}

const rangoDeAtajo = (atajo: Exclude<Atajo, 'otro'>, hoy: string): Rango => {
  switch (atajo) {
    case '7':
      return { desde: sumarDias(hoy, -6), hasta: hoy };
    case '30':
      return { desde: sumarDias(hoy, -29), hasta: hoy };
    case '90':
      return { desde: sumarDias(hoy, -89), hasta: hoy };
    case 'mes':
      return { desde: inicioDeMes(hoy), hasta: hoy };
    case 'mes_anterior': {
      const inicio = inicioDeMes(hoy, -1);
      return { desde: inicio, hasta: finDeMes(inicio) };
    }
  }
};

// Mismo tope que la API (más días responde 400)
const MAXIMO_DIAS = 366;
const ESPERA_FECHAS = 500;
const FILAS_INICIALES = 10;
const FECHA_ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Fecha completa: mientras se teclea, el año del campo pasa por 0002, 0020… */
const fechaCompleta = (valor: string): boolean => FECHA_ISO.test(valor) && valor >= '2000-01-01';

interface Totales {
  ventas: number;
  pedidos: number;
  /** null si no hubo pedidos en línea */
  ticket: number | null;
  reembolsos: number;
  ventasSucursal: number;
  comandasEntregadas: number;
  clientes: number;
}

interface FilaCategoria {
  categoria: string;
  unidades: number;
  ventas: number;
}

interface FilaProducto extends FilaCategoria {
  clave: string;
  nombre: string;
}

interface FilaCliente {
  clave: string;
  nombre: string;
  pedidos: number;
  ventas: number;
  /** 'YYYY-MM-DD' en Huejutla; '' si no llegó */
  ultimaCompra: string;
}

interface ReporteVentas {
  rango: Rango;
  totales: Totales;
  porDia: PuntoVentas[];
  porCanal: CanalVentas[];
  porCategoria: FilaCategoria[];
  porProducto: FilaProducto[];
  clientesTop: FilaCliente[];
}

/** Respuesta tal como llega (los montos pueden venir como texto) */
interface RespuestaVentas {
  success?: boolean;
  message?: string;
  rango?: { desde?: unknown; hasta?: unknown };
  totales?: {
    ventas?: unknown;
    pedidos?: unknown;
    ticket_promedio?: unknown;
    reembolsos?: unknown;
    ventas_sucursal?: unknown;
    comandas_entregadas?: unknown;
    clientes?: unknown;
  };
  por_dia?: { fecha?: unknown; ventas?: unknown; pedidos?: unknown }[];
  por_producto?: { producto_id?: unknown; nombre?: unknown; categoria?: unknown; unidades?: unknown; ventas?: unknown }[];
  por_categoria?: { categoria?: unknown; unidades?: unknown; ventas?: unknown }[];
  por_canal?: CanalCrudo[];
  clientes_top?: { usuario_id?: unknown; nombre?: unknown; pedidos?: unknown; ventas?: unknown; ultima_compra?: unknown }[];
}

const SIN_CATEGORIA = 'Sin categoría';

/** Nombres guardados desde el panel: la API los sanitiza al guardar ('&' → '&amp;', '/' → '&#x2F;'…) */
const nombreLegible = (valor: unknown, porDefecto: string): string => decodificarSanitizado(aTexto(valor, porDefecto));

const leerReporte = (pedido: Rango, d: RespuestaVentas): ReporteVentas => {
  const t = d.totales;
  return {
    rango: { desde: aTexto(d.rango?.desde, pedido.desde), hasta: aTexto(d.rango?.hasta, pedido.hasta) },
    totales: {
      ventas: aNumero(t?.ventas),
      pedidos: aNumero(t?.pedidos),
      ticket: aNumeroONulo(t?.ticket_promedio),
      reembolsos: aNumero(t?.reembolsos),
      ventasSucursal: aNumero(t?.ventas_sucursal),
      comandasEntregadas: aNumero(t?.comandas_entregadas),
      clientes: aNumero(t?.clientes),
    },
    porDia: (d.por_dia ?? [])
      .filter((p) => aTexto(p.fecha) !== '')
      .map((p) => ({ fecha: aTexto(p.fecha).slice(0, 10), ventas: aNumero(p.ventas), pedidos: aNumero(p.pedidos) })),
    porCanal: leerCanales(d.por_canal),
    porCategoria: (d.por_categoria ?? []).map((c) => ({
      categoria: nombreLegible(c.categoria, SIN_CATEGORIA),
      unidades: aNumero(c.unidades),
      ventas: aNumero(c.ventas),
    })),
    porProducto: (d.por_producto ?? []).map((p, i) => ({
      clave: `${aNumero(p.producto_id) || 'sin-id'}-${i}`,
      nombre: nombreLegible(p.nombre, 'Producto sin nombre'),
      categoria: nombreLegible(p.categoria, SIN_CATEGORIA),
      unidades: aNumero(p.unidades),
      ventas: aNumero(p.ventas),
    })),
    clientesTop: (d.clientes_top ?? []).map((c, i) => ({
      clave: `${aNumero(c.usuario_id) || 'sin-id'}-${i}`,
      nombre: nombreLegible(c.nombre, 'Cliente sin nombre'),
      pedidos: aNumero(c.pedidos),
      ventas: aNumero(c.ventas),
      ultimaCompra: diaHuejutla(aTexto(c.ultima_compra)),
    })),
  };
};

async function pedirVentas(rango: Rango, signal: AbortSignal): Promise<ReporteVentas> {
  const consulta = new URLSearchParams({ desde: rango.desde, hasta: rango.hasta });
  const res = await fetch(`${API_URL}/api/reportes/ventas?${consulta}`, { headers: encabezados(), signal });
  let datos: RespuestaVentas | null = null;
  try {
    datos = (await res.json()) as RespuestaVentas;
  } catch (e) {
    if (esAborto(e)) throw e;
  }
  if (!res.ok || !datos?.success) {
    throw new Error(datos?.message || 'No se pudo cargar el reporte de ventas. Intenta de nuevo.');
  }
  return leerReporte(rango, datos);
}

/** Ventas en línea (sin sucursal) entre clientes que compraron; null si nadie compró */
const gastoPorCliente = (t: Totales): number | null => (t.clientes > 0 ? (t.ventas - t.ventasSucursal) / t.clientes : null);

const CAMPO =
  'h-9 w-full min-w-0 rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-900 focus:border-acento focus:outline-none focus:ring-1 focus:ring-acento';
const ETIQUETA = 'mb-1.5 block text-sm font-medium text-stone-700';
const TITULO_SECCION = 'text-[15px] font-semibold text-stone-900';

const EncabezadoSeccion = ({ id, titulo, detalle }: { id: string; titulo: string; detalle?: string }) => (
  <div className="border-b border-stone-200 px-5 py-4">
    <h2 id={id} className={TITULO_SECCION}>{titulo}</h2>
    {detalle && <p className="mt-0.5 text-sm text-stone-500">{detalle}</p>}
  </div>
);

const PieMostrarMas = ({ total, todos, alCambiar }: { total: number; todos: boolean; alCambiar: () => void }) =>
  total > FILAS_INICIALES ? (
    <div className="border-t border-stone-200 px-5 py-3">
      <Boton variante="secundario" onClick={alCambiar} aria-expanded={todos}>
        {todos ? 'Mostrar menos' : `Mostrar los ${total}`}
      </Boton>
    </div>
  ) : null;

const ReportesVentas = () => {
  const [inicial] = useState(() => {
    const hoy = hoyNegocio();
    return { hoy, rango: rangoDeAtajo('30', hoy) };
  });
  const { hoy } = inicial;
  const [atajo, setAtajo] = useState<Atajo>('30');
  const [desde, setDesde] = useState(inicial.rango.desde);
  const [hasta, setHasta] = useState(inicial.rango.hasta);
  /** Rango aplicado (el que se pidió al servidor) */
  const [rango, setRango] = useState<Rango>(inicial.rango);
  const [reporte, setReporte] = useState<ReporteVentas | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [todosProductos, setTodosProductos] = useState(false);
  const [todosClientes, setTodosClientes] = useState(false);
  const [aviso, setAviso] = useState<{ texto: string; clave: number } | null>(null);

  const idAtajo = useId();
  const idDesde = useId();
  const idHasta = useId();
  const idErrorRango = useId();
  const idDia = useId();
  const idCanal = useId();
  const idCategoria = useId();
  const idProducto = useId();
  const idClientes = useId();

  const controlador = useRef<AbortController | null>(null);
  const secuencia = useRef(0);
  const enVuelo = useRef(false);

  const completas = fechaCompleta(desde) && fechaCompleta(hasta);
  const invertidas = completas && desde > hasta;
  const dias = completas && !invertidas ? diasDelRango(desde, hasta) : 0;
  let errorRango: string | null = null;
  if (invertidas) errorRango = '«Desde» es posterior a «Hasta»: corrige una de las dos fechas.';
  else if (dias > MAXIMO_DIAS) errorRango = `El rango máximo es de ${MAXIMO_DIAS} días; elegiste ${entero(dias)}.`;

  // Las fechas escritas a mano se aplican cuando se dejan de teclear
  useEffect(() => {
    if (!completas || errorRango) return;
    if (desde === rango.desde && hasta === rango.hasta) return;
    const espera = window.setTimeout(() => setRango({ desde, hasta }), ESPERA_FECHAS);
    return () => window.clearTimeout(espera);
  }, [desde, hasta, completas, errorRango, rango]);

  const elegirAtajo = (nuevo: Atajo) => {
    setAtajo(nuevo);
    if (nuevo === 'otro') return;
    const r = rangoDeAtajo(nuevo, hoy);
    setDesde(r.desde);
    setHasta(r.hasta);
    setRango(r);
  };

  // Una sola consulta viva: la más reciente gana y cancela la anterior. Con
  // un rango nuevo lo que hay se queda atenuado hasta que llega lo nuevo.
  const cargar = useCallback(async (silencioso: boolean) => {
    controlador.current?.abort();
    const ctrl = new AbortController();
    controlador.current = ctrl;
    const turno = ++secuencia.current;
    enVuelo.current = true;
    if (!silencioso) {
      setCargando(true);
      setError(null);
    }
    try {
      const nuevo = await pedirVentas(rango, ctrl.signal);
      if (turno !== secuencia.current) return;
      setReporte(nuevo);
      setError(null);
    } catch (e) {
      if (esAborto(e) || turno !== secuencia.current) return;
      if (!silencioso) {
        setReporte(null);
        setError(textoError(e));
      }
    } finally {
      if (turno === secuencia.current) {
        enVuelo.current = false;
        setCargando(false);
      }
    }
  }, [rango]);

  useEffect(() => {
    void cargar(false);
  }, [cargar]);

  useEffect(() => () => controlador.current?.abort(), []);

  // Un rango que llega hasta hoy cambia durante el día: se refresca solo
  useAutoRefresh(() => {
    if (!enVuelo.current) void cargar(true);
  }, 60000);

  const exportar = () => {
    if (!reporte) return;
    const { rango: r, totales: t } = reporte;
    const gasto = gastoPorCliente(t);
    const lineas = [
      lineaCsv(['Reporte de ventas - Pier Repostería']),
      lineaCsv([`Del ${r.desde} al ${r.hasta} (hora de Huejutla)`]),
      lineaCsv([`Generado: ${momentoNegocio()}`]),
      '',
      lineaCsv(['Resumen']),
      lineaCsv(['Concepto', 'Valor']),
      lineaCsv(['Ventas (ya descuenta reembolsos)', montoCsv(t.ventas)]),
      lineaCsv(['Ventas en sucursal (comandas entregadas)', montoCsv(t.ventasSucursal)]),
      lineaCsv(['Comandas entregadas', t.comandasEntregadas]),
      lineaCsv(['Pedidos en línea', t.pedidos]),
      lineaCsv(['Ticket promedio', t.ticket === null ? null : montoCsv(t.ticket)]),
      lineaCsv(['Clientes que compraron', t.clientes]),
      lineaCsv(['Gasto promedio por cliente', gasto === null ? null : montoCsv(gasto)]),
      lineaCsv(['Reembolsos', montoCsv(t.reembolsos)]),
      '',
      lineaCsv(['Ventas por día']),
      lineaCsv(['Fecha', 'Ventas', 'Pedidos']),
      ...reporte.porDia.map((p) => lineaCsv([p.fecha, montoCsv(p.ventas), p.pedidos ?? 0])),
      '',
      lineaCsv(['Ventas por canal']),
      lineaCsv(['Canal', 'Ventas', 'Pedidos o comandas']),
      ...reporte.porCanal.map((c) => lineaCsv([c.etiqueta, montoCsv(c.ventas), c.pedidos])),
      '',
      lineaCsv(['Ventas por categoría']),
      lineaCsv(['Categoría', 'Unidades', 'Ventas']),
      ...reporte.porCategoria.map((c) => lineaCsv([c.categoria, c.unidades, montoCsv(c.ventas)])),
      '',
      lineaCsv(['Ventas por producto']),
      lineaCsv(['Producto', 'Categoría', 'Unidades', 'Ventas']),
      ...reporte.porProducto.map((p) => lineaCsv([p.nombre, p.categoria, p.unidades, montoCsv(p.ventas)])),
      '',
      lineaCsv(['Mejores clientes']),
      lineaCsv(['Cliente', 'Pedidos', 'Ventas', 'Última compra']),
      ...reporte.clientesTop.map((c) => lineaCsv([c.nombre, c.pedidos, montoCsv(c.ventas), c.ultimaCompra || null])),
    ];
    descargarCsv(`ventas-${r.desde}-a-${r.hasta}.csv`, lineas);
    setAviso({ texto: 'Se descargó el reporte en CSV.', clave: Date.now() });
  };

  const t = reporte?.totales;
  const gasto = t ? gastoPorCliente(t) : null;
  const cifras: CifraKpi[] = t
    ? [
        {
          etiqueta: 'Ventas',
          valor: pesosCifra(t.ventas),
          nota: t.ventasSucursal > 0 ? `Incluye ${pesosCifra(t.ventasSucursal)} de sucursal` : 'Ya descuenta reembolsos',
        },
        { etiqueta: 'Pedidos en línea', valor: entero(t.pedidos), nota: 'Pagados y no cancelados' },
        {
          etiqueta: 'Ticket promedio',
          valor: t.ticket === null ? '—' : pesosCifra(t.ticket),
          nota: t.ticket === null ? 'Sin pedidos en línea' : 'Por pedido en línea',
        },
        { etiqueta: 'Clientes que compraron', valor: entero(t.clientes) },
        {
          etiqueta: 'Gasto promedio por cliente',
          valor: gasto === null ? '—' : pesosCifra(gasto),
          nota: 'Ventas en línea entre clientes',
        },
        { etiqueta: 'Reembolsos', valor: pesosCifra(t.reembolsos), nota: 'Aprobados o procesados' },
      ]
    : [];

  const productos = reporte ? (todosProductos ? reporte.porProducto : reporte.porProducto.slice(0, FILAS_INICIALES)) : [];
  const clientes = reporte ? (todosClientes ? reporte.clientesTop : reporte.clientesTop.slice(0, FILAS_INICIALES)) : [];
  const sinVentas = t !== undefined && t.pedidos === 0 && t.ventas === 0 && t.comandasEntregadas === 0;
  const atenuado = cargando && reporte !== null;
  const rangoVisible = reporte?.rango ?? rango;
  const diasVisibles = diasDelRango(rangoVisible.desde, rangoVisible.hasta);

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Reportes"
        subtitulo="Ventas por día, canal, categoría y producto, con los mejores clientes."
        acciones={
          <Boton variante="secundario" icono={Download} onClick={exportar} disabled={!reporte || cargando}>
            Exportar CSV
          </Boton>
        }
      />

      {/* El rango acota todo lo de abajo */}
      <section aria-label="Rango de fechas" className="tarjeta-admin p-4 sm:p-5">
        <div className="flex flex-wrap items-end gap-3">
          <div className="hidden lg:block">
            <Segmentado opciones={ATAJOS} valor={atajo} alCambiar={elegirAtajo} etiqueta="Periodo" />
          </div>
          <div className="w-full sm:w-52 lg:hidden">
            <label htmlFor={idAtajo} className={ETIQUETA}>Periodo</label>
            <select
              id={idAtajo}
              value={atajo}
              onChange={(e) => {
                const elegido = ATAJOS.find((a) => a.valor === e.target.value);
                if (elegido) elegirAtajo(elegido.valor);
              }}
              className={`${CAMPO} cursor-pointer`}
            >
              {ATAJOS.map((a) => <option key={a.valor} value={a.valor}>{a.larga}</option>)}
            </select>
          </div>
          <div className="w-[calc(50%-0.375rem)] sm:w-40">
            <label htmlFor={idDesde} className={ETIQUETA}>Desde</label>
            <input
              id={idDesde}
              type="date"
              value={desde}
              max={hasta || hoy}
              onChange={(e) => {
                setDesde(e.target.value);
                setAtajo('otro');
              }}
              aria-invalid={errorRango ? true : undefined}
              aria-describedby={errorRango ? idErrorRango : undefined}
              className={CAMPO}
            />
          </div>
          <div className="w-[calc(50%-0.375rem)] sm:w-40">
            <label htmlFor={idHasta} className={ETIQUETA}>Hasta</label>
            <input
              id={idHasta}
              type="date"
              value={hasta}
              min={desde || undefined}
              max={hoy}
              onChange={(e) => {
                setHasta(e.target.value);
                setAtajo('otro');
              }}
              aria-invalid={errorRango ? true : undefined}
              aria-describedby={errorRango ? idErrorRango : undefined}
              className={CAMPO}
            />
          </div>
        </div>
        {errorRango && (
          <p id={idErrorRango} role="alert" className="mt-3 text-sm text-red-700">
            {errorRango} Mientras tanto se muestra el rango anterior.
          </p>
        )}
        <p className="mt-3 text-sm text-stone-500" role="status" aria-live="polite">
          {cargando
            ? 'Cargando…'
            : `${rangoCorto(rangoVisible.desde, rangoVisible.hasta)} · ${entero(diasVisibles)} ${diasVisibles === 1 ? 'día' : 'días'}`}
        </p>
      </section>

      {error ? (
        <Aviso
          tono="error"
          titulo="No pudimos cargar el reporte"
          accion={
            <Boton variante="secundario" icono={RefreshCw} onClick={() => void cargar(false)}>
              Reintentar
            </Boton>
          }
        >
          {error}
        </Aviso>
      ) : (
        <div aria-busy={cargando} className={`space-y-6 transition-opacity ${atenuado ? 'opacity-60' : ''}`}>
          <FranjaKpi cifras={cifras} cargando={!reporte} celdasCargando={6} etiqueta="Cifras del rango" />

          <div className="grid gap-6 lg:grid-cols-3">
            <section aria-labelledby={idDia} className="tarjeta-admin min-w-0 p-5 lg:col-span-2">
              <h2 id={idDia} className={`${TITULO_SECCION} mb-4`}>Ventas por día</h2>
              {!reporte ? (
                <div className="h-[260px] rounded-lg bg-stone-100" aria-hidden="true" />
              ) : reporte.porDia.length === 0 ? (
                <EstadoVacio titulo="Sin ventas en este rango" descripcion="Prueba con un rango más amplio." />
              ) : (
                <GraficaVentas puntos={reporte.porDia} descripcion="Ventas de cada día del rango elegido" />
              )}
            </section>

            <section aria-labelledby={idCanal} className="tarjeta-admin min-w-0 p-5">
              <h2 id={idCanal} className={TITULO_SECCION}>Ventas por canal</h2>
              <p className="mt-0.5 text-sm text-stone-500">
                {t && t.comandasEntregadas > 0
                  ? `Sucursal: ${entero(t.comandasEntregadas)} ${t.comandasEntregadas === 1 ? 'comanda entregada' : 'comandas entregadas'}.`
                  : 'En línea para recoger, a domicilio y en sucursal.'}
              </p>
              <div className="mt-4">
                {!reporte ? (
                  <div className="space-y-4" aria-hidden="true">
                    {[0, 1, 2].map((i) => <div key={i} className="h-12 rounded bg-stone-100" />)}
                  </div>
                ) : reporte.porCanal.length === 0 ? (
                  <EstadoVacio titulo="Sin ventas en este rango" />
                ) : (
                  <VentasPorCanal canales={reporte.porCanal} />
                )}
              </div>
            </section>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <section aria-labelledby={idCategoria} className="tarjeta-admin min-w-0 p-5">
              <h2 id={idCategoria} className={TITULO_SECCION}>Por categoría</h2>
              <p className="mt-0.5 text-sm text-stone-500">En línea y en sucursal, sin descontar reembolsos.</p>
              <div className="mt-4">
                {!reporte ? (
                  <div className="space-y-4" aria-hidden="true">
                    {[0, 1, 2].map((i) => <div key={i} className="h-12 rounded bg-stone-100" />)}
                  </div>
                ) : reporte.porCategoria.length === 0 ? (
                  <EstadoVacio titulo="Sin ventas en este rango" />
                ) : (
                  <BarrasVentas
                    filas={reporte.porCategoria.map((c, i) => ({
                      clave: `${c.categoria}-${i}`,
                      etiqueta: c.categoria,
                      ventas: c.ventas,
                      detalle: `${entero(c.unidades)} ${c.unidades === 1 ? 'unidad' : 'unidades'}`,
                    }))}
                  />
                )}
              </div>
            </section>

            <section aria-labelledby={idProducto} className="tarjeta-admin min-w-0 overflow-hidden lg:col-span-2">
              <EncabezadoSeccion
                id={idProducto}
                titulo="Por producto"
                detalle={reporte && reporte.porProducto.length > 0 ? 'Los más vendidos del rango por importe, en línea y en sucursal.' : undefined}
              />
              {!reporte ? (
                <div className="h-40" aria-hidden="true" />
              ) : reporte.porProducto.length === 0 ? (
                <EstadoVacio titulo="Sin productos vendidos en este rango" />
              ) : (
                <>
                  <div className={clasesTabla.contenedorInterno}>
                    <table className={clasesTabla.tabla}>
                      <thead className={clasesTabla.cabecera}>
                        <tr>
                          <th scope="col" className={clasesTabla.th}>Producto</th>
                          <th scope="col" className={clasesTabla.th}>Categoría</th>
                          <th scope="col" className={clasesTabla.thNumero}>Unidades</th>
                          <th scope="col" className={clasesTabla.thNumero}>Ventas</th>
                        </tr>
                      </thead>
                      <tbody className={clasesTabla.cuerpo}>
                        {productos.map((p) => (
                          <tr key={p.clave} className={clasesTabla.fila}>
                            <td className={clasesTabla.tdPrincipal}>{p.nombre}</td>
                            <td className={clasesTabla.td}>{p.categoria}</td>
                            <td className={clasesTabla.tdNumero}>{entero(p.unidades)}</td>
                            <td className={clasesTabla.tdNumero}>{pesos(p.ventas)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <PieMostrarMas
                    total={reporte.porProducto.length}
                    todos={todosProductos}
                    alCambiar={() => setTodosProductos((v) => !v)}
                  />
                </>
              )}
            </section>
          </div>

          <section aria-labelledby={idClientes} className="tarjeta-admin min-w-0 overflow-hidden">
            <EncabezadoSeccion
              id={idClientes}
              titulo="Mejores clientes"
              detalle={reporte && reporte.clientesTop.length > 0 ? 'Quienes más compraron en línea en el rango.' : undefined}
            />
            {!reporte ? (
              <div className="h-40" aria-hidden="true" />
            ) : reporte.clientesTop.length === 0 ? (
              <EstadoVacio
                titulo="Nadie compró en línea en este rango"
                descripcion={sinVentas ? 'Prueba con un rango más amplio.' : undefined}
              />
            ) : (
              <>
                <div className={clasesTabla.contenedorInterno}>
                  <table className={clasesTabla.tabla}>
                    <thead className={clasesTabla.cabecera}>
                      <tr>
                        <th scope="col" className={clasesTabla.th}>Cliente</th>
                        <th scope="col" className={clasesTabla.thNumero}>Pedidos</th>
                        <th scope="col" className={clasesTabla.thNumero}>Ventas</th>
                        <th scope="col" className={clasesTabla.thNumero}>Última compra</th>
                      </tr>
                    </thead>
                    <tbody className={clasesTabla.cuerpo}>
                      {clientes.map((c) => (
                        <tr key={c.clave} className={clasesTabla.fila}>
                          <td className={clasesTabla.tdPrincipal}>{c.nombre}</td>
                          <td className={clasesTabla.tdNumero}>{entero(c.pedidos)}</td>
                          <td className={clasesTabla.tdNumero}>{pesos(c.ventas)}</td>
                          <td className={clasesTabla.tdNumero}>{c.ultimaCompra ? fechaMedia(c.ultimaCompra) : '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <PieMostrarMas
                  total={reporte.clientesTop.length}
                  todos={todosClientes}
                  alCambiar={() => setTodosClientes((v) => !v)}
                />
              </>
            )}
          </section>
        </div>
      )}

      {aviso && (
        <Aviso key={aviso.clave} tono="exito" flotante autoCerrarMs={3000} alCerrar={() => setAviso(null)}>
          {aviso.texto}
        </Aviso>
      )}
    </div>
  );
};

export default ReportesVentas;
