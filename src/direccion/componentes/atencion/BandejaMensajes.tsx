import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, Inbox, Mail, RefreshCw, Send } from 'lucide-react';
import Aviso, { type TonoAviso } from '../../../components/admin/Aviso';
import Boton from '../../../components/admin/Boton';
import EstadoVacio from '../../../components/admin/EstadoVacio';
import Insignia from '../../../components/admin/Insignia';
import Segmentado, { type OpcionSegmentado } from '../../../components/admin/Segmentado';
import { telefonoLegible } from '../../../utils/telefono';
import type { EntregasRespuesta, MensajeContacto } from './useMensajesContacto';

type Filtro = 'todos' | 'sin_leer';

const FILTROS: readonly OpcionSegmentado<Filtro>[] = [
  { valor: 'todos', etiqueta: 'Todos' },
  { valor: 'sin_leer', etiqueta: 'Sin leer' },
];

// Temas del formulario, los mismos de routes/contactoRoutes.js: la web y la
// app mandan la clave y aquí se muestra su nombre
const TEMAS: Record<string, string> = {
  pasteles: 'Pasteles',
  roscas: 'Roscas',
  pays: 'Pays',
  postres: 'Postres',
  cafeteria: 'Cafetería',
  otro: 'Otro',
  informacion_general: 'Información general',
  pedidos: 'Pedidos',
  reembolsos: 'Reembolsos',
  sugerencias: 'Sugerencias',
  quejas: 'Quejas',
};

const temaLegible = (clave: string | null): string | null => {
  if (!clave) return null;
  if (TEMAS[clave]) return TEMAS[clave];
  const texto = clave.replace(/_/g, ' ');
  return texto.charAt(0).toUpperCase() + texto.slice(1);
};

// Fechas en la hora de Huejutla
const ZONA = 'America/Mexico_City';
const formatoHora = new Intl.DateTimeFormat('es-MX', { hour: 'numeric', minute: '2-digit', timeZone: ZONA });
const formatoDia = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', timeZone: ZONA });
const formatoDiaAnio = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', year: 'numeric', timeZone: ZONA });
const formatoCompleto = new Intl.DateTimeFormat('es-MX', { dateStyle: 'long', timeStyle: 'short', timeZone: ZONA });
/** Día calendario (AAAA-MM-DD) para saber si algo fue hoy o este año */
const formatoClaveDia = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: ZONA });

/** Fecha de la lista: la hora si fue hoy; si no, el día (con el año si fue otro año) */
const fechaCorta = (iso: string): string => {
  const fecha = new Date(iso);
  const dia = formatoClaveDia.format(fecha);
  const hoy = formatoClaveDia.format(new Date());
  if (dia === hoy) return formatoHora.format(fecha);
  return dia.slice(0, 4) === hoy.slice(0, 4) ? formatoDia.format(fecha) : formatoDiaAnio.format(fecha);
};

const fechaCompleta = (iso: string): string => formatoCompleto.format(new Date(iso));

/** No leídos primero; dentro de cada grupo, el más reciente arriba */
const ordenar = (lista: MensajeContacto[]): MensajeContacto[] =>
  [...lista].sort(
    (a, b) => Number(a.leido) - Number(b.leido) || new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );

const ASUNTO_RESPUESTA = 'Re: Tu mensaje a Pier Repostería';
/** La cita del mensaje original se recorta: algunos programas de correo no abren enlaces muy largos */
const MAXIMO_CITA = 600;

/** mailto: con asunto, saludo y el mensaje del cliente citado abajo */
const enlaceRespuesta = (mensaje: MensajeContacto): string => {
  const nombre = mensaje.nombre.trim().split(/\s+/)[0] ?? '';
  const cita = mensaje.mensaje.length > MAXIMO_CITA ? `${mensaje.mensaje.slice(0, MAXIMO_CITA)}…` : mensaje.mensaje;
  const cuerpo = [
    `Hola, ${nombre}:`,
    '',
    '',
    '',
    `Tu mensaje del ${fechaCompleta(mensaje.created_at)}:`,
    ...cita.split('\n').map((linea) => `> ${linea}`),
  ].join('\r\n');
  const destinatario = encodeURIComponent(mensaje.email).replace('%40', '@');
  return `mailto:${destinatario}?subject=${encodeURIComponent(ASUNTO_RESPUESTA)}&body=${encodeURIComponent(cuerpo)}`;
};

