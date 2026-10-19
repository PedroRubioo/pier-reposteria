import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink } from 'lucide-react';
import { useBloque } from '../../sitio/ContenidoSitioProvider';
import { telefonoLegible } from '../../utils/telefono';
import { Aparecer } from '../movimiento/Aparecer';
import { Celebracion } from '../movimiento/Celebracion';
import { PalomitaAnimada } from '../movimiento/PalomitaAnimada';
import { BOTON_PRIMARIO, TARJETA, TITULO_PAGINA } from '../movimiento/clases';
import { enlaceComoLlegar } from '../utilidades/contacto';
import { leerNotas } from '../utilidades/notasPedido';
import { dinero, fechaLarga, hora, legible } from '../utilidades/texto';
import type { PedidoRegistrado } from './tipos';

// Paso 3 (§4.5): el pedido ya está pagado y registrado. Todo sale de la fila
// que devolvió /confirmar (sirve igual si el registro llegó al reabrir el
// carrito con un pago pendiente). Su h1 es el único de la página.

interface Props {
  pedido: PedidoRegistrado;
  /** «Lo antes posible» cuando así se pidió (el pedido guarda la hora del pago) */
  cuando?: string;
}

const textoDeHorario = (horario: string | null): string | null => {
  if (!horario) return null;
  const dia = fechaLarga(horario);
  return dia ? `${dia.charAt(0).toUpperCase()}${dia.slice(1)}, ${hora(horario)}` : null;
};

export function Comprobante({ pedido, cuando }: Props) {
  const sucursales = useBloque('contacto.horarios');
  const general = useBloque('contacto.direccion');
  const notas = leerNotas(pedido.notas);
  const recoger = pedido.tipo_entrega === 'pickup';
  const horario = textoDeHorario(recoger ? pedido.horario_recogida : pedido.horario_entrega);
  const sucursal = notas.sucursal ? sucursales.find((s) => legible(s.sucursal) === notas.sucursal) : undefined;
  const direccion = pedido.direccion_entrega;

  const filas: { termino: string; detalle: ReactNode }[] = [];
  if (cuando || horario) filas.push({ termino: 'Cuándo', detalle: cuando ?? horario });
  if (recoger && notas.sucursal) {
    filas.push({
      termino: 'Sucursal',
      detalle: (
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {notas.sucursal}
          {sucursal && (
            <a
              href={enlaceComoLlegar(sucursal, general, sucursales.length)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-pier-verde-oscuro underline-offset-2 hover:underline"
            >
              Cómo llegar
              <ExternalLink size={14} aria-hidden="true" />
              <span className="sr-only">(se abre en otra pestaña)</span>
            </a>
          )}
        </span>
      ),
    });
  }
  if (!recoger && direccion) {
    filas.push({ termino: 'Dirección', detalle: `${legible(direccion.calle_numero)}, ${legible(direccion.colonia)}` });
  }
  if (recoger && notas.recoge) filas.push({ termino: 'Recoge', detalle: notas.recoge });
  if (recoger && notas.telefono) filas.push({ termino: 'Teléfono', detalle: telefonoLegible(notas.telefono) ?? notas.telefono });
  filas.push({ termino: 'Total pagado', detalle: <span className="font-semibold tabular-nums">{dinero(pedido.total)}</span> });

  return (
    <div className={`${TARJETA} relative mx-auto max-w-2xl overflow-hidden px-5 py-8 text-center sm:px-10 sm:py-10`}>
      <Celebracion />
      <div className="relative">
        <PalomitaAnimada tamano={64} className="text-pier-verde" />
        <Aparecer alMontar retraso={0.1}>
          <h1 className={`${TITULO_PAGINA} mt-4`}>Pedido pagado</h1>
          <p className="mt-2 text-[15px] text-gray-700">Tu número de pedido</p>
          <p className="mt-1 break-all font-heading text-3xl font-semibold tabular-nums text-gray-900 sm:text-4xl">#{pedido.numero}</p>
        </Aparecer>
        <Aparecer alMontar retraso={0.18}>
          <dl className="mx-auto mt-6 max-w-md divide-y divide-gray-100 rounded-xl bg-pier-arena/60 px-4 text-left text-[15px]">
            {filas.map((fila) => (
              <div key={fila.termino} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-3">
                <dt className="text-[13px] font-semibold text-gray-600">{fila.termino}</dt>
                <dd className="min-w-0 break-words text-right text-gray-900">{fila.detalle}</dd>
              </div>
            ))}
          </dl>
          {pedido.por_confirmar && (
            <p className="mx-auto mt-4 max-w-md text-[14px] text-gray-700">
              Quedó por confirmar: la sucursal te avisa si puede prepararlo para esa fecha.
            </p>
          )}
          <p className="mx-auto mt-4 max-w-md text-[14px] text-gray-700">
            {recoger ? 'Presenta tu número de pedido al recoger.' : 'Te avisamos cuando salga en camino.'}
          </p>
          <Link to={`/cliente/pedidos?pedido=${pedido.id}`} className={`${BOTON_PRIMARIO} group mt-6`}>
            Ver mi pedido
            <ArrowRight
              size={18}
              aria-hidden="true"
              className="transition-transform duration-150 ease-out motion-safe:group-hover:translate-x-1"
            />
          </Link>
        </Aparecer>
      </div>
    </div>
  );
}
