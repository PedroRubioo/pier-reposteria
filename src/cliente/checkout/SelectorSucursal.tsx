import { useId } from 'react';
import { ExternalLink } from 'lucide-react';
import type { DireccionContacto, SucursalHorario } from '../../sitio/bloques/contacto';
import { InsigniaEstado } from '../componentes/InsigniaEstado';
import { ETIQUETA_CAMPO, PRESIONABLE, TARJETA } from '../movimiento/clases';
import { direccionSucursal, enlaceComoLlegar } from '../utilidades/contacto';
import { estadoSucursal } from '../utilidades/horario';
import { legible } from '../utilidades/texto';
import { GrupoRadio } from './GrupoRadio';

// Sucursal donde se recoge (§4.5): las de contacto.horarios del Editor del
// sitio, con su horario, si está abierta ahora (hora de Huejutla), su
// dirección solo si la tiene y «Cómo llegar». Con una sola, sin selector.

interface Props {
  sucursales: readonly SucursalHorario[];
  general: DireccionContacto;
  /** Nombre legible de la elegida */
  valor: string | null;
  onCambio: (nombre: string) => void;
  idError?: string;
}

function Detalle({ sucursal, general, total }: { sucursal: SucursalHorario; general: DireccionContacto; total: number }) {
  const estado = estadoSucursal(sucursal.horario);
  const direccion = direccionSucursal(sucursal, general, total);
  return (
    <span className="block text-left">
      <span className="block text-[15px] font-semibold text-gray-900">{legible(sucursal.sucursal)}</span>
      <span className="mt-0.5 block text-[13px] text-gray-600">{legible(sucursal.horario)}</span>
      {direccion && <span className="mt-0.5 block text-[13px] text-gray-600">{legible(direccion)}</span>}
      {estado && (
        <span className="mt-2 block">
          <InsigniaEstado tono={estado.abierta ? 'listo' : 'cerrado'} texto={estado.texto} />
        </span>
      )}
    </span>
  );
}

function ComoLlegar({ href, nombre }: { href: string; nombre: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`absolute bottom-2 right-2 z-10 inline-flex h-11 items-center gap-1 rounded-xl px-3 text-[13px] font-semibold text-pier-verde-oscuro hover:bg-pier-verde/10 ${PRESIONABLE}`}
    >
      Cómo llegar
      <ExternalLink size={14} aria-hidden="true" />
      <span className="sr-only">a {nombre} (se abre en otra pestaña)</span>
    </a>
  );
}

export function SelectorSucursal({ sucursales, general, valor, onCambio, idError }: Props) {
  const idRotulo = useId();
  const total = sucursales.length;

  if (total === 1) {
    const unica = sucursales[0];
    return (
      <div>
        <p id={idRotulo} className={ETIQUETA_CAMPO}>
          Sucursal
        </p>
        <div className={`${TARJETA} relative p-4 pb-14`}>
          <Detalle sucursal={unica} general={general} total={total} />
          <ComoLlegar href={enlaceComoLlegar(unica, general, total)} nombre={legible(unica.sucursal)} />
        </div>
      </div>
    );
  }

  return (
    <div>
      <p id={idRotulo} className={ETIQUETA_CAMPO}>
        Sucursal
      </p>
      <GrupoRadio
        etiquetadoPor={idRotulo}
        descritoPor={idError}
        className="grid gap-3 sm:grid-cols-2"
        valor={valor}
        onCambio={onCambio}
        claseFondo="rounded-2xl bg-pier-verde/5 ring-2 ring-pier-verde"
        claseOpcion={(elegida) =>
          `rounded-2xl bg-white p-4 pb-14 text-left shadow-sm ring-1 transition-[box-shadow,background-color] duration-150 ${
            elegida ? 'ring-transparent' : 'ring-black/10 hover:ring-pier-verde/40'
          }`
        }
        opciones={sucursales.map((sucursal) => ({
          valor: legible(sucursal.sucursal),
          contenido: <Detalle sucursal={sucursal} general={general} total={total} />,
          extra: <ComoLlegar href={enlaceComoLlegar(sucursal, general, total)} nombre={legible(sucursal.sucursal)} />,
        }))}
      />
    </div>
  );
}
