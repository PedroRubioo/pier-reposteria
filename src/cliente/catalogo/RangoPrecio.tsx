import { useId, useMemo, useState } from 'react';
import { dinero } from '../utilidades/texto';
import { ATAJOS_PRECIO } from './filtros';
import type { FiltroPrecio } from './filtros';
import { GrupoOpciones } from './GrupoOpciones';

// Filtro de precio (§4.2): deslizador de dos extremos entre el mínimo y el
// máximo REALES del catálogo y los atajos «Hasta $100», «$100 a $250»,
// «$250 a $500» y «Más de $500» (sin tope: antes «$400+» cortaba en $999 y
// desaparecía el pastel de $2,250).
//
// El deslizador es logarítmico: de $14 a $2,250 una escala lineal dejaría
// todo el café y las bebidas apretados en el primer 4 % del recorrido. Las
// posiciones del deslizador viven aquí (así una flecha del teclado siempre
// mueve el extremo, aunque el precio redondeado no cambie todavía) y el
// filtro guarda pesos enteros.

const PASOS = 200;

interface Props {
  /** Mínimo y máximo reales del catálogo (pesos enteros) */
  minimo: number;
  maximo: number;
  valor: FiltroPrecio;
  onCambio: (filtro: FiltroPrecio) => void;
  /** Lateral de escritorio: renglones de 36 px */
  compacto?: boolean;
}

interface Posiciones {
  /** El filtro y la escala de los que salen las posiciones (para saber si cambiaron desde fuera) */
  valor: FiltroPrecio;
  escala: string;
  desde: number;
  hasta: number;
}

function crearEscala(minimo: number, maximo: number) {
  const base = Math.max(1, minimo);
  const razon = Math.log(Math.max(maximo, base + 1) / base);
  return {
    aPosicion: (precio: number): number =>
      Math.round(Math.min(1, Math.max(0, Math.log(Math.max(precio, base) / base) / razon)) * PASOS),
    aPrecio: (posicion: number): number => {
      if (posicion <= 0) return minimo;
      if (posicion >= PASOS) return maximo;
      return Math.min(maximo, Math.max(minimo, Math.round(base * Math.exp((razon * posicion) / PASOS))));
    },
  };
}

/** Los extremos que se pintan: el rango elegido, los del atajo (dentro del catálogo) o todo el catálogo */
function extremos(valor: FiltroPrecio, minimo: number, maximo: number): [number, number] {
  const dentro = (precio: number): number => Math.min(maximo, Math.max(minimo, precio));
  if (valor === null) return [minimo, maximo];
  if (valor.tipo === 'rango') return [dentro(valor.min), dentro(valor.max)];
  const atajo = ATAJOS_PRECIO.find((a) => a.id === valor.id);
  return [dentro(atajo?.desde ?? minimo), dentro(atajo?.hasta ?? maximo)];
}

const DESLIZADOR = [
  'pointer-events-none absolute inset-0 h-11 w-full appearance-none bg-transparent focus-visible:outline-none',
  '[&::-webkit-slider-runnable-track]:h-11 [&::-webkit-slider-runnable-track]:bg-transparent',
  '[&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:mt-[10px] [&::-webkit-slider-thumb]:h-6 [&::-webkit-slider-thumb]:w-6 [&::-webkit-slider-thumb]:cursor-grab [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-pier-verde [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-sm active:[&::-webkit-slider-thumb]:cursor-grabbing',
  '[&::-moz-range-track]:bg-transparent [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-6 [&::-moz-range-thumb]:w-6 [&::-moz-range-thumb]:cursor-grab [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-pier-verde [&::-moz-range-thumb]:bg-white',
  '[&:focus-visible::-webkit-slider-thumb]:ring-4 [&:focus-visible::-webkit-slider-thumb]:ring-pier-verde/30 [&:focus-visible::-moz-range-thumb]:ring-4 [&:focus-visible::-moz-range-thumb]:ring-pier-verde/30',
].join(' ');

/** Del borde del deslizador al centro del extremo (la mitad de sus 24 px) */
const MEDIO_EXTREMO = 12;

