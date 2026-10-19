import { useId } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Bike, Store } from 'lucide-react';
import type { DireccionContacto, SucursalHorario } from '../../sitio/bloques/contacto';
import type { Recurso } from '../api/useRecurso';
import { Esqueleto } from '../componentes/Esqueleto';
import { BotonMovimiento } from '../movimiento/BotonMovimiento';
import { Desplegable } from '../movimiento/Desplegable';
import { MontoAnimado } from '../movimiento/MontoAnimado';
import {
  BOTON_SECUNDARIO,
  CAMPO,
  CAMPO_AREA,
  CAMPO_ERROR,
  ERROR_CAMPO,
  ETIQUETA_CAMPO,
  TARJETA,
  TITULO_SECCION,
} from '../movimiento/clases';
import { CURVA, DURACION } from '../movimiento/tokens';
import { dinero } from '../utilidades/texto';
import { GrupoRadio } from './GrupoRadio';
import { LibretaDirecciones } from './LibretaDirecciones';
import { SelectorCuando } from './SelectorCuando';
import { SelectorSucursal } from './SelectorSucursal';
import type { Programacion, Rango } from './horarios';
import type { ColoniaCobertura, DatosEntrega, Direccion, ErroresEntrega, Modalidad } from './tipos';

// Paso 1 del checkout (§4.5): cómo lo recibes, dónde, cuándo, quién recoge
// y notas. En teléfono, el total y «Continuar» quedan en una barra fija
// abajo (sticky dentro de la página, no fixed).

export const MAX_NOTAS = 300;

/** Productos sin existencias o dados de baja frente a la entrega elegida */
export type AvisoExistencias =
  /** Dados de baja: hay que quitarlos del carrito */
  | { tipo: 'no_disponible'; productos: string[] }
  /** Sin existencias hoy y la entrega no lo permite (domicilio, hoy o «lo antes posible») */
  | { tipo: 'bloquea'; productos: string[]; modalidad: Modalidad }
  /** Recoger otro día: el pedido queda por confirmar */
  | { tipo: 'por_confirmar'; productos: string[] };

interface Props {
  datos: DatosEntrega;
  onCambio: (cambio: Partial<DatosEntrega>) => void;
  errores: ErroresEntrega;
  sucursales: readonly SucursalHorario[];
  general: DireccionContacto;
  sucursalesCargando: boolean;
  /** Nombre de la sucursal elegida (o la que viene elegida) */
  sucursal: string | null;
  direcciones: Recurso<Direccion[]>;
  /** id de la dirección elegida (o la que viene elegida) */
  direccionId: number | null;
  colonias: Recurso<ColoniaCobertura[]>;
  inmediata: boolean;
  inmediataDisponible: boolean;
  rango: Rango;
  programacion: Programacion;
  aviso: AvisoExistencias | null;
  errorGeneral: string | null;
  /** Cambia con cada error nuevo: repite la sacudida */
  fallos: number;
  total: number;
  /** A domicilio sin dirección: el total aún no lleva el envío */
  sinEnvio: boolean;
  creando: boolean;
  onContinuar: () => void;
}

/** «Envío de $0 a $30 según tu colonia», «Envío de $30», «Envío gratis» o sin envío (las cifras salen de las tarifas) */
function textoEnvio(colonias: Recurso<ColoniaCobertura[]>): string {
  if (!colonias.datos) return 'Envío según tu colonia';
  if (colonias.datos.length === 0) return 'Por ahora no hay envío a domicilio';
  const tarifas = colonias.datos.map((c) => c.tarifa);
  const minima = Math.min(...tarifas);
  const maxima = Math.max(...tarifas);
  if (minima === maxima) return minima === 0 ? 'Envío gratis' : `Envío de ${dinero(minima)}`;
  return `Envío de ${dinero(minima)} a ${dinero(maxima)} según tu colonia`;
}

const lista = (productos: string[]): string =>
  productos.length <= 1 ? (productos[0] ?? '') : `${productos.slice(0, -1).join(', ')} y ${productos[productos.length - 1]}`;

