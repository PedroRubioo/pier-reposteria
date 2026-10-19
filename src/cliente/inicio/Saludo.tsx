import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../../context/AuthContext';
import { useBloque, useContenidoSitio } from '../../sitio/ContenidoSitioProvider';
import type { PedidoCliente } from '../api/tipos';
import { Esqueleto } from '../componentes/Esqueleto';
import { Aparecer } from '../movimiento/Aparecer';
import { TITULO_PAGINA } from '../movimiento/clases';
import { CURVA, DURACION } from '../movimiento/tokens';
import { saludoPorHora } from '../utilidades/horario';
import { legible } from '../utilidades/texto';
import { lineaDePedido } from './pedidos';
import { resumenTienda, useAhora } from './tienda';

// Saludo del Inicio (§3.3): «Buenas tardes, Ana» (hora de Huejutla) y una
// línea con el estado real del pedido más urgente o, sin pedido, de la
// tienda. Es el único h1 de la página. La línea cruza con opacidad cuando
// cambia (un refresco que trae otro estado) y reserva su alto: no empuja lo
// de abajo al llegar.

interface Props {
  /** El pedido en curso más urgente, o null */
  pedido: PedidoCliente | null;
  /** Aún no responde la primera petición de pedidos */
  cargandoPedido: boolean;
  /** Promociones vigentes de /api/publicaciones/promociones */
  totalPromociones: number;
}

export function Saludo({ pedido, cargandoPedido, totalPromociones }: Props) {
  const { user } = useAuth();
  const sucursales = useBloque('contacto.horarios');
  const { cargando: cargandoContenido } = useContenidoSitio();
  const ahora = useAhora();

  const nombre = legible(user?.nombre).split(/\s+/)[0] ?? '';
  const saludo = saludoPorHora(ahora);

  const listo = pedido !== null || (!cargandoPedido && !cargandoContenido);
  let linea: string | null = null;
  if (pedido) {
    linea = lineaDePedido(pedido);
  } else if (listo) {
    const tienda = resumenTienda(sucursales, ahora);
    const promos =
      totalPromociones > 0 ? `${totalPromociones} ${totalPromociones === 1 ? 'promoción' : 'promociones'} hoy` : '';
    linea = [tienda, promos].filter(Boolean).join(' · ') || null;
  }

  return (
    <header>
      <Aparecer alMontar>
        <h1 className={TITULO_PAGINA}>{nombre ? `${saludo}, ${nombre}` : saludo}</h1>
      </Aparecer>
      <Aparecer alMontar retraso={0.06} className="mt-1.5 min-h-12 sm:min-h-6">
        <AnimatePresence mode="wait" initial={false}>
          {linea ? (
            <motion.p
              key={linea}
              className="line-clamp-2 text-[15px] leading-6 text-gray-700"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { duration: DURACION.corta, ease: CURVA.entrada } }}
              exit={{ opacity: 0, transition: { duration: DURACION.toque, ease: CURVA.salida } }}
            >
              {linea}
            </motion.p>
          ) : listo ? null : (
            <motion.div key="cargando" className="py-1" exit={{ opacity: 0, transition: { duration: DURACION.toque } }}>
              <span className="sr-only">Cargando el estado de tu pedido…</span>
              <Esqueleto className="h-4 w-64 max-w-full" />
            </motion.div>
          )}
        </AnimatePresence>
      </Aparecer>
    </header>
  );
}