const enlaceTelefono = (telefono: string): string => {
  const digitos = telefono.replace(/\D/g, '');
  return digitos.length === 10 ? `tel:+52${digitos}` : `tel:${digitos}`;
};

/** Mismo aspecto que el Boton secundario, para el enlace mailto: */
const CLASE_ENLACE_SECUNDARIO =
  'inline-flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-stone-300 bg-white px-4 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50 hover:text-stone-900';

const CAMPO_TEXTO =
  'mt-2 block w-full resize-y rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 ' +
  'focus:border-acento focus:outline-none focus:ring-2 focus:ring-acento/15 aria-[invalid=true]:border-red-500';

// Los mismos límites que POST /api/contacto/:id/responder
const LARGO_MIN_RESPUESTA = 10;
const LARGO_MAX_RESPUESTA = 2000;

/** Aviso tras responder, según por dónde le llegó */
const textoEntregas = ({ correo, aviso }: EntregasRespuesta): { tono: TonoAviso; texto: string } => {
  if (correo && aviso) return { tono: 'exito', texto: 'Respuesta enviada por correo y como aviso en su cuenta de Pier.' };
  if (correo) return { tono: 'exito', texto: 'Respuesta enviada por correo.' };
  return { tono: 'aviso', texto: 'No se pudo mandar el correo, pero la respuesta le llegó como aviso en su cuenta de Pier.' };
};

/** En pantalla angosta la lista y el mensaje abierto se ven uno a la vez */
const esPantallaAngosta = (): boolean => !window.matchMedia('(min-width: 1024px)').matches;

const EsqueletoBandeja = () => (
  <div role="status" className="tarjeta-admin divide-y divide-stone-100 lg:max-w-[24rem]">
    <span className="sr-only">Cargando mensajes…</span>
    {[0, 1, 2, 3].map((fila) => (
      <div key={fila} className="flex gap-3 px-4 py-3.5" aria-hidden="true">
        <div className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full bg-stone-100" />
        <div className="flex-1 space-y-2">
          <div className="h-3.5 w-40 max-w-full rounded bg-stone-100" />
          <div className="h-3.5 w-full rounded bg-stone-100" />
        </div>
      </div>
    ))}
  </div>
);

interface AvisoBandeja {
  id: number;
  tono: TonoAviso;
  texto: string;
}

interface BandejaMensajesProps {
  mensajes: MensajeContacto[];
  cargando: boolean;
  error: string | null;
  onReintentar: () => void;
  /** Marca el mensaje como leído en el servidor; si falla, lanza el motivo */
  onMarcarLeido: (id: number) => Promise<void>;
  /** Manda la respuesta desde el servidor; devuelve por dónde llegó o lanza el motivo */
  onResponder: (id: number, texto: string) => Promise<EntregasRespuesta>;
}

