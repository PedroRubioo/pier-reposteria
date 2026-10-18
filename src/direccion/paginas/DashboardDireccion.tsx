import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, CircleCheck, RefreshCw } from 'lucide-react';
import EncabezadoPagina from '../../components/admin/EncabezadoPagina';
import Segmentado, { type OpcionSegmentado } from '../../components/admin/Segmentado';
import FranjaKpi, { type CifraKpi } from '../../components/admin/FranjaKpi';
import Aviso from '../../components/admin/Aviso';
import Boton from '../../components/admin/Boton';
import EstadoVacio from '../../components/admin/EstadoVacio';
import { usePestanaUrl } from '../../components/admin/usePestanaUrl';
import { useAreaPersonal } from '../../Empleado/turno/turno';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import GraficaVentas, { type PuntoVentas } from '../componentes/ventas/GraficaVentas';
import VentasPorCanal, { type CanalVentas } from '../componentes/ventas/VentasPorCanal';
import {
  API_URL, aNumero, aNumeroONulo, aTexto, encabezados, entero, esAborto, fechaLarga, hoyNegocio, leerCanales, pesosCifra,
  rangoCorto, textoError, variacionPct, type CanalCrudo,
} from '../componentes/ventas/utilidadesVentas';

// Resumen de Dirección (contrato Diseno_Panel_Direccion.md §3 y §4.1): las
// cifras las calcula el servidor (GET /api/reportes/resumen), comparadas con
// el MISMO tramo del periodo anterior. Aquí solo se muestran.
// En gerencia es el «Resumen de ventas» (Diseno_Panel_Personal.md §3.10).

type Periodo = 'semana' | 'mes' | 'trimestre' | 'anio';

// Dirección: mes, trimestre y año, con mes por defecto. Gerencia suma la
// semana (del lunes a hoy contra los mismos días de la semana pasada) y abre en ella
const PERIODOS_DIRECCION: readonly OpcionSegmentado<Periodo>[] = [
  { valor: 'mes', etiqueta: 'Mes' },
  { valor: 'trimestre', etiqueta: 'Trimestre' },
  { valor: 'anio', etiqueta: 'Año' },
];
const PERIODOS_GERENCIA: readonly OpcionSegmentado<Periodo>[] = [{ valor: 'semana', etiqueta: 'Semana' }, ...PERIODOS_DIRECCION];
const CLAVES_DIRECCION: readonly Periodo[] = PERIODOS_DIRECCION.map((p) => p.valor);
const CLAVES_GERENCIA: readonly Periodo[] = PERIODOS_GERENCIA.map((p) => p.valor);

/** null = sin dato (p. ej. ticket promedio de un periodo sin pedidos) */
interface Comparada {
  valor: number | null;
  anterior: number | null;
}

interface Pendiente {
  clave: string;
  etiqueta: string;
  cantidad: number;
  /** Ruta del módulo donde se resuelve; null si la API no manda una ruta de dirección */
  enlace: string | null;
}

interface Resumen {
  /** Periodo pedido (mientras llega otro, el que se ve sigue siendo este) */
  periodo: Periodo;
  desde: string;
  hasta: string;
  anteriorDesde: string;
  anteriorHasta: string;
  ventas: Comparada;
  pedidos: Comparada;
  ticket: Comparada;
  clientes: Comparada;
  canales: CanalVentas[];
  serie: PuntoVentas[];
  pendientes: Pendiente[];
}

interface CifraCruda {
  valor?: unknown;
  anterior?: unknown;
}

/** Respuesta tal como llega (los montos pueden venir como texto) */
interface RespuestaResumen {
  success?: boolean;
  message?: string;
  periodo?: { desde?: unknown; hasta?: unknown; anterior?: { desde?: unknown; hasta?: unknown } };
  cifras?: { ventas?: CifraCruda; pedidos?: CifraCruda; ticket_promedio?: CifraCruda; clientes?: CifraCruda };
  canales?: CanalCrudo[];
  serie?: { fecha?: unknown; ventas?: unknown; anterior?: unknown }[];
  pendientes?: { clave?: unknown; etiqueta?: unknown; cantidad?: unknown; enlace?: unknown }[];
}

const comparada = (c: CifraCruda | undefined): Comparada => ({
  valor: aNumeroONulo(c?.valor),
  anterior: aNumeroONulo(c?.anterior),
});

// La lista "Para atender" solo enlaza dentro del panel de dirección
const enlaceInterno = (valor: unknown): string | null => {
  const enlace = aTexto(valor);
  return enlace.startsWith('/direccion/') ? enlace : null;
};

