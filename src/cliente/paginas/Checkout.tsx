import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Clock, CreditCard, Check, ChevronLeft, ShieldCheck, AlertCircle, RefreshCw } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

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

interface ErroresRecoleccion {
  fecha?: string;
  hora?: string;
  nombreRecoge?: string;
  telefono?: string;
}

interface ErroresPago {
  numeroTarjeta?: string;
  expiracion?: string;
  cvv?: string;
  nombreTarjeta?: string;
}

const Checkout = () => {
  const navigate = useNavigate();
  const [carrito, setCarrito] = useState<CarritoData | null>(null);
  const [cargando, setCargando] = useState(true);
  const [paso, setPaso] = useState(1);
  const [procesando, setProcesando] = useState(false);
  const [pedidoCreado, setPedidoCreado] = useState<PedidoCreado | null>(null);
  const [errorGeneral, setErrorGeneral] = useState('');

  const [datosRecoleccion, setDatosRecoleccion] = useState({
    fecha: '',
    hora: '',
    nombreRecoge: '',
    telefono: '',
    notas: ''
  });
  const [erroresRecoleccion, setErroresRecoleccion] = useState<ErroresRecoleccion>({});

  const [datosPago, setDatosPago] = useState({
    numeroTarjeta: '',
    expiracion: '',
    cvv: '',
    nombreTarjeta: ''
  });
  const [erroresPago, setErroresPago] = useState<ErroresPago>({});

  const getToken = () => localStorage.getItem('pierreposteria_token');
  const authHeaders = () => ({ 'Authorization': `Bearer ${getToken()}`, 'Content-Type': 'application/json' });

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
  }, []);

  const fechasDisponibles = Array.from({ length: 7 }, (_, i) => {
    const fecha = new Date();
    fecha.setDate(fecha.getDate() + i + 1);
    return fecha.toISOString().split('T')[0];
  });

  const horariosDisponibles = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'];

  const handleRecoleccionChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setDatosRecoleccion(prev => ({ ...prev, [name]: value }));
    // Limpiar error del campo al escribir
    if (erroresRecoleccion[name as keyof ErroresRecoleccion]) {
      setErroresRecoleccion(prev => ({ ...prev, [name]: undefined }));
    }
  };

  const formatearFecha = (fechaStr: string) => {
    const fecha = new Date(fechaStr + 'T00:00:00');
    return fecha.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
  };

  // ── Formateo automático de tarjeta ──
  const formatearNumeroTarjeta = (valor: string) => {
    const soloNumeros = valor.replace(/\D/g, '').slice(0, 16);
    return soloNumeros.replace(/(\d{4})(?=\d)/g, '$1 ').trim();
  };

  const formatearExpiracion = (valor: string) => {
    const soloNumeros = valor.replace(/\D/g, '').slice(0, 4);
    if (soloNumeros.length >= 3) return soloNumeros.slice(0, 2) + '/' + soloNumeros.slice(2);
    return soloNumeros;
  };

  const formatearCVV = (valor: string) => {
    return valor.replace(/\D/g, '').slice(0, 4);
  };

  const handlePagoChange = (campo: string, valor: string) => {
    let valorFormateado = valor;
    if (campo === 'numeroTarjeta') valorFormateado = formatearNumeroTarjeta(valor);
    else if (campo === 'expiracion') valorFormateado = formatearExpiracion(valor);
    else if (campo === 'cvv') valorFormateado = formatearCVV(valor);
    else if (campo === 'nombreTarjeta') valorFormateado = valor.toUpperCase();

    setDatosPago(prev => ({ ...prev, [campo]: valorFormateado }));
    if (erroresPago[campo as keyof ErroresPago]) {
      setErroresPago(prev => ({ ...prev, [campo]: undefined }));
    }
  };

  // ── Validación Paso 1 ──
  const validarRecoleccion = (): boolean => {
    const errores: ErroresRecoleccion = {};

    if (!datosRecoleccion.fecha) errores.fecha = 'Selecciona una fecha de recolección';
    if (!datosRecoleccion.hora) errores.hora = 'Selecciona una hora de recolección';

    if (!datosRecoleccion.nombreRecoge.trim()) {
      errores.nombreRecoge = 'El nombre es obligatorio';
    } else if (datosRecoleccion.nombreRecoge.trim().length < 3) {
      errores.nombreRecoge = 'El nombre debe tener al menos 3 caracteres';
    } else if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/.test(datosRecoleccion.nombreRecoge.trim())) {
      errores.nombreRecoge = 'El nombre solo puede contener letras';
    }

    if (!datosRecoleccion.telefono.trim()) {
      errores.telefono = 'El teléfono es obligatorio';
    } else if (!/^\d{10}$/.test(datosRecoleccion.telefono.replace(/\s/g, ''))) {
      errores.telefono = 'Ingresa un teléfono válido de 10 dígitos';
    }

    setErroresRecoleccion(errores);
    return Object.keys(errores).length === 0;
  };

  // ── Validación Paso 2 (deshabilitada temporalmente) ──
  const validarPago = (): boolean => {
    return true;
  };

  const handleContinuarPago = () => {
    if (validarRecoleccion()) setPaso(2);
  };

  const handlePagar = async () => {
    if (!validarPago()) return;

    setProcesando(true);
    setErrorGeneral('');
    try {
      const horarioRecogida = `${datosRecoleccion.fecha}T${datosRecoleccion.hora}:00`;
      const res = await fetch(`${API_URL}/api/pedidos`, {
        method: 'POST', headers: authHeaders(),
        body: JSON.stringify({
          notas: datosRecoleccion.notas || null,
          horario_recogida: horarioRecogida,
          metodo_pago: 'tarjeta'
        })
      });
      const data = await res.json();
      if (data.success) {
        setPedidoCreado(data.pedido);
      } else {
        setErrorGeneral(data.message || 'Error al crear pedido');
        setProcesando(false);
      }
    } catch {
      setErrorGeneral('Error de conexión al procesar el pedido');
      setProcesando(false);
    }
  };

  // Detectar tipo de tarjeta
  const detectarTipoTarjeta = (numero: string): string | null => {
    const limpio = numero.replace(/\s/g, '');
    if (/^4/.test(limpio)) return 'Visa';
    if (/^5[1-5]/.test(limpio)) return 'Mastercard';
    if (/^3[47]/.test(limpio)) return 'Amex';
    return null;
  };

  const tipoTarjeta = detectarTipoTarjeta(datosPago.numeroTarjeta);

  // Helper para mostrar error debajo de campo
  const CampoError = ({ mensaje }: { mensaje?: string }) => {
    if (!mensaje) return null;
    return <p className="text-red-500 text-xs mt-1 flex items-center gap-1"><AlertCircle size={12} />{mensaje}</p>;
  };

  if (cargando) {
    return (<div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-32 flex items-center justify-center"><RefreshCw size={32} className="animate-spin text-pier-verde" /></div>);
  }

  if (pedidoCreado) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-32 flex items-center justify-center">
        <div className="max-w-lg mx-auto px-4 text-center">
          <div className="bg-white rounded-3xl shadow-2xl p-12">
            <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6 animate-bounce">
              <Check size={48} className="text-green-500" />
            </div>
            <h1 className="text-3xl font-heading font-bold text-pier-verde-oscuro mb-4">¡Pedido Confirmado!</h1>
            <p className="text-gray-600 mb-2">Tu número de pedido es:</p>
            <p className="text-2xl font-bold text-pier-verde mb-6">#{pedidoCreado.numero}</p>
            <div className="bg-pier-arena/50 rounded-xl p-4 mb-6 text-left">
              <h3 className="font-bold text-pier-verde-oscuro mb-2">Detalles de recolección:</h3>
              <p className="text-gray-600"><strong>Fecha:</strong> {formatearFecha(datosRecoleccion.fecha)}</p>
              <p className="text-gray-600"><strong>Hora:</strong> {datosRecoleccion.hora} hrs</p>
              <p className="text-gray-600"><strong>Sucursal:</strong> Pier Repostería - Principal</p>
              <p className="text-gray-600"><strong>Recoge:</strong> {datosRecoleccion.nombreRecoge}</p>
            </div>
            <div className="bg-pier-verde/10 rounded-xl p-4 mb-6">
              <p className="text-pier-verde-oscuro font-bold text-lg">Total: ${parseFloat(pedidoCreado.total).toLocaleString('es-MX')}</p>
            </div>
            <p className="text-sm text-gray-500 mb-8">Presenta tu número de pedido al recoger.</p>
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
            {/* ── Paso 1: Recolección ── */}
            {paso === 1 && (
              <div className="bg-white rounded-2xl shadow-xl p-8">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-12 h-12 bg-pier-verde/10 rounded-xl flex items-center justify-center"><MapPin className="text-pier-verde" size={24} /></div>
                  <div><h2 className="text-2xl font-bold text-pier-verde-oscuro">Datos de Recolección</h2><p className="text-gray-500">Elige cuándo recoger tu pedido</p></div>
                </div>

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

                <div className="grid md:grid-cols-2 gap-6 mb-6">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Fecha de recolección *</label>
                    <select name="fecha" value={datosRecoleccion.fecha} onChange={handleRecoleccionChange}
                      className={`w-full px-4 py-3 border-2 rounded-lg focus:outline-none transition-all ${erroresRecoleccion.fecha ? 'border-red-400 focus:border-red-500' : 'border-gray-200 focus:border-pier-verde'}`}>
                      <option value="">Selecciona una fecha</option>
                      {fechasDisponibles.map(fecha => <option key={fecha} value={fecha}>{formatearFecha(fecha)}</option>)}
                    </select>
                    <CampoError mensaje={erroresRecoleccion.fecha} />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Hora de recolección *</label>
                    <select name="hora" value={datosRecoleccion.hora} onChange={handleRecoleccionChange}
                      className={`w-full px-4 py-3 border-2 rounded-lg focus:outline-none transition-all ${erroresRecoleccion.hora ? 'border-red-400 focus:border-red-500' : 'border-gray-200 focus:border-pier-verde'}`}>
                      <option value="">Selecciona una hora</option>
                      {horariosDisponibles.map(hora => <option key={hora} value={hora}>{hora} hrs</option>)}
                    </select>
                    <CampoError mensaje={erroresRecoleccion.hora} />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-6 mb-6">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Nombre de quien recoge *</label>
                    <input type="text" name="nombreRecoge" value={datosRecoleccion.nombreRecoge} onChange={handleRecoleccionChange}
                      className={`w-full px-4 py-3 border-2 rounded-lg focus:outline-none transition-all ${erroresRecoleccion.nombreRecoge ? 'border-red-400 focus:border-red-500' : 'border-gray-200 focus:border-pier-verde'}`}
                      placeholder="Nombre completo" maxLength={60} />
                    <CampoError mensaje={erroresRecoleccion.nombreRecoge} />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Teléfono de contacto *</label>
                    <input type="tel" name="telefono" value={datosRecoleccion.telefono} onChange={handleRecoleccionChange}
                      className={`w-full px-4 py-3 border-2 rounded-lg focus:outline-none transition-all ${erroresRecoleccion.telefono ? 'border-red-400 focus:border-red-500' : 'border-gray-200 focus:border-pier-verde'}`}
                      placeholder="7711234567" maxLength={10} />
                    <CampoError mensaje={erroresRecoleccion.telefono} />
                  </div>
                </div>

                <div className="mb-6">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Notas adicionales (opcional)</label>
                  <textarea name="notas" value={datosRecoleccion.notas} onChange={handleRecoleccionChange} rows={3}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-pier-verde transition-all resize-none" placeholder="Instrucciones especiales..." maxLength={200} />
                  <p className="text-xs text-gray-400 text-right mt-1">{datosRecoleccion.notas.length}/200</p>
                </div>

                <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-6 flex items-start gap-3">
                  <AlertCircle className="text-yellow-600 flex-shrink-0 mt-0.5" size={20} />
                  <div className="text-sm text-yellow-800"><strong>Nota importante:</strong> Los pedidos especiales requieren realizarse con 3 días de anticipación. Presenta tu número de pedido al recoger.</div>
                </div>

                <button onClick={handleContinuarPago}
                  className="w-full bg-gradient-to-r from-pier-verde to-pier-verde-oscuro text-white py-4 rounded-full font-bold text-lg hover:shadow-xl hover:scale-[1.02] transition-all">
                  Continuar al Pago
                </button>
              </div>
            )}

            {/* ── Paso 2: Pago ── */}
            {paso === 2 && (
              <div className="bg-white rounded-2xl shadow-xl p-8">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-12 h-12 bg-pier-verde/10 rounded-xl flex items-center justify-center"><CreditCard className="text-pier-verde" size={24} /></div>
                  <div><h2 className="text-2xl font-bold text-pier-verde-oscuro">Método de Pago</h2><p className="text-gray-500">Completa tu compra de forma segura</p></div>
                </div>

                <div className="bg-pier-arena/50 rounded-xl p-4 mb-6">
                  <h3 className="font-bold text-pier-verde-oscuro mb-2">Recolección programada:</h3>
                  <p className="text-gray-600">📅 {formatearFecha(datosRecoleccion.fecha)} a las {datosRecoleccion.hora} hrs</p>
                  <p className="text-gray-600">👤 {datosRecoleccion.nombreRecoge} · 📞 {datosRecoleccion.telefono}</p>
                  <button onClick={() => setPaso(1)} className="text-pier-verde text-sm font-medium mt-2 hover:underline">Editar datos</button>
                </div>

                <div className="space-y-4 mb-6">
                  {/* Número de tarjeta */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Número de tarjeta *</label>
                    <div className="relative">
                      <input type="text" value={datosPago.numeroTarjeta}
                        onChange={(e) => handlePagoChange('numeroTarjeta', e.target.value)}
                        className={`w-full px-4 py-3 border-2 rounded-lg focus:outline-none transition-all pr-20 ${erroresPago.numeroTarjeta ? 'border-red-400 focus:border-red-500' : 'border-gray-200 focus:border-pier-verde'}`}
                        placeholder="1234 5678 9012 3456" inputMode="numeric" />
                      {tipoTarjeta && (
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-pier-verde bg-pier-verde/10 px-2 py-1 rounded">
                          {tipoTarjeta}
                        </span>
                      )}
                    </div>
                    <CampoError mensaje={erroresPago.numeroTarjeta} />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    {/* Expiración */}
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Expiración *</label>
                      <input type="text" value={datosPago.expiracion}
                        onChange={(e) => handlePagoChange('expiracion', e.target.value)}
                        className={`w-full px-4 py-3 border-2 rounded-lg focus:outline-none transition-all ${erroresPago.expiracion ? 'border-red-400 focus:border-red-500' : 'border-gray-200 focus:border-pier-verde'}`}
                        placeholder="MM/AA" inputMode="numeric" />
                      <CampoError mensaje={erroresPago.expiracion} />
                    </div>
                    {/* CVV */}
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">CVV *</label>
                      <input type="password" value={datosPago.cvv}
                        onChange={(e) => handlePagoChange('cvv', e.target.value)}
                        className={`w-full px-4 py-3 border-2 rounded-lg focus:outline-none transition-all ${erroresPago.cvv ? 'border-red-400 focus:border-red-500' : 'border-gray-200 focus:border-pier-verde'}`}
                        placeholder="•••" inputMode="numeric" />
                      <CampoError mensaje={erroresPago.cvv} />
                    </div>
                  </div>

                  {/* Nombre en tarjeta */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Nombre en la tarjeta *</label>
                    <input type="text" value={datosPago.nombreTarjeta}
                      onChange={(e) => handlePagoChange('nombreTarjeta', e.target.value)}
                      className={`w-full px-4 py-3 border-2 rounded-lg focus:outline-none transition-all ${erroresPago.nombreTarjeta ? 'border-red-400 focus:border-red-500' : 'border-gray-200 focus:border-pier-verde'}`}
                      placeholder="NOMBRE APELLIDO" maxLength={50} />
                    <CampoError mensaje={erroresPago.nombreTarjeta} />
                  </div>
                </div>

                <div className="flex items-center gap-2 text-sm text-gray-500 mb-6">
                  <ShieldCheck size={20} className="text-green-500" />
                  <span>Pago seguro con encriptación SSL. No almacenamos datos de tu tarjeta.</span>
                </div>

                <div className="flex gap-4">
                  <button onClick={() => setPaso(1)} className="px-6 py-4 border-2 border-gray-200 rounded-full font-bold hover:bg-gray-50 transition-all">Atrás</button>
                  <button onClick={handlePagar} disabled={procesando}
                    className="flex-1 bg-gradient-to-r from-pier-verde to-pier-verde-oscuro text-white py-4 rounded-full font-bold text-lg hover:shadow-xl hover:scale-[1.02] transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                    {procesando ? (<><div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>Procesando...</>) : (<>Pagar ${carrito.total.toLocaleString('es-MX')}</>)}
                  </button>
                </div>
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
                <div className="flex justify-between items-center mb-4"><span className="text-gray-600">Envío</span><span className="font-semibold text-green-600">Gratis (recoger en tienda)</span></div>
                <div className="bg-pier-arena/50 rounded-xl p-4">
                  <div className="flex justify-between items-center"><span className="text-lg font-bold text-pier-verde-oscuro">Total</span><span className="text-2xl font-bold text-pier-verde">${carrito.total.toLocaleString('es-MX')}</span></div>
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