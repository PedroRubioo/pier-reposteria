import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Aparecer } from '../movimiento/Aparecer';
import { BotonMovimiento } from '../movimiento/BotonMovimiento';
import { BOTON_PRIMARIO, TARJETA } from '../movimiento/clases';

// Estado vacío con algo concreto que hacer (§1.4): solo cuando la respuesta
// llegó vacía, nunca por un error. Sin ícono decorativo. Los children van
// debajo (p. ej. SugerenciasCompactas con productos que se pueden agregar).

interface Props {
  titulo: string;
  texto?: string;
  /** Con `a`, un enlace; con `alPulsar`, un botón */
  accion?: { texto: string; a?: string; alPulsar?: () => void };
  children?: ReactNode;
}

export function EstadoVacio({ titulo, texto, accion, children }: Props) {
  return (
    <Aparecer>
      <div className={`${TARJETA} px-5 py-10 text-center sm:px-8`}>
        <h2 className="text-lg font-semibold text-gray-900">{titulo}</h2>
        {texto && <p className="mx-auto mt-2 max-w-md text-[15px] text-gray-600">{texto}</p>}
        {accion && (
          <div className="mt-6 flex justify-center">
            {accion.a ? (
              <Link to={accion.a} className={BOTON_PRIMARIO}>
                {accion.texto}
              </Link>
            ) : (
              <BotonMovimiento onClick={accion.alPulsar}>{accion.texto}</BotonMovimiento>
            )}
          </div>
        )}
      </div>
      {children && <div className="mt-6">{children}</div>}
    </Aparecer>
  );
}
