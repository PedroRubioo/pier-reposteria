import { AlertCircle, Info } from 'lucide-react';
import type { ProductoCatalogo } from '../tipos';
import { moneda } from '../utilidades';
import Campo from './Campo';
import CampoTexto from './CampoTexto';
import ControlesRenglon from './ControlesRenglon';
import Miniatura from './Miniatura';
import SelectorCantidad from './SelectorCantidad';
import { describir } from './estilos';
import { esMesaDePostres } from './formato';
import { LIMITES, centavosDe, leerEntero, precioProducto } from './modelo';
import type { CambiosProducto, ProductoForm } from './modelo';

interface RenglonProductoProps {
  renglon: ProductoForm;
  /** El producto en el catálogo activo; undefined si ya salió del catálogo */
  producto: ProductoCatalogo | undefined;
  posicion: number;
  totalRenglones: number;
  errorDe: (clave: string) => string | undefined;
  onCambio: (cambios: CambiosProducto) => void;
  onMover: (direccion: -1 | 1) => void;
  onQuitar: () => void;
}

const TAMANOS = [
  { valor: 'chico', etiqueta: 'Chico' },
  { valor: 'grande', etiqueta: 'Grande' },
] as const;

// Tarjeta de un producto del catálogo: tamaño (si tiene precio grande),
// cantidad e indicaciones. El precio es el del catálogo y no se edita: lo
// pone el servidor al guardar.
export default function RenglonProducto({
  renglon,
  producto,
  posicion,
  totalRenglones,
  errorDe,
  onCambio,
  onMover,
  onQuitar,
}: RenglonProductoProps) {
  const id = (campo: string) => `campo-${renglon.clave}.${campo}`;
  const error = (campo: string) => errorDe(`${renglon.clave}.${campo}`);

  const nombre = producto?.nombre ?? renglon.guardado?.nombre ?? 'Producto no disponible';
  const categoria = producto?.categoria ?? renglon.guardado?.categoria ?? null;
  const tipoProducto = producto ? (producto.tipo_producto ?? null) : (renglon.guardado?.tipo_producto ?? null);
  const imagen = producto?.imagen_url ?? renglon.guardado?.imagen_url ?? null;
  const precio = precioProducto(renglon, producto);
  const cantidad = leerEntero(renglon.cantidad);
  const subtotal = precio !== null && cantidad !== null ? precio * cantidad : null;

  // Al editar: avisar si el catálogo cambió de precio desde que se capturó
  const precioGuardado =
    renglon.guardado &&
    renglon.guardado.precio_unitario !== null &&
    producto &&
    renglon.guardado.tamano_catalogo === renglon.tamano_catalogo
      ? centavosDe(renglon.guardado.precio_unitario)
      : null;
  const cambioPrecio = precioGuardado !== null && precio !== null && precioGuardado !== precio;

  const mostrarTamano = producto !== undefined && (producto.precio_grande !== null || renglon.tamano_catalogo === 'grande');
  const errorProducto = error('producto');
  const errorTamano = error('tamano_catalogo');

  return (
    <article
      id={`renglon-${renglon.clave}`}
      aria-labelledby={`${renglon.clave}-titulo`}
      className="scroll-mt-6 overflow-hidden rounded-xl border border-l-4 border-stone-200 border-l-stone-300 bg-white"
    >
      {/* En pantallas angostas los botones bajan a otra línea y el nombre queda completo */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 bg-stone-50 px-3 py-2.5 sm:px-4">
        <div className="flex min-w-[11rem] flex-1 items-center gap-2.5">
          <Miniatura url={imagen} tamano="sm" />
          <div className="min-w-0">
            <h3 id={`${renglon.clave}-titulo`} className="line-clamp-2 break-words font-bold leading-snug text-stone-800">
              {nombre}
            </h3>
            {esMesaDePostres(categoria, tipoProducto) ? (
              // Explica por qué apareció la sección "Mesa de postres"
              <span className="mt-0.5 inline-block max-w-full truncate rounded-md bg-stone-100 px-2 py-0.5 align-top text-xs font-medium text-stone-700">
                Mesa de postres
              </span>
            ) : (
              <p className="truncate text-xs text-stone-500">{categoria ?? 'Sin categoría'}</p>
            )}
          </div>
        </div>
        <ControlesRenglon
          clave={renglon.clave}
          etiqueta={nombre}
          puedeSubir={posicion > 0}
          puedeBajar={posicion < totalRenglones - 1}
          onMover={onMover}
          onQuitar={onQuitar}
        />
      </header>

      <div className="grid grid-cols-1 gap-4 p-3 sm:grid-cols-2 sm:p-4">
        {errorProducto && (
          <p
            id={id('producto')}
            tabIndex={-1}
            className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm font-medium text-red-700 outline-none sm:col-span-2"
          >
            <AlertCircle size={16} className="mt-0.5 flex-shrink-0" aria-hidden="true" />
            {errorProducto}
          </p>
        )}
        {!producto && renglon.guardado && renglon.producto_id > 0 && (
          <p className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900 sm:col-span-2">
            <Info size={16} className="mt-0.5 flex-shrink-0" aria-hidden="true" />
            Este producto ya no está en el catálogo. Puede quedarse en la comanda con el mismo tamaño; si lo quitas, ya no
            podrás volver a agregarlo.
          </p>
        )}

        {mostrarTamano && producto && (
          <fieldset
            id={id('tamano_catalogo')}
            tabIndex={-1}
            className="outline-none sm:col-span-2"
            aria-describedby={errorTamano ? `${id('tamano_catalogo')}-error` : undefined}
          >
            <legend className="mb-1.5 text-sm font-semibold text-stone-700">Tamaño</legend>
            <div className="grid max-w-sm grid-cols-2 gap-2">
              {TAMANOS.map((t) => {
                const precioTamano = t.valor === 'chico' ? producto.precio_chico : producto.precio_grande;
                const deshabilitado = precioTamano === null;
                return (
                  <label key={t.valor} className={`relative ${deshabilitado ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}>
                    <input
                      type="radio"
                      name={`tamano-${renglon.clave}`}
                      value={t.valor}
                      checked={renglon.tamano_catalogo === t.valor}
                      disabled={deshabilitado}
                      onChange={() => onCambio({ tamano_catalogo: t.valor })}
                      className="peer sr-only"
                    />
                    <span className="flex min-h-[2.75rem] flex-col justify-center rounded-xl border-2 border-stone-200 bg-white px-3 py-2 text-stone-700 transition-colors peer-checked:border-acento peer-checked:bg-acento/5 peer-checked:text-acento peer-focus-visible:ring-2 peer-focus-visible:ring-acento/40">
                      <span className="text-sm font-semibold">{t.etiqueta}</span>
                      <span className="text-xs tabular-nums">{precioTamano === null ? 'No disponible' : moneda(precioTamano)}</span>
                    </span>
                  </label>
                );
              })}
            </div>
            {errorTamano && (
              <p id={`${id('tamano_catalogo')}-error`} className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-red-600">
                <AlertCircle size={14} className="mt-px flex-shrink-0" aria-hidden="true" />
                {errorTamano}
              </p>
            )}
          </fieldset>
        )}

        <Campo id={id('cantidad')} etiqueta="Cantidad" error={error('cantidad')}>
          <SelectorCantidad
            id={id('cantidad')}
            valor={renglon.cantidad}
            min={1}
            max={LIMITES.piezasPorRenglon}
            onCambio={(v) => onCambio({ cantidad: v })}
            error={error('cantidad')}
            describedBy={describir(id('cantidad'), error('cantidad'), false)}
          />
        </Campo>

        <div>
          <p className="mb-1.5 text-sm font-semibold text-stone-700">Precio de catálogo</p>
          <p className="flex min-h-[2.75rem] items-center rounded-xl border border-dashed border-stone-200 bg-stone-50 px-3.5 text-sm tabular-nums text-stone-700">
            {precio !== null ? `${moneda(precio / 100)} por pieza` : 'Sin precio para este tamaño'}
          </p>
          {cambioPrecio && precioGuardado !== null && (
            <p className="mt-1.5 text-xs text-stone-500">
              Se capturó a {moneda(precioGuardado / 100)}; al guardar se cobra el precio actual del catálogo.
            </p>
          )}
        </div>

        <CampoTexto
          id={id('indicaciones')}
          etiqueta="Indicaciones"
          opcional
          multilinea
          filas={2}
          valor={renglon.indicaciones}
          onCambio={(v) => onCambio({ indicaciones: v })}
          error={error('indicaciones')}
          maximo={LIMITES.indicaciones}
          contador
          placeholder="Ej. Sin nuez, con letrero de felicidades"
          className="sm:col-span-2"
        />
      </div>

      <footer className="flex items-center justify-end gap-2 border-t border-stone-100 px-3 py-2.5 text-sm sm:px-4">
        <span className="text-stone-500">Subtotal</span>
        <span className="font-bold tabular-nums text-stone-800">{subtotal !== null ? moneda(subtotal / 100) : '—'}</span>
      </footer>
    </article>
  );
}
