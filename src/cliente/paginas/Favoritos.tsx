import { useMemo, useState } from 'react';
import { guardarFavorito } from '../api/favoritos';
import { mensajeError, pedirApi } from '../api/http';
import { descuentoVigente, obtenerPromocionesActivas } from '../api/promociones';
import { aProductoTarjeta } from '../api/tipos';
import type { FavoritoApi, ProductoTarjeta } from '../api/tipos';
import { useRecurso } from '../api/useRecurso';
import { AvisoParcial } from '../catalogo/AvisoParcial';
import { useAvisos } from '../componentes/Avisos';
import { EncabezadoPagina } from '../componentes/EncabezadoPagina';
import { Esqueleto } from '../componentes/Esqueleto';
import { EstadoError } from '../componentes/EstadoError';
import { EstadoVacio } from '../componentes/EstadoVacio';
import { SugerenciasCompactas } from '../componentes/SugerenciasCompactas';
import { TarjetaProducto } from '../componentes/TarjetaProducto';
import { CONTENEDOR } from '../layout/contenedor';
import { TARJETA } from '../movimiento/clases';
import { ElementoAnimado, ListaAnimada } from '../movimiento/ListaAnimada';
import { NumeroAnimado } from '../movimiento/NumeroAnimado';
import { legible } from '../utilidades/texto';

// Favoritos del cliente (Diseno_Panel_Cliente.md §4.9). La rejilla es la del
// catálogo (TarjetaProducto: «Desde» solo con tamaño grande, media estrella,
// «Avísame» si está agotado y toda la tarjeta abre el producto). Quitar con
// el corazón deja «Deshacer»; la página conserva el orden que pintó, así la
// tarjeta vuelve a su lugar aunque el servidor la liste primero la próxima
// vez (favoritosRoutes.js ordena por fecha de guardado).

/** Mismas columnas que el atributo sizes de TarjetaProducto */
const REJILLA = 'grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:gap-5 xl:grid-cols-4 min-[1800px]:grid-cols-5';

async function cargarFavoritos(signal: AbortSignal): Promise<FavoritoApi[]> {
  const { favoritos } = await pedirApi<{ success: true; favoritos: FavoritoApi[] }>('/api/favoritos', { signal });
  return favoritos;
}

