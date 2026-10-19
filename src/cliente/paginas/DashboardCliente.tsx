import { useMemo } from 'react';
import type { ReactNode } from 'react';
import { Esqueleto } from '../componentes/Esqueleto';
import FeedInicio from '../feed/FeedInicio';
import { BloqueCategorias } from '../inicio/BloqueCategorias';
import { BloqueFavoritos } from '../inicio/BloqueFavoritos';
import { BloqueMasPedido } from '../inicio/BloqueMasPedido';
import { BloqueOpiniones } from '../inicio/BloqueOpiniones';
import { BloquePideDeNuevo } from '../inicio/BloquePideDeNuevo';
import { BloquePromociones, EsqueletoPromociones } from '../inicio/BloquePromociones';
import { BloqueSucursales } from '../inicio/BloqueSucursales';
import { BloqueTePodriaGustar } from '../inicio/BloqueTePodriaGustar';
import { ParaHoy } from '../inicio/ParaHoy';
import type { FuenteParaHoy } from '../inicio/ParaHoy';
import { EsqueletoRenglones } from '../inicio/RenglonProducto';
import { Saludo } from '../inicio/Saludo';
import { TarjetaEstado } from '../inicio/TarjetaEstado';
import { pedidosPorUrgencia } from '../inicio/pedidos';
import { useDatosInicio } from '../inicio/useDatosInicio';
import type { Disposicion } from '../inicio/useDatosInicio';
import { CONTENEDOR } from '../layout/contenedor';
import { Aparecer } from '../movimiento/Aparecer';
import { useAnchoMinimo } from '../movimiento/useAnchoMinimo';

// Inicio del cliente (Diseno_Panel_Cliente.md §3). Todo sale de endpoints
// que ya existen y cada petición se hace una sola vez (useDatosInicio).
// - Teléfono y tableta: saludo, tarjeta de estado (alto fijo), «Para hoy»
//   (alto fijo, con pestañas), categorías y el feed. La primera pantalla ya
//   trae algo que se puede agregar y nada brinca al llegar los datos.
// - 1024-1279: el feed al centro y una columna a la derecha.
// - Desde 1280: tres columnas; los lados se quedan a la vista (sticky, con
//   su propio scroll) mientras se recorre el feed, que nunca pasa de 680 px.
// Cada bloque va en un solo lado según el ancho (no se duplica en el DOM ni
// se pide dos veces) y ninguna columna lateral se queda vacía: si la
// derecha se queda sin bloques, Sucursales pasa a ella.

const REJILLA: Record<Disposicion, string> = {
  una: '',
  dos: 'grid grid-cols-[minmax(0,1fr)_300px] items-start gap-8',
  tres:
    'grid grid-cols-[240px_minmax(0,1fr)_288px] items-start gap-6 2xl:grid-cols-[264px_minmax(0,680px)_336px] 2xl:justify-center 2xl:gap-8 min-[1800px]:grid-cols-[320px_680px_440px] min-[1800px]:gap-10',
};

/**
 * Columna lateral fija con su propio scroll. El margen negativo con el mismo
 * relleno deja ver los bordes y sombras de las tarjetas (el scroll los recortaría)
 */
const LADO =
  'sticky top-24 -mx-2 max-h-[calc(100dvh-7rem)] space-y-6 overflow-y-auto overscroll-contain px-2 pb-3 pt-1 [scrollbar-width:thin]';

/** Silueta de un bloque lateral (título y contenido) mientras la columna espera sus datos */
function EsqueletoBloque({ children }: { children: ReactNode }) {
  return (
    <div aria-hidden="true">
      <Esqueleto className="mb-3 h-4 w-36" />
      {children}
    </div>
  );
}

