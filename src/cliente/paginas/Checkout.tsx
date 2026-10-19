import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { Variants } from 'motion/react';
import { useAuth } from '../../context/AuthContext';
import { useBloque, useContenidoSitio } from '../../sitio/ContenidoSitioProvider';
import { telefonoEditable, telefonoLegible } from '../../utils/telefono';
import { avisarCarritoActualizado, obtenerCarrito } from '../api/carrito';
import { mensajeError } from '../api/http';
import { useRecurso } from '../api/useRecurso';
import { AvisoCobro } from '../checkout/AvisoCobro';
import type { ResultadoCobro } from '../checkout/AvisoCobro';
import { AvisoPagoPendiente } from '../checkout/AvisoPagoPendiente';
import { BarraPasos } from '../checkout/BarraPasos';
import { Comprobante } from '../checkout/Comprobante';
import { PasoEntrega } from '../checkout/PasoEntrega';
import type { AvisoExistencias } from '../checkout/PasoEntrega';
import { PasoPago } from '../checkout/PasoPago';
import type { FilaEntrega } from '../checkout/PasoPago';
import { ResumenCompra } from '../checkout/ResumenCompra';
import { crearIntent, obtenerColonias, obtenerDirecciones } from '../checkout/api';
import { RANGO_NEGOCIO, abiertoAhora, programacion, rangoDeHorario, sucursalInicial, textoProgramado } from '../checkout/horarios';
import type { ResultadoFinal } from '../checkout/pagoPendiente';
import type { DatosEntrega, ErroresEntrega, IntentCreado, Modalidad, PedidoRegistrado } from '../checkout/tipos';
import { usePagoPendiente } from '../checkout/usePagoPendiente';
import { EncabezadoPagina } from '../componentes/EncabezadoPagina';
import { Esqueleto } from '../componentes/Esqueleto';
import { EstadoError } from '../componentes/EstadoError';
import { EstadoVacio } from '../componentes/EstadoVacio';
import { CONTENEDOR } from '../layout/contenedor';
import { CURVA, DURACION } from '../movimiento/tokens';
import { useMovimientoReducido } from '../movimiento/useMovimientoReducido';
import { hoyHuejutla, instanteHuejutla } from '../utilidades/horario';
import { componerNotas } from '../utilidades/notasPedido';
import { dinero, legible } from '../utilidades/texto';

// Confirmar pedido (Diseno_Panel_Cliente.md §4.5): Entrega → Pago → Listo.
// - Las fechas se eligen y se mandan en hora de Huejutla (instanteHuejutla
//   + toISOString: horario_* es timestamp sin zona y descartaría un −06:00).
// - Quién recoge, su teléfono y la sucursal viajan en `notas` (componerNotas).
// - Después de cobrar, el pago queda guardado como pendiente y solo se
//   reintenta el REGISTRO del pedido (/confirmar con el mismo intent), nunca
//   el cobro. Al abrir la página con uno guardado, primero se registra.

/** Lo que se acordó al pasar al pago (el intent ya tiene el monto) */
interface EntregaAcordada {
  modalidad: Modalidad;
  /** ISO del instante programado; null = lo antes posible (se toma la hora del pago) */
  instante: string | null;
  notas: string | null;
  filas: FilaEntrega[];
}

/** 10 dígitos: quita espacios y signos; «52» + 10 dígitos → los últimos 10 */
const diezDigitos = (telefono: string): string => {
  const digitos = telefono.replace(/\D/g, '');
  return digitos.length === 12 && digitos.startsWith('52') ? digitos.slice(2) : digitos;
};

const sinRepetir = (nombres: string[]): string[] => Array.from(new Set(nombres));

const VARIANTES_PASO: Variants = {
  entra: (sentido: number) => ({ opacity: 0, x: 24 * sentido }),
  centro: { opacity: 1, x: 0, transition: { duration: DURACION.media, ease: CURVA.entrada } },
  sale: (sentido: number) => ({ opacity: 0, x: -24 * sentido, transition: { duration: DURACION.toque, ease: CURVA.salida } }),
};

