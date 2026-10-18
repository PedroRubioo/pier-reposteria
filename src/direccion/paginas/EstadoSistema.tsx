import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import EncabezadoPagina from '../../components/admin/EncabezadoPagina';
import Aviso from '../../components/admin/Aviso';
import Boton from '../../components/admin/Boton';
import Insignia from '../../components/admin/Insignia';
import type { TonoInsignia } from '../../components/admin/Insignia';

// Dirección → Sistema → Estado del sistema (/direccion/sistema). Sustituye a
// Integraciones, que solo pintaba "Configurado" fijo. Lee GET
// /api/sistema/estado (Diseno_Panel_Direccion.md §4.3): cada servicio llega
// con su frase ya redactada por el servidor ("Cobros: modo real", "Último
// respaldo: hoy 00:00") y nunca con llaves; aquí solo se pinta.

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

type EstadoServicio = 'ok' | 'atencion' | 'error';

interface Servicio {
  clave: string;
  etiqueta: string;
  estado: EstadoServicio;
  detalle: string;
}

interface EspacioBase {
  tamanoMb: number;
  limiteMb: number;
}

interface Estado {
  servicios: Servicio[];
  base: EspacioBase | null;
  consultado: Date;
}

const ESTADOS: Record<EstadoServicio, { texto: string; tono: TonoInsignia }> = {
  ok: { texto: 'Funcionando', tono: 'positivo' },
  atencion: { texto: 'Revisar', tono: 'aviso' },
  error: { texto: 'Con falla', tono: 'peligro' },
};

const esObjeto = (valor: unknown): valor is Record<string, unknown> =>
  typeof valor === 'object' && valor !== null && !Array.isArray(valor);

const leerEstado = (valor: unknown): EstadoServicio =>
  valor === 'ok' || valor === 'atencion' || valor === 'error' ? valor : 'atencion';

function leerServicios(valor: unknown): Servicio[] {
  if (!Array.isArray(valor)) return [];
  return valor.filter(esObjeto).map((s) => ({
    clave: String(s.clave ?? s.etiqueta ?? ''),
    etiqueta: typeof s.etiqueta === 'string' ? s.etiqueta : 'Servicio',
    estado: leerEstado(s.estado),
    detalle: typeof s.detalle === 'string' ? s.detalle : '',
  }));
}

function leerBase(valor: unknown): EspacioBase | null {
  // Si la base no contestó, el tamaño llega en null: no se pinta la barra
  if (!esObjeto(valor) || valor.tamano_mb === null || valor.tamano_mb === undefined) return null;
  const tamanoMb = Number(valor.tamano_mb);
  const limiteMb = Number(valor.limite_mb);
  return Number.isFinite(tamanoMb) && Number.isFinite(limiteMb) && limiteMb > 0 ? { tamanoMb, limiteMb } : null;
}

const HORA = new Intl.DateTimeFormat('es-MX', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Mexico_City' });
const MB = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1 });