function EsqueletoRejilla() {
  return (
    <div aria-busy="true">
      <p className="sr-only">Cargando tus favoritos</p>
      <ul className={REJILLA}>
        {Array.from({ length: 8 }, (_, i) => (
          <li key={i} className={`${TARJETA} overflow-hidden`}>
            <Esqueleto className="aspect-square w-full" />
            <div className="space-y-2 p-3 sm:p-4">
              <Esqueleto className="h-3 w-1/2 rounded" />
              <Esqueleto className="h-4 w-4/5 rounded" />
              <Esqueleto className="h-3 w-2/5 rounded" />
              <div className="flex items-end justify-between pt-2">
                <Esqueleto className="h-5 w-16 rounded" />
                <Esqueleto className="h-11 w-11 rounded-xl" />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

const Favoritos = () => {
  const { avisar } = useAvisos();
  const { datos: filas, error, cargando, recargar } = useRecurso(cargarFavoritos, []);
  // El precio es el del carrito (con la promoción vigente). Si las promociones
  // fallan, la página sigue con el precio completo y un aviso con «Reintentar»
  const promociones = useRecurso(obtenerPromocionesActivas, []);
  // Las tarjetas esperan la primera respuesta de las promociones para no
  // cambiar de precio al llegar; «Reintentar» ya no regresa al esqueleto
  const [promocionesResueltas, setPromocionesResueltas] = useState(false);
  if (!promocionesResueltas && !promociones.cargando) setPromocionesResueltas(true);
  const datos = useMemo(
    () =>
      filas && promocionesResueltas
        ? filas.map((fila) => aProductoTarjeta(fila, descuentoVigente(fila.id, promociones.datos ?? [])))
        : null,
    [filas, promocionesResueltas, promociones.datos],
  );
  const esperando = datos === null && (cargando || filas !== null);
  // Quitados en esta visita: se filtran de la lista que llegó (no se reordena)
  const [quitados, setQuitados] = useState<ReadonlySet<number>>(() => new Set());

  const visibles = (datos ?? []).filter((producto) => !quitados.has(producto.id));
  const conPromocion = visibles.filter((producto) => producto.descuento !== null && producto.descuento > 0).length;
  const agotados = visibles.filter((producto) => producto.stock_online <= 0).length;

  const ocultar = (id: number) => setQuitados((previo) => new Set(previo).add(id));
  const mostrar = (id: number) =>
    setQuitados((previo) => {
      const siguiente = new Set(previo);
      siguiente.delete(id);
      return siguiente;
    });

  const deshacer = async (producto: ProductoTarjeta) => {
    mostrar(producto.id);
    try {
      await guardarFavorito(producto.id);
    } catch (falla) {
      ocultar(producto.id);
      avisar(`No pudimos volver a guardar "${legible(producto.nombre)}". ${mensajeError(falla)}`, 'error');
    }
  };

  // El corazón es optimista: avisa false al tocarlo y true si el servidor falló
  const alCambiarFavorito = (producto: ProductoTarjeta, activo: boolean) => {
    if (activo) {
      mostrar(producto.id);
      return;
    }
    ocultar(producto.id);
    avisar(`Quitamos "${legible(producto.nombre)}" de favoritos`, 'info', {
      accion: { texto: 'Deshacer', alPulsar: () => void deshacer(producto) },
    });
  };

  const detalle =
    esperando ? (
      <Esqueleto className="h-[22px] w-56 rounded" />
    ) : visibles.length > 0 ? (
      <span>
        <NumeroAnimado valor={visibles.length} /> {visibles.length === 1 ? 'guardado' : 'guardados'}
        {conPromocion > 0 && (
          <>
            {' · '}
            <NumeroAnimado valor={conPromocion} /> con promoción hoy
          </>
        )}
        {agotados > 0 && (
          <>
            {' · '}
            <NumeroAnimado valor={agotados} /> {agotados === 1 ? 'agotado' : 'agotados'}
          </>
        )}
      </span>
    ) : undefined;

  let contenido;
  if (esperando) {
    contenido = <EsqueletoRejilla />;
  } else if (datos === null) {
    contenido = (
      <EstadoError
        titulo="No pudimos cargar tus favoritos"
        mensaje={error ?? 'Revisa tu conexión y vuelve a intentarlo.'}
        onReintentar={recargar}
      />
    );
  } else if (visibles.length === 0) {
    contenido = (
      <EstadoVacio
        titulo="Aún no guardas favoritos."
        texto="Toca el corazón de un producto para tenerlo aquí."
        accion={{ texto: 'Ver productos', a: '/cliente/productos' }}
      >
        <SugerenciasCompactas />
      </EstadoVacio>
    );
  } else {
    contenido = (
      <>
        {promociones.error && !promociones.datos && (
          <AvisoParcial
            className="mb-3"
            texto="No pudimos revisar las promociones de hoy: si un producto tiene descuento, lo verás en tu carrito."
            onReintentar={promociones.recargar}
          />
        )}
        <ListaAnimada como="ul" className={REJILLA}>
          {visibles.map((producto, indice) => (
            <ElementoAnimado key={producto.id} indice={indice} layout={visibles.length <= 30}>
              <TarjetaProducto producto={producto} favorito onFavorito={(activo) => alCambiarFavorito(producto, activo)} />
            </ElementoAnimado>
          ))}
        </ListaAnimada>
      </>
    );
  }

  return (
    <div className={`${CONTENEDOR} py-6 sm:py-8`}>
      <EncabezadoPagina titulo="Favoritos" detalle={detalle} />
      {contenido}
    </div>
  );
};

export default Favoritos;