const leerResumen = (periodo: Periodo, d: RespuestaResumen): Resumen => ({
  periodo,
  desde: aTexto(d.periodo?.desde),
  hasta: aTexto(d.periodo?.hasta),
  anteriorDesde: aTexto(d.periodo?.anterior?.desde),
  anteriorHasta: aTexto(d.periodo?.anterior?.hasta),
  ventas: comparada(d.cifras?.ventas),
  pedidos: comparada(d.cifras?.pedidos),
  ticket: comparada(d.cifras?.ticket_promedio),
  clientes: comparada(d.cifras?.clientes),
  canales: leerCanales(d.canales),
  serie: (d.serie ?? [])
    .filter((p) => aTexto(p.fecha) !== '')
    .map((p) => ({
      fecha: aTexto(p.fecha),
      ventas: aNumero(p.ventas),
      anterior: p.anterior === null || p.anterior === undefined ? null : aNumero(p.anterior),
    })),
  pendientes: (d.pendientes ?? [])
    .map((p) => ({
      clave: aTexto(p.clave),
      etiqueta: aTexto(p.etiqueta),
      cantidad: aNumero(p.cantidad),
      enlace: enlaceInterno(p.enlace),
    }))
    .filter((p) => p.cantidad > 0 && p.etiqueta !== ''),
});

async function pedirResumen(periodo: Periodo, signal: AbortSignal): Promise<Resumen> {
  const res = await fetch(`${API_URL}/api/reportes/resumen?periodo=${periodo}`, { headers: encabezados(), signal });
  let datos: RespuestaResumen | null = null;
  try {
    datos = (await res.json()) as RespuestaResumen;
  } catch (e) {
    if (esAborto(e)) throw e;
  }
  if (!res.ok || !datos?.success) {
    throw new Error(datos?.message || 'No se pudo cargar el resumen. Intenta de nuevo.');
  }
  return leerResumen(periodo, datos);
}

const SIN_BASE = {
  ventas: 'Sin ventas en el periodo anterior',
  pedidos: 'Sin pedidos en el periodo anterior',
  clientes: 'Sin compras en el periodo anterior',
} as const;

