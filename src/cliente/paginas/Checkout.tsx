import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MapPin, Clock, CreditCard, Check, ChevronLeft, ShieldCheck, AlertCircle,
  RefreshCw, Store, Bike, Plus, Home, X, Pencil, Zap, LocateFixed, ExternalLink
} from 'lucide-react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { HORARIO_TEXTO, HORA_MIN_INPUT, HORA_MAX_INPUT, HORA_APERTURA, HORA_CIERRE, dentroDeHorario } from '../../utils/horarioNegocio';
import SelectorUbicacionMapa from '../../components/SelectorUbicacionMapa';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

type Modalidad = 'pickup' | 'domicilio';

interface ItemCarrito {
  carrito_item_id: number;
  producto_id: number;
  nombre: string;
  imagen_url: string | null;
  precio_unitario: string;
  subtotal: string;
  tamano: string;
  cantidad: number;
  categoria: string;
}

interface CarritoData {
  items: ItemCarrito[];
  total: number;
  total_items: number;
}

interface PedidoCreado {
  id: number;
  numero: string;
  total: string;
  estado: string;
}

interface Direccion {
  id: number;
  alias: string;
  calle_numero: string;
  colonia: string;
  referencias: string | null;
  telefono_contacto: string | null;
  lat: string | null;
  lng: string | null;
  zona_id: number | null;
  zona_nombre: string | null;
  tarifa: string | null;
}

interface ColoniaCobertura {
  colonia: string;
  zona: string;
  tarifa: string;
}

interface Coordenadas {
  lat: number;
  lng: number;
}

interface ErroresEntrega {
  fecha?: string;
  hora?: string;
  nombreRecoge?: string;
  telefono?: string;
  direccion?: string;
}

interface ErroresDireccion {
  alias?: string;
  calle_numero?: string;
  colonia?: string;
  telefono_contacto?: string;
  coords?: string;
}

// Componente interno del formulario de pago con Stripe
const FormularioPagoStripe = ({ onPagoExitoso, onError, total, procesando, setProcesando }: {
  onPagoExitoso: () => void;
  onError: (msg: string) => void;
  total: number;
  procesando: boolean;
  setProcesando: (v: boolean) => void;
}) => {
  const stripe = useStripe();
  const elements = useElements();

  const handleSubmit = async () => {
    if (!stripe || !elements) return;
    setProcesando(true);
    onError('');
    const { error } = await stripe.confirmPayment({
      elements,
      redirect: 'if_required'
    });
    if (error) {
      onError(error.message || 'Error al procesar el pago');
      setProcesando(false);
    } else {
      onPagoExitoso();
    }
  };

  return (
    <>
      <div className="mb-6">
        <PaymentElement options={{ layout: 'tabs' }} />
      </div>
      <div className="flex items-center gap-2 text-sm text-gray-500 mb-6">
        <ShieldCheck size={20} className="text-green-500" />
        <span>Pago seguro procesado por Stripe. No almacenamos datos de tu tarjeta.</span>
      </div>
      <button onClick={handleSubmit} disabled={procesando || !stripe}
        className="w-full bg-gradient-to-r from-pier-verde to-pier-verde-oscuro text-white py-4 rounded-full font-bold text-lg hover:shadow-xl hover:scale-[1.02] transition-all disabled:opacity-50 flex items-center justify-center gap-2">
        {procesando ? (<><div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>Procesando...</>) : (<>Pagar ${total.toLocaleString('es-MX')}</>)}
      </button>
    </>
  );
};

const NUEVA_DIRECCION_INICIAL = { alias: '', calle_numero: '', colonia: '', referencias: '', telefono_contacto: '' };

const esGratis = (tarifa: string | null) => tarifa !== null && parseFloat(tarifa) === 0;

// Acepta "21.1416, -98.4198", un enlace largo de Google Maps con @lat,lng
// o con ?q=lat,lng (los enlaces cortos maps.app.goo.gl no traen coordenadas)
const parsearCoordenadas = (texto: string): Coordenadas | null => {
  const t = texto.trim();
  const m = t.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/)
    || t.match(/[?&]q=(-?\d+\.\d+),\s*(-?\d+\.\d+)/)
    || t.match(/^(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)$/);
  if (!m) return null;
  const lat = parseFloat(m[1]);
  const lng = parseFloat(m[2]);
  if (Number.isNaN(lat) || Number.isNaN(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat: parseFloat(lat.toFixed(6)), lng: parseFloat(lng.toFixed(6)) };
};

