import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { motion } from 'motion/react';
import { Send } from 'lucide-react';
import { mensajeError, pedirApi } from '../api/http';
import type { PedidoCliente } from '../api/tipos';
import { Segmentado } from '../componentes/Segmentado';
import { BotonMovimiento } from '../movimiento/BotonMovimiento';
import { CAMPO, CAMPO_AREA, CAMPO_ERROR, ETIQUETA_CAMPO } from '../movimiento/clases';
import { Dialogo } from '../movimiento/Dialogo';
import { PalomitaAnimada } from '../movimiento/PalomitaAnimada';
import { RESORTE } from '../movimiento/tokens';
import { dinero, fechaCorta, legible } from '../utilidades/texto';
import type { CategoriaQueja, Queja, TipoQueja } from './TarjetaQueja';

// Formulario de quejas y sugerencias (Diseno_Panel_Cliente.md §4.11) en una
// hoja que sube desde abajo en teléfono. Con algo escrito, cerrarla pide
// confirmar. El pedido es opcional: los 30 más recientes como
// «#N · 18 oct. · $450» (y primero el de ?pedido= si es más viejo). Los
// mínimos de 3 y 10 caracteres son de la web; los topes (150 y 1000), los
// del servidor. Al enviarse muestra la palomita y el ticket.

const MAX_PEDIDOS = 30;
const MAX_ASUNTO = 150;
const MAX_DESCRIPCION = 1000;

const TIPOS: { valor: TipoQueja; texto: string }[] = [
  { valor: 'queja', texto: 'Queja' },
  { valor: 'sugerencia', texto: 'Sugerencia' },
  { valor: 'comentario', texto: 'Comentario' },
];

const CATEGORIAS: { valor: CategoriaQueja; texto: string }[] = [
  { valor: 'producto', texto: 'Producto' },
  { valor: 'servicio', texto: 'Servicio' },
  { valor: 'plataforma', texto: 'Plataforma' },
  { valor: 'otro', texto: 'Otro' },
];

const RECIBIDA: Record<TipoQueja, string> = {
  queja: 'Recibimos tu queja',
  sugerencia: 'Recibimos tu sugerencia',
  comentario: 'Recibimos tu comentario',
};

const esTipo = (valor: string): valor is TipoQueja => TIPOS.some((tipo) => tipo.valor === valor);
const esCategoria = (valor: string): valor is CategoriaQueja => CATEGORIAS.some((categoria) => categoria.valor === valor);

interface OpcionPedido {
  id: string;
  numero: string;
  texto: string;
}

function opcionesDePedidos(pedidos: readonly PedidoCliente[], inicial: number | null): OpcionPedido[] {
  const recientes = [...pedidos]
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
    .slice(0, MAX_PEDIDOS);
  if (inicial !== null && !recientes.some((pedido) => pedido.id === inicial)) {
    const anterior = pedidos.find((pedido) => pedido.id === inicial);
    if (anterior) recientes.unshift(anterior);
  }
  return recientes.map((pedido) => {
    const numero = legible(pedido.numero);
    return { id: String(pedido.id), numero, texto: `#${numero} · ${fechaCorta(pedido.created_at)} · ${dinero(pedido.total)}` };
  });
}

interface Props {
  abierto: boolean;
  onCerrar: () => void;
  /** null mientras cargan o si no se pudieron cargar */
  pedidos: readonly PedidoCliente[] | null;
  cargandoPedidos: boolean;
  /** De ?pedido={id}: llega elegido */
  pedidoInicial: number | null;
  /** La queja recién creada (con su número de pedido), al cerrar la confirmación */
  alEnviar: (queja: Queja) => void;
}

