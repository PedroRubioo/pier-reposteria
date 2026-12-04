import { useEffect, useId, useState } from 'react';
import { etiquetaTemperatura } from '../../utils/temperatura';
import { Link } from 'react-router-dom';
import { useAnimate } from 'motion/react';
import { Minus, Plus, Trash2 } from 'lucide-react';
import type { ItemCarrito } from '../api/tipos';
import { FotoProducto } from '../componentes/FotoProducto';
import { Precio } from '../componentes/Precio';
import { Desplegable } from '../movimiento/Desplegable';
import { MontoAnimado } from '../movimiento/MontoAnimado';
import { NumeroAnimado } from '../movimiento/NumeroAnimado';
import { PRESIONABLE, TARJETA, TITULO_TARJETA } from '../movimiento/clases';
import { CURVA } from '../movimiento/tokens';
import { useMovimientoReducido } from '../movimiento/useMovimientoReducido';
import { legible } from '../utilidades/texto';

// Renglón del carrito (§4.4): foto, nombre (enlace al producto), tamaño solo
// si el producto tiene grande, precio unitario con descuento, cantidad,
// subtotal y «Quitar». En pantallas angostas pasa a dos filas (foto +
// nombre; cantidad + subtotal). Al llegar al tope, el control se sacude y
// aparece «Solo quedan N»; los problemas del servidor (dado de baja, sin
// existencias, existencias insuficientes) se despliegan debajo.

/** El servidor no deja más de 100 piezas de un mismo producto y tamaño */
export const TOPE_RENGLON = 100;

interface Props {
  item: ItemCarrito;
  /** La que se muestra (la local mientras se guarda) */
  cantidad: number;
  /** Lo más que admite este renglón: existencias del producto menos los otros tamaños (y el tope de 100) */
  maximo: number;
  onCantidad: (cantidad: number) => void;
  onQuitar: () => void;
  /** Sube cada vez que el servidor rechaza un cambio: el control se sacude */
  rechazos: number;
}

// El color va aparte: dos utilidades text-* juntas las decide el orden del CSS de Tailwind, no el de la clase
const BOTON_CANTIDAD = `flex h-11 w-11 items-center justify-center rounded-xl disabled:cursor-not-allowed disabled:text-gray-300 disabled:hover:bg-transparent ${PRESIONABLE}`;
const BOTON_ACTIVO = 'text-gray-800 hover:bg-black/5';

