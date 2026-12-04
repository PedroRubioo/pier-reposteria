import { useEffect, useRef, useState } from 'react';
import { motion, useAnimate } from 'motion/react';
import { BellRing, Coffee, Loader2, Plus, Snowflake } from 'lucide-react';
import { agregarAlCarrito, opcionesTemperatura } from '../api/carrito';
import type { OpcionTemperatura } from '../api/carrito';
import { mensajeError } from '../api/http';
import type { Temperatura } from '../api/tipos';
import { registrarClicAgotado } from '../../utils/demandaNoAtendida';
import { BotonMovimiento } from '../movimiento/BotonMovimiento';
import { Dialogo } from '../movimiento/Dialogo';
import { PalomitaAnimada } from '../movimiento/PalomitaAnimada';
import { volarAlCarrito } from '../movimiento/volarAlCarrito';
import { useMovimientoReducido } from '../movimiento/useMovimientoReducido';
import { dinero } from '../utilidades/texto';
import { useAvisos } from './Avisos';

// «Agregar» al carrito (§2.3, punto 14): listo → agregando (spinner) →
// agregado (palomita 1.6 s) → listo. Al lograrlo, la foto vuela al carrito,
// avisa «"X" agregado al carrito» y el globo del encabezado cambia (evento
// del carrito). Si el servidor lo rechaza, avisa con su mensaje («Solo
// quedan 2 unidades») y el botón se sacude una vez. Nunca se deshabilita
// para esperar a una animación: en «agregado» se puede volver a tocar.
//
// Bebidas frías o calientes: si no trae `temperatura` y el producto la pide,
// el servidor responde ELIGE_TEMPERATURA y aquí se abre «¿Caliente o fría?»
// (con el precio de cada una si es distinto); al elegir, se agrega. Así las
// tarjetas no necesitan saber qué productos la tienen.

interface Props {
  productoId: number;
  /** El nombre ya legible (para el aviso y el aria-label) */
  nombre: string;
  imagenUrl: string | null;
  /** Por defecto 'chico' */
  tamano?: 'chico' | 'grande';
  /** Ya elegida (detalle del producto); sin ella, el servidor pide elegir si hace falta */
  temperatura?: Temperatura | null;
  /** Por defecto 1 */
  cantidad?: number;
  /** icono: círculo de 44 px · texto: «Agregar al carrito» (h-11) · compacto: «Agregar» (h-9; solo ícono con menos de 360 px) */
  variante?: 'icono' | 'texto' | 'compacto';
  deshabilitado?: boolean;
  /** Después de agregar, con las piezas del carrito (null si el servidor no las mandó) */
  alAgregar?: (cuenta: number | null) => void;
}

type Estado = 'listo' | 'agregando' | 'agregado';

const DURACION_AGREGADO_MS = 1600;

