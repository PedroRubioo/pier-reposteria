import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChefHat, ChevronRight, Phone, Receipt, RefreshCw, Truck } from 'lucide-react';
import Aviso from '../../components/admin/Aviso';
import Boton, { BotonEnlace } from '../../components/admin/Boton';
import EncabezadoPagina from '../../components/admin/EncabezadoPagina';
import EstadoVacio from '../../components/admin/EstadoVacio';
import FranjaKpi, { type CifraKpi } from '../../components/admin/FranjaKpi';
import Insignia from '../../components/admin/Insignia';
import ComandasDelDia from '../../Empleado/turno/ComandasDelDia';
import ListaPendientes from '../../Empleado/turno/ListaPendientes';
import {
  CLAVES_GERENCIA, enlacesContacto, pedirCorte, useResumenTurno, type CorteDia,
} from '../../Empleado/turno/turno';
import {
  API_URL, aNumero, aTexto, encabezados, entero, esAborto, fechaLarga, hoyNegocio, pesosCifra, sumarDias, textoError,
} from '../../direccion/componentes/ventas/utilidadesVentas';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import { decodificarSanitizado } from '../../utils/etiquetasAuditoria';
import { telefonoLegible } from '../../utils/telefono';

// Hoy de gerencia (contrato Diseno_Panel_Personal.md §3.9): lo que urge en la
// sucursal, la venta y el cobro del día, los repartidores y las comandas de
// hoy y mañana con su «Enterado». Cada sección carga y falla por su cuenta;
// un refresco que falla conserva lo que ya está en pantalla.

const AREA = '/gerencia';
const REFRESCO_MS = 60000;

// ── Datos ──

/** Totales de GET /api/reportes/ventas para un solo día */
interface VentasDia {
  ventas: number;
  pedidos: number;
  comandasEntregadas: number;
}

interface RespuestaVentas {
  success?: boolean;
  message?: string;
  totales?: { ventas?: unknown; pedidos?: unknown; comandas_entregadas?: unknown } | null;
}

/** Fila de GET /api/entregas/repartidores ya leída */
interface Repartidor {
  id: number;
  nombre: string;
  telefono: string | null;
  disponible: boolean;
  entregasActivas: number;
}

interface RespuestaRepartidores {
  success?: boolean;
  message?: string;
  repartidores?: {
    id?: unknown;
    nombre?: unknown;
    apellido?: unknown;
    telefono?: unknown;
    disponible?: unknown;
    entregas_activas?: unknown;
  }[] | null;
}

/** GET con el token de la sesión; lanza Error con el mensaje del servidor si no sale bien */
async function pedirJson<T extends { success?: boolean; message?: string }>(
  ruta: string,
  signal: AbortSignal,
  mensajeRespaldo: string,
): Promise<T> {
  const res = await fetch(`${API_URL}${ruta}`, { headers: encabezados(), signal });
  let datos: T | null = null;
  try {
    datos = (await res.json()) as T;
  } catch (e) {
    if (esAborto(e)) throw e;
  }
  if (!res.ok || !datos?.success) throw new Error(datos?.message || mensajeRespaldo);
  return datos;
}

/** Venta de hoy en Huejutla, la misma cifra que Reportes para ese día */
async function pedirVentasHoy(signal: AbortSignal): Promise<VentasDia> {
  const hoy = hoyNegocio();
  const consulta = new URLSearchParams({ desde: hoy, hasta: hoy });
  const d = await pedirJson<RespuestaVentas>(
    `/api/reportes/ventas?${consulta}`,
    signal,
    'No se pudieron cargar las ventas de hoy. Intenta de nuevo.',
  );
  return {
    ventas: aNumero(d.totales?.ventas),
    pedidos: aNumero(d.totales?.pedidos),
    comandasEntregadas: aNumero(d.totales?.comandas_entregadas),
  };
}

/** Corte de hoy (sin fecha, el servidor toma el día de Huejutla) */
const pedirCorteHoy = (signal: AbortSignal): Promise<CorteDia> => pedirCorte(null, signal);

