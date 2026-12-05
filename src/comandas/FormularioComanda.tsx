import { useEffect, useMemo, useRef, useState } from 'react';
import type { FocusEvent as EventoFoco, KeyboardEvent as EventoTeclado, MouseEvent as EventoRaton } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Cake,
  CalendarClock,
  Images,
  Info,
  Lock,
  Package,
  PackagePlus,
  Palette,
  RefreshCw,
  RotateCcw,
  StickyNote,
  User,
  Wallet,
} from 'lucide-react';
import EncabezadoPagina from '../components/admin/EncabezadoPagina';
import { ErrorComandas, mensajeError, pedir } from './api';
import type {
  CatalogoComandas,
  DetalleComanda,
  PermisosComanda,
  ProductoCatalogo,
  RespuestaCatalogo,
  RespuestaDetalle,
  RespuestaGuardar,
} from './tipos';
import { fechaLarga, horaLegible, textoDiasRestantes, useBaseComandas } from './utilidades';
import Aviso from './formulario/Aviso';
import CampoTexto from './formulario/CampoTexto';
import Modal from './formulario/Modal';
import PanelResumen from './formulario/PanelResumen';
import RenglonPastel from './formulario/RenglonPastel';
import RenglonProducto from './formulario/RenglonProducto';
import Seccion from './formulario/Seccion';
import SeccionCobro from './formulario/SeccionCobro';
import SeccionImagenes from './formulario/SeccionImagenes';
import SelectorProducto from './formulario/SelectorProducto';
import { BOTON_PELIGRO, BOTON_PRIMARIO, BOTON_SECUNDARIO } from './formulario/estilos';
import { diasEntre, esFechaValida, esHoraValida, horaDeMarca, hoyHuejutla, sumarDias } from './formulario/fechas';
import { conMayuscula, esMesaDePostres, plural } from './formulario/formato';
import { problemaArchivo } from './formulario/imagenes';
import {
  COLORES_MESA,
  LIMITES,
  borrarBorrador,
  calcularTotales,
  entradaDesdeForm,
  formDesdeDetalle,
  formTieneDatos,
  formVacio,
  guardarBorrador,
  leerBorrador,
  nuevoPastel,
  nuevoProducto,
  piezasTotales,
} from './formulario/modelo';
import type { CambiosProducto, CampoGeneral, CampoPastel, FormComanda, ImagenForm, ProductoForm } from './formulario/modelo';
import { useAviso } from './formulario/useAviso';
import { useSubidaImagenes } from './formulario/useSubidaImagenes';
import { previosDeDetalle, validarComanda } from './formulario/validacion';
import type { ContextoValidacion, Errores } from './formulario/validacion';

// Captura y edición de comandas (§5.4 "Formulario").
//
// Una sola página con todos sus subcomponentes importados de forma
// estática: si se publica una versión nueva mientras alguien captura, no
// queda ningún pedazo del formulario por descargar que pueda fallar.

type EstadoCarga = { tipo: 'cargando' } | { tipo: 'error'; mensaje: string; noExiste: boolean } | { tipo: 'listo' };

const SIN_ERRORES: Errores = {};

const BOTON_AGREGAR =
  'flex min-h-[3.25rem] items-center justify-center gap-2 rounded-xl border-2 border-dashed border-acento/30 bg-acento/5 ' +
  'px-4 py-3 text-sm font-semibold text-acento transition-colors hover:border-acento/50 hover:bg-acento/10 ' +
  'disabled:cursor-not-allowed disabled:opacity-50 presionable';

function EsqueletoFormulario() {
  return (
    <div className="space-y-6" role="status" aria-label="Cargando el formulario de la comanda">
      <div className="h-16 esqueleto" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="h-44 esqueleto" />
          <div className="h-44 esqueleto" />
          <div className="h-72 esqueleto" />
        </div>
        <div className="lg:col-span-4">
          <div className="h-96 esqueleto" />
        </div>
      </div>
    </div>
  );
}

interface ErrorCargaProps {
  mensaje: string;
  noExiste: boolean;
  volverA: string;
  onReintentar: () => void;
}

function ErrorCarga({ mensaje, noExiste, volverA, onReintentar }: ErrorCargaProps) {
  return (
    <div className="tarjeta-admin mx-auto max-w-lg p-8 text-center" role="alert">
      <AlertTriangle size={40} className="mx-auto mb-3 text-amber-500" aria-hidden="true" />
      {/* Esta pantalla va sola (sin EncabezadoPagina): su título es el h1 */}
      <h1 className="text-lg font-bold text-stone-800">{noExiste ? 'No encontramos esta comanda' : 'No se pudo abrir el formulario'}</h1>
      <p className="mt-1 text-sm text-stone-500">{noExiste ? 'Puede que el enlace esté mal escrito.' : mensaje}</p>
      <div className="mt-5 flex flex-col-reverse justify-center gap-2 sm:flex-row">
        <Link to={volverA} className={BOTON_SECUNDARIO}>
          <ArrowLeft size={16} aria-hidden="true" /> Volver a comandas
        </Link>
        {!noExiste && (
          <button type="button" onClick={onReintentar} className={BOTON_PRIMARIO}>
            <RefreshCw size={16} aria-hidden="true" /> Reintentar
          </button>
        )}
      </div>
    </div>
  );
}

