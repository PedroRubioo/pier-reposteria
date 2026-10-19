import { useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { useBloque, useContenidoSitio } from '../../sitio/ContenidoSitioProvider';
import { Segmentado } from '../componentes/Segmentado';
import { ElementoAnimado } from '../movimiento/ListaAnimada';
import { TARJETA, TITULO_SECCION } from '../movimiento/clases';
import { CURVA, DURACION } from '../movimiento/tokens';
import { EsqueletoRenglones, RenglonProducto } from './RenglonProducto';
import type { BloqueProductos, DatosRenglon } from './useDatosInicio';
import { sucursalesHoy, useAhora } from './tienda';

// «Para hoy» (§3.2 y §3.3), solo en teléfono y tableta: una franja de alto
// FIJO (260 px) con pestañas (Promociones · Lo más pedido · Pide de nuevo ·
// Te podría gustar; solo las que tienen datos) y un panel de 208 px con
// hasta 3 renglones (6 desde 640 px, en dos columnas). La pestaña elegida se
// fija cuando responden las cuatro peticiones o a los 1.5 s (la primera con
// datos) y ya no cambia sola si la persona tocó otra. Al cambiar, el panel
// que sale se va hacia un lado y el nuevo llega del otro, con sus renglones
// escalonados. Nada cambia de alto: la primera pantalla no brinca. Si las
// pestañas no caben, se desvanecen a la derecha mientras haya más que ver.

export interface FuenteParaHoy {
  valor: Exclude<BloqueProductos, 'favoritos'>;
  texto: string;
  renglones: readonly DatosRenglon[];
  /** Ya respondió (con datos, vacía o con error) */
  resuelta: boolean;
}

interface Props {
  /** En el orden de las pestañas */
  fuentes: readonly FuenteParaHoy[];
  /** Renglones por pestaña (3; 6 desde 640 px, en dos columnas) */
  limite: number;
  primerCorte: boolean;
}

const VARIANTES = {
  entra: (direccion: number) => ({ opacity: 0, x: direccion * 16 }),
  centro: { opacity: 1, x: 0, transition: { duration: DURACION.media, ease: CURVA.entrada } },
  sale: (direccion: number) => ({ opacity: 0, x: direccion * -16, transition: { duration: DURACION.toque, ease: CURVA.salida } }),
};

/** Desvanecido del borde derecho de las pestañas: indica que hay más deslizando */
const DESVANECIDO = '[mask-image:linear-gradient(to_left,transparent,black_2.5rem)]';

/**
 * Envuelve al Segmentado (su primer hijo es la fila que se desliza): mide si
 * quedan pestañas ocultas a la derecha y trae a la vista la elegida, de
 * golpe (sin desplazamiento animado).
 */
function PestanasDeslizables({ valor, opciones, children }: { valor: string; opciones: string; children: ReactNode }) {
  const caja = useRef<HTMLDivElement>(null);
  const [hayMas, setHayMas] = useState(false);

  useEffect(() => {
    const fila = caja.current?.firstElementChild;
    if (!(fila instanceof HTMLElement)) return;
    const medir = () => setHayMas(fila.scrollLeft + fila.clientWidth < fila.scrollWidth - 2);
    medir();
    fila.addEventListener('scroll', medir, { passive: true });
    const observador = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(medir);
    observador?.observe(fila);
    return () => {
      fila.removeEventListener('scroll', medir);
      observador?.disconnect();
    };
  }, [opciones]);

  useEffect(() => {
    const fila = caja.current?.firstElementChild;
    const activa = fila?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!(fila instanceof HTMLElement) || !activa) return;
    const borde = fila.getBoundingClientRect();
    const pestana = activa.getBoundingClientRect();
    if (pestana.left < borde.left) fila.scrollLeft -= borde.left - pestana.left + 8;
    else if (pestana.right > borde.right) fila.scrollLeft += pestana.right - borde.right + 8;
  }, [valor, opciones]);

  return (
    <div ref={caja} className={`flex min-w-0 justify-end ${hayMas ? DESVANECIDO : ''}`}>
      {children}
    </div>
  );
}

