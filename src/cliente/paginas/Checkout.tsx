import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MapPin, Clock, CreditCard, Check, ChevronLeft, ShieldCheck, AlertCircle,
  RefreshCw, Store, Bike, Plus, Home, X
} from 'lucide-react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';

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
  zona_id: number | null;
  zona_nombre: string | null;
  tarifa: string | null;
}

interface ColoniaCobertura {
  colonia: string;
  zona: string;
  tarifa: string;
}

interface ErroresEntrega {
  fecha?: string;
  hora?: string;
  nombreRecoge?: string;
  telefono?: string;
  direccion?: string;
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

const Checkout = () => {
  const navigate = useNavigate();
  const [carrito, setCarrito] = useState<CarritoData | null>(null);
  const [cargando, setCargando] = useState(true);
  const [paso, setPaso] = useState(1);
  const [procesando, setProcesando] = useState(false);
  const [pedidoCreado, setPedidoCreado] = useState<PedidoCreado | null>(null);
  const [errorGeneral, setErrorGeneral] = useState('');

  const [stripePromise, setStripePromise] = useState<ReturnType<typeof loadStripe> | null>(null);
  const [clientSecret, setClientSecret] = useState('');
  const [totalCobrado, setTotalCobrado] = useState(0);

  // ── Modalidad de entrega ──
  const [modalidad, setModalidad] = useState<Modalidad>('pickup');
  const [direcciones, setDirecciones] = useState<Direccion[]>([]);
  const [direccionId, setDireccionId] = useState<number | null>(null);
  const [cargandoDirecciones, setCargandoDirecciones] = useState(false);
  const [coloniasCobertura, setColoniasCobertura] = useState<ColoniaCobertura[]>([]);
  const [mostrarFormDireccion, setMostrarFormDireccion] = useState(false);
  const [nuevaDireccion, setNuevaDireccion] = useState(NUEVA_DIRECCION_INICIAL);
  const [guardandoDireccion, setGuardandoDireccion] = useState(false);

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

  const fechasDisponibles = Array.from({ length: 7 }, (_, i) => {
    const fecha = new Date();
    fecha.setDate(fecha.getDate() + i + 1);
    return fecha.toISOString().split('T')[0];
  });

  const direccionSeleccionada = direcciones.find(d => d.id === direccionId) || null;
  const costoEnvio = modalidad === 'domicilio' && direccionSeleccionada?.tarifa
    ? parseFloat(direccionSeleccionada.tarifa)
    : 0;
  const totalConEnvio = (carrito?.total || 0) + costoEnvio;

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

  const guardarDireccion = async () => {
    if (!nuevaDireccion.alias.trim() || !nuevaDireccion.calle_numero.trim() || !nuevaDireccion.colonia.trim()) {
      setErrorGeneral('Alias, calle y número, y colonia son requeridos');
      return;
    }
    setGuardandoDireccion(true);
    setErrorGeneral('');
    try {
      const res = await fetch(`${API_URL}/api/direcciones`, {
        method: 'POST', headers: authHeaders(),
        body: JSON.stringify(nuevaDireccion),
      });
      const data = await res.json();
      if (data.success) {
        setNuevaDireccion(NUEVA_DIRECCION_INICIAL);
        setMostrarFormDireccion(false);
        setDirecciones([]);
        await cargarDirecciones();
        setDireccionId(data.direccion.id);
      } else {
        setErrorGeneral(data.message || 'Error al guardar dirección');
      }
    } catch { setErrorGeneral('Error de conexión al guardar dirección'); }
    finally { setGuardandoDireccion(false); }
  };

  // ── Validación Paso 1 ──
  const validarEntrega = (): boolean => {
    const errores: ErroresEntrega = {};

    if (!datosEntrega.fecha) errores.fecha = modalidad === 'pickup' ? 'Selecciona una fecha de recolección' : 'Selecciona una fecha de entrega';
    if (!datosEntrega.hora) errores.hora = modalidad === 'pickup' ? 'Selecciona una hora de recolección' : 'Selecciona una hora de entrega';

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
      const resIntent = await fetch(`${API_URL}/api/pagos/crear-intent`, {
        method: 'POST', headers: authHeaders(),
        body: JSON.stringify({
          tipo_entrega: modalidad,
          direccion_id: modalidad === 'domicilio' ? direccionId : null,
        })
      });
      const dataIntent = await resIntent.json();
      if (!dataIntent.success) {
        setErrorGeneral(dataIntent.message || 'Error al iniciar pago');
        setProcesando(false);
        return;
      }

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
      const horarioISO = new Date(`${datosEntrega.fecha}T${datosEntrega.hora}:00`).toISOString();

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
                  <p className="text-gray-600"><strong>Fecha:</strong> {formatearFecha(datosEntrega.fecha)}</p>
                  <p className="text-gray-600"><strong>Hora:</strong> {datosEntrega.hora} hrs</p>
                  <p className="text-gray-600"><strong>Sucursal:</strong> Pier Repostería - Principal</p>
                  <p className="text-gray-600"><strong>Recoge:</strong> {datosEntrega.nombreRecoge}</p>
                </>
              ) : (
                <>
                  <h3 className="font-bold text-pier-verde-oscuro mb-2">Detalles de entrega:</h3>
                  <p className="text-gray-600"><strong>Fecha:</strong> {formatearFecha(datosEntrega.fecha)}</p>
                  <p className="text-gray-600"><strong>Hora aproximada:</strong> {datosEntrega.hora} hrs</p>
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
                        <p className="text-gray-500 text-sm mt-1"><Clock size={14} className="inline mr-1" />Horario: Lun - Dom 9:00 AM - 8:00 PM</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Direcciones de entrega */}
                {modalidad === 'domicilio' && (
                  <div className="mb-6">
                    <div className="flex items-center justify-between mb-3">
                      <label className="text-sm font-semibold text-gray-700">Dirección de entrega *</label>
                      <button onClick={() => setMostrarFormDireccion(!mostrarFormDireccion)}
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
                                <button key={d.id} onClick={() => { if (!sinCobertura) { setDireccionId(d.id); setErroresEntrega(prev => ({ ...prev, direccion: undefined })); } }}
                                  disabled={sinCobertura}
                                  className={`w-full text-left p-4 rounded-xl border-2 transition-all ${seleccionada ? 'border-pier-verde bg-pier-verde/5' : sinCobertura ? 'border-gray-100 bg-gray-50 opacity-60 cursor-not-allowed' : 'border-gray-200 hover:border-pier-verde/50'}`}>
                                  <div className="flex items-start justify-between gap-3">
                                    <div className="flex items-start gap-3">
                                      <Home size={18} className={seleccionada ? 'text-pier-verde mt-0.5' : 'text-gray-400 mt-0.5'} />
                                      <div>
                                        <p className="font-bold text-gray-800 text-sm">{d.alias}</p>
                                        <p className="text-sm text-gray-600">{d.calle_numero}, {d.colonia}</p>
                                        {d.referencias && <p className="text-xs text-gray-400 mt-0.5">{d.referencias}</p>}
                                      </div>
                                    </div>
                                    <div className="text-right flex-shrink-0">
                                      {sinCobertura ? (
                                        <span className="text-[11px] bg-red-50 text-red-600 px-2 py-1 rounded-full font-semibold">Sin cobertura</span>
                                      ) : (
                                        <>
                                          {parseFloat(d.tarifa || '0') === 0
                                            ? <p className="text-sm font-bold text-green-600">Envío gratis</p>
                                            : <p className="text-sm font-bold text-pier-verde">${parseFloat(d.tarifa || '0').toLocaleString('es-MX')}</p>}
                                          <p className="text-[11px] text-gray-400">{d.zona_nombre}</p>
                                        </>
                                      )}
                                    </div>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {mostrarFormDireccion && (
                          <div className="border-2 border-dashed border-gray-200 rounded-xl p-4 mb-3 space-y-4">
                            <div className="grid md:grid-cols-2 gap-4">
                              <div>
                                <label className="block text-xs font-semibold text-gray-600 mb-1">Alias * (ej. Casa, Trabajo)</label>
                                <input type="text" value={nuevaDireccion.alias} onChange={e => setNuevaDireccion(p => ({ ...p, alias: e.target.value }))}
                                  className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-pier-verde text-sm" maxLength={50} />
                              </div>
                              <div>
                                <label className="block text-xs font-semibold text-gray-600 mb-1">Colonia o comunidad *</label>
                                <input type="text" list="colonias-cobertura" value={nuevaDireccion.colonia} onChange={e => setNuevaDireccion(p => ({ ...p, colonia: e.target.value }))}
                                  className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-pier-verde text-sm" maxLength={120}
                                  placeholder="Tu colonia, o tu comunidad si vives fuera de Huejutla" />
                                <datalist id="colonias-cobertura">
                                  {coloniasCobertura.map(c => (
                                    <option key={c.colonia} value={c.colonia}>
                                      {parseFloat(c.tarifa) === 0 ? `${c.zona} — Gratis` : `${c.zona} — $${parseFloat(c.tarifa).toLocaleString('es-MX')}`}
                                    </option>
                                  ))}
                                </datalist>
                              </div>
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-gray-600 mb-1">Calle y número *</label>
                              <input type="text" value={nuevaDireccion.calle_numero} onChange={e => setNuevaDireccion(p => ({ ...p, calle_numero: e.target.value }))}
                                className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-pier-verde text-sm" maxLength={150} />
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
                                <input type="tel" value={nuevaDireccion.telefono_contacto} onChange={e => setNuevaDireccion(p => ({ ...p, telefono_contacto: e.target.value }))}
                                  className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-pier-verde text-sm" maxLength={10} placeholder="7711234567" />
                              </div>
                            </div>
                            <button onClick={guardarDireccion} disabled={guardandoDireccion}
                              className="w-full bg-pier-verde text-white py-3 rounded-xl font-bold text-sm hover:bg-pier-verde-oscuro transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                              {guardandoDireccion ? <><RefreshCw size={14} className="animate-spin" /> Guardando...</> : 'Guardar dirección'}
                            </button>
                            <p className="text-[11px] text-gray-400 text-center">Hay cobertura en las colonias y comunidades del listado. Si la tuya no aparece, elige recoger en sucursal.</p>
                          </div>
                        )}
                      </>
                    )}
                    <CampoError mensaje={erroresEntrega.direccion} />
                  </div>
                )}

                <div className="grid md:grid-cols-2 gap-6 mb-6">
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
                      min="09:00" max="19:00" step="3600"
                      className={`w-full px-4 py-3 border-2 rounded-lg focus:outline-none transition-all cursor-pointer ${erroresEntrega.hora ? 'border-red-400 focus:border-red-500' : 'border-gray-200 focus:border-pier-verde'}`} />
                    <p className="text-xs text-gray-400 mt-1">Horario: 9:00 AM - 7:00 PM</p>
                    <CampoError mensaje={erroresEntrega.hora} />
                  </div>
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
                      <p className="text-gray-600">📅 {formatearFecha(datosEntrega.fecha)} a las {datosEntrega.hora} hrs</p>
                      <p className="text-gray-600">👤 {datosEntrega.nombreRecoge} · 📞 {datosEntrega.telefono}</p>
                    </>
                  ) : (
                    <>
                      <h3 className="font-bold text-pier-verde-oscuro mb-2">Entrega a domicilio:</h3>
                      <p className="text-gray-600">📅 {formatearFecha(datosEntrega.fecha)} · aprox. {datosEntrega.hora} hrs</p>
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
    </div>
  );
};

export default Checkout;