async function pedirRepartidores(signal: AbortSignal): Promise<Repartidor[]> {
  const d = await pedirJson<RespuestaRepartidores>(
    '/api/entregas/repartidores',
    signal,
    'No se pudo cargar a los repartidores. Intenta de nuevo.',
  );
  return (d.repartidores ?? []).map((r) => ({
    id: aNumero(r.id),
    nombre: decodificarSanitizado([aTexto(r.nombre), aTexto(r.apellido)].filter(Boolean).join(' ')) || 'Repartidor sin nombre',
    telefono: aTexto(r.telefono) || null,
    disponible: r.disponible === true,
    entregasActivas: aNumero(r.entregas_activas),
  }));
}

interface Carga<T> {
  /** Último dato bueno; null mientras no hay */
  datos: T | null;
  /** Error de la última carga; solo se muestra si no hay datos */
  error: string | null;
  reintentar: () => void;
}

/**
 * Carga al montar y cada `intervaloMs` mientras la pestaña está visible. La
 * petición más reciente gana; un refresco que falla deja el último dato.
 * `pedir` debe ser estable (función de módulo).
 */
function useCargaPeriodica<T>(pedir: (signal: AbortSignal) => Promise<T>, intervaloMs: number): Carga<T> {
  const [datos, setDatos] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const controlador = useRef<AbortController | null>(null);
  const secuencia = useRef(0);
  const enVuelo = useRef(false);

  const cargar = useCallback(async () => {
    controlador.current?.abort();
    const ctrl = new AbortController();
    controlador.current = ctrl;
    const turno = ++secuencia.current;
    enVuelo.current = true;
    try {
      const nuevos = await pedir(ctrl.signal);
      if (turno !== secuencia.current) return;
      setDatos(nuevos);
      setError(null);
    } catch (e) {
      if (esAborto(e) || turno !== secuencia.current) return;
      setError(textoError(e));
    } finally {
      if (turno === secuencia.current) enVuelo.current = false;
    }
  }, [pedir]);

  useEffect(() => {
    void cargar();
    return () => {
      // Invalida la respuesta pendiente al desmontar
      secuencia.current += 1;
      controlador.current?.abort();
    };
  }, [cargar]);

  useAutoRefresh(() => {
    if (!enVuelo.current) void cargar();
  }, intervaloMs);

  const reintentar = useCallback(() => {
    setError(null);
    void cargar();
  }, [cargar]);

  return { datos, error, reintentar };
}

// ── Piezas ──

const BotonReintentar = ({ alReintentar }: { alReintentar: () => void }) => (
  <Boton variante="secundario" icono={RefreshCw} onClick={alReintentar}>Reintentar</Boton>
);

const textoEntregas = (n: number): string =>
  n === 0 ? 'Sin entregas activas' : n === 1 ? '1 entrega activa' : `${entero(n)} entregas activas`;

