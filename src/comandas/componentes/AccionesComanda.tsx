import { Link } from 'react-router-dom';
import { Ban, PackageCheck, PencilLine, Printer } from 'lucide-react';
import type { PermisosComanda } from '../tipos';
import { BOTON_PELIGRO, BOTON_PRIMARIO, BOTON_SECUNDARIO } from './presentacion';

interface AccionesComandaProps {
  /** Lo que el backend permite a este usuario sobre esta comanda */
  permisos: PermisosComanda;
  enlaceEditar: string;
  /** Mientras se guarda una acción (y se recarga la comanda) nada se puede volver a tocar */
  deshabilitado?: boolean;
  onImprimir: () => void;
  onEntregar: () => void;
  onCancelar: () => void;
}

/** Acciones de captura; cada botón aparece solo si el backend lo permite */
const AccionesComanda = ({
  permisos,
  enlaceEditar,
  deshabilitado = false,
  onImprimir,
  onEntregar,
  onCancelar,
}: AccionesComandaProps) => (
  <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
    {permisos.entregar && (
      <button
        type="button"
        onClick={onEntregar}
        disabled={deshabilitado}
        className={`${BOTON_PRIMARIO} col-span-2 sm:col-span-1`}
      >
        <PackageCheck size={17} aria-hidden="true" /> Marcar entregada
      </button>
    )}
    {permisos.editar &&
      (deshabilitado ? (
        <span role="link" aria-disabled="true" className={`${BOTON_SECUNDARIO} cursor-not-allowed opacity-60`}>
          <PencilLine size={17} aria-hidden="true" /> Editar
        </span>
      ) : (
        <Link to={enlaceEditar} className={BOTON_SECUNDARIO}>
          <PencilLine size={17} aria-hidden="true" /> Editar
        </Link>
      ))}
    {permisos.imprimir && (
      <button type="button" onClick={onImprimir} className={BOTON_SECUNDARIO}>
        <Printer size={17} aria-hidden="true" /> Imprimir
        <span className="sr-only"> (se abre en otra pestaña)</span>
      </button>
    )}
    {permisos.cancelar && (
      <button
        type="button"
        onClick={onCancelar}
        disabled={deshabilitado}
        className={`${BOTON_PELIGRO} col-span-2 sm:col-span-1 sm:ml-auto`}
      >
        <Ban size={17} aria-hidden="true" /> Cancelar comanda
      </button>
    )}
  </div>
);

export default AccionesComanda;
