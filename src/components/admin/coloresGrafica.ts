// Colores FIJOS de las gráficas del panel (contrato §1), para recharts, que
// necesita el color como texto. No cambian con el tema de temporada (para el
// sitio público sigue utils/paletaGraficas). Una sola serie principal en
// oliva; el periodo anterior en gris; un solo eje; nada de donas.

export const coloresGrafica = {
  /** Serie principal (oliva-600) */
  principal: '#6B7C3E',
  /** Relleno suave de área bajo la serie principal (oliva-600 al 12 %) */
  principalSuave: 'rgba(107, 124, 62, 0.12)',
  /** Periodo anterior (stone-300) */
  anterior: '#D6D3D1',
  /** Rejilla (stone-200) */
  rejilla: '#E7E5E4',
  /** Ejes y etiquetas (stone-500) */
  texto: '#78716C',
} as const;
