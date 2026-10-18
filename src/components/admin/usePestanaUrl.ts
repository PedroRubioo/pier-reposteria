import { useSearchParams } from 'react-router-dom';

/**
 * Pestaña activa guardada en la URL (?tab=… por defecto): se puede enlazar
 * (p. ej. el Resumen abre /direccion/atencion?tab=reembolsos) y sobrevive a
 * recargar. Un valor desconocido o ausente cae en `porDefecto`, que no se
 * escribe en la URL. Cambiar de pestaña reemplaza la entrada del historial.
 */
export function usePestanaUrl<T extends string>(
  validas: readonly T[],
  porDefecto: T,
  parametro = 'tab',
): [T, (nueva: T) => void] {
  const [params, setParams] = useSearchParams();
  const crudo = params.get(parametro);
  const actual = validas.find((valida) => valida === crudo) ?? porDefecto;

  const cambiar = (nueva: T) => {
    setParams(
      (previos) => {
        const siguientes = new URLSearchParams(previos);
        if (nueva === porDefecto) siguientes.delete(parametro);
        else siguientes.set(parametro, nueva);
        return siguientes;
      },
      { replace: true },
    );
  };

  return [actual, cambiar];
}
