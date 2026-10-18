import { useState, useEffect, useCallback, useRef } from 'react';
import { RefreshCw } from 'lucide-react';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import EncabezadoPagina from '../../components/admin/EncabezadoPagina';
import Segmentado, { type OpcionSegmentado } from '../../components/admin/Segmentado';
import FranjaKpi, { type CifraKpi } from '../../components/admin/FranjaKpi';
import Boton, { BotonEnlace } from '../../components/admin/Boton';
import Insignia from '../../components/admin/Insignia';
import EstadoVacio from '../../components/admin/EstadoVacio';
import Aviso from '../../components/admin/Aviso';
import { clasesTabla } from '../../components/admin/clasesTabla';
import { useAreaPersonal } from '../../Empleado/turno/turno';
import { decodificarSanitizado } from '../../utils/etiquetasAuditoria';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

interface ProductoAgotado {
  id: number;
  nombre: string;
  precio: number;
  stock_online: number;
  categoria: string;
  clics: number;
  /** Personas distintas interesadas (una cuenta cuenta una vez; sin sesión, una por día) */
  personas: number;
  ultimo_clic: string;
}

interface Busqueda {
  texto: string;
  veces: number;
  ultima?: string;
}

interface Resumen {
  busquedas: number;
  busquedas_sin_resultado: number;
  clics_agotados: number;
  agotados_ahora: number;
  venta_perdida_estimada: number;
}

interface RespuestaDemanda {
  success: boolean;
  message?: string;
  resumen?: Resumen;
  agotados?: ProductoAgotado[];
  sin_resultado?: Busqueda[];
  mas_buscado?: Busqueda[];
}

type Periodo = '30' | '90' | '365';

const PERIODOS: readonly OpcionSegmentado<Periodo>[] = [
  { valor: '30', etiqueta: '30 días' },
  { valor: '90', etiqueta: '90 días' },
  { valor: '365', etiqueta: '1 año' },
];

const pesos = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
const numero = (n: number) => n.toLocaleString('es-MX');

const haceCuanto = (fecha: string | null | undefined) => {
  if (!fecha) return '';
  const h = Math.floor((Date.now() - new Date(fecha).getTime()) / 3600000);
  if (h < 1) return 'Hace minutos';
  if (h < 24) return `Hace ${h} h`;
  const d = Math.floor(h / 24);
  return `Hace ${d} día${d > 1 ? 's' : ''}`;
};

/** Mensaje para la persona: el del servidor o uno de conexión (fetch falla con TypeError en inglés) */
const textoError = (e: unknown): string =>
  e instanceof Error && !(e instanceof TypeError) && e.message
    ? e.message
    : 'No se pudo conectar con el servidor. Revisa tu conexión e intenta de nuevo.';

