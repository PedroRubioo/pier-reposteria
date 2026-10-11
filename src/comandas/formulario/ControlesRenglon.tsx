import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import { BOTON_ICONO, BOTON_ICONO_PELIGRO } from './estilos';

interface ControlesRenglonProps {
  clave: string;
  /** Cómo se anuncia el renglón: "Pastel 1", "Tart Bites" */
  etiqueta: string;
  puedeSubir: boolean;
  puedeBajar: boolean;
  onMover: (direccion: -1 | 1) => void;
  onQuitar: () => void;
}

// Subir, bajar y quitar un renglón. Los id permiten devolver el foco al
// mismo botón después de mover el renglón, o al renglón vecino al quitarlo.
export default function ControlesRenglon({ clave, etiqueta, puedeSubir, puedeBajar, onMover, onQuitar }: ControlesRenglonProps) {
  return (
    <div className="ml-auto flex flex-shrink-0 items-center gap-1">
      <button
        id={`mover-${clave}-arriba`}
        type="button"
        onClick={() => onMover(-1)}
        disabled={!puedeSubir}
        aria-label={`Subir ${etiqueta}`}
        title="Subir"
        className={BOTON_ICONO}
      >
        <ArrowUp size={16} aria-hidden="true" />
      </button>
      <button
        id={`mover-${clave}-abajo`}
        type="button"
        onClick={() => onMover(1)}
        disabled={!puedeBajar}
        aria-label={`Bajar ${etiqueta}`}
        title="Bajar"
        className={BOTON_ICONO}
      >
        <ArrowDown size={16} aria-hidden="true" />
      </button>
      <button
        id={`quitar-${clave}`}
        type="button"
        onClick={onQuitar}
        aria-label={`Quitar ${etiqueta}`}
        title="Quitar"
        className={BOTON_ICONO_PELIGRO}
      >
        <Trash2 size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
