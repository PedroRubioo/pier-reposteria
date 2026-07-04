import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Check, X, LocateFixed, RefreshCw } from 'lucide-react';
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

export interface CoordenadasMapa {
  lat: number;
  lng: number;
}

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
  const [seleccion, setSeleccion] = useState<CoordenadasMapa | null>(null);
  const [buscandoGPS, setBuscandoGPS] = useState(false);
  const [avisoGPS, setAvisoGPS] = useState('');

  useEffect(() => {
    if (!abierto || !contenedorRef.current) return;

    const centro: [number, number] = inicial ? [inicial.lat, inicial.lng] : CENTRO_HUEJUTLA;
    const mapa = L.map(contenedorRef.current).setView(centro, inicial ? 17 : 15);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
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

    // El modal termina de renderizar después de montar el mapa
    setTimeout(() => mapa.invalidateSize(), 100);

    return () => {
      mapa.remove();
      mapaRef.current = null;
      marcadorRef.current = null;
    };
  }, [abierto, inicial]);

  const centrarConGPS = () => {
    if (!navigator.geolocation) {
      setAvisoGPS('Tu navegador no soporta geolocalización; mueve el pin manualmente.');
      return;
    }
    setBuscandoGPS(true);
    setAvisoGPS('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const latlng = L.latLng(pos.coords.latitude, pos.coords.longitude);
        mapaRef.current?.setView(latlng, 17);
        marcadorRef.current?.setLatLng(latlng);
        setSeleccion({ lat: parseFloat(latlng.lat.toFixed(6)), lng: parseFloat(latlng.lng.toFixed(6)) });
        setAvisoGPS('Pin colocado en tu ubicación aproximada; en computadora puede ser imprecisa, ajústalo a tu casa.');
        setBuscandoGPS(false);
      },
      () => {
        setAvisoGPS('No se pudo obtener tu ubicación; navega el mapa y coloca el pin manualmente.');
        setBuscandoGPS(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  if (!abierto) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onCerrar} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-4xl h-[80vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div>
            <h3 className="font-bold text-gray-800 flex items-center gap-2"><MapPin size={18} className="text-pier-verde" /> Ubica tu domicilio</h3>
            <p className="text-xs text-gray-500 mt-0.5">Haz clic sobre tu casa o arrastra el pin. Acércate con la rueda del mouse o los botones +/−.</p>
          </div>
          <button onClick={onCerrar} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"><X size={18} /></button>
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
