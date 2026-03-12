import React, { useState, useMemo, useCallback } from 'react';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  X,
  Eye,
  EyeOff,
  GripVertical,
  AlertTriangle,
  Check,
  Image as ImageIcon,
  Tags,
  Package,
  Filter
} from 'lucide-react';

// ============================================
// TIPOS - Coinciden con tabla PostgreSQL: categorias
// ============================================
interface Categoria {
  id: number;
  nombre: string;
  descripcion: string;
  imagen_url: string;
  orden: number;
  activo: boolean;
  created_at: string;
  updated_at: string;
  // Campo calculado (no está en BD, se calcula en frontend)
  totalProductos: number;
}

interface FormCategoria {
  nombre: string;
  descripcion: string;
  imagen_url: string;
  orden: number;
  activo: boolean;
}

// ============================================
// DATOS MOCK - Coinciden con categorías de ProductosCliente.tsx
// ============================================
const categoriasMock: Categoria[] = [
  {
    id: 1,
    nombre: 'Pasteles',
    descripcion: 'Pasteles artesanales elaborados con ingredientes de primera calidad. Desde tres leches hasta opciones de chocolate y frutas.',
    imagen_url: '/productos/tresleches.jpg',
    orden: 1,
    activo: true,
    created_at: '2025-09-15T10:00:00',
    updated_at: '2026-02-20T14:30:00',
    totalProductos: 10
  },
  {
    id: 2,
    nombre: 'Cheesecakes',
    descripcion: 'Cheesecakes cremosos con variedad de toppings: Oreo, frutas, Ferrero, Snickers y más.',
    imagen_url: '/productos/csoreo.jpg',
    orden: 2,
    activo: true,
    created_at: '2025-09-15T10:05:00',
    updated_at: '2026-02-18T09:15:00',
    totalProductos: 6
  },
  {
    id: 3,
    nombre: 'Pays',
    descripcion: 'Pays de queso artesanales con frutas frescas de temporada: piña, plátano, manzana.',
    imagen_url: '/productos/paypina.jpg',
    orden: 3,
    activo: true,
    created_at: '2025-09-15T10:10:00',
    updated_at: '2026-01-25T11:00:00',
    totalProductos: 3
  },
  {
    id: 4,
    nombre: 'Postres',
    descripcion: 'Postres tradicionales mexicanos: chocoflan, flan napolitano, mostachones y más delicias.',
    imagen_url: '/productos/chocoflan.jpg',
    orden: 4,
    activo: true,
    created_at: '2025-09-15T10:15:00',
    updated_at: '2026-02-10T16:45:00',
    totalProductos: 4
  },
  {
    id: 5,
    nombre: 'Cafetería',
    descripcion: 'Bebidas de café de grano seleccionado, frappes, lattes y chocolate caliente artesanal.',
    imagen_url: '/productos/capuccino.jpg',
    orden: 5,
    activo: true,
    created_at: '2025-09-15T10:20:00',
    updated_at: '2026-02-15T08:30:00',
    totalProductos: 6
  },
];

// ============================================
// FORMULARIO VACÍO POR DEFECTO
// ============================================
const formVacio: FormCategoria = {
  nombre: '',
  descripcion: '',
  imagen_url: '',
  orden: 0,
  activo: true,
};