export function BotonAgregar({
  productoId,
  nombre,
  imagenUrl,
  tamano = 'chico',
  temperatura = null,
  cantidad = 1,
  variante = 'icono',
  deshabilitado = false,
  alAgregar,
}: Props) {
  const [estado, setEstado] = useState<Estado>('listo');
  /** «¿Caliente o fría?» abierto, con el precio de cada una */
  const [opciones, setOpciones] = useState<OpcionTemperatura[] | null>(null);
  const [alcance, animar] = useAnimate<HTMLButtonElement>();
  const temporizador = useRef<number | undefined>(undefined);
  const montado = useRef(true);
  const reducido = useMovimientoReducido();
  const { avisar } = useAvisos();

  useEffect(() => {
    montado.current = true;
    return () => {
      montado.current = false;
      window.clearTimeout(temporizador.current);
    };
  }, []);

  const agregar = async (elegida: Temperatura | null = temperatura) => {
    if (estado === 'agregando' || deshabilitado) return;
    window.clearTimeout(temporizador.current);
    setEstado('agregando');
    try {
      const { count } = await agregarAlCarrito({ producto_id: productoId, cantidad, tamano, temperatura: elegida });
      volarAlCarrito(alcance.current, imagenUrl);
      avisar(`"${nombre}" agregado al carrito`, 'exito');
      alAgregar?.(count);
      if (!montado.current) return;
      setEstado('agregado');
      temporizador.current = window.setTimeout(() => {
        if (montado.current) setEstado('listo');
      }, DURACION_AGREGADO_MS);
    } catch (error) {
      if (!montado.current) return;
      const pide = opcionesTemperatura(error);
      setEstado('listo');
      if (pide) {
        setOpciones(pide);
        return;
      }
      avisar(mensajeError(error), 'error');
      if (!reducido && alcance.current) animar(alcance.current, { x: [0, -3, 3, 0] }, { duration: 0.2 });
    }
  };

  const etiqueta = `Agregar ${nombre} al carrito`;

  const elegir = (valor: Temperatura) => {
    setOpciones(null);
    void agregar(valor);
  };
  const preciosDistintos = opciones !== null && opciones[0].precio !== opciones[1].precio;
  const dialogo = (
    <Dialogo
      abierto={opciones !== null}
      onCerrar={() => setOpciones(null)}
      titulo="¿Caliente o fría?"
      descripcion={`Elige cómo quieres "${nombre}".`}
      variante="hoja"
      tamano="sm"
    >
      <div className="grid grid-cols-2 gap-3">
        {(opciones ?? []).map(({ temperatura: valor, precio }) => {
          const Icono = valor === 'caliente' ? Coffee : Snowflake;
          return (
            <button
              key={valor}
              type="button"
              onClick={() => elegir(valor)}
              className="flex min-h-[88px] flex-col items-center justify-center gap-1.5 rounded-2xl border border-pier-verde/30 bg-white px-3 py-3 text-pier-verde-oscuro transition-colors duration-150 hover:border-pier-verde hover:bg-pier-verde/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pier-verde"
            >
              <Icono size={24} aria-hidden="true" />
              <span className="text-base font-semibold">{valor === 'caliente' ? 'Caliente' : 'Fría'}</span>
              {preciosDistintos && <span className="text-sm tabular-nums text-pier-verde-oscuro/80">{dinero(precio)}</span>}
            </button>
          );
        })}
      </div>
    </Dialogo>
  );

  if (variante === 'icono') {
    return (
      <>
      <motion.button
        ref={alcance}
        type="button"
        onClick={() => void agregar()}
        disabled={deshabilitado}
        aria-label={etiqueta}
        aria-busy={estado === 'agregando' || undefined}
        whileTap={reducido || deshabilitado ? undefined : { scale: 0.92 }}
        className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-pier-verde text-white shadow-sm transition-[background-color,opacity] duration-150 hover:bg-pier-verde-oscuro disabled:cursor-not-allowed disabled:opacity-50"
      >
        {estado === 'agregando' ? (
          <Loader2 size={20} aria-hidden="true" className="motion-safe:animate-spin" />
        ) : estado === 'agregado' ? (
          <PalomitaAnimada tamano={30} className="text-white" />
        ) : (
          <Plus size={22} aria-hidden="true" />
        )}
      </motion.button>
      {dialogo}
      </>
    );
  }

  const compacto = variante === 'compacto';
  return (
    <>
    <BotonMovimiento
      ref={alcance}
      onClick={() => void agregar()}
      disabled={deshabilitado}
      cargando={estado === 'agregando'}
      exito={estado === 'agregado'}
      textoExito={compacto ? undefined : 'Agregado'}
      tamano={compacto ? 'sm' : 'md'}
      aria-label={etiqueta}
      className={compacto ? 'shrink-0 px-3 max-[359px]:w-9 max-[359px]:px-0' : 'shrink-0'}
    >
      <Plus size={compacto ? 16 : 18} aria-hidden="true" />
      <span className={compacto ? 'max-[359px]:sr-only' : undefined}>{compacto ? 'Agregar' : 'Agregar al carrito'}</span>
    </BotonMovimiento>
    {dialogo}
    </>
  );
}

// «Avísame» de un producto agotado (catálogo, detalle, favoritos): registra
// el interés (registrarClicAgotado, como hoy) y queda «Anotado». No existe un
// aviso de reabasto: el texto dice lo que de verdad pasa.

interface PropsAvisame {
  productoId: number;
  /** El nombre ya legible */
  nombre: string;
  /** icono: círculo de 44 px · texto: h-11 · compacto: h-9 */
  variante?: 'icono' | 'texto' | 'compacto';
}

export function BotonAvisame({ productoId, nombre, variante = 'texto' }: PropsAvisame) {
  const [anotado, setAnotado] = useState(false);
  const { avisar } = useAvisos();

  const anotar = () => {
    if (anotado) return;
    registrarClicAgotado(productoId);
    setAnotado(true);
    avisar(`Anotamos tu interés en "${nombre}"`, 'info');
  };

  if (variante === 'icono') {
    return (
      <button
        type="button"
        onClick={anotar}
        aria-label={anotado ? `Anotamos tu interés en ${nombre}` : `Avísame cuando haya ${nombre}`}
        aria-pressed={anotado}
        className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-pier-verde-oscuro ring-1 ring-pier-verde/30 transition-[background-color] duration-150 hover:bg-pier-verde/5"
      >
        {anotado ? <PalomitaAnimada tamano={30} /> : <BellRing size={18} aria-hidden="true" />}
      </button>
    );
  }

  const compacto = variante === 'compacto';
  return (
    <BotonMovimiento
      variante="secundario"
      tamano={compacto ? 'sm' : 'md'}
      onClick={anotar}
      exito={anotado}
      textoExito="Anotado"
      aria-pressed={anotado}
      aria-label={anotado ? `Anotamos tu interés en ${nombre}` : `Avísame cuando haya ${nombre}`}
      className={compacto ? 'shrink-0 px-3' : 'shrink-0'}
    >
      <BellRing size={compacto ? 15 : 17} aria-hidden="true" />
      Avísame
    </BotonMovimiento>
  );
}
