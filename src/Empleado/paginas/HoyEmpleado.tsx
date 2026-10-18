import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Plus, RefreshCw, Tag } from 'lucide-react';
import Aviso from '../../components/admin/Aviso';
import Boton, { BotonEnlace } from '../../components/admin/Boton';
import EncabezadoPagina from '../../components/admin/EncabezadoPagina';
import EstadoVacio from '../../components/admin/EstadoVacio';
import FranjaKpi, { type CifraKpi } from '../../components/admin/FranjaKpi';
import { fechaHoraEvento } from '../../comandas/utilidades';
import {
  API_URL, aNumeroONulo, aTexto, entero, esAborto, fechaLarga, hoyNegocio, pesos, porcentaje, textoError,
} from '../../direccion/componentes/ventas/utilidadesVentas';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import ComandasDelDia from '../turno/ComandasDelDia';
import ListaPendientes from '../turno/ListaPendientes';
import { CLAVES_EMPLEADO, useAreaPersonal, useResumenTurno, type ResumenTurno } from '../turno/turno';

// Hoy del mostrador (contrato Diseno_Panel_Personal.md §3.1): la bandeja del
// turno. Las cifras y los pendientes salen de GET /api/turno/resumen (el
// almacén que comparte con el menú, cada 30 s); las comandas de hoy, de la
// agenda (cada 60 s), y las promociones vigentes, de /api/promociones/activas
// (cada 5 min). Cada sección falla por su cuenta, y un refresco que falla
// conserva lo que ya estaba en pantalla.

// ── Promociones vigentes (solo consulta; las administra gerencia) ──

const INTERVALO_PROMOCIONES_MS = 5 * 60_000;

const TIPOS_PROMOCION = new Map<string, string>([
  ['nuevo', 'Producto nuevo'],
  ['relampago', 'Oferta relámpago'],
  ['temporada', 'De temporada'],
  ['destacado', 'Destacado'],
  ['banner', 'Banner promocional'],
]);

interface PromocionVigente {
  id: number;
  /** Producto o, si no tiene, el título del banner o la temporada */
  nombre: string;
  /** Tipo legible (p. ej. "Oferta relámpago") */
  tipo: string;
  /** Porcentaje de descuento; null si la promoción no descuenta */
  descuento: number | null;
  /** Instante ISO en que termina; null si no tiene fecha de fin */
  fin: string | null;
}

/** Fila de GET /api/promociones/activas tal como llega (el porcentaje es NUMERIC en texto) */
interface PromocionCruda {
  id?: unknown;
  tipo?: unknown;
  producto_nombre?: unknown;
  titulo_banner?: unknown;
  nombre_temporada?: unknown;
  descuento_porcentaje?: unknown;
  fecha_fin?: unknown;
}

interface RespuestaPromociones {
  success?: boolean;
  message?: string;
  promociones?: PromocionCruda[] | null;
}

// Los códigos de descuento no se muestran: el cobro no los canjea
const leerPromocion = (p: PromocionCruda): PromocionVigente[] => {
  const id = aNumeroONulo(p.id);
  if (id === null) return [];
  const tipo = aTexto(p.tipo);
  const temporada = aTexto(p.nombre_temporada);
  const descuento = aNumeroONulo(p.descuento_porcentaje);
  return [{
    id,
    nombre: aTexto(p.producto_nombre) || aTexto(p.titulo_banner) || temporada || 'Promoción sin nombre',
    tipo: tipo === 'temporada' && temporada ? `De temporada (${temporada})` : TIPOS_PROMOCION.get(tipo) ?? 'Promoción',
    descuento: descuento !== null && descuento > 0 ? descuento : null,
    fin: aTexto(p.fecha_fin) || null,
  }];
};

async function pedirPromociones(signal: AbortSignal): Promise<PromocionVigente[]> {
  const res = await fetch(`${API_URL}/api/promociones/activas`, { signal });
  let datos: RespuestaPromociones | null = null;
  try {
    datos = (await res.json()) as RespuestaPromociones;
  } catch (e) {
    if (esAborto(e)) throw e;
  }
  if (!res.ok || !datos?.success) {
    throw new Error(datos?.message || 'No se pudieron cargar las promociones. Intenta de nuevo.');
  }
  return (Array.isArray(datos.promociones) ? datos.promociones : []).flatMap(leerPromocion);
}

