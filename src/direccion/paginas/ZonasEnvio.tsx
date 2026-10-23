import { useState, useEffect, useCallback } from 'react';
import { Truck, Plus, X } from 'lucide-react';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import { usarVistaDesdeCopia } from '../../pwa/estadoPwa';
import EncabezadoPagina from '../../components/admin/EncabezadoPagina';
import Boton from '../../components/admin/Boton';
import Insignia from '../../components/admin/Insignia';
import EstadoVacio from '../../components/admin/EstadoVacio';
import Aviso from '../../components/admin/Aviso';
import Dialogo from '../../components/admin/Dialogo';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const getHeaders = (): Record<string, string> => ({
  'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}`,
  'Content-Type': 'application/json',
});

interface Zona {
  id: number;
  nombre: string;
  tarifa: string;
  activa: boolean;
  created_at: string;
  colonias: string[];
}

interface Toast {
  msg: string;
  tipo: 'exito' | 'error';
}

const FORM_INICIAL = { nombre: '', tarifa: '', colonias: [] as string[] };

const CAMPO =
  'h-9 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-acento focus:outline-none focus:ring-1 focus:ring-acento';
const ETIQUETA = 'mb-1.5 block text-sm font-medium text-stone-700';

// El cotizador del checkout compara colonias sin distinguir mayúsculas
const normalizar = (texto: string) => texto.trim().toLocaleLowerCase('es-MX');

const formatearTarifa = (tarifa: string) => `$${parseFloat(tarifa).toLocaleString('es-MX')}`;

// Sin conexión las zonas pueden venir de la copia guardada: no se guarda
// nada armado con ellas (Diseno_PWA.md §3.4)
const TEXTO_COPIA = 'Estás viendo una copia guardada sin conexión. Recarga la página con conexión para editar.';

const textoSinCobertura = (total: number) => {
  if (total === 0) return 'La zona no tiene colonias ni comunidades.';
  if (total === 1) return 'Su colonia o comunidad quedará sin cobertura de envío.';
  return `Sus ${total} colonias y comunidades quedarán sin cobertura de envío.`;
};

