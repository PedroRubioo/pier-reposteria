import { useEffect, useId, useRef, useState } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { obtenerIdsFavoritos } from '../api/favoritos';
import { descuentoVigente, obtenerPromocionesActivas } from '../api/promociones';
import { aNumero } from '../api/tipos';
import type { Tamano, Temperatura } from '../api/tipos';
import { useRecurso } from '../api/useRecurso';
import { obtenerDetalle, obtenerMisResenas, obtenerMisUtiles } from '../catalogo/api';
import type { DetalleProducto, ProductoDetalleApi, RelacionadoApi } from '../catalogo/api';
import { AvisoParcial } from '../catalogo/AvisoParcial';
import { topeCantidad } from '../catalogo/compra';
import type { InfoCompra } from '../catalogo/compra';
import { BarraCompra, CompraProducto } from '../catalogo/CompraProducto';
import { ESTADO_REGRESO, enlaceCatalogo } from '../catalogo/filtros';
import { GaleriaProducto } from '../catalogo/GaleriaProducto';
import { formatoPromedio, textoOpiniones } from '../catalogo/opiniones';
import { OpinionesProducto } from '../catalogo/OpinionesProducto';
import { Relacionados } from '../catalogo/Relacionados';
import { Acompanantes } from '../componentes/Acompanantes';
import { EncabezadoPagina } from '../componentes/EncabezadoPagina';
import { Esqueleto } from '../componentes/Esqueleto';
import { EstadoError } from '../componentes/EstadoError';
import { Estrellas } from '../componentes/Estrellas';
import { CONTENEDOR } from '../layout/contenedor';
import { Aparecer } from '../movimiento/Aparecer';
import { BOTON_PRIMARIO, PRESIONABLE, TARJETA, TITULO_SECCION } from '../movimiento/clases';
import { useAnchoMinimo } from '../movimiento/useAnchoMinimo';
import { useMovimientoReducido } from '../movimiento/useMovimientoReducido';
import { legible } from '../utilidades/texto';

// Detalle de producto del cliente (Diseno_Panel_Cliente.md §4.3).
// - Cargas independientes: el producto (con categoria_activa y la
//   distribución de opiniones, §5.14), favoritos, promociones, la opinión
//   propia (mis-resenas) y los «Útil» (mis-utiles). Si una parte falla, lo
//   demás se ve y esa parte ofrece «Reintentar».
// - Estados: cargando (esqueleto), no existe («No encontramos este
//   producto»), error («Reintentar») y dado de baja o de una categoría oculta
//   (la ficha en gris, sin botones de compra).
// - Compra con existencias reales, precio del cobro y «Comprar ahora» que
//   solo navega si agregar salió bien. En teléfono y tableta, una barra con
//   precio y «Agregar» cuando los botones principales no están en pantalla.
// - Sin datos inventados: nada de porciones, tiempos de preparación,
//   «Sucursal Principal» ni fotos de stock.
// - Sin conexión y sin copia del detalle (Diseno_PWA.md §3.4): la ficha sale
//   del catálogo guardado con un aviso arriba; las opiniones y los
//   relacionados esperan a la conexión (nada de distribuciones en 0).

const NO_ENCONTRADO: DetalleProducto = { encontrado: false };

const AVISO_DESDE_CATALOGO =
  'Sin conexión: mostramos los datos guardados del catálogo; las opiniones se verán al volver la conexión.';

/** Secciones a las que puede llevar el enlace (#tu-opinion lo usa Mis opiniones) */
const DESTINOS = ['tu-opinion', 'opiniones'];

const CLASE_INSIGNIA = 'absolute left-3 top-3 z-10 rounded-md px-2 py-0.5 text-xs font-semibold';

/** El id de la ruta si es un entero positivo; si no, el producto no existe (sin pedirlo) */
function leerId(texto: string | undefined): number | null {
  if (!texto || !/^\d{1,9}$/.test(texto)) return null;
  const id = Number(texto);
  return id > 0 ? id : null;
}

/** La foto principal primero y la galería sin repetir */
function imagenesDe(producto: ProductoDetalleApi): string[] {
  const urls = [producto.imagen_url, ...(producto.imagenes ?? []).map((imagen) => (typeof imagen === 'string' ? imagen : imagen.url))];
  return [...new Set(urls.filter((url): url is string => typeof url === 'string' && url.trim() !== ''))];
}

