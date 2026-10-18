import Aviso from '../../../components/admin/Aviso';
import Boton from '../../../components/admin/Boton';
import type { Consulta } from './consultaSistema';

interface PropsErrorConsulta {
  /** Qué no se pudo cargar (p. ej. "No se pudieron cargar los roles") */
  titulo: string;
  consulta: Consulta<unknown>;
  className?: string;
}

/** Error de una consulta (useConsulta) con su botón Reintentar; no pinta nada si no hay error */
export default function ErrorConsulta({ titulo, consulta, className }: PropsErrorConsulta) {
  if (!consulta.error) return null;
  return (
    <Aviso
      tono="error"
      titulo={titulo}
      className={className}
      accion={
        <Boton variante="secundario" onClick={consulta.recargar} cargando={consulta.cargando}>
          Reintentar
        </Boton>
      }
    >
      {consulta.error}
    </Aviso>
  );
}
