import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useIsPresent, useReducedMotion } from 'motion/react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

// Mapa para ubicar el domicilio (lo abre la hoja de dirección del checkout,
// Diseno_Panel_Cliente.md §4.5). Va en su propio portal a document.body con
// z-[65], encima de la hoja (z-[60]) y debajo de los avisos (z-[70]): un
// fixed dentro de un panel con transform quedaría atrapado en ese panel.
// Entra con resorte (desde abajo en teléfono, con escala en escritorio) y al
// terminar la entrada llama a invalidateSize(), además del setTimeout de
// siempre, para que Leaflet no pinte los mosaicos desacomodados.
//
// Escape y Tab se atienden en la fase de captura: Escape cierra solo el mapa
// (la hoja de abajo no se entera) y Tab no sale del mapa.

// Vite empaqueta los assets con hash; los paths por default de Leaflet se rompen
const iconoPin = L.icon({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  shadowSize: [41, 41],
});

// Centro de Huejutla de Reyes: punto de partida cuando no hay ubicación previa
const CENTRO_HUEJUTLA: [number, number] = [21.1418, -98.42];
// Caja que abarca la ciudad y las comunidades cercanas (minLon,minLat,maxLon,maxLat)
const BBOX_HUEJUTLA = '-98.62,21.02,-98.27,21.27';

// Los mismos valores de src/cliente/movimiento/tokens.ts (RESORTE.hoja,
// RESORTE.ui, DURACION y CURVA.salida). Este archivo no importa de la
// carpeta del cliente: su chunk se precarga y no puede depender de uno de
// assets/panel/ (vite.config.ts, pier-verificar-paneles).
const RESORTE_HOJA = { type: 'spring', stiffness: 320, damping: 32 } as const;
const RESORTE_UI = { type: 'spring', stiffness: 420, damping: 34, mass: 0.9 } as const;
const DURACION_CORTA = 0.18;
const DURACION_MEDIA = 0.28;
const CURVA_SALIDA: [number, number, number, number] = [0.4, 0, 1, 1];