export default function DashboardCliente() {
  const datos = useDatosInicio();
  const { plan, renglones, primerCorte, ladosListos } = datos;
  const desde1800 = useAnchoMinimo(1800);
  const una = plan.disposicion === 'una';
  const dos = plan.disposicion === 'dos';
  const tres = plan.disposicion === 'tres';

  const pedidosEnCurso = useMemo(() => pedidosPorUrgencia(datos.pedidos.datos ?? []), [datos.pedidos.datos]);
  const estadoPedidos = {
    pedidos: pedidosEnCurso,
    cargando: datos.pedidos.cargando,
    // Si la petición falló no se sabe si hay pedido: se muestra la tienda y se reintenta en el siguiente ciclo
    sinRespuesta: datos.pedidos.datos === null && datos.pedidos.error !== null,
  };

  const fuentesParaHoy: FuenteParaHoy[] = [
    { valor: 'promociones', texto: 'Promociones', renglones: renglones.promociones, resuelta: !datos.promociones.cargando },
    { valor: 'masPedido', texto: 'Lo más pedido', renglones: renglones.masPedido, resuelta: !datos.masPedido.cargando },
    { valor: 'pideDeNuevo', texto: 'Pide de nuevo', renglones: renglones.pideDeNuevo, resuelta: !datos.pideDeNuevo.cargando },
    {
      valor: 'tePodriaGustar',
      texto: 'Te podría gustar',
      renglones: renglones.tePodriaGustar,
      resuelta: !datos.tePodriaGustar.cargando,
    },
  ];

  const promociones = (retraso: number, rejilla: boolean) => (
    <BloquePromociones
      renglones={renglones.promociones}
      limite={plan.limites.promociones}
      cargando={datos.promociones.cargando}
      rejilla={rejilla}
      retraso={retraso}
    />
  );
  const tePodriaGustar = (retraso: number) => (
    <BloqueTePodriaGustar
      renglones={renglones.tePodriaGustar}
      limite={plan.limites.tePodriaGustar}
      cargando={datos.tePodriaGustar.cargando}
      retraso={retraso}
    />
  );
  const pideDeNuevo = (retraso: number) => (
    <BloquePideDeNuevo
      renglones={renglones.pideDeNuevo}
      limite={plan.limites.pideDeNuevo}
      cargando={datos.pideDeNuevo.cargando}
      retraso={retraso}
    />
  );

  return (
    <div className={`${CONTENEDOR} py-6 sm:py-8`}>
      <div className={REJILLA[plan.disposicion]}>
        {tres && (
          <aside key="izquierda" aria-label="Tu pedido y la tienda" className={LADO}>
            <TarjetaEstado variante="lado" {...estadoPedidos} />
            {ladosListos ? (
              <>
                {pideDeNuevo(0.05)}
                <BloqueCategorias
                  variante="lado"
                  categorias={datos.categorias.datos}
                  cargando={datos.categorias.cargando}
                  retraso={0.1}
                />
                {!plan.sucursalesALaDerecha && <BloqueSucursales retraso={0.15} />}
              </>
            ) : (
              <EsqueletoBloque>
                <EsqueletoRenglones cantidad={plan.limites.pideDeNuevo} boton="icono" />
              </EsqueletoBloque>
            )}
          </aside>
        )}

        {/* El centro conserva su lugar en el árbol con cualquier ancho: girar una tableta no reinicia el feed */}
        <div key="centro" className={una ? 'mx-auto w-full max-w-2xl' : 'min-w-0'}>
          <Saludo
            pedido={pedidosEnCurso[0] ?? null}
            cargandoPedido={datos.pedidos.cargando}
            totalPromociones={renglones.promociones.length}
          />
          {una && (
            <Aparecer alMontar retraso={0.1} className="mt-4">
              <TarjetaEstado variante="telefono" {...estadoPedidos} />
            </Aparecer>
          )}
          {una && (
            <Aparecer alMontar retraso={0.15} className="mt-6">
              <ParaHoy fuentes={fuentesParaHoy} limite={plan.paraHoy} primerCorte={primerCorte} />
            </Aparecer>
          )}
          {(una || dos) && (
            <Aparecer alMontar retraso={una ? 0.2 : 0.1} className={una ? 'mt-5' : 'mt-4'}>
              <BloqueCategorias variante="fila" categorias={datos.categorias.datos} cargando={datos.categorias.cargando} />
            </Aparecer>
          )}
          <FeedInicio excluirIds={datos.excluirIds} descuentos={datos.descuentos} />
        </div>

        {dos && (
          <aside key="derecha" aria-label="Tu pedido y productos para hoy" className={LADO}>
            <TarjetaEstado variante="lado" {...estadoPedidos} />
            {ladosListos ? (
              <>
                {promociones(0.05, false)}
                {tePodriaGustar(0.05)}
                {pideDeNuevo(0.1)}
                <BloqueSucursales retraso={0.15} />
              </>
            ) : (
              <EsqueletoBloque>
                <EsqueletoRenglones cantidad={3} boton="icono" />
              </EsqueletoBloque>
            )}
          </aside>
        )}

        {tres && (
          <aside key="derecha" aria-label="Productos para hoy y opiniones" className={LADO}>
            {ladosListos ? (
              <>
                {promociones(0, desde1800)}
                <BloqueMasPedido
                  renglones={renglones.masPedido}
                  limite={plan.limites.masPedido}
                  cargando={datos.masPedido.cargando}
                  retraso={0.05}
                />
                <BloqueFavoritos
                  renglones={renglones.favoritos}
                  limite={plan.limites.favoritos}
                  cargando={datos.favoritos.cargando}
                  retraso={0.1}
                />
                {tePodriaGustar(0.15)}
                <BloqueOpiniones
                  opiniones={datos.opiniones.datos ?? []}
                  limite={plan.limites.opiniones}
                  cargando={datos.opiniones.cargando}
                  retraso={0.2}
                />
                {plan.sucursalesALaDerecha && <BloqueSucursales retraso={0.05} />}
              </>
            ) : (
              <>
                {/* Mientras cargan: las siluetas de Promociones y de Lo más pedido */}
                <EsqueletoBloque>
                  <EsqueletoPromociones cantidad={desde1800 ? 2 : 1} rejilla={desde1800} />
                </EsqueletoBloque>
                <EsqueletoBloque>
                  <EsqueletoRenglones cantidad={plan.limites.masPedido} boton="icono" />
                </EsqueletoBloque>
              </>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