function EsqueletoCheckout() {
  return (
    <div aria-hidden="true" className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start xl:grid-cols-[minmax(0,1fr)_400px]">
      <div className="space-y-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5 sm:p-6">
        <Esqueleto className="h-7 w-32 rounded-md" />
        <div className="grid grid-cols-2 gap-3">
          <Esqueleto className="h-[84px] w-full rounded-2xl" />
          <Esqueleto className="h-[84px] w-full rounded-2xl" />
        </div>
        <Esqueleto className="h-[136px] w-full rounded-2xl" />
        <Esqueleto className="h-[84px] w-full rounded-2xl" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Esqueleto className="h-11 w-full rounded-xl" />
          <Esqueleto className="h-11 w-full rounded-xl" />
        </div>
      </div>
      <Esqueleto className="h-[260px] w-full rounded-2xl" />
    </div>
  );
}

export default function Checkout() {
  const { user } = useAuth();
  const reducido = useMovimientoReducido();
  const carrito = useRecurso(obtenerCarrito, []);
  const colonias = useRecurso(obtenerColonias, []);
  const direcciones = useRecurso(obtenerDirecciones, []);
  const sucursales = useBloque('contacto.horarios');
  const general = useBloque('contacto.direccion');
  const { cargando: contenidoCargando } = useContenidoSitio();

  const nombreCuenta = legible(`${user?.nombre ?? ''} ${user?.apellido ?? ''}`);
  const [datos, setDatos] = useState<DatosEntrega>(() => ({
    modalidad: 'pickup',
    sucursal: null,
    direccionId: null,
    inmediata: true,
    fecha: '',
    hora: '',
    recoge: nombreCuenta,
    telefono: telefonoEditable(user?.telefono),
    notas: '',
  }));
  // Si la cuenta llega después del primer render, rellena lo que siga vacío
  const [cuentaVista, setCuentaVista] = useState(user?.id);
  if (user && user.id !== cuentaVista) {
    setCuentaVista(user.id);
    setDatos((previos) => ({
      ...previos,
      recoge: previos.recoge || nombreCuenta,
      telefono: previos.telefono || telefonoEditable(user.telefono),
    }));
  }

  const [paso, setPaso] = useState<1 | 2>(1);
  const [sentido, setSentido] = useState(1);
  const [intent, setIntent] = useState<IntentCreado | null>(null);
  const [entrega, setEntrega] = useState<EntregaAcordada | null>(null);
  const [pedido, setPedido] = useState<{ pedido: PedidoRegistrado; cuando?: string } | null>(null);
  const [cobro, setCobro] = useState<ResultadoCobro | null>(null);
  const [errores, setErrores] = useState<ErroresEntrega>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [fallos, setFallos] = useState(0);
  const [creando, setCreando] = useState(false);
  const pasosRef = useRef<HTMLDivElement>(null);
  const entregaRef = useRef<HTMLDivElement>(null);

  const irAPaso = (destino: 1 | 2) => {
    setSentido(destino >= paso ? 1 : -1);
    setPaso(destino);
  };

  const alResolver = (resultado: ResultadoFinal) => {
    if (resultado.tipo === 'registrado') {
      setPedido({ pedido: resultado.pedido, cuando: entrega && entrega.instante === null ? 'Lo antes posible' : undefined });
      setCobro(null);
      avisarCarritoActualizado(0);
      return;
    }
    // Devuelto, sin pedido o no cobrado: el carrito pudo cambiar
    setCobro(resultado);
    setIntent(null);
    carrito.recargar();
    avisarCarritoActualizado(null);
    if (resultado.tipo !== 'sin_pedido') irAPaso(1);
  };
  const { estado: registro, iniciar, reintentar } = usePagoPendiente(alResolver);
  const pendiente = registro.fase !== 'libre';

  // Al cambiar lo principal (paso, aviso del pago o comprobante), la barra de pasos vuelve a
  // quedar a la vista: lo nuevo puede ser mucho más corto y dejar la pantalla en el pie
  const vista = pedido ? 'listo' : pendiente ? 'pendiente' : `paso-${paso}`;
  const vistaMostrada = useRef(vista);
  useEffect(() => {
    if (vistaMostrada.current === vista) return;
    vistaMostrada.current = vista;
    const barra = pasosRef.current;
    if (!barra) return;
    const { top } = barra.getBoundingClientRect();
    if (top < 80 || top > window.innerHeight / 2) barra.scrollIntoView({ block: 'start', behavior: reducido ? 'auto' : 'smooth' });
  }, [vista, reducido]);

  // ── Lo que se deriva de lo elegido ──
  const items = carrito.datos?.items ?? [];
  const recoger = datos.modalidad === 'pickup';
  const sucursalElegida = datos.sucursal ?? (contenidoCargando ? null : sucursalInicial(sucursales));
  const datosSucursal = sucursales.find((s) => legible(s.sucursal) === sucursalElegida);
  const rango = recoger ? rangoDeHorario(datosSucursal?.horario) : RANGO_NEGOCIO;
  const inmediataDisponible = abiertoAhora(rango);
  const inmediata = datos.inmediata && inmediataDisponible;
  const prog = programacion(rango, datos.fecha, datos.hora);
  const listaDirecciones = direcciones.datos ?? [];
  const direccionElegida =
    listaDirecciones.find((d) => d.id === datos.direccionId && d.tarifa !== null) ??
    listaDirecciones.find((d) => d.tarifa !== null) ??
    null;
  const envio = recoger ? 0 : (direccionElegida?.tarifa ?? null);

  const noDisponibles = sinRepetir(items.filter((i) => i.problema === 'no_disponible').map((i) => legible(i.nombre)));
  const sinExistencias = sinRepetir(
    items.filter((i) => i.problema === 'agotado' || i.problema === 'insuficiente').map((i) => legible(i.nombre)),
  );
  // El backend solo acepta faltantes en recogidas de OTRO día (pedido por confirmar)
  const recogeOtroDia = recoger && !inmediata && prog.fecha !== '' && prog.fecha !== hoyHuejutla();
  let aviso: AvisoExistencias | null = null;
  if (noDisponibles.length > 0) aviso = { tipo: 'no_disponible', productos: noDisponibles };
  else if (sinExistencias.length > 0) {
    aviso = recogeOtroDia
      ? { tipo: 'por_confirmar', productos: sinExistencias }
      : { tipo: 'bloquea', productos: sinExistencias, modalidad: datos.modalidad };
  }
  const bloqueado = aviso !== null && aviso.tipo !== 'por_confirmar';

  const cambiarDatos = (cambio: Partial<DatosEntrega>) => {
    setDatos((previos) => ({ ...previos, ...cambio }));
    setErrores((previos) => {
      if (cambio.modalidad !== undefined) return {};
      const siguientes = { ...previos };
      if (cambio.sucursal !== undefined) delete siguientes.sucursal;
      if (cambio.direccionId !== undefined) delete siguientes.direccion;
      if (cambio.inmediata !== undefined || cambio.fecha !== undefined || cambio.hora !== undefined) delete siguientes.cuando;
      if (cambio.recoge !== undefined) delete siguientes.recoge;
      if (cambio.telefono !== undefined) delete siguientes.telefono;
      return siguientes;
    });
  };

  const validar = (): ErroresEntrega => {
    const nuevos: ErroresEntrega = {};
    if (recoger) {
      if (!datosSucursal) nuevos.sucursal = 'Elige la sucursal donde recoges';
      if (legible(datos.recoge).length < 2) nuevos.recoge = 'Escribe el nombre de quien recoge';
      const telefono = diezDigitos(datos.telefono);
      if (telefono.length !== 10) {
        nuevos.telefono = telefono ? 'El teléfono debe tener 10 dígitos' : 'Escribe un teléfono de 10 dígitos';
      }
    } else if (!direccionElegida) {
      nuevos.direccion =
        listaDirecciones.length > 0 ? 'Elige una dirección con cobertura o agrega una nueva' : 'Agrega la dirección de entrega';
    }
    if (!inmediata && (!prog.fecha || !prog.hora)) nuevos.cuando = 'Elige el día y la hora';
    return nuevos;
  };

  /** Lleva al primer campo o grupo con error */
  const enfocarPrimerError = () => {
    window.requestAnimationFrame(() => {
      const campo = entregaRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [role="radiogroup"][aria-describedby]');
      if (!campo) return;
      const destino =
        campo.getAttribute('role') === 'radiogroup' ? (campo.querySelector<HTMLElement>('[tabindex="0"]') ?? campo) : campo;
      destino.scrollIntoView({ block: 'center', behavior: reducido ? 'auto' : 'smooth' });
      destino.focus({ preventScroll: true });
    });
  };

  const continuar = async () => {
    if (creando || bloqueado) return;
    const nuevos = validar();
    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) {
      enfocarPrimerError();
      return;
    }
    const instante = inmediata ? null : instanteHuejutla(prog.fecha, prog.hora).toISOString();
    const notasCliente = datos.notas.trim();
    const telefono = diezDigitos(datos.telefono);
    const recoge = legible(datos.recoge);
    const filas: FilaEntrega[] = [{ termino: 'Cuándo', detalle: inmediata ? 'Lo antes posible' : textoProgramado(prog.fecha, prog.hora) }];
    if (recoger) {
      filas.push(
        { termino: 'Sucursal', detalle: sucursalElegida ?? '' },
        { termino: 'Recoge', detalle: recoge },
        { termino: 'Teléfono', detalle: telefonoLegible(telefono) ?? telefono },
      );
    } else if (direccionElegida) {
      filas.push({
        termino: 'Dirección',
        detalle: `${direccionElegida.alias}: ${direccionElegida.calle_numero}, ${direccionElegida.colonia}`,
      });
    }
    if (notasCliente) filas.push({ termino: 'Notas', detalle: notasCliente });

    setCreando(true);
    setErrorGeneral(null);
    try {
      const nuevo = await crearIntent({
        tipo_entrega: datos.modalidad,
        direccion_id: recoger ? null : (direccionElegida?.id ?? null),
        // Con la fecha, el servidor sabe si es para otro día (acepta faltantes: por confirmar)
        horario_recogida: recoger ? (instante ?? new Date().toISOString()) : null,
      });
      setEntrega({
        modalidad: datos.modalidad,
        instante,
        notas: recoger
          ? componerNotas({ sucursal: sucursalElegida ?? '', recoge, telefono, notas: notasCliente })
          : notasCliente || null,
        filas,
      });
      setIntent(nuevo);
      setCobro(null);
      irAPaso(2);
    } catch (error) {
      setErrorGeneral(mensajeError(error));
      setFallos((n) => n + 1);
      // Puede ser por existencias: los avisos de los renglones se ponen al día
      carrito.recargar();
    } finally {
      setCreando(false);
    }
  };

  const alCobrar = (paymentIntentId: string, procesando: boolean) => {
    if (!intent || !entrega) return;
    const instante = entrega.instante ?? new Date().toISOString();
    iniciar(
      {
        payment_intent_id: paymentIntentId,
        total: intent.total,
        notas: entrega.notas,
        horario_recogida: entrega.modalidad === 'pickup' ? instante : null,
        horario_entrega: entrega.modalidad === 'domicilio' ? instante : null,
        guardado_el: new Date().toISOString(),
      },
      procesando,
    );
  };

  // ── Paso 3: pedido pagado (su h1 es el de la página) ──
  if (pedido) {
    return (
      <div className={`${CONTENEDOR} py-6 sm:py-8`}>
        <div className="mx-auto max-w-2xl">
          <div ref={pasosRef} className="scroll-mt-24">
            <BarraPasos paso={3} />
          </div>
          <Comprobante pedido={pedido.pedido} cuando={pedido.cuando} />
        </div>
      </div>
    );
  }

  const carritoListo = carrito.datos;
  const piezas = carritoListo?.total_items ?? 0;
  const detalle = carritoListo && piezas > 0 ? `${piezas} ${piezas === 1 ? 'producto' : 'productos'} · ${dinero(carritoListo.total)}` : undefined;

  let contenido: ReactNode;
  if (pendiente) {
    contenido = (
      <div className="mx-auto max-w-2xl">
        <AvisoPagoPendiente estado={registro} onReintentar={reintentar} />
      </div>
    );
  } else if (cobro?.tipo === 'sin_pedido') {
    // Cobro sin pedido ni devolución: sin botón de pagar en este momento
    contenido = null;
  } else if (!carritoListo) {
    contenido = carrito.error ? (
      <EstadoError titulo="No pudimos cargar tu pedido" mensaje={carrito.error} onReintentar={carrito.recargar} />
    ) : (
      <EsqueletoCheckout />
    );
  } else if (carritoListo.items.length === 0) {
    contenido = (
      <EstadoVacio
        titulo="Tu carrito está vacío"
        texto="Agrega productos para hacer tu pedido."
        accion={{ texto: 'Ver productos', a: '/cliente/productos' }}
      />
    );
  } else {
    contenido = (
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start xl:grid-cols-[minmax(0,1fr)_400px]">
        <div ref={entregaRef} className="min-w-0">
          <AnimatePresence mode="wait" initial={false} custom={sentido}>
            <motion.div key={paso} custom={sentido} variants={VARIANTES_PASO} initial="entra" animate="centro" exit="sale">
              {paso === 2 && intent && entrega ? (
                <PasoPago intent={intent} filas={entrega.filas} onCambiarDatos={() => irAPaso(1)} onCobrado={alCobrar} />
              ) : (
                <PasoEntrega
                  datos={datos}
                  onCambio={cambiarDatos}
                  errores={errores}
                  sucursales={sucursales}
                  general={general}
                  sucursalesCargando={contenidoCargando}
                  sucursal={sucursalElegida}
                  direcciones={direcciones}
                  direccionId={direccionElegida?.id ?? null}
                  colonias={colonias}
                  inmediata={inmediata}
                  inmediataDisponible={inmediataDisponible}
                  rango={rango}
                  programacion={prog}
                  aviso={aviso}
                  errorGeneral={errorGeneral}
                  fallos={fallos}
                  total={carritoListo.total + (envio ?? 0)}
                  sinEnvio={envio === null}
                  creando={creando}
                  onContinuar={() => void continuar()}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
        <aside className="lg:sticky lg:top-24">
          <ResumenCompra
            carrito={carritoListo}
            envio={paso === 2 && intent ? intent.costo_envio : envio}
            totalServidor={paso === 2 && intent ? intent.total : undefined}
          />
        </aside>
      </div>
    );
  }

  return (
    // overflow-x-clip: el deslizamiento entre pasos no abre scroll horizontal (y, a diferencia de hidden, no rompe sticky)
    <div className={`${CONTENEDOR} overflow-x-clip py-6 sm:py-8`}>
      <div className="mx-auto max-w-6xl">
        <EncabezadoPagina
          titulo="Confirmar pedido"
          detalle={detalle}
          volver={!pendiente && paso === 1 ? { texto: 'Carrito', a: '/cliente/carrito' } : undefined}
        />
        <div ref={pasosRef} className="scroll-mt-24">
          <BarraPasos paso={pendiente ? 2 : paso} />
        </div>
        {cobro && (
          <div className="mb-6">
            <AvisoCobro
              resultado={cobro}
              irAlCarrito={cobro.tipo === 'sin_pedido'}
              onCerrar={cobro.tipo === 'sin_pedido' ? undefined : () => setCobro(null)}
            />
          </div>
        )}
        {contenido}
      </div>
    </div>
  );
}
