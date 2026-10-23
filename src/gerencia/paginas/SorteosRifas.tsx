import { Gift, RotateCcw, Trophy } from 'lucide-react';
import React, { useCallback, useEffect, useId, useState } from 'react';
import Aviso from '../../components/admin/Aviso';
import Boton from '../../components/admin/Boton';
import EncabezadoPagina from '../../components/admin/EncabezadoPagina';
import EstadoVacio from '../../components/admin/EstadoVacio';
import { telefonoLegible } from '../../utils/telefono';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const getHeaders = () => ({
  'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}`,
  'Content-Type': 'application/json',
});

interface Sorteo {
  id: number;
  nombre: string;
  premio: string;
  min_pedidos: number | null;
  ganador_id: number | null;
  ganador_nombre: string | null;
  ganador_apellido: string | null;
  /** Solo si el servidor lo incluye en la lista */
  ganador_telefono?: string | null;
  total_participantes: number | null;
  created_at: string;
}

interface GanadorResult {
  nombre: string;
  apellido: string;
  email: string;
  /** undefined: el servidor no lo mandó; null o vacío: el cliente no tiene teléfono */
  telefono?: string | null;
  totalParticipantes: number;
  /** Nombre y premio del sorteo tal como se ejecutó (los campos pueden cambiar después) */
  sorteo: string;
  premio: string;
}

const CAMPO =
  'h-9 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-900 placeholder:text-stone-400 ' +
  'focus:border-acento focus:outline-none focus:ring-2 focus:ring-acento/15 disabled:bg-stone-50 disabled:text-stone-500';

const enlaceTelefono = (telefono: string): string => {
  const digitos = telefono.replace(/\D/g, '');
  return digitos.length === 10 ? `tel:+52${digitos}` : `tel:${digitos}`;
};

const plural = (cantidad: number, uno: string, varios: string) => `${cantidad.toLocaleString('es-MX')} ${cantidad === 1 ? uno : varios}`;