const ENFOCABLES =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Íconos de lucide (licencia ISC) dibujados aquí: si se importaran de
// lucide-react, Rollup los tomaría del chunk del checkout (assets/panel/),
// que este chunk precargado no puede importar.
const TRAZOS = {
  pin: (
    <>
      <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" />
      <circle cx="12" cy="10" r="3" />
    </>
  ),
  palomita: <path d="M20 6 9 17l-5-5" />,
  cerrar: (
    <>
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </>
  ),
  ubicar: (
    <>
      <line x1="2" x2="5" y1="12" y2="12" />
      <line x1="19" x2="22" y1="12" y2="12" />
      <line x1="12" x2="12" y1="2" y2="5" />
      <line x1="12" x2="12" y1="19" y2="22" />
      <circle cx="12" cy="12" r="7" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  girando: <path d="M21 12a9 9 0 1 1-6.219-8.56" />,
  buscar: (
    <>
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </>
  ),
} as const;

function Icono({ nombre, tamano, className }: { nombre: keyof typeof TRAZOS; tamano: number; className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={tamano}
      height={tamano}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {TRAZOS[nombre]}
    </svg>
  );
}

const PRESIONABLE =
  'transition-[color,background-color,border-color,box-shadow,opacity,transform] duration-150 ease-out motion-safe:active:scale-[0.97]';
const BASE_BOTON =
  'inline-flex h-11 items-center justify-center gap-2 rounded-xl text-[15px] font-semibold disabled:cursor-not-allowed disabled:opacity-60';
const BOTON_PRIMARIO = `${BASE_BOTON} bg-pier-verde px-5 text-white hover:bg-pier-verde-oscuro ${PRESIONABLE}`;
const BOTON_SECUNDARIO = `${BASE_BOTON} bg-white px-4 text-pier-verde-oscuro ring-1 ring-pier-verde/30 hover:bg-pier-verde/5 ${PRESIONABLE}`;

export interface CoordenadasMapa {
  lat: number;
  lng: number;
}

interface ResultadoBusqueda {
  id: string;
  etiqueta: string;
  lat: number;
  lng: number;
}

// Respuesta GeoJSON de Photon (geocodificador de OSM pensado para autocompletar)
interface PhotonFeature {
  geometry: { coordinates: [number, number] };
  properties: {
    osm_id: number;
    osm_type?: string;
    name?: string;
    street?: string;
    housenumber?: string;
    district?: string;
    city?: string;
    county?: string;
    state?: string;
  };
}

const etiquetaDe = (p: PhotonFeature['properties']): string => {
  const principal = p.name || [p.street, p.housenumber].filter(Boolean).join(' ');
  const contexto = [p.district, p.city || p.county].filter(Boolean).filter((v) => v !== principal);
  return [principal, ...contexto].filter(Boolean).join(', ') || 'Lugar sin nombre';
};

const redondear = (lat: number, lng: number): CoordenadasMapa => ({
  lat: parseFloat(lat.toFixed(6)),
  lng: parseFloat(lng.toFixed(6)),
});

interface SelectorUbicacionMapaProps {
  abierto: boolean;
  inicial: CoordenadasMapa | null;
  onConfirmar: (coords: CoordenadasMapa) => void;
  onCerrar: () => void;
}

function PanelMapa({ inicial, onConfirmar, onCerrar }: Omit<SelectorUbicacionMapaProps, 'abierto'>) {
  const presente = useIsPresent();
  const reducido = useReducedMotion() === true;
  // Hoja desde abajo en teléfono; centrado con escala desde 640 px (como Dialogo)
  const [escritorio] = useState(() => window.matchMedia('(min-width: 640px)').matches);
  const idTitulo = useId();
  const idAyuda = useId();
  const idBuscador = useId();
  const idResultados = useId();

  const panelRef = useRef<HTMLDivElement>(null);
  const buscadorRef = useRef<HTMLInputElement>(null);
  const contenedorRef = useRef<HTMLDivElement>(null);
  const mapaRef = useRef<L.Map | null>(null);
  const marcadorRef = useRef<L.Marker | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const omitirBusquedaRef = useRef(false);

  const [seleccion, setSeleccion] = useState<CoordenadasMapa | null>(inicial);
  const [inicialVisto, setInicialVisto] = useState(inicial);
  if (inicial !== inicialVisto) {
    setInicialVisto(inicial);
    setSeleccion(inicial);
  }
  const [buscandoGPS, setBuscandoGPS] = useState(false);
  const [avisoGPS, setAvisoGPS] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [buscando, setBuscando] = useState(false);
  const [resultados, setResultados] = useState<ResultadoBusqueda[]>([]);
  const [sinResultados, setSinResultados] = useState(false);
  const hayLista = resultados.length > 0 || sinResultados;

  // Los escuchas del documento siempre usan lo más reciente
  const actual = useRef({ onCerrar, hayLista });
  useEffect(() => {
    actual.current = { onCerrar, hayLista };
  });

  // Leaflet vive mientras el panel está montado (también durante la salida)
  useEffect(() => {
    if (!contenedorRef.current) return;
    const centro: [number, number] = inicial ? [inicial.lat, inicial.lng] : CENTRO_HUEJUTLA;
    const mapa = L.map(contenedorRef.current).setView(centro, inicial ? 17 : 15);
    // Mosaicos de OpenStreetMap (ya permitidos en la CSP de vercel.json). Los de
    // CARTO Voyager ahora piden llave: llegaban con «API KEY REQUIRED» y sin calles
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(mapa);

    const marcador = L.marker(centro, { draggable: true, icon: iconoPin }).addTo(mapa);
    const actualizar = (latlng: L.LatLng) => setSeleccion(redondear(latlng.lat, latlng.lng));
    marcador.on('dragend', () => actualizar(marcador.getLatLng()));
    mapa.on('click', (e: L.LeafletMouseEvent) => {
      marcador.setLatLng(e.latlng);
      actualizar(e.latlng);
    });

    mapaRef.current = mapa;
    marcadorRef.current = marcador;

    // Respaldo por si la animación de entrada no avisa (pestaña en segundo plano)
    const temporizador = window.setTimeout(() => mapa.invalidateSize(), 100);
    return () => {
      window.clearTimeout(temporizador);
      mapa.remove();
      mapaRef.current = null;
      marcadorRef.current = null;
    };
  }, [inicial]);

  // Foco al buscador, Escape y Tab atrapado (en captura: la hoja de abajo no los recibe)
  useEffect(() => {
    if (!presente) return;
    const previo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    buscadorRef.current?.focus({ preventScroll: true });

    const alTeclear = (e: KeyboardEvent) => {
      const panel = panelRef.current;
      if (!panel) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (actual.current.hayLista) {
          setResultados([]);
          setSinResultados(false);
        } else {
          actual.current.onCerrar();
        }
        return;
      }
      if (e.key !== 'Tab') return;
      const enfocables = Array.from(panel.querySelectorAll<HTMLElement>(ENFOCABLES)).filter(
        (elemento) => elemento.getClientRects().length > 0,
      );
      if (enfocables.length === 0) return;
      const activo = document.activeElement;
      const dentro = activo instanceof Node && panel.contains(activo);
      const inicio = enfocables[0];
      const fin = enfocables[enfocables.length - 1];
      if (e.shiftKey && (!dentro || activo === inicio)) {
        e.preventDefault();
        fin.focus();
      } else if (!e.shiftKey && (!dentro || activo === fin)) {
        e.preventDefault();
        inicio.focus();
      }
    };

    document.addEventListener('keydown', alTeclear, true);
    return () => {
      document.removeEventListener('keydown', alTeclear, true);
      if (previo?.isConnected) previo.focus({ preventScroll: true });
    };
  }, [presente]);

  // Búsqueda en tiempo real: espera 400ms tras la última tecla y cancela la petición anterior
  useEffect(() => {
    if (omitirBusquedaRef.current) {
      omitirBusquedaRef.current = false;
      return;
    }
    const q = busqueda.trim();
    setSinResultados(false);
    if (q.length < 3) {
      setResultados([]);
      setBuscando(false);
      return;
    }
    const timer = setTimeout(async () => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setBuscando(true);
      try {
        const params = new URLSearchParams({
          q,
          limit: '6',
          bbox: BBOX_HUEJUTLA,
          lat: String(CENTRO_HUEJUTLA[0]),
          lon: String(CENTRO_HUEJUTLA[1]),
        });
        const res = await fetch(`https://photon.komoot.io/api/?${params.toString()}`, { signal: controller.signal });
        const data: { features?: PhotonFeature[] } = await res.json();
        if (controller.signal.aborted) return;
        const encontrados: ResultadoBusqueda[] = (data.features || []).map((f) => ({
          id: `${f.properties.osm_type || ''}${f.properties.osm_id}`,
          etiqueta: etiquetaDe(f.properties),
          lat: f.geometry.coordinates[1],
          lng: f.geometry.coordinates[0],
        }));
        setResultados(encontrados);
        setSinResultados(encontrados.length === 0);
        setBuscando(false);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setResultados([]);
        setSinResultados(true);
        setBuscando(false);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [busqueda]);

  // Al desmontar, la búsqueda en vuelo ya no sirve
  useEffect(() => () => abortRef.current?.abort(), []);

  const irA = (lat: number, lng: number, zoom = 17) => {
    const latlng = L.latLng(lat, lng);
    mapaRef.current?.setView(latlng, zoom);
    marcadorRef.current?.setLatLng(latlng);
    setSeleccion(redondear(lat, lng));
  };

  const elegirResultado = (r: ResultadoBusqueda) => {
    irA(r.lat, r.lng, 17);
    setResultados([]);
    setSinResultados(false);
    omitirBusquedaRef.current = true;
    setBusqueda(r.etiqueta);
  };

  const centrarConGPS = () => {
    if (!navigator.geolocation) {
      setAvisoGPS('Tu navegador no permite usar la ubicación; mueve el pin a mano.');
      return;
    }
    setBuscandoGPS(true);
    setAvisoGPS('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        irA(pos.coords.latitude, pos.coords.longitude, 17);
        setAvisoGPS('Pusimos el pin en tu ubicación aproximada; en computadora puede fallar por unas calles: ajústalo a tu casa.');
        setBuscandoGPS(false);
      },
      () => {
        setAvisoGPS('No pudimos obtener tu ubicación; usa el buscador o coloca el pin a mano.');
        setBuscandoGPS(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const animacionPanel = reducido
    ? {
        initial: { opacity: 0 },
        animate: { opacity: 1, transition: { duration: DURACION_CORTA } },
        exit: { opacity: 0, transition: { duration: DURACION_CORTA } },
      }
    : escritorio
      ? {
          initial: { opacity: 0, scale: 0.96 },
          animate: { opacity: 1, scale: 1, transition: RESORTE_UI },
          exit: { opacity: 0, scale: 0.96, transition: { duration: DURACION_CORTA, ease: CURVA_SALIDA } },
        }
      : {
          initial: { y: '100%' },
          animate: { y: 0, transition: RESORTE_HOJA },
          exit: { y: '100%', transition: { duration: DURACION_MEDIA, ease: CURVA_SALIDA } },
        };

  return (
    <div className={`fixed inset-0 z-[65] ${presente ? '' : 'pointer-events-none'}`}>
      <motion.div
        aria-hidden="true"
        className="absolute inset-0 bg-black/60"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: DURACION_CORTA }}
        onClick={onCerrar}
      />
      <div className="pointer-events-none absolute inset-0 flex items-end justify-center sm:items-center sm:p-4">
        <motion.div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={idTitulo}
          aria-describedby={idAyuda}
          {...animacionPanel}
          onAnimationComplete={() => {
            // Terminó de entrar: Leaflet vuelve a medir su caja
            if (presente) mapaRef.current?.invalidateSize();
          }}
          className="pointer-events-auto relative flex h-[calc(100dvh-0.75rem)] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-xl sm:h-[min(88vh,820px)] sm:max-w-5xl sm:rounded-2xl"
        >
          <div className="flex items-start justify-between gap-3 px-5 pb-3 pt-4">
            <div className="min-w-0">
              <h2 id={idTitulo} className="flex items-center gap-2 text-[17px] font-semibold text-gray-900">
                <Icono nombre="pin" tamano={18} className="shrink-0 text-gray-500" />
                Ubica tu domicilio
              </h2>
              <p id={idAyuda} className="mt-0.5 text-[13px] text-gray-600">
                Busca tu colonia o calle; luego toca tu casa en el mapa o arrastra el pin para afinar.
              </p>
            </div>
            <button
              type="button"
              onClick={onCerrar}
              aria-label="Cerrar mapa"
              className={`-mr-2 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-gray-600 hover:bg-black/5 hover:text-gray-900 ${PRESIONABLE}`}
            >
              <Icono nombre="cerrar" tamano={20} />
            </button>
          </div>

          {/* Buscador en tiempo real (Photon / OpenStreetMap) */}
          <div className="relative border-b border-gray-100 px-5 pb-3">
            <label htmlFor={idBuscador} className="sr-only">
              Buscar colonia, calle o comunidad
            </label>
            <div className="relative">
              <Icono nombre="buscar" tamano={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                ref={buscadorRef}
                id={idBuscador}
                type="text"
                role="combobox"
                aria-expanded={hayLista}
                aria-controls={idResultados}
                aria-autocomplete="list"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                autoComplete="off"
                className="h-11 w-full rounded-xl border border-gray-300 bg-white pl-10 pr-10 text-[15px] text-gray-900 focus:border-pier-verde focus:outline-none focus:ring-2 focus:ring-pier-verde/30"
                placeholder="Colonia, calle o comunidad (p. ej. Colonia Juárez)"
              />
              {buscando && (
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-pier-verde">
                  <Icono nombre="girando" tamano={16} className="motion-safe:animate-spin" />
                </span>
              )}
            </div>
            <AnimatePresence>
              {hayLista && (
                // z-index mayor a 1000: los panes internos de Leaflet llegan hasta ahí y taparían la lista
                <motion.div
                  id={idResultados}
                  role="listbox"
                  aria-label="Lugares encontrados"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0, transition: { duration: DURACION_CORTA } }}
                  exit={{ opacity: 0, transition: { duration: DURACION_CORTA } }}
                  className="absolute left-5 right-5 z-[1200] mt-1 max-h-72 overflow-y-auto rounded-xl bg-white py-1 shadow-xl ring-1 ring-black/10"
                >
                  {resultados.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      role="option"
                      aria-selected={false}
                      onClick={() => elegirResultado(r)}
                      className="flex min-h-11 w-full items-center gap-2 px-3.5 py-2 text-left text-[14px] text-gray-800 transition-colors duration-150 hover:bg-pier-verde/5 focus-visible:bg-pier-verde/10"
                    >
                      <Icono nombre="pin" tamano={14} className="shrink-0 text-gray-500" />
                      <span>{r.etiqueta}</span>
                    </button>
                  ))}
                  {sinResultados && (
                    <p className="px-3.5 py-2.5 text-[13px] text-gray-600">
                      Sin resultados en la zona de Huejutla. Intenta con otro nombre o coloca el pin directamente en el mapa.
                    </p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div ref={contenedorRef} className="min-h-0 flex-1 bg-pier-arena" />

          <div className="space-y-2 border-t border-gray-100 px-5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 sm:pb-4">
            {avisoGPS && (
              <p role="status" className="text-[13px] text-gray-700">
                {avisoGPS}
              </p>
            )}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
              <button type="button" onClick={centrarConGPS} disabled={buscandoGPS} className={BOTON_SECUNDARIO}>
                {buscandoGPS ? (
                  <>
                    <Icono nombre="girando" tamano={16} className="motion-safe:animate-spin" />
                    Buscando…
                  </>
                ) : (
                  <>
                    <Icono nombre="ubicar" tamano={16} />
                    Ir a mi ubicación
                  </>
                )}
              </button>
              <p className="flex-1 text-center text-[13px] tabular-nums text-gray-600 sm:text-left">
                {seleccion ? `${seleccion.lat}, ${seleccion.lng}` : 'Aún no colocas el pin'}
              </p>
              <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-2 sm:flex">
                <button type="button" onClick={onCerrar} className={BOTON_SECUNDARIO}>
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => seleccion && onConfirmar(seleccion)}
                  disabled={!seleccion}
                  className={BOTON_PRIMARIO}
                >
                  <Icono nombre="palomita" tamano={16} />
                  Confirmar ubicación
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

const SelectorUbicacionMapa = ({ abierto, inicial, onConfirmar, onCerrar }: SelectorUbicacionMapaProps) =>
  createPortal(
    <AnimatePresence>
      {abierto && <PanelMapa key="mapa" inicial={inicial} onConfirmar={onConfirmar} onCerrar={onCerrar} />}
    </AnimatePresence>,
    document.body,
  );

export default SelectorUbicacionMapa;
