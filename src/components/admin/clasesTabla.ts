// Estilo de tabla del panel (contrato §1): encabezado stone-50 con texto
// xs gris, filas separadas por líneas stone-100, hover stone-50 y cifras
// alineadas a la derecha con tabular-nums. Uso:
//
// <div className={clasesTabla.contenedor}>
//   <table className={clasesTabla.tabla}>
//     <thead className={clasesTabla.cabecera}>
//       <tr><th scope="col" className={clasesTabla.th}>Producto</th>
//           <th scope="col" className={clasesTabla.thNumero}>Ventas</th></tr>
//     </thead>
//     <tbody className={clasesTabla.cuerpo}>
//       <tr className={clasesTabla.fila}>
//         <td className={clasesTabla.tdPrincipal}>Pastel de chocolate</td>
//         <td className={clasesTabla.tdNumero}>$1,250.00</td></tr>
//     </tbody>
//   </table>
// </div>
//
// El contenedor ya trae el borde y el redondeado de tarjeta; si la tabla va
// dentro de una tarjeta-admin, usa `contenedorInterno` (sin borde propio).
// Ambos son `relative`: así lo que va con position:absolute dentro de la
// tabla (p. ej. un <span className="sr-only"> en un th) queda dentro del
// desplazamiento y no ensancha la página en teléfono.

export const clasesTabla = {
  contenedor: 'relative overflow-x-auto rounded-xl border border-stone-200 bg-white',
  contenedorInterno: 'relative overflow-x-auto',
  tabla: 'w-full text-left text-sm',
  cabecera: 'border-b border-stone-200 bg-stone-50',
  th: 'whitespace-nowrap px-4 py-2.5 text-xs font-medium text-stone-500',
  thNumero: 'whitespace-nowrap px-4 py-2.5 text-right text-xs font-medium text-stone-500',
  cuerpo: 'divide-y divide-stone-100',
  fila: 'transition-colors hover:bg-stone-50',
  /** Fila elegida (p. ej. el mensaje abierto): el tono suave del acento */
  filaSeleccionada: 'bg-acento/5',
  td: 'px-4 py-3 text-stone-700',
  /** Primera columna o dato principal de la fila */
  tdPrincipal: 'px-4 py-3 font-medium text-stone-900',
  tdNumero: 'whitespace-nowrap px-4 py-3 text-right tabular-nums text-stone-700',
} as const;
