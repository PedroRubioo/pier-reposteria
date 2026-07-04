import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Check, X, LocateFixed, RefreshCw, Search } from 'lucide-react';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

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
  const contexto = [p.district, p.city || p.county].filter(Boolean).filter(v => v !== principal);
  return [principal, ...contexto].filter(Boolean).join(', ') || 'Lugar sin nombre';
};

interface SelectorUbicacionMapaProps {
  abierto: boolean;
  inicial: CoordenadasMapa | null;
  onConfirmar: (coords: CoordenadasMapa) => void;
  onCerrar: () => void;
}

const SelectorUbicacionMapa = ({ abierto, inicial, onConfirmar, onCerrar }: SelectorUbicacionMapaProps) => {
  const contenedorRef = useRef<HTMLDivElement>(null);
  const mapaRef = useRef<L.Map | null>(null);
  const marcadorRef = useRef<L.Marker | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const omitirBusquedaRef = useRef(false);
  const [seleccion, setSeleccion] = useState<CoordenadasMapa | null>(null);
  const [buscandoGPS, setBuscandoGPS] = useState(false);
  const [avisoGPS, setAvisoGPS] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [buscando, setBuscando] = useState(false);
  const [resultados, setResultados] = useState<ResultadoBusqueda[]>([]);
  const [sinResultados, setSinResultados] = useState(false);

  useEffect(() => {
    if (!abierto || !contenedorRef.current) return;

    const centro: [number, number] = inicial ? [inicial.lat, inicial.lng] : CENTRO_HUEJUTLA;
    const mapa = L.map(contenedorRef.current).setView(centro, inicial ? 17 : 15);
    // Estilo CARTO Voyager: misma data de OSM pero con apariencia tipo Google Maps
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
      maxZoom: 19,
      subdomains: 'abcd',
    }).addTo(mapa);

    const marcador = L.marker(centro, { draggable: true, icon: iconoPin }).addTo(mapa);
    const actualizar = (latlng: L.LatLng) => {
      setSeleccion({ lat: parseFloat(latlng.lat.toFixed(6)), lng: parseFloat(latlng.lng.toFixed(6)) });
    };
    marcador.on('dragend', () => actualizar(marcador.getLatLng()));
    mapa.on('click', (e: L.LeafletMouseEvent) => {
      marcador.setLatLng(e.latlng);
      actualizar(e.latlng);
    });

    mapaRef.current = mapa;
    marcadorRef.current = marcador;
    setSeleccion(inicial);
    setAvisoGPS('');
    setBusqueda('');
    setResultados([]);
    setSinResultados(false);

    // El modal termina de renderizar después de montar el mapa
    setTimeout(() => mapa.invalidateSize(), 100);

    return () => {
      mapa.remove();
      mapaRef.current = null;
      marcadorRef.current = null;
    };
  }, [abierto, inicial]);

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
        const encontrados: ResultadoBusqueda[] = (data.features || []).map(f => ({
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

  const irA = (lat: number, lng: number, zoom = 17) => {
    const latlng = L.latLng(lat, lng);
    mapaRef.current?.setView(latlng, zoom);
    marcadorRef.current?.setLatLng(latlng);
    setSeleccion({ lat: parseFloat(lat.toFixed(6)), lng: parseFloat(lng.toFixed(6)) });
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
      setAvisoGPS('Tu navegador no soporta geolocalización; mueve el pin manualmente.');
      return;
    }
    setBuscandoGPS(true);
    setAvisoGPS('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        irA(pos.coords.latitude, pos.coords.longitude, 17);
        setAvisoGPS('Pin colocado en tu ubicación aproximada; en computadora puede ser imprecisa, ajústalo a tu casa.');
        setBuscandoGPS(false);
      },
      () => {
        setAvisoGPS('No se pudo obtener tu ubicación; usa el buscador o coloca el pin manualmente.');
        setBuscandoGPS(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  if (!abierto) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-2 sm:p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onCerrar} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-6xl h-[92vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 pt-4 pb-3">
          <div>
            <h3 className="font-bold text-gray-800 flex items-center gap-2"><MapPin size={18} className="text-pier-verde" /> Ubica tu domicilio</h3>
            <p className="text-xs text-gray-500 mt-0.5">Busca tu colonia o calle, luego haz clic sobre tu casa o arrastra el pin para afinar.</p>
          </div>
          <button onClick={onCerrar} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"><X size={18} /></button>
        </div>

        {/* Buscador en tiempo real (Photon / OpenStreetMap) */}
        <div className="relative px-5 pb-3 border-b border-gray-100">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input type="text" value={busqueda}
              onChange={e => setBusqueda(e.target.value)}
              className="w-full pl-9 pr-10 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde"
              placeholder="Escribe tu colonia, calle o comunidad (ej. Colonia Juárez, Chalahuiyapa...)" />
            {buscando && <RefreshCw size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-pier-verde animate-spin" />}
          </div>
          {(resultados.length > 0 || sinResultados) && (
            // z-index mayor a 1000: los panes internos de Leaflet llegan hasta ahí y taparían la lista
            <div className="absolute z-[1200] left-5 right-5 mt-1 bg-white rounded-xl border border-gray-200 shadow-xl overflow-hidden">
              {resultados.map(r => (
                <button key={r.id} onClick={() => elegirResultado(r)}
                  className="w-full flex items-center gap-2 px-3 py-2.5 text-left hover:bg-pier-verde/5 transition-colors border-b border-gray-50 last:border-0">
                  <MapPin size={14} className="text-pier-verde flex-shrink-0" />
                  <span className="text-sm text-gray-700">{r.etiqueta}</span>
                </button>
              ))}
              {sinResultados && (
                <p className="px-3 py-2.5 text-xs text-gray-400">Sin resultados en la zona de Huejutla. Intenta con otro nombre o coloca el pin directamente en el mapa.</p>
              )}
            </div>
          )}
        </div>

        <div ref={contenedorRef} className="flex-1 min-h-0" />

        <div className="px-5 py-4 border-t border-gray-100 space-y-2">
          {avisoGPS && <p className="text-[11px] text-amber-600">{avisoGPS}</p>}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <button onClick={centrarConGPS} disabled={buscandoGPS}
              className="flex items-center justify-center gap-2 px-4 py-2.5 border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-50">
              {buscandoGPS ? <><RefreshCw size={14} className="animate-spin" /> Buscando...</> : <><LocateFixed size={14} /> Ir a mi ubicación</>}
            </button>
            <p className="flex-1 text-xs text-gray-400 text-center sm:text-left">
              {seleccion ? <span className="font-mono">{seleccion.lat}, {seleccion.lng}</span> : 'Aún no has colocado el pin'}
            </p>
            <div className="flex gap-2">
              <button onClick={onCerrar}
                className="px-4 py-2.5 text-sm font-semibold text-gray-600 bg-gray-100 rounded-xl hover:bg-gray-200 transition-colors">Cancelar</button>
              <button onClick={() => seleccion && onConfirmar(seleccion)} disabled={!seleccion}
                className="flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-pier-verde rounded-xl hover:bg-pier-verde-oscuro transition-colors disabled:opacity-50">
                <Check size={15} /> Confirmar ubicación
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SelectorUbicacionMapa;
