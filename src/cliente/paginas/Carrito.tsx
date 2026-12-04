import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { agregarAlCarrito, avisarCarritoActualizado, cambiarCantidad, obtenerCarrito, quitarDelCarrito } from '../api/carrito';
import { mensajeError } from '../api/http';
import type { Carrito as DatosCarrito, ItemCarrito } from '../api/tipos';
import { useRecurso } from '../api/useRecurso';
import { RenglonCarrito, TOPE_RENGLON } from '../carrito/RenglonCarrito';
import { BarraPagoMovil, ResumenCarrito } from '../carrito/ResumenCarrito';
import { AvisoCobro } from '../checkout/AvisoCobro';
import type { ResultadoCobro } from '../checkout/AvisoCobro';
import { AvisoPagoPendiente } from '../checkout/AvisoPagoPendiente';
import { Comprobante } from '../checkout/Comprobante';
import type { PedidoRegistrado } from '../checkout/tipos';
import { usePagoPendiente } from '../checkout/usePagoPendiente';
import { Acompanantes } from '../componentes/Acompanantes';
import { useAvisos } from '../componentes/Avisos';
import { EncabezadoPagina } from '../componentes/EncabezadoPagina';
import { Esqueleto } from '../componentes/Esqueleto';
import { EstadoError } from '../componentes/EstadoError';
import { EstadoVacio } from '../componentes/EstadoVacio';
import { SugerenciasCompactas } from '../componentes/SugerenciasCompactas';
import { CONTENEDOR } from '../layout/contenedor';
import { ElementoAnimado, ListaAnimada } from '../movimiento/ListaAnimada';
import { MontoAnimado } from '../movimiento/MontoAnimado';
import { NumeroAnimado } from '../movimiento/NumeroAnimado';
import { useMovimientoReducido } from '../movimiento/useMovimientoReducido';
import { legible } from '../utilidades/texto';

// Tu carrito (Diseno_Panel_Cliente.md §4.4).
// - Un error de carga se ve como error con «Reintentar», nunca como vacío.
// - Cambiar la cantidad es optimista: se guarda 350 ms después del último
//   toque, en orden por renglón, y avisa al encabezado con el count del
//   servidor. Si el servidor lo rechaza, regresa, avisa y el control se sacude.
// - Quitar no pide confirmación: ofrece «Deshacer» 5 s (vuelve a agregar la
//   misma cantidad y tamaño). La página conserva el orden que pintó: al
//   deshacer, el renglón regresa a su lugar aunque el servidor lo liste primero.
// - Con un pago pendiente guardado (§4.5), primero se intenta registrar y
//   «Continuar al pago» lleva a ese aviso, no a pagar otra vez.

const ESPERA_GUARDADO_MS = 350;

const claveDe = (item: ItemCarrito): string => `${item.producto_id}:${item.tamano}:${item.temperatura ?? ''}`;

const conTotales = (carrito: DatosCarrito, items: ItemCarrito[]): DatosCarrito => ({
  ...carrito,
  items,
  total: items.reduce((suma, i) => suma + i.subtotal, 0),
  total_items: items.reduce((suma, i) => suma + i.cantidad, 0),
});

/** El carrito en memoria con la cantidad nueva de un renglón (el refresco silencioso trae lo demás) */
function conCantidad(carrito: DatosCarrito, itemId: number, cantidad: number): DatosCarrito {
  const item = carrito.items.find((i) => i.carrito_item_id === itemId);
  if (!item) return carrito;
  const diferencia = cantidad - item.cantidad;
  return conTotales(
    carrito,
    carrito.items.map((i) => {
      if (i.carrito_item_id === itemId) {
        return { ...i, cantidad, subtotal: i.precio_unitario * cantidad, cantidad_producto: i.cantidad_producto + diferencia };
      }
      return i.producto_id === item.producto_id ? { ...i, cantidad_producto: i.cantidad_producto + diferencia } : i;
    }),
  );
}