const ZonasEnvio = () => {
  const [zonas, setZonas] = useState<Zona[]>([]);
  const [cargando, setCargando] = useState(true);
  /** Motivo de la última carga fallida; sin zonas en pantalla se muestra en lugar de «Sin zonas» */
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const vistaCopia = usarVistaDesdeCopia();
  const [guardando, setGuardando] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const [modalZona, setModalZona] = useState<Zona | 'nueva' | null>(null);
  const [confirmarBorrar, setConfirmarBorrar] = useState<Zona | null>(null);
  const [form, setForm] = useState(FORM_INICIAL);
  const [coloniaInput, setColoniaInput] = useState('');
  const [errorColonia, setErrorColonia] = useState('');
  const [errorForm, setErrorForm] = useState('');

  const zonaEditando = modalZona && modalZona !== 'nueva' ? modalZona : null;

  const mostrarToast = useCallback((msg: string, tipo: 'exito' | 'error') => {
    setToast({ msg, tipo });
    setTimeout(() => setToast(null), 3000);
  }, []);

  // Una carga que falla conserva las zonas que ya se veían
  const cargarZonas = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/zonas-envio`, { headers: getHeaders() });
      const data = await res.json();
      if (data.success) {
        setZonas(data.zonas);
        setErrorCarga(null);
      } else {
        setErrorCarga(data.message || 'No se pudieron cargar las zonas de envío. Intenta de nuevo.');
      }
    } catch { setErrorCarga('No se pudo conectar con el servidor. Revisa tu conexión e intenta de nuevo.'); }
    finally { setCargando(false); }
  }, []);

  useEffect(() => { cargarZonas(); }, [cargarZonas]);

  // Datos al momento: se refrescan solos sin recargar la página
  useAutoRefresh(cargarZonas, 60000);

  const reintentar = () => {
    setCargando(true);
    void cargarZonas();
  };

  // La carga falló y no hay zonas que mostrar: ni «Sin zonas de envío» ni el aviso de la copia
  const sinZonas = !cargando && errorCarga !== null && zonas.length === 0;

  const abrirModal = (zona: Zona | 'nueva') => {
    setModalZona(zona);
    setColoniaInput('');
    setErrorColonia('');
    setErrorForm('');
    setForm(zona === 'nueva' ? FORM_INICIAL : { nombre: zona.nombre, tarifa: zona.tarifa, colonias: [...zona.colonias] });
  };

  const cerrarModal = () => setModalZona(null);

  /** Otra zona (no la que se edita) que ya tiene esa colonia o comunidad */
  const zonaConColonia = (colonia: string): Zona | undefined => {
    const buscada = normalizar(colonia);
    return zonas.find(z => z.id !== zonaEditando?.id && z.colonias.some(c => normalizar(c) === buscada));
  };

  // Con el nombre tal como está guardado en la otra zona
  const mensajeRepetida = (colonia: string, zona: Zona) => {
    const guardada = zona.colonias.find(c => normalizar(c) === normalizar(colonia)) ?? colonia;
    return `"${guardada}" ya está en la zona "${zona.nombre}".`;
  };

  const agregarColonia = () => {
    const colonia = coloniaInput.trim();
    if (!colonia) return;
    if (form.colonias.some(c => normalizar(c) === normalizar(colonia))) {
      setErrorColonia('Esa colonia ya está en la lista.');
      return;
    }
    const otraZona = zonaConColonia(colonia);
    if (otraZona) {
      setErrorColonia(mensajeRepetida(colonia, otraZona));
      return;
    }
    setForm(p => ({ ...p, colonias: [...p.colonias, colonia] }));
    setColoniaInput('');
    setErrorColonia('');
  };

  const guardarZona = async () => {
    if (vistaCopia) return;
    if (!form.nombre.trim() || form.tarifa === '' || isNaN(parseFloat(form.tarifa)) || parseFloat(form.tarifa) < 0) {
      setErrorForm('Escribe el nombre y una tarifa válida.');
      return;
    }
    // Si alguna colonia ya es de otra zona, se dice cuál antes de enviar
    for (const colonia of form.colonias) {
      const otraZona = zonaConColonia(colonia);
      if (otraZona) { setErrorForm(`${mensajeRepetida(colonia, otraZona)} Quítala de esta lista para guardar.`); return; }
    }
    setGuardando(true);
    setErrorForm('');
    const esNueva = modalZona === 'nueva';
    try {
      const res = await fetch(esNueva ? `${API_URL}/api/zonas-envio` : `${API_URL}/api/zonas-envio/${zonaEditando?.id}`, {
        method: esNueva ? 'POST' : 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ nombre: form.nombre.trim(), tarifa: parseFloat(form.tarifa), colonias: form.colonias }),
      });
      const data = await res.json();
      if (data.success) {
        mostrarToast(data.message, 'exito');
        setModalZona(null);
        await cargarZonas();
      } else {
        setErrorForm(data.message || 'Error al guardar zona');
      }
    } catch { setErrorForm('Error de conexión. Intenta de nuevo.'); }
    finally { setGuardando(false); }
  };

  const toggleActiva = async (zona: Zona) => {
    if (vistaCopia) return;
    try {
      const res = await fetch(`${API_URL}/api/zonas-envio/${zona.id}`, {
        method: 'PUT', headers: getHeaders(),
        body: JSON.stringify({ activa: !zona.activa }),
      });
      const data = await res.json();
      if (data.success) {
        setZonas(p => p.map(z => z.id === zona.id ? { ...z, activa: !zona.activa } : z));
        mostrarToast(`Zona ${!zona.activa ? 'activada' : 'desactivada'}`, 'exito');
      } else { mostrarToast(data.message, 'error'); }
    } catch { mostrarToast('Error de conexión', 'error'); }
  };

  const borrarZona = async () => {
    if (!confirmarBorrar || vistaCopia) return;
    setGuardando(true);
    try {
      const res = await fetch(`${API_URL}/api/zonas-envio/${confirmarBorrar.id}`, {
        method: 'DELETE', headers: getHeaders(),
      });
      const data = await res.json();
      if (data.success) {
        setZonas(p => p.filter(z => z.id !== confirmarBorrar.id));
        mostrarToast(data.message, 'exito');
      } else { mostrarToast(data.message, 'error'); }
    } catch { mostrarToast('Error de conexión', 'error'); }
    finally { setGuardando(false); setConfirmarBorrar(null); }
  };

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Zonas de envío"
        subtitulo="Colonias de Huejutla y comunidades cercanas; la tarifa aplica a toda la zona."
        acciones={!cargando && <Boton icono={Plus} onClick={() => abrirModal('nueva')}>Nueva zona</Boton>}
      />

      {vistaCopia && !sinZonas && <Aviso tono="aviso">{TEXTO_COPIA}</Aviso>}

      {cargando ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-busy="true">
          {[0, 1, 2].map(i => (
            <div key={i} className="tarjeta-admin h-52 p-5" aria-hidden="true">
              <div className="h-4 w-32 rounded bg-stone-100" />
              <div className="mt-3 h-7 w-20 rounded bg-stone-100" />
              <div className="mt-6 h-3 w-40 rounded bg-stone-100" />
            </div>
          ))}
        </div>
      ) : sinZonas ? (
        <Aviso
          tono="error"
          titulo="No se pudieron cargar las zonas de envío"
          accion={<Boton variante="secundario" onClick={reintentar}>Reintentar</Boton>}
        >
          {errorCarga}
        </Aviso>
      ) : zonas.length === 0 ? (
        <div className="tarjeta-admin">
          <EstadoVacio
            icono={Truck}
            titulo="Sin zonas de envío"
            descripcion="Crea la primera zona para habilitar el envío a domicilio."
            accion={<Boton icono={Plus} onClick={() => abrirModal('nueva')}>Nueva zona</Boton>}
          />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {zonas.map(zona => (
            <article key={zona.id} className="tarjeta-admin flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-[15px] font-semibold text-stone-900">{zona.nombre}</h2>
                  <p className="mt-2 text-xs text-stone-500">Tarifa de envío</p>
                  <p className="text-2xl font-semibold tabular-nums text-stone-900">{formatearTarifa(zona.tarifa)}</p>
                </div>
                <Insignia tono={zona.activa ? 'positivo' : 'neutro'}>{zona.activa ? 'Activa' : 'Inactiva'}</Insignia>
              </div>
              <div className="mt-4 flex-1">
                <p className="mb-1.5 text-xs font-medium text-stone-500">Colonias y comunidades ({zona.colonias.length})</p>
                {zona.colonias.length === 0 ? (
                  <p className="text-sm text-stone-500">Sin colonias ni comunidades: la zona no cotiza envíos.</p>
                ) : (
                  <ul className="flex flex-wrap gap-1.5">
                    {zona.colonias.map(c => (
                      <li key={c} className="rounded-md bg-stone-100 px-2 py-0.5 text-xs text-stone-700">{c}</li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-stone-100 pt-4">
                <Boton variante="secundario" onClick={() => abrirModal(zona)}>Editar</Boton>
                <Boton variante="secundario" onClick={() => toggleActiva(zona)} disabled={vistaCopia}>{zona.activa ? 'Desactivar' : 'Activar'}</Boton>
                <Boton variante="secundario" onClick={() => setConfirmarBorrar(zona)} disabled={vistaCopia}>Eliminar</Boton>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Crear o editar zona */}
      <Dialogo
        abierto={modalZona !== null}
        alCerrar={cerrarModal}
        bloqueado={guardando}
        titulo={zonaEditando ? `Editar ${zonaEditando.nombre}` : 'Nueva zona de envío'}
        pie={
          <>
            <Boton variante="secundario" onClick={cerrarModal} disabled={guardando}>Cancelar</Boton>
            <Boton onClick={guardarZona} cargando={guardando} disabled={vistaCopia}>{guardando ? 'Guardando…' : 'Guardar'}</Boton>
          </>
        }
      >
        <div className="space-y-4">
          {vistaCopia && <Aviso tono="aviso">{TEXTO_COPIA}</Aviso>}
          {errorForm && <Aviso tono="error">{errorForm}</Aviso>}
          <div>
            <label htmlFor="zona-nombre" className={ETIQUETA}>Nombre</label>
            <input id="zona-nombre" type="text" value={form.nombre} onChange={e => setForm(p => ({ ...p, nombre: e.target.value }))}
              className={CAMPO} placeholder="Zona 1 - Centro" maxLength={100} />
          </div>
          <div>
            <label htmlFor="zona-tarifa" className={ETIQUETA}>Tarifa (MXN)</label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-stone-400" aria-hidden="true">$</span>
              <input id="zona-tarifa" type="number" min="0" step="1" value={form.tarifa} onChange={e => setForm(p => ({ ...p, tarifa: e.target.value }))}
                className={`${CAMPO} pl-7 tabular-nums`} placeholder="25" />
            </div>
          </div>
          <div>
            <label htmlFor="zona-colonia" className={ETIQUETA}>Colonias o comunidades</label>
            <div className="flex gap-2">
              <input id="zona-colonia" type="text" value={coloniaInput}
                onChange={e => { setColoniaInput(e.target.value); if (errorColonia) setErrorColonia(''); }}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); agregarColonia(); } }}
                aria-invalid={errorColonia ? true : undefined}
                aria-describedby="zona-colonia-ayuda"
                className={`${CAMPO} min-w-0 flex-1 ${errorColonia ? 'border-red-300 focus:border-red-600 focus:ring-red-600' : ''}`}
                placeholder="Escribe una y presiona Enter" maxLength={120} />
              <Boton variante="secundario" icono={Plus} onClick={agregarColonia} disabled={!coloniaInput.trim()}>Agregar</Boton>
            </div>
            {errorColonia && <p role="alert" className="mt-1 text-xs text-red-700">{errorColonia}</p>}
            {form.colonias.length > 0 && (
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {form.colonias.map(c => (
                  <li key={c} className="inline-flex items-center gap-1 rounded-md border border-stone-200 bg-stone-50 py-0.5 pl-2 pr-0.5 text-sm text-stone-700">
                    {c}
                    <button type="button" onClick={() => setForm(p => ({ ...p, colonias: p.colonias.filter(x => x !== c) }))}
                      aria-label={`Quitar ${c}`}
                      className="inline-flex h-6 w-6 items-center justify-center rounded text-stone-400 hover:bg-stone-200 hover:text-stone-700">
                      <X size={14} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p id="zona-colonia-ayuda" className="mt-1.5 text-xs text-stone-500">
              Cada colonia o comunidad solo puede pertenecer a una zona; todas comparten la tarifa de su zona.
            </p>
          </div>
        </div>
      </Dialogo>

      {/* Confirmar borrado */}
      <Dialogo
        abierto={confirmarBorrar !== null}
        alCerrar={() => setConfirmarBorrar(null)}
        bloqueado={guardando}
        titulo="Eliminar zona"
        tamano="sm"
        pie={
          <>
            <Boton variante="secundario" onClick={() => setConfirmarBorrar(null)} disabled={guardando}>Cancelar</Boton>
            <Boton variante="peligro" onClick={borrarZona} cargando={guardando} disabled={vistaCopia}>{guardando ? 'Eliminando…' : 'Eliminar'}</Boton>
          </>
        }
      >
        {confirmarBorrar && (
          <p>
            ¿Eliminar <span className="font-medium text-stone-900">"{confirmarBorrar.nombre}"</span>?{' '}
            {textoSinCobertura(confirmarBorrar.colonias.length)}
          </p>
        )}
      </Dialogo>

      {toast && (
        <Aviso flotante tono={toast.tipo === 'exito' ? 'exito' : 'error'} alCerrar={() => setToast(null)}>
          {toast.msg}
        </Aviso>
      )}
    </div>
  );
};

export default ZonasEnvio;
