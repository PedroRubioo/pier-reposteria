import { useEffect, useId, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Camera } from 'lucide-react';
import { ErrorApi, mensajeError, pedirApi } from '../api/http';
import { subirImagen, validarFoto, ACEPTAR_FOTOS } from '../api/imagenes';
import type { PedidoCliente } from '../api/tipos';
import { aNumero } from '../api/tipos';
import { EstadoVacio } from '../componentes/EstadoVacio';
import { Aparecer } from '../movimiento/Aparecer';
import { BotonMovimiento } from '../movimiento/BotonMovimiento';
import { MontoAnimado } from '../movimiento/MontoAnimado';
import { PalomitaAnimada } from '../movimiento/PalomitaAnimada';
import { CAMPO, CAMPO_AREA, CAMPO_ERROR, ERROR_CAMPO, ETIQUETA_CAMPO, PRESIONABLE, TARJETA } from '../movimiento/clases';
import { CURVA, DURACION, retrasoEscalon } from '../movimiento/tokens';
import { puedePedirReembolso } from '../pedidos/grupos';
import { dinero, fechaCorta } from '../utilidades/texto';
import type { ReembolsoCliente } from './tipos';
import { ESTADOS_VIVOS, MOTIVOS, esMotivo } from './tipos';

// Nueva solicitud de reembolso (Diseno_Panel_Cliente.md §4.8):
// - pedidos elegibles: entregados a domicilio o recogidos, sin otra
//   solicitud viva (antes solo los recogidos); los 30 más recientes y, si
//   ?pedido= apunta a uno elegible más viejo, ese primero y ya elegido;
// - el monto no se escribe: es el total del pedido (como la app);
// - fotos validadas antes de subir (JPG, PNG, WebP o GIF de hasta 5 MB),
//   con progreso real y «Quitar»; antes un error de subida no se veía;
// - los errores del servidor (409 de una segunda solicitud, 400, 404) se
//   muestran tal como llegan.

const MAX_OPCIONES = 30;
const MAX_FOTOS = 3;
const MIN_DESCRIPCION = 20;
const MAX_DESCRIPCION = 1000;
const ESPERA_EXITO_MS = 1400;

interface FotoFormulario {
  clave: number;
  /** URL local (object URL) para la miniatura */
  vista: string;
  /** URL de Cloudinary cuando terminó de subir */
  url: string | null;
  /** 0 a 1 */
  progreso: number;
}

type Campo = 'pedido' | 'motivo' | 'descripcion';

interface Props {
  /** La lista completa de pedidos del cliente */
  pedidos: PedidoCliente[];
  /** Sus solicitudes (si cargaron): también cuentan para saber qué pedido ya tiene una viva */
  reembolsos: ReembolsoCliente[] | null;
  /** ?pedido={id} */
  pedidoInicial: number | null;
  onEnviado: (idReembolso: number) => void;
  /** El servidor dijo que ese pedido ya no admite solicitud: hay que volver a pedir las listas */
  onRechazado: () => void;
}

interface RespuestaCrear {
  success: true;
  reembolso: { id: number };
}

