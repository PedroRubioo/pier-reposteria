import { useEffect, useRef, useState } from 'react';
import type { Ref } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useAnimate } from 'motion/react';
import { ArrowRight, Minus, Plus, Share2 } from 'lucide-react';
import { agregarAlCarrito } from '../api/carrito';
import { ErrorApi, mensajeError } from '../api/http';
import { precioConDescuento } from '../api/promociones';
import type { Tamano, Temperatura } from '../api/tipos';
import { useAvisos } from '../componentes/Avisos';
import { BotonAgregar, BotonAvisame } from '../componentes/BotonAgregar';
import { CorazonFavorito } from '../componentes/CorazonFavorito';
import { Segmentado } from '../componentes/Segmentado';
import { BotonMovimiento } from '../movimiento/BotonMovimiento';
import { MontoAnimado } from '../movimiento/MontoAnimado';
import { NumeroAnimado } from '../movimiento/NumeroAnimado';
import { PRESIONABLE, TARJETA } from '../movimiento/clases';
import { CURVA, DURACION } from '../movimiento/tokens';
import { useMovimientoReducido } from '../movimiento/useMovimientoReducido';
import { dinero } from '../utilidades/texto';
import { POCAS_EXISTENCIAS, claveCompra, precioDelTamano, topeCantidad } from './compra';
import type { InfoCompra } from './compra';

// Compra en el detalle (§4.3): tamaño (si hay grande) con su precio,
// precio y total que cuentan al cambiar, cantidad con tope en las
// existencias reales, «Agregar al carrito», «Comprar ahora», favorito y
// compartir. Más abajo, la barra inferior del teléfono (BarraCompra).
//
// «Comprar ahora» solo lleva al pago si agregar salió bien; si en esta vista
// ya se agregó ese tamaño (y temperatura), solo lleva al pago (no lo duplica).
// Bebidas frías o calientes: «¿Cómo la quieres?» con el precio de cada una;
// sin elegir, «Agregar» abre la misma pregunta (BotonAgregar). Si el
// servidor lo rechaza por existencias, el aviso ofrece «Ir al carrito».

interface Props {
  info: InfoCompra;
  tamano: Tamano;
  onTamano: (tamano: Tamano) => void;
  /** Solo en bebidas con la opción; null mientras no elige */
  temperatura: Temperatura | null;
  onTemperatura: (temperatura: Temperatura) => void;
  cantidad: number;
  onCantidad: (cantidad: number) => void;
  /** Ya agregados en esta vista (claveCompra: tamaño y temperatura) */
  agregados: ReadonlySet<string>;
  onAgregado: (clave: string) => void;
  favorito: boolean;
  onFavorito: (activo: boolean) => void;
  /** Los botones principales: la página sabe así si salieron de la pantalla */
  refBotones: Ref<HTMLDivElement>;
}

