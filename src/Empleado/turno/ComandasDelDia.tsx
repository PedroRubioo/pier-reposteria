import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, ClipboardPen } from 'lucide-react';
import Aviso from '../../components/admin/Aviso';
import Boton from '../../components/admin/Boton';
import EstadoVacio from '../../components/admin/EstadoVacio';
import Insignia from '../../components/admin/Insignia';
import { mensajeError, pedir } from '../../comandas/api';
import type { RespuestaAgenda, ResumenComanda } from '../../comandas/tipos';
import { AREAS, ETIQUETA_AREA, horaLegible } from '../../comandas/utilidades';
import { diaCorto } from '../../comandas/componentes/presentacion';
import { aNumero, esAborto, pesos } from '../../direccion/componentes/ventas/utilidadesVentas';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import type { AreaPersonal } from './turno';

interface ComandasDelDiaProps {
  /** Área de los enlaces (useAreaPersonal) */
  area: AreaPersonal;
  /** 'hoy': las que se entregan hoy · 'proximas': hoy, mañana y las vencidas sin entregar */
  alcance: 'hoy' | 'proximas';
  /** Clases extra de la tarjeta (p. ej. lg:col-span-3) */
  className?: string;
}

const TEXTOS = {
  hoy: { titulo: 'Comandas de hoy', vacio: 'Sin comandas para hoy' },
  proximas: { titulo: 'Comandas de hoy y mañana', vacio: 'Sin comandas próximas' },
} as const;

// Comandas por entregar con su «Enterado» de hornos y decoración (contrato
// Diseno_Panel_Personal.md §3.0). Solo lee el módulo de comandas: misma
// agenda (GET /api/comandas?vista=proximas&dias=1, vencidas incluidas), con
// las piezas del panel y no los estilos de comandas. Se refresca cada 60 s;
// un refresco que falla conserva lo que hay en pantalla.
const ComandasDelDia = ({ area, alcance, className = '' }: ComandasDelDiaProps) => {
  const [comandas, setComandas] = useState<ResumenComanda[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const idTitulo = useId();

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
      const datos = await pedir<RespuestaAgenda>('?vista=proximas&dias=1', { signal: ctrl.signal });
      if (turno !== secuencia.current) return;
      setComandas(datos.comandas);
      setError(null);
    } catch (e) {
      if (esAborto(e) || turno !== secuencia.current) return;
      setError(mensajeError(e));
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
  }, 60000);

  const reintentar = () => {
    setError(null);
    void cargar();
  };

  const visibles = comandas
    ? comandas.filter((c) => (alcance === 'hoy' ? c.dias_restantes === 0 : c.dias_restantes <= 1))
    : null;
  const textos = TEXTOS[alcance];

  return (
    <section aria-labelledby={idTitulo} className={`tarjeta-admin min-w-0 overflow-hidden ${className}`}>
      <div className="flex items-center justify-between gap-3 border-b border-stone-200 px-5 py-4">
        <h2 id={idTitulo} className="text-[15px] font-semibold text-stone-900">{textos.titulo}</h2>
        <Link
          to={`${area}/comandas`}
          className="flex-shrink-0 text-sm font-medium text-stone-600 transition-colors hover:text-stone-900"
        >
          Ver agenda
        </Link>
      </div>
      {visibles === null ? (
        error ? (
          <div className="p-5">
            <Aviso tono="error" accion={<Boton variante="secundario" onClick={reintentar}>Reintentar</Boton>}>
              {error}
            </Aviso>
          </div>
        ) : (
          <div className="space-y-4 px-5 py-4" aria-hidden="true">
            {[0, 1, 2].map((i) => <div key={i} className="h-4 rounded bg-stone-100" />)}
          </div>
        )
      ) : visibles.length === 0 ? (
        <EstadoVacio icono={ClipboardPen} titulo={textos.vacio} />
      ) : (
        <ul className="divide-y divide-stone-100">
          {visibles.map((c) => (
            <li key={c.id}>
              <Link
                to={`${area}/comandas/${c.id}`}
                className="flex items-start gap-3 px-5 py-3 text-sm transition-colors hover:bg-stone-50"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="font-semibold tabular-nums text-stone-900">#{c.folio}</span>
                    <span className="text-stone-500">
                      {diaCorto(c.fecha_entrega, c.dias_restantes)} · {horaLegible(c.hora_entrega)}
                    </span>
                    {c.dias_restantes < 0 && <Insignia tono="peligro">Vencida</Insignia>}
                    {c.saldo !== null && (
                      <span className="ml-auto tabular-nums text-stone-700">Saldo {pesos(aNumero(c.saldo))}</span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-stone-700">{c.cliente_nombre}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    {AREAS.map((areaProduccion) => {
                      const enterado = c.firmas[areaProduccion].vigente;
                      return (
                        <span key={areaProduccion} className="inline-flex items-center gap-1.5 text-xs text-stone-500">
                          {ETIQUETA_AREA[areaProduccion]}
                          <Insignia tono={enterado ? 'positivo' : 'aviso'}>{enterado ? 'Enterado' : 'Sin enterado'}</Insignia>
                        </span>
                      );
                    })}
                  </div>
                </div>
                <ChevronRight size={16} className="mt-0.5 flex-shrink-0 text-stone-400" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

export default ComandasDelDia;
