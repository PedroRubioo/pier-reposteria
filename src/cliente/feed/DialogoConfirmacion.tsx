import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import { BotonMovimiento } from '../movimiento/BotonMovimiento';
import { Dialogo } from '../movimiento/Dialogo';
import { DURACION } from '../movimiento/tokens';

interface Props {
  /** Por defecto true. Con false se cierra con su animación (quien lo usa puede dejarlo montado) */
  abierto?: boolean;
  titulo: string;
  descripcion: string;
  textoConfirmar: string;
  procesando: boolean;
  /** Error de la última vez que se intentó confirmar */
  error?: string | null;
  onConfirmar: () => void;
  onCancelar: () => void;
  /** A dónde regresar el foco si el botón que abrió el diálogo ya no existe */
  focoAlternativo?: RefObject<HTMLElement | null>;
}

/** Lo que tarda en irse el diálogo y, con él, lo que se acaba de eliminar (más un margen) */
const ESPERA_FOCO_MS = Math.round(DURACION.media * 1000) + 120;

// Confirmación de una acción que no se deshace (p. ej. eliminar un
// comentario propio), sobre el Dialogo del cliente: role "dialog" con
// aria-modal, foco atrapado, Escape y clic fuera cancelan (salvo mientras se
// procesa) y en teléfono sale desde abajo. Al cerrar, Dialogo regresa el
// foco a lo que lo abrió; si eso desapareció (el comentario se eliminó), el
// foco va al lugar alternativo en vez de perderse en <body>.
export default function DialogoConfirmacion({
  abierto = true,
  titulo,
  descripcion,
  textoConfirmar,
  procesando,
  error = null,
  onConfirmar,
  onCancelar,
  focoAlternativo,
}: Props) {
  // Solo cuando se cierra (de abierto a cerrado): montado cerrado, como lo deja
  // ComentariosPublicacion, no debe mover el foco al cargar la página
  const estabaAbierto = useRef(abierto);
  useEffect(() => {
    const seCerro = estabaAbierto.current && !abierto;
    estabaAbierto.current = abierto;
    if (!seCerro || !focoAlternativo) return;
    // Se revisa cuando ya salieron el diálogo y el elemento eliminado
    const temporizador = window.setTimeout(() => {
      const activo = document.activeElement;
      if (activo === null || activo === document.body) focoAlternativo.current?.focus({ preventScroll: true });
    }, ESPERA_FOCO_MS);
    return () => window.clearTimeout(temporizador);
  }, [abierto, focoAlternativo]);

  return (
    <Dialogo
      abierto={abierto}
      onCerrar={onCancelar}
      titulo={titulo}
      descripcion={descripcion}
      variante="hoja"
      tamano="sm"
      bloqueado={procesando}
      pie={
        <>
          <BotonMovimiento variante="secundario" onClick={onCancelar} disabled={procesando}>
            Cancelar
          </BotonMovimiento>
          <BotonMovimiento variante="peligro" onClick={onConfirmar} cargando={procesando}>
            {textoConfirmar}
          </BotonMovimiento>
        </>
      }
    >
      {error ? (
        <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-[15px] text-red-700">
          {error}
        </p>
      ) : null}
    </Dialogo>
  );
}