function sinRenglon(carrito: DatosCarrito, itemId: number): DatosCarrito {
  const item = carrito.items.find((i) => i.carrito_item_id === itemId);
  if (!item) return carrito;
  return conTotales(
    carrito,
    carrito.items
      .filter((i) => i.carrito_item_id !== itemId)
      .map((i) => (i.producto_id === item.producto_id ? { ...i, cantidad_producto: i.cantidad_producto - item.cantidad } : i)),
  );
}

/** Copia sin la cantidad local de un renglón (si se pasa `soloSi`, solo cuando sigue siendo esa) */
function sinLocal(locales: Readonly<Record<number, number>>, itemId: number, soloSi?: number): Record<number, number> {
  if (!(itemId in locales) || (soloSi !== undefined && locales[itemId] !== soloSi)) return locales;
  const copia = { ...locales };
  delete copia[itemId];
  return copia;
}

function EsqueletoCarrito() {
  return (
    <div aria-hidden="true" className="lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
      <div className="flex flex-col gap-3">
        {[0, 1, 2].map((i) => (
          <Esqueleto key={i} className="h-[128px] w-full rounded-2xl sm:h-[130px]" />
        ))}
      </div>
      <Esqueleto className="mt-6 h-[230px] w-full rounded-2xl lg:mt-0" />
    </div>
  );
}

