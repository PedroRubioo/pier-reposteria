import { useState, useEffect, useMemo, useCallback } from 'react';
import { Plus, Search, Pencil, Trash2, X, Eye, EyeOff, Image as ImageIcon, Tags } from 'lucide-react';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import EncabezadoPagina from '../../components/admin/EncabezadoPagina';
import Boton from '../../components/admin/Boton';
import Insignia from '../../components/admin/Insignia';
import EstadoVacio from '../../components/admin/EstadoVacio';
import Aviso from '../../components/admin/Aviso';
import Dialogo from '../../components/admin/Dialogo';
import Segmentado, { type OpcionSegmentado } from '../../components/admin/Segmentado';
import { clasesTabla } from '../../components/admin/clasesTabla';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// ============================================
// TIPOS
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

type FiltroEstado = 'todos' | 'activo' | 'inactivo';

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

const OPCIONES_ESTADO: readonly OpcionSegmentado<FiltroEstado>[] = [
  { valor: 'todos', etiqueta: 'Todas' },
  { valor: 'activo', etiqueta: 'Visibles' },
  { valor: 'inactivo', etiqueta: 'Ocultas' },
];

// Campos del formulario con el sistema de diseño del panel (contrato §1)
const BASE_CAMPO =
  'rounded-lg border bg-white px-3 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-1';
const campo = (error?: string) =>
  `${BASE_CAMPO} ${error ? 'border-red-300 focus:border-red-600 focus:ring-red-600' : 'border-stone-300 focus:border-acento focus:ring-acento'}`;
const ETIQUETA = 'mb-1.5 block text-sm font-medium text-stone-700';
const BOTON_ICONO =
  'inline-flex h-8 w-8 items-center justify-center rounded-lg text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-900';

/** Foto pequeña de la categoría; sin foto (o si no carga) queda un recuadro gris */
const Miniatura = ({ url }: { url: string }) => (
  <div className="relative h-10 w-10 flex-shrink-0 overflow-hidden rounded-lg bg-stone-100">
    <ImageIcon size={16} className="absolute inset-0 m-auto text-stone-400" aria-hidden="true" />
    {url && (
      <img
        src={url}
        alt=""
        loading="lazy"
        className="relative h-full w-full object-cover"
        onError={(e) => { e.currentTarget.style.display = 'none'; }}
      />
    )}
  </div>
);

interface GestionCategoriasProps {
  /** Dentro de las pestañas de Dirección › Productos: sin h1 propio y con
   *  "Nueva categoría" en la barra de filtros */
  incrustada?: boolean;
}

