import { Link } from 'react-router-dom';
import { BotonAgregar, BotonAvisame } from '../componentes/BotonAgregar';
import { Esqueleto } from '../componentes/Esqueleto';
import { FotoProducto } from '../componentes/FotoProducto';
import { Precio } from '../componentes/Precio';
import { ElementoAnimado, ListaAnimada } from '../movimiento/ListaAnimada';
import { TARJETA } from '../movimiento/clases';
import { BloqueLado } from './BloqueLado';
import type { DatosRenglon } from './useDatosInicio';

// Renglón de producto del Inicio (§3.3), el de «Para hoy» y de los lados:
// 64 px de alto con la foto de 56, el nombre en un renglón (todo el renglón
// enlaza al producto: patrón de enlace estirado), una segunda línea con el
// precio y un dato del bloque (si no cabe se corta el dato, nunca el precio)
// y «Agregar» compacto (o «Avísame» si está agotado). Se aclara con el
// cursor. En las columnas laterales (240-440 px) el botón es solo el ícono:
// con «Agregar» escrito, al nombre le quedarían unos 50 px a 1366.

/** compacto: «Agregar» h-9 (teléfono y tableta) · icono: círculo de 44 px (columnas laterales) */
export type BotonRenglon = 'compacto' | 'icono';

export function RenglonProducto({ renglon, boton = 'compacto' }: { renglon: DatosRenglon; boton?: BotonRenglon }) {
  const { id, nombre, imagenUrl, precio, descuento, desde, dato, insignia, tamano, agotado } = renglon;
  return (
    <div className="group relative flex h-16 items-center gap-3 rounded-xl pl-1 pr-2 transition-colors duration-150 hover:bg-pier-arena/60">
      <FotoProducto
        url={imagenUrl}
        nombre={nombre}
        tamanos="56px"
        compacta
        className={`h-14 w-14 shrink-0 rounded-xl ${agotado ? 'opacity-70' : ''}`}
      />
      <div className="min-w-0 flex-1">
        <p className="flex min-w-0 items-center gap-1.5">
          {insignia && (
            <span className="shrink-0 rounded-md bg-pier-dorado px-1.5 text-xs font-semibold leading-5 text-gray-900">
              {insignia}
            </span>
          )}
          <Link
            to={`/cliente/producto/${id}`}
            className="min-w-0 truncate text-[15px] font-semibold leading-5 text-gray-900 after:absolute after:inset-0 after:rounded-xl after:content-[''] hover:text-pier-verde-oscuro focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-pier-verde/70"
          >
            {nombre}
          </Link>
        </p>
        <p className="mt-0.5 flex min-w-0 items-baseline gap-1.5 text-[13px] leading-5 text-gray-600">
          <span className="shrink-0">
            <Precio precio={precio} descuento={descuento} desde={desde} tamano="sm" />
          </span>
          {agotado ? (
            <span className="truncate">· Agotado</span>
          ) : (
            dato && <span className="min-w-0 truncate">· {dato}</span>
          )}
        </p>
      </div>
      <div className="relative z-10 shrink-0">
        {agotado ? (
          <BotonAvisame productoId={id} nombre={nombre} variante={boton} />
        ) : (
          <BotonAgregar productoId={id} nombre={nombre} imagenUrl={imagenUrl} tamano={tamano} variante={boton} />
        )}
      </div>
    </div>
  );
}

/** Renglones en una tarjeta blanca, separados 8 px; entran escalonados (solo los primeros 8) */
export function ListaRenglones({
  renglones,
  boton = 'compacto',
  className = '',
}: {
  renglones: readonly DatosRenglon[];
  boton?: BotonRenglon;
  className?: string;
}) {
  return (
    <div className={`overflow-hidden ${TARJETA} ${className}`}>
      <ListaAnimada como="ul" className="space-y-2">
        {renglones.map((renglon, i) => (
          <ElementoAnimado key={renglon.id} indice={i}>
            <RenglonProducto renglon={renglon} boton={boton} />
          </ElementoAnimado>
        ))}
      </ListaAnimada>
    </div>
  );
}

/** La silueta de los renglones mientras cargan (mismo alto: nada brinca al llegar). Sin tarjeta, dentro de otra */
export function EsqueletoRenglones({
  cantidad,
  tarjeta = true,
  boton = 'compacto',
}: {
  cantidad: number;
  tarjeta?: boolean;
  boton?: BotonRenglon;
}) {
  return (
    <div aria-hidden="true" className={`space-y-2 overflow-hidden ${tarjeta ? TARJETA : ''}`}>
      {Array.from({ length: cantidad }, (_, i) => (
        <div key={i} className="flex h-16 items-center gap-3 pl-1 pr-2">
          <Esqueleto className="h-14 w-14 shrink-0 !rounded-xl" />
          <div className="min-w-0 flex-1 space-y-2">
            <Esqueleto className="h-3.5 w-3/4" />
            <Esqueleto className="h-3 w-1/2" />
          </div>
          {boton === 'icono' ? (
            <Esqueleto className="h-11 w-11 shrink-0 !rounded-full" />
          ) : (
            <Esqueleto className="h-9 w-20 shrink-0 !rounded-xl" />
          )}
        </div>
      ))}
    </div>
  );
}

interface PropsBloqueRenglones {
  titulo: string;
  accion?: { texto: string; a: string };
  renglones: readonly DatosRenglon[];
  /** Cuántos pinta con este ancho; 0 = el bloque no va aquí */
  limite: number;
  /** Aún no responde su petición */
  cargando: boolean;
  /** Segundos antes de entrar (cascada dentro de la columna) */
  retraso?: number;
}

/**
 * Un bloque lateral de renglones (Lo más pedido, Pide de nuevo, Tus
 * favoritos, Te podría gustar): esqueleto del mismo alto mientras carga;
 * vacío o con error no se pinta (§3.1).
 */
export function BloqueRenglones({ titulo, accion, renglones, limite, cargando, retraso }: PropsBloqueRenglones) {
  if (limite <= 0) return null;
  if (cargando) {
    return (
      <BloqueLado titulo={titulo} retraso={retraso}>
        <EsqueletoRenglones cantidad={limite} boton="icono" />
      </BloqueLado>
    );
  }
  const visibles = renglones.slice(0, limite);
  if (visibles.length === 0) return null;
  return (
    <BloqueLado titulo={titulo} accion={accion} retraso={retraso}>
      <ListaRenglones renglones={visibles} boton="icono" />
    </BloqueLado>
  );
}
