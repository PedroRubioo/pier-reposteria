import type { VistaAgenda } from '../tipos';
import { VISTAS } from './presentacion';

interface ControlVistasProps {
  vista: VistaAgenda;
  onCambiar: (vista: VistaAgenda) => void;
}

/** Control segmentado de la agenda; en teléfono queda en dos filas para no desbordarse */
const ControlVistas = ({ vista, onCambiar }: ControlVistasProps) => (
  <div
    role="group"
    aria-label="Qué comandas ver"
    className="grid grid-cols-2 gap-1 rounded-xl border border-gray-200 bg-white p-1 shadow-sm sm:grid-cols-4"
  >
    {VISTAS.map(({ clave, etiqueta }) => {
      const activa = clave === vista;
      return (
        <button
          key={clave}
          type="button"
          aria-pressed={activa}
          onClick={() => onCambiar(clave)}
          className={`min-h-[44px] rounded-lg px-3 py-2 text-sm font-medium leading-tight transition-colors presionable ${
            activa ? 'bg-pier-verde-oscuro text-white shadow-sm' : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          {etiqueta}
        </button>
      );
    })}
  </div>
);

export default ControlVistas;
