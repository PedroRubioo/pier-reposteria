import { useCallback, useEffect, useState } from 'react';
import { Check, Pencil, Plus, X } from 'lucide-react';
import Dialogo from '../../components/admin/Dialogo';
import Boton from '../../components/admin/Boton';
import Aviso from '../../components/admin/Aviso';

// "Administrar temporadas" de Promociones (solo dirección; contrato §3):
// las temporadas que se eligen al crear una promoción de temporada. Se
// guardan en promociones.temporadas, la misma clave de siempre. Se monta solo
// mientras está abierto, así cada vez parte de lo guardado.

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const getHeaders = () => ({
  'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}`,
  'Content-Type': 'application/json',
});

// nombre_temporada admite 100 caracteres y a las estacionales se les agrega el año
const MAX_TEMPORADA = 60;

const CAMPO =
  'h-9 rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-acento focus:outline-none focus:ring-1 focus:ring-acento';
const BOTON_CHICO =
  'inline-flex h-7 w-7 items-center justify-center rounded-md text-stone-500 transition-colors hover:bg-stone-200 hover:text-stone-900';

interface RespuestaPromociones {
  success: boolean;
  config?: { temporadas?: unknown };
}

interface DialogoTemporadasProps {
  alCerrar: () => void;
  /** Tras guardar, con la lista nueva (el formulario de promociones la usa de inmediato) */
  alGuardar: (temporadas: string[]) => void;
}