async function consultarEstado(signal?: AbortSignal): Promise<Estado> {
  let respuesta: Response;
  try {
    respuesta = await fetch(`${API_URL}/api/sistema/estado`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('pierreposteria_token')}` },
      signal,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error('No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.');
  }
  const datos: unknown = await respuesta.json().catch(() => null);
  if (!respuesta.ok || !esObjeto(datos) || datos.success !== true) {
    if (respuesta.status === 403) throw new Error('Solo Dirección general puede consultar el estado del sistema.');
    const mensaje = esObjeto(datos) && typeof datos.message === 'string' ? datos.message : '';
    throw new Error(mensaje || `El servidor no respondió como se esperaba (error ${respuesta.status}).`);
  }
  return { servicios: leerServicios(datos.servicios), base: leerBase(datos.base), consultado: new Date() };
}

const nombres = (servicios: Servicio[]): string => servicios.map((s) => s.etiqueta).join(', ');

function Resumen({ servicios }: { servicios: Servicio[] }) {
  const conFalla = servicios.filter((s) => s.estado === 'error');
  const porRevisar = servicios.filter((s) => s.estado === 'atencion');
  if (conFalla.length === 0 && porRevisar.length === 0) return <Aviso tono="exito" titulo="Todo funciona con normalidad" />;
  let titulo = porRevisar.length === 1 ? 'Hay un servicio por revisar' : `Hay ${porRevisar.length} servicios por revisar`;
  if (conFalla.length > 0) titulo = conFalla.length === 1 ? 'Un servicio tiene una falla' : `${conFalla.length} servicios tienen una falla`;
  return (
    <Aviso tono={conFalla.length > 0 ? 'error' : 'aviso'} titulo={titulo}>
      {conFalla.length > 0 && <>Con falla: {nombres(conFalla)}. </>}
      {porRevisar.length > 0 && <>Por revisar: {nombres(porRevisar)}. </>}
      Abajo está el detalle de cada uno.
    </Aviso>
  );
}

function Espacio({ base }: { base: EspacioBase }) {
  const porcentaje = Math.min(100, (base.tamanoMb / base.limiteMb) * 100);
  let colorBarra = 'bg-oliva-600';
  let nota = 'Hay espacio de sobra.';
  if (porcentaje >= 95) {
    colorBarra = 'bg-red-700';
    nota = 'La base está por llenarse: hay que liberar espacio o subir de plan.';
  } else if (porcentaje >= 80) {
    colorBarra = 'bg-amber-500';
    nota = 'Queda poco espacio: conviene revisarlo pronto.';
  }
  return (
    <section className="tarjeta-admin p-5" aria-labelledby="titulo-espacio">
      <h2 id="titulo-espacio" className="text-[15px] font-semibold text-stone-900">
        Espacio de la base de datos
      </h2>
      <p className="mt-1 text-sm text-stone-700">
        <span className="tabular-nums">{MB.format(base.tamanoMb)} MB</span> usados de{' '}
        <span className="tabular-nums">{MB.format(base.limiteMb)} MB</span> que permite el plan (
        <span className="tabular-nums">{MB.format(porcentaje)} %</span>).
      </p>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-stone-100" aria-hidden="true">
        <div className={`h-full rounded-full ${colorBarra}`} style={{ width: `${Math.max(porcentaje, 1)}%` }} />
      </div>
      <p className="mt-2 text-xs text-stone-500">{nota}</p>
    </section>
  );
}

const EstadoSistema = () => {
  const [estado, setEstado] = useState<Estado | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [consultando, setConsultando] = useState(true);

  const consultar = useCallback((signal?: AbortSignal) => {
    setConsultando(true);
    setError(null);
    consultarEstado(signal)
      .then(setEstado)
      .catch((causa: unknown) => {
        if (signal?.aborted) return;
        setError(causa instanceof Error ? causa.message : 'No se pudo consultar el estado del sistema.');
      })
      .finally(() => {
        if (!signal?.aborted) setConsultando(false);
      });
  }, []);

  useEffect(() => {
    const control = new AbortController();
    consultar(control.signal);
    return () => control.abort();
  }, [consultar]);

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Estado del sistema"
        subtitulo={
          estado
            ? `Base de datos, cobros, correos, imágenes y respaldos. Revisado a las ${HORA.format(estado.consultado)}`
            : 'Base de datos, cobros, correos, imágenes y respaldos.'
        }
        acciones={
          <Boton variante="secundario" icono={RefreshCw} onClick={() => consultar()} cargando={consultando}>
            Revisar de nuevo
          </Boton>
        }
      />

      {error && (
        <Aviso
          tono="error"
          titulo="No se pudo consultar el estado del sistema"
          accion={
            <Boton variante="secundario" onClick={() => consultar()} disabled={consultando}>
              Reintentar
            </Boton>
          }
        >
          {error}
        </Aviso>
      )}

      {!estado && consultando && (
        <div className="tarjeta-admin divide-y divide-stone-100" aria-busy="true" aria-label="Consultando servicios">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="flex items-center justify-between gap-4 px-5 py-4" aria-hidden="true">
              <div className="space-y-2">
                <div className="h-4 w-32 rounded bg-stone-100" />
                <div className="h-3 w-56 rounded bg-stone-100" />
              </div>
              <div className="h-5 w-20 rounded bg-stone-100" />
            </div>
          ))}
        </div>
      )}

      {estado && (
        <>
          {estado.servicios.length > 0 && <Resumen servicios={estado.servicios} />}

          <section className="tarjeta-admin" aria-labelledby="titulo-servicios">
            <h2 id="titulo-servicios" className="border-b border-stone-200 px-5 py-4 text-[15px] font-semibold text-stone-900">
              Servicios
            </h2>
            {estado.servicios.length === 0 ? (
              <p className="px-5 py-6 text-sm text-stone-500">El servidor no reportó servicios.</p>
            ) : (
              <ul className="divide-y divide-stone-100">
                {estado.servicios.map((servicio) => {
                  const { texto, tono } = ESTADOS[servicio.estado];
                  return (
                    <li key={servicio.clave} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-5 py-4">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-stone-900">{servicio.etiqueta}</p>
                        {servicio.detalle && <p className="mt-0.5 text-sm text-stone-500">{servicio.detalle}</p>}
                      </div>
                      <Insignia tono={tono}>{texto}</Insignia>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {estado.base && <Espacio base={estado.base} />}
        </>
      )}
    </div>
  );
};

export default EstadoSistema;