/** Tarjeta «Repartidores»: disponibilidad, entregas activas y teléfono */
const TarjetaRepartidores = ({ carga, className = '' }: { carga: Carga<Repartidor[]>; className?: string }) => {
  const idTitulo = useId();
  const { datos, error, reintentar } = carga;

  return (
    <section aria-labelledby={idTitulo} className={`tarjeta-admin min-w-0 overflow-hidden ${className}`}>
      <div className="border-b border-stone-200 px-5 py-4">
        <h2 id={idTitulo} className="text-[15px] font-semibold text-stone-900">Repartidores</h2>
      </div>
      {datos === null ? (
        error ? (
          <div className="p-5">
            <Aviso tono="error" accion={<BotonReintentar alReintentar={reintentar} />}>{error}</Aviso>
          </div>
        ) : (
          <div className="space-y-4 px-5 py-4" aria-hidden="true">
            {[0, 1, 2].map((i) => <div key={i} className="h-4 rounded bg-stone-100" />)}
          </div>
        )
      ) : datos.length === 0 ? (
        <EstadoVacio icono={Truck} titulo="No hay repartidores activos" />
      ) : (
        <ul className="divide-y divide-stone-100">
          {datos.map((r) => {
            // El relleno 0000000000 de las cuentas sin número no se marca
            const legible = telefonoLegible(r.telefono);
            const contacto = legible ? enlacesContacto(r.telefono) : null;
            return (
              <li key={r.id} className="px-5 py-3 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <p className="min-w-0 truncate font-medium text-stone-900">{r.nombre}</p>
                  <Insignia tono={r.disponible ? 'positivo' : 'neutro'}>{r.disponible ? 'Disponible' : 'No disponible'}</Insignia>
                </div>
                <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <span className="text-stone-500">{textoEntregas(r.entregasActivas)}</span>
                  {contacto ? (
                    <a
                      href={contacto.tel}
                      aria-label={`Llamar a ${r.nombre}: ${legible}`}
                      className="inline-flex items-center gap-1.5 font-medium tabular-nums text-stone-700 transition-colors hover:text-stone-900"
                    >
                      <Phone size={14} aria-hidden="true" />
                      {legible}
                    </a>
                  ) : (
                    <span className="text-stone-400">Sin teléfono</span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};

// ── Página ──

const HoyGerencia = () => {
  const { resumen, error: errorResumen, cargando: cargandoResumen, recargar } = useResumenTurno();
  const ventas = useCargaPeriodica(pedirVentasHoy, REFRESCO_MS);
  const corte = useCargaPeriodica(pedirCorteHoy, REFRESCO_MS);
  const repartidores = useCargaPeriodica(pedirRepartidores, REFRESCO_MS);

  const hoy = hoyNegocio();
  const ayer = sumarDias(hoy, -1);

  // La franja espera a sus dos fuentes; la que falla muestra «—» (nunca una cifra inventada)
  const franjaCargando = (ventas.datos === null && ventas.error === null) || (corte.datos === null && corte.error === null);
  const SIN_DATO = '—';
  const cifras: CifraKpi[] = [
    {
      etiqueta: 'Ventas de hoy',
      valor: ventas.datos ? pesosCifra(ventas.datos.ventas) : SIN_DATO,
      nota: 'En línea pagadas + comandas entregadas − reembolsos',
    },
    { etiqueta: 'Pedidos en línea', valor: ventas.datos ? entero(ventas.datos.pedidos) : SIN_DATO },
    { etiqueta: 'Comandas entregadas', valor: ventas.datos ? entero(ventas.datos.comandasEntregadas) : SIN_DATO },
    {
      etiqueta: 'Cobrado en comandas',
      valor: corte.datos ? pesosCifra(corte.datos.totales.cobrado) : SIN_DATO,
      nota: 'Sin la venta de vitrina',
    },
  ];

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Hoy"
        subtitulo={fechaLarga(hoy)}
        acciones={
          <>
            <BotonEnlace variante="secundario" icono={Receipt} to={`${AREA}/corte?fecha=${ayer}`}>Corte de ayer</BotonEnlace>
            <BotonEnlace variante="secundario" icono={ChefHat} to={`${AREA}/plan`}>Plan de mañana</BotonEnlace>
          </>
        }
      />

      <div className="space-y-3">
        {ventas.datos === null && ventas.error && (
          <Aviso tono="error" titulo="No se pudieron cargar las ventas de hoy" accion={<BotonReintentar alReintentar={ventas.reintentar} />}>
            {ventas.error}
          </Aviso>
        )}
        {corte.datos === null && corte.error && (
          <Aviso tono="error" titulo="No se pudo cargar el cobro en comandas" accion={<BotonReintentar alReintentar={corte.reintentar} />}>
            {corte.error}
          </Aviso>
        )}
        <FranjaKpi cifras={cifras} cargando={franjaCargando} etiqueta="Venta y cobro de hoy" />
        <Link
          to={`${AREA}/resumen`}
          className="inline-flex items-center gap-1 text-sm font-medium text-stone-600 transition-colors hover:text-stone-900"
        >
          Ver el resumen de la semana
          <ChevronRight size={16} aria-hidden="true" />
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <ListaPendientes
          className="lg:col-span-2"
          pendientes={resumen?.pendientes ?? null}
          area={AREA}
          claves={CLAVES_GERENCIA}
          cargando={cargandoResumen}
          error={errorResumen}
          alReintentar={recargar}
        />
        <TarjetaRepartidores carga={repartidores} />
      </div>

      <ComandasDelDia area={AREA} alcance="proximas" />
    </div>
  );
};

export default HoyGerencia;