const DashboardDireccion = () => {
  // En gerencia no se pinta «Para atender»: ya está en su Hoy y la API enlaza a dirección
  const enGerencia = useAreaPersonal() === '/gerencia';
  const [periodo, setPeriodo] = usePestanaUrl(
    enGerencia ? CLAVES_GERENCIA : CLAVES_DIRECCION,
    enGerencia ? 'semana' : 'mes',
    'periodo',
  );
  const [resumen, setResumen] = useState<Resumen | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hoy] = useState(hoyNegocio);
  const idGrafica = useId();
  const idPendientes = useId();
  const idCanales = useId();

  const controlador = useRef<AbortController | null>(null);
  const secuencia = useRef(0);
  const enVuelo = useRef(false);

  // Una sola consulta viva: la más reciente gana y cancela la anterior. Al
  // cambiar de periodo lo que hay se queda atenuado hasta que llega lo nuevo.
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
      const nuevo = await pedirResumen(periodo, ctrl.signal);
      if (turno !== secuencia.current) return;
      setResumen(nuevo);
      setError(null);
    } catch (e) {
      if (esAborto(e) || turno !== secuencia.current) return;
      // Un refresco silencioso que falla conserva lo que hay en pantalla; si
      // falla el periodo nuevo, las cifras viejas ya no corresponden
      if (!silencioso) {
        setResumen(null);
        setError(textoError(e));
      }
    } finally {
      if (turno === secuencia.current) {
        enVuelo.current = false;
        setCargando(false);
      }
    }
  }, [periodo]);

  useEffect(() => {
    void cargar(false);
  }, [cargar]);

  useEffect(() => () => controlador.current?.abort(), []);

  // Datos al momento: se refrescan solos sin recargar la página
  useAutoRefresh(() => {
    if (!enVuelo.current) void cargar(true);
  }, 60000);

  const comparacion = resumen?.anteriorDesde
    ? `vs. ${rangoCorto(resumen.anteriorDesde, resumen.anteriorHasta)}`
    : undefined;

  const cifra = (etiqueta: string, formato: (n: number) => string, c: Comparada, sinBase: string): CifraKpi => {
    const variacion = c.valor !== null && c.anterior !== null ? variacionPct(c.valor, c.anterior) : null;
    let nota: string | undefined;
    if (c.valor === null) nota = 'Sin pedidos en este periodo';
    else if (variacion === null) nota = sinBase;
    return { etiqueta, valor: c.valor === null ? '—' : formato(c.valor), variacion, comparacion, nota };
  };

  const cifras: CifraKpi[] = resumen
    ? [
        cifra('Ventas', pesosCifra, resumen.ventas, SIN_BASE.ventas),
        cifra('Pedidos', entero, resumen.pedidos, SIN_BASE.pedidos),
        cifra('Ticket promedio', pesosCifra, resumen.ticket, SIN_BASE.pedidos),
        cifra('Clientes que compraron', entero, resumen.clientes, SIN_BASE.clientes),
      ]
    : [];

  const porMes = resumen?.periodo === 'anio';
  const atenuado = cargando && resumen !== null;

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo={enGerencia ? 'Resumen de ventas' : 'Resumen'}
        subtitulo={fechaLarga(hoy)}
        acciones={
          <Segmentado
            opciones={enGerencia ? PERIODOS_GERENCIA : PERIODOS_DIRECCION}
            valor={periodo}
            alCambiar={setPeriodo}
            etiqueta="Periodo del resumen"
          />
        }
      />

      {error ? (
        <Aviso
          tono="error"
          titulo="No pudimos cargar el resumen"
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
          <FranjaKpi cifras={cifras} cargando={resumen === null} celdasCargando={4} etiqueta="Cifras del periodo" />

          <div className="grid gap-6 lg:grid-cols-3">
            <section
              aria-labelledby={idGrafica}
              className={`tarjeta-admin min-w-0 p-5 ${enGerencia ? 'lg:col-span-3' : 'lg:col-span-2'}`}
            >
              <div className="mb-4">
                <h2 id={idGrafica} className="text-[15px] font-semibold text-stone-900">
                  {porMes ? 'Ventas por mes' : 'Ventas por día'}
                </h2>
                {resumen?.desde && (
                  <p className="mt-0.5 text-sm text-stone-500">{rangoCorto(resumen.desde, resumen.hasta)}</p>
                )}
              </div>
              {resumen ? (
                <GraficaVentas
                  puntos={resumen.serie}
                  porMes={porMes}
                  etiquetaActual={resumen.desde ? rangoCorto(resumen.desde, resumen.hasta) : 'Este periodo'}
                  etiquetaAnterior={
                    resumen.anteriorDesde ? rangoCorto(resumen.anteriorDesde, resumen.anteriorHasta) : 'Periodo anterior'
                  }
                  descripcion={`Ventas ${porMes ? 'de cada mes' : 'de cada día'} comparadas con el mismo tramo del periodo anterior`}
                />
              ) : (
                <div className="h-[260px] rounded-lg bg-stone-100" aria-hidden="true" />
              )}
            </section>

            {!enGerencia && (
              <section aria-labelledby={idPendientes} className="tarjeta-admin min-w-0 overflow-hidden">
                <div className="border-b border-stone-200 px-5 py-4">
                  <h2 id={idPendientes} className="text-[15px] font-semibold text-stone-900">Para atender</h2>
                </div>
                {!resumen ? (
                  <div className="space-y-4 px-5 py-4" aria-hidden="true">
                    {[0, 1, 2].map((i) => <div key={i} className="h-4 rounded bg-stone-100" />)}
                  </div>
                ) : resumen.pendientes.length === 0 ? (
                  <EstadoVacio
                    icono={CircleCheck}
                    titulo="Todo al día"
                    descripcion="No hay pedidos, comandas, reembolsos, quejas, productos agotados ni mensajes pendientes."
                  />
                ) : (
                  <ul className="divide-y divide-stone-100">
                    {resumen.pendientes.map((p) => {
                      const contenido = (
                        <>
                          <span className="min-w-0 flex-1 text-stone-700">{p.etiqueta}</span>
                          <span className="font-semibold tabular-nums text-stone-900">{entero(p.cantidad)}</span>
                        </>
                      );
                      return (
                        <li key={p.clave || p.etiqueta}>
                          {p.enlace ? (
                            <Link
                              to={p.enlace}
                              className="flex items-center gap-3 px-5 py-3 text-sm transition-colors hover:bg-stone-50"
                            >
                              {contenido}
                              <ChevronRight size={16} className="flex-shrink-0 text-stone-400" aria-hidden="true" />
                            </Link>
                          ) : (
                            <div className="flex items-center gap-3 px-5 py-3 text-sm">{contenido}</div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            )}
          </div>

          <section aria-labelledby={idCanales} className="tarjeta-admin p-5">
            <h2 id={idCanales} className="text-[15px] font-semibold text-stone-900">Ventas por canal</h2>
            <p className="mt-0.5 text-sm text-stone-500">
              En línea para recoger, a domicilio y en sucursal (comandas entregadas).
            </p>
            <div className="mt-4">
              {!resumen ? (
                <div className="grid gap-6 sm:grid-cols-3" aria-hidden="true">
                  {[0, 1, 2].map((i) => <div key={i} className="h-14 rounded bg-stone-100" />)}
                </div>
              ) : resumen.canales.length === 0 ? (
                <EstadoVacio titulo="Sin ventas en este periodo" />
              ) : (
                <VentasPorCanal canales={resumen.canales} enColumnas />
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

export default DashboardDireccion;