// Sorteos: se crea el sorteo y el servidor elige al azar al ganador entre
// los clientes que cumplen el mínimo de pedidos
const SorteosRifas: React.FC = () => {
  const [minPedidos, setMinPedidos] = useState(1);
  const [nombre, setNombre] = useState('');
  const [premio, setPremio] = useState('');
  const [girando, setGirando] = useState(false);
  const [ganador, setGanador] = useState<GanadorResult | null>(null);
  const [historial, setHistorial] = useState<Sorteo[]>([]);
  const [cargandoHistorial, setCargandoHistorial] = useState(true);
  /** Motivo de la última carga fallida; sin sorteos en pantalla se muestra en lugar de «Aún no hay sorteos» */
  const [errorHistorial, setErrorHistorial] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; tipo: 'exito' | 'error' } | null>(null);
  const idBase = useId();

  const mostrarToast = useCallback((m: string, t: 'exito' | 'error') => {
    setToast({ msg: m, tipo: t });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const cargarHistorial = useCallback(async () => {
    setCargandoHistorial(true);
    try {
      const res = await fetch(`${API_URL}/api/sorteos`, { headers: getHeaders() });
      const data: { success: boolean; sorteos: Sorteo[]; message?: string } = await res.json();
      if (data.success) {
        setHistorial(data.sorteos);
        setErrorHistorial(null);
      } else {
        // Sin conexión y sin copia llega el mensaje del service worker
        setErrorHistorial(data.message || 'Error al cargar historial de sorteos');
      }
    } catch {
      setErrorHistorial('Error de conexión al cargar sorteos');
    } finally {
      setCargandoHistorial(false);
    }
  }, []);

  useEffect(() => {
    cargarHistorial();
  }, [cargarHistorial]);

  const iniciar = async () => {
    if (!nombre.trim()) { mostrarToast('Escribe un nombre para el sorteo', 'error'); return; }
    if (!premio.trim()) { mostrarToast('Escribe el premio', 'error'); return; }

    setGanador(null);
    setGirando(true);

    // Paso 1: crear el sorteo
    let sorteoId: number;
    try {
      const res = await fetch(`${API_URL}/api/sorteos`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ nombre: nombre.trim(), premio: premio.trim(), min_pedidos: minPedidos }),
      });
      const data: { success: boolean; sorteo: Sorteo; message?: string } = await res.json();
      if (!data.success) {
        mostrarToast(data.message || 'Error al crear el sorteo', 'error');
        setGirando(false);
        return;
      }
      sorteoId = data.sorteo.id;
    } catch {
      mostrarToast('Error de conexión al crear el sorteo', 'error');
      setGirando(false);
      return;
    }

    // Paso 2: el servidor elige al ganador al azar
    try {
      const res = await fetch(`${API_URL}/api/sorteos/${sorteoId}/ejecutar`, {
        method: 'POST',
        headers: getHeaders(),
      });
      const data: {
        success: boolean;
        ganador: { id: number; nombre: string; apellido: string; email: string; telefono?: string | null };
        total_participantes: number;
        message?: string;
      } = await res.json();

      if (!data.success) {
        setGirando(false);
        mostrarToast(data.message || 'No hay participantes elegibles', 'error');
        await cargarHistorial();
        return;
      }

      setGanador({
        nombre: data.ganador.nombre,
        apellido: data.ganador.apellido,
        email: data.ganador.email,
        telefono: data.ganador.telefono,
        totalParticipantes: data.total_participantes,
        sorteo: nombre.trim(),
        premio: premio.trim(),
      });
      setGirando(false);
      mostrarToast(`${data.ganador.nombre} ganó el sorteo`, 'exito');
      await cargarHistorial();
    } catch {
      setGirando(false);
      mostrarToast('Error de conexión al ejecutar el sorteo', 'error');
    }
  };

  const reiniciar = () => {
    setGanador(null);
    setNombre('');
    setPremio('');
  };

  const formatearFecha = (fecha: string) => {
    try {
      return new Date(fecha).toLocaleDateString('es-MX', { year: 'numeric', month: 'short', day: 'numeric' });
    } catch {
      return fecha;
    }
  };

  const telefonoGanador = ganador ? telefonoLegible(ganador.telefono) : null;

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Sorteos"
        subtitulo="Elige al azar a un cliente ganador entre quienes cumplen el mínimo de pedidos."
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section aria-labelledby={`${idBase}-nuevo`} className="tarjeta-admin p-5 sm:p-6">
            <h2 id={`${idBase}-nuevo`} className="text-[15px] font-semibold text-stone-900">Nuevo sorteo</h2>
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label htmlFor={`${idBase}-nombre`} className="block text-sm font-medium text-stone-700">Nombre del sorteo</label>
                <input
                  id={`${idBase}-nombre`}
                  type="text"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Ej.: Sorteo Día de las Madres"
                  className={`${CAMPO} mt-1.5`}
                  disabled={girando}
                />
              </div>
              <div>
                <label htmlFor={`${idBase}-premio`} className="block text-sm font-medium text-stone-700">Premio</label>
                <input
                  id={`${idBase}-premio`}
                  type="text"
                  value={premio}
                  onChange={(e) => setPremio(e.target.value)}
                  placeholder="Ej.: Cheesecake gratis"
                  className={`${CAMPO} mt-1.5`}
                  disabled={girando}
                />
              </div>
              <div>
                <label htmlFor={`${idBase}-minimo`} className="block text-sm font-medium text-stone-700">Pedidos mínimos para participar</label>
                <input
                  id={`${idBase}-minimo`}
                  type="number"
                  value={minPedidos}
                  onChange={(e) => setMinPedidos(Number(e.target.value))}
                  min={1}
                  aria-describedby={`${idBase}-ayuda`}
                  className={`${CAMPO} mt-1.5 w-28 tabular-nums`}
                  disabled={girando}
                />
              </div>
            </div>
            <p id={`${idBase}-ayuda`} className="mt-3 text-sm text-stone-500">
              Participan los clientes activos con al menos{' '}
              {plural(minPedidos, 'pedido completado o entregado', 'pedidos completados o entregados')}.
            </p>
            <div className="mt-5 flex justify-end border-t border-stone-100 pt-4">
              {!ganador ? (
                <Boton icono={Gift} cargando={girando} onClick={iniciar}>
                  {girando ? 'Sorteando…' : 'Iniciar sorteo'}
                </Boton>
              ) : (
                <Boton variante="secundario" icono={RotateCcw} onClick={reiniciar}>Nuevo sorteo</Boton>
              )}
            </div>
          </section>

          {ganador && (
            <section aria-labelledby={`${idBase}-resultado`} className="tarjeta-admin p-5 sm:p-6">
              <p id={`${idBase}-resultado`} className="flex items-center gap-2 text-sm text-stone-500">
                <Trophy size={16} aria-hidden="true" /> Ganador de «{ganador.sorteo}»
              </p>
              <p className="mt-1 text-2xl font-semibold leading-tight text-stone-900">{ganador.nombre} {ganador.apellido}</p>
              <dl className="mt-5 grid grid-cols-1 gap-4 border-t border-stone-100 pt-4 text-sm sm:grid-cols-2">
                <div className="min-w-0">
                  <dt className="text-xs text-stone-500">Correo</dt>
                  <dd className="mt-0.5 break-all">
                    <a href={`mailto:${ganador.email}`} className="text-stone-900 hover:text-acento hover:underline">{ganador.email}</a>
                  </dd>
                </div>
                {ganador.telefono !== undefined && (
                  <div>
                    <dt className="text-xs text-stone-500">Teléfono</dt>
                    <dd className="mt-0.5">
                      {telefonoGanador ? (
                        <a href={enlaceTelefono(ganador.telefono ?? '')} className="tabular-nums text-stone-900 hover:text-acento hover:underline">
                          {telefonoGanador}
                        </a>
                      ) : (
                        <span className="text-stone-500">Sin teléfono registrado</span>
                      )}
                    </dd>
                  </div>
                )}
                <div>
                  <dt className="text-xs text-stone-500">Premio</dt>
                  <dd className="mt-0.5 text-stone-900">{ganador.premio}</dd>
                </div>
                <div>
                  <dt className="text-xs text-stone-500">Participaron</dt>
                  <dd className="mt-0.5 tabular-nums text-stone-900">{plural(ganador.totalParticipantes, 'cliente elegible', 'clientes elegibles')}</dd>
                </div>
              </dl>
            </section>
          )}
        </div>

        <section aria-labelledby={`${idBase}-historial`} className="tarjeta-admin overflow-hidden">
          <h2 id={`${idBase}-historial`} className="border-b border-stone-200 px-5 py-4 text-[15px] font-semibold text-stone-900">Historial</h2>
          {cargandoHistorial && historial.length === 0 ? (
            <p role="status" className="px-5 py-10 text-center text-sm text-stone-500">Cargando sorteos…</p>
          ) : errorHistorial && historial.length === 0 ? (
            <div className="p-5">
              <Aviso
                tono="error"
                titulo="No se pudo cargar el historial"
                accion={<Boton variante="secundario" onClick={() => void cargarHistorial()}>Reintentar</Boton>}
              >
                {errorHistorial}
              </Aviso>
            </div>
          ) : historial.length === 0 ? (
            <EstadoVacio titulo="Aún no hay sorteos" descripcion="Cada sorteo que hagas queda registrado aquí con su ganador." />
          ) : (
            <ul className="max-h-[560px] divide-y divide-stone-100 overflow-y-auto">
              {historial.map(s => {
                const telefonoHistorial = telefonoLegible(s.ganador_telefono);
                return (
                  <li key={s.id} className="px-5 py-3">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="min-w-0 truncate text-sm font-medium text-stone-900">{s.nombre}</p>
                      <span className="flex-shrink-0 text-xs text-stone-500">{formatearFecha(s.created_at)}</span>
                    </div>
                    <p className="mt-0.5 text-sm text-stone-600">Premio: {s.premio}</p>
                    {s.ganador_nombre ? (
                      <p className="mt-1 text-sm">
                        <span className="font-medium text-oliva-700">{s.ganador_nombre} {s.ganador_apellido}</span>
                        {s.total_participantes != null && (
                          <span className="text-stone-500"> · de {plural(s.total_participantes, 'participante', 'participantes')}</span>
                        )}
                      </p>
                    ) : (
                      <p className="mt-1 text-sm text-stone-500">Sin ganador</p>
                    )}
                    {s.ganador_nombre && telefonoHistorial && (
                      <p className="mt-0.5 text-xs tabular-nums text-stone-500">Tel. {telefonoHistorial}</p>
                    )}
                    {s.min_pedidos != null && (
                      <p className="mt-0.5 text-xs text-stone-500">Mínimo: {plural(s.min_pedidos, 'pedido', 'pedidos')}</p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {toast && (
        <Aviso flotante tono={toast.tipo === 'exito' ? 'exito' : 'error'} alCerrar={() => setToast(null)}>
          {toast.msg}
        </Aviso>
      )}
    </div>
  );
};

export default SorteosRifas;
