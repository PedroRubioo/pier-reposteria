import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Loader2 } from 'lucide-react';
import { BOTON_PELIGRO, BOTON_PRIMARIO, BOTON_SECUNDARIO } from './estilos';
import Modal from './Modal';

interface ModalConfirmacionProps {
  titulo: string;
  descripcion: ReactNode;
  icono: LucideIcon;
  tono: 'peligro' | 'aviso';
  textoConfirmar: string;
  textoProcesando?: string;
  textoCancelar?: string;
  procesando?: boolean;
  onConfirmar: () => void;
  onCerrar: () => void;
}

// Pregunta antes de una acción que no se puede deshacer desde aquí
// (eliminar) o que pierde lo escrito (descartar). El foco empieza en
// "Cancelar": un Enter distraído no confirma.
const ModalConfirmacion = ({
  titulo,
  descripcion,
  icono,
  tono,
  textoConfirmar,
  textoProcesando = 'Un momento…',
  textoCancelar = 'Cancelar',
  procesando = false,
  onConfirmar,
  onCerrar,
}: ModalConfirmacionProps) => (
  <Modal
    titulo={titulo}
    icono={icono}
    tono={tono}
    descripcion={descripcion}
    onCerrar={onCerrar}
    bloqueado={procesando}
    pie={
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" data-autofocus onClick={onCerrar} disabled={procesando} className={BOTON_SECUNDARIO}>
          {textoCancelar}
        </button>
        <button type="button" onClick={onConfirmar} disabled={procesando} className={tono === 'peligro' ? BOTON_PELIGRO : BOTON_PRIMARIO}>
          {procesando && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
          {procesando ? textoProcesando : textoConfirmar}
        </button>
      </div>
    }
  />
);

export default ModalConfirmacion;