export function FormularioReembolso({ pedidos, reembolsos, pedidoInicial, onEnviado, onRechazado }: Props) {
  const id = useId();
  const ids = { pedido: `${id}-pedido`, motivo: `${id}-motivo`, descripcion: `${id}-descripcion`, fotos: `${id}-fotos` };

  const vivos = new Set((reembolsos ?? []).filter((r) => ESTADOS_VIVOS.includes(r.estado)).map((r) => r.pedido_id));
  const elegibles = pedidos.filter((p) => puedePedirReembolso(p) && !vivos.has(p.id));
  const recientes = elegibles.slice(0, MAX_OPCIONES);
  const delEnlace = pedidoInicial !== null ? elegibles.find((p) => p.id === pedidoInicial) : undefined;
  const opciones = delEnlace && !recientes.includes(delEnlace) ? [delEnlace, ...recientes] : recientes;

  const [pedidoId, setPedidoId] = useState<number | null>(() => delEnlace?.id ?? null);
  const [motivo, setMotivo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [fotos, setFotos] = useState<FotoFormulario[]>([]);
  const [errores, setErrores] = useState<Partial<Record<Campo, string>>>({});
  const [errorFotos, setErrorFotos] = useState<string | null>(null);
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);

  const entradaFotos = useRef<HTMLInputElement>(null);
  const siguienteClave = useRef(0);
  const vistas = useRef<Set<string>>(new Set());
  const temporizador = useRef<number | null>(null);

  // Al salir: se liberan las miniaturas locales y la espera del éxito
  useEffect(() => {
    const locales = vistas.current;
    return () => {
      locales.forEach((url) => URL.revokeObjectURL(url));
      if (temporizador.current !== null) window.clearTimeout(temporizador.current);
    };
  }, []);

  const seleccionado = opciones.find((p) => p.id === pedidoId) ?? null;
  const monto = seleccionado ? (aNumero(seleccionado.total) ?? 0) : 0;
  const subiendo = fotos.some((f) => f.url === null);

  // ?pedido= de uno que no admite solicitud: se dice por qué
  const pedidoDelEnlace = pedidoInicial !== null ? pedidos.find((p) => p.id === pedidoInicial) : undefined;
  const avisoEnlace =
    pedidoDelEnlace && !delEnlace
      ? vivos.has(pedidoDelEnlace.id) || (pedidoDelEnlace.reembolso && pedidoDelEnlace.reembolso.estado !== 'rechazado')
        ? `El pedido #${pedidoDelEnlace.numero} ya tiene una solicitud de reembolso.`
        : `El pedido #${pedidoDelEnlace.numero} no está entregado ni recogido: solo esos admiten reembolso.`
      : null;

  const limpiar = (campo: Campo) => setErrores((previos) => (previos[campo] ? { ...previos, [campo]: undefined } : previos));

  const agregarFotos = (evento: ChangeEvent<HTMLInputElement>) => {
    const archivos = Array.from(evento.target.files ?? []);
    evento.target.value = '';
    if (archivos.length === 0) return;
    setErrorFotos(null);
    const lugares = MAX_FOTOS - fotos.length;
    if (archivos.length > lugares) setErrorFotos(`Puedes agregar hasta ${MAX_FOTOS} fotos.`);

    for (const archivo of archivos.slice(0, Math.max(0, lugares))) {
      const problema = validarFoto(archivo);
      if (problema) {
        setErrorFotos(problema);
        continue;
      }
      const clave = siguienteClave.current++;
      const vista = URL.createObjectURL(archivo);
      vistas.current.add(vista);
      setFotos((previas) => [...previas, { clave, vista, url: null, progreso: 0 }]);
      subirImagen(archivo, 'reembolso', (fraccion) =>
        setFotos((previas) => previas.map((f) => (f.clave === clave ? { ...f, progreso: fraccion } : f))),
      )
        .then(({ url }) => setFotos((previas) => previas.map((f) => (f.clave === clave ? { ...f, url, progreso: 1 } : f))))
        .catch((error: unknown) => {
          setFotos((previas) => previas.filter((f) => f.clave !== clave));
          URL.revokeObjectURL(vista);
          vistas.current.delete(vista);
          setErrorFotos(mensajeError(error));
        });
    }
  };

  const quitarFoto = (clave: number) => {
    const foto = fotos.find((f) => f.clave === clave);
    setFotos((previas) => previas.filter((f) => f.clave !== clave));
    if (foto) {
      URL.revokeObjectURL(foto.vista);
      vistas.current.delete(foto.vista);
    }
  };

  const enviar = async (evento: FormEvent) => {
    evento.preventDefault();
    if (enviando || subiendo) return;
    const nuevos: Partial<Record<Campo, string>> = {};
    if (!seleccionado) nuevos.pedido = 'Elige el pedido';
    if (!esMotivo(motivo)) nuevos.motivo = 'Elige un motivo';
    const largo = descripcion.trim().length;
    if (largo < MIN_DESCRIPCION) {
      nuevos.descripcion =
        largo === 0 ? 'Cuéntanos qué pasó' : `Cuéntanos un poco más: al menos ${MIN_DESCRIPCION} caracteres (llevas ${largo})`;
    }
    setErrores(nuevos);
    const primero = (['pedido', 'motivo', 'descripcion'] as const).find((campo) => nuevos[campo]);
    if (primero || !seleccionado) {
      if (primero) document.getElementById(ids[primero])?.focus();
      return;
    }

    setEnviando(true);
    setErrorEnvio(null);
    try {
      const urls = fotos.map((f) => f.url).filter((url): url is string => url !== null);
      const respuesta = await pedirApi<RespuestaCrear>('/api/reembolsos', {
        metodo: 'POST',
        cuerpo: {
          pedido_id: seleccionado.id,
          monto,
          motivo,
          descripcion: descripcion.trim(),
          fotos_evidencia: urls.length > 0 ? urls : null,
        },
      });
      setEnviado(true);
      temporizador.current = window.setTimeout(() => onEnviado(respuesta.reembolso.id), ESPERA_EXITO_MS);
    } catch (error) {
      setErrorEnvio(mensajeError(error));
      if (error instanceof ErrorApi && (error.status === 409 || error.status === 404 || /entregados o recogidos/.test(error.message))) {
        onRechazado();
      }
    } finally {
      setEnviando(false);
    }
  };

  if (opciones.length === 0) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        {avisoEnlace && <AvisoEnlace texto={avisoEnlace} />}
        <EstadoVacio
          titulo="No tienes pedidos entregados o recogidos para reembolsar."
          texto="Cuando recojas un pedido o te lo entreguemos, podrás pedir aquí su reembolso si algo salió mal."
          accion={{ texto: 'Ver mis pedidos', a: '/cliente/pedidos' }}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <AnimatePresence mode="wait" initial={false}>
        {enviado ? (
          <motion.div
            key="enviado"
            role="status"
            className={`${TARJETA} px-5 py-10 text-center sm:px-8`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0, transition: { duration: DURACION.media, ease: CURVA.entrada } }}
            exit={{ opacity: 0, transition: { duration: DURACION.toque, ease: CURVA.salida } }}
          >
            <PalomitaAnimada tamano={56} className="text-pier-verde" />
            <p className="mt-4 text-lg font-semibold text-gray-900">Enviamos tu solicitud</p>
            <p className="mx-auto mt-1 max-w-sm text-[15px] text-gray-600">
              La sucursal la revisa; te avisamos aquí y por correo cuando se decida.
            </p>
          </motion.div>
        ) : (
          <motion.form
            key="formulario"
            noValidate
            onSubmit={(e) => void enviar(e)}
            className={`${TARJETA} space-y-5 p-4 sm:p-6`}
            exit={{ opacity: 0, transition: { duration: DURACION.toque, ease: CURVA.salida } }}
          >
            {avisoEnlace && <AvisoEnlace texto={avisoEnlace} />}

            <Aparecer alMontar retraso={retrasoEscalon(0)}>
              <label htmlFor={ids.pedido} className={ETIQUETA_CAMPO}>
                Pedido
              </label>
              <select
                id={ids.pedido}
                value={pedidoId ?? ''}
                onChange={(e) => {
                  setPedidoId(e.target.value ? Number(e.target.value) : null);
                  limpiar('pedido');
                }}
                aria-invalid={errores.pedido ? true : undefined}
                aria-describedby={errores.pedido ? `${ids.pedido}-error` : undefined}
                className={`${CAMPO} ${errores.pedido ? CAMPO_ERROR : ''}`}
              >
                <option value="">Elige un pedido</option>
                {opciones.map((p) => (
                  <option key={p.id} value={p.id}>
                    {`#${p.numero} · ${fechaCorta(p.created_at)} · ${dinero(p.total)}`}
                  </option>
                ))}
              </select>
              {errores.pedido && (
                <p id={`${ids.pedido}-error`} className={ERROR_CAMPO}>
                  {errores.pedido}
                </p>
              )}
              {elegibles.length > MAX_OPCIONES && (
                <p className="mt-1 text-[13px] text-gray-500">Se muestran tus {MAX_OPCIONES} pedidos más recientes que admiten reembolso.</p>
              )}
            </Aparecer>

            <Aparecer alMontar retraso={retrasoEscalon(1)}>
              <p className={ETIQUETA_CAMPO}>Monto</p>
              <p className="text-[15px] text-gray-800" aria-live="polite">
                {seleccionado ? (
                  <>
                    <MontoAnimado valor={monto} className="font-semibold text-pier-verde-oscuro" />, el total del pedido
                  </>
                ) : (
                  <span className="text-gray-500">Elige el pedido para ver el monto.</span>
                )}
              </p>
            </Aparecer>

            <Aparecer alMontar retraso={retrasoEscalon(2)}>
              <label htmlFor={ids.motivo} className={ETIQUETA_CAMPO}>
                Motivo
              </label>
              <select
                id={ids.motivo}
                value={motivo}
                onChange={(e) => {
                  setMotivo(e.target.value);
                  limpiar('motivo');
                }}
                aria-invalid={errores.motivo ? true : undefined}
                aria-describedby={errores.motivo ? `${ids.motivo}-error` : undefined}
                className={`${CAMPO} ${errores.motivo ? CAMPO_ERROR : ''}`}
              >
                <option value="">Elige un motivo</option>
                {MOTIVOS.map((m) => (
                  <option key={m.valor} value={m.valor}>
                    {m.texto}
                  </option>
                ))}
              </select>
              {errores.motivo && (
                <p id={`${ids.motivo}-error`} className={ERROR_CAMPO}>
                  {errores.motivo}
                </p>
              )}
            </Aparecer>

            <Aparecer alMontar retraso={retrasoEscalon(3)}>
              <label htmlFor={ids.descripcion} className={ETIQUETA_CAMPO}>
                Qué pasó
              </label>
              <textarea
                id={ids.descripcion}
                value={descripcion}
                rows={4}
                maxLength={MAX_DESCRIPCION}
                onChange={(e) => {
                  setDescripcion(e.target.value);
                  if (e.target.value.trim().length >= MIN_DESCRIPCION) limpiar('descripcion');
                }}
                aria-invalid={errores.descripcion ? true : undefined}
                aria-describedby={`${ids.descripcion}-ayuda${errores.descripcion ? ` ${ids.descripcion}-error` : ''}`}
                className={`${CAMPO_AREA} ${errores.descripcion ? CAMPO_ERROR : ''}`}
              />
              <div className="mt-1 flex justify-between gap-3 text-[13px] text-gray-500">
                <span id={`${ids.descripcion}-ayuda`}>Al menos {MIN_DESCRIPCION} caracteres.</span>
                <span className="tabular-nums">
                  {descripcion.length}/{MAX_DESCRIPCION}
                </span>
              </div>
              {errores.descripcion && (
                <p id={`${ids.descripcion}-error`} className={ERROR_CAMPO}>
                  {errores.descripcion}
                </p>
              )}
            </Aparecer>

            <Aparecer alMontar retraso={retrasoEscalon(4)}>
              <p id={ids.fotos} className={ETIQUETA_CAMPO}>
                Fotos (opcional, hasta {MAX_FOTOS})
              </p>
              <ul aria-labelledby={ids.fotos} className="flex flex-wrap gap-3">
                <AnimatePresence initial={false}>
                  {fotos.map((foto, i) => (
                    <motion.li
                      key={foto.clave}
                      className="flex w-20 flex-col items-center"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1, transition: { duration: DURACION.media, ease: CURVA.entrada } }}
                      exit={{ opacity: 0, scale: 0.9, transition: { duration: DURACION.corta, ease: CURVA.salida } }}
                    >
                      <div className="relative h-20 w-20 overflow-hidden rounded-xl bg-pier-arena ring-1 ring-black/5">
                        <img src={foto.vista} alt={`Foto ${i + 1}`} className="h-full w-full object-cover" />
                        {foto.url === null && (
                          <>
                            <span aria-hidden="true" className="absolute inset-0 bg-white/40" />
                            <span aria-hidden="true" className="absolute inset-x-1.5 bottom-1.5 h-1.5 overflow-hidden rounded-full bg-white/90">
                              <motion.span
                                className="block h-full w-full origin-left rounded-full bg-pier-verde"
                                initial={{ scaleX: 0 }}
                                animate={{ scaleX: foto.progreso }}
                                transition={{ duration: DURACION.corta, ease: CURVA.estandar }}
                              />
                            </span>
                            <span className="sr-only">Subiendo la foto {i + 1}: {Math.round(foto.progreso * 100)} %</span>
                          </>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => quitarFoto(foto.clave)}
                        className={`mt-1 inline-flex h-9 items-center rounded-lg px-2 text-[13px] font-semibold text-pier-verde-oscuro hover:bg-pier-verde/10 ${PRESIONABLE}`}
                      >
                        Quitar<span className="sr-only"> la foto {i + 1}</span>
                      </button>
                    </motion.li>
                  ))}
                </AnimatePresence>
                {fotos.length < MAX_FOTOS && (
                  <li>
                    <button
                      type="button"
                      onClick={() => entradaFotos.current?.click()}
                      className={`flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-gray-300 bg-white text-[13px] font-semibold text-pier-verde-oscuro hover:border-pier-verde hover:bg-pier-verde/5 ${PRESIONABLE}`}
                    >
                      <Camera size={18} aria-hidden="true" />
                      Agregar
                      <span className="sr-only"> una foto</span>
                    </button>
                  </li>
                )}
              </ul>
              <input ref={entradaFotos} type="file" accept={ACEPTAR_FOTOS} multiple hidden onChange={agregarFotos} />
              <p className="mt-1 text-[13px] text-gray-500">JPG, PNG o WebP de hasta 5 MB.</p>
              {errorFotos && (
                <p role="alert" className={ERROR_CAMPO}>
                  {errorFotos}
                </p>
              )}
            </Aparecer>

            <Aparecer alMontar retraso={retrasoEscalon(5)} className="space-y-3 border-t border-gray-100 pt-4">
              <p className="text-[13px] text-gray-600">La sucursal revisa cada solicitud; te avisamos aquí y por correo cuando se decida.</p>
              {errorEnvio && (
                <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-[14px] text-red-800 ring-1 ring-red-200">
                  {errorEnvio}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-3">
                <BotonMovimiento type="submit" cargando={enviando} disabled={subiendo}>
                  Enviar solicitud
                </BotonMovimiento>
                {subiendo && <span className="text-[13px] text-gray-500">Espera a que terminen de subir las fotos.</span>}
              </div>
            </Aparecer>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}

function AvisoEnlace({ texto }: { texto: string }) {
  return <p className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-[14px] text-amber-900 ring-1 ring-amber-200">{texto}</p>;
}