function SinProductos() {
  const bloque = useBloque('contacto.horarios');
  const { cargando } = useContenidoSitio();
  const ahora = useAhora();
  return (
    <div className="flex h-full flex-col justify-center px-5">
      <p className="text-[15px] font-semibold text-gray-900">Hoy no hay productos para pedir en línea</p>
      {!cargando && (
        <ul className="mt-2 space-y-1 text-[13px] text-gray-700">
          {sucursalesHoy(bloque, ahora).map((s, i) => (
            <li key={`${s.nombre}-${i}`} className="truncate">
              <span className="font-semibold text-gray-900">{s.nombre}</span> · {s.horario}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ParaHoy({ fuentes, limite, primerCorte }: Props) {
  const idTitulo = useId();
  const [elegidaPersona, setElegidaPersona] = useState<string | null>(null);
  const [elegidaAuto, setElegidaAuto] = useState<string | null>(null);
  const [direccion, setDireccion] = useState(1);

  const disponibles = fuentes.filter((fuente) => fuente.renglones.length > 0);
  // Se fija una sola vez (estado derivado en el render)
  if (elegidaAuto === null && primerCorte && disponibles.length > 0) setElegidaAuto(disponibles[0].valor);

  const existe = (valor: string | null): valor is string => valor !== null && disponibles.some((f) => f.valor === valor);
  // Si la elegida se quedó sin datos (p. ej. un refresco sin promociones), la primera que tenga
  const elegida = existe(elegidaPersona)
    ? elegidaPersona
    : existe(elegidaAuto)
      ? elegidaAuto
      : elegidaAuto !== null
        ? (disponibles[0]?.valor ?? null)
        : null;
  const fuente = disponibles.find((f) => f.valor === elegida) ?? null;
  const sinNada = fuentes.every((f) => f.resuelta) && disponibles.length === 0;

  const cambiar = (valor: string) => {
    const de = disponibles.findIndex((f) => f.valor === elegida);
    const a = disponibles.findIndex((f) => f.valor === valor);
    setDireccion(a >= de ? 1 : -1);
    setElegidaPersona(valor);
  };

  const clavePanel = fuente ? fuente.valor : sinNada ? 'vacio' : 'cargando';
  // Con renglones de sobra en el panel, la última fila libre lleva al catálogo
  const columnas = limite > 3 ? 2 : 1;
  const pintados = fuente ? Math.min(fuente.renglones.length, limite) : 0;
  const filaLibre = fuente !== null && pintados <= limite - columnas;

  return (
    <section aria-labelledby={idTitulo} className="h-[260px]">
      <div className="flex h-11 items-center justify-between gap-3">
        <h2 id={idTitulo} className={`${TITULO_SECCION} shrink-0`}>
          Para hoy
        </h2>
        {fuente && (
          <PestanasDeslizables valor={fuente.valor} opciones={disponibles.map((f) => f.valor).join()}>
            <Segmentado
              opciones={disponibles.map((f) => ({ valor: f.valor, texto: f.texto }))}
              valor={fuente.valor}
              onCambio={cambiar}
              etiqueta="Qué mostrar en Para hoy"
            />
          </PestanasDeslizables>
        )}
      </div>

      <div className={`relative mt-2 h-[208px] overflow-hidden ${TARJETA}`} aria-busy={clavePanel === 'cargando' || undefined}>
        <AnimatePresence mode="wait" initial={false} custom={direccion}>
          <motion.div
            key={clavePanel}
            custom={direccion}
            variants={VARIANTES}
            initial="entra"
            animate="centro"
            exit="sale"
            className="relative h-full"
          >
            {fuente ? (
              <>
                <ul aria-label={fuente.texto} className="grid grid-cols-1 content-start gap-2 sm:grid-cols-2">
                  {fuente.renglones.slice(0, limite).map((renglon, i) => (
                    <ElementoAnimado key={renglon.id} indice={i} como="li">
                      <RenglonProducto renglon={renglon} />
                    </ElementoAnimado>
                  ))}
                </ul>
                {filaLibre && (
                  <Link
                    to="/cliente/productos"
                    className="group absolute inset-x-0 bottom-0 flex h-14 items-center justify-center gap-1.5 text-[14px] font-semibold text-pier-verde-oscuro hover:underline"
                  >
                    Ver todos los productos
                    <ArrowRight
                      size={16}
                      aria-hidden="true"
                      className="transition-transform duration-150 ease-out motion-safe:group-hover:translate-x-1"
                    />
                  </Link>
                )}
              </>
            ) : sinNada ? (
              <SinProductos />
            ) : (
              <>
                <span className="sr-only">Cargando productos para hoy…</span>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <EsqueletoRenglones cantidad={3} tarjeta={false} />
                  <div className="hidden sm:block">
                    <EsqueletoRenglones cantidad={3} tarjeta={false} />
                  </div>
                </div>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
