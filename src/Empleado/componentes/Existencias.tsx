import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LoaderCircle, Minus, Package, Plus, Search, X } from 'lucide-react';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import { usarVistaDesdeCopia } from '../../pwa/estadoPwa';
import Aviso from '../../components/admin/Aviso';
import Boton from '../../components/admin/Boton';
import EstadoVacio from '../../components/admin/EstadoVacio';
import Insignia, { type TonoInsignia } from '../../components/admin/Insignia';
import Segmentado, { type OpcionSegmentado } from '../../components/admin/Segmentado';
import { clasesTabla } from '../../components/admin/clasesTabla';
import { usePestanaUrl } from '../../components/admin/usePestanaUrl';
import { normalizar } from '../../comandas/formulario/formato';
import { API_URL, aNumero, aTexto, encabezados, textoError } from '../../direccion/componentes/ventas/utilidadesVentas';
import { recargarResumenTurno } from '../turno/turno';

// Pestaña Existencias de Productos (contrato Diseno_Panel_Personal.md §3.5).
// El mostrador ajusta la existencia en línea de los productos visibles: con
// «−» y «+» se guarda al momento; si teclea el número, con «Guardar».
// Cada cambio manda PUT /api/productos/:id/existencia con la existencia que
// vio la pantalla (§4.6). Si otra persona o una venta la cambió mientras
// tanto, el servidor responde 409 y el renglón toma la actual sin pisarla.

type FiltroExistencia = 'todos' | 'agotados' | 'por_agotarse';

const OPCIONES_FILTRO: readonly OpcionSegmentado<FiltroExistencia>[] = [
  { valor: 'todos', etiqueta: 'Todos' },
  { valor: 'agotados', etiqueta: 'Agotados' },
  { valor: 'por_agotarse', etiqueta: 'Por agotarse' },
];

const FILTROS_VALIDOS: readonly FiltroExistencia[] = OPCIONES_FILTRO.map((opcion) => opcion.valor);

/** De 1 a este número es «Por agotarse»: el mismo umbral del aviso de pagosRoutes.js y del resumen del turno */
const UMBRAL_POR_AGOTARSE = 5;
const EXISTENCIA_MAXIMA = 9999;
const REFRESCO_MS = 60_000;

// Sin conexión las existencias pueden venir de la copia guardada: no se
// guarda nada armado con ellas (Diseno_PWA.md §3.4)
const TEXTO_COPIA = 'Estás viendo una copia guardada sin conexión. Recarga la página con conexión para editar.';

interface ProductoExistencia {
  id: number;
  nombre: string;
  categoria: string;
}

interface Renglon {
  nombre: string;
  /** Última existencia que confirmó el servidor */
  servidor: number;
  /** Lo que muestra el campo; es texto porque la persona puede estar tecleando */
  pantalla: string;
  /** Hay un PUT en camino (uno a la vez por renglón) */
  enCamino: boolean;
  /** El número se tecleó (o no se pudo guardar) y espera «Guardar» */
  pendiente: boolean;
  /** Tras un 409: la existencia que encontró el servidor */
  conflicto: number | null;
  /** Marca de la última respuesta de guardado: una carga pedida antes no la pisa */
  confirmado: number;
}

interface ProductoCrudo {
  id?: unknown;
  nombre?: unknown;
  categoria?: unknown;
  activo?: unknown;
  stock_online?: unknown;
}

interface RespuestaProductos {
  success?: boolean;
  message?: string;
  productos?: ProductoCrudo[];
}

interface RespuestaExistencia {
  success?: boolean;
  message?: string;
  producto?: { stock_online?: unknown };
  existencia_actual?: unknown;
}

interface Toast {
  clave: number;
  tono: 'exito' | 'error';
  mensaje: string;
}