function NoEditable({ detalle, volverA }: { detalle: DetalleComanda; volverA: string }) {
  const motivo =
    detalle.estado === 'entregada'
      ? `La comanda #${detalle.folio} ya se entregó y no se puede modificar.`
      : detalle.estado === 'cancelada'
        ? `La comanda #${detalle.folio} está cancelada y no se puede modificar.`
        : `Solo quien tomó el pedido, gerencia o dirección pueden modificar la comanda #${detalle.folio}.`;
  return (
    <div className="tarjeta-admin mx-auto max-w-lg p-8 text-center">
      <Lock size={40} className="mx-auto mb-3 text-stone-300" aria-hidden="true" />
      <h1 className="text-lg font-bold text-stone-800">Esta comanda no se puede editar</h1>
      <p className="mt-1 text-sm text-stone-500">{motivo}</p>
      <Link to={volverA} className={`${BOTON_PRIMARIO} mt-5`}>
        Ver la comanda
      </Link>
    </div>
  );
}

function PaginaFormulario({ idRuta }: { idRuta: string | null }) {
  const navigate = useNavigate();
  const base = useBaseComandas();
  const esEdicion = idRuta !== null;
  const idComanda = idRuta !== null && /^\d+$/.test(idRuta) ? Number(idRuta) : null;

  const [carga, setCarga] = useState<EstadoCarga>({ tipo: 'cargando' });
  const [catalogo, setCatalogo] = useState<CatalogoComandas | null>(null);
  const [detalle, setDetalle] = useState<DetalleComanda | null>(null);
  const [permisos, setPermisos] = useState<PermisosComanda | null>(null);

  // Alta: si quedó una captura a medias en esta pestaña, se retoma
  const [recuperado] = useState(() => (esEdicion ? null : leerBorrador()));
  const [form, setForm] = useState<FormComanda>(() => recuperado?.form ?? formVacio());
  const [avisoBorrador, setAvisoBorrador] = useState<string | null>(recuperado?.guardado_en ?? null);
  const [borradorEn, setBorradorEn] = useState<string | null>(recuperado?.guardado_en ?? null);
  // Edición: el formulario tal como llegó, para saber si hay cambios sin guardar
  const [formBase, setFormBase] = useState<string | null>(null);

  const [intento, setIntento] = useState(false);
  const [tocados, setTocados] = useState<ReadonlySet<string>>(() => new Set());
  const [guardando, setGuardando] = useState(false);
  const [erroresServidor, setErroresServidor] = useState<string[]>([]);
  const [selectorAbierto, setSelectorAbierto] = useState(false);
  const [conflicto, setConflicto] = useState<string | null>(null);
  /** Edición: a dónde iba la persona cuando se le preguntó si quiere salir sin guardar */
  const [salirA, setSalirA] = useState<string | null>(null);
  const [porEnfocar, setPorEnfocar] = useState<string | null>(null);
  const guardandoRef = useRef(false);
  const guardadoRef = useRef(false);
  const { aviso, mostrar, cerrar } = useAviso();

  const subidas = useSubidaImagenes((imagen: ImagenForm) => setForm((f) => ({ ...f, imagenes: [...f.imagenes, imagen] })));

  // ── Carga ──

  const cargar = async () => {
    if (esEdicion && idComanda === null) {
      setCarga({ tipo: 'error', mensaje: 'No encontramos esta comanda.', noExiste: true });
      return;
    }
    setCarga({ tipo: 'cargando' });
    try {
      const [respCatalogo, respDetalle] = await Promise.all([
        pedir<RespuestaCatalogo>('/catalogo'),
        idComanda !== null ? pedir<RespuestaDetalle>(`/${idComanda}`) : Promise.resolve(null),
      ]);
      setCatalogo({ opciones: respCatalogo.opciones, ajustes: respCatalogo.ajustes, productos: respCatalogo.productos });
      if (respDetalle) {
        const inicial = formDesdeDetalle(respDetalle.comanda);
        setDetalle(respDetalle.comanda);
        setPermisos(respDetalle.permisos);
        setForm(inicial);
        setFormBase(JSON.stringify(inicial));
      }
      setCarga({ tipo: 'listo' });
    } catch (error) {
      setCarga({
        tipo: 'error',
        mensaje: mensajeError(error),
        noExiste: error instanceof ErrorComandas && error.status === 404,
      });
    }
  };

  const cargarRef = useRef(cargar);
  useEffect(() => {
    cargarRef.current = cargar;
  });
  useEffect(() => {
    void cargarRef.current();
  }, []);

  // ── Derivados ──

  const productosPorId = useMemo(
    () => new Map<number, ProductoCatalogo>((catalogo?.productos ?? []).map((p) => [p.id, p])),
    [catalogo],
  );
  const hoy = hoyHuejutla();
  const contexto = useMemo<ContextoValidacion | null>(
    () =>
      catalogo
        ? {
            hoy,
            opciones: catalogo.opciones,
            productos: productosPorId,
            ajustes: catalogo.ajustes,
            fechaOriginal: detalle?.fecha_entrega ?? null,
            previosPorPosicion: previosDeDetalle(detalle),
          }
        : null,
    [catalogo, productosPorId, hoy, detalle],
  );
  const errores = useMemo(() => (contexto ? validarComanda(form, contexto) : SIN_ERRORES), [form, contexto]);
  const totales = useMemo(
    () => calcularTotales(form, productosPorId, catalogo?.ajustes.anticipo_minimo_pct ?? 0),
    [form, productosPorId, catalogo],
  );
  const conteoProductos = useMemo(() => {
    const conteo = new Map<number, number>();
    for (const r of form.renglones) {
      if (r.tipo === 'producto') conteo.set(r.producto_id, (conteo.get(r.producto_id) ?? 0) + 1);
    }
    return conteo;
  }, [form.renglones]);

  const formJson = useMemo(() => JSON.stringify(form), [form]);
  const sucio = esEdicion && formBase !== null && formJson !== formBase;

  /** El error de un campo, solo si ya se tocó o ya se intentó guardar */
  const errorDe = (clave: string): string | undefined => (intento || tocados.has(clave) ? errores[clave] : undefined);
  const clavesConError = Object.keys(errores);

  // ── Efectos ──

  // Borrador del alta: se guarda poco después de cada cambio
  useEffect(() => {
    if (esEdicion || carga.tipo !== 'listo') return;
    const temporizador = window.setTimeout(() => {
      if (guardadoRef.current) return;
      if (formTieneDatos(form)) {
        setBorradorEn(guardarBorrador(form));
      } else {
        borrarBorrador();
        setBorradorEn(null);
      }
    }, 600);
    return () => window.clearTimeout(temporizador);
  }, [form, esEdicion, carga.tipo]);

  // Edición con cambios sin guardar: el navegador pregunta antes de cerrar o recargar
  useEffect(() => {
    if (!sucio) return;
    const alSalir = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', alSalir);
    return () => window.removeEventListener('beforeunload', alSalir);
  }, [sucio]);

  // Llevar la vista a un control recién agregado
  useEffect(() => {
    if (!porEnfocar) return;
    const elemento = document.getElementById(porEnfocar);
    if (elemento) {
      elemento.scrollIntoView({ block: 'center' });
      elemento.focus({ preventScroll: true });
    }
    setPorEnfocar(null);
  }, [porEnfocar]);

  // ── Cambios ──

  const cambiarCampo = (campo: CampoGeneral, valor: string) => setForm((f) => ({ ...f, [campo]: valor }));

  const cambiarPastel = (clave: string, campo: CampoPastel, valor: string) =>
    setForm((f) => ({
      ...f,
      renglones: f.renglones.map((r) => (r.clave === clave && r.tipo === 'pastel' ? { ...r, [campo]: valor } : r)),
    }));

  const cambiarProducto = (clave: string, cambios: CambiosProducto) =>
    setForm((f) => ({
      ...f,
      renglones: f.renglones.map((r) => (r.clave === clave && r.tipo === 'producto' ? { ...r, ...cambios } : r)),
    }));

  const moverRenglon = (clave: string, direccion: -1 | 1) => {
    setForm((f) => {
      const i = f.renglones.findIndex((r) => r.clave === clave);
      const j = i + direccion;
      if (i < 0 || j < 0 || j >= f.renglones.length) return f;
      const renglones = [...f.renglones];
      [renglones[i], renglones[j]] = [renglones[j], renglones[i]];
      return { ...f, renglones };
    });
    // El foco sigue en el mismo botón (o en el otro si este quedó deshabilitado)
    window.requestAnimationFrame(() => {
      const mismo = document.getElementById(`mover-${clave}-${direccion < 0 ? 'arriba' : 'abajo'}`);
      const otro = document.getElementById(`mover-${clave}-${direccion < 0 ? 'abajo' : 'arriba'}`);
      if (mismo instanceof HTMLButtonElement && !mismo.disabled) mismo.focus();
      else otro?.focus();
    });
  };

  const nombreRenglon = (clave: string): string => {
    const r = form.renglones.find((x) => x.clave === clave);
    if (!r) return 'el renglón';
    if (r.tipo === 'pastel') return r.sabor ? `el pastel de ${r.sabor}` : 'el pastel';
    return `«${productosPorId.get(r.producto_id)?.nombre ?? r.guardado?.nombre ?? 'producto'}»`;
  };

  /** Tras quitar algo, el foco pasa a un control cercano en lugar de perderse */
  const enfocarDespues = (...ids: string[]) =>
    window.requestAnimationFrame(() => {
      for (const id of ids) {
        const elemento = document.getElementById(id);
        if (elemento instanceof HTMLButtonElement || elemento instanceof HTMLInputElement) {
          if (elemento.disabled) continue;
          elemento.focus();
          return;
        }
      }
    });

  const quitarRenglon = (clave: string) => {
    const indice = form.renglones.findIndex((r) => r.clave === clave);
    if (indice < 0) return;
    const quitado = form.renglones[indice];
    const vecino = form.renglones[indice + 1] ?? form.renglones[indice - 1];
    const nombre = nombreRenglon(clave);
    setForm((f) => ({ ...f, renglones: f.renglones.filter((r) => r.clave !== clave) }));
    enfocarDespues(...(vecino ? [`quitar-${vecino.clave}`] : []), 'agregar-pastel');
    mostrar(`Quitaste ${nombre} de la comanda`, 'info', {
      etiqueta: 'Deshacer',
      alHacer: () =>
        setForm((f) => {
          if (f.renglones.some((r) => r.clave === clave)) return f;
          const renglones = [...f.renglones];
          renglones.splice(Math.min(indice, renglones.length), 0, quitado);
          return { ...f, renglones };
        }),
    });
  };

  const lleno = form.renglones.length >= LIMITES.renglones;

  const agregarPastel = () => {
    if (lleno) return;
    const nuevo = nuevoPastel();
    setForm((f) => ({ ...f, renglones: [...f.renglones, nuevo] }));
    setPorEnfocar(`campo-${nuevo.clave}.sabor`);
  };

  const agregarProducto = (producto: ProductoCatalogo) => {
    if (form.renglones.length >= LIMITES.renglones) return;
    setForm((f) => ({ ...f, renglones: [...f.renglones, nuevoProducto(producto)] }));
    mostrar(`Agregaste «${producto.nombre}»`, 'exito');
  };

  const recibirArchivos = (archivos: File[]) => {
    if (archivos.length === 0) return;
    const libres = LIMITES.imagenes - form.imagenes.length - subidas.pendientes.length;
    const problemas: string[] = [];
    const validos: File[] = [];
    for (const archivo of archivos) {
      const problema = problemaArchivo(archivo);
      if (problema) problemas.push(problema);
      else validos.push(archivo);
    }
    const aceptados = validos.slice(0, Math.max(0, libres));
    if (validos.length > aceptados.length) {
      problemas.push(
        libres <= 0
          ? 'Ya tienes el máximo de 10 imágenes'
          : `Solo cabían ${plural(libres, 'imagen más', 'imágenes más')}: el máximo es 10`,
      );
    }
    if (problemas.length > 0) mostrar(problemas.join(' · '), 'error');
    if (aceptados.length > 0) void subidas.agregar(aceptados);
  };

  const quitarImagen = (indice: number) => {
    const imagen = form.imagenes[indice];
    if (!imagen) return;
    setForm((f) => ({ ...f, imagenes: f.imagenes.filter((_, i) => i !== indice) }));
    // La siguiente imagen ocupa ahora el mismo lugar
    enfocarDespues(`quitar-imagen-${indice}`, `quitar-imagen-${indice - 1}`, 'campo-imagenes');
    mostrar('Quitaste una imagen de referencia', 'info', {
      etiqueta: 'Deshacer',
      alHacer: () =>
        setForm((f) => {
          if (f.imagenes.some((i) => i.url === imagen.url)) return f;
          const imagenes = [...f.imagenes];
          imagenes.splice(Math.min(indice, imagenes.length), 0, imagen);
          return { ...f, imagenes };
        }),
    });
  };

  const empezarDeNuevo = () => {
    const anterior = form;
    setForm(formVacio());
    setIntento(false);
    setTocados(new Set());
    setErroresServidor([]);
    setAvisoBorrador(null);
    mostrar('Empezaste una comanda nueva', 'info', { etiqueta: 'Deshacer', alHacer: () => setForm(anterior) });
  };

  // ── Validación y guardado ──

  const enfocarCampo = (clave: string) => {
    const elemento = document.getElementById(`campo-${clave}`);
    if (!elemento) return;
    elemento.scrollIntoView({ block: 'center' });
    elemento.focus({ preventScroll: true });
  };

  const alSalirDeCampo = (e: EventoFoco<HTMLFormElement>) => {
    const objetivo = e.target;
    if (!(objetivo instanceof HTMLElement) || !objetivo.id.startsWith('campo-')) return;
    const clave = objetivo.id.slice('campo-'.length);
    setTocados((previos) => (previos.has(clave) ? previos : new Set(previos).add(clave)));
  };

  // Enter en un campo de una línea no debe mandar la comanda a medias
  const evitarEnvioConEnter = (e: EventoTeclado<HTMLFormElement>) => {
    const objetivo = e.target;
    if (e.key !== 'Enter' || !(objetivo instanceof HTMLInputElement)) return;
    if (objetivo.type !== 'submit' && objetivo.type !== 'button' && objetivo.type !== 'file') e.preventDefault();
  };

  // El detalle lee { mensaje, advertencias } del estado de navegación y los
  // muestra en su aviso (leerEstadoNavegacion en componentes/presentacion.ts)
  const irAlDetalle = (destino: string, mensaje: string, advertencias: string[]) =>
    navigate(destino, { replace: true, state: { mensaje, advertencias } });

  const guardar = async () => {
    // Ya guardada: mientras la página sale no debe poder mandarse otra vez
    if (guardandoRef.current || guardadoRef.current || !contexto) return;
    setIntento(true);
    setErroresServidor([]);

    if (clavesConError.length > 0) {
      enfocarCampo(clavesConError[0]);
      mostrar(
        clavesConError.length === 1 ? 'Revisa el campo marcado en rojo' : `Revisa los ${clavesConError.length} campos marcados en rojo`,
        'error',
      );
      return;
    }
    if (subidas.subiendo > 0) {
      mostrar('Espera a que terminen de subir las imágenes', 'info');
      return;
    }
    if (subidas.fallidas > 0) {
      enfocarCampo('imagenes');
      mostrar('Hay imágenes que no se subieron: reinténtalas o quítalas', 'error');
      return;
    }

    guardandoRef.current = true;
    setGuardando(true);
    try {
      const entrada = entradaDesdeForm(form);
      if (detalle) {
        const r = await pedir<RespuestaGuardar>(`/${detalle.id}`, {
          metodo: 'PUT',
          cuerpo: { ...entrada, actualizada_en: detalle.actualizada_en },
        });
        guardadoRef.current = true;
        setFormBase(formJson);
        const mensaje = r.sin_cambios
          ? 'No hubo cambios que guardar'
          : r.cambio_produccion
            ? `${r.message}. Hornos y decoración tienen que volver a confirmar de enterado.`
            : r.message;
        irAlDetalle(`${base}/comandas/${detalle.id}`, mensaje, r.advertencias ?? []);
      } else {
        const r = await pedir<RespuestaGuardar>('', { metodo: 'POST', cuerpo: entrada });
        guardadoRef.current = true;
        borrarBorrador();
        irAlDetalle(`${base}/comandas/${r.comanda.id}`, r.message, r.advertencias ?? []);
      }
    } catch (error) {
      if (error instanceof ErrorComandas && error.status === 409 && error.codigo === 'COMANDA_DESACTUALIZADA') {
        setConflicto(error.message);
      } else {
        setErroresServidor(error instanceof ErrorComandas && error.errores.length > 0 ? error.errores : [mensajeError(error)]);
        window.requestAnimationFrame(() => document.getElementById('errores-servidor')?.scrollIntoView({ block: 'center' }));
      }
    } finally {
      // Si se guardó, el botón sigue en "Guardando…" mientras se abre el detalle
      if (!guardadoRef.current) {
        guardandoRef.current = false;
        setGuardando(false);
      }
    }
  };

  // Edición con cambios sin guardar: los enlaces de salida de esta página
  // preguntan antes (abrir en otra pestaña con Ctrl o el botón central no)
  const confirmarSalida = (destino: string) => (e: EventoRaton<HTMLAnchorElement>) => {
    if (!sucio || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    setSalirA(destino);
  };

  const cargarVersionActual = () => {
    setConflicto(null);
    setIntento(false);
    setTocados(new Set());
    setErroresServidor([]);
    void cargar();
  };

  // ── Pantallas de carga, error y sin permiso ──

  const agenda = `${base}/comandas`;

  if (carga.tipo === 'cargando') return <EsqueletoFormulario />;
  if (carga.tipo === 'error' || !catalogo) {
    return (
      <ErrorCarga
        mensaje={carga.tipo === 'error' ? carga.mensaje : 'Ocurrió un error. Inténtalo de nuevo.'}
        noExiste={carga.tipo === 'error' && carga.noExiste}
        volverA={agenda}
        onReintentar={() => void cargar()}
      />
    );
  }
  if (detalle && permisos && (detalle.estado !== 'activa' || !permisos.editar)) {
    return <NoEditable detalle={detalle} volverA={`${base}/comandas/${detalle.id}`} />;
  }

  // ── Formulario ──

  const volverA = detalle ? `${base}/comandas/${detalle.id}` : agenda;
  const anioActual = Number(hoy.slice(0, 4));
  const fechaValida = esFechaValida(form.fecha_entrega);
  const diasParaEntrega = fechaValida ? diasEntre(hoy, form.fecha_entrega) : null;
  const minimoDias = catalogo.ajustes.dias_anticipacion_minima;
  const entregaApretada = diasParaEntrega !== null && diasParaEntrega >= 0 && diasParaEntrega < minimoDias;
  const conservaFechaPasada =
    detalle !== null && form.fecha_entrega === detalle.fecha_entrega && diasParaEntrega !== null && diasParaEntrega < 0;
  const fechaMinima = detalle && detalle.fecha_entrega < hoy ? detalle.fecha_entrega : hoy;
  const hora = form.hora_entrega.slice(0, 5);

  const esDeMesa = (r: ProductoForm): boolean => {
    const producto = productosPorId.get(r.producto_id);
    return producto
      ? esMesaDePostres(producto.categoria, producto.tipo_producto)
      : esMesaDePostres(r.guardado?.categoria, r.guardado?.tipo_producto);
  };
  const llevaMesa = form.renglones.some((r) => r.tipo === 'producto' && esDeMesa(r));
  const mostrarMesa = llevaMesa || COLORES_MESA.some((c) => form[c].trim() !== '');

  const numerosPastel = new Map<string, number>();
  for (const r of form.renglones) if (r.tipo === 'pastel') numerosPastel.set(r.clave, numerosPastel.size + 1);

  const botonesAgregar = (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      <button id="agregar-pastel" type="button" onClick={agregarPastel} disabled={lleno} className={BOTON_AGREGAR}>
        <Cake size={18} aria-hidden="true" /> Agregar pastel personalizado
      </button>
      <button type="button" onClick={() => setSelectorAbierto(true)} disabled={lleno} className={BOTON_AGREGAR}>
        <PackagePlus size={18} aria-hidden="true" /> Agregar producto del catálogo
      </button>
    </div>
  );

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo={detalle ? `Editar comanda #${detalle.folio}` : 'Nueva comanda'}
        subtitulo={
          detalle
            ? `Versión ${detalle.version} · tomada por ${detalle.tomado_por.nombre}`
            : 'Captura el pedido tal como lo pide el cliente; producción lo verá en cuanto lo guardes'
        }
        acciones={
          <Link to={volverA} onClick={confirmarSalida(volverA)} className={BOTON_SECUNDARIO}>
            <ArrowLeft size={16} aria-hidden="true" /> {detalle ? 'Volver a la comanda' : 'Volver a comandas'}
          </Link>
        }
      />

      {avisoBorrador && !detalle && (
        <div className="flex flex-col gap-3 rounded-xl border border-stone-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2 text-sm text-stone-700">
            <RotateCcw size={18} className="mt-0.5 flex-shrink-0 text-stone-500" aria-hidden="true" />
            <span>
              Recuperamos la comanda que estabas capturando
              {horaDeMarca(avisoBorrador) ? ` (guardada a las ${horaDeMarca(avisoBorrador)})` : ''}.
            </span>
          </p>
          <div className="flex flex-shrink-0 gap-2">
            <button type="button" onClick={() => setAvisoBorrador(null)} className={`${BOTON_SECUNDARIO} flex-1 sm:flex-none`}>
              Seguir con ella
            </button>
            <button type="button" onClick={empezarDeNuevo} className={`${BOTON_SECUNDARIO} flex-1 sm:flex-none`}>
              Empezar de nuevo
            </button>
          </div>
        </div>
      )}

      {detalle && (
        <div className="flex items-start gap-3 rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm text-stone-700">
          <Info size={18} className="mt-0.5 flex-shrink-0 text-stone-500" aria-hidden="true" />
          <p>
            Si cambias la fecha, la hora, los pasteles, los productos, las imágenes, las notas o la mesa de postres, hornos y
            decoración tendrán que <b>volver a confirmar de enterado</b>. Los cambios de cliente, teléfono o cobro no les llegan.
          </p>
        </div>
      )}

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void guardar();
        }}
        onBlur={alSalirDeCampo}
        onKeyDown={evitarEnvioConEnter}
        className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12"
      >
        <div className="min-w-0 space-y-6 lg:col-span-8">
          <Seccion id="seccion-cliente" titulo="Cliente" descripcion="Quién encarga y cómo localizarlo" icono={User}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <CampoTexto
                id="campo-cliente_nombre"
                etiqueta="Nombre del cliente"
                valor={form.cliente_nombre}
                onCambio={(v) => cambiarCampo('cliente_nombre', v)}
                error={errorDe('cliente_nombre')}
                maximo={LIMITES.nombre}
                placeholder="Ej. María Hernández"
              />
              <CampoTexto
                id="campo-cliente_telefono"
                etiqueta="Teléfono"
                tipo="tel"
                inputMode="tel"
                valor={form.cliente_telefono}
                onCambio={(v) => cambiarCampo('cliente_telefono', v)}
                error={errorDe('cliente_telefono')}
                maximo={20}
                ayuda="10 dígitos, por ejemplo 771 123 4567"
                placeholder="771 123 4567"
              />
            </div>
          </Seccion>

          <Seccion id="seccion-entrega" titulo="Entrega" descripcion="Cuándo pasa el cliente por su pedido" icono={CalendarClock}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <CampoTexto
                id="campo-fecha_entrega"
                etiqueta="Fecha de entrega"
                tipo="date"
                min={fechaMinima}
                max={sumarDias(hoy, LIMITES.diasAdelante)}
                valor={form.fecha_entrega}
                onCambio={(v) => cambiarCampo('fecha_entrega', v)}
                error={errorDe('fecha_entrega')}
                ayuda={
                  fechaValida && diasParaEntrega !== null
                    ? `${conMayuscula(fechaLarga(form.fecha_entrega, anioActual))} · ${textoDiasRestantes(diasParaEntrega)}`
                    : undefined
                }
              />
              <CampoTexto
                id="campo-hora_entrega"
                etiqueta="Hora de entrega"
                tipo="time"
                valor={form.hora_entrega}
                onCambio={(v) => cambiarCampo('hora_entrega', v)}
                error={errorDe('hora_entrega')}
                ayuda={esHoraValida(hora) ? `A las ${horaLegible(hora)}` : undefined}
              />
            </div>
            {entregaApretada && (
              <div className="mt-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                <AlertTriangle size={18} className="mt-0.5 flex-shrink-0 text-amber-600" aria-hidden="true" />
                <p>
                  <b>
                    La entrega es en menos de {plural(minimoDias, 'día', 'días')}: confirma con producción que alcanza.
                  </b>{' '}
                  Puedes guardarla de todos modos.
                </p>
              </div>
            )}
            {conservaFechaPasada && (
              <p className="mt-3 text-xs text-stone-500">
                La fecha original ya pasó. Puedes conservarla, pero si la cambias debe ser de hoy en adelante.
              </p>
            )}
          </Seccion>

          <Seccion
            id="seccion-productos"
            titulo="Productos"
            descripcion="Pasteles personalizados y productos del catálogo"
            icono={Package}
            extra={
              form.renglones.length > 0 ? (
                <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-semibold text-stone-600">
                  {plural(form.renglones.length, 'renglón', 'renglones')} · {plural(piezasTotales(form), 'pieza', 'piezas')}
                </span>
              ) : undefined
            }
          >
            {form.renglones.length === 0 ? (
              <div
                id="campo-renglones"
                tabIndex={-1}
                className={`rounded-2xl border-2 border-dashed px-4 py-8 text-center outline-none ${
                  errorDe('renglones') ? 'border-red-200 bg-red-50/40' : 'border-stone-200'
                }`}
              >
                <Cake size={40} className="mx-auto mb-2 text-stone-300" aria-hidden="true" />
                <p className="text-sm font-medium text-stone-600">Todavía no hay productos en la comanda</p>
                <p className="mx-auto mt-1 max-w-sm text-xs text-stone-400">
                  Agrega un pastel personalizado o productos del catálogo; puedes combinar ambos.
                </p>
                {errorDe('renglones') && <p className="mt-2 text-xs font-medium text-red-600">{errorDe('renglones')}</p>}
                <div className="mx-auto mt-5 max-w-xl">{botonesAgregar}</div>
              </div>
            ) : (
              <>
                <div className="space-y-4">
                  {form.renglones.map((r, posicion) =>
                    r.tipo === 'pastel' ? (
                      <RenglonPastel
                        key={r.clave}
                        renglon={r}
                        numero={numerosPastel.get(r.clave) ?? 1}
                        posicion={posicion}
                        totalRenglones={form.renglones.length}
                        opciones={catalogo.opciones}
                        errorDe={errorDe}
                        onCambio={(campo, valor) => cambiarPastel(r.clave, campo, valor)}
                        onMover={(direccion) => moverRenglon(r.clave, direccion)}
                        onQuitar={() => quitarRenglon(r.clave)}
                      />
                    ) : (
                      <RenglonProducto
                        key={r.clave}
                        renglon={r}
                        producto={productosPorId.get(r.producto_id)}
                        posicion={posicion}
                        totalRenglones={form.renglones.length}
                        errorDe={errorDe}
                        onCambio={(cambios) => cambiarProducto(r.clave, cambios)}
                        onMover={(direccion) => moverRenglon(r.clave, direccion)}
                        onQuitar={() => quitarRenglon(r.clave)}
                      />
                    ),
                  )}
                </div>
                {errorDe('renglones') && (
                  <p id="campo-renglones" tabIndex={-1} className="mt-3 text-xs font-medium text-red-600 outline-none">
                    {errorDe('renglones')}
                  </p>
                )}
                {lleno && (
                  <p className="mt-3 text-xs text-stone-500">Llegaste al máximo de 30 renglones por comanda.</p>
                )}
                <div className="mt-4">{botonesAgregar}</div>
              </>
            )}
          </Seccion>

          {mostrarMesa && (
            <Seccion
              id="seccion-mesa"
              titulo="Mesa de postres"
              descripcion={
                llevaMesa
                  ? 'La comanda lleva productos de mesa de postres: anota los colores que necesita decoración'
                  : 'Colores que necesita decoración'
              }
              icono={Palette}
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <CampoTexto
                  id="campo-mesa_color_capacillos"
                  etiqueta="Capacillos"
                  opcional
                  valor={form.mesa_color_capacillos}
                  onCambio={(v) => cambiarCampo('mesa_color_capacillos', v)}
                  error={errorDe('mesa_color_capacillos')}
                  maximo={LIMITES.colorMesa}
                  placeholder="Ej. Dorado"
                />
                <CampoTexto
                  id="campo-mesa_color_betun"
                  etiqueta="Betún"
                  opcional
                  valor={form.mesa_color_betun}
                  onCambio={(v) => cambiarCampo('mesa_color_betun', v)}
                  error={errorDe('mesa_color_betun')}
                  maximo={LIMITES.colorMesa}
                  placeholder="Ej. Rosa pastel"
                />
                <CampoTexto
                  id="campo-mesa_color_grageas"
                  etiqueta="Grageas"
                  opcional
                  valor={form.mesa_color_grageas}
                  onCambio={(v) => cambiarCampo('mesa_color_grageas', v)}
                  error={errorDe('mesa_color_grageas')}
                  maximo={LIMITES.colorMesa}
                  placeholder="Ej. Perla"
                />
              </div>
            </Seccion>
          )}

          <Seccion
            id="seccion-imagenes"
            titulo="Imágenes de referencia"
            descripcion="Fotos del diseño que pidió el cliente; producción las verá en la comanda"
            icono={Images}
          >
            <SeccionImagenes
              imagenes={form.imagenes}
              pendientes={subidas.pendientes}
              error={errorDe('imagenes')}
              onArchivos={recibirArchivos}
              onQuitar={quitarImagen}
              onReintentar={subidas.reintentar}
              onDescartar={subidas.descartar}
            />
          </Seccion>

          <Seccion id="seccion-cobro" titulo="Cobro" descripcion="Descuento y anticipo que deja el cliente" icono={Wallet}>
            <SeccionCobro
              totales={totales}
              pct={catalogo.ajustes.anticipo_minimo_pct}
              descuento={form.descuento}
              anticipo={form.anticipo}
              errorDescuento={errorDe('descuento')}
              errorAnticipo={errorDe('anticipo')}
              onCambio={cambiarCampo}
            />
          </Seccion>

          <Seccion id="seccion-notas" titulo="Notas" descripcion="Indicaciones generales para todo el pedido" icono={StickyNote}>
            <CampoTexto
              id="campo-notas"
              etiqueta="Notas generales"
              opcional
              multilinea
              filas={4}
              valor={form.notas}
              onCambio={(v) => cambiarCampo('notas', v)}
              error={errorDe('notas')}
              maximo={LIMITES.notas}
              contador
              placeholder="Ej. Lo recoge su hermana; avisar por teléfono si hay algún cambio"
            />
          </Seccion>
        </div>

        <aside className="min-w-0 lg:sticky lg:top-6 lg:col-span-4" aria-label="Resumen de la comanda">
          <PanelResumen
            esEdicion={detalle !== null}
            hayCambios={sucio}
            clienteNombre={form.cliente_nombre}
            fechaEntrega={form.fecha_entrega}
            horaEntrega={form.hora_entrega}
            anioActual={anioActual}
            numRenglones={form.renglones.length}
            numPiezas={piezasTotales(form)}
            numImagenes={form.imagenes.length}
            totales={totales}
            guardando={guardando}
            subiendo={subidas.subiendo}
            numErrores={intento ? clavesConError.length : 0}
            erroresServidor={erroresServidor}
            borradorEn={borradorEn}
            volverA={volverA}
            onSalir={confirmarSalida(volverA)}
            onIrAlError={() => clavesConError.length > 0 && enfocarCampo(clavesConError[0])}
          />
        </aside>
      </form>

      {selectorAbierto && (
        <SelectorProducto
          productos={catalogo.productos}
          conteo={conteoProductos}
          puedeAgregar={!lleno}
          onElegir={agregarProducto}
          onCerrar={() => setSelectorAbierto(false)}
        />
      )}

      {conflicto && (
        <Modal
          titulo="Alguien más modificó esta comanda"
          tono="aviso"
          icono={<RefreshCw size={20} aria-hidden="true" />}
          onCerrar={() => setConflicto(null)}
          pie={
            <>
              <button type="button" onClick={() => setConflicto(null)} className={BOTON_SECUNDARIO}>
                Seguir aquí
              </button>
              <button type="button" onClick={cargarVersionActual} className={BOTON_PRIMARIO} data-autofocus>
                <RefreshCw size={16} aria-hidden="true" /> Cargar la versión actual
              </button>
            </>
          }
        >
          <p className="text-sm text-stone-700">{conflicto}</p>
          <p className="mt-3 text-sm text-stone-500">
            Tus cambios todavía no se guardaron. Al cargar la versión actual se reemplaza lo que tienes en pantalla, así que
            anota antes lo que quieras volver a cambiar.
          </p>
        </Modal>
      )}

      {salirA && detalle && (
        <Modal
          titulo="¿Salir sin guardar?"
          tono="aviso"
          icono={<AlertTriangle size={20} aria-hidden="true" />}
          onCerrar={() => setSalirA(null)}
          pie={
            <>
              <button type="button" onClick={() => navigate(salirA)} className={BOTON_PELIGRO}>
                Salir sin guardar
              </button>
              <button type="button" onClick={() => setSalirA(null)} className={BOTON_PRIMARIO} data-autofocus>
                Seguir editando
              </button>
            </>
          }
        >
          <p className="text-sm text-stone-700">
            Hiciste cambios en la comanda #{detalle.folio} que todavía no se guardan. Si sales ahora, se pierden.
          </p>
        </Modal>
      )}

      <Aviso aviso={aviso} onCerrar={cerrar} />
    </div>
  );
}

export default function FormularioComanda() {
  const { id } = useParams<{ id?: string }>();
  // La llave reinicia el formulario si se pasa de una comanda a otra sin desmontar la página
  return <PaginaFormulario key={id ?? 'nueva'} idRuta={id ?? null} />;
}
