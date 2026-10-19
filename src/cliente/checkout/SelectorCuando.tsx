import { useId } from 'react';
import { Desplegable } from '../movimiento/Desplegable';
import { ERROR_CAMPO, ETIQUETA_CAMPO } from '../movimiento/clases';
import { horaDeMinutos } from '../utilidades/texto';
import { GrupoRadio } from './GrupoRadio';
import { horaATexto } from './horarios';
import type { Programacion, Rango } from './horarios';

// «Cuándo» (§4.5): «Lo antes posible» (solo si ahora está abierto) o
// «Programar», con 7 días como fichas y horas cada 30 min dentro del
// horario, en hora de Huejutla. Las horas entran escalonadas al cambiar de día.

interface Props {
  /** «Lo antes posible» elegido (y disponible) */
  inmediata: boolean;
  inmediataDisponible: boolean;
  /** Segunda línea de «Lo antes posible» */
  textoInmediata: string;
  rango: Rango;
  programacion: Programacion;
  onCambio: (cambio: { inmediata?: boolean; fecha?: string; hora?: string }) => void;
  error?: string;
}

const CLASE_TARJETA = (elegida: boolean, deshabilitada: boolean) =>
  `rounded-2xl p-4 text-left shadow-sm ring-1 transition-[box-shadow,background-color] duration-150 ${
    deshabilitada
      ? 'cursor-not-allowed bg-gray-50 ring-black/5'
      : elegida
        ? 'bg-white ring-transparent'
        : 'bg-white ring-black/10 hover:ring-pier-verde/40'
  }`;

const CLASE_FICHA = (elegida: boolean) =>
  `inline-flex h-11 items-center justify-center rounded-xl px-3 text-[14px] font-semibold tabular-nums transition-[color,box-shadow,background-color] duration-150 ${
    elegida ? 'text-white ring-0' : 'bg-white text-gray-800 ring-1 ring-gray-300 hover:ring-pier-verde/50'
  }`;

export function SelectorCuando({ inmediata, inmediataDisponible, textoInmediata, rango, programacion, onCambio, error }: Props) {
  const idRotulo = useId();
  const idDia = useId();
  const idHora = useId();
  const idDetalle = useId();
  const idError = useId();
  const programar = !inmediata;

  return (
    <div>
      <p id={idRotulo} className={ETIQUETA_CAMPO}>
        Cuándo
      </p>
      <GrupoRadio
        etiquetadoPor={idRotulo}
        descritoPor={error ? idError : undefined}
        className="grid gap-3 sm:grid-cols-2"
        valor={inmediata ? 'ahora' : 'programar'}
        onCambio={(valor) => onCambio({ inmediata: valor === 'ahora' })}
        claseFondo="rounded-2xl bg-pier-verde/5 ring-2 ring-pier-verde"
        claseOpcion={CLASE_TARJETA}
        opciones={[
          {
            valor: 'ahora',
            deshabilitada: !inmediataDisponible,
            contenido: (
              <>
                <span className={`block text-[15px] font-semibold ${inmediataDisponible ? 'text-gray-900' : 'text-gray-500'}`}>
                  Lo antes posible
                </span>
                <span className="mt-0.5 block text-[13px] text-gray-600">
                  {inmediataDisponible
                    ? textoInmediata
                    : `Disponible de ${horaDeMinutos(rango.abre)} a ${horaDeMinutos(rango.cierra)}`}
                </span>
              </>
            ),
          },
          {
            valor: 'programar',
            contenido: (
              <>
                <span className="block text-[15px] font-semibold text-gray-900">Programar</span>
                <span className="mt-0.5 block text-[13px] text-gray-600">Elige el día y la hora</span>
              </>
            ),
          },
        ]}
      />

      <Desplegable abierto={programar} id={idDetalle} className="mt-4 space-y-4">
        {programacion.dias.length === 0 ? (
          <p className="text-[14px] text-gray-700">No hay horarios disponibles en los próximos días.</p>
        ) : (
          <>
            <div>
              <p id={idDia} className={ETIQUETA_CAMPO}>
                Día
              </p>
              <GrupoRadio
                etiquetadoPor={idDia}
                className="flex flex-wrap gap-2"
                valor={programacion.fecha}
                onCambio={(fecha) => onCambio({ fecha })}
                claseFondo="rounded-xl bg-pier-verde"
                claseOpcion={(elegida) => `${CLASE_FICHA(elegida)} min-w-[4.5rem]`}
                opciones={programacion.dias.map((dia) => ({ valor: dia.fecha, contenido: dia.etiqueta }))}
              />
            </div>
            <div>
              <p id={idHora} className={ETIQUETA_CAMPO}>
                Hora
              </p>
              <GrupoRadio
                key={programacion.fecha}
                etiquetadoPor={idHora}
                descritoPor={error ? idError : undefined}
                escalonar
                className="grid grid-cols-3 gap-2 sm:grid-cols-4 xl:grid-cols-6"
                valor={programacion.hora || null}
                onCambio={(hora) => onCambio({ hora })}
                claseFondo="rounded-xl bg-pier-verde"
                claseOpcion={(elegida) => `${CLASE_FICHA(elegida)} w-full px-2`}
                opciones={programacion.horas.map((minutos) => ({ valor: horaATexto(minutos), contenido: horaDeMinutos(minutos) }))}
              />
            </div>
          </>
        )}
      </Desplegable>
      {error && (
        <p id={idError} className={ERROR_CAMPO}>
          {error}
        </p>
      )}
    </div>
  );
}
