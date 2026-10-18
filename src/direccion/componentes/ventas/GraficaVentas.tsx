import {
  Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis,
  type TooltipContentProps,
} from 'recharts';
import { coloresGrafica } from '../../../components/admin/coloresGrafica';
import { clasesTabla } from '../../../components/admin/clasesTabla';
import { entero, etiquetaEje, etiquetaPunto, pesos, pesosEje } from './utilidadesVentas';

export interface PuntoVentas {
  /** 'YYYY-MM-DD' (por día) o el primer día del mes (por mes) */
  fecha: string;
  ventas: number;
  /** Mismo tramo del periodo anterior (Resumen); null si ese día no tiene par */
  anterior?: number | null;
  /** Pedidos del día (Reportes) */
  pedidos?: number;
}

interface PuntoGrafica extends PuntoVentas {
  /** Texto del eje x */
  eje: string;
  /** Texto del tooltip y de la tabla */
  completa: string;
}

interface GraficaVentasProps {
  puntos: readonly PuntoVentas[];
  /** Un punto por mes (vista Año) en lugar de uno por día */
  porMes?: boolean;
  /** Nombre de la serie actual en la leyenda y la tabla */
  etiquetaActual?: string;
  /** Nombre del periodo anterior (p. ej. "1–17 sep 2026"); sin él, esa serie no se pinta */
  etiquetaAnterior?: string;
  /** Qué muestra la gráfica, para lectores de pantalla */
  descripcion: string;
  alto?: number;
}

// Anillo del color de la tarjeta alrededor del punto activo: se distingue
// aunque cruce la otra línea
const ANILLO = { r: 4, stroke: 'white', strokeWidth: 2 } as const;

const ClaveLinea = ({ clase }: { clase: string }) => (
  <span className={`inline-block h-0.5 w-3 flex-shrink-0 rounded-full ${clase}`} aria-hidden="true" />
);

// Un solo tooltip con todas las series del punto: la cifra manda, el nombre
// de la serie va en gris (contrato §1: serie principal oliva, anterior gris)
const ContenidoTooltip = ({ active, payload }: TooltipContentProps) => {
  const punto = active ? (payload?.[0]?.payload as PuntoGrafica | undefined) : undefined;
  if (!punto) return null;
  const conAnterior = punto.anterior !== undefined;
  return (
    <div className="min-w-[11rem] rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs text-stone-500 shadow-lg">
      <p>{punto.completa}</p>
      <p className="mt-1.5 flex items-center gap-2">
        <ClaveLinea clase="bg-oliva-600" />
        <span className="text-sm font-semibold tabular-nums text-stone-900">{pesos(punto.ventas)}</span>
        {conAnterior && <span>este periodo</span>}
        {punto.pedidos !== undefined && (
          <span>· {entero(punto.pedidos)} {punto.pedidos === 1 ? 'pedido' : 'pedidos'}</span>
        )}
      </p>
      {conAnterior && (
        <p className="mt-1 flex items-center gap-2">
          <ClaveLinea clase="bg-stone-300" />
          <span className="font-medium tabular-nums text-stone-700">
            {punto.anterior === null || punto.anterior === undefined ? 'Sin dato' : pesos(punto.anterior)}
          </span>
          <span>periodo anterior</span>
        </p>
      )}
    </div>
  );
};

// Ventas en el tiempo (contrato §1): área oliva fina para el periodo que se
// ve, línea gris para el mismo tramo del anterior, un solo eje y rejilla
// horizontal tenue. Debajo, los mismos datos en una tabla plegable.
const GraficaVentas = ({
  puntos,
  porMes = false,
  etiquetaActual = 'Ventas',
  etiquetaAnterior,
  descripcion,
  alto = 260,
}: GraficaVentasProps) => {
  const conAnterior = etiquetaAnterior !== undefined;
  const conPedidos = puntos.some((p) => p.pedidos !== undefined);
  const datos: PuntoGrafica[] = puntos.map((p) => ({
    ...p,
    anterior: conAnterior ? (p.anterior ?? null) : undefined,
    eje: etiquetaEje(p.fecha, porMes),
    completa: etiquetaPunto(p.fecha, porMes),
  }));
  const puntoSuelto = datos.length === 1;

  return (
    <div>
      {conAnterior && (
        <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-500" aria-label="Series de la gráfica">
          <li className="flex items-center gap-1.5"><ClaveLinea clase="bg-oliva-600" />{etiquetaActual}</li>
          <li className="flex items-center gap-1.5"><ClaveLinea clase="bg-stone-300" />{etiquetaAnterior}</li>
        </ul>
      )}
      <p className="sr-only">{descripcion}. Los datos completos están en la tabla de abajo.</p>
      <div style={{ height: alto }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={datos} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke={coloresGrafica.rejilla} />
            <XAxis
              dataKey="eje"
              tick={{ fill: coloresGrafica.texto, fontSize: 12 }}
              tickLine={false}
              axisLine={{ stroke: coloresGrafica.rejilla }}
              interval="preserveStartEnd"
              minTickGap={20}
            />
            <YAxis
              tickFormatter={pesosEje}
              tick={{ fill: coloresGrafica.texto, fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              width={60}
              allowDecimals={false}
            />
            <Tooltip
              content={ContenidoTooltip}
              cursor={{ stroke: coloresGrafica.texto, strokeOpacity: 0.35, strokeWidth: 1 }}
              isAnimationActive={false}
            />
            {conAnterior && (
              <Line
                type="monotone"
                dataKey="anterior"
                name={etiquetaAnterior}
                stroke={coloresGrafica.anterior}
                strokeWidth={2}
                dot={false}
                activeDot={{ ...ANILLO, fill: coloresGrafica.anterior }}
                isAnimationActive={false}
              />
            )}
            <Area
              type="monotone"
              dataKey="ventas"
              name={etiquetaActual}
              stroke={coloresGrafica.principal}
              strokeWidth={2}
              fill={coloresGrafica.principalSuave}
              fillOpacity={1}
              dot={puntoSuelto ? { ...ANILLO, fill: coloresGrafica.principal } : false}
              activeDot={{ ...ANILLO, fill: coloresGrafica.principal }}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-3">
        <summary className="cursor-pointer text-sm font-medium text-stone-600 hover:text-stone-900">
          Ver los datos en tabla
        </summary>
        <div className="mt-2 max-h-72 overflow-auto rounded-lg border border-stone-200">
          <table className={clasesTabla.tabla}>
            <thead className={`sticky top-0 ${clasesTabla.cabecera}`}>
              <tr>
                <th scope="col" className={clasesTabla.th}>{porMes ? 'Mes' : 'Día'}</th>
                <th scope="col" className={clasesTabla.thNumero}>{etiquetaActual}</th>
                {conAnterior && <th scope="col" className={clasesTabla.thNumero}>{etiquetaAnterior}</th>}
                {conPedidos && <th scope="col" className={clasesTabla.thNumero}>Pedidos</th>}
              </tr>
            </thead>
            <tbody className={clasesTabla.cuerpo}>
              {datos.map((p) => (
                <tr key={p.fecha} className={clasesTabla.fila}>
                  <td className={`${clasesTabla.td} whitespace-nowrap`}>{p.completa}</td>
                  <td className={clasesTabla.tdNumero}>{pesos(p.ventas)}</td>
                  {conAnterior && (
                    <td className={clasesTabla.tdNumero}>
                      {p.anterior === null || p.anterior === undefined ? '—' : pesos(p.anterior)}
                    </td>
                  )}
                  {conPedidos && <td className={clasesTabla.tdNumero}>{entero(p.pedidos ?? 0)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
};

export default GraficaVentas;