export function CompraProducto({
  info,
  tamano,
  onTamano,
  temperatura,
  onTemperatura,
  cantidad,
  onCantidad,
  agregados,
  onAgregado,
  favorito,
  onFavorito,
  refBotones,
}: Props) {
  const navigate = useNavigate();
  const { avisar } = useAvisos();
  const [comprando, setComprando] = useState(false);
  const montado = useRef(true);
  useEffect(() => {
    montado.current = true;
    return () => {
      montado.current = false;
    };
  }, []);

  const agotado = info.existencias <= 0;
  const tope = topeCantidad(info);
  const temperaturaElegida = info.opcionTemperatura ? temperatura : null;
  const base = precioDelTamano(info, tamano, temperaturaElegida);
  const unitario = precioConDescuento(base, info.descuento);
  const conDescuento = info.descuento !== null && info.descuento > 0;
  const clave = claveCompra(tamano, temperaturaElegida);

  const comprarAhora = async () => {
    if (comprando) return;
    if (info.opcionTemperatura && temperaturaElegida === null) {
      avisar('Elige si la quieres caliente o fría', 'error');
      return;
    }
    if (agregados.has(clave)) {
      navigate('/cliente/checkout');
      return;
    }
    setComprando(true);
    try {
      await agregarAlCarrito({ producto_id: info.id, cantidad, tamano, temperatura: temperaturaElegida });
      onAgregado(clave);
      navigate('/cliente/checkout');
    } catch (error) {
      const porExistencias = error instanceof ErrorApi && error.status === 400 && /quedan|agotado|hasta 100/i.test(error.message);
      avisar(
        mensajeError(error),
        'error',
        porExistencias ? { accion: { texto: 'Ir al carrito', alPulsar: () => navigate('/cliente/carrito') } } : undefined,
      );
    } finally {
      if (montado.current) setComprando(false);
    }
  };

  return (
    <div className={`${TARJETA} space-y-5 p-4 sm:p-5`}>
      {info.precioGrande !== null && (
        <div>
          <p className="mb-1.5 text-[13px] font-semibold text-gray-700">Tamaño</p>
          <Segmentado
            etiqueta="Tamaño"
            valor={tamano}
            onCambio={(valor) => onTamano(valor === 'grande' ? 'grande' : 'chico')}
            opciones={[
              { valor: 'chico', texto: `Chico · ${dinero(precioConDescuento(info.precioChico, info.descuento))}` },
              { valor: 'grande', texto: `Grande · ${dinero(precioConDescuento(info.precioGrande, info.descuento))}` },
            ]}
          />
        </div>
      )}

      {info.opcionTemperatura && (
        <div>
          <p className="mb-1.5 text-[13px] font-semibold text-gray-700">¿Cómo la quieres?</p>
          <Segmentado
            etiqueta="¿Caliente o fría?"
            valor={temperaturaElegida ?? ''}
            onCambio={(valor) => onTemperatura(valor === 'fria' ? 'fria' : 'caliente')}
            opciones={(['caliente', 'fria'] as const).map((valor) => ({
              valor,
              texto: `${valor === 'caliente' ? 'Caliente' : 'Fría'} · ${dinero(precioConDescuento(precioDelTamano(info, tamano, valor), info.descuento))}`,
            }))}
          />
        </div>
      )}

      <div>
        <p className="sr-only">Precio</p>
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
          <MontoAnimado valor={unitario} className="font-heading text-[30px] font-semibold leading-none text-pier-verde-oscuro" />
          {conDescuento && (
            <>
              <span className="text-[15px] tabular-nums text-gray-500 line-through">
                <span className="sr-only">Antes </span>
                {dinero(base)}
              </span>
              <span className="rounded-md bg-pier-dorado px-2 py-0.5 text-xs font-semibold text-gray-900">
                −{Math.round(info.descuento ?? 0)} %
              </span>
            </>
          )}
        </div>
      </div>

      {agotado ? (
        <p className="text-[15px] font-semibold text-gray-900">Agotado por ahora</p>
      ) : (
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
          <div>
            <p id={`cantidad-${info.id}`} className="mb-1.5 text-[13px] font-semibold text-gray-700">
              Cantidad
            </p>
            <div role="group" aria-labelledby={`cantidad-${info.id}`} className="inline-flex items-center rounded-xl bg-pier-arena/70 p-1 ring-1 ring-black/5">
              <button
                type="button"
                onClick={() => onCantidad(Math.max(1, cantidad - 1))}
                disabled={cantidad <= 1}
                aria-label="Quitar uno"
                className={`flex h-11 w-11 items-center justify-center rounded-lg text-gray-800 hover:bg-white disabled:opacity-40 ${PRESIONABLE}`}
              >
                <Minus size={18} aria-hidden="true" />
              </button>
              <span className="flex min-w-10 justify-center text-[17px] font-semibold text-gray-900" aria-live="polite">
                <NumeroAnimado valor={cantidad} />
              </span>
              <button
                type="button"
                onClick={() => onCantidad(Math.min(tope, cantidad + 1))}
                disabled={cantidad >= tope}
                aria-label="Agregar uno"
                className={`flex h-11 w-11 items-center justify-center rounded-lg text-gray-800 hover:bg-white disabled:opacity-40 ${PRESIONABLE}`}
              >
                <Plus size={18} aria-hidden="true" />
              </button>
            </div>
            {info.existencias <= POCAS_EXISTENCIAS && <QuedanPocas existencias={info.existencias} />}
          </div>
          <div className="text-right">
            <p className="text-[13px] font-semibold text-gray-700">Total</p>
            <MontoAnimado valor={unitario * cantidad} className="text-[22px] font-semibold text-gray-900" />
          </div>
        </div>
      )}

      {/* Teléfono: «Agregar» a lo ancho y debajo «Comprar ahora», favorito y compartir; en una fila si cabe */}
      <div ref={refBotones} className="flex flex-wrap items-center gap-2">
        {agotado ? (
          <BotonAvisame productoId={info.id} nombre={info.nombre} variante="texto" />
        ) : (
          <div className="basis-full sm:flex-1 sm:basis-auto [&>button]:w-full">
            <BotonAgregar
              productoId={info.id}
              nombre={info.nombre}
              imagenUrl={info.imagenUrl}
              tamano={tamano}
              temperatura={temperaturaElegida}
              cantidad={cantidad}
              variante="texto"
              alAgregar={() => onAgregado(clave)}
            />
          </div>
        )}
        <div className={`flex items-center gap-2 ${agotado ? '' : 'flex-1'}`}>
          {!agotado && (
            <BotonMovimiento variante="secundario" onClick={comprarAhora} cargando={comprando} icono={ArrowRight} className="flex-1">
              Comprar ahora
            </BotonMovimiento>
          )}
          <CorazonFavorito productoId={info.id} nombre={info.nombre} activo={favorito} onCambio={onFavorito} />
          <BotonCompartir productoId={info.id} nombre={info.nombre} />
        </div>
      </div>

      <p className="text-[13px] text-gray-600">Recoges en sucursal o te lo llevamos a domicilio (el envío depende de tu colonia).</p>
    </div>
  );
}

