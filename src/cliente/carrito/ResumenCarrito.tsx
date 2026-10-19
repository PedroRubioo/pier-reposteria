import { useId } from 'react';
import { ArrowRight } from 'lucide-react';
import { BotonMovimiento } from '../movimiento/BotonMovimiento';
import { Desplegable } from '../movimiento/Desplegable';
import { MontoAnimado } from '../movimiento/MontoAnimado';
import { NumeroAnimado } from '../movimiento/NumeroAnimado';
import { TARJETA } from '../movimiento/clases';

// Resumen del carrito (§4.4): subtotal, la nota del envío (se calcula en el
// checkout) y «Continuar al pago». En escritorio es una tarjeta fija al
// bajar (sticky top-24); en teléfono el botón va en una barra sticky abajo,
// dentro de la página. Con productos dados de baja no deja continuar y dice
// por qué; con faltantes de existencias deja continuar con la nota.

const NOTA_SIN_EXISTENCIAS =
  'Algunos productos no tienen existencias hoy: puedes programar la recogida para otro día (queda por confirmar) o quitarlos.';
const RAZON_NO_DISPONIBLE = 'Quita los productos que ya no están disponibles para continuar.';

interface Props {
  subtotal: number;
  piezas: number;
  /** Hay productos dados de baja: el botón se deshabilita con esta razón */
  bloqueado: boolean;
  /** Hay productos sin existencias hoy (deja continuar) */
  sinExistencias: boolean;
  /** Guardando cambios antes de ir al pago */
  saliendo: boolean;
  onContinuar: () => void;
}

export function ResumenCarrito({ subtotal, piezas, bloqueado, sinExistencias, saliendo, onContinuar }: Props) {
  const idTitulo = useId();
  const idRazon = useId();
  const idNota = useId();

  return (
    <section aria-labelledby={idTitulo} className={`${TARJETA} p-5`}>
      <h2 id={idTitulo} className="font-heading text-xl font-semibold text-gray-900">
        Resumen
      </h2>
      <dl className="mt-4 space-y-2 text-[15px]">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-gray-700">
            Subtotal (<NumeroAnimado valor={piezas} /> {piezas === 1 ? 'producto' : 'productos'})
          </dt>
          <dd className="text-xl font-semibold text-pier-verde-oscuro">
            <MontoAnimado valor={subtotal} />
          </dd>
        </div>
      </dl>
      <p className="mt-3 text-[13px] text-gray-600">Envío: se calcula al elegir cómo lo recibes (recoger es gratis).</p>

      <Desplegable abierto={bloqueado} id={idRazon} className="mt-4">
        <p className="rounded-xl bg-red-50 px-3 py-2 text-[13px] font-medium text-red-800 ring-1 ring-red-200">{RAZON_NO_DISPONIBLE}</p>
      </Desplegable>
      <Desplegable abierto={!bloqueado && sinExistencias} id={idNota} className="mt-4">
        <p className="rounded-xl bg-amber-50 px-3 py-2 text-[13px] text-gray-800 ring-1 ring-amber-200">{NOTA_SIN_EXISTENCIAS}</p>
      </Desplegable>

      <BotonMovimiento
        tamano="lg"
        icono={ArrowRight}
        cargando={saliendo}
        disabled={bloqueado}
        aria-describedby={bloqueado ? idRazon : sinExistencias ? idNota : undefined}
        onClick={onContinuar}
        className="mt-5 hidden w-full lg:inline-flex"
      >
        Continuar al pago
      </BotonMovimiento>
    </section>
  );
}

/** Teléfono y tableta: subtotal y «Continuar al pago» siempre a la vista mientras se ve el carrito */
export function BarraPagoMovil({ subtotal, bloqueado, saliendo, onContinuar }: Omit<Props, 'piezas' | 'sinExistencias'>) {
  const idRazon = useId();
  return (
    <div className="sticky bottom-0 z-30 -mx-4 mt-4 border-t border-black/5 bg-white px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 sm:-mx-6 sm:px-6 lg:hidden">
      {bloqueado && (
        <p id={idRazon} className="mb-2 text-[13px] font-medium text-red-800">
          {RAZON_NO_DISPONIBLE}
        </p>
      )}
      <div className="flex items-center gap-4">
        <div>
          <p className="text-[13px] text-gray-600">Subtotal</p>
          <p className="text-lg font-semibold text-pier-verde-oscuro">
            <MontoAnimado valor={subtotal} />
          </p>
        </div>
        <BotonMovimiento
          tamano="lg"
          icono={ArrowRight}
          cargando={saliendo}
          disabled={bloqueado}
          aria-describedby={bloqueado ? idRazon : undefined}
          onClick={onContinuar}
          className="flex-1"
        >
          Continuar al pago
        </BotonMovimiento>
      </div>
    </div>
  );
}