// ============================================
// COMPONENTE PRINCIPAL
// ============================================
const GestionCategorias = ({ incrustada = false }: GestionCategoriasProps) => {
  // Estado principal
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [cargando, setCargando] = useState(true);

  const getToken = () => localStorage.getItem('pierreposteria_token');
  const authHeaders = () => ({ 'Authorization': `Bearer ${getToken()}`, 'Content-Type': 'application/json' });

  const [subiendoImagen, setSubiendoImagen] = useState(false);

  const subirImagen = async (file: File): Promise<string | null> => {
    setSubiendoImagen(true);
    try {
      const formData = new FormData();
      formData.append('imagen', file);
      formData.append('tipo', 'categoria');
      const res = await fetch(`${API_URL}/api/upload/imagen`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${getToken()}` },
        body: formData
      });
      const data = await res.json();
      if (data.success) return data.imagen.url;
      return null;
    } catch { return null; }
    finally { setSubiendoImagen(false); }
  };

  const cargarCategorias = async () => {
    try {
      // Con token: el service worker no guarda en caché las peticiones
      // autenticadas, así el panel siempre muestra los datos actuales
      const lectura = { headers: { 'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}` } };
      const [catRes, prodRes] = await Promise.all([
        fetch(`${API_URL}/api/categorias`, lectura),
        fetch(`${API_URL}/api/productos`, lectura)
      ]);
      const catData = await catRes.json();
      const prodData = await prodRes.json();
      if (catData.success) {
        const conteos: Record<string, number> = {};
        if (prodData.success) prodData.productos.forEach((p: {categoria: string}) => { conteos[p.categoria] = (conteos[p.categoria] || 0) + 1; });
        setCategorias(catData.categorias.map((c: Record<string, string | number | boolean | null>) => ({
          id: c.id, nombre: c.nombre || '', descripcion: c.descripcion || '', imagen_url: c.imagen_url || '',
          orden: c.orden || 0, activo: c.activo !== false, created_at: String(c.created_at || ''), updated_at: String(c.updated_at || ''),
          totalProductos: conteos[String(c.nombre)] || 0,
        })));
      }
    } catch { console.error('Error cargando categorías'); }
    finally { setCargando(false); }
  };

  useEffect(() => { cargarCategorias(); }, []);

  // Datos al momento: se refrescan solos sin recargar la página
  useAutoRefresh(cargarCategorias, 60000);

  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState<FiltroEstado>('todos');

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

  const guardarCategoria = async () => {
    if (!validarForm()) return;
    try {
      const body = { nombre: form.nombre.trim(), descripcion: form.descripcion.trim(), imagen_url: form.imagen_url, orden: form.orden, activo: form.activo };
      const url = modoEdicion ? `${API_URL}/api/categorias/${categoriaEditando}` : `${API_URL}/api/categorias`;
      const method = modoEdicion ? 'PUT' : 'POST';
      const res = await fetch(url, { method, headers: authHeaders(), body: JSON.stringify(body) });
      const data = await res.json();
      if (data.success) { mostrarToast(modoEdicion ? 'Categoría actualizada' : 'Categoría creada', 'exito'); cargarCategorias(); }
      else mostrarToast(data.message || 'Error', 'error');
    } catch { mostrarToast('Error de conexión', 'error'); }
    setModalAbierto(false);
  };

  const confirmarEliminar = (categoria: Categoria) => {
    setCategoriaEliminar(categoria);
    setModalEliminar(true);
  };

  const cerrarEliminar = () => { setModalEliminar(false); setCategoriaEliminar(null); };

  // DELETE no borra la fila: desactiva la categoría (activo = false). Se
  // conserva su historial y se puede volver a activar desde la tabla.
  const eliminarCategoria = async () => {
    if (!categoriaEliminar) return;
    if (categoriaEliminar.totalProductos > 0) {
      mostrarToast(`No se puede eliminar "${categoriaEliminar.nombre}" porque tiene ${categoriaEliminar.totalProductos} productos asociados`, 'error');
      setModalEliminar(false); setCategoriaEliminar(null); return;
    }
    try {
      const res = await fetch(`${API_URL}/api/categorias/${categoriaEliminar.id}`, { method: 'DELETE', headers: authHeaders() });
      const data = await res.json();
      if (data.success) {
        setCategorias(prev => prev.map(c => c.id === categoriaEliminar.id ? { ...c, activo: false, updated_at: new Date().toISOString() } : c));
        mostrarToast(`"${categoriaEliminar.nombre}" se eliminó de la tienda y quedó como oculta`, 'exito');
      }
      else mostrarToast(data.message || 'Error', 'error');
    } catch { mostrarToast('Error de conexión', 'error'); }
    setModalEliminar(false); setCategoriaEliminar(null);
  };

  const toggleEstado = async (id: number) => {
    const cat = categorias.find(c => c.id === id);
    if (!cat) return;
    try {
      await fetch(`${API_URL}/api/categorias/${id}`, { method: 'PUT', headers: authHeaders(), body: JSON.stringify({ activo: !cat.activo }) });
      setCategorias(prev => prev.map(c => c.id === id ? { ...c, activo: !c.activo, updated_at: new Date().toISOString() } : c));
      mostrarToast(`"${cat.nombre}" ${cat.activo ? 'desactivada' : 'activada'}`, 'exito');
    } catch { mostrarToast('Error', 'error'); }
  };

  // ============================================
  // HELPERS
  // ============================================
  const formatearFecha = (fechaStr: string | null): string => {
    if (!fechaStr) return 'Sin modificar';
    const d = new Date(fechaStr);
    if (isNaN(d.getTime())) return 'Sin modificar';
    return d.toLocaleDateString('es-MX', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const visibles = useMemo(() => categorias.filter(c => c.activo).length, [categorias]);

  const botonNueva = <Boton icono={Plus} onClick={abrirCrear}>Nueva categoría</Boton>;

  // ============================================
  // RENDER
  // ============================================
  return (
    <div className="space-y-6">
      {!incrustada && (
        <EncabezadoPagina
          titulo="Categorías"
          subtitulo="Agrupan los productos del catálogo en la tienda."
          acciones={botonNueva}
        />
      )}

      {/* Búsqueda y filtros */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1 lg:max-w-sm">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" aria-hidden="true" />
          <input
            type="text"
            placeholder="Buscar por nombre o descripción"
            aria-label="Buscar categorías"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className={`${campo()} h-9 w-full pl-9 pr-9`}
          />
          {busqueda && (
            <button
              type="button"
              onClick={() => setBusqueda('')}
              aria-label="Limpiar búsqueda"
              className="absolute right-1 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-stone-400 hover:text-stone-700"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>
        <Segmentado opciones={OPCIONES_ESTADO} valor={filtroEstado} alCambiar={setFiltroEstado} etiqueta="Filtrar por estado" />
        <p className="text-sm text-stone-500 lg:ml-2">
          {categorias.length} {categorias.length === 1 ? 'categoría' : 'categorías'}, {visibles} {visibles === 1 ? 'visible' : 'visibles'}
        </p>
        {incrustada && <div className="lg:ml-auto">{botonNueva}</div>}
      </div>

      {/* Tabla de categorías */}
      <div className={clasesTabla.contenedor}>
        {cargando ? (
          <p className="px-4 py-12 text-center text-sm text-stone-500">Cargando categorías…</p>
        ) : categoriasFiltradas.length === 0 ? (
          <EstadoVacio
            icono={Tags}
            titulo="No se encontraron categorías"
            descripcion={busqueda ? 'Prueba con otro término de búsqueda.' : 'Crea la primera categoría del catálogo.'}
          />
        ) : (
          <table className={clasesTabla.tabla}>
            <thead className={clasesTabla.cabecera}>
              <tr>
                <th scope="col" className={`${clasesTabla.th} hidden w-16 sm:table-cell`}>Orden</th>
                <th scope="col" className={clasesTabla.th}>Categoría</th>
                <th scope="col" className={`${clasesTabla.th} hidden md:table-cell`}>Descripción</th>
                <th scope="col" className={clasesTabla.thNumero}>Productos</th>
                <th scope="col" className={clasesTabla.th}>Estado</th>
                <th scope="col" className={`${clasesTabla.th} hidden lg:table-cell`}>Actualizada</th>
                {/* relative: el texto oculto (absoluto) queda dentro del scroll de la tabla y no ensancha la página */}
                <th scope="col" className={`${clasesTabla.th} relative`}><span className="sr-only">Acciones</span></th>
              </tr>
            </thead>
            <tbody className={clasesTabla.cuerpo}>
              {categoriasFiltradas.map((categoria) => (
                <tr key={categoria.id} className={clasesTabla.fila}>
                  <td className={`${clasesTabla.td} hidden tabular-nums sm:table-cell`}>{categoria.orden}</td>
                  <td className={clasesTabla.tdPrincipal}>
                    <div className="flex items-center gap-3">
                      <Miniatura url={categoria.imagen_url} />
                      <span>{categoria.nombre}</span>
                    </div>
                  </td>
                  <td className={`${clasesTabla.td} hidden md:table-cell`}>
                    <p className="line-clamp-2 max-w-xs">{categoria.descripcion}</p>
                  </td>
                  <td className={clasesTabla.tdNumero}>{categoria.totalProductos}</td>
                  <td className={clasesTabla.td}>
                    <Insignia tono={categoria.activo ? 'positivo' : 'neutro'}>{categoria.activo ? 'Visible' : 'Oculta'}</Insignia>
                  </td>
                  <td className={`${clasesTabla.td} hidden whitespace-nowrap lg:table-cell`}>{formatearFecha(categoria.updated_at)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => toggleEstado(categoria.id)}
                        className={BOTON_ICONO}
                        aria-label={categoria.activo ? `Ocultar ${categoria.nombre}` : `Mostrar ${categoria.nombre}`}
                        title={categoria.activo ? 'Ocultar en la tienda' : 'Mostrar en la tienda'}
                      >
                        {categoria.activo ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => abrirEditar(categoria)}
                        className={BOTON_ICONO}
                        aria-label={`Editar ${categoria.nombre}`}
                        title="Editar"
                      >
                        <Pencil size={16} aria-hidden="true" />
                      </button>
                      {categoria.activo && (
                        <button
                          type="button"
                          onClick={() => confirmarEliminar(categoria)}
                          className={`${BOTON_ICONO} hover:bg-red-50 hover:text-red-700`}
                          aria-label={`Eliminar ${categoria.nombre}`}
                          title="Eliminar"
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* ============================================ */}
      {/* DIÁLOGO CREAR / EDITAR                      */}
      {/* ============================================ */}
      <Dialogo
        abierto={modalAbierto}
        alCerrar={() => setModalAbierto(false)}
        titulo={modoEdicion ? 'Editar categoría' : 'Nueva categoría'}
        descripcion={modoEdicion ? 'Modifica los datos de la categoría.' : 'Completa los datos de la nueva categoría.'}
        pie={
          <>
            <Boton variante="secundario" onClick={() => setModalAbierto(false)}>Cancelar</Boton>
            <Boton onClick={guardarCategoria}>{modoEdicion ? 'Guardar cambios' : 'Crear categoría'}</Boton>
          </>
        }
      >
        <div className="space-y-5">
          {/* Nombre */}
          <div>
            <label htmlFor="categoria-nombre" className={ETIQUETA}>Nombre de la categoría</label>
            <input
              id="categoria-nombre"
              type="text"
              value={form.nombre}
              onChange={(e) => {
                setForm(prev => ({ ...prev, nombre: e.target.value }));
                if (erroresForm.nombre) setErroresForm(prev => ({ ...prev, nombre: undefined }));
              }}
              placeholder="Ej.: Pasteles, Cheesecakes, Cafetería"
              aria-invalid={erroresForm.nombre ? true : undefined}
              className={`${campo(erroresForm.nombre)} h-9 w-full`}
            />
            {erroresForm.nombre && <p className="mt-1 text-xs text-red-700">{erroresForm.nombre}</p>}
          </div>

          {/* Descripción */}
          <div>
            <label htmlFor="categoria-descripcion" className={ETIQUETA}>Descripción</label>
            <textarea
              id="categoria-descripcion"
              value={form.descripcion}
              onChange={(e) => {
                setForm(prev => ({ ...prev, descripcion: e.target.value }));
                if (erroresForm.descripcion) setErroresForm(prev => ({ ...prev, descripcion: undefined }));
              }}
              placeholder="Describe brevemente esta categoría de productos"
              rows={3}
              aria-invalid={erroresForm.descripcion ? true : undefined}
              className={`${campo(erroresForm.descripcion)} w-full resize-none py-2`}
            />
            <div className="mt-1 flex justify-between gap-3 text-xs">
              {erroresForm.descripcion ? <p className="text-red-700">{erroresForm.descripcion}</p> : <span />}
              <p className="tabular-nums text-stone-500">{form.descripcion.length} caracteres</p>
            </div>
          </div>

          {/* Imagen */}
          <div>
            <p className={ETIQUETA}>Imagen de la categoría</p>
            <div className="flex items-center gap-4">
              <div className="flex h-20 w-20 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg border border-stone-200 bg-stone-50">
                {form.imagen_url ? (
                  <img
                    src={form.imagen_url || undefined}
                    alt="Vista previa de la imagen"
                    className="h-full w-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '';
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                ) : (
                  <ImageIcon size={24} className="text-stone-400" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50 focus-within:ring-2 focus-within:ring-acento">
                  <ImageIcon size={16} aria-hidden="true" />
                  {subiendoImagen ? 'Subiendo…' : form.imagen_url ? 'Cambiar imagen' : 'Seleccionar imagen'}
                  <input type="file" accept="image/*" className="sr-only" disabled={subiendoImagen}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const url = await subirImagen(file);
                      if (url) setForm(prev => ({ ...prev, imagen_url: url }));
                      else mostrarToast('Error al subir imagen', 'error');
                    }} />
                </label>
                <p className="mt-1.5 text-xs text-stone-500">
                  {form.imagen_url ? 'Imagen cargada. ' : ''}Formatos: JPG, PNG o WebP.
                </p>
              </div>
            </div>
          </div>

          {/* Orden y estado */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="categoria-orden" className={ETIQUETA}>Orden en la tienda</label>
              <input
                id="categoria-orden"
                type="number"
                value={form.orden}
                onChange={(e) => setForm(prev => ({ ...prev, orden: parseInt(e.target.value) || 0 }))}
                min={1}
                aria-invalid={erroresForm.orden ? true : undefined}
                className={`${campo(erroresForm.orden)} h-9 w-full tabular-nums`}
              />
              {erroresForm.orden && <p className="mt-1 text-xs text-red-700">{erroresForm.orden}</p>}
            </div>
            <div>
              <p className={ETIQUETA}>Estado</p>
              <label className="flex h-9 cursor-pointer items-center gap-2 text-sm text-stone-700">
                <input
                  type="checkbox"
                  checked={form.activo}
                  onChange={() => setForm(prev => ({ ...prev, activo: !prev.activo }))}
                  className="h-4 w-4 rounded border-stone-300 accent-acento"
                />
                Visible en la tienda
              </label>
            </div>
          </div>
        </div>
      </Dialogo>

      {/* ============================================ */}
      {/* DIÁLOGO CONFIRMAR ELIMINAR                  */}
      {/* ============================================ */}
      <Dialogo
        abierto={modalEliminar && categoriaEliminar !== null}
        alCerrar={cerrarEliminar}
        titulo="Eliminar categoría"
        tamano="sm"
        pie={
          <>
            <Boton variante="secundario" onClick={cerrarEliminar}>Cancelar</Boton>
            <Boton
              variante="peligro"
              onClick={eliminarCategoria}
              disabled={(categoriaEliminar?.totalProductos ?? 0) > 0}
            >
              Eliminar
            </Boton>
          </>
        }
      >
        {categoriaEliminar && (
          categoriaEliminar.totalProductos > 0 ? (
            <Aviso tono="aviso" titulo="No se puede eliminar">
              "{categoriaEliminar.nombre}" tiene {categoriaEliminar.totalProductos}{' '}
              {categoriaEliminar.totalProductos === 1 ? 'producto' : 'productos'} en la tienda. Muévelos a otra categoría antes de eliminarla.
            </Aviso>
          ) : (
            <p>
              <span className="font-medium text-stone-900">"{categoriaEliminar.nombre}"</span> deja de mostrarse en la
              tienda. Se conserva su historial y puedes volver a mostrarla cuando quieras.
            </p>
          )
        )}
      </Dialogo>

      {toast && (
        <Aviso flotante tono={toast.tipo === 'exito' ? 'exito' : 'error'} alCerrar={() => setToast(null)}>
          {toast.mensaje}
        </Aviso>
      )}
    </div>
  );
};

export default GestionCategorias;