export function FormularioQueja({ abierto, onCerrar, pedidos, cargandoPedidos, pedidoInicial, alEnviar }: Props) {
  const idFormulario = useId();
  const idCategoria = useId();
  const idPedido = useId();
  const idAsunto = useId();
  const idDescripcion = useId();
  const idErrorAsunto = useId();
  const idErrorDescripcion = useId();
  const idContador = useId();
  const idContadorAsunto = useId();

  const [tipo, setTipo] = useState<TipoQueja>('queja');
  const [categoria, setCategoria] = useState<CategoriaQueja>('producto');
  const [pedido, setPedido] = useState(pedidoInicial !== null ? String(pedidoInicial) : '');
  const [asunto, setAsunto] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [errores, setErrores] = useState<{ asunto?: string; descripcion?: string }>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [creada, setCreada] = useState<Queja | null>(null);

  const asuntoRef = useRef<HTMLInputElement>(null);
  const descripcionRef = useRef<HTMLTextAreaElement>(null);
  const listoRef = useRef<HTMLButtonElement>(null);

  const opciones = useMemo(() => (pedidos ? opcionesDePedidos(pedidos, pedidoInicial) : []), [pedidos, pedidoInicial]);
  // Un id que no está en la lista (aún cargando, o no es del cliente) no se manda
  const pedidoElegido = opciones.find((opcion) => opcion.id === pedido) ?? null;
  const conCambios = creada === null && (asunto.trim() !== '' || descripcion.trim() !== '');

  // Enviada: el foco pasa a «Listo» (el botón de enviar ya no existe)
  useEffect(() => {
    if (creada) listoRef.current?.focus({ preventScroll: true });
  }, [creada]);

  const cerrar = () => {
    if (creada) alEnviar(creada);
    onCerrar();
  };

  const enviar = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    if (enviando) return;
    const asuntoLimpio = asunto.trim();
    const descripcionLimpia = descripcion.trim();
    const nuevos: { asunto?: string; descripcion?: string } = {};
    if (asuntoLimpio.length < 3) nuevos.asunto = 'Escribe un asunto de al menos 3 caracteres.';
    if (descripcionLimpia.length < 10) nuevos.descripcion = 'Cuéntanos un poco más: al menos 10 caracteres.';
    setErrores(nuevos);
    if (nuevos.asunto) {
      asuntoRef.current?.focus();
      return;
    }
    if (nuevos.descripcion) {
      descripcionRef.current?.focus();
      return;
    }

    setEnviando(true);
    setErrorGeneral(null);
    try {
      const cuerpo: Record<string, string | number> = {
        tipo,
        categoria,
        asunto: asuntoLimpio,
        descripcion: descripcionLimpia,
      };
      if (pedidoElegido) cuerpo.pedido_id = Number(pedidoElegido.id);
      const respuesta = await pedirApi<{ success: true; queja: Queja }>('/api/quejas', { metodo: 'POST', cuerpo });
      setCreada({ ...respuesta.queja, pedido_numero: pedidoElegido?.numero ?? null });
    } catch (falla) {
      setErrorGeneral(mensajeError(falla));
    } finally {
      setEnviando(false);
    }
  };

  const pie = creada ? (
    <BotonMovimiento ref={listoRef} onClick={cerrar} className="w-full sm:w-auto">
      Listo
    </BotonMovimiento>
  ) : (
    <BotonMovimiento type="submit" form={idFormulario} cargando={enviando} icono={Send} className="w-full sm:w-auto">
      Enviar
    </BotonMovimiento>
  );

  return (
    <Dialogo
      abierto={abierto}
      onCerrar={cerrar}
      titulo={creada ? RECIBIDA[creada.tipo] ?? RECIBIDA.queja : 'Escribir una queja o sugerencia'}
      descripcion={creada ? undefined : 'Te avisamos en tus notificaciones cuando el equipo la atienda.'}
      variante="hoja"
      bloqueado={enviando}
      cambiosSinGuardar={conCambios}
      pie={pie}
    >
      {creada ? (
        <div role="status" className="flex flex-col items-center py-4 text-center">
          <PalomitaAnimada tamano={64} />
          <p className="mt-4 text-[15px] text-gray-700">Tu número de seguimiento es</p>
          <motion.p
            className="mt-2 rounded-xl bg-pier-arena px-4 py-2 font-mono text-xl font-semibold text-gray-900"
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ ...RESORTE.rebote, delay: 0.25 }}
          >
            {creada.ticket}
          </motion.p>
          <p className="mt-4 max-w-sm text-[14px] text-gray-600">
            Ya está en tu lista. La respuesta del equipo aparece ahí y te avisamos en tus notificaciones.
          </p>
        </div>
      ) : (
        <form id={idFormulario} onSubmit={enviar} noValidate className="space-y-5 pt-1">
          {errorGeneral && (
            <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-[14px] text-red-800 ring-1 ring-red-200">
              {errorGeneral}
            </p>
          )}

          <div>
            <p className={ETIQUETA_CAMPO}>Tipo</p>
            <Segmentado
              etiqueta="Tipo"
              opciones={TIPOS}
              valor={tipo}
              onCambio={(valor) => {
                if (esTipo(valor)) setTipo(valor);
              }}
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor={idCategoria} className={ETIQUETA_CAMPO}>
                Categoría
              </label>
              <select
                id={idCategoria}
                value={categoria}
                onChange={(e) => {
                  if (esCategoria(e.target.value)) setCategoria(e.target.value);
                }}
                className={CAMPO}
              >
                {CATEGORIAS.map((opcion) => (
                  <option key={opcion.valor} value={opcion.valor}>
                    {opcion.texto}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor={idPedido} className={ETIQUETA_CAMPO}>
                Pedido (opcional)
              </label>
              <select
                id={idPedido}
                value={pedidoElegido ? pedidoElegido.id : ''}
                onChange={(e) => setPedido(e.target.value)}
                disabled={cargandoPedidos && pedidos === null}
                className={`${CAMPO} truncate`}
              >
                <option value="">{cargandoPedidos && pedidos === null ? 'Cargando tus pedidos…' : 'Sin pedido'}</option>
                {opciones.map((opcion) => (
                  <option key={opcion.id} value={opcion.id}>
                    {opcion.texto}
                  </option>
                ))}
              </select>
              {!cargandoPedidos && pedidos === null && (
                <p className="mt-1 text-[13px] text-gray-600">No pudimos cargar tus pedidos; puedes enviarla sin pedido.</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor={idAsunto} className={ETIQUETA_CAMPO}>
              Asunto
            </label>
            <input
              ref={asuntoRef}
              id={idAsunto}
              type="text"
              value={asunto}
              maxLength={MAX_ASUNTO}
              onChange={(e) => {
                setAsunto(e.target.value);
                if (errores.asunto) setErrores((previo) => ({ ...previo, asunto: undefined }));
              }}
              placeholder="Resume en pocas palabras"
              aria-invalid={Boolean(errores.asunto)}
              aria-describedby={`${idContadorAsunto}${errores.asunto ? ` ${idErrorAsunto}` : ''}`}
              className={`${CAMPO} ${errores.asunto ? CAMPO_ERROR : ''}`}
            />
            <div className="mt-1 flex items-start justify-between gap-3">
              {errores.asunto ? (
                <p id={idErrorAsunto} className="text-[13px] text-red-700">
                  {errores.asunto}
                </p>
              ) : (
                <span />
              )}
              <p id={idContadorAsunto} className="shrink-0 text-[13px] tabular-nums text-gray-500">
                {asunto.length}/{MAX_ASUNTO}
              </p>
            </div>
          </div>

          <div>
            <label htmlFor={idDescripcion} className={ETIQUETA_CAMPO}>
              Descripción
            </label>
            <textarea
              ref={descripcionRef}
              id={idDescripcion}
              value={descripcion}
              rows={5}
              maxLength={MAX_DESCRIPCION}
              onChange={(e) => {
                setDescripcion(e.target.value);
                if (errores.descripcion) setErrores((previo) => ({ ...previo, descripcion: undefined }));
              }}
              placeholder="Cuéntanos qué pasó o qué te gustaría que mejoráramos"
              aria-invalid={Boolean(errores.descripcion)}
              aria-describedby={`${idContador}${errores.descripcion ? ` ${idErrorDescripcion}` : ''}`}
              className={`${CAMPO_AREA} resize-y ${errores.descripcion ? CAMPO_ERROR : ''}`}
            />
            <div className="mt-1 flex items-start justify-between gap-3">
              {errores.descripcion ? (
                <p id={idErrorDescripcion} className="text-[13px] text-red-700">
                  {errores.descripcion}
                </p>
              ) : (
                <span />
              )}
              <p id={idContador} className="shrink-0 text-[13px] tabular-nums text-gray-500">
                {descripcion.length}/{MAX_DESCRIPCION}
              </p>
            </div>
          </div>
        </form>
      )}
    </Dialogo>
  );
}