/** JSON de la respuesta, o null si no trae (p. ej. un error del proxy) */
async function leerJson<T>(res: Response): Promise<T | null> {
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

/** Entero de 0 a 9999 tecleado (el campo solo admite dígitos, hasta 4) */
const esNumeroValido = (texto: string) => /^\d{1,4}$/.test(texto);

const aExistencia = (valor: unknown) => Math.max(0, Math.trunc(aNumero(valor)));

/** Un renglón que se está editando no se toca al refrescar */
const enEdicion = (renglon: Renglon | undefined) =>
  renglon !== undefined && (renglon.enCamino || renglon.pendiente || renglon.pantalla !== String(renglon.servidor));

const pasaFiltro = (existencia: number, filtro: FiltroExistencia) => {
  if (filtro === 'agotados') return existencia === 0;
  if (filtro === 'por_agotarse') return existencia >= 1 && existencia <= UMBRAL_POR_AGOTARSE;
  return true;
};

const estadoExistencia = (existencia: number): { tono: TonoInsignia; texto: string } => {
  if (existencia === 0) return { tono: 'peligro', texto: 'Agotado' };
  if (existencia <= UMBRAL_POR_AGOTARSE) return { tono: 'aviso', texto: 'Por agotarse' };
  return { tono: 'neutro', texto: 'Disponible' };
};

const InsigniaExistencia = ({ existencia }: { existencia: number }) => {
  const { tono, texto } = estadoExistencia(existencia);
  return <Insignia tono={tono}>{texto}</Insignia>;
};

const BOTON_PASO =
  'inline-flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg border border-stone-300 bg-white text-stone-700 transition-colors hover:bg-stone-50 hover:text-stone-900 disabled:pointer-events-none disabled:opacity-40';

interface ControlExistenciaProps {
  renglon: Renglon;
  alSumar: (paso: 1 | -1) => void;
  alTeclear: (valor: string) => void;
  alGuardar: () => void;
  alSalir: () => void;
  /** En la tabla va alineado a la derecha; en teléfono, a la izquierda */
  aLaDerecha?: boolean;
  /** Vista desde una copia guardada: se ve, pero no se cambia */
  bloqueado?: boolean;
}

/** «−», el número y «+»; «Guardar» solo cuando el número se tecleó */
const ControlExistencia = ({ renglon, alSumar, alTeclear, alGuardar, alSalir, aLaDerecha = false, bloqueado = false }: ControlExistenciaProps) => {
  const valido = esNumeroValido(renglon.pantalla);
  const numero = valido ? Number(renglon.pantalla) : renglon.servidor;
  const porGuardar = renglon.pendiente && renglon.pantalla !== String(renglon.servidor);
  // Lugar fijo para el indicador (el renglón no salta mientras guarda): del
  // lado libre, a la izquierda en la tabla y a la derecha en teléfono
  const indicador = (
    <span className="inline-flex h-4 w-4 flex-shrink-0 items-center justify-center" aria-live="polite">
      {renglon.enCamino && (
        <LoaderCircle size={14} className="animate-spin text-stone-400" role="img" aria-label="Guardando" />
      )}
    </span>
  );

  return (
    <div className={`flex flex-col gap-1 ${aLaDerecha ? 'items-end' : 'items-start'}`}>
      <div className="flex items-center gap-1.5">
        {aLaDerecha && indicador}
        <button
          type="button"
          onClick={() => alSumar(-1)}
          disabled={bloqueado || numero <= 0}
          aria-label={`Quitar uno a ${renglon.nombre}`}
          className={BOTON_PASO}
        >
          <Minus size={16} aria-hidden="true" />
        </button>
        <input
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={renglon.pantalla}
          onChange={(e) => alTeclear(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              if (porGuardar && valido && !bloqueado) alGuardar();
            }
          }}
          onBlur={alSalir}
          readOnly={bloqueado}
          aria-label={`Existencia de ${renglon.nombre}`}
          className="h-9 w-16 rounded-lg border border-stone-300 bg-white px-2 text-center text-sm tabular-nums text-stone-900 focus:border-acento focus:outline-none focus:ring-1 focus:ring-acento"
        />
        <button
          type="button"
          onClick={() => alSumar(1)}
          disabled={bloqueado || numero >= EXISTENCIA_MAXIMA}
          aria-label={`Agregar uno a ${renglon.nombre}`}
          className={BOTON_PASO}
        >
          <Plus size={16} aria-hidden="true" />
        </button>
        {porGuardar && (
          <Boton onClick={alGuardar} disabled={bloqueado || !valido || renglon.enCamino} className="ml-1">
            Guardar
          </Boton>
        )}
        {!aLaDerecha && indicador}
      </div>
      {renglon.conflicto !== null && !renglon.enCamino && (
        <p role="status" className="text-xs text-amber-800">
          Cambió mientras editabas: ahora hay {renglon.conflicto}
        </p>
      )}
    </div>
  );
};