const PromocionesVigentes = () => {
  const [promociones, setPromociones] = useState<PromocionVigente[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const idTitulo = useId();

  const controlador = useRef<AbortController | null>(null);
  const secuencia = useRef(0);
  const enVuelo = useRef(false);

  // Una sola consulta viva: la más reciente gana y cancela la anterior
  const cargar = useCallback(async () => {
    controlador.current?.abort();
    const ctrl = new AbortController();
    controlador.current = ctrl;
    const turno = ++secuencia.current;
    enVuelo.current = true;
    try {
      const nuevas = await pedirPromociones(ctrl.signal);
      if (turno !== secuencia.current) return;
      setPromociones(nuevas);
      setError(null);
    } catch (e) {
      if (esAborto(e) || turno !== secuencia.current) return;
      setError(textoError(e));
    } finally {
      if (turno === secuencia.current) enVuelo.current = false;
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  useEffect(() => () => controlador.current?.abort(), []);

  useAutoRefresh(() => {
    if (!enVuelo.current) void cargar();
  }, INTERVALO_PROMOCIONES_MS);

  const reintentar = () => {
    setError(null);
    void cargar();
  };

  return (
    <section aria-labelledby={idTitulo} className="tarjeta-admin min-w-0 overflow-hidden">
      <div className="border-b border-stone-200 px-5 py-4">
        <h2 id={idTitulo} className="text-[15px] font-semibold text-stone-900">Promociones vigentes</h2>
        <p className="mt-0.5 text-sm text-stone-500">Para consulta. Las administra gerencia.</p>
      </div>
      {promociones === null ? (
        error ? (
          <div className="p-5">
            <Aviso tono="error" accion={<Boton variante="secundario" onClick={reintentar}>Reintentar</Boton>}>
              {error}
            </Aviso>
          </div>
        ) : (
          <div className="space-y-4 px-5 py-4" aria-hidden="true">
            {[0, 1].map((i) => <div key={i} className="h-4 rounded bg-stone-100" />)}
          </div>
        )
      ) : promociones.length === 0 ? (
        <EstadoVacio icono={Tag} titulo="Sin promociones vigentes" />
      ) : (
        <ul className="divide-y divide-stone-100">
          {promociones.map((p) => (
            <li key={p.id} className="flex items-start gap-3 px-5 py-3 text-sm">
              <div className="min-w-0 flex-1">
                <p className="font-medium text-stone-900">{p.nombre}</p>
                <p className="mt-0.5 text-stone-500">
                  {p.tipo} · {p.fin ? `Hasta ${fechaHoraEvento(p.fin)}` : 'Sin fecha de fin'}
                </p>
              </div>
              {p.descuento !== null && (
                <span className="flex-shrink-0 font-semibold tabular-nums text-stone-900">−{porcentaje(p.descuento)}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

// ── Cifras del turno ──

const cifrasTurno = (resumen: ResumenTurno | null): CifraKpi[] => {
  if (!resumen) return [];
  const { pedidos: p, comandas: c } = resumen;
  return [
    { etiqueta: 'Por confirmar', valor: entero(p.por_confirmar) },
    { etiqueta: 'Para recoger hoy', valor: entero(p.recoger_hoy) },
    { etiqueta: 'A domicilio sin repartidor', valor: entero(p.sin_repartidor), nota: 'Más de 10 min' },
    {
      etiqueta: 'Comandas para hoy',
      valor: entero(c.hoy),
      nota: c.hoy > 0 ? `Saldo por cobrar ${pesos(c.saldo_hoy)}` : undefined,
    },
  ];
};

const HoyEmpleado = () => {
  const area = useAreaPersonal();
  const { resumen, error, cargando, recargar } = useResumenTurno();

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Hoy"
        subtitulo={fechaLarga(hoyNegocio())}
        acciones={
          <BotonEnlace to={`${area}/comandas/nueva`} icono={Plus}>
            Nueva comanda
          </BotonEnlace>
        }
      />

      {resumen === null && error && !cargando ? (
        <Aviso
          tono="error"
          titulo="No pudimos cargar las cifras del turno"
          accion={
            <Boton variante="secundario" icono={RefreshCw} onClick={recargar}>
              Reintentar
            </Boton>
          }
        >
          {error}
        </Aviso>
      ) : (
        <FranjaKpi cifras={cifrasTurno(resumen)} cargando={resumen === null} celdasCargando={4} etiqueta="Cifras del turno" />
      )}

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <ListaPendientes
          pendientes={resumen?.pendientes ?? null}
          area={area}
          claves={CLAVES_EMPLEADO}
          cargando={cargando}
          error={error}
          alReintentar={recargar}
          className="lg:col-span-2"
        />
        <div className="min-w-0 space-y-6">
          <ComandasDelDia area={area} alcance="hoy" />
          <PromocionesVigentes />
        </div>
      </div>
    </div>
  );
};

export default HoyEmpleado;