export default function Carrito() {
  const navigate = useNavigate();
  const { avisar } = useAvisos();
  const reducido = useMovimientoReducido();
  const carrito = useRecurso(obtenerCarrito, []);

  const [locales, setLocales] = useState<Record<number, number>>({});
  const [rechazos, setRechazos] = useState<Record<number, number>>({});
  const [ocultos, setOcultos] = useState<ReadonlySet<number>>(() => new Set());
  const [saliendo, setSaliendo] = useState(false);
  const [registrado, setRegistrado] = useState<PedidoRegistrado | null>(null);
  const [cobro, setCobro] = useState<ResultadoCobro | null>(null);
  const avisoRef = useRef<HTMLDivElement>(null);
  /** Guardados por renglón, en orden; cada uno resuelve true si salió bien */
  const colas = useRef(new Map<number, Promise<boolean>>());
  const temporizadores = useRef(new Map<number, { id: number; cantidad: number }>());

  // ── Orden pintado: lo que no estaba (nuevo de otra pestaña) entra arriba ──
  const [orden, setOrden] = useState<string[]>([]);
  const [datosVistos, setDatosVistos] = useState<DatosCarrito | null>(null);
  if (carrito.datos !== datosVistos) {
    setDatosVistos(carrito.datos);
    if (carrito.datos) {
      const nuevas = carrito.datos.items.map(claveDe).filter((clave) => !orden.includes(clave));
      if (nuevas.length > 0) setOrden([...nuevas, ...orden]);
    }
  }

  const { estado: registro, reintentar } = usePagoPendiente((resultado) => {
    if (resultado.tipo === 'registrado') {
      setRegistrado(resultado.pedido);
      avisarCarritoActualizado(0);
      carrito.recargar();
      return;
    }
    setCobro(resultado);
    carrito.recargar();
    avisarCarritoActualizado(null);
  });
  const pendiente = registro.fase !== 'libre';

  // El comprobante (pago pendiente ya registrado) o el aviso del cobro salen arriba: que se vean
  useEffect(() => {
    if (registrado || cobro) window.scrollTo({ top: 0, behavior: reducido ? 'auto' : 'smooth' });
  }, [registrado, cobro, reducido]);

  // Al salir con un cambio de cantidad sin guardar, se guarda igual
  useEffect(() => {
    const pendientes = temporizadores.current;
    const enOrden = colas.current;
    return () => {
      for (const [itemId, { id, cantidad }] of pendientes) {
        window.clearTimeout(id);
        void (enOrden.get(itemId) ?? Promise.resolve(true)).then(() => cambiarCantidad(itemId, cantidad)).catch(() => undefined);
      }
      pendientes.clear();
    };
  }, []);

  const guardar = (itemId: number, cantidad: number): Promise<boolean> => {
    const previa = colas.current.get(itemId) ?? Promise.resolve(true);
    const tarea = previa.then(async () => {
      try {
        await cambiarCantidad(itemId, cantidad);
        carrito.actualizar((datos) => conCantidad(datos, itemId, cantidad));
        setLocales((actuales) => sinLocal(actuales, itemId, cantidad));
        carrito.recargar();
        return true;
      } catch (error) {
        setLocales((actuales) => sinLocal(actuales, itemId));
        setRechazos((actuales) => ({ ...actuales, [itemId]: (actuales[itemId] ?? 0) + 1 }));
        avisar(mensajeError(error), 'error');
        carrito.recargar();
        return false;
      }
    });
    colas.current.set(itemId, tarea);
    return tarea;
  };

  const programarCantidad = (item: ItemCarrito, cantidad: number) => {
    const itemId = item.carrito_item_id;
    setLocales((actuales) => ({ ...actuales, [itemId]: cantidad }));
    const previo = temporizadores.current.get(itemId);
    if (previo) window.clearTimeout(previo.id);
    const id = window.setTimeout(() => {
      temporizadores.current.delete(itemId);
      void guardar(itemId, cantidad);
    }, ESPERA_GUARDADO_MS);
    temporizadores.current.set(itemId, { id, cantidad });
  };

  /** Guarda ya lo que esperaba y espera todos los guardados; false si alguno falló */
  const guardarTodo = async (): Promise<boolean> => {
    for (const [itemId, { id, cantidad }] of Array.from(temporizadores.current)) {
      window.clearTimeout(id);
      temporizadores.current.delete(itemId);
      void guardar(itemId, cantidad);
    }
    const resultados = await Promise.all(Array.from(colas.current.values()));
    colas.current.clear();
    return resultados.every(Boolean);
  };

  const deshacer = async (item: ItemCarrito, cantidad: number) => {
    try {
      await agregarAlCarrito({ producto_id: item.producto_id, cantidad, tamano: item.tamano, temperatura: item.temperatura ?? null });
      // Toma el nuevo carrito_item_id; el orden pintado lo regresa a su lugar
      carrito.recargar();
    } catch (error) {
      avisar(mensajeError(error), 'error');
    }
  };

  const quitar = async (item: ItemCarrito, cantidad: number) => {
    const itemId = item.carrito_item_id;
    const nombre = legible(item.nombre);
    const enEspera = temporizadores.current.get(itemId);
    if (enEspera) {
      window.clearTimeout(enEspera.id);
      temporizadores.current.delete(itemId);
    }
    setOcultos((actuales) => new Set(actuales).add(itemId));
    try {
      await (colas.current.get(itemId) ?? Promise.resolve(true));
      await quitarDelCarrito(itemId);
      carrito.actualizar((datos) => sinRenglon(datos, itemId));
      setLocales((actuales) => sinLocal(actuales, itemId));
      avisar(`"${nombre}" se quitó del carrito`, 'info', {
        accion: { texto: 'Deshacer', alPulsar: () => void deshacer(item, cantidad) },
        duracionMs: 5000,
      });
    } catch (error) {
      avisar(mensajeError(error), 'error');
    } finally {
      setOcultos((actuales) => {
        const siguientes = new Set(actuales);
        siguientes.delete(itemId);
        return siguientes;
      });
      carrito.recargar();
    }
  };

  const continuar = async () => {
    if (pendiente) {
      const aviso = avisoRef.current;
      aviso?.scrollIntoView({ block: 'center', behavior: reducido ? 'auto' : 'smooth' });
      aviso?.focus({ preventScroll: true });
      return;
    }
    if (saliendo) return;
    setSaliendo(true);
    const todoGuardado = await guardarTodo();
    if (todoGuardado) navigate('/cliente/checkout');
    else setSaliendo(false);
  };

  // ── Pedido registrado al abrir con un pago pendiente ──
  if (registrado) {
    return (
      <div className={`${CONTENEDOR} py-6 sm:py-8`}>
        <div className="mx-auto max-w-2xl">
          <Comprobante pedido={registrado} />
        </div>
      </div>
    );
  }

  const posicion = (item: ItemCarrito) => orden.indexOf(claveDe(item));
  const visibles = (carrito.datos?.items ?? [])
    .filter((item) => !ocultos.has(item.carrito_item_id))
    .sort((a, b) => posicion(a) - posicion(b));
  const cantidadDe = (item: ItemCarrito): number => locales[item.carrito_item_id] ?? item.cantidad;
  const maximoDe = (item: ItemCarrito): number => {
    if (item.problema === 'no_disponible') return 0;
    const otros = visibles
      .filter((i) => i.producto_id === item.producto_id && i.carrito_item_id !== item.carrito_item_id)
      .reduce((suma, i) => suma + cantidadDe(i), 0);
    return Math.min(TOPE_RENGLON, item.disponibles - otros);
  };
  const piezas = visibles.reduce((suma, item) => suma + cantidadDe(item), 0);
  const subtotal = visibles.reduce((suma, item) => suma + item.precio_unitario * cantidadDe(item), 0);
  const hayNoDisponibles = visibles.some((item) => item.problema === 'no_disponible');
  const haySinExistencias = visibles.some((item) => item.problema === 'agotado' || item.problema === 'insuficiente');
  const ids = Array.from(new Set(visibles.map((item) => item.producto_id)));
  const nombres: Record<number, string> = Object.fromEntries(visibles.map((item) => [item.producto_id, legible(item.nombre)]));

  let cuerpo: ReactNode;
  if (!carrito.datos) {
    cuerpo = carrito.error ? (
      <EstadoError titulo="No pudimos cargar tu carrito" mensaje={carrito.error} onReintentar={carrito.recargar} />
    ) : (
      <EsqueletoCarrito />
    );
  } else if (visibles.length === 0) {
    cuerpo = (
      <EstadoVacio
        titulo="Tu carrito está vacío"
        texto="Agrega productos desde el catálogo."
        accion={{ texto: 'Ver productos', a: '/cliente/productos' }}
      >
        <SugerenciasCompactas />
      </EstadoVacio>
    );
  } else {
    cuerpo = (
      <>
        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
          <ListaAnimada como="ul" className="flex flex-col gap-3">
            {visibles.map((item, i) => {
              const cantidad = cantidadDe(item);
              return (
                <ElementoAnimado key={item.carrito_item_id} indice={i} layout={visibles.length <= 30}>
                  <RenglonCarrito
                    item={item}
                    cantidad={cantidad}
                    maximo={maximoDe(item)}
                    onCantidad={(nueva) => programarCantidad(item, nueva)}
                    onQuitar={() => void quitar(item, cantidad)}
                    rechazos={rechazos[item.carrito_item_id] ?? 0}
                  />
                </ElementoAnimado>
              );
            })}
          </ListaAnimada>
          <div className="mt-6 lg:sticky lg:top-24 lg:mt-0">
            <ResumenCarrito
              subtotal={subtotal}
              piezas={piezas}
              bloqueado={hayNoDisponibles}
              sinExistencias={haySinExistencias}
              saliendo={saliendo}
              onContinuar={() => void continuar()}
            />
          </div>
          <BarraPagoMovil subtotal={subtotal} bloqueado={hayNoDisponibles} saliendo={saliendo} onContinuar={() => void continuar()} />
        </div>
        <div className="mt-10">
          <Acompanantes variante="carrito" idsCarrito={ids} nombres={nombres} />
        </div>
      </>
    );
  }

  return (
    <div className={`${CONTENEDOR} py-6 sm:py-8`}>
      <EncabezadoPagina
        titulo="Tu carrito"
        volver={{ texto: 'Seguir comprando', a: '/cliente/productos' }}
        detalle={
          visibles.length > 0 ? (
            <span className="tabular-nums">
              <NumeroAnimado valor={piezas} /> {piezas === 1 ? 'producto' : 'productos'} · <MontoAnimado valor={subtotal} />
            </span>
          ) : undefined
        }
      />
      {pendiente && (
        <div className="mb-6">
          <AvisoPagoPendiente ref={avisoRef} estado={registro} onReintentar={reintentar} />
        </div>
      )}
      {cobro && (
        <div className="mb-6">
          <AvisoCobro resultado={cobro} onCerrar={() => setCobro(null)} />
        </div>
      )}
      {cuerpo}
    </div>
  );
}
