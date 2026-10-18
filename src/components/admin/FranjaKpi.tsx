export interface CifraKpi {
  etiqueta: string;
  /** La cifra ya formateada (p. ej. "$12,340.50" o "128") */
  valor: string;
  /**
   * Variación en % contra el periodo anterior (12.5 = +12.5 %). Sin valor o
   * null no hay comparación y la línea no se pinta (p. ej. si el periodo
   * anterior fue 0 no hay base para un porcentaje).
   */
  variacion?: number | null;
  /** Texto tras el porcentaje; por defecto "vs. periodo anterior" */
  comparacion?: string;
  /** true cuando bajar es lo bueno (p. ej. reembolsos): el color se invierte */
  menosEsMejor?: boolean;
  /** Línea gris opcional bajo la cifra cuando no hay variación (p. ej. "Incluye comandas entregadas") */
  nota?: string;
}

interface FranjaKpiProps {
  cifras: readonly CifraKpi[];
  /** Mientras carga se pintan celdas vacías del mismo alto (nunca cifras inventadas) */
  cargando?: boolean;
  /** Cuántas celdas vacías pintar mientras carga; por defecto, cuantas cifras haya o 4 */
  celdasCargando?: number;
  /** Nombre del bloque para lectores de pantalla */
  etiqueta?: string;
}

// Columnas según cuántas cifras haya, para no dejar huecos grises en la
// rejilla (gap-px sobre fondo stone-200). Pensada para 2 a 6 cifras; con más,
// conviene partirlas en dos franjas.
const COLUMNAS: Record<number, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-3',
  4: 'grid-cols-2 lg:grid-cols-4',
  5: 'grid-cols-2 lg:grid-cols-5 [&>*:last-child]:col-span-2 lg:[&>*:last-child]:col-span-1',
  6: 'grid-cols-2 md:grid-cols-3 xl:grid-cols-6',
};

const porcentaje = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1, signDisplay: 'exceptZero' });

const colorVariacion = (variacion: number, menosEsMejor: boolean): string => {
  if (variacion === 0) return 'text-stone-500';
  const mejora = menosEsMejor ? variacion < 0 : variacion > 0;
  return mejora ? 'text-oliva-700' : 'text-red-700';
};

// Franja de cifras clave (contrato §1): un solo bloque con celdas blancas
// separadas por líneas finas; etiqueta → cifra → variación. Sin íconos.
const FranjaKpi = ({ cifras, cargando = false, celdasCargando, etiqueta }: FranjaKpiProps) => {
  const celdas = cargando ? (celdasCargando ?? (cifras.length || 4)) : cifras.length;
  const columnas = COLUMNAS[celdas] ?? 'grid-cols-2 lg:grid-cols-4';

  return (
    <dl
      aria-label={etiqueta}
      aria-busy={cargando || undefined}
      className={`grid gap-px overflow-hidden rounded-xl border border-stone-200 bg-stone-200 ${columnas}`}
    >
      {cargando
        ? Array.from({ length: celdas }, (_, indice) => (
            <div key={indice} className="bg-white px-4 py-4 sm:px-5" aria-hidden="true">
              <div className="h-4 w-24 rounded bg-stone-100" />
              <div className="mt-2 h-8 w-28 rounded bg-stone-100" />
            </div>
          ))
        : cifras.map((cifra) => (
            <div key={cifra.etiqueta} className="min-w-0 bg-white px-4 py-4 sm:px-5">
              <dt className="text-sm text-stone-500">{cifra.etiqueta}</dt>
              <dd className="mt-1 text-[1.5rem] font-semibold leading-tight tabular-nums text-stone-900 sm:text-[1.75rem]">
                {cifra.valor}
              </dd>
              {cifra.variacion !== undefined && cifra.variacion !== null && Number.isFinite(cifra.variacion) ? (
                <dd className="mt-1 text-xs text-stone-500">
                  <span className={`font-medium tabular-nums ${colorVariacion(cifra.variacion, cifra.menosEsMejor ?? false)}`}>
                    {porcentaje.format(cifra.variacion)} %
                  </span>{' '}
                  {cifra.comparacion ?? 'vs. periodo anterior'}
                </dd>
              ) : (
                cifra.nota && <dd className="mt-1 text-xs text-stone-500">{cifra.nota}</dd>
              )}
            </div>
          ))}
    </dl>
  );
};

export default FranjaKpi;