// Bandeja de mensajes de contacto (contrato §3, Atención a clientes): lista
// con los no leídos primero y, al lado, el mensaje abierto con "Marcar como
// leído" y la respuesta: escrita aquí (el servidor la manda por correo y, si
// tiene cuenta, como aviso) o "Responder por correo" con la app de correo.
// En teléfono, uno a la vez.
const BandejaMensajes = ({ mensajes, cargando, error, onReintentar, onMarcarLeido, onResponder }: BandejaMensajesProps) => {
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [abiertoId, setAbiertoId] = useState<number | null>(null);
  const [marcando, setMarcando] = useState(false);
  const [borrador, setBorrador] = useState('');
  const [errorBorrador, setErrorBorrador] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const idRespuesta = useId();
  const idAyudaRespuesta = useId();
  const [aviso, setAviso] = useState<AvisoBandeja | null>(null);
  const consecutivo = useRef(0);
  const refLista = useRef<HTMLUListElement>(null);
  const refTitulo = useRef<HTMLHeadingElement>(null);
  /** En pantalla angosta: al abrir un mensaje el foco va a su título y al volver, a su renglón */
  const focoPendiente = useRef<'detalle' | number | null>(null);
  const idTitulo = useId();

  useEffect(() => {
    const destino = focoPendiente.current;
    if (destino === null) return;
    focoPendiente.current = null;
    if (destino === 'detalle') refTitulo.current?.focus();
    else refLista.current?.querySelector<HTMLElement>(`[data-mensaje="${destino}"]`)?.focus();
  }, [abiertoId]);

  const ordenados = useMemo(() => ordenar(mensajes), [mensajes]);
  const visibles = filtro === 'sin_leer' ? ordenados.filter((mensaje) => !mensaje.leido) : ordenados;
  const sinLeer = mensajes.filter((mensaje) => !mensaje.leido).length;
  const abierto = abiertoId === null ? null : (mensajes.find((mensaje) => mensaje.id === abiertoId) ?? null);

  const avisar = (tono: TonoAviso, texto: string) => {
    consecutivo.current += 1;
    setAviso({ id: consecutivo.current, tono, texto });
  };

  const abrir = (id: number) => {
    focoPendiente.current = esPantallaAngosta() ? 'detalle' : null;
    if (id !== abiertoId) {
      setBorrador('');
      setErrorBorrador(null);
    }
    setAbiertoId(id);
  };

  const enviarRespuesta = async (mensaje: MensajeContacto) => {
    const texto = borrador.trim();
    if (texto.length < LARGO_MIN_RESPUESTA) {
      setErrorBorrador(`Escribe al menos ${LARGO_MIN_RESPUESTA} caracteres.`);
      return;
    }
    setErrorBorrador(null);
    setEnviando(true);
    try {
      const resultado = textoEntregas(await onResponder(mensaje.id, texto));
      setBorrador('');
      avisar(resultado.tono, resultado.texto);
    } catch (e) {
      setErrorBorrador(e instanceof Error ? e.message : 'No se pudo enviar la respuesta.');
    } finally {
      setEnviando(false);
    }
  };

  const volver = () => {
    focoPendiente.current = abiertoId;
    setAbiertoId(null);
  };

  const marcarLeido = async (mensaje: MensajeContacto) => {
    setMarcando(true);
    try {
      await onMarcarLeido(mensaje.id);
      avisar('exito', 'Mensaje marcado como leído.');
      // El botón desaparece: el foco no se pierde, pasa al título del mensaje
      refTitulo.current?.focus();
    } catch (e) {
      avisar('error', e instanceof Error ? e.message : 'No se pudo marcar el mensaje como leído.');
    } finally {
      setMarcando(false);
    }
  };

  const avisoFlotante = aviso && (
    <Aviso
      key={aviso.id}
      flotante
      tono={aviso.tono}
      autoCerrarMs={aviso.tono === 'exito' ? 4000 : 7000}
      alCerrar={() => setAviso(null)}
    >
      {aviso.texto}
    </Aviso>
  );

  if (mensajes.length === 0) {
    if (cargando) return <EsqueletoBandeja />;
    if (error) {
      return (
        <Aviso
          tono="error"
          titulo="No se pudieron cargar los mensajes"
          accion={
            <Boton variante="secundario" icono={RefreshCw} onClick={onReintentar}>
              Reintentar
            </Boton>
          }
        >
          {error}
        </Aviso>
      );
    }
    return (
      <div className="tarjeta-admin">
        <EstadoVacio
          icono={Inbox}
          titulo="Sin mensajes por ahora"
          descripcion="Aquí llegan los mensajes que los clientes envían desde la página de Contacto del sitio y desde la app."
        />
      </div>
    );
  }

  const telefono = abierto ? telefonoLegible(abierto.telefono) : null;
  const temaAbierto = abierto ? temaLegible(abierto.tipo_producto) : null;

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
      <section aria-label="Lista de mensajes" className={`tarjeta-admin overflow-hidden ${abierto ? 'hidden lg:block' : ''}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 px-4 py-3">
          <p className="text-sm text-stone-500">
            {mensajes.length} {mensajes.length === 1 ? 'mensaje' : 'mensajes'}
            {sinLeer > 0 && ` · ${sinLeer} sin leer`}
          </p>
          <Segmentado opciones={FILTROS} valor={filtro} alCambiar={setFiltro} etiqueta="Qué mensajes ver" />
        </div>
        {visibles.length === 0 ? (
          <EstadoVacio titulo="No hay mensajes sin leer" descripcion="Ya leíste todos los mensajes." />
        ) : (
          <ul ref={refLista} className="divide-y divide-stone-100 lg:max-h-[calc(100dvh-20rem)] lg:overflow-y-auto">
            {visibles.map((mensaje) => {
              const elegido = mensaje.id === abiertoId;
              const tema = temaLegible(mensaje.tipo_producto);
              return (
                <li key={mensaje.id}>
                  <button
                    type="button"
                    data-mensaje={mensaje.id}
                    aria-current={elegido ? 'true' : undefined}
                    onClick={() => abrir(mensaje.id)}
                    className={`flex w-full gap-3 px-4 py-3 text-left transition-colors ${elegido ? 'bg-acento/5' : 'hover:bg-stone-50'}`}
                  >
                    <span
                      aria-hidden="true"
                      className={`mt-1.5 h-2 w-2 flex-shrink-0 rounded-full ${mensaje.leido ? 'bg-transparent' : 'bg-acento'}`}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-3">
                        <span className={`truncate text-sm ${mensaje.leido ? 'text-stone-700' : 'font-semibold text-stone-900'}`}>
                          {mensaje.nombre}
                        </span>
                        <span className="flex-shrink-0 text-xs tabular-nums text-stone-500">{fechaCorta(mensaje.created_at)}</span>
                      </span>
                      <span className="mt-0.5 block truncate text-sm text-stone-500">
                        {!mensaje.leido && <span className="sr-only">Sin leer. </span>}
                        {mensaje.respuesta && <span className="text-acento">Respondido · </span>}
                        {tema && <span className="text-stone-700">{tema} · </span>}
                        {mensaje.mensaje}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <div className={abierto ? '' : 'hidden lg:block'}>
        {abierto ? (
          <article aria-labelledby={idTitulo} className="tarjeta-admin">
            <div className="border-b border-stone-200 px-5 py-4 sm:px-6">
              <button
                type="button"
                onClick={volver}
                className="-ml-1 mb-3 inline-flex items-center gap-1.5 rounded-md px-1 text-sm font-medium text-stone-600 transition-colors hover:text-stone-900 lg:hidden"
              >
                <ArrowLeft size={16} aria-hidden="true" /> Todos los mensajes
              </button>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2
                    id={idTitulo}
                    ref={refTitulo}
                    tabIndex={-1}
                    className="break-words text-[15px] font-semibold text-stone-900 focus:outline-none"
                  >
                    {abierto.nombre}
                  </h2>
                  <p className="mt-0.5 text-sm text-stone-500">{fechaCompleta(abierto.created_at)}</p>
                </div>
                {abierto.respuesta ? (
                  <Insignia tono="positivo">Respondido</Insignia>
                ) : abierto.leido ? (
                  <Insignia>Leído</Insignia>
                ) : (
                  <Insignia tono="aviso">Sin leer</Insignia>
                )}
              </div>
            </div>

            <dl className="grid gap-x-6 gap-y-3 border-b border-stone-100 px-5 py-4 text-sm sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)] sm:px-6">
              <div className="min-w-0">
                <dt className="text-xs text-stone-500">Correo</dt>
                <dd className="mt-0.5 break-all">
                  <a href={`mailto:${abierto.email}`} className="text-stone-900 hover:text-acento hover:underline">
                    {abierto.email}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-stone-500">Teléfono</dt>
                <dd className="mt-0.5">
                  {telefono ? (
                    <a href={enlaceTelefono(abierto.telefono ?? '')} className="tabular-nums text-stone-900 hover:text-acento hover:underline">
                      {telefono}
                    </a>
                  ) : (
                    <span className="text-stone-500">No lo dejó</span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-stone-500">Tema</dt>
                <dd className="mt-0.5 text-stone-900">{temaAbierto ?? <span className="text-stone-500">Sin especificar</span>}</dd>
              </div>
            </dl>

            <p className="whitespace-pre-line break-words px-5 py-5 text-sm leading-relaxed text-stone-700 sm:px-6">{abierto.mensaje}</p>

            {abierto.respuesta && (
              <section aria-label="Respuesta enviada" className="mx-5 mb-5 rounded-lg border border-stone-200 bg-stone-50 px-4 py-3 sm:mx-6">
                <p className="text-xs text-stone-500">
                  Respuesta enviada
                  {abierto.respondido_por_nombre && <> por {abierto.respondido_por_nombre}</>}
                  {abierto.respondido_at && <> · {fechaCompleta(abierto.respondido_at)}</>}
                </p>
                <p className="mt-1 whitespace-pre-line break-words text-sm leading-relaxed text-stone-700">{abierto.respuesta}</p>
              </section>
            )}

            <div className="border-t border-stone-200 px-5 py-4 sm:px-6">
              <label htmlFor={idRespuesta} className="text-sm font-medium text-stone-700">
                {abierto.respuesta ? 'Responder de nuevo' : 'Responder al cliente'}
              </label>
              <p id={idAyudaRespuesta} className="mt-0.5 text-xs text-stone-500">
                {abierto.tiene_cuenta
                  ? 'Le llega por correo desde la cuenta de Pier y como aviso en su cuenta.'
                  : 'Le llega por correo desde la cuenta de Pier.'}
              </p>
              <textarea
                id={idRespuesta}
                value={borrador}
                onChange={(e) => {
                  setBorrador(e.target.value);
                  if (errorBorrador) setErrorBorrador(null);
                }}
                rows={4}
                maxLength={LARGO_MAX_RESPUESTA}
                placeholder={`Hola, ${abierto.nombre.trim().split(/\s+/)[0] ?? ''}…`}
                aria-describedby={idAyudaRespuesta}
                aria-invalid={errorBorrador ? true : undefined}
                disabled={enviando}
                className={CAMPO_TEXTO}
              />
              <div className="mt-1 flex items-start justify-between gap-3 text-xs">
                <span role="alert" className="text-red-700">{errorBorrador}</span>
                <span className="flex-shrink-0 tabular-nums text-stone-500">
                  {borrador.length}/{LARGO_MAX_RESPUESTA}
                </span>
              </div>
            </div>

            <div className="flex flex-col-reverse gap-2 border-t border-stone-200 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
              {!abierto.leido && (
                <Boton variante="secundario" icono={Check} cargando={marcando} onClick={() => void marcarLeido(abierto)}>
                  Marcar como leído
                </Boton>
              )}
              <a href={enlaceRespuesta(abierto)} className={CLASE_ENLACE_SECUNDARIO}>
                <Mail size={16} aria-hidden="true" /> Responder por correo
              </a>
              <Boton icono={Send} cargando={enviando} onClick={() => void enviarRespuesta(abierto)}>
                Enviar respuesta
              </Boton>
            </div>
          </article>
        ) : (
          <div className="tarjeta-admin">
            <EstadoVacio
              icono={Mail}
              titulo="Elige un mensaje"
              descripcion="Aquí verás el mensaje completo, con los datos del cliente para responderle."
            />
          </div>
        )}
      </div>

      {avisoFlotante}
    </div>
  );
};

export default BandejaMensajes;
