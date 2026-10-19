import { useEffect, useId, useState } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import type { PaymentIntent, Stripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { AnimatePresence, motion } from 'motion/react';
import { Lock, Pencil, RotateCw } from 'lucide-react';
import { Esqueleto } from '../componentes/Esqueleto';
import { BotonMovimiento } from '../movimiento/BotonMovimiento';
import { Desplegable } from '../movimiento/Desplegable';
import { TARJETA, TITULO_SECCION } from '../movimiento/clases';
import { CURVA, DURACION, retrasoEscalon } from '../movimiento/tokens';
import { useMovimientoReducido } from '../movimiento/useMovimientoReducido';
import { dinero } from '../utilidades/texto';
import { FUENTES_STRIPE, aparienciaStripe } from './aparienciaStripe';
import type { IntentCreado } from './tipos';

// Paso 2 del checkout (§4.5): el resumen de la entrega con «Cambiar datos» y
// el Payment Element de Stripe (solo tarjeta, con los colores del tema).
// Después de confirmPayment se revisa paymentIntent.status: con succeeded o
// processing el cobro ya ocurrió y el checkout guarda el pago pendiente; con
// otro estado o error, se muestra el mensaje de Stripe sin guardar nada. El
// botón queda deshabilitado desde el cobro.

export interface FilaEntrega {
  termino: string;
  detalle: string;
}

interface Props {
  intent: IntentCreado;
  /** «Cuándo», «Sucursal» o «Dirección», «Recoge», «Teléfono» */
  filas: FilaEntrega[];
  onCambiarDatos: () => void;
  /** El cobro ocurrió (succeeded) o el banco lo está procesando (processing) */
  onCobrado: (paymentIntentId: string, procesando: boolean) => void;
}

// Stripe.js se carga una vez por llave. Si falla (sin red), se olvida para
// poder reintentar.
const cargas = new Map<string, Promise<Stripe | null>>();
const cargarStripe = (llave: string): Promise<Stripe | null> => {
  const previa = cargas.get(llave);
  if (previa) return previa;
  const carga = loadStripe(llave).catch(() => null);
  cargas.set(llave, carga);
  return carga;
};

const cobroHecho = (intento: PaymentIntent | null | undefined): intento is PaymentIntent =>
  intento?.status === 'succeeded' || intento?.status === 'processing';

const lista = (productos: string[]): string =>
  productos.length <= 1 ? (productos[0] ?? '') : `${productos.slice(0, -1).join(', ')} y ${productos[productos.length - 1]}`;

function FormularioPago({ intent, onCobrado }: Pick<Props, 'intent' | 'onCobrado'>) {
  const stripe = useStripe();
  const elements = useElements();
  const idError = useId();
  const [listo, setListo] = useState(false);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [procesando, setProcesando] = useState(false);
  const [cobrado, setCobrado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fallos, setFallos] = useState(0);

  const fallar = (mensaje: string) => {
    setError(mensaje);
    setFallos((n) => n + 1);
    setProcesando(false);
  };

  const cobrar = (intento: PaymentIntent) => {
    setCobrado(true);
    onCobrado(intento.id, intento.status === 'processing');
  };

  const pagar = async () => {
    if (!stripe || !elements || procesando || cobrado) return;
    setProcesando(true);
    setError(null);
    try {
      const resultado = await stripe.confirmPayment({ elements, redirect: 'if_required' });
      if (!resultado.error) {
        if (cobroHecho(resultado.paymentIntent)) {
          cobrar(resultado.paymentIntent);
          return;
        }
        fallar('Tu banco no completó el cobro: no se te cargó nada. Revisa los datos de tu tarjeta o usa otra.');
        return;
      }
      // Un rechazo o un dato inválido de la tarjeta es definitivo. Cualquier
      // otro error (red, estado inesperado) puede llegar con el cobro ya hecho:
      // se pregunta a Stripe antes de ofrecer pagar otra vez.
      const { type, message } = resultado.error;
      if (type !== 'card_error' && type !== 'validation_error') {
        let intento = resultado.error.payment_intent ?? null;
        if (!cobroHecho(intento)) {
          intento = await stripe
            .retrievePaymentIntent(intent.clientSecret)
            .then((r) => r.paymentIntent ?? null)
            .catch(() => null);
        }
        if (cobroHecho(intento)) {
          cobrar(intento);
          return;
        }
      }
      fallar(message || 'No pudimos procesar el pago. Revisa los datos de tu tarjeta e inténtalo de nuevo.');
    } catch {
      fallar('No pudimos comunicarnos con el procesador de pagos. Revisa tu conexión e inténtalo de nuevo.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="relative min-h-[214px]">
        <AnimatePresence initial={false}>
          {!listo && !errorCarga && (
            <motion.div
              key="esqueleto"
              aria-hidden="true"
              exit={{ opacity: 0, transition: { duration: DURACION.corta } }}
              className="absolute inset-0 space-y-3"
            >
              <Esqueleto className="h-4 w-28 rounded-md" />
              <Esqueleto className="h-11 w-full rounded-xl" />
              <div className="grid grid-cols-2 gap-3">
                <Esqueleto className="h-11 w-full rounded-xl" />
                <Esqueleto className="h-11 w-full rounded-xl" />
              </div>
              <Esqueleto className="h-11 w-full rounded-xl" />
            </motion.div>
          )}
        </AnimatePresence>
        <motion.div
          initial={false}
          animate={{ opacity: listo ? 1 : 0 }}
          transition={{ duration: DURACION.media, ease: CURVA.entrada }}
        >
          <PaymentElement
            // Solo tarjeta (el intent es payment_method_types ['card']): sin el registro opcional de Link, que pedía un correo más
            options={{ layout: 'tabs', wallets: { link: 'never' } }}
            onReady={() => setListo(true)}
            onLoadError={() =>
              setErrorCarga('No pudimos cargar el formulario de la tarjeta. Revisa tu conexión y recarga la página.')
            }
          />
        </motion.div>
        {errorCarga && (
          <p role="alert" className="absolute inset-x-0 top-0 rounded-xl bg-red-50 px-4 py-3 text-[14px] font-medium text-red-800 ring-1 ring-red-200">
            {errorCarga}
          </p>
        )}
      </div>

      <Desplegable abierto={error !== null} id={idError}>
        <motion.p
          key={fallos}
          role="alert"
          animate={{ x: [0, -6, 6, -3, 3, 0] }}
          transition={{ duration: DURACION.larga, ease: CURVA.estandar }}
          className="rounded-xl bg-red-50 px-4 py-3 text-[14px] font-medium text-red-800 ring-1 ring-red-200"
        >
          {error}
        </motion.p>
      </Desplegable>

      <BotonMovimiento
        tamano="lg"
        className="w-full"
        cargando={procesando || cobrado}
        disabled={!stripe || !elements || !listo || cobrado}
        aria-describedby={error ? idError : undefined}
        onClick={() => void pagar()}
      >
        <Lock size={16} aria-hidden="true" />
        Pagar {dinero(intent.total)}
      </BotonMovimiento>
      <p className="text-center text-[13px] text-gray-600">
        Pago con tarjeta procesado por Stripe. Pier no guarda los datos de tu tarjeta.
      </p>
    </div>
  );
}

export function PasoPago({ intent, filas, onCambiarDatos, onCobrado }: Props) {
  const idEntrega = useId();
  const idPago = useId();
  const reducido = useMovimientoReducido();
  const [intentoCarga, setIntentoCarga] = useState(0);
  const [stripe, setStripe] = useState<Promise<Stripe | null> | null>(null);
  const [sinStripe, setSinStripe] = useState(false);
  // La apariencia se calcula una vez por intent: con el tema que está puesto
  const [apariencia] = useState(() => aparienciaStripe(reducido));

  useEffect(() => {
    let vigente = true;
    const promesa = cargarStripe(intent.publishableKey);
    promesa.then((cargado) => {
      if (!vigente) return;
      if (cargado) {
        setSinStripe(false);
        setStripe(promesa);
      } else {
        cargas.delete(intent.publishableKey);
        setSinStripe(true);
      }
    });
    return () => {
      vigente = false;
    };
  }, [intent.publishableKey, intentoCarga]);

  return (
    <div className="space-y-4">
      <section aria-labelledby={idEntrega} className={`${TARJETA} p-5 sm:p-6`}>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h2 id={idEntrega} className={TITULO_SECCION}>
            Entrega
          </h2>
          <BotonMovimiento variante="fantasma" tamano="sm" onClick={onCambiarDatos} className="-mr-2">
            <Pencil size={14} aria-hidden="true" />
            Cambiar datos
          </BotonMovimiento>
        </div>
        <dl className="mt-3 divide-y divide-gray-100 text-[15px]">
          {filas.map((fila, i) => (
            <motion.div
              key={fila.termino}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: DURACION.media, ease: CURVA.entrada, delay: retrasoEscalon(i) }}
              className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-2.5"
            >
              <dt className="text-[13px] font-semibold text-gray-600">{fila.termino}</dt>
              <dd className="min-w-0 break-words text-right text-gray-900">{fila.detalle}</dd>
            </motion.div>
          ))}
        </dl>
        {intent.por_confirmar && (
          <div role="status" className="mt-3 rounded-xl bg-amber-50 p-4 ring-1 ring-amber-200">
            <p className="text-[14px] font-semibold text-gray-900">
              Quedará por confirmar: la sucursal te avisa si puede prepararlo para esa fecha.
            </p>
            {intent.productos_por_confirmar.length > 0 && (
              <p className="mt-0.5 text-[14px] text-gray-700">Sin existencias hoy: {lista(intent.productos_por_confirmar)}.</p>
            )}
          </div>
        )}
      </section>

      <section aria-labelledby={idPago} className={`${TARJETA} p-5 sm:p-6`}>
        <h2 id={idPago} className={`${TITULO_SECCION} mb-4`}>
          Pago con tarjeta
        </h2>
        {sinStripe ? (
          <div role="alert" className="rounded-xl bg-red-50 p-4 ring-1 ring-red-200">
            <p className="text-[14px] font-medium text-red-800">
              No pudimos cargar el formulario de pago. Revisa tu conexión y vuelve a intentarlo.
            </p>
            <BotonMovimiento variante="secundario" tamano="sm" className="mt-3" onClick={() => setIntentoCarga((n) => n + 1)}>
              <RotateCw size={14} aria-hidden="true" />
              Reintentar
            </BotonMovimiento>
          </div>
        ) : stripe ? (
          <Elements
            key={intent.clientSecret}
            stripe={stripe}
            options={{ clientSecret: intent.clientSecret, appearance: apariencia, fonts: FUENTES_STRIPE, locale: 'es-419' }}
          >
            <FormularioPago intent={intent} onCobrado={onCobrado} />
          </Elements>
        ) : (
          <div aria-hidden="true" className="space-y-3">
            <Esqueleto className="h-4 w-28 rounded-md" />
            <Esqueleto className="h-11 w-full rounded-xl" />
            <div className="grid grid-cols-2 gap-3">
              <Esqueleto className="h-11 w-full rounded-xl" />
              <Esqueleto className="h-11 w-full rounded-xl" />
            </div>
            <Esqueleto className="mt-5 h-12 w-full rounded-xl" />
          </div>
        )}
      </section>
    </div>
  );
}