const DialogoTemporadas = ({ alCerrar, alGuardar }: DialogoTemporadasProps) => {
  const [temporadas, setTemporadas] = useState<string[]>([]);
  const [guardadas, setGuardadas] = useState<string[]>([]);
  const [nuevaTemporada, setNuevaTemporada] = useState('');
  const [editandoIdx, setEditandoIdx] = useState<number | null>(null);
  const [editValor, setEditValor] = useState('');
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    try {
      // Con token para que el service worker no lo sirva desde la caché
      const res = await fetch(`${API_URL}/api/configuracion/promociones`, { headers: getHeaders() });
      if (!res.ok) throw new Error('Error al cargar las temporadas');
      const data: RespuestaPromociones = await res.json();
      const guardado = data.config?.temporadas;
      const lista = Array.isArray(guardado) ? guardado.filter((t): t is string => typeof t === 'string') : [];
      setTemporadas(lista);
      setGuardadas(lista);
      setErrorCarga(false);
    } catch {
      // Sin la lista guardada no se edita: guardar encima borraría las temporadas
      setErrorCarga(true);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  const reintentar = () => {
    setCargando(true);
    cargar();
  };

  /** ¿Ya está en la lista? (sin distinguir mayúsculas); `excepto` = la que se está editando */
  const repetida = (nombre: string, excepto: number | null) =>
    temporadas.some((t, i) => i !== excepto && t.toLocaleLowerCase('es-MX') === nombre.toLocaleLowerCase('es-MX'));

  const agregar = () => {
    const nombre = nuevaTemporada.trim();
    if (!nombre) return;
    if (repetida(nombre, null)) { setError('Esa temporada ya está en la lista.'); return; }
    setTemporadas(p => [...p, nombre]);
    setNuevaTemporada('');
    setError('');
  };

  const confirmarEdicion = (indice: number) => {
    const nombre = editValor.trim();
    if (!nombre) { setError('Escribe el nombre de la temporada.'); return; }
    if (repetida(nombre, indice)) { setError('Esa temporada ya está en la lista.'); return; }
    setTemporadas(p => p.map((v, j) => j === indice ? nombre : v));
    setEditandoIdx(null);
    setError('');
  };

  // Al quitar, los índices se recorren: se cierra la que se estuviera editando
  const quitar = (indice: number) => {
    setTemporadas(p => p.filter((_, j) => j !== indice));
    setEditandoIdx(null);
    setError('');
  };

  const guardar = async () => {
    setGuardando(true);
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/configuracion`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ seccion: 'promociones', clave: 'temporadas', valor: temporadas }),
      });
      if (!res.ok) throw new Error('Error al guardar las temporadas');
      setGuardadas(temporadas);
      alGuardar(temporadas);
    } catch {
      setError('No se pudieron guardar las temporadas. Intenta de nuevo.');
    } finally {
      setGuardando(false);
    }
  };

  const hayCambios = JSON.stringify(temporadas) !== JSON.stringify(guardadas);

  return (
    <Dialogo
      abierto
      alCerrar={alCerrar}
      bloqueado={guardando}
      titulo="Temporadas"
      descripcion="Las que se eligen al crear una promoción de temporada. Primavera, Verano, Otoño e Invierno llevan el año actual; las demás se muestran tal cual."
      pie={
        <>
          <Boton variante="secundario" onClick={alCerrar} disabled={guardando}>Cancelar</Boton>
          <Boton
            onClick={guardar}
            cargando={guardando}
            disabled={cargando || errorCarga || !hayCambios || temporadas.length === 0 || editandoIdx !== null}
          >
            Guardar temporadas
          </Boton>
        </>
      }
    >
      {cargando ? (
        <p className="py-6 text-center text-sm text-stone-500">Cargando temporadas…</p>
      ) : errorCarga ? (
        <Aviso
          tono="error"
          titulo="No se pudieron cargar las temporadas"
          accion={<Boton variante="secundario" onClick={reintentar}>Reintentar</Boton>}
        >
          Sin la lista guardada no se puede editar.
        </Aviso>
      ) : (
        <div className="space-y-4">
          {temporadas.length === 0 ? (
            <p className="text-sm text-stone-500">Sin temporadas: agrega al menos una para que se pueda elegir.</p>
          ) : (
            <ul className="flex flex-wrap gap-2" aria-label="Temporadas guardadas">
              {temporadas.map((t, i) => (
                <li
                  key={`${t}-${i}`}
                  className="inline-flex items-center gap-1 rounded-md border border-stone-200 bg-stone-50 py-1 pl-2.5 pr-1 text-sm text-stone-700"
                >
                  {editandoIdx === i ? (
                    <>
                      <input
                        type="text"
                        value={editValor}
                        onChange={e => setEditValor(e.target.value)}
                        maxLength={MAX_TEMPORADA}
                        onKeyDown={e => {
                          if (e.key === 'Enter') { e.preventDefault(); confirmarEdicion(i); }
                          // Escape solo cancela la edición, no cierra el diálogo
                          if (e.key === 'Escape') { e.stopPropagation(); setEditandoIdx(null); setError(''); }
                        }}
                        aria-label={`Nuevo nombre de ${t}`}
                        className="h-7 w-36 rounded border border-stone-300 bg-white px-2 text-sm focus:border-acento focus:outline-none focus:ring-1 focus:ring-acento"
                        autoFocus
                      />
                      <button type="button" onClick={() => confirmarEdicion(i)} aria-label="Guardar el nombre" className={BOTON_CHICO}>
                        <Check size={14} aria-hidden="true" />
                      </button>
                      <button type="button" onClick={() => { setEditandoIdx(null); setError(''); }} aria-label="Cancelar" className={BOTON_CHICO}>
                        <X size={14} aria-hidden="true" />
                      </button>
                    </>
                  ) : (
                    <>
                      {t}
                      <button
                        type="button"
                        onClick={() => { setEditandoIdx(i); setEditValor(t); setError(''); }}
                        aria-label={`Editar ${t}`}
                        className={BOTON_CHICO}
                      >
                        <Pencil size={13} aria-hidden="true" />
                      </button>
                      <button type="button" onClick={() => quitar(i)} aria-label={`Quitar ${t}`} className={BOTON_CHICO}>
                        <X size={14} aria-hidden="true" />
                      </button>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}

          <div className="flex gap-2">
            <input
              type="text"
              value={nuevaTemporada}
              onChange={e => setNuevaTemporada(e.target.value)}
              maxLength={MAX_TEMPORADA}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); agregar(); } }}
              aria-label="Nueva temporada"
              placeholder="Nueva temporada"
              className={`${CAMPO} min-w-0 flex-1`}
            />
            <Boton variante="secundario" icono={Plus} onClick={agregar} disabled={!nuevaTemporada.trim()}>Agregar</Boton>
          </div>
        </div>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
    </Dialogo>
  );
};

export default DialogoTemporadas;
