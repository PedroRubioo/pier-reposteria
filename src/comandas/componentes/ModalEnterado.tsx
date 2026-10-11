import { useRef } from 'react';
import { CircleCheck, LoaderCircle, TriangleAlert } from 'lucide-react';
import type { AreaProduccion, CambioCampo } from '../tipos';
import { ETIQUETA_AREA } from '../utilidades';
import { CambiosLista } from './CajaCambios';
import Modal from './Modal';
import { BOTON_SECUNDARIO } from './presentacion';

interface ModalEnteradoProps {
  folio: number;
  /** La versión que la persona tenía en pantalla al tocar Enterado */
  version: number;
  area: AreaProduccion;
  /** Re-firma: lo que cambió desde la última versión que confirmó su área */
  cambios: CambioCampo[] | null;
  procesando: boolean;
  error: string | null;
  onConfirmar: () => void;
  onCerrar: () => void;
}

/** Confirmación irreversible del Enterado (estilo destructivo), ligada a la versión que se leyó */
const ModalEnterado = ({ folio, version, area, cambios, procesando, error, onConfirmar, onCerrar }: ModalEnteradoProps) => {
  // El foco empieza en "Volver": confirmar debe ser una decisión, no un Enter por inercia
  const volverRef = useRef<HTMLButtonElement>(null);
  const conCambios = cambios !== null && cambios.length > 0;

  return (
    <Modal
      titulo="¿Confirmas de enterado?"
      icono={TriangleAlert}
      acentoIcono="bg-red-100 text-red-600"
      onCerrar={onCerrar}
      bloqueado={procesando}
      enfoqueInicial={volverRef}
      descripcion={
        <>
          <p className="text-base text-gray-800">
            Confirmo que leí la comanda <span className="font-bold">#{folio}</span> (versión {version}).{' '}
            <span className="font-bold text-red-700">Esta acción no se puede deshacer.</span>
          </p>
          <p>
            Quedará registrado a tu nombre, como {ETIQUETA_AREA[area]}. Si la comanda cambia después, te pediremos
            confirmar otra vez.
          </p>
        </>
      }
      pie={
        <>
          <button
            ref={volverRef}
            type="button"
            onClick={onCerrar}
            disabled={procesando}
            className={`${BOTON_SECUNDARIO} min-h-[52px] sm:min-w-[8rem]`}
          >
            Volver
          </button>
          <button
            type="button"
            onClick={onConfirmar}
            disabled={procesando}
            className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-red-600 px-6 text-base font-bold text-white shadow-sm transition-colors hover:bg-red-700 presionable disabled:cursor-not-allowed disabled:opacity-70"
          >
            {procesando ? (
              <>
                <LoaderCircle size={20} className="animate-spin" aria-hidden="true" /> Registrando…
              </>
            ) : (
              <>
                <CircleCheck size={20} aria-hidden="true" /> Sí, enterado
              </>
            )}
          </button>
        </>
      }
    >
      {conCambios || error ? (
        <div className="space-y-3">
          {conCambios && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 sm:p-4">
              <p className="text-sm font-bold text-amber-900">
                {cambios.length === 1 ? 'Confirmas también este cambio:' : `Confirmas también estos ${cambios.length} cambios:`}
              </p>
              <div className="mt-2 rounded-lg bg-white p-3 ring-1 ring-inset ring-amber-200">
                <CambiosLista cambios={cambios} />
              </div>
            </div>
          )}
          {error && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-inset ring-red-200">
              {error}
            </p>
          )}
        </div>
      ) : null}
    </Modal>
  );
};

export default ModalEnterado;