const DemandaNoAtendida = () => {
  // La misma página en dirección y gerencia: las existencias se ajustan en el panel actual
  const rutaProductos = `${useAreaPersonal()}/productos?tab=existencias`;
  const [periodo, setPeriodo] = useState<Periodo>('90');
  const [resumen, setResumen] = useState<Resumen | null>(null);
  const [agotados, setAgotados] = useState<ProductoAgotado[]>([]);
  const [sinResultado, setSinResultado] = useState<Busqueda[]>([]);
  const [masBuscado, setMasBuscado] = useState<Busqueda[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Periodo del último dato bueno: un refresco silencioso que falla lo conserva
  const periodoCargado = useRef<Periodo | null>(null);

  const cargar = useCallback(async (silencioso = false) => {
    if (!silencioso) {
      setCargando(true);
      setError(null);
    }
    try {
      const res = await fetch(`${API_URL}/api/demanda-no-atendida?dias=${periodo}`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}` },
      });
      let data: RespuestaDemanda | null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }
      if (!res.ok || !data?.success || !data.resumen) throw new Error(data?.message || 'No se pudo cargar la demanda no atendida.');
      setResumen(data.resumen);
      setAgotados(data.agotados ?? []);
      setSinResultado(data.sin_resultado ?? []);
      setMasBuscado(data.mas_buscado ?? []);
      setError(null);
      periodoCargado.current = periodo;
    } catch (e) {
      if (!silencioso || periodoCargado.current !== periodo) setError(textoError(e));
    } finally {
      if (!silencioso) setCargando(false);
    }
  }, [periodo]);

  useEffect(() => { cargar(); }, [cargar]);
  useAutoRefresh(() => cargar(true), 60000);

  const cifras: CifraKpi[] = resumen
    ? [
        { etiqueta: 'Venta perdida estimada', valor: pesos.format(resumen.venta_perdida_estimada), nota: 'Personas interesadas × precio' },
        { etiqueta: 'Clics en productos agotados', valor: numero(resumen.clics_agotados) },
        { etiqueta: 'Búsquedas sin resultado', valor: numero(resumen.busquedas_sin_resultado) },
        { etiqueta: 'Búsquedas en total', valor: numero(resumen.busquedas) },
      ]
    : [];

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Demanda no atendida"
        subtitulo="Lo que la gente buscó o quiso comprar y no tuvimos."
        acciones={
          <Segmentado opciones={PERIODOS} valor={periodo} alCambiar={setPeriodo} etiqueta="Periodo" deshabilitado={cargando} />
        }
      />

      {error ? (
        <Aviso
          tono="error"
          titulo="No pudimos cargar la demanda no atendida"
          accion={<Boton variante="secundario" icono={RefreshCw} onClick={() => cargar()}>Reintentar</Boton>}
        >
          {error}
        </Aviso>
      ) : cargando || !resumen ? (
        <>
          <FranjaKpi cifras={[]} cargando celdasCargando={4} etiqueta="Resumen del periodo" />
          <p role="status" className="tarjeta-admin px-6 py-12 text-center text-sm text-stone-500">Cargando la demanda no atendida…</p>
        </>
      ) : (
        <>
          <FranjaKpi cifras={cifras} etiqueta="Resumen del periodo" />

          {resumen.agotados_ahora > 0 ? (
            <Aviso
              tono="aviso"
              accion={<BotonEnlace variante="secundario" to={rutaProductos}>Ver productos</BotonEnlace>}
            >
              Ahora mismo hay {numero(resumen.agotados_ahora)} producto{resumen.agotados_ahora !== 1 ? 's' : ''} agotado{resumen.agotados_ahora !== 1 ? 's' : ''} en
              el catálogo. Cada persona que lo toca queda registrada aquí.
            </Aviso>
          ) : (
            <Aviso>
              Todo el catálogo tiene existencias ahora mismo. Cuando algo se agote, el catálogo lo mostrará marcado y registrará a quién le interesó.
            </Aviso>
          )}

          <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
            {/* Productos agotados con interés */}
            <section aria-labelledby="dna-agotados-titulo" className="tarjeta-admin">
              <div className="px-5 pb-3 pt-4">
                <h2 id="dna-agotados-titulo" className="text-[15px] font-semibold text-stone-900">Lo querían y no había</h2>
                <p className="mt-0.5 text-sm text-stone-500">Productos que la gente intentó comprar estando agotados: los que conviene producir más.</p>
              </div>
              {agotados.length === 0 ? (
                <EstadoVacio
                  titulo="Aún sin registros"
                  descripcion="Se irá llenando conforme los clientes toquen productos agotados en el catálogo."
                />
              ) : (
                <div className={`${clasesTabla.contenedorInterno} border-t border-stone-200`}>
                  <table className={clasesTabla.tabla}>
                    <thead className={clasesTabla.cabecera}>
                      <tr>
                        <th scope="col" className={clasesTabla.th}>Producto</th>
                        <th scope="col" className={clasesTabla.thNumero}>Personas</th>
                        <th scope="col" className={`${clasesTabla.thNumero} hidden sm:table-cell`}>Clics</th>
                        <th scope="col" className={clasesTabla.th}><span className="sr-only">Acción</span></th>
                      </tr>
                    </thead>
                    <tbody className={clasesTabla.cuerpo}>
                      {agotados.map(p => (
                        <tr key={p.id} className={clasesTabla.fila}>
                          <td className={clasesTabla.td}>
                            <p className="font-medium text-stone-900">{decodificarSanitizado(p.nombre)}</p>
                            <p className="text-stone-500">
                              {decodificarSanitizado(p.categoria)} · {haceCuanto(p.ultimo_clic).toLowerCase()}
                            </p>
                          </td>
                          <td className={clasesTabla.tdNumero}>{numero(p.personas)}</td>
                          <td className={`${clasesTabla.tdNumero} hidden sm:table-cell`}>{numero(p.clics)}</td>
                          <td className={`${clasesTabla.td} text-right`}>
                            <BotonEnlace
                              variante="secundario"
                              to={rutaProductos}
                              aria-label={`Ver producto ${decodificarSanitizado(p.nombre)}`}
                            >
                              Ver producto
                            </BotonEnlace>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Búsquedas sin resultado */}
            <section aria-labelledby="dna-busquedas-titulo" className="tarjeta-admin">
              <div className="px-5 pb-3 pt-4">
                <h2 id="dna-busquedas-titulo" className="text-[15px] font-semibold text-stone-900">Lo buscaron y no existe</h2>
                <p className="mt-0.5 text-sm text-stone-500">Búsquedas que no encontraron nada: ideas de productos que la gente ya está pidiendo.</p>
              </div>
              {sinResultado.length === 0 ? (
                <EstadoVacio
                  titulo="Aún sin registros"
                  descripcion="Se llenará con lo que la gente escriba en el buscador del catálogo."
                />
              ) : (
                <div className={`${clasesTabla.contenedorInterno} border-t border-stone-200`}>
                  <table className={clasesTabla.tabla}>
                    <thead className={clasesTabla.cabecera}>
                      <tr>
                        <th scope="col" className={clasesTabla.th}>Búsqueda</th>
                        <th scope="col" className={clasesTabla.thNumero}>Veces</th>
                        <th scope="col" className={`${clasesTabla.th} hidden sm:table-cell`}>Última vez</th>
                      </tr>
                    </thead>
                    <tbody className={clasesTabla.cuerpo}>
                      {sinResultado.map(b => (
                        <tr key={b.texto} className={clasesTabla.fila}>
                          <td className={`${clasesTabla.tdPrincipal} break-words`}>«{decodificarSanitizado(b.texto)}»</td>
                          <td className={clasesTabla.tdNumero}>{numero(b.veces)}</td>
                          <td className={`${clasesTabla.td} hidden whitespace-nowrap sm:table-cell`}>{haceCuanto(b.ultima)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {masBuscado.length > 0 && (
                <div className="border-t border-stone-200 px-5 py-4">
                  <h3 className="text-sm font-semibold text-stone-900">Lo más buscado que sí tenemos</h3>
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {masBuscado.map(b => (
                      <li key={b.texto}>
                        <Insignia>
                          {decodificarSanitizado(b.texto)} <span className="tabular-nums text-stone-900">{numero(b.veces)}</span>
                        </Insignia>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
};

export default DemandaNoAtendida;
