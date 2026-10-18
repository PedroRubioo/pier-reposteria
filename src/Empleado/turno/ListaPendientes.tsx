import { useId } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, CircleCheck } from 'lucide-react';
import Aviso from '../../components/admin/Aviso';
import Boton from '../../components/admin/Boton';
import EstadoVacio from '../../components/admin/EstadoVacio';
import Insignia from '../../components/admin/Insignia';
import { entero } from '../../direccion/componentes/ventas/utilidadesVentas';
import { rutaPendiente, type AreaPersonal, type ClavePendiente, type PendienteTurno } from './turno';

interface ListaPendientesProps {
  /** Los de useResumenTurno().resumen.pendientes; null mientras no hay datos */
  pendientes: readonly PendienteTurno[] | null;
  /** Área de los enlaces (useAreaPersonal) */
  area: AreaPersonal;
  /** Las que se muestran: CLAVES_EMPLEADO o CLAVES_GERENCIA */
  claves: readonly ClavePendiente[];
  /** Sin datos todavía: renglones grises */
  cargando: boolean;
  /** Error de la carga; se muestra solo si no hay datos */
  error?: string | null;
  /** Con él, el aviso de error trae «Reintentar» */
  alReintentar?: () => void;
  /** Clases extra de la tarjeta (p. ej. lg:col-span-2) */
  className?: string;
}

// Tarjeta «Para atender» de Hoy (contrato Diseno_Panel_Personal.md §3.0): cada
// pendiente del turno enlaza a la pantalla donde se resuelve. Con datos, un
// refresco no la vuelve a poner en gris.
const ListaPendientes = ({
  pendientes,
  area,
  claves,
  cargando,
  error = null,
  alReintentar,
  className = '',
}: ListaPendientesProps) => {
  const idTitulo = useId();
  const visibles = pendientes ? pendientes.filter((p) => claves.includes(p.clave)) : null;

  return (
    <section aria-labelledby={idTitulo} className={`tarjeta-admin min-w-0 overflow-hidden ${className}`}>
      <div className="border-b border-stone-200 px-5 py-4">
        <h2 id={idTitulo} className="text-[15px] font-semibold text-stone-900">Para atender</h2>
      </div>
      {visibles === null ? (
        error && !cargando ? (
          <div className="p-5">
            <Aviso
              tono="error"
              accion={alReintentar && <Boton variante="secundario" onClick={alReintentar}>Reintentar</Boton>}
            >
              {error}
            </Aviso>
          </div>
        ) : (
          <div className="space-y-4 px-5 py-4" aria-hidden="true">
            {[0, 1, 2].map((i) => <div key={i} className="h-4 rounded bg-stone-100" />)}
          </div>
        )
      ) : visibles.length === 0 ? (
        <EstadoVacio icono={CircleCheck} titulo="Todo al día" descripcion="No hay nada pendiente por ahora." />
      ) : (
        <ul className="divide-y divide-stone-100">
          {visibles.map((p) => (
            <li key={p.clave}>
              <Link
                to={rutaPendiente(area, p.clave)}
                className="flex items-center gap-3 px-5 py-3 text-sm transition-colors hover:bg-stone-50"
              >
                <span className="min-w-0 flex-1 text-stone-700">{p.etiqueta}</span>
                {p.urgencia === 'alta' && <Insignia tono="peligro">Urgente</Insignia>}
                <span className="font-semibold tabular-nums text-stone-900">{entero(p.cantidad)}</span>
                <ChevronRight size={16} className="flex-shrink-0 text-stone-400" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

export default ListaPendientes;