// ============================================
// COMPONENTE PRINCIPAL
// ============================================
const GestionCategorias: React.FC = () => {
  // Estado principal
  const [categorias, setCategorias] = useState<Categoria[]>(categoriasMock);
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState<'todos' | 'activo' | 'inactivo'>('todos');

  // Estado del modal
  const [modalAbierto, setModalAbierto] = useState(false);
  const [modoEdicion, setModoEdicion] = useState(false);
  const [categoriaEditando, setCategoriaEditando] = useState<number | null>(null);
  const [form, setForm] = useState<FormCategoria>(formVacio);
  const [erroresForm, setErroresForm] = useState<Partial<Record<keyof FormCategoria, string>>>({});

  // Estado de confirmación de eliminar
  const [modalEliminar, setModalEliminar] = useState(false);
  const [categoriaEliminar, setCategoriaEliminar] = useState<Categoria | null>(null);

  // Estado de feedback
  const [toast, setToast] = useState<{ mensaje: string; tipo: 'exito' | 'error' } | null>(null);

  // ============================================
  // FILTRADO
  // ============================================
  const categoriasFiltradas = useMemo(() => {
    return categorias.filter(cat => {
      const matchBusqueda = cat.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
                            cat.descripcion.toLowerCase().includes(busqueda.toLowerCase());
      const matchEstado = filtroEstado === 'todos' ||
                          (filtroEstado === 'activo' && cat.activo) ||
                          (filtroEstado === 'inactivo' && !cat.activo);
      return matchBusqueda && matchEstado;
    }).sort((a, b) => a.orden - b.orden);
  }, [categorias, busqueda, filtroEstado]);

  // ============================================
  // TOAST
  // ============================================
  const mostrarToast = useCallback((mensaje: string, tipo: 'exito' | 'error') => {
    setToast({ mensaje, tipo });
    setTimeout(() => setToast(null), 3000);
  }, []);

  // ============================================
  // VALIDACIÓN DEL FORMULARIO
  // ============================================
  const validarForm = (): boolean => {
    const errores: Partial<Record<keyof FormCategoria, string>> = {};

    if (!form.nombre.trim()) {
      errores.nombre = 'El nombre es obligatorio';
    } else if (form.nombre.trim().length < 3) {
      errores.nombre = 'Mínimo 3 caracteres';
    } else {
      // Verificar nombre único (excepto si es edición del mismo)
      const existe = categorias.find(
        c => c.nombre.toLowerCase() === form.nombre.trim().toLowerCase() && c.id !== categoriaEditando
      );
      if (existe) {
        errores.nombre = 'Ya existe una categoría con ese nombre';
      }
    }

    if (!form.descripcion.trim()) {
      errores.descripcion = 'La descripción es obligatoria';
    } else if (form.descripcion.trim().length < 10) {
      errores.descripcion = 'Mínimo 10 caracteres';
    }

    if (form.orden < 0) {
      errores.orden = 'El orden debe ser positivo';
    }

    setErroresForm(errores);
    return Object.keys(errores).length === 0;
  };

  // ============================================
  // ACCIONES CRUD
  // ============================================
  const abrirCrear = () => {
    setForm({
      ...formVacio,
      orden: categorias.length + 1
    });
    setErroresForm({});
    setModoEdicion(false);
    setCategoriaEditando(null);
    setModalAbierto(true);
  };

  const abrirEditar = (categoria: Categoria) => {
    setForm({
      nombre: categoria.nombre,
      descripcion: categoria.descripcion,
      imagen_url: categoria.imagen_url,
      orden: categoria.orden,
      activo: categoria.activo,
    });
    setErroresForm({});
    setModoEdicion(true);
    setCategoriaEditando(categoria.id);
    setModalAbierto(true);
  };

  const guardarCategoria = () => {
    if (!validarForm()) return;

    const ahora = new Date().toISOString();

    if (modoEdicion && categoriaEditando) {
      // Editar existente
      setCategorias(prev =>
        prev.map(cat =>
          cat.id === categoriaEditando
            ? {
                ...cat,
                nombre: form.nombre.trim(),
                descripcion: form.descripcion.trim(),
                imagen_url: form.imagen_url,
                orden: form.orden,
                activo: form.activo,
                updated_at: ahora,
              }
            : cat
        )
      );
      mostrarToast(`Categoría "${form.nombre.trim()}" actualizada exitosamente`, 'exito');
    } else {
      // Crear nueva
      const nuevaCategoria: Categoria = {
        id: Math.max(...categorias.map(c => c.id), 0) + 1,
        nombre: form.nombre.trim(),
        descripcion: form.descripcion.trim(),
        imagen_url: form.imagen_url || '/productos/placeholder.jpg',
        orden: form.orden,
        activo: form.activo,
        created_at: ahora,
        updated_at: ahora,
        totalProductos: 0,
      };
      setCategorias(prev => [...prev, nuevaCategoria]);
      mostrarToast(`Categoría "${form.nombre.trim()}" creada exitosamente`, 'exito');
    }

    setModalAbierto(false);
  };

  const confirmarEliminar = (categoria: Categoria) => {
    setCategoriaEliminar(categoria);
    setModalEliminar(true);
  };

  const eliminarCategoria = () => {
    if (!categoriaEliminar) return;

    if (categoriaEliminar.totalProductos > 0) {
      mostrarToast(`No se puede eliminar "${categoriaEliminar.nombre}" porque tiene ${categoriaEliminar.totalProductos} productos asociados`, 'error');
      setModalEliminar(false);
      setCategoriaEliminar(null);
      return;
    }

    setCategorias(prev => prev.filter(c => c.id !== categoriaEliminar.id));
    mostrarToast(`Categoría "${categoriaEliminar.nombre}" eliminada`, 'exito');
    setModalEliminar(false);
    setCategoriaEliminar(null);
  };

  const toggleEstado = (id: number) => {
    setCategorias(prev =>
      prev.map(cat =>
        cat.id === id
          ? { ...cat, activo: !cat.activo, updated_at: new Date().toISOString() }
          : cat
      )
    );
    const cat = categorias.find(c => c.id === id);
    if (cat) {
      mostrarToast(
        `Categoría "${cat.nombre}" ${cat.activo ? 'desactivada' : 'activada'}`,
        'exito'
      );
    }
  };

  // ============================================
  // HELPERS
  // ============================================
  const formatearFecha = (fechaStr: string): string => {
    return new Date(fechaStr).toLocaleDateString('es-MX', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  // ============================================
  // ESTADÍSTICAS
  // ============================================
  const stats = useMemo(() => ({
    total: categorias.length,
    activas: categorias.filter(c => c.activo).length,
    inactivas: categorias.filter(c => !c.activo).length,
    totalProductos: categorias.reduce((sum, c) => sum + c.totalProductos, 0),
  }), [categorias]);

  // ============================================
  // RENDER
  // ============================================
  return (
    <div className="space-y-6">
      {/* ============================================ */}
      {/* HEADER CON ESTADÍSTICAS                     */}
      {/* ============================================ */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Categorías</h2>
          <p className="text-sm text-gray-500 mt-1">
            Administra las categorías del catálogo de productos
          </p>
        </div>
        <button
          onClick={abrirCrear}
          className="flex items-center gap-2 bg-pier-verde text-white px-5 py-2.5 rounded-xl font-medium hover:bg-pier-verde-oscuro transition-colors shadow-lg shadow-pier-verde/20"
        >
          <Plus size={18} />
          Nueva Categoría
        </button>
      </div>

      {/* Tarjetas de estadísticas */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-pier-verde/10 rounded-lg flex items-center justify-center">
              <Tags size={20} className="text-pier-verde" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-800">{stats.total}</p>
              <p className="text-xs text-gray-500">Total</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center">
              <Eye size={20} className="text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-800">{stats.activas}</p>
              <p className="text-xs text-gray-500">Activas</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
              <EyeOff size={20} className="text-gray-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-800">{stats.inactivas}</p>
              <p className="text-xs text-gray-500">Inactivas</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-pier-dorado/10 rounded-lg flex items-center justify-center">
              <Package size={20} className="text-pier-dorado" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-800">{stats.totalProductos}</p>
              <p className="text-xs text-gray-500">Productos</p>
            </div>
          </div>
        </div>
      </div>

      {/* ============================================ */}
      {/* BARRA DE BÚSQUEDA Y FILTROS                 */}
      {/* ============================================ */}
      <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-3">
          {/* Búsqueda */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input
              type="text"
              placeholder="Buscar categorías por nombre o descripción..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde focus:ring-1 focus:ring-pier-verde transition-all"
            />
            {busqueda && (
              <button
                onClick={() => setBusqueda('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Filtro estado */}
          <div className="flex items-center gap-2">
            <Filter size={16} className="text-gray-400" />
            <select
              value={filtroEstado}
              onChange={(e) => setFiltroEstado(e.target.value as typeof filtroEstado)}
              className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:border-pier-verde cursor-pointer"
            >
              <option value="todos">Todos los estados</option>
              <option value="activo">Activas</option>
              <option value="inactivo">Inactivas</option>
            </select>
          </div>
        </div>

        {/* Contador de resultados */}
        <p className="text-xs text-gray-400 mt-3">
          Mostrando {categoriasFiltradas.length} de {categorias.length} categorías
        </p>
      </div>

      {/* ============================================ */}
      {/* TABLA DE CATEGORÍAS                         */}
      {/* ============================================ */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        {categoriasFiltradas.length === 0 ? (
          <div className="py-16 text-center">
            <Tags size={48} className="mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-semibold text-gray-500 mb-1">No se encontraron categorías</h3>
            <p className="text-sm text-gray-400">
              {busqueda ? 'Intenta con otro término de búsqueda' : 'Crea tu primera categoría'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="text-left px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Orden
                  </th>
                  <th className="text-left px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Categoría
                  </th>
                  <th className="text-left px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider hidden md:table-cell">
                    Descripción
                  </th>
                  <th className="text-center px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Productos
                  </th>
                  <th className="text-center px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Estado
                  </th>
                  <th className="text-left px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider hidden lg:table-cell">
                    Actualizado
                  </th>
                  <th className="text-right px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {categoriasFiltradas.map((categoria) => (
                  <tr
                    key={categoria.id}
                    className="hover:bg-pier-arena/20 transition-colors"
                  >
                    {/* Orden */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-gray-400">
                        <GripVertical size={16} className="cursor-grab" />
                        <span className="text-sm font-medium">{categoria.orden}</span>
                      </div>
                    </td>

                    {/* Categoría (imagen + nombre) */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0">
                          <img
                            src={categoria.imagen_url}
                            alt={categoria.nombre}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=100';
                            }}
                          />
                        </div>
                        <div>
                          <p className="font-semibold text-gray-800">{categoria.nombre}</p>
                          <p className="text-xs text-gray-400">ID: {categoria.id}</p>
                        </div>
                      </div>
                    </td>

                    {/* Descripción */}
                    <td className="px-6 py-4 hidden md:table-cell">
                      <p className="text-sm text-gray-600 line-clamp-2 max-w-xs">
                        {categoria.descripcion}
                      </p>
                    </td>

                    {/* Productos */}
                    <td className="px-6 py-4 text-center">
                      <span className="inline-flex items-center gap-1 text-sm font-medium text-gray-700 bg-gray-100 px-2.5 py-1 rounded-lg">
                        <Package size={14} />
                        {categoria.totalProductos}
                      </span>
                    </td>

                    {/* Estado */}
                    <td className="px-6 py-4 text-center">
                      <button
                        onClick={() => toggleEstado(categoria.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                          categoria.activo
                            ? 'bg-green-50 text-green-700 hover:bg-green-100'
                            : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                        }`}
                      >
                        {categoria.activo ? (
                          <>
                            <span className="w-1.5 h-1.5 bg-green-500 rounded-full" />
                            Activa
                          </>
                        ) : (
                          <>
                            <span className="w-1.5 h-1.5 bg-gray-400 rounded-full" />
                            Inactiva
                          </>
                        )}
                      </button>
                    </td>

                    {/* Fecha actualizado */}
                    <td className="px-6 py-4 hidden lg:table-cell">
                      <p className="text-sm text-gray-500">{formatearFecha(categoria.updated_at)}</p>
                    </td>

                    {/* Acciones */}
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => abrirEditar(categoria)}
                          className="p-2 text-gray-400 hover:text-pier-verde hover:bg-pier-verde/10 rounded-lg transition-all"
                          title="Editar"
                        >
                          <Edit3 size={16} />
                        </button>
                        <button
                          onClick={() => confirmarEliminar(categoria)}
                          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                          title="Eliminar"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ============================================ */}
      {/* MODAL CREAR / EDITAR                        */}
      {/* ============================================ */}
      {modalAbierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Overlay */}
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setModalAbierto(false)}
          />

          {/* Modal */}
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            {/* Header del modal */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <div>
                <h3 className="text-lg font-bold text-gray-800">
                  {modoEdicion ? 'Editar Categoría' : 'Nueva Categoría'}
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  {modoEdicion ? 'Modifica los datos de la categoría' : 'Completa los datos para crear una nueva categoría'}
                </p>
              </div>
              <button
                onClick={() => setModalAbierto(false)}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-all"
              >
                <X size={18} />
              </button>
            </div>

            {/* Formulario */}
            <div className="px-6 py-5 space-y-5">
              {/* Nombre */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Nombre de la categoría <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.nombre}
                  onChange={(e) => {
                    setForm(prev => ({ ...prev, nombre: e.target.value }));
                    if (erroresForm.nombre) setErroresForm(prev => ({ ...prev, nombre: undefined }));
                  }}
                  placeholder="Ej: Pasteles, Cheesecakes, Cafetería..."
                  className={`w-full px-4 py-2.5 border rounded-xl text-sm focus:outline-none transition-all ${
                    erroresForm.nombre
                      ? 'border-red-300 focus:border-red-500 focus:ring-1 focus:ring-red-500'
                      : 'border-gray-200 focus:border-pier-verde focus:ring-1 focus:ring-pier-verde'
                  }`}
                />
                {erroresForm.nombre && (
                  <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                    <AlertTriangle size={12} />
                    {erroresForm.nombre}
                  </p>
                )}
              </div>

              {/* Descripción */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Descripción <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={form.descripcion}
                  onChange={(e) => {
                    setForm(prev => ({ ...prev, descripcion: e.target.value }));
                    if (erroresForm.descripcion) setErroresForm(prev => ({ ...prev, descripcion: undefined }));
                  }}
                  placeholder="Describe brevemente esta categoría de productos..."
                  rows={3}
                  className={`w-full px-4 py-2.5 border rounded-xl text-sm focus:outline-none transition-all resize-none ${
                    erroresForm.descripcion
                      ? 'border-red-300 focus:border-red-500 focus:ring-1 focus:ring-red-500'
                      : 'border-gray-200 focus:border-pier-verde focus:ring-1 focus:ring-pier-verde'
                  }`}
                />
                <div className="flex justify-between mt-1">
                  {erroresForm.descripcion ? (
                    <p className="text-xs text-red-500 flex items-center gap-1">
                      <AlertTriangle size={12} />
                      {erroresForm.descripcion}
                    </p>
                  ) : (
                    <span />
                  )}
                  <p className="text-xs text-gray-400">{form.descripcion.length} caracteres</p>
                </div>
              </div>

              {/* Imagen */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Imagen de la categoría
                </label>
                <div className="flex items-center gap-4">
                  {/* Preview */}
                  <div className="w-20 h-20 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0 border-2 border-dashed border-gray-200">
                    {form.imagen_url ? (
                      <img
                        src={form.imagen_url}
                        alt="Preview"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = '';
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-gray-400">
                        <ImageIcon size={24} />
                      </div>
                    )}
                  </div>

                  {/* Input URL */}
                  <div className="flex-1">
                    <input
                      type="text"
                      value={form.imagen_url}
                      onChange={(e) => setForm(prev => ({ ...prev, imagen_url: e.target.value }))}
                      placeholder="URL de la imagen o ruta local"
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde focus:ring-1 focus:ring-pier-verde transition-all"
                    />
                    <p className="text-[11px] text-gray-400 mt-1">
                      Formatos: JPG, PNG, WebP. Se conectará con Cloudinary después.
                    </p>
                  </div>
                </div>
              </div>

              {/* Orden y Estado en fila */}
              <div className="grid grid-cols-2 gap-4">
                {/* Orden */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                    Orden de visualización
                  </label>
                  <input
                    type="number"
                    value={form.orden}
                    onChange={(e) => setForm(prev => ({ ...prev, orden: parseInt(e.target.value) || 0 }))}
                    min={1}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde focus:ring-1 focus:ring-pier-verde transition-all"
                  />
                  {erroresForm.orden && (
                    <p className="text-xs text-red-500 mt-1">{erroresForm.orden}</p>
                  )}
                </div>

                {/* Estado */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                    Estado
                  </label>
                  <button
                    type="button"
                    onClick={() => setForm(prev => ({ ...prev, activo: !prev.activo }))}
                    className={`w-full px-4 py-2.5 rounded-xl text-sm font-medium border transition-all flex items-center justify-center gap-2 ${
                      form.activo
                        ? 'bg-green-50 border-green-200 text-green-700 hover:bg-green-100'
                        : 'bg-gray-50 border-gray-200 text-gray-500 hover:bg-gray-100'
                    }`}
                  >
                    {form.activo ? (
                      <>
                        <Eye size={16} />
                        Activa (visible)
                      </>
                    ) : (
                      <>
                        <EyeOff size={16} />
                        Inactiva (oculta)
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Footer del modal */}
            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-100 bg-gray-50/50">
              <button
                onClick={() => setModalAbierto(false)}
                className="px-5 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-all"
              >
                Cancelar
              </button>
              <button
                onClick={guardarCategoria}
                className="flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-pier-verde rounded-xl hover:bg-pier-verde-oscuro transition-all shadow-lg shadow-pier-verde/20"
              >
                <Check size={16} />
                {modoEdicion ? 'Guardar Cambios' : 'Crear Categoría'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================ */}
      {/* MODAL CONFIRMAR ELIMINAR                    */}
      {/* ============================================ */}
      {modalEliminar && categoriaEliminar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => { setModalEliminar(false); setCategoriaEliminar(null); }}
          />

          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center">
            <div className="w-14 h-14 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Trash2 size={24} className="text-red-500" />
            </div>

            <h3 className="text-lg font-bold text-gray-800 mb-2">
              Eliminar categoría
            </h3>

            <p className="text-sm text-gray-500 mb-1">
              ¿Estás seguro de eliminar la categoría
            </p>
            <p className="text-sm font-bold text-gray-800 mb-1">
              "{categoriaEliminar.nombre}"?
            </p>

            {categoriaEliminar.totalProductos > 0 && (
              <div className="mt-3 p-3 bg-amber-50 rounded-xl border border-amber-100">
                <p className="text-xs text-amber-700 flex items-center justify-center gap-1.5">
                  <AlertTriangle size={14} />
                  Esta categoría tiene {categoriaEliminar.totalProductos} productos asociados.
                  No se puede eliminar.
                </p>
              </div>
            )}

            <p className="text-xs text-gray-400 mt-3">
              Esta acción no se puede deshacer.
            </p>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => { setModalEliminar(false); setCategoriaEliminar(null); }}
                className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200 transition-all"
              >
                Cancelar
              </button>
              <button
                onClick={eliminarCategoria}
                disabled={categoriaEliminar.totalProductos > 0}
                className={`flex-1 px-4 py-2.5 text-sm font-medium rounded-xl transition-all ${
                  categoriaEliminar.totalProductos > 0
                    ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                    : 'bg-red-500 text-white hover:bg-red-600'
                }`}
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================ */}
      {/* TOAST DE FEEDBACK                           */}
      {/* ============================================ */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-5">
          <div className={`flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg border ${
            toast.tipo === 'exito'
              ? 'bg-green-50 border-green-200 text-green-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}>
            {toast.tipo === 'exito' ? (
              <Check size={18} className="text-green-600" />
            ) : (
              <AlertTriangle size={18} className="text-red-600" />
            )}
            <p className="text-sm font-medium">{toast.mensaje}</p>
            <button
              onClick={() => setToast(null)}
              className="ml-2 text-gray-400 hover:text-gray-600"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default GestionCategorias;