import React, { useState, useCallback, useRef } from 'react';
import {
  Upload, Download, FileSpreadsheet, Calculator, Printer, FileDown,
  AlertTriangle, Check, X, Trash2, Info, ChefHat, Scale
} from 'lucide-react';

// ============================================
// TIPOS
// ============================================
interface Ingrediente {
  nombre: string;
  cantidad: number;
  unidad: string;
  costo_unitario: number;
}

interface Receta {
  nombre: string;
  base_porciones: number;
  ingredientes: Ingrediente[];
}

interface ResultadoCalculo {
  ingredientes: (Ingrediente & { cantidad_total: number; costo_total: number })[];
  costo_total: number;
  multiplicador: number;
  receta_nombre: string;
}

// ============================================
// PLANTILLA CSV
// ============================================
const PLANTILLA_CSV = `nombre_receta,base_porciones
Pastel de Ejemplo,12

ingrediente,cantidad,unidad,costo_unitario
Harina Premium,2.5,kg,20.00
Huevo Blanco,8,piezas,3.00
Azúcar Refinada,1.2,kg,30.00
Leche Entera,1.5,litros,28.00
Mantequilla sin sal,0.5,kg,180.00
Extracto de Vainilla,30,ml,0.60`;

// ============================================
// COMPONENTE PRINCIPAL
// ============================================
const SimuladorProduccion: React.FC = () => {
  const [receta, setReceta] = useState<Receta | null>(null);
  const [multiplicador, setMultiplicador] = useState(1);
  const [resultado, setResultado] = useState<ResultadoCalculo | null>(null);
  const [nombreArchivo, setNombreArchivo] = useState('');
  const [error, setError] = useState('');
  const [toast, setToast] = useState<{ msg: string; tipo: 'exito' | 'error' } | null>(null);
  const [arrastrando, setArrastrando] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const mostrarToast = useCallback((m: string, t: 'exito' | 'error') => {
    setToast({ msg: m, tipo: t });
    setTimeout(() => setToast(null), 3000);
  }, []);

  // ============================================
  // DESCARGAR PLANTILLA
  // ============================================
  const descargarPlantilla = () => {
    const blob = new Blob([PLANTILLA_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'plantilla_receta_pier.csv';
    a.click();
    URL.revokeObjectURL(url);
    mostrarToast('Plantilla descargada', 'exito');
  };

  // ============================================
  // PARSEAR CSV
  // ============================================
  const parsearCSV = (contenido: string): Receta | null => {
    try {
      const lineas = contenido.split('\n').map(l => l.trim()).filter(l => l.length > 0);

      // Buscar encabezado de receta
      const idxReceta = lineas.findIndex(l => l.toLowerCase().startsWith('nombre_receta'));
      if (idxReceta === -1) throw new Error('No se encontró el encabezado "nombre_receta,base_porciones"');

      const datosReceta = lineas[idxReceta + 1]?.split(',');
      if (!datosReceta || datosReceta.length < 2) throw new Error('Faltan datos de la receta (nombre y base_porciones)');

      const nombreReceta = datosReceta[0].trim();
      const basePorciones = parseInt(datosReceta[1].trim());
      if (isNaN(basePorciones) || basePorciones <= 0) throw new Error('base_porciones debe ser un número mayor a 0');

      // Buscar encabezado de ingredientes
      const idxIngredientes = lineas.findIndex(l => l.toLowerCase().startsWith('ingrediente,'));
      if (idxIngredientes === -1) throw new Error('No se encontró el encabezado "ingrediente,cantidad,unidad,costo_unitario"');

      const ingredientes: Ingrediente[] = [];
      for (let i = idxIngredientes + 1; i < lineas.length; i++) {
        const partes = lineas[i].split(',');
        if (partes.length < 4) continue;

        const nombre = partes[0].trim();
        const cantidad = parseFloat(partes[1].trim());
        const unidad = partes[2].trim();
        const costoUnitario = parseFloat(partes[3].trim());

        if (!nombre || isNaN(cantidad) || !unidad || isNaN(costoUnitario)) continue;
        if (cantidad <= 0 || costoUnitario < 0) continue;

        ingredientes.push({ nombre, cantidad, unidad, costo_unitario: costoUnitario });
      }

      if (ingredientes.length === 0) throw new Error('No se encontraron ingredientes válidos');

      return { nombre: nombreReceta, base_porciones: basePorciones, ingredientes };
    } catch (err: any) {
      setError(err.message || 'Error al parsear el archivo CSV');
      return null;
    }
  };

  // ============================================
  // CARGAR ARCHIVO
  // ============================================
  const procesarArchivo = (file: File) => {
    if (!file.name.endsWith('.csv')) {
      setError('Solo se aceptan archivos .csv');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const contenido = e.target?.result as string;
      const recetaParsed = parsearCSV(contenido);
      if (recetaParsed) {
        setReceta(recetaParsed);
        setNombreArchivo(file.name);
        setError('');
        setResultado(null);
        setMultiplicador(1);
        mostrarToast(`Receta "${recetaParsed.nombre}" cargada con ${recetaParsed.ingredientes.length} ingredientes`, 'exito');
      }
    };
    reader.onerror = () => setError('Error al leer el archivo');
    reader.readAsText(file);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) procesarArchivo(file);
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setArrastrando(false);
    const file = e.dataTransfer.files[0];
    if (file) procesarArchivo(file);
  };

  // ============================================
  // CALCULAR
  // ============================================
  const calcular = () => {
    if (!receta) {
      mostrarToast('Carga una receta primero', 'error');
      return;
    }
    if (multiplicador <= 0 || multiplicador > 999) {
      mostrarToast('El multiplicador debe ser entre 1 y 999', 'error');
      return;
    }

    const ingredientesCalculados = receta.ingredientes.map(ing => {
      const cantidadTotal = ing.cantidad * multiplicador;
      const costoTotal = cantidadTotal * ing.costo_unitario;
      return { ...ing, cantidad_total: cantidadTotal, costo_total: costoTotal };
    });

    const costoTotal = ingredientesCalculados.reduce((sum, i) => sum + i.costo_total, 0);

    setResultado({
      ingredientes: ingredientesCalculados,
      costo_total: costoTotal,
      multiplicador,
      receta_nombre: receta.nombre,
    });
  };

  // ============================================
  // LIMPIAR
  // ============================================
  const limpiar = () => {
    setReceta(null);
    setResultado(null);
    setNombreArchivo('');
    setError('');
    setMultiplicador(1);
  };

  // ============================================
  // IMPRIMIR
  // ============================================
  const imprimir = () => window.print();

  // ============================================
  // EXPORTAR PDF (genera tabla en nueva ventana para imprimir)
  // ============================================
  const exportarPDF = () => {
    if (!resultado) return;

    const html = `
      <!DOCTYPE html>
      <html><head><title>Simulador - ${resultado.receta_nombre}</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 2rem; color: #333; }
        h1 { color: #6b7c3e; font-size: 1.8rem; margin-bottom: 0.5rem; }
        h2 { color: #666; font-size: 1rem; font-weight: normal; margin-bottom: 2rem; }
        table { width: 100%; border-collapse: collapse; margin-top: 1rem; }
        th { background: #6b7c3e; color: white; padding: 0.8rem; text-align: left; font-size: 0.85rem; text-transform: uppercase; }
        td { padding: 0.8rem; border-bottom: 1px solid #e5e7eb; }
        .right { text-align: right; }
        .total { background: #f5f1ed; font-weight: bold; font-size: 1.1rem; color: #6b7c3e; border-top: 2px solid #6b7c3e; }
        .footer { margin-top: 2rem; padding-top: 1rem; border-top: 1px solid #e5e7eb; color: #999; font-size: 0.8rem; }
      </style></head><body>
      <h1>Pier Repostería — Simulador de Producción</h1>
      <h2>${resultado.multiplicador}x ${resultado.receta_nombre}</h2>
      <table>
        <thead><tr><th>Ingrediente</th><th class="right">Cantidad</th><th class="right">Costo Estimado</th></tr></thead>
        <tbody>
          ${resultado.ingredientes.map(i => `
            <tr>
              <td><strong>${i.nombre}</strong></td>
              <td class="right">${i.cantidad_total.toFixed(2)} ${i.unidad}</td>
              <td class="right">$${i.costo_total.toLocaleString('es-MX', { minimumFractionDigits: 2 })}</td>
            </tr>
          `).join('')}
          <tr class="total">
            <td colspan="2" class="right">COSTO TOTAL DE INSUMOS:</td>
            <td class="right">$${resultado.costo_total.toLocaleString('es-MX', { minimumFractionDigits: 2 })}</td>
          </tr>
        </tbody>
      </table>
      <div class="footer">
        <p>Generado el ${new Date().toLocaleDateString('es-MX', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
        <p>Los datos de la receta no fueron almacenados en ningún servidor.</p>
      </div>
      <script>window.print();</script>
      </body></html>
    `;

    const w = window.open('', '_blank');
    if (w) { w.document.write(html); w.document.close(); }
  };

  // ============================================
  // FORMATEAR MONEDA
  // ============================================
  const fmt = (n: number) => `$${n.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  // ============================================
  // RENDER
  // ============================================
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <ChefHat size={24} className="text-purple-500" />
            Simulador de Producción
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Calculadora de insumos por receta. Sube tu fórmula CSV y proyecta tus compras al instante.
          </p>
        </div>
        {receta && (
          <button
            onClick={limpiar}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-red-600 bg-red-50 border border-red-200 rounded-xl hover:bg-red-100 transition-all"
          >
            <Trash2 size={16} /> Limpiar todo
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ============================================ */}
        {/* COLUMNA IZQUIERDA: CONTROLES                */}
        {/* ============================================ */}
        <div className="space-y-6">
          {/* Card 1: Cargar CSV */}
          <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
            <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2 mb-4">
              <FileSpreadsheet size={20} className="text-purple-500" />
              1. Cargar Receta (CSV)
            </h3>
            <p className="text-xs text-gray-500 mb-4">
              Sube el archivo de <strong>una sola receta</strong> a la vez. Los datos no se guardan en el servidor.
            </p>

            {/* Descargar plantilla */}
            <button
              onClick={descargarPlantilla}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-purple-700 bg-purple-50 border border-purple-200 rounded-xl hover:bg-purple-100 transition-all mb-4"
            >
              <Download size={16} /> Descargar Plantilla Vacía
            </button>

            {/* Zona de drop */}
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setArrastrando(true); }}
              onDragLeave={() => setArrastrando(false)}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
                arrastrando
                  ? 'border-purple-400 bg-purple-50'
                  : nombreArchivo
                    ? 'border-green-300 bg-green-50'
                    : 'border-gray-200 bg-gray-50 hover:border-purple-300 hover:bg-purple-50/50'
              }`}
            >
              <input ref={fileInputRef} type="file" accept=".csv" onChange={handleFileInput} className="hidden" />

              {nombreArchivo ? (
                <>
                  <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Check size={24} className="text-green-600" />
                  </div>
                  <p className="text-sm font-semibold text-green-700">{nombreArchivo}</p>
                  <p className="text-xs text-green-600 mt-1">
                    {receta?.nombre} — {receta?.ingredientes.length} ingredientes — Base: {receta?.base_porciones} porciones
                  </p>
                  <p className="text-xs text-gray-400 mt-2">Clic para cambiar archivo</p>
                </>
              ) : (
                <>
                  <Upload size={32} className="mx-auto text-gray-400 mb-2" />
                  <p className="text-sm font-medium text-gray-600">Arrastra tu receta aquí</p>
                  <p className="text-xs text-gray-400 mt-1">o haz clic para buscar (.csv)</p>
                </>
              )}
            </div>

            {/* Error */}
            {error && (
              <div className="flex items-start gap-2 mt-3 p-3 bg-red-50 border border-red-200 rounded-xl">
                <AlertTriangle size={16} className="text-red-500 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-red-600">{error}</p>
              </div>
            )}
          </div>

          {/* Card 2: Multiplicador */}
          <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
            <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2 mb-4">
              <Scale size={20} className="text-purple-500" />
              2. Multiplicador
            </h3>
            <p className="text-xs text-gray-500 mb-4">
              Indica cuántos lotes o pasteles enteros harás de esta receta.
            </p>

            {/* Receta detectada */}
            <div className="mb-3">
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Receta detectada:</label>
              <input
                type="text"
                value={receta ? `${receta.nombre} (Base ${receta.base_porciones} porciones)` : 'Ninguna receta cargada'}
                disabled
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm bg-gray-50 text-gray-400 cursor-not-allowed"
              />
            </div>

            {/* Cantidad */}
            <div className="mb-4">
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Cantidad a producir:</label>
              <input
                type="number"
                value={multiplicador}
                onChange={(e) => setMultiplicador(Math.max(1, Math.min(999, parseInt(e.target.value) || 1)))}
                min={1}
                max={999}
                disabled={!receta}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-400 focus:ring-1 focus:ring-purple-400 transition-all disabled:bg-gray-50 disabled:cursor-not-allowed"
              />
            </div>

            {/* Botón calcular */}
            <button
              onClick={calcular}
              disabled={!receta}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 text-sm font-bold text-white bg-gradient-to-r from-[#2d1b4e] to-[#3a2260] rounded-xl hover:shadow-lg hover:shadow-purple-500/20 transition-all disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:shadow-none"
            >
              <Calculator size={18} /> Calcular Insumos y Costos
            </button>
          </div>
        </div>

        {/* ============================================ */}
        {/* COLUMNA DERECHA: RESULTADOS                 */}
        {/* ============================================ */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm h-full">
            {resultado ? (
              <div className="p-6">
                {/* Header de resultados */}
                <div className="flex items-start justify-between mb-6">
                  <div>
                    <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                      Resultados de la Explosión
                    </h3>
                    <p className="text-sm text-gray-500 mt-1">
                      Basado en: <strong className="text-purple-700">{resultado.multiplicador}x {resultado.receta_nombre}</strong>
                    </p>
                  </div>
                  <span className="flex items-center gap-1.5 px-3 py-1.5 bg-green-50 text-green-700 text-xs font-semibold rounded-full">
                    <Check size={14} /> Calculado
                  </span>
                </div>

                {/* Tabla de resultados */}
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-100">
                        <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Ingrediente</th>
                        <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Cantidad Requerida</th>
                        <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Costo Estimado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {resultado.ingredientes.map((ing, i) => (
                        <tr key={i} className="hover:bg-gray-50/50 transition-colors">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-gray-800">{ing.nombre}</p>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <span className="font-semibold text-gray-800">
                              {ing.cantidad_total % 1 === 0 ? ing.cantidad_total : ing.cantidad_total.toFixed(2)}
                            </span>
                            <span className="ml-1.5 text-xs bg-pier-arena text-gray-500 px-2 py-0.5 rounded-md">
                              {ing.unidad}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-gray-600">
                            {fmt(ing.costo_total)}
                          </td>
                        </tr>
                      ))}
                      {/* Fila total */}
                      <tr>
                        <td colSpan={2} className="px-4 py-4 text-right font-bold text-gray-800 text-base border-t-2 border-purple-200 bg-purple-50/30">
                          COSTO TOTAL DE INSUMOS:
                        </td>
                        <td className="px-4 py-4 text-right font-bold text-purple-700 text-lg border-t-2 border-purple-200 bg-purple-50/30">
                          {fmt(resultado.costo_total)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Aviso de privacidad */}
                <div className="mt-6 p-4 bg-amber-50 border-l-4 border-amber-400 rounded-r-xl">
                  <p className="text-xs text-amber-700 flex items-start gap-2">
                    <Info size={14} className="flex-shrink-0 mt-0.5" />
                    <span>
                      <strong>Aviso de Privacidad:</strong> Al cerrar o recargar esta página, tu receta y los cálculos se borrarán permanentemente. Te sugerimos imprimir la lista o exportar a PDF.
                    </span>
                  </p>
                </div>

                {/* Botones de acción */}
                <div className="flex justify-end gap-3 mt-6">
                  <button
                    onClick={imprimir}
                    className="flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-all"
                  >
                    <Printer size={16} /> Imprimir
                  </button>
                  <button
                    onClick={exportarPDF}
                    className="flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-gradient-to-r from-[#2d1b4e] to-[#3a2260] rounded-xl hover:shadow-lg hover:shadow-purple-500/20 transition-all"
                  >
                    <FileDown size={16} /> Exportar PDF
                  </button>
                </div>
              </div>
            ) : (
              /* Estado vacío */
              <div className="flex flex-col items-center justify-center h-full min-h-[500px] p-8 text-center">
                <div className="w-20 h-20 bg-purple-50 rounded-2xl flex items-center justify-center mb-4">
                  <ChefHat size={40} className="text-purple-300" />
                </div>
                <h3 className="text-lg font-bold text-gray-400 mb-2">Sin resultados aún</h3>
                <p className="text-sm text-gray-400 max-w-sm">
                  Carga un archivo CSV con tu receta, ajusta el multiplicador y presiona <strong>"Calcular"</strong> para ver la explosión de ingredientes.
                </p>
                <div className="mt-6 p-4 bg-gray-50 rounded-xl max-w-md">
                  <p className="text-xs text-gray-500">
                    <strong>¿Primera vez?</strong> Descarga la plantilla vacía desde el panel izquierdo, llénala con los datos de tu receta en Excel o cualquier editor, y súbela aquí.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ============================================ */}
      {/* TOAST                                       */}
      {/* ============================================ */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50">
          <div className={`flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg border ${
            toast.tipo === 'exito'
              ? 'bg-green-50 border-green-200 text-green-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}>
            {toast.tipo === 'exito' ? <Check size={18} className="text-green-600" /> : <AlertTriangle size={18} className="text-red-600" />}
            <p className="text-sm font-medium">{toast.msg}</p>
            <button onClick={() => setToast(null)} className="ml-2 text-gray-400 hover:text-gray-600">
              <X size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default SimuladorProduccion;