export function RangoPrecio({ minimo, maximo, valor, onCambio, compacto = false }: Props) {
  const id = useId();
  const { aPosicion, aPrecio } = useMemo(() => crearEscala(minimo, maximo), [minimo, maximo]);
  const escala = `${minimo}-${maximo}`;
  const posicionesDe = (filtro: FiltroPrecio): Posiciones => {
    const [desde, hasta] = extremos(filtro, minimo, maximo);
    return { valor: filtro, escala, desde: aPosicion(desde), hasta: aPosicion(hasta) };
  };

  const [posiciones, setPosiciones] = useState<Posiciones>(() => posicionesDe(valor));
  // Si el filtro cambió desde fuera (un atajo, «Quitar filtros») o cambiaron los precios
  // del catálogo, los extremos lo siguen
  if (posiciones.valor !== valor || posiciones.escala !== escala) setPosiciones(posicionesDe(valor));

  const conDeslizador = maximo - minimo >= 2;
  const precioDesde = aPrecio(posiciones.desde);
  const precioHasta = aPrecio(posiciones.hasta);

  const mover = (desde: number, hasta: number) => {
    const filtro: FiltroPrecio =
      desde <= 0 && hasta >= PASOS ? null : { tipo: 'rango', min: aPrecio(desde), max: aPrecio(hasta) };
    setPosiciones({ valor: filtro, escala, desde, hasta });
    onCambio(filtro);
  };

  const elegido = valor === null ? 'todos' : valor.tipo === 'atajo' ? valor.id : '';
  const opciones = [
    { valor: 'todos', texto: 'Cualquier precio' },
    ...ATAJOS_PRECIO.map((atajo) => ({ valor: atajo.id, texto: atajo.texto })),
  ];

  const fraccion = (posicion: number): number => posicion / PASOS;
  // Con los dos extremos juntos a la derecha, el de «desde» queda encima para poder moverlo
  const desdeEncima = posiciones.desde >= posiciones.hasta && posiciones.desde > PASOS / 2;

  return (
    <div className="space-y-3">
      {conDeslizador && (
        <div>
          <p id={`${id}-resumen`} className="text-[14px] font-semibold tabular-nums text-gray-900">
            {dinero(precioDesde)} a {dinero(precioHasta)}
          </p>
          <div className="relative mt-1 h-11">
            <div aria-hidden="true" className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-gray-200" />
            <div
              aria-hidden="true"
              className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-pier-verde"
              style={{
                left: `calc(${MEDIO_EXTREMO}px + (100% - ${MEDIO_EXTREMO * 2}px) * ${fraccion(posiciones.desde)})`,
                right: `calc(${MEDIO_EXTREMO}px + (100% - ${MEDIO_EXTREMO * 2}px) * ${1 - fraccion(posiciones.hasta)})`,
              }}
            />
            <input
              type="range"
              min={0}
              max={PASOS}
              step={1}
              value={posiciones.desde}
              onChange={(e) => mover(Math.min(Number(e.target.value), posiciones.hasta), posiciones.hasta)}
              aria-label="Precio mínimo"
              aria-valuetext={dinero(precioDesde)}
              aria-describedby={`${id}-resumen`}
              className={DESLIZADOR}
              style={{ zIndex: desdeEncima ? 2 : 1 }}
            />
            <input
              type="range"
              min={0}
              max={PASOS}
              step={1}
              value={posiciones.hasta}
              onChange={(e) => mover(posiciones.desde, Math.max(Number(e.target.value), posiciones.desde))}
              aria-label="Precio máximo"
              aria-valuetext={dinero(precioHasta)}
              aria-describedby={`${id}-resumen`}
              className={DESLIZADOR}
              style={{ zIndex: desdeEncima ? 1 : 2 }}
            />
          </div>
          <div aria-hidden="true" className="flex justify-between text-[12px] tabular-nums text-gray-500">
            <span>{dinero(minimo)}</span>
            <span>{dinero(maximo)}</span>
          </div>
        </div>
      )}
      <GrupoOpciones
        opciones={opciones}
        valor={elegido}
        onCambio={(elegida) => {
          const atajo = ATAJOS_PRECIO.find((a) => a.id === elegida);
          onCambio(atajo ? { tipo: 'atajo', id: atajo.id } : null);
        }}
        etiqueta="Atajos de precio"
        columnas={compacto ? 1 : 2}
        compacto={compacto}
      />
    </div>
  );
}