const Existencias = () => {
  const [filtro, setFiltro] = usePestanaUrl(FILTROS_VALIDOS, 'todos', 'filtro');
  const [busqueda, setBusqueda] = useState('');
  const [productos, setProductos] = useState<ProductoExistencia[]>([]);
  const [renglones, setRenglones] = useState<Record<number, Renglon>>({});
  // Renglones que la persona tocó: siguen a la vista aunque ya no pasen el
  // filtro (p. ej. un agotado al que se le da «+»), hasta cambiar de filtro
  const [fijados, setFijados] = useState<ReadonlySet<number>>(() => new Set());
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const vistaCopia = usarVistaDesdeCopia();

  // Copia al día de los renglones para los guardados en camino (los estados
  // de React se leen hasta el siguiente render)
  const refRenglones = useRef<Record<number, Renglon>>({});
  const refReloj = useRef(0);
  const refUltimaCarga = useRef(0);
  const refClaveToast = useRef(0);

  const mostrarToast = useCallback((mensaje: string, tono: Toast['tono']) => {
    refClaveToast.current += 1;
    setToast({ clave: refClaveToast.current, tono, mensaje });
  }, []);

  /** Todo cambio de renglones pasa por aquí: la ref y el estado quedan iguales */
  const publicar = useCallback((siguientes: Record<number, Renglon>) => {
    refRenglones.current = siguientes;
    setRenglones(siguientes);
  }, []);

  const actualizar = useCallback((id: number, cambios: Partial<Renglon>) => {
    const actual = refRenglones.current[id];
    if (!actual) return;
    publicar({ ...refRenglones.current, [id]: { ...actual, ...cambios } });
  }, [publicar]);

  const fijar = (id: number) => {
    setFijados((previos) => (previos.has(id) ? previos : new Set(previos).add(id)));
  };

  const cargar = useCallback(async () => {
    refReloj.current += 1;
    const marca = refReloj.current;
    refUltimaCarga.current = marca;
    try {
      // Con token: con conexión el service worker siempre trae lo del servidor
      // (sin conexión, la copia de esta persona y la edición queda bloqueada)
      const res = await fetch(`${API_URL}/api/productos?incluir_inactivos=true`, { headers: encabezados() });
      const datos = await leerJson<RespuestaProductos>(res);
      if (!res.ok || !datos?.success || !Array.isArray(datos.productos)) {
        throw new Error(datos?.message || 'No se pudieron cargar las existencias. Intenta de nuevo.');
      }
      // Ya salió otra carga más reciente: esa es la que cuenta
      if (refUltimaCarga.current !== marca) return;

      const lista = datos.productos
        .filter((producto) => producto.activo === true)
        .map((producto) => ({
          id: aNumero(producto.id),
          nombre: aTexto(producto.nombre, 'Producto sin nombre'),
          categoria: aTexto(producto.categoria),
          existencia: aExistencia(producto.stock_online),
        }));

      const previos = refRenglones.current;
      const siguientes: Record<number, Renglon> = {};
      // Lo que se está guardando se conserva aunque el producto ya no venga
      // (p. ej. alguien lo ocultó): así el guardado en camino termina
      Object.entries(previos).forEach(([id, renglon]) => {
        if (renglon.enCamino) siguientes[Number(id)] = renglon;
      });
      lista.forEach((producto) => {
        const previo = previos[producto.id];
        if (previo && (enEdicion(previo) || previo.confirmado > marca)) {
          siguientes[producto.id] = { ...previo, nombre: producto.nombre };
          return;
        }
        siguientes[producto.id] = {
          nombre: producto.nombre,
          servidor: producto.existencia,
          pantalla: String(producto.existencia),
          enCamino: false,
          pendiente: false,
          conflicto: previo?.conflicto === producto.existencia ? previo.conflicto : null,
          confirmado: previo?.confirmado ?? 0,
        };
      });
      publicar(siguientes);
      setProductos(lista.map(({ id, nombre, categoria }) => ({ id, nombre, categoria })));
      setError(null);
    } catch (e) {
      setError(textoError(e));
    } finally {
      setCargando(false);
    }
  }, [publicar]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  // Cada 60 s (y al volver a la pestaña), sin pisar los renglones en edición
  useAutoRefresh(cargar, REFRESCO_MS);

  /** Un guardado a la vez por renglón; los clics que llegan mientras viaja se mandan al volver */
  const guardar = useCallback(async (id: number) => {
    let renglon = refRenglones.current[id];
    if (!renglon || renglon.enCamino) return;
    for (;;) {
      if (!esNumeroValido(renglon.pantalla)) return;
      const existencia = Number(renglon.pantalla);
      const anterior = renglon.servidor;
      if (existencia === anterior) {
        actualizar(id, { pantalla: String(existencia), pendiente: false });
        return;
      }
      actualizar(id, { pantalla: String(existencia), enCamino: true, pendiente: false, conflicto: null });

      let res: Response;
      let datos: RespuestaExistencia | null;
      try {
        res = await fetch(`${API_URL}/api/productos/${id}/existencia`, {
          method: 'PUT',
          headers: encabezados(),
          body: JSON.stringify({ existencia, anterior }),
        });
        datos = await leerJson<RespuestaExistencia>(res);
      } catch (e) {
        // Sin conexión: el número se queda en pantalla con «Guardar» para reintentar
        actualizar(id, { enCamino: false, pendiente: true });
        mostrarToast(textoError(e), 'error');
        return;
      }

      refReloj.current += 1;
      const marca = refReloj.current;

      if (res.status === 409 && datos && datos.existencia_actual !== undefined) {
        const actual = aExistencia(datos.existencia_actual);
        actualizar(id, { servidor: actual, pantalla: String(actual), enCamino: false, pendiente: false, conflicto: actual, confirmado: marca });
        return;
      }
      if (!res.ok || !datos?.success || !datos.producto) {
        actualizar(id, { enCamino: false, pendiente: true, confirmado: marca });
        mostrarToast(datos?.message || 'No se pudo guardar la existencia. Intenta de nuevo.', 'error');
        return;
      }

      const guardada = aExistencia(datos.producto.stock_online);
      actualizar(id, { servidor: guardada, enCamino: false, confirmado: marca });
      renglon = refRenglones.current[id];
      if (!renglon) return;
      // Hubo más «−» o «+» mientras viajaba: se manda lo que hay en pantalla
      // con la existencia que devolvió el servidor (sin 409 contra uno mismo)
      if (!renglon.pendiente && renglon.pantalla !== String(guardada)) continue;
      mostrarToast(`Existencia de ${renglon.nombre}: ${guardada}`, 'exito');
      // Los pendientes de Hoy cuentan agotados y por agotarse: que lo vean ya
      recargarResumenTurno();
      return;
    }
  }, [actualizar, mostrarToast]);

  const sumar = (id: number, paso: 1 | -1) => {
    const renglon = refRenglones.current[id];
    if (!renglon) return;
    const base = esNumeroValido(renglon.pantalla) ? Number(renglon.pantalla) : renglon.servidor;
    const nuevo = Math.min(EXISTENCIA_MAXIMA, Math.max(0, base + paso));
    fijar(id);
    actualizar(id, { pantalla: String(nuevo), pendiente: false, conflicto: null });
    void guardar(id);
  };

  const teclear = (id: number, valor: string) => {
    fijar(id);
    actualizar(id, { pantalla: valor.replace(/\D/g, '').slice(0, 4), pendiente: true, conflicto: null });
  };

  /** Al salir del campo vacío o con el mismo número, vuelve a lo guardado */
  const salir = (id: number) => {
    const renglon = refRenglones.current[id];
    if (!renglon || renglon.enCamino) return;
    if (renglon.pantalla === '' || Number(renglon.pantalla) === renglon.servidor) {
      actualizar(id, { pantalla: String(renglon.servidor), pendiente: false });
    }
  };

  const cambiarFiltro = (nuevo: FiltroExistencia) => {
    setFijados(new Set());
    setFiltro(nuevo);
  };

  const reintentar = () => {
    setCargando(true);
    setError(null);
    void cargar();
  };

  const lista = useMemo(() => {
    const termino = normalizar(busqueda);
    return productos
      .filter((producto) => {
        const renglon = renglones[producto.id];
        if (!renglon) return false;
        if (!fijados.has(producto.id) && !pasaFiltro(renglon.servidor, filtro)) return false;
        return !termino || normalizar(producto.nombre).includes(termino) || normalizar(producto.categoria).includes(termino);
      })
      .sort((a, b) => a.categoria.localeCompare(b.categoria, 'es') || a.nombre.localeCompare(b.nombre, 'es'));
  }, [productos, renglones, fijados, filtro, busqueda]);

  const conteo = useMemo(() => {
    let agotados = 0;
    let porAgotarse = 0;
    productos.forEach((producto) => {
      const existencia = renglones[producto.id]?.servidor;
      if (existencia === undefined) return;
      if (existencia === 0) agotados += 1;
      else if (existencia <= UMBRAL_POR_AGOTARSE) porAgotarse += 1;
    });
    return { agotados, porAgotarse };
  }, [productos, renglones]);

  const vacio = {
    titulo: busqueda
      ? 'No se encontraron productos'
      : filtro === 'agotados'
        ? 'Sin productos agotados'
        : filtro === 'por_agotarse'
          ? 'Sin productos por agotarse'
          : 'Sin productos visibles',
    descripcion: busqueda
      ? 'Prueba con otra búsqueda.'
      : filtro === 'todos'
        ? 'Los productos visibles en la tienda aparecen aquí.'
        : 'Todos los productos visibles tienen existencia suficiente.',
  };

  const propsControl = (id: number) => ({
    alSumar: (paso: 1 | -1) => { if (!vistaCopia) sumar(id, paso); },
    alTeclear: (valor: string) => { if (!vistaCopia) teclear(id, valor); },
    alGuardar: () => { if (!vistaCopia) void guardar(id); },
    alSalir: () => salir(id),
    bloqueado: vistaCopia,
  });

  return (
    <div className="space-y-6">
      {/* Sin existencias cargadas no hay nada que editar: basta el error de abajo */}
      {vistaCopia && !(error && productos.length === 0 && !cargando) && <Aviso tono="aviso">{TEXTO_COPIA}</Aviso>}

      {/* Búsqueda y filtro */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1 lg:max-w-sm">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" aria-hidden="true" />
          <input
            type="text"
            placeholder="Buscar por producto o categoría"
            aria-label="Buscar productos"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="h-9 w-full rounded-lg border border-stone-300 bg-white pl-9 pr-9 text-sm text-stone-900 placeholder:text-stone-400 focus:border-acento focus:outline-none focus:ring-1 focus:ring-acento"
          />
          {busqueda && (
            <button
              type="button"
              onClick={() => setBusqueda('')}
              aria-label="Limpiar búsqueda"
              className="absolute right-1 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-stone-400 hover:text-stone-700"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Segmentado opciones={OPCIONES_FILTRO} valor={filtro} alCambiar={cambiarFiltro} etiqueta="Filtrar por existencia" />
          {!cargando && productos.length > 0 && (
            <p className="text-sm text-stone-500">
              {conteo.agotados} {conteo.agotados === 1 ? 'agotado' : 'agotados'}, {conteo.porAgotarse} por agotarse
            </p>
          )}
        </div>
      </div>

      {error && productos.length === 0 && !cargando ? (
        <Aviso
          tono="error"
          titulo="No se pudieron cargar las existencias"
          accion={<Boton variante="secundario" onClick={reintentar}>Reintentar</Boton>}
        >
          {error}
        </Aviso>
      ) : (
        <div className={clasesTabla.contenedor}>
          {cargando ? (
            <p className="px-4 py-12 text-center text-sm text-stone-500">Cargando existencias…</p>
          ) : lista.length === 0 ? (
            <EstadoVacio icono={Package} titulo={vacio.titulo} descripcion={vacio.descripcion} />
          ) : (
            <>
              {/* Escritorio: tabla */}
              <table className={`${clasesTabla.tabla} hidden md:table`}>
                <thead className={clasesTabla.cabecera}>
                  <tr>
                    <th scope="col" className={clasesTabla.th}>Producto</th>
                    <th scope="col" className={clasesTabla.th}>Categoría</th>
                    <th scope="col" className={clasesTabla.th}>Estado</th>
                    <th scope="col" className={clasesTabla.thNumero}>Existencia</th>
                  </tr>
                </thead>
                <tbody className={clasesTabla.cuerpo}>
                  {lista.map((producto) => {
                    const renglon = renglones[producto.id];
                    return (
                      <tr key={producto.id} className={clasesTabla.fila}>
                        <td className={clasesTabla.tdPrincipal}>{producto.nombre}</td>
                        <td className={`${clasesTabla.td} whitespace-nowrap`}>{producto.categoria}</td>
                        <td className={clasesTabla.td}>
                          <InsigniaExistencia existencia={renglon.servidor} />
                        </td>
                        <td className="px-4 py-2">
                          <ControlExistencia renglon={renglon} aLaDerecha {...propsControl(producto.id)} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {/* Teléfono: renglones apilados, con la existencia siempre a la vista */}
              <ul className="divide-y divide-stone-100 md:hidden">
                {lista.map((producto) => {
                  const renglon = renglones[producto.id];
                  return (
                    <li key={producto.id} className="px-4 py-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-stone-900">{producto.nombre}</p>
                          <p className="text-xs text-stone-500">{producto.categoria}</p>
                        </div>
                        <InsigniaExistencia existencia={renglon.servidor} />
                      </div>
                      <div className="mt-2.5">
                        <ControlExistencia renglon={renglon} {...propsControl(producto.id)} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      )}

      {toast && (
        <Aviso key={toast.clave} flotante tono={toast.tono} autoCerrarMs={3500} alCerrar={() => setToast(null)}>
          {toast.mensaje}
        </Aviso>
      )}
    </div>
  );
};

export default Existencias;