function TextoAviso({ aviso }: { aviso: AvisoExistencias }) {
  if (aviso.tipo === 'no_disponible') {
    return (
      <>
        <p className="text-[14px] font-semibold text-gray-900">
          {lista(aviso.productos)} ya no {aviso.productos.length > 1 ? 'están disponibles' : 'está disponible'}.
        </p>
        <p className="mt-0.5 text-[14px] text-gray-700">Quítalo de tu carrito para continuar.</p>
        <Link to="/cliente/carrito" className={`${BOTON_SECUNDARIO} mt-3`}>
          Ir al carrito
        </Link>
      </>
    );
  }
  if (aviso.tipo === 'bloquea') {
    return (
      <>
        <p className="text-[14px] font-semibold text-gray-900">Sin existencias hoy: {lista(aviso.productos)}.</p>
        <p className="mt-0.5 text-[14px] text-gray-700">
          {aviso.modalidad === 'domicilio'
            ? 'Para enviarlo hoy, quítalos o ajusta la cantidad en tu carrito. Si prefieres recoger en sucursal otro día, tu pedido puede quedar por confirmar.'
            : 'Quítalos o ajusta la cantidad en tu carrito, o programa la recogida para otro día (queda por confirmar).'}
        </p>
        <Link to="/cliente/carrito" className={`${BOTON_SECUNDARIO} mt-3`}>
          Ir al carrito
        </Link>
      </>
    );
  }
  return (
    <>
      <p className="text-[14px] font-semibold text-gray-900">
        Quedará por confirmar: la sucursal te avisa si puede prepararlo para esa fecha.
      </p>
      <p className="mt-0.5 text-[14px] text-gray-700">Sin existencias hoy: {lista(aviso.productos)}.</p>
    </>
  );
}

