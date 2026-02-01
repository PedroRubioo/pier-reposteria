import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Clock, CreditCard, Check, ChevronLeft, ShieldCheck, AlertCircle } from 'lucide-react';

const Checkout: React.FC = () => {
  const navigate = useNavigate();
  const [visibleSections, setVisibleSections] = useState<Set<string>>(new Set());
  const [paso, setPaso] = useState(1);
  const [procesando, setProcesando] = useState(false);
  const [pedidoCompletado, setPedidoCompletado] = useState(false);

  const [datosRecoleccion, setDatosRecoleccion] = useState({
    fecha: '',
    hora: '',
    nombreRecoge: '',
    telefono: '',
    notas: ''
  });

  // Datos mock del carrito
  const itemsCarrito = [
    { id: 1, nombre: 'Pastel Tres Leches con Durazno', tamano: 'Grande', precio: 400, cantidad: 1 },
    { id: 2, nombre: 'Cheesecake de Oreo', tamano: 'Único', precio: 430, cantidad: 2 },
    { id: 3, nombre: 'Americano', tamano: 'Único', precio: 30, cantidad: 3 },
  ];

  const subtotal = itemsCarrito.reduce((acc, item) => acc + (item.precio * item.cantidad), 0);

  // Generar fechas disponibles (próximos 7 días, excluyendo hoy para pedidos especiales)
  const fechasDisponibles = Array.from({ length: 7 }, (_, i) => {
    const fecha = new Date();
    fecha.setDate(fecha.getDate() + i + 1); // +1 para empezar desde mañana
    return fecha.toISOString().split('T')[0];
  });

  // Horarios disponibles
  const horariosDisponibles = [
    '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'
  ];

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const sectionId = entry.target.getAttribute('data-section');
            if (sectionId) {
              setVisibleSections((prev) => new Set([...prev, sectionId]));
            }
          }
        });
      },
      { threshold: 0.1 }
    );

    const sections = document.querySelectorAll('[data-section]');
    sections.forEach((section) => observer.observe(section));

    return () => observer.disconnect();
  }, [paso]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setDatosRecoleccion({
      ...datosRecoleccion,
      [e.target.name]: e.target.value
    });
  };

  const formatearFecha = (fechaStr: string) => {
    const fecha = new Date(fechaStr + 'T00:00:00');
    return fecha.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
  };

  const handlePagar = async () => {
    setProcesando(true);
    // Simular procesamiento de pago
    await new Promise(resolve => setTimeout(resolve, 2500));
    setProcesando(false);
    setPedidoCompletado(true);
  };

  if (pedidoCompletado) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-32 flex items-center justify-center">
        <div className="max-w-lg mx-auto px-4 text-center">
          <div className="bg-white rounded-3xl shadow-2xl p-12">
            <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6 animate-bounce">
              <Check size={48} className="text-green-500" />
            </div>
            <h1 className="text-3xl font-heading font-bold text-pier-verde-oscuro mb-4">
              ¡Pedido Confirmado!
            </h1>
            <p className="text-gray-600 mb-2">
              Tu número de pedido es:
            </p>
            <p className="text-2xl font-bold text-pier-verde mb-6">
              #PIER-{Math.floor(Math.random() * 10000).toString().padStart(4, '0')}
            </p>

            <div className="bg-pier-arena/50 rounded-xl p-4 mb-6 text-left">
              <h3 className="font-bold text-pier-verde-oscuro mb-2">Detalles de recolección:</h3>
              <p className="text-gray-600">
                <strong>Fecha:</strong> {formatearFecha(datosRecoleccion.fecha)}
              </p>
              <p className="text-gray-600">
                <strong>Hora:</strong> {datosRecoleccion.hora} hrs
              </p>
              <p className="text-gray-600">
                <strong>Sucursal:</strong> Pier Repostería - Principal
              </p>
            </div>

            <p className="text-sm text-gray-500 mb-8">
              Te enviaremos un correo con los detalles de tu pedido.
            </p>

            <button
              onClick={() => navigate('/cliente/pedidos')}
              className="w-full bg-gradient-to-r from-pier-verde to-pier-verde-oscuro text-white py-4 rounded-full font-bold hover:shadow-xl transition-all"
            >
              Ver Mis Pedidos
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-24">
      {/* Header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <button
          onClick={() => navigate('/cliente/carrito')}
          className="flex items-center gap-2 text-pier-verde hover:text-pier-verde-oscuro transition-colors font-medium"
        >
          <ChevronLeft size={20} />
          Volver al carrito
        </button>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <h1 className="text-4xl font-heading font-bold text-pier-verde-oscuro mb-8">
          Checkout
        </h1>

        {/* Pasos */}
        <div className="flex items-center justify-center mb-12">
          {[1, 2].map((stepNum) => (
            <React.Fragment key={stepNum}>
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center font-bold transition-all ${
                  paso >= stepNum
                    ? 'bg-pier-verde text-white'
                    : 'bg-gray-200 text-gray-500'
                }`}
              >
                {paso > stepNum ? <Check size={20} /> : stepNum}
              </div>
              {stepNum < 2 && (
                <div className={`w-24 h-1 mx-2 rounded ${paso > stepNum ? 'bg-pier-verde' : 'bg-gray-200'}`} />
              )}
            </React.Fragment>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Formulario */}
          <div className="lg:col-span-2">
            {/* Paso 1: Recolección */}
            {paso === 1 && (
              <div
                data-section="recoleccion"
                className={`bg-white rounded-2xl shadow-xl p-8 transition-all duration-700 ${
                  visibleSections.has('recoleccion') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
                }`}
              >
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-12 h-12 bg-pier-verde/10 rounded-xl flex items-center justify-center">
                    <MapPin className="text-pier-verde" size={24} />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-pier-verde-oscuro">Datos de Recolección</h2>
                    <p className="text-gray-500">Elige cuándo recoger tu pedido</p>
                  </div>
                </div>

                {/* Sucursal */}
                <div className="bg-pier-arena/50 rounded-xl p-4 mb-6">
                  <div className="flex items-start gap-3">
                    <MapPin className="text-pier-verde mt-1" size={20} />
                    <div>
                      <p className="font-bold text-pier-verde-oscuro">Pier Repostería - Sucursal Principal</p>
                      <p className="text-gray-600 text-sm">Huejutla de Reyes, Hidalgo</p>
                      <p className="text-gray-500 text-sm mt-1">
                        <Clock size={14} className="inline mr-1" />
                        Horario: Lun - Dom 9:00 AM - 8:00 PM
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-6 mb-6">
                  {/* Fecha */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Fecha de recolección *
                    </label>
                    <select
                      name="fecha"
                      value={datosRecoleccion.fecha}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-pier-verde transition-all"
                    >
                      <option value="">Selecciona una fecha</option>
                      {fechasDisponibles.map(fecha => (
                        <option key={fecha} value={fecha}>
                          {formatearFecha(fecha)}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Hora */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Hora de recolección *
                    </label>
                    <select
                      name="hora"
                      value={datosRecoleccion.hora}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-pier-verde transition-all"
                    >
                      <option value="">Selecciona una hora</option>
                      {horariosDisponibles.map(hora => (
                        <option key={hora} value={hora}>{hora} hrs</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-6 mb-6">
                  {/* Nombre */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Nombre de quien recoge *
                    </label>
                    <input
                      type="text"
                      name="nombreRecoge"
                      value={datosRecoleccion.nombreRecoge}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-pier-verde transition-all"
                      placeholder="Nombre completo"
                    />
                  </div>

                  {/* Teléfono */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Teléfono de contacto *
                    </label>
                    <input
                      type="tel"
                      name="telefono"
                      value={datosRecoleccion.telefono}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-pier-verde transition-all"
                      placeholder="771 123 4567"
                    />
                  </div>
                </div>

                {/* Notas */}
                <div className="mb-6">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Notas adicionales (opcional)
                  </label>
                  <textarea
                    name="notas"
                    value={datosRecoleccion.notas}
                    onChange={handleChange}
                    rows={3}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-pier-verde transition-all resize-none"
                    placeholder="Instrucciones especiales..."
                  />
                </div>

                {/* Aviso */}
                <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-6 flex items-start gap-3">
                  <AlertCircle className="text-yellow-600 flex-shrink-0 mt-0.5" size={20} />
                  <div className="text-sm text-yellow-800">
                    <strong>Nota importante:</strong> Los pedidos especiales requieren realizarse con 3 días de anticipación.
                    Presenta tu número de pedido al recoger.
                  </div>
                </div>

                <button
                  onClick={() => setPaso(2)}
                  disabled={!datosRecoleccion.fecha || !datosRecoleccion.hora || !datosRecoleccion.nombreRecoge || !datosRecoleccion.telefono}
                  className="w-full bg-gradient-to-r from-pier-verde to-pier-verde-oscuro text-white py-4 rounded-full font-bold text-lg hover:shadow-xl hover:scale-[1.02] transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                >
                  Continuar al Pago
                </button>
              </div>
            )}

            {/* Paso 2: Pago */}
            {paso === 2 && (
              <div
                data-section="pago"
                className={`bg-white rounded-2xl shadow-xl p-8 transition-all duration-700 ${
                  visibleSections.has('pago') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
                }`}
              >
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-12 h-12 bg-pier-verde/10 rounded-xl flex items-center justify-center">
                    <CreditCard className="text-pier-verde" size={24} />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-pier-verde-oscuro">Método de Pago</h2>
                    <p className="text-gray-500">Completa tu compra de forma segura</p>
                  </div>
                </div>

                {/* Resumen de recolección */}
                <div className="bg-pier-arena/50 rounded-xl p-4 mb-6">
                  <h3 className="font-bold text-pier-verde-oscuro mb-2">Recolección programada:</h3>
                  <p className="text-gray-600">
                    📅 {formatearFecha(datosRecoleccion.fecha)} a las {datosRecoleccion.hora} hrs
                  </p>
                  <p className="text-gray-600">
                    👤 {datosRecoleccion.nombreRecoge}
                  </p>
                  <button
                    onClick={() => setPaso(1)}
                    className="text-pier-verde text-sm font-medium mt-2 hover:underline"
                  >
                    Editar datos
                  </button>
                </div>

                {/* Simulación de formulario de tarjeta */}
                <div className="space-y-4 mb-6">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Número de tarjeta
                    </label>
                    <input
                      type="text"
                      placeholder="1234 5678 9012 3456"
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-pier-verde transition-all"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Fecha de expiración
                      </label>
                      <input
                        type="text"
                        placeholder="MM/AA"
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-pier-verde transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        CVV
                      </label>
                      <input
                        type="text"
                        placeholder="123"
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-pier-verde transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Nombre en la tarjeta
                    </label>
                    <input
                      type="text"
                      placeholder="NOMBRE APELLIDO"
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-pier-verde transition-all"
                    />
                  </div>
                </div>

                {/* Seguridad */}
                <div className="flex items-center gap-2 text-sm text-gray-500 mb-6">
                  <ShieldCheck size={20} className="text-green-500" />
                  <span>Pago seguro con encriptación SSL. No almacenamos datos de tu tarjeta.</span>
                </div>

                <div className="flex gap-4">
                  <button
                    onClick={() => setPaso(1)}
                    className="px-6 py-4 border-2 border-gray-200 rounded-full font-bold hover:bg-gray-50 transition-all"
                  >
                    Atrás
                  </button>
                  <button
                    onClick={handlePagar}
                    disabled={procesando}
                    className="flex-1 bg-gradient-to-r from-pier-verde to-pier-verde-oscuro text-white py-4 rounded-full font-bold text-lg hover:shadow-xl hover:scale-[1.02] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {procesando ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        Procesando...
                      </>
                    ) : (
                      <>
                        Pagar ${subtotal.toLocaleString('es-MX')}
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Resumen del pedido */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-xl p-6 sticky top-28">
              <h2 className="text-xl font-bold text-pier-verde-oscuro mb-6">
                Resumen del Pedido
              </h2>

              <div className="space-y-4 mb-6">
                {itemsCarrito.map(item => (
                  <div key={item.id} className="flex justify-between text-sm">
                    <span className="text-gray-600">
                      {item.nombre} ({item.tamano}) × {item.cantidad}
                    </span>
                    <span className="font-semibold">
                      ${(item.precio * item.cantidad).toLocaleString('es-MX')}
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t border-gray-200 pt-4">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="font-semibold">${subtotal.toLocaleString('es-MX')}</span>
                </div>
                <div className="flex justify-between items-center mb-4">
                  <span className="text-gray-600">Envío</span>
                  <span className="font-semibold text-green-600">Gratis (recoger en tienda)</span>
                </div>
                <div className="bg-pier-arena/50 rounded-xl p-4">
                  <div className="flex justify-between items-center">
                    <span className="text-lg font-bold text-pier-verde-oscuro">Total</span>
                    <span className="text-2xl font-bold text-pier-verde">
                      ${subtotal.toLocaleString('es-MX')}
                    </span>
                  </div>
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