export function RenglonCarrito({ item, cantidad, maximo, onCantidad, onQuitar, rechazos }: Props) {
  const reducido = useMovimientoReducido();
  const [control, animar] = useAnimate<HTMLDivElement>();
  const idTope = useId();
  const idProblema = useId();
  const [enTope, setEnTope] = useState(false);
  const nombre = legible(item.nombre);
  // Bebida fría o caliente; las que llegan de la app sin elegir se marcan
  const temperatura = etiquetaTemperatura(item.temperatura ?? (item.opcion_temperatura ? 'sin_elegir' : null));
  const enlace = `/cliente/producto/${item.producto_id}`;
  const descuento = item.tiene_descuento ? item.promo_descuento : null;
  const puedeSubir = cantidad < maximo;
  // Bajar sigue fallando en el servidor mientras no alcance las existencias: sin existencias solo se quita
  const puedeBajar = cantidad > 1 && maximo >= 1;
  const tope = enTope && !puedeSubir;
  const ajustarA = Math.min(maximo, TOPE_RENGLON);

  const sacudir = () => {
    if (reducido || !control.current) return;
    void animar(control.current, { x: [0, -5, 5, -3, 3, 0] }, { duration: 0.3, ease: CURVA.estandar });
  };

  // El servidor rechazó el último cambio
  useEffect(() => {
    if (rechazos > 0) sacudir();
    // sacudir solo depende de refs y de movimiento reducido
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rechazos]);

  const subir = () => {
    if (!puedeSubir) {
      setEnTope(true);
      sacudir();
      return;
    }
    onCantidad(cantidad + 1);
  };

  const bajar = () => {
    setEnTope(false);
    // Por encima de las existencias, bajar va directo a lo que hay
    onCantidad(cantidad - 1 > maximo ? maximo : cantidad - 1);
  };

  const textoTope =
    maximo >= TOPE_RENGLON ? `Puedes llevar hasta ${TOPE_RENGLON} piezas de un mismo producto y tamaño.` : `Solo quedan ${item.disponibles}.`;

  return (
    <article className={`${TARJETA} p-3 sm:p-4`} aria-label={nombre}>
      <div className="grid grid-cols-[80px_minmax(0,1fr)] gap-x-3 gap-y-3 sm:grid-cols-[96px_minmax(0,1fr)] sm:gap-x-4">
        <Link to={enlace} tabIndex={-1} aria-hidden="true" className="group block min-[400px]:row-span-2">
          <FotoProducto
            url={item.imagen_url}
            nombre={nombre}
            tamanos="(min-width: 640px) 96px, 80px"
            compacta
            className="h-20 w-20 overflow-hidden rounded-xl sm:h-24 sm:w-24"
          />
        </Link>

        <div className="flex min-w-0 items-start justify-between gap-2">
          <div className="min-w-0">
            <Link to={enlace} className={`${TITULO_TARJETA} line-clamp-2 break-words underline-offset-2 hover:underline`}>
              {nombre}
            </Link>
            <p className="mt-0.5 flex flex-wrap items-baseline gap-x-1.5 text-[13px] text-gray-600">
              {item.precio_grande !== null && <span>{item.tamano === 'grande' ? 'Grande' : 'Chico'} ·</span>}
              {temperatura && <span className={item.temperatura ? 'font-semibold text-pier-verde-oscuro' : 'text-amber-800'}>{temperatura} ·</span>}
              <Precio precio={item.precio_original} descuento={descuento} tamano="sm" />
              <span>c/u</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onQuitar}
            aria-label={`Quitar ${nombre} del carrito`}
            className={`-mr-1.5 -mt-1.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-gray-500 hover:bg-red-50 hover:text-red-700 ${PRESIONABLE}`}
          >
            <Trash2 size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="col-span-2 flex items-center justify-between gap-3 min-[400px]:col-span-1 min-[400px]:col-start-2">
          <div
            ref={control}
            role="group"
            aria-label={`Cantidad de ${nombre}`}
            className="inline-flex items-center rounded-xl bg-white ring-1 ring-gray-300"
          >
            <button
              type="button"
              onClick={bajar}
              disabled={!puedeBajar}
              aria-label={`Quitar uno de ${nombre}`}
              className={`${BOTON_CANTIDAD} ${BOTON_ACTIVO}`}
            >
              <Minus size={16} aria-hidden="true" />
            </button>
            <span className="flex min-w-[2.25rem] justify-center text-[15px] font-semibold text-gray-900" aria-live="polite">
              <NumeroAnimado valor={cantidad} />
            </span>
            <button
              type="button"
              onClick={subir}
              aria-disabled={!puedeSubir || undefined}
              aria-describedby={tope ? idTope : undefined}
              aria-label={`Agregar uno de ${nombre}`}
              className={`${BOTON_CANTIDAD} ${puedeSubir ? BOTON_ACTIVO : 'cursor-not-allowed text-gray-300'}`}
            >
              <Plus size={16} aria-hidden="true" />
            </button>
          </div>
          <MontoAnimado valor={item.precio_unitario * cantidad} className="text-[15px] font-semibold text-gray-900" />
        </div>

        <Desplegable abierto={tope && item.problema === null} id={idTope} className="col-span-2">
          <p className="rounded-xl bg-amber-50 px-3 py-2 text-[13px] font-medium text-gray-800 ring-1 ring-amber-200">{textoTope}</p>
        </Desplegable>

        <Desplegable abierto={item.problema !== null} id={idProblema} className="col-span-2">
          {item.problema === 'no_disponible' ? (
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl bg-red-50 px-3 py-1.5 ring-1 ring-red-200">
              <p className="text-[13px] font-semibold text-red-800">Ya no está disponible</p>
              <button
                type="button"
                onClick={onQuitar}
                className={`inline-flex h-9 items-center rounded-lg px-2 text-[13px] font-semibold text-red-800 hover:bg-red-100 ${PRESIONABLE}`}
              >
                Quitar
              </button>
            </div>
          ) : item.problema === 'agotado' ? (
            <p className="rounded-xl bg-amber-50 px-3 py-2 text-[13px] font-semibold text-gray-800 ring-1 ring-amber-200">
              Sin existencias hoy
            </p>
          ) : item.problema === 'insuficiente' ? (
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl bg-amber-50 px-3 py-1.5 ring-1 ring-amber-200">
              <p className="text-[13px] font-semibold text-gray-800">Solo quedan {item.disponibles}</p>
              <button
                type="button"
                onClick={ajustarA >= 1 ? () => onCantidad(ajustarA) : onQuitar}
                className={`inline-flex h-9 items-center rounded-lg px-2 text-[13px] font-semibold text-pier-verde-oscuro hover:bg-pier-verde/10 ${PRESIONABLE}`}
              >
                {ajustarA >= 1 ? `Ajustar a ${ajustarA}` : 'Quitar'}
              </button>
            </div>
          ) : null}
        </Desplegable>
      </div>
    </article>
  );
}