export function PasoEntrega(props: Props) {
  const { datos, onCambio, errores, aviso } = props;
  const idTitulo = useId();
  const idModalidad = useId();
  const idAviso = useId();
  const idError = useId();
  const idRecoge = useId();
  const idTelefono = useId();
  const idNotas = useId();
  const idErrorSucursal = useId();
  const recoger = datos.modalidad === 'pickup';
  const sinDomicilio = props.colonias.datos !== null && props.colonias.datos.length === 0;
  const bloqueado = aviso !== null && aviso.tipo !== 'por_confirmar';

  return (
    <div>
      <section aria-labelledby={idTitulo} className={`${TARJETA} space-y-6 p-5 sm:p-6`}>
        <h2 id={idTitulo} className={TITULO_SECCION}>
          Entrega
        </h2>

        <div>
          <p id={idModalidad} className={ETIQUETA_CAMPO}>
            Cómo lo recibes
          </p>
          <GrupoRadio
            etiquetadoPor={idModalidad}
            className="grid grid-cols-2 gap-3"
            valor={datos.modalidad}
            onCambio={(modalidad) => onCambio({ modalidad })}
            claseFondo="rounded-2xl bg-pier-verde/5 ring-2 ring-pier-verde"
            claseOpcion={(elegida, deshabilitada) =>
              `h-full rounded-2xl p-4 text-left shadow-sm ring-1 transition-[box-shadow,background-color] duration-150 ${
                deshabilitada
                  ? 'cursor-not-allowed bg-gray-50 ring-black/5'
                  : elegida
                    ? 'bg-white ring-transparent'
                    : 'bg-white ring-black/10 hover:ring-pier-verde/40'
              }`
            }
            opciones={[
              {
                valor: 'pickup' as Modalidad,
                contenido: (
                  <>
                    <span className="flex items-center gap-2 text-[15px] font-semibold text-gray-900">
                      <Store size={18} aria-hidden="true" className="shrink-0 text-gray-500" />
                      Recoger en sucursal
                    </span>
                    <span className="mt-1 block text-[13px] text-gray-600">Gratis</span>
                  </>
                ),
              },
              {
                valor: 'domicilio' as Modalidad,
                deshabilitada: sinDomicilio,
                contenido: (
                  <>
                    <span className="flex items-center gap-2 text-[15px] font-semibold text-gray-900">
                      <Bike size={18} aria-hidden="true" className="shrink-0 text-gray-500" />
                      A domicilio
                    </span>
                    <span className="mt-1 block text-[13px] text-gray-600">{textoEnvio(props.colonias)}</span>
                  </>
                ),
              },
            ]}
          />
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={datos.modalidad}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0, transition: { duration: DURACION.media, ease: CURVA.entrada } }}
            exit={{ opacity: 0, transition: { duration: DURACION.toque, ease: CURVA.salida } }}
            className="space-y-6"
          >
            {recoger ? (
              props.sucursalesCargando ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <Esqueleto className="h-[136px] w-full rounded-2xl" />
                  <Esqueleto className="h-[136px] w-full rounded-2xl" />
                </div>
              ) : props.sucursales.length > 0 ? (
                <div>
                  <SelectorSucursal
                    sucursales={props.sucursales}
                    general={props.general}
                    valor={props.sucursal}
                    onCambio={(sucursal) => onCambio({ sucursal })}
                    idError={errores.sucursal ? idErrorSucursal : undefined}
                  />
                  {errores.sucursal && (
                    <p id={idErrorSucursal} className={ERROR_CAMPO}>
                      {errores.sucursal}
                    </p>
                  )}
                </div>
              ) : null
            ) : (
              <LibretaDirecciones
                recurso={props.direcciones}
                elegida={props.direccionId}
                onElegir={(direccionId) => onCambio({ direccionId })}
                colonias={props.colonias.datos}
                error={errores.direccion}
              />
            )}

            <SelectorCuando
              inmediata={props.inmediata}
              inmediataDisponible={props.inmediataDisponible}
              textoInmediata={
                recoger ? 'Pasa por él cuando quieras: ya está hecho' : 'Sale en cuanto un repartidor lo tome'
              }
              rango={props.rango}
              programacion={props.programacion}
              onCambio={onCambio}
              error={errores.cuando}
            />

            {recoger && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor={idRecoge} className={ETIQUETA_CAMPO}>
                    Nombre de quien recoge
                  </label>
                  <input
                    id={idRecoge}
                    type="text"
                    value={datos.recoge}
                    onChange={(e) => onCambio({ recoge: e.target.value })}
                    maxLength={60}
                    autoComplete="name"
                    aria-invalid={errores.recoge ? true : undefined}
                    aria-describedby={errores.recoge ? `${idRecoge}-error` : undefined}
                    className={`${CAMPO} ${errores.recoge ? CAMPO_ERROR : ''}`}
                  />
                  {errores.recoge && (
                    <p id={`${idRecoge}-error`} className={ERROR_CAMPO}>
                      {errores.recoge}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor={idTelefono} className={ETIQUETA_CAMPO}>
                    Teléfono
                  </label>
                  <input
                    id={idTelefono}
                    type="tel"
                    inputMode="numeric"
                    value={datos.telefono}
                    onChange={(e) => onCambio({ telefono: e.target.value })}
                    maxLength={14}
                    placeholder="10 dígitos"
                    autoComplete="tel-national"
                    aria-invalid={errores.telefono ? true : undefined}
                    aria-describedby={errores.telefono ? `${idTelefono}-error` : undefined}
                    className={`${CAMPO} ${errores.telefono ? CAMPO_ERROR : ''}`}
                  />
                  {errores.telefono && (
                    <p id={`${idTelefono}-error`} className={ERROR_CAMPO}>
                      {errores.telefono}
                    </p>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        <div>
          <label htmlFor={idNotas} className={ETIQUETA_CAMPO}>
            Notas para la sucursal (opcional)
          </label>
          <textarea
            id={idNotas}
            value={datos.notas}
            onChange={(e) => onCambio({ notas: e.target.value })}
            rows={3}
            maxLength={MAX_NOTAS}
            placeholder={recoger ? 'P. ej. que la vela diga «Feliz cumpleaños»' : 'P. ej. tocar el timbre dos veces'}
            className={`${CAMPO_AREA} resize-none`}
          />
          <p className="mt-1 text-right text-[13px] tabular-nums text-gray-500">
            {datos.notas.length}/{MAX_NOTAS}
          </p>
        </div>

        <Desplegable abierto={aviso !== null} id={idAviso}>
          {aviso && (
            <div
              role={bloqueado ? 'alert' : 'status'}
              className={`rounded-xl p-4 ring-1 ${bloqueado ? 'bg-red-50 ring-red-200' : 'bg-amber-50 ring-amber-200'}`}
            >
              <TextoAviso aviso={aviso} />
            </div>
          )}
        </Desplegable>

        <Desplegable abierto={props.errorGeneral !== null} id={idError}>
          <motion.p
            key={props.fallos}
            role="alert"
            animate={{ x: [0, -6, 6, -3, 3, 0] }}
            transition={{ duration: DURACION.larga, ease: CURVA.estandar }}
            className="rounded-xl bg-red-50 px-4 py-3 text-[14px] font-medium text-red-800 ring-1 ring-red-200"
          >
            {props.errorGeneral}
          </motion.p>
        </Desplegable>
      </section>

      <div className="sticky bottom-0 z-30 -mx-4 mt-4 border-t border-black/5 bg-white px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 sm:-mx-6 sm:px-6 lg:static lg:mx-0 lg:border-0 lg:bg-transparent lg:p-0">
        <div className="flex items-center gap-4">
          <div className="lg:hidden">
            <p className="text-[13px] text-gray-600">{props.sinEnvio ? 'Subtotal' : 'Total'}</p>
            <p className="text-lg font-semibold text-pier-verde-oscuro">
              <MontoAnimado valor={props.total} />
            </p>
          </div>
          <BotonMovimiento
            tamano="lg"
            icono={ArrowRight}
            cargando={props.creando}
            disabled={bloqueado}
            aria-describedby={bloqueado ? idAviso : undefined}
            onClick={props.onContinuar}
            className="flex-1 lg:ml-auto lg:flex-none"
          >
            Continuar al pago
          </BotonMovimiento>
        </div>
      </div>
    </div>
  );
}