/** «Quedan N»: late una vez cuando el número cambia (no al aparecer) */
function QuedanPocas({ existencias }: { existencias: number }) {
  const [alcance, animar] = useAnimate<HTMLParagraphElement>();
  const reducido = useMovimientoReducido();
  const previo = useRef(existencias);

  useEffect(() => {
    if (previo.current === existencias) return;
    previo.current = existencias;
    if (!reducido && alcance.current) {
      animar(alcance.current, { scale: [1, 1.12, 1] }, { duration: DURACION.larga, ease: CURVA.estandar });
    }
  }, [existencias, reducido, alcance, animar]);

  return (
    <div className="mt-1.5">
      <p ref={alcance} className="inline-block origin-left text-[13px] font-semibold text-amber-800">
        {existencias === 1 ? 'Queda 1' : `Quedan ${existencias}`}
      </p>
    </div>
  );
}

/** Compartir: la hoja del sistema si existe; si no, copia el enlace público */
function BotonCompartir({ productoId, nombre }: { productoId: number; nombre: string }) {
  const { avisar } = useAvisos();

  const compartir = async () => {
    const url = `${window.location.origin}/producto/${productoId}`;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: nombre, url });
        return;
      } catch (error) {
        // Cerrar la hoja del sistema no es un error
        if (error instanceof DOMException && error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      avisar('Enlace copiado', 'exito');
    } catch {
      avisar('No pudimos copiar el enlace. Cópialo de la barra de direcciones.', 'error');
    }
  };

  return (
    <button
      type="button"
      onClick={compartir}
      aria-label={`Compartir ${nombre}`}
      className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-gray-700 shadow-sm ring-1 ring-black/5 hover:bg-pier-arena ${PRESIONABLE}`}
    >
      <Share2 size={18} aria-hidden="true" />
    </button>
  );
}

interface PropsBarra {
  info: InfoCompra;
  tamano: Tamano;
  temperatura: Temperatura | null;
  cantidad: number;
  visible: boolean;
  onAgregado: (clave: string) => void;
}

/**
 * Barra inferior del teléfono: precio y «Agregar» cuando los botones
 * principales salieron de la pantalla. Es sticky (no fixed) y no ocupa
 * lugar: la página la pone al final de su contenedor.
 */
export function BarraCompra({ info, tamano, temperatura, cantidad, visible, onAgregado }: PropsBarra) {
  const temperaturaElegida = info.opcionTemperatura ? temperatura : null;
  const unitario = precioConDescuento(precioDelTamano(info, tamano, temperaturaElegida), info.descuento);
  const reducido = useMovimientoReducido();

  return (
    <div className="sticky bottom-0 z-30 h-0">
      <AnimatePresence>
        {visible && (
          <motion.div
            key="barra"
            initial={reducido ? { opacity: 0 } : { y: '100%' }}
            animate={reducido ? { opacity: 1 } : { y: 0 }}
            exit={reducido ? { opacity: 0 } : { y: '100%' }}
            transition={{ duration: DURACION.media, ease: CURVA.entrada }}
            className="absolute inset-x-0 bottom-0 -mx-4 border-t border-black/5 bg-white px-4 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(0,0,0,0.06)] sm:-mx-6 sm:px-6"
          >
            <div className="flex items-center gap-3 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] text-gray-600">
                  {info.nombre}
                  {info.precioGrande !== null && ` · ${tamano === 'grande' ? 'Grande' : 'Chico'}`}
                  {temperaturaElegida !== null && ` · ${temperaturaElegida === 'fria' ? 'Fría' : 'Caliente'}`}
                  {cantidad > 1 && ` · ${cantidad} piezas`}
                </p>
                <MontoAnimado valor={unitario * cantidad} className="text-[17px] font-semibold text-pier-verde-oscuro" />
              </div>
              <BotonAgregar
                productoId={info.id}
                nombre={info.nombre}
                imagenUrl={info.imagenUrl}
                tamano={tamano}
                temperatura={temperaturaElegida}
                cantidad={cantidad}
                variante="texto"
                alAgregar={() => onAgregado(claveCompra(tamano, temperaturaElegida))}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