/** Una sola insignia sobre la foto: No disponible > Agotado > −N % > Nuevo */
function insigniaDe(disponible: boolean, agotado: boolean, descuento: number | null, esNuevo: boolean): ReactNode {
  if (!disponible) return <span className={`${CLASE_INSIGNIA} bg-gray-900/80 text-white`}>No disponible</span>;
  if (agotado) return <span className={`${CLASE_INSIGNIA} bg-gray-900/80 text-white`}>Agotado</span>;
  if (descuento !== null && descuento > 0) {
    return <span className={`${CLASE_INSIGNIA} bg-pier-dorado text-gray-900`}>−{Math.round(descuento)} %</span>;
  }
  if (esNuevo) return <span className={`${CLASE_INSIGNIA} bg-pier-verde text-white`}>Nuevo</span>;
  return null;
}

export default function DetalleProductoCliente() {
  const { id } = useParams<{ id: string }>();
  const productoId = leerId(id);
  const location = useLocation();
  const { user } = useAuth();
  const escritorio = useAnchoMinimo(1024);
  const reducido = useMovimientoReducido();
  const hashInicial = useRef(location.hash.slice(1));
  const idOpiniones = useId();

  const detalle = useRecurso(
    (signal) => (productoId === null ? Promise.resolve(NO_ENCONTRADO) : obtenerDetalle(productoId, signal)),
    [productoId],
  );
  const favoritos = useRecurso(obtenerIdsFavoritos, []);
  const promociones = useRecurso(obtenerPromocionesActivas, []);
  const misResenas = useRecurso(obtenerMisResenas, []);
  const misUtiles = useRecurso(
    (signal) => (productoId === null ? Promise.resolve<number[]>([]) : obtenerMisUtiles(productoId, signal)),
    [productoId],
  );

  const [tamano, setTamano] = useState<Tamano>('chico');
  const [cantidad, setCantidad] = useState(1);
  const [temperatura, setTemperatura] = useState<Temperatura | null>(null);
  const [agregados, setAgregados] = useState<ReadonlySet<string>>(() => new Set());
  const [favoritoLocal, setFavoritoLocal] = useState<boolean | null>(null);
  const [botones, setBotones] = useState<HTMLDivElement | null>(null);
  const [botonesVisibles, setBotonesVisibles] = useState(true);

  // Los relacionados llegan al azar: al volver a pedir el producto (tras opinar) no cambian.
  // Los del catálogo guardado (sin conexión) no cuentan: no traen relacionados
  const [relacionados, setRelacionados] = useState<{ id: number; lista: RelacionadoApi[] } | null>(null);
  const datos = detalle.datos;
  if (datos?.encontrado && !datos.desdeCatalogo && relacionados?.id !== datos.producto.id) {
    setRelacionados({ id: datos.producto.id, lista: datos.relacionados });
  }

  // La barra inferior aparece cuando «Agregar» y «Comprar ahora» no se ven (sin contar lo que tapa el encabezado)
  useEffect(() => {
    if (!botones) return;
    const observador = new IntersectionObserver(([entrada]) => setBotonesVisibles(entrada.isIntersecting), {
      rootMargin: '-80px 0px 0px 0px',
    });
    observador.observe(botones);
    return () => observador.disconnect();
  }, [botones]);

  // #tu-opinion o #opiniones: se baja a esa sección una vez, cuando el producto ya cargó
  const cargado = datos?.encontrado === true;
  const desplazado = useRef(false);
  useEffect(() => {
    if (!cargado || desplazado.current || !DESTINOS.includes(hashInicial.current)) return;
    const cuadro = requestAnimationFrame(() => {
      desplazado.current = true;
      document.getElementById(hashInicial.current)?.scrollIntoView({ behavior: reducido ? 'auto' : 'smooth', block: 'start' });
    });
    return () => cancelAnimationFrame(cuadro);
  }, [cargado, reducido]);

  const regreso = (
    <Link
      to={enlaceCatalogo()}
      state={ESTADO_REGRESO}
      className={`-ml-2 mb-2 inline-flex h-11 items-center gap-1.5 rounded-xl px-2 text-[14px] font-semibold text-pier-verde-oscuro hover:bg-pier-verde/10 ${PRESIONABLE}`}
    >
      <ArrowLeft size={16} aria-hidden="true" />
      Productos
    </Link>
  );

  if (detalle.error && !datos) {
    return (
      <div className={`${CONTENEDOR} py-6 sm:py-8`}>
        {regreso}
        <EncabezadoPagina titulo="Detalle del producto" />
        <EstadoError titulo="No pudimos cargar este producto" mensaje={detalle.error} onReintentar={detalle.recargar} />
      </div>
    );
  }

  if (!datos) {
    return (
      <div className={`${CONTENEDOR} py-6 sm:py-8`}>
        {regreso}
        <p role="status" className="sr-only">
          Cargando el producto
        </p>
        <div aria-hidden="true" className="grid items-start gap-6 lg:grid-cols-2 lg:gap-10 xl:gap-14">
          <Esqueleto className="aspect-square w-full rounded-2xl" />
          <div>
            <Esqueleto className="h-4 w-40 rounded" />
            <Esqueleto className="mt-3 h-9 w-4/5 rounded-lg sm:h-11" />
            <Esqueleto className="mt-3 h-5 w-48 rounded" />
            <div className="mt-8 space-y-2">
              <Esqueleto className="h-4 w-full rounded" />
              <Esqueleto className="h-4 w-11/12 rounded" />
              <Esqueleto className="h-4 w-3/5 rounded" />
            </div>
            <Esqueleto className="mt-6 h-72 w-full rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!datos.encontrado) {
    return (
      <div className={`${CONTENEDOR} py-6 sm:py-8`}>
        {regreso}
        <EncabezadoPagina
          titulo="No encontramos este producto"
          detalle="Puede que ya no esté en el catálogo o que el enlace esté incompleto."
        />
        <Aparecer alMontar retraso={0.1}>
          <Link to="/cliente/productos" className={BOTON_PRIMARIO}>
            Ver productos
          </Link>
        </Aparecer>
      </div>
    );
  }

  const { producto, resenas, distribucion } = datos;
  const nombre = legible(producto.nombre);
  const disponible = producto.activo && producto.categoria_activa !== false;
  const promos = promociones.datos ?? [];
  const descuento = descuentoVigente(producto.id, promos);
  const info: InfoCompra = {
    id: producto.id,
    nombre,
    imagenUrl: producto.imagen_url,
    precioChico: aNumero(producto.precio_chico) ?? 0,
    precioGrande: aNumero(producto.precio_grande),
    descuento,
    existencias: producto.stock_online,
    opcionTemperatura: producto.opcion_temperatura === true,
    precioFrioChico: aNumero(producto.precio_frio_chico),
    precioFrioGrande: aNumero(producto.precio_frio_grande),
  };
  const agotado = info.existencias <= 0;
  const tamanoElegido: Tamano = info.precioGrande === null ? 'chico' : tamano;
  const cantidadElegida = Math.min(cantidad, topeCantidad(info));
  const favorito = favoritoLocal ?? favoritos.datos?.includes(producto.id) ?? false;
  const promedio = aNumero(producto.rating_promedio) ?? 0;
  const datosTexto = [...new Set([producto.categoria, producto.tipo, producto.sabor].map((texto) => legible(texto)).filter(Boolean))].join(
    ' · ',
  );
  const descripcion = legible(producto.descripcion);
  const ingredientes = (producto.ingredientes ?? []).map((ingrediente) => legible(ingrediente)).filter(Boolean);
  const conBarra = !escritorio && disponible && !agotado;

  const marcarAgregado = (agregado: string) =>
    setAgregados((previos) => (previos.has(agregado) ? previos : new Set([...previos, agregado])));

  const irAOpiniones = (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    document.getElementById('opiniones')?.scrollIntoView({ behavior: reducido ? 'auto' : 'smooth', block: 'start' });
  };

  const resumen =
    producto.reviews > 0 ? (
      <a
        href="#opiniones"
        onClick={irAOpiniones}
        aria-label={`${formatoPromedio(promedio)} de 5, ${textoOpiniones(producto.reviews)}. Ver opiniones`}
        className={`group -mx-1 inline-flex min-h-11 items-center gap-2 rounded-lg px-1 ${PRESIONABLE}`}
      >
        <Estrellas valor={promedio} tamano={16} animar />
        <span aria-hidden="true" className="tabular-nums group-hover:underline">
          <span className="font-semibold text-gray-900">{formatoPromedio(promedio)}</span> · {textoOpiniones(producto.reviews)}
        </span>
      </a>
    ) : (
      'Sin opiniones todavía'
    );

  return (
    <div className={`${CONTENEDOR} py-6 sm:py-8`}>
      {regreso}

      {datos.desdeCatalogo && <AvisoParcial className="mb-5" texto={AVISO_DESDE_CATALOGO} onReintentar={detalle.recargar} />}

      <div className="grid items-start gap-6 lg:grid-cols-2 lg:gap-10 xl:gap-14">
        <Aparecer alMontar className="lg:sticky lg:top-24">
          <GaleriaProducto
            imagenes={imagenesDe(producto)}
            nombre={nombre}
            apagada={!disponible}
            insignia={insigniaDe(disponible, agotado, descuento, producto.es_nuevo)}
          />
        </Aparecer>

        <div className="min-w-0">
          <div className={disponible ? undefined : 'grayscale'}>
            {datosTexto && (
              <Aparecer alMontar>
                <p className="mb-1 text-[14px] text-gray-600">{datosTexto}</p>
              </Aparecer>
            )}
            <EncabezadoPagina titulo={nombre} detalle={resumen} />
            {descripcion && (
              <Aparecer alMontar retraso={0.1}>
                <p className="-mt-2 whitespace-pre-line break-words text-[15px] leading-relaxed text-gray-700 sm:-mt-4">
                  {descripcion}
                </p>
              </Aparecer>
            )}
          </div>

          {(promociones.error || favoritos.error) && (
            <div className="mt-5 space-y-2">
              {promociones.error && (
                <AvisoParcial
                  texto="No pudimos revisar las promociones de hoy: si este producto tiene descuento, lo verás en tu carrito."
                  onReintentar={promociones.recargar}
                />
              )}
              {favoritos.error && <AvisoParcial texto="No pudimos revisar tus favoritos." onReintentar={favoritos.recargar} />}
            </div>
          )}

          <Aparecer alMontar retraso={0.14} className="mt-6">
            {disponible ? (
              <CompraProducto
                info={info}
                tamano={tamanoElegido}
                onTamano={setTamano}
                temperatura={temperatura}
                onTemperatura={setTemperatura}
                cantidad={cantidadElegida}
                onCantidad={setCantidad}
                agregados={agregados}
                onAgregado={marcarAgregado}
                favorito={favorito}
                onFavorito={setFavoritoLocal}
                refBotones={setBotones}
              />
            ) : (
              <div className={`${TARJETA} p-5`}>
                <p className="text-[17px] font-semibold text-gray-900">Este producto ya no está disponible</p>
                <p className="mt-1 text-[15px] text-gray-600">Ya no se vende en línea. En el catálogo está lo que hay hoy.</p>
                <Link to="/cliente/productos" className={`${BOTON_PRIMARIO} mt-4`}>
                  Ver productos
                </Link>
              </div>
            )}
          </Aparecer>

          {ingredientes.length > 0 && (
            <Aparecer className="mt-8">
              <h2 className={TITULO_SECCION}>Ingredientes</h2>
              <p className="mt-2 text-[15px] text-gray-700">{ingredientes.join(', ')}</p>
            </Aparecer>
          )}
        </div>
      </div>

      <div className="mt-12 space-y-12 sm:mt-16 sm:space-y-16">
        {disponible && <Acompanantes variante="detalle" productoId={producto.id} nombre={nombre} />}
        {datos.desdeCatalogo ? (
          // Sin el detalle no hay distribución ni lista: la sección dice que esperan a la conexión
          <section id="opiniones" aria-labelledby={idOpiniones} className="scroll-mt-24">
            <Aparecer>
              <h2 id={idOpiniones} className={TITULO_SECCION}>
                Opiniones
              </h2>
              <p className="mt-3 text-[15px] text-gray-600">
                Sin conexión: las opiniones de este producto se verán al volver la conexión.
              </p>
            </Aparecer>
          </section>
        ) : (
          <OpinionesProducto
            productoId={producto.id}
            nombre={nombre}
            promedio={promedio}
            total={producto.reviews}
            distribucion={distribucion}
            recientes={resenas}
            misResenas={misResenas}
            misUtiles={misUtiles}
            usuarioId={typeof user?.id === 'number' ? user.id : null}
            formularioInicial={hashInicial.current === 'tu-opinion'}
            onGuardada={detalle.recargar}
          />
        )}
        <Relacionados
          productos={relacionados?.id === producto.id ? relacionados.lista : datos.relacionados}
          promos={promos}
          categoria={legible(producto.categoria)}
        />
      </div>

      {conBarra && (
        <>
          {/* Lugar para que la barra no tape lo último de la página */}
          <div aria-hidden="true" className="h-20" />
          <BarraCompra
            info={info}
            tamano={tamanoElegido}
            temperatura={temperatura}
            cantidad={cantidadElegida}
            visible={!botonesVisibles}
            onAgregado={marcarAgregado}
          />
        </>
      )}
    </div>
  );
}