const Checkout = () => {
  const navigate = useNavigate();
  const [carrito, setCarrito] = useState<CarritoData | null>(null);
  const [cargando, setCargando] = useState(true);
  const [paso, setPaso] = useState(1);
  const [procesando, setProcesando] = useState(false);
  const [pedidoCreado, setPedidoCreado] = useState<PedidoCreado | null>(null);
  const [errorGeneral, setErrorGeneral] = useState('');
  const [avisoPorConfirmar, setAvisoPorConfirmar] = useState<string[]>([]);

  const [stripePromise, setStripePromise] = useState<ReturnType<typeof loadStripe> | null>(null);
  const [clientSecret, setClientSecret] = useState('');
  const [totalCobrado, setTotalCobrado] = useState(0);

  // ── Modalidad de entrega ──
  const [modalidad, setModalidad] = useState<Modalidad>('pickup');
  const [direcciones, setDirecciones] = useState<Direccion[]>([]);
  const [direccionId, setDireccionId] = useState<number | null>(null);
  const [cargandoDirecciones, setCargandoDirecciones] = useState(false);
  const [coloniasCobertura, setColoniasCobertura] = useState<ColoniaCobertura[]>([]);

  // ── Formulario de dirección (crear/editar) ──
  const [mostrarFormDireccion, setMostrarFormDireccion] = useState(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [nuevaDireccion, setNuevaDireccion] = useState(NUEVA_DIRECCION_INICIAL);
  const [erroresDireccion, setErroresDireccion] = useState<ErroresDireccion>({});
  const [coords, setCoords] = useState<Coordenadas | null>(null);
  const [capturandoUbicacion, setCapturandoUbicacion] = useState(false);
  const [mostrarUbicacionManual, setMostrarUbicacionManual] = useState(false);
  const [coordsTexto, setCoordsTexto] = useState('');
  const [modalMapa, setModalMapa] = useState(false);
  const [guardandoDireccion, setGuardandoDireccion] = useState(false);
  const [coloniaEnfocada, setColoniaEnfocada] = useState(false);

  // ── Programación de la entrega ──
  const [entregaInmediata, setEntregaInmediata] = useState(false);
  const [datosEntrega, setDatosEntrega] = useState({
    fecha: '',
    hora: '',
    nombreRecoge: '',
    telefono: '',
    notas: ''
  });
  const [erroresEntrega, setErroresEntrega] = useState<ErroresEntrega>({});

  const getToken = () => localStorage.getItem('pierreposteria_token');
  const authHeaders = useCallback(() => ({ 'Authorization': `Bearer ${getToken()}`, 'Content-Type': 'application/json' }), []);

  useEffect(() => {
    const cargar = async () => {
      try {
        const res = await fetch(`${API_URL}/api/carrito`, { headers: authHeaders() });
        const data = await res.json();
        if (data.success) {
          if (data.carrito.items.length === 0) { navigate('/cliente/carrito'); return; }
          setCarrito(data.carrito);
        }
      } catch { setErrorGeneral('Error al cargar carrito'); }
      finally { setCargando(false); }
    };
    cargar();
  }, [authHeaders, navigate]);

  const cargarDirecciones = useCallback(async () => {
    setCargandoDirecciones(true);
    try {
      const [dirRes, colRes] = await Promise.all([
        fetch(`${API_URL}/api/direcciones`, { headers: authHeaders() }),
        fetch(`${API_URL}/api/zonas-envio/colonias`),
      ]);
      const dirData = await dirRes.json();
      const colData = await colRes.json();
      if (dirData.success) setDirecciones(dirData.direcciones);
      if (colData.success) setColoniasCobertura(colData.colonias);
    } catch { setErrorGeneral('Error al cargar direcciones'); }
    finally { setCargandoDirecciones(false); }
  }, [authHeaders]);

  // Cargar libreta de direcciones al elegir envío a domicilio
  useEffect(() => {
    if (modalidad === 'domicilio' && direcciones.length === 0) cargarDirecciones();
  }, [modalidad, direcciones.length, cargarDirecciones]);

  // Hoy + 6 días; si es hoy, la hora debe ser posterior a la actual
  const fechasDisponibles = Array.from({ length: 7 }, (_, i) => {
    const fecha = new Date();
    fecha.setDate(fecha.getDate() + i);
    return fecha.toISOString().split('T')[0];
  });
  const hoy = fechasDisponibles[0];

  const direccionSeleccionada = direcciones.find(d => d.id === direccionId) || null;
  const costoEnvio = modalidad === 'domicilio' && direccionSeleccionada?.tarifa
    ? parseFloat(direccionSeleccionada.tarifa)
    : 0;
  const totalConEnvio = (carrito?.total || 0) + costoEnvio;

  // Sugerencias de colonia/comunidad según lo que escribe el usuario
  const sugerenciasColonia = coloniaEnfocada && nuevaDireccion.colonia.trim().length > 0
    ? coloniasCobertura.filter(c => c.colonia.toLowerCase().includes(nuevaDireccion.colonia.trim().toLowerCase())).slice(0, 8)
    : [];
  const coloniaSinCoincidencias = coloniaEnfocada && nuevaDireccion.colonia.trim().length > 0 && sugerenciasColonia.length === 0;

  const handleEntregaChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setDatosEntrega(prev => ({ ...prev, [name]: value }));
    if (erroresEntrega[name as keyof ErroresEntrega]) {
      setErroresEntrega(prev => ({ ...prev, [name]: undefined }));
    }
  };

  const formatearFecha = (fechaStr: string) => {
    const fecha = new Date(fechaStr + 'T00:00:00');
    return fecha.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
  };

  // ── Formulario de dirección ──
  const abrirFormNueva = () => {
    setNuevaDireccion(NUEVA_DIRECCION_INICIAL);
    setCoords(null);
    setEditandoId(null);
    setErroresDireccion({});
    setMostrarFormDireccion(true);
  };

  const abrirFormEditar = (d: Direccion) => {
    setNuevaDireccion({
      alias: d.alias,
      calle_numero: d.calle_numero,
      colonia: d.colonia,
      referencias: d.referencias || '',
      telefono_contacto: d.telefono_contacto || '',
    });
    setCoords(d.lat && d.lng ? { lat: parseFloat(d.lat), lng: parseFloat(d.lng) } : null);
    setEditandoId(d.id);
    setErroresDireccion({});
    setMostrarFormDireccion(true);
  };

  const cerrarForm = () => {
    setMostrarFormDireccion(false);
    setEditandoId(null);
    setNuevaDireccion(NUEVA_DIRECCION_INICIAL);
    setCoords(null);
    setErroresDireccion({});
  };

  const capturarUbicacion = () => {
    if (!navigator.geolocation) {
      setErroresDireccion(p => ({ ...p, coords: 'Tu navegador no soporta geolocalización. Usa la opción de Google Maps de abajo.' }));
      setMostrarUbicacionManual(true);
      return;
    }
    setCapturandoUbicacion(true);
    setErroresDireccion(p => ({ ...p, coords: undefined }));
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: parseFloat(pos.coords.latitude.toFixed(6)), lng: parseFloat(pos.coords.longitude.toFixed(6)) });
        setCapturandoUbicacion(false);
        setMostrarUbicacionManual(false);
      },
      (err) => {
        // Brave/Windows suele fallar sin preguntar si la ubicación del sistema está apagada
        const mensajes: Record<number, string> = {
          1: 'El permiso de ubicación está bloqueado para este sitio. Habilítalo en el candado de la barra de direcciones, o usa la opción de Google Maps.',
          2: 'Tu equipo no pudo determinar la ubicación (revisa la ubicación de Windows o usa la opción de Google Maps).',
          3: 'Se agotó el tiempo obteniendo la ubicación. Intenta de nuevo o usa la opción de Google Maps.',
        };
        setErroresDireccion(p => ({ ...p, coords: mensajes[err.code] || 'No se pudo obtener tu ubicación. Usa la opción de Google Maps.' }));
        setCapturandoUbicacion(false);
        setMostrarUbicacionManual(true);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const aplicarCoordsManuales = (texto: string) => {
    setCoordsTexto(texto);
    const parseadas = parsearCoordenadas(texto);
    if (parseadas) {
      setCoords(parseadas);
      setErroresDireccion(p => ({ ...p, coords: undefined }));
      setCoordsTexto('');
      setMostrarUbicacionManual(false);
    }
  };

  const validarDireccion = (): boolean => {
    const errores: ErroresDireccion = {};
    if (!nuevaDireccion.alias.trim()) errores.alias = 'El alias es obligatorio';
    if (!nuevaDireccion.calle_numero.trim()) {
      errores.calle_numero = 'La calle y número son obligatorios';
    } else if (!/\d/.test(nuevaDireccion.calle_numero)) {
      errores.calle_numero = 'Incluye el número de la casa (ej. Iturbide 356)';
    }
    if (!nuevaDireccion.colonia.trim()) errores.colonia = 'Selecciona tu colonia o comunidad';
    if (nuevaDireccion.telefono_contacto.trim() && !/^\d{10}$/.test(nuevaDireccion.telefono_contacto.replace(/\s/g, ''))) {
      errores.telefono_contacto = 'El teléfono debe tener 10 dígitos';
    }
    if (!coords) errores.coords = 'Marca la ubicación de tu domicilio con el botón de GPS';
    setErroresDireccion(errores);
    return Object.keys(errores).length === 0;
  };

  const guardarDireccion = async () => {
    if (!validarDireccion()) return;
    setGuardandoDireccion(true);
    setErrorGeneral('');
    try {
      const res = await fetch(editandoId ? `${API_URL}/api/direcciones/${editandoId}` : `${API_URL}/api/direcciones`, {
        method: editandoId ? 'PUT' : 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ ...nuevaDireccion, lat: coords?.lat, lng: coords?.lng }),
      });
      const data = await res.json();
      if (data.success) {
        const idGuardado = editandoId || data.direccion.id;
        cerrarForm();
        setDirecciones([]);
        await cargarDirecciones();
        setDireccionId(idGuardado);
      } else {
        setErrorGeneral(data.message || 'Error al guardar dirección');
      }
    } catch { setErrorGeneral('Error de conexión al guardar dirección'); }
    finally { setGuardandoDireccion(false); }
  };

  // ── Validación Paso 1 ──
  const validarEntrega = (): boolean => {
    const errores: ErroresEntrega = {};

    if (!entregaInmediata) {
      if (!datosEntrega.fecha) errores.fecha = modalidad === 'pickup' ? 'Selecciona una fecha de recolección' : 'Selecciona una fecha de entrega';
      if (!datosEntrega.hora) {
        errores.hora = modalidad === 'pickup' ? 'Selecciona una hora de recolección' : 'Selecciona una hora de entrega';
      } else {
        const [h, m] = datosEntrega.hora.split(':').map(Number);
        if (h < HORA_APERTURA || h > HORA_CIERRE || (h === HORA_CIERRE && m > 0)) {
          errores.hora = `El horario de servicio es de ${HORARIO_TEXTO}`;
        } else if (datosEntrega.fecha === hoy) {
          const programada = new Date(`${datosEntrega.fecha}T${datosEntrega.hora}:00`);
          if (programada <= new Date()) errores.hora = 'Para hoy, elige una hora posterior a la actual';
        }
      }
    }

    if (modalidad === 'pickup') {
      if (!datosEntrega.nombreRecoge.trim()) {
        errores.nombreRecoge = 'El nombre es obligatorio';
      } else if (datosEntrega.nombreRecoge.trim().length < 3) {
        errores.nombreRecoge = 'El nombre debe tener al menos 3 caracteres';
      } else if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/.test(datosEntrega.nombreRecoge.trim())) {
        errores.nombreRecoge = 'El nombre solo puede contener letras';
      }

      if (!datosEntrega.telefono.trim()) {
        errores.telefono = 'El teléfono es obligatorio';
      } else if (!/^\d{10}$/.test(datosEntrega.telefono.replace(/\s/g, ''))) {
        errores.telefono = 'Ingresa un teléfono válido de 10 dígitos';
      }
    } else {
      if (!direccionSeleccionada) {
        errores.direccion = 'Selecciona una dirección de entrega';
      } else if (!direccionSeleccionada.tarifa) {
        errores.direccion = `Sin cobertura en "${direccionSeleccionada.colonia}". Elige otra dirección o recoge en sucursal.`;
      }
    }

    setErroresEntrega(errores);
    return Object.keys(errores).length === 0;
  };

  const handleContinuarPago = async () => {
    if (!validarEntrega()) return;

    setProcesando(true);
    setErrorGeneral('');
    try {
      // Crear Payment Intent desde el carrito (NO crea pedido aún).
      // El backend recalcula subtotal y envío; el total mostrado viene de ahí.
      // La fecha de recogida viaja desde aquí: si es para OTRO día, el
      // backend permite productos sin stock hoy (pedido "por confirmar")
      const horarioIntentISO = entregaInmediata
        ? new Date().toISOString()
        : new Date(`${datosEntrega.fecha}T${datosEntrega.hora}:00`).toISOString();
      const resIntent = await fetch(`${API_URL}/api/pagos/crear-intent`, {
        method: 'POST', headers: authHeaders(),
        body: JSON.stringify({
          tipo_entrega: modalidad,
          direccion_id: modalidad === 'domicilio' ? direccionId : null,
          horario_recogida: modalidad === 'pickup' ? horarioIntentISO : null,
        })
      });
      const dataIntent = await resIntent.json();
      if (!dataIntent.success) {
        setErrorGeneral(dataIntent.message || 'Error al iniciar pago');
        setProcesando(false);
        return;
      }

      setAvisoPorConfirmar(dataIntent.por_confirmar ? (dataIntent.productos_por_confirmar || []) : []);
      setClientSecret(dataIntent.clientSecret);
      setTotalCobrado(dataIntent.total);
      setStripePromise(loadStripe(dataIntent.publishableKey));
      setPaso(2);
    } catch {
      setErrorGeneral('Error de conexión');
    } finally {
      setProcesando(false);
    }
  };

  const handlePagoExitoso = async () => {
    setProcesando(true);
    try {
      const paymentIntentId = clientSecret.split('_secret_')[0];
      const horarioISO = entregaInmediata
        ? new Date().toISOString()
        : new Date(`${datosEntrega.fecha}T${datosEntrega.hora}:00`).toISOString();

      // Confirmar pago Y crear pedido en el backend
      const res = await fetch(`${API_URL}/api/pagos/confirmar`, {
        method: 'POST', headers: authHeaders(),
        body: JSON.stringify({
          payment_intent_id: paymentIntentId,
          notas: datosEntrega.notas || null,
          horario_recogida: modalidad === 'pickup' ? horarioISO : null,
          horario_entrega: modalidad === 'domicilio' ? horarioISO : null,
        })
      });
      const data = await res.json();
      if (data.success) {
        setPedidoCreado(data.pedido);
        setPaso(3);
      } else {
        setErrorGeneral(data.message || 'Error al confirmar pedido');
      }
    } catch {
      setErrorGeneral('Error de conexión al confirmar pedido');
    } finally {
      setProcesando(false);
    }
  };

  // Helper para mostrar error debajo de campo
  const CampoError = ({ mensaje }: { mensaje?: string }) => {
    if (!mensaje) return null;
    return <p className="text-red-500 text-xs mt-1 flex items-center gap-1"><AlertCircle size={12} />{mensaje}</p>;
  };

  const textoHorarioProgramado = entregaInmediata
    ? '⚡ Lo antes posible'
    : `${formatearFecha(datosEntrega.fecha)} · ${datosEntrega.hora} hrs`;

  if (cargando) {
    return (<div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-32 flex items-center justify-center"><RefreshCw size={32} className="animate-spin text-pier-verde" /></div>);
  }

  if (paso === 3 && pedidoCreado) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-32 flex items-center justify-center">
        <div className="max-w-lg mx-auto px-4 text-center">
          <div className="bg-white rounded-3xl shadow-2xl p-12">
            <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6 animate-bounce">
              <Check size={48} className="text-green-500" />
            </div>
            <h1 className="text-3xl font-heading font-bold text-pier-verde-oscuro mb-4">¡Pago Exitoso!</h1>
            <p className="text-gray-600 mb-2">Tu número de pedido es:</p>
            <p className="text-2xl font-bold text-pier-verde mb-6">#{pedidoCreado.numero}</p>
            <div className="bg-pier-arena/50 rounded-xl p-4 mb-6 text-left">
              {modalidad === 'pickup' ? (
                <>
                  <h3 className="font-bold text-pier-verde-oscuro mb-2">Detalles de recolección:</h3>
                  <p className="text-gray-600"><strong>Cuándo:</strong> {textoHorarioProgramado}</p>
                  <p className="text-gray-600"><strong>Sucursal:</strong> Pier Repostería - Principal</p>
                  <p className="text-gray-600"><strong>Recoge:</strong> {datosEntrega.nombreRecoge}</p>
                </>
              ) : (
                <>
                  <h3 className="font-bold text-pier-verde-oscuro mb-2">Detalles de entrega:</h3>
                  <p className="text-gray-600"><strong>Cuándo:</strong> {textoHorarioProgramado}</p>
                  {direccionSeleccionada && (
                    <p className="text-gray-600"><strong>Dirección:</strong> {direccionSeleccionada.calle_numero}, {direccionSeleccionada.colonia}</p>
                  )}
                </>
              )}
            </div>
            <div className="bg-pier-verde/10 rounded-xl p-4 mb-6">
              <p className="text-pier-verde-oscuro font-bold text-lg">Total pagado: ${parseFloat(pedidoCreado.total).toLocaleString('es-MX')}</p>
            </div>
            <p className="text-sm text-gray-500 mb-8">
              {modalidad === 'pickup'
                ? 'Presenta tu número de pedido al recoger.'
                : 'Te avisaremos cuando tu pedido salga en camino. Ten a la mano tu número de pedido.'}
            </p>
            <button onClick={() => navigate('/cliente/pedidos')} className="w-full bg-gradient-to-r from-pier-verde to-pier-verde-oscuro text-white py-4 rounded-full font-bold hover:shadow-xl transition-all">Ver Mis Pedidos</button>
          </div>
        </div>
      </div>
    );
  }

  if (!carrito) return null;

  return (
    <div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <button onClick={() => navigate('/cliente/carrito')} className="flex items-center gap-2 text-pier-verde hover:text-pier-verde-oscuro transition-colors font-medium"><ChevronLeft size={20} /> Volver al carrito</button>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <h1 className="text-4xl font-heading font-bold text-pier-verde-oscuro mb-8">Checkout</h1>

        <div className="flex items-center justify-center mb-12">
          {[1, 2].map((stepNum) => (
            <div key={stepNum} className="flex items-center">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold transition-all ${paso >= stepNum ? 'bg-pier-verde text-white' : 'bg-gray-200 text-gray-500'}`}>
                {paso > stepNum ? <Check size={20} /> : stepNum}
              </div>
              {stepNum < 2 && <div className={`w-24 h-1 mx-2 rounded ${paso > stepNum ? 'bg-pier-verde' : 'bg-gray-200'}`} />}
            </div>
          ))}
        </div>

        {avisoPorConfirmar.length > 0 && paso === 2 && (
          <div className="mb-6 flex items-start gap-3 bg-purple-50 border-2 border-purple-200 text-purple-800 px-5 py-4 rounded-xl">
            <AlertCircle size={18} className="mt-0.5 flex-shrink-0" />
            <p className="text-sm font-medium">
              Tu pedido es para otra fecha e incluye productos sin existencias hoy ({avisoPorConfirmar.join(', ')}).
              Quedará <strong>sujeto a confirmación</strong>: te avisaremos muy pronto si podemos prepararlo,
              y si no, tu pago se reembolsa completo.
            </p>
          </div>
        )}
        {errorGeneral && (
          <div className="mb-6 flex items-center gap-3 bg-red-50 border border-red-200 text-red-800 px-5 py-3 rounded-xl">
            <AlertCircle size={18} /> <p className="text-sm font-medium">{errorGeneral}</p>
          </div>
        )}

        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            {/* ── Paso 1: Modalidad de entrega ── */}
            {paso === 1 && (
              <div className="bg-white rounded-2xl shadow-xl p-8">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-12 h-12 bg-pier-verde/10 rounded-xl flex items-center justify-center"><MapPin className="text-pier-verde" size={24} /></div>
                  <div><h2 className="text-2xl font-bold text-pier-verde-oscuro">Entrega</h2><p className="text-gray-500">¿Cómo quieres recibir tu pedido?</p></div>
                </div>

                {/* Selector de modalidad */}
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <button onClick={() => setModalidad('pickup')}
                    className={`flex flex-col items-center gap-2 p-5 rounded-2xl border-2 transition-all ${modalidad === 'pickup' ? 'border-pier-verde bg-pier-verde/5 shadow-md' : 'border-gray-200 hover:border-gray-300'}`}>
                    <Store size={28} className={modalidad === 'pickup' ? 'text-pier-verde' : 'text-gray-400'} />
                    <span className={`font-bold ${modalidad === 'pickup' ? 'text-pier-verde-oscuro' : 'text-gray-600'}`}>Recoger en sucursal</span>
                    <span className="text-xs text-green-600 font-semibold">Gratis</span>
                  </button>
                  <button onClick={() => setModalidad('domicilio')}
                    className={`flex flex-col items-center gap-2 p-5 rounded-2xl border-2 transition-all ${modalidad === 'domicilio' ? 'border-pier-verde bg-pier-verde/5 shadow-md' : 'border-gray-200 hover:border-gray-300'}`}>
                    <Bike size={28} className={modalidad === 'domicilio' ? 'text-pier-verde' : 'text-gray-400'} />
                    <span className={`font-bold ${modalidad === 'domicilio' ? 'text-pier-verde-oscuro' : 'text-gray-600'}`}>Envío a domicilio</span>
                    <span className="text-xs text-green-600 font-semibold">Gratis en Huejutla</span>
                  </button>
                </div>

                {modalidad === 'pickup' && (
                  <div className="bg-pier-arena/50 rounded-xl p-4 mb-6">
                    <div className="flex items-start gap-3">
                      <MapPin className="text-pier-verde mt-1" size={20} />
                      <div>
                        <p className="font-bold text-pier-verde-oscuro">Pier Repostería - Sucursal Principal</p>
                        <p className="text-gray-600 text-sm">Huejutla de Reyes, Hidalgo</p>
                        <p className="text-gray-500 text-sm mt-1"><Clock size={14} className="inline mr-1" />Horario: Lun - Dom {HORARIO_TEXTO}</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Direcciones de entrega */}
                {modalidad === 'domicilio' && (
                  <div className="mb-6">
                    <div className="flex items-center justify-between mb-3">
                      <label className="text-sm font-semibold text-gray-700">Dirección de entrega *</label>
                      <button onClick={() => { if (mostrarFormDireccion) cerrarForm(); else abrirFormNueva(); }}
                        className="flex items-center gap-1 text-sm text-pier-verde font-semibold hover:text-pier-verde-oscuro">
                        {mostrarFormDireccion ? <><X size={14} /> Cancelar</> : <><Plus size={14} /> Nueva dirección</>}
                      </button>
                    </div>

                    {cargandoDirecciones ? (
                      <div className="flex items-center justify-center py-8"><RefreshCw size={20} className="animate-spin text-pier-verde" /></div>
                    ) : (
                      <>
                        {!mostrarFormDireccion && direcciones.length === 0 && (
                          <div className="bg-gray-50 rounded-xl p-6 text-center mb-3">
                            <Home size={28} className="mx-auto text-gray-300 mb-2" />
                            <p className="text-sm text-gray-500">Aún no tienes direcciones guardadas. Agrega una para continuar.</p>
                          </div>
                        )}
                        {!mostrarFormDireccion && direcciones.length > 0 && (
                          <div className="space-y-2 mb-3">
                            {direcciones.map(d => {
                              const sinCobertura = !d.tarifa;
                              const seleccionada = direccionId === d.id;
                              return (
                                <div key={d.id}
                                  onClick={() => { if (!sinCobertura) { setDireccionId(d.id); setErroresEntrega(prev => ({ ...prev, direccion: undefined })); } }}
                                  className={`w-full text-left p-4 rounded-xl border-2 transition-all ${seleccionada ? 'border-pier-verde bg-pier-verde/5' : sinCobertura ? 'border-gray-100 bg-gray-50 opacity-60' : 'border-gray-200 hover:border-pier-verde/50 cursor-pointer'}`}>
                                  <div className="flex items-start justify-between gap-3">
                                    <div className="flex items-start gap-3">
                                      <Home size={18} className={seleccionada ? 'text-pier-verde mt-0.5' : 'text-gray-400 mt-0.5'} />
                                      <div>
                                        <p className="font-bold text-gray-800 text-sm">{d.alias}</p>
                                        <p className="text-sm text-gray-600">{d.calle_numero}, {d.colonia}</p>
                                        {d.referencias && <p className="text-xs text-gray-400 mt-0.5">{d.referencias}</p>}
                                      </div>
                                    </div>
                                    <div className="text-right flex-shrink-0 flex flex-col items-end gap-1">
                                      {sinCobertura ? (
                                        <span className="text-[11px] bg-red-50 text-red-600 px-2 py-1 rounded-full font-semibold">Sin cobertura</span>
                                      ) : (
                                        <>
                                          {esGratis(d.tarifa)
                                            ? <p className="text-sm font-bold text-green-600">Envío gratis</p>
                                            : <p className="text-sm font-bold text-pier-verde">${parseFloat(d.tarifa || '0').toLocaleString('es-MX')}</p>}
                                          <p className="text-[11px] text-gray-400">{d.zona_nombre}</p>
                                        </>
                                      )}
                                      <button onClick={(e) => { e.stopPropagation(); abrirFormEditar(d); }}
                                        className="flex items-center gap-1 text-[11px] text-gray-400 hover:text-pier-verde font-medium transition-colors">
                                        <Pencil size={11} /> Editar
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {mostrarFormDireccion && (
                          <div className="border-2 border-dashed border-gray-200 rounded-xl p-4 mb-3 space-y-4">
                            <p className="text-xs font-bold text-gray-500">{editandoId ? 'Editar dirección' : 'Nueva dirección'}</p>
                            <div className="grid md:grid-cols-2 gap-4">
                              <div>
                                <label className="block text-xs font-semibold text-gray-600 mb-1">Alias * (ej. Casa, Trabajo)</label>
                                <input type="text" value={nuevaDireccion.alias} onChange={e => { setNuevaDireccion(p => ({ ...p, alias: e.target.value })); setErroresDireccion(p => ({ ...p, alias: undefined })); }}
                                  className={`w-full px-3 py-2.5 border-2 rounded-lg focus:outline-none text-sm ${erroresDireccion.alias ? 'border-red-400' : 'border-gray-200 focus:border-pier-verde'}`} maxLength={50} />
                                <CampoError mensaje={erroresDireccion.alias} />
                              </div>
                              <div className="relative">
                                <label className="block text-xs font-semibold text-gray-600 mb-1">Colonia o comunidad *</label>
                                <input type="text" value={nuevaDireccion.colonia}
                                  onChange={e => { setNuevaDireccion(p => ({ ...p, colonia: e.target.value })); setErroresDireccion(p => ({ ...p, colonia: undefined })); }}
                                  onFocus={() => setColoniaEnfocada(true)}
                                  onBlur={() => setTimeout(() => setColoniaEnfocada(false), 150)}
                                  className={`w-full px-3 py-2.5 border-2 rounded-lg focus:outline-none text-sm ${erroresDireccion.colonia ? 'border-red-400' : 'border-gray-200 focus:border-pier-verde'}`} maxLength={120}
                                  placeholder="Escribe para buscar..." autoComplete="off" />
                                {(sugerenciasColonia.length > 0 || coloniaSinCoincidencias) && (
                                  <div className="absolute z-20 left-0 right-0 mt-1 bg-white rounded-xl border border-gray-200 shadow-xl overflow-hidden">
                                    {sugerenciasColonia.map(c => (
                                      <button key={c.colonia} type="button"
                                        onMouseDown={() => { setNuevaDireccion(p => ({ ...p, colonia: c.colonia })); setColoniaEnfocada(false); }}
                                        className="w-full flex items-center justify-between px-3 py-2.5 text-left hover:bg-pier-verde/5 transition-colors border-b border-gray-50 last:border-0">
                                        <span className="text-sm font-medium text-gray-800">{c.colonia}</span>
                                        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${parseFloat(c.tarifa) === 0 ? 'bg-green-50 text-green-700' : 'bg-pier-arena text-pier-verde-oscuro'}`}>
                                          {parseFloat(c.tarifa) === 0 ? 'Gratis' : `$${parseFloat(c.tarifa).toLocaleString('es-MX')}`}
                                        </span>
                                      </button>
                                    ))}
                                    {coloniaSinCoincidencias && (
                                      <div className="px-3 py-2.5 text-xs text-gray-400">
                                        Sin cobertura para "{nuevaDireccion.colonia.trim()}". Verifica el nombre o elige recoger en sucursal.
                                      </div>
                                    )}
                                  </div>
                                )}
                                <CampoError mensaje={erroresDireccion.colonia} />
                              </div>
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-gray-600 mb-1">Calle y número *</label>
                              <input type="text" value={nuevaDireccion.calle_numero} onChange={e => { setNuevaDireccion(p => ({ ...p, calle_numero: e.target.value })); setErroresDireccion(p => ({ ...p, calle_numero: undefined })); }}
                                className={`w-full px-3 py-2.5 border-2 rounded-lg focus:outline-none text-sm ${erroresDireccion.calle_numero ? 'border-red-400' : 'border-gray-200 focus:border-pier-verde'}`} maxLength={150}
                                placeholder="Iturbide 356" />
                              <CampoError mensaje={erroresDireccion.calle_numero} />
                            </div>
                            <div className="grid md:grid-cols-2 gap-4">
                              <div>
                                <label className="block text-xs font-semibold text-gray-600 mb-1">Referencias</label>
                                <input type="text" value={nuevaDireccion.referencias} onChange={e => setNuevaDireccion(p => ({ ...p, referencias: e.target.value }))}
                                  className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-pier-verde text-sm" maxLength={200}
                                  placeholder="Portón negro, frente a la tienda..." />
                              </div>
                              <div>
                                <label className="block text-xs font-semibold text-gray-600 mb-1">Teléfono de contacto</label>
                                <input type="tel" value={nuevaDireccion.telefono_contacto} onChange={e => { setNuevaDireccion(p => ({ ...p, telefono_contacto: e.target.value })); setErroresDireccion(p => ({ ...p, telefono_contacto: undefined })); }}
                                  className={`w-full px-3 py-2.5 border-2 rounded-lg focus:outline-none text-sm ${erroresDireccion.telefono_contacto ? 'border-red-400' : 'border-gray-200 focus:border-pier-verde'}`} maxLength={10} placeholder="7711234567" />
                                <CampoError mensaje={erroresDireccion.telefono_contacto} />
                              </div>
                            </div>

                            {/* Ubicación exacta del domicilio: mapa (principal), GPS o enlace */}
                            <div>
                              <label className="block text-xs font-semibold text-gray-600 mb-1">Ubicación del domicilio *</label>
                              {coords ? (
                                <div className="bg-green-50 border border-green-200 rounded-lg px-3 py-2.5">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <p className="text-xs text-green-700 font-semibold flex items-center gap-1.5"><Check size={13} /> Ubicación marcada</p>
                                    <div className="flex items-center gap-3">
                                      <button type="button" onClick={() => setModalMapa(true)}
                                        className="text-xs text-pier-verde font-semibold flex items-center gap-1 hover:underline">
                                        <MapPin size={11} /> Ajustar en el mapa
                                      </button>
                                      <a href={`https://www.google.com/maps/search/?api=1&query=${coords.lat},${coords.lng}`} target="_blank" rel="noopener noreferrer"
                                        className="text-xs text-pier-verde font-semibold flex items-center gap-1 hover:underline">
                                        Verificar en Maps <ExternalLink size={11} />
                                      </a>
                                      <button type="button" onClick={() => { setCoords(null); setMostrarUbicacionManual(false); }}
                                        className="text-xs text-gray-400 hover:text-gray-600 font-medium">Quitar</button>
                                    </div>
                                  </div>
                                  <p className="text-[11px] text-green-700/80 mt-1">El repartidor irá exactamente a este punto. Verifica que sea tu domicilio; puedes afinarlo con "Ajustar en el mapa".</p>
                                </div>
                              ) : (
                                <>
                                  <div className="grid sm:grid-cols-2 gap-2">
                                    <button type="button" onClick={() => setModalMapa(true)}
                                      className={`flex items-center justify-center gap-2 py-2.5 border-2 border-dashed rounded-lg text-sm font-semibold transition-colors ${erroresDireccion.coords ? 'border-red-300 text-red-500' : 'border-pier-verde/50 text-pier-verde hover:bg-pier-verde/5'}`}>
                                      <MapPin size={15} /> Elegir en el mapa
                                    </button>
                                    <button type="button" onClick={capturarUbicacion} disabled={capturandoUbicacion}
                                      className="flex items-center justify-center gap-2 py-2.5 border-2 border-dashed border-gray-200 rounded-lg text-sm font-semibold text-gray-500 hover:bg-gray-50 transition-colors disabled:opacity-50">
                                      {capturandoUbicacion
                                        ? <><RefreshCw size={14} className="animate-spin" /> Obteniendo...</>
                                        : <><LocateFixed size={15} /> Usar mi GPS</>}
                                    </button>
                                  </div>
                                  {!mostrarUbicacionManual && (
                                    <button type="button" onClick={() => setMostrarUbicacionManual(true)}
                                      className="text-[11px] text-gray-400 hover:text-pier-verde font-medium mt-1.5 underline">
                                      ¿Prefieres pegar un enlace o coordenadas de Google Maps?
                                    </button>
                                  )}
                                  {mostrarUbicacionManual && (
                                    <div className="mt-2 bg-gray-50 border border-gray-200 rounded-lg p-3 space-y-2">
                                      <a href="https://www.google.com/maps/@21.1418,-98.4200,15z" target="_blank" rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-pier-verde underline hover:text-pier-verde-oscuro">
                                        Abrir Google Maps <ExternalLink size={12} />
                                      </a>
                                      <p className="text-[11px] text-gray-500">
                                        Mantén presionado sobre tu casa y copia las coordenadas que aparecen (ej. <span className="font-mono">21.1416, -98.4198</span>), o pega el enlace completo del lugar.
                                      </p>
                                      <input type="text" value={coordsTexto} onChange={e => aplicarCoordsManuales(e.target.value)}
                                        className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-pier-verde text-sm font-mono"
                                        placeholder="21.1416, -98.4198" />
                                      {coordsTexto.trim().length > 5 && !parsearCoordenadas(coordsTexto) && (
                                        <p className="text-[11px] text-amber-600">No se reconocen coordenadas en ese texto. Si es un enlace corto (maps.app.goo.gl), ábrelo primero y copia el enlace completo o las coordenadas.</p>
                                      )}
                                    </div>
                                  )}
                                </>
                              )}
                              <CampoError mensaje={erroresDireccion.coords} />
                            </div>

                            <button onClick={guardarDireccion} disabled={guardandoDireccion}
                              className="w-full bg-pier-verde text-white py-3 rounded-xl font-bold text-sm hover:bg-pier-verde-oscuro transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                              {guardandoDireccion ? <><RefreshCw size={14} className="animate-spin" /> Guardando...</> : (editandoId ? 'Guardar cambios' : 'Guardar dirección')}
                            </button>
                          </div>
                        )}
                      </>
                    )}
                    <CampoError mensaje={erroresEntrega.direccion} />
                  </div>
                )}

                {/* ¿Cuándo? — ahora mismo o programado */}
                <div className="mb-6">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">{modalidad === 'pickup' ? '¿Cuándo pasas por él? *' : '¿Cuándo lo quieres? *'}</label>
                  <button type="button"
                    onClick={() => { if (dentroDeHorario()) { setEntregaInmediata(!entregaInmediata); setErroresEntrega(p => ({ ...p, fecha: undefined, hora: undefined })); } }}
                    disabled={!dentroDeHorario()}
                    className={`w-full flex items-center justify-between p-4 rounded-xl border-2 transition-all mb-3 ${!dentroDeHorario() ? 'border-gray-100 bg-gray-50 cursor-not-allowed' : entregaInmediata ? 'border-pier-verde bg-pier-verde/5 shadow-md' : 'border-gray-200 hover:border-pier-verde/50'}`}>
                    <div className="flex items-center gap-3">
                      <Zap size={20} className={!dentroDeHorario() ? 'text-gray-300' : entregaInmediata ? 'text-pier-verde' : 'text-gray-400'} />
                      <div className="text-left">
                        <p className={`text-sm font-bold ${!dentroDeHorario() ? 'text-gray-400' : entregaInmediata ? 'text-pier-verde-oscuro' : 'text-gray-700'}`}>
                          {modalidad === 'pickup' ? 'Lo quiero ahora mismo' : 'Enviar ahora mismo'}
                        </p>
                        <p className="text-[11px] text-gray-400">
                          {dentroDeHorario()
                            ? 'Tu pedido se prepara de inmediato, sin elegir fecha ni hora'
                            : `Disponible en horario de ${HORARIO_TEXTO}`}
                        </p>
                      </div>
                    </div>
                    {entregaInmediata && <Check size={18} className="text-pier-verde" />}
                  </button>

                  {!entregaInmediata && (
                    <div className="grid md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">{modalidad === 'pickup' ? 'Fecha de recolección *' : 'Fecha de entrega *'}</label>
                        <input type="date" name="fecha" value={datosEntrega.fecha} onChange={handleEntregaChange}
                          min={fechasDisponibles[0]} max={fechasDisponibles[fechasDisponibles.length - 1]}
                          className={`w-full px-4 py-3 border-2 rounded-lg focus:outline-none transition-all cursor-pointer ${erroresEntrega.fecha ? 'border-red-400 focus:border-red-500' : 'border-gray-200 focus:border-pier-verde'}`} />
                        <CampoError mensaje={erroresEntrega.fecha} />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">{modalidad === 'pickup' ? 'Hora de recolección *' : 'Hora aproximada de entrega *'}</label>
                        <input type="time" name="hora" value={datosEntrega.hora} onChange={handleEntregaChange}
                          min={HORA_MIN_INPUT} max={HORA_MAX_INPUT} step="1800"
                          className={`w-full px-4 py-3 border-2 rounded-lg focus:outline-none transition-all cursor-pointer ${erroresEntrega.hora ? 'border-red-400 focus:border-red-500' : 'border-gray-200 focus:border-pier-verde'}`} />
                        <p className="text-xs text-gray-400 mt-1">Horario: {HORARIO_TEXTO}</p>
                        <CampoError mensaje={erroresEntrega.hora} />
                      </div>
                    </div>
                  )}
                </div>

                {modalidad === 'pickup' && (
                  <div className="grid md:grid-cols-2 gap-6 mb-6">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Nombre de quien recoge *</label>
                      <input type="text" name="nombreRecoge" value={datosEntrega.nombreRecoge} onChange={handleEntregaChange}
                        className={`w-full px-4 py-3 border-2 rounded-lg focus:outline-none transition-all ${erroresEntrega.nombreRecoge ? 'border-red-400 focus:border-red-500' : 'border-gray-200 focus:border-pier-verde'}`}
                        placeholder="Nombre completo" maxLength={60} />
                      <CampoError mensaje={erroresEntrega.nombreRecoge} />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Teléfono de contacto *</label>
                      <input type="tel" name="telefono" value={datosEntrega.telefono} onChange={handleEntregaChange}
                        className={`w-full px-4 py-3 border-2 rounded-lg focus:outline-none transition-all ${erroresEntrega.telefono ? 'border-red-400 focus:border-red-500' : 'border-gray-200 focus:border-pier-verde'}`}
                        placeholder="7711234567" maxLength={10} />
                      <CampoError mensaje={erroresEntrega.telefono} />
                    </div>
                  </div>
                )}

                <div className="mb-6">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Notas adicionales (opcional)</label>
                  <textarea name="notas" value={datosEntrega.notas} onChange={handleEntregaChange} rows={3}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-pier-verde transition-all resize-none" placeholder="Instrucciones especiales..." maxLength={200} />
                  <p className="text-xs text-gray-400 text-right mt-1">{datosEntrega.notas.length}/200</p>
                </div>

                <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-6 flex items-start gap-3">
                  <AlertCircle className="text-yellow-600 flex-shrink-0 mt-0.5" size={20} />
                  <div className="text-sm text-yellow-800">
                    <strong>Nota importante:</strong> Los pedidos especiales requieren realizarse con 3 días de anticipación.
                    {modalidad === 'pickup' ? ' Presenta tu número de pedido al recoger.' : ' Ten a la mano tu número de pedido al recibir.'}
                  </div>
                </div>

                <button onClick={handleContinuarPago} disabled={procesando}
                  className="w-full bg-gradient-to-r from-pier-verde to-pier-verde-oscuro text-white py-4 rounded-full font-bold text-lg hover:shadow-xl hover:scale-[1.02] transition-all disabled:opacity-50">
                  {procesando ? 'Preparando pago...' : 'Continuar al Pago'}
                </button>
              </div>
            )}

            {/* ── Paso 2: Pago con Stripe ── */}
            {paso === 2 && clientSecret && stripePromise && (
              <div className="bg-white rounded-2xl shadow-xl p-8">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-12 h-12 bg-pier-verde/10 rounded-xl flex items-center justify-center"><CreditCard className="text-pier-verde" size={24} /></div>
                  <div><h2 className="text-2xl font-bold text-pier-verde-oscuro">Método de Pago</h2><p className="text-gray-500">Completa tu compra de forma segura</p></div>
                </div>

                <div className="bg-pier-arena/50 rounded-xl p-4 mb-6">
                  {modalidad === 'pickup' ? (
                    <>
                      <h3 className="font-bold text-pier-verde-oscuro mb-2">Recolección programada:</h3>
                      <p className="text-gray-600">📅 {textoHorarioProgramado}</p>
                      <p className="text-gray-600">👤 {datosEntrega.nombreRecoge} · 📞 {datosEntrega.telefono}</p>
                    </>
                  ) : (
                    <>
                      <h3 className="font-bold text-pier-verde-oscuro mb-2">Entrega a domicilio:</h3>
                      <p className="text-gray-600">📅 {textoHorarioProgramado}</p>
                      {direccionSeleccionada && (
                        <p className="text-gray-600">🏠 {direccionSeleccionada.calle_numero}, {direccionSeleccionada.colonia} ({direccionSeleccionada.alias})</p>
                      )}
                    </>
                  )}
                </div>

                <Elements stripe={stripePromise} options={{ clientSecret, appearance: { theme: 'stripe', variables: { colorPrimary: '#6b7c3e' } } }}>
                  <FormularioPagoStripe
                    onPagoExitoso={handlePagoExitoso}
                    onError={(msg) => setErrorGeneral(msg)}
                    total={totalCobrado}
                    procesando={procesando}
                    setProcesando={setProcesando}
                  />
                </Elements>
              </div>
            )}
          </div>

          {/* Resumen */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-xl p-6 sticky top-28">
              <h2 className="text-xl font-bold text-pier-verde-oscuro mb-6">Resumen del Pedido</h2>
              <div className="space-y-4 mb-6">
                {carrito.items.map(item => (
                  <div key={item.carrito_item_id} className="flex justify-between text-sm">
                    <span className="text-gray-600">{item.nombre} ({item.tamano}) × {item.cantidad}</span>
                    <span className="font-semibold">${parseFloat(item.subtotal).toLocaleString('es-MX')}</span>
                  </div>
                ))}
              </div>
              <div className="border-t border-gray-200 pt-4">
                <div className="flex justify-between items-center mb-2"><span className="text-gray-600">Subtotal</span><span className="font-semibold">${carrito.total.toLocaleString('es-MX')}</span></div>
                <div className="flex justify-between items-center mb-4">
                  <span className="text-gray-600">Envío</span>
                  {modalidad === 'pickup' ? (
                    <span className="font-semibold text-green-600">Gratis (recoger en tienda)</span>
                  ) : direccionSeleccionada?.tarifa ? (
                    costoEnvio === 0
                      ? <span className="font-semibold text-green-600">Gratis</span>
                      : <span className="font-semibold">${costoEnvio.toLocaleString('es-MX')}</span>
                  ) : (
                    <span className="text-sm text-gray-400">Selecciona dirección</span>
                  )}
                </div>
                <div className="bg-pier-arena/50 rounded-xl p-4">
                  <div className="flex justify-between items-center"><span className="text-lg font-bold text-pier-verde-oscuro">Total</span><span className="text-2xl font-bold text-pier-verde">${totalConEnvio.toLocaleString('es-MX')}</span></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Ventana flotante con el mapa para ubicar el domicilio */}
      <SelectorUbicacionMapa
        abierto={modalMapa}
        inicial={coords}
        onConfirmar={(c) => {
          setCoords(c);
          setErroresDireccion(p => ({ ...p, coords: undefined }));
          setMostrarUbicacionManual(false);
          setModalMapa(false);
        }}
        onCerrar={() => setModalMapa(false)}
      />
    </div>
  );
};

export default Checkout;
