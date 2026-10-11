import { useId, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Ban, LoaderCircle } from 'lucide-react';
import Modal from './Modal';
import { BOTON_PELIGRO_SOLIDO, BOTON_SECUNDARIO } from './presentacion';

const MINIMO = 5;
const MAXIMO = 300;

interface ModalCancelarProps {
  folio: number;
  procesando: boolean;
  error: string | null;
  onConfirmar: (motivo: string) => void;
  onCerrar: () => void;
}

/** Cancelación con motivo obligatorio (5 a 300 caracteres), estilo destructivo */
const ModalCancelar = ({ folio, procesando, error, onConfirmar, onCerrar }: ModalCancelarProps) => {
  const idFormulario = useId();
  const idCampo = useId();
  const idAyuda = useId();
  const campo = useRef<HTMLTextAreaElement>(null);
  const [motivo, setMotivo] = useState('');
  const [tocado, setTocado] = useState(false);
  const largo = motivo.trim().length;
  const invalido = largo < MINIMO || largo > MAXIMO;

  const enviar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    setTocado(true);
    if (invalido) {
      campo.current?.focus();
      return;
    }
    onConfirmar(motivo.trim());
  };

  return (
    <Modal
      titulo={`Cancelar la comanda #${folio}`}
      icono={Ban}
      acentoIcono="bg-red-100 text-red-600"
      onCerrar={onCerrar}
      bloqueado={procesando}
      enfoqueInicial={campo}
      descripcion={
        <p>
          Producción recibirá un aviso con el motivo.{' '}
          <span className="font-semibold text-red-700">Esta acción no se puede deshacer:</span> una comanda cancelada
          ya no se puede editar ni entregar.
        </p>
      }
      pie={
        <>
          <button type="button" onClick={onCerrar} disabled={procesando} className={BOTON_SECUNDARIO}>
            Volver
          </button>
          <button type="submit" form={idFormulario} disabled={procesando} className={BOTON_PELIGRO_SOLIDO}>
            {procesando ? (
              <>
                <LoaderCircle size={17} className="animate-spin" aria-hidden="true" /> Cancelando…
              </>
            ) : (
              <>
                <Ban size={17} aria-hidden="true" /> Cancelar comanda
              </>
            )}
          </button>
        </>
      }
    >
      <form id={idFormulario} onSubmit={enviar} noValidate className="space-y-3">
        <div>
          <label htmlFor={idCampo} className="block text-sm font-semibold text-gray-700">
            Motivo de la cancelación
          </label>
          <textarea
            ref={campo}
            id={idCampo}
            rows={4}
            maxLength={MAXIMO}
            value={motivo}
            onChange={(evento) => setMotivo(evento.target.value)}
            onBlur={() => setTocado(true)}
            disabled={procesando}
            aria-invalid={tocado && invalido}
            aria-describedby={idAyuda}
            placeholder="Por ejemplo: el cliente cambió la fecha de su evento y pidió cancelar."
            className="mt-1.5 w-full resize-none rounded-xl border-2 border-gray-200 px-3.5 py-3 text-sm text-gray-800 focus:border-red-400 focus:outline-none disabled:bg-gray-50"
          />
          <div className="mt-1 flex items-start justify-between gap-3 text-xs">
            <span id={idAyuda} className={tocado && invalido ? 'text-red-600' : 'text-gray-500'}>
              {tocado && invalido ? `Escribe al menos ${MINIMO} caracteres.` : `Entre ${MINIMO} y ${MAXIMO} caracteres.`}
            </span>
            <span className="shrink-0 tabular-nums text-gray-400" aria-hidden="true">
              {motivo.length}/{MAXIMO}
            </span>
          </div>
        </div>

        {error && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-inset ring-red-200">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
};

export default ModalCancelar;
