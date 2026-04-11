import React, { useState } from 'react';
import { Shield, ScrollText, AlertCircle, Check, Mail, Phone, MapPin, ChevronLeft } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { m, AnimatePresence, LazyMotion, domAnimation } from 'framer-motion';

const Legales: React.FC = () => {
  const [searchParams] = useSearchParams();
  const tabParam = searchParams.get('tab') as 'privacy' | 'terms' | null;
  const [activeTab, setActiveTab] = useState<'privacy' | 'terms'>(tabParam || 'privacy');

  // Variantes de animación para el contenido
  const contentVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
    exit: { opacity: 0, y: -20, transition: { duration: 0.3 } }
  };

  return (
    <LazyMotion features={domAnimation}>
      <div className="min-h-screen bg-gradient-to-br from-white via-pier-arena/10 to-pier-verde/5 font-sans">
        
        {/* Encabezado / Hero Simple */}
        <div className="bg-pier-verde-oscuro text-white pt-32 pb-12 px-4 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-pier-verde rounded-full blur-3xl opacity-20 -translate-y-1/2 translate-x-1/2"></div>
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-pier-dorado rounded-full blur-3xl opacity-20 translate-y-1/2 -translate-x-1/2"></div>
          
          <div className="max-w-4xl mx-auto relative z-10 text-center">
            <button onClick={() => window.history.back()} className="inline-flex items-center text-pier-arena hover:text-white mb-6 transition-colors">
              <ChevronLeft size={20} className="mr-1" />
              Volver
            </button>
            <h1 className="text-3xl md:text-5xl font-heading font-bold mb-4">
              Marco Legal y Normativo
            </h1>
            <p className="text-pier-arena text-lg max-w-2xl mx-auto">
              Transparencia y seguridad para nuestros clientes en Huejutla de Reyes.
            </p>
            <p className="text-sm text-gray-400 mt-4">
              Última actualización: 25 de septiembre de 2025
            </p>
          </div>
        </div>

        {/* Contenedor Principal */}
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 -mt-8">
          
          {/* Navegación de Pestañas */}
          <div className="bg-white rounded-2xl shadow-xl p-2 mb-8 flex flex-col sm:flex-row gap-2 relative z-20">
            <button
              onClick={() => setActiveTab('privacy')}
              className={`flex-1 flex items-center justify-center gap-2 py-4 rounded-xl font-bold transition-all duration-300 ${
                activeTab === 'privacy'
                  ? 'bg-pier-verde text-white shadow-lg ring-2 ring-pier-verde/50'
                  : 'text-gray-500 hover:bg-gray-50'
              }`}
            >
              <Shield size={20} />
              Aviso de Privacidad
            </button>
            <button
              onClick={() => setActiveTab('terms')}
              className={`flex-1 flex items-center justify-center gap-2 py-4 rounded-xl font-bold transition-all duration-300 ${
                activeTab === 'terms'
                  ? 'bg-pier-dorado text-white shadow-lg ring-2 ring-pier-dorado/50'
                  : 'text-gray-500 hover:bg-gray-50'
              }`}
            >
              <ScrollText size={20} />
              Términos y Condiciones
            </button>
          </div>

          {/* Área de Contenido */}
          <div className="bg-white rounded-3xl shadow-lg p-8 md:p-12 min-h-[600px] border border-gray-100">
            <AnimatePresence mode='wait'>
              
              {/* === SECCIÓN AVISO DE PRIVACIDAD === */}
              {activeTab === 'privacy' && (
                <m.div
                  key="privacy"
                  variants={contentVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  className="space-y-8 text-gray-600 leading-relaxed"
                >
                  <div className="border-b border-gray-100 pb-6">
                    <h2 className="text-2xl font-heading font-bold text-pier-verde-oscuro mb-4 flex items-center gap-2">
                      <Shield className="text-pier-verde" /> 
                      Aviso de Privacidad Integral
                    </h2>
                    <p>
                      En cumplimiento con la <strong>Ley Federal de Protección de Datos Personales en Posesión de los Particulares (LFPDPPP)</strong>, Pastelería Pier hace de su conocimiento los términos bajo los cuales se tratarán sus datos personales.
                    </p>
                  </div>

                  <section>
                    <h3 className="text-lg font-bold text-gray-900 mb-3">1. Responsable del Tratamiento</h3>
                    <p className="mb-2">
                      <strong>Pastelería Pier</strong>, con domicilio en Calle Allende, Colonia Tahuizan, Huejutla de Reyes, Hidalgo, C.P. 43000.
                    </p>
                    <p className="text-sm bg-blue-50 text-blue-800 p-3 rounded-lg inline-block">
                      <Mail className="inline w-4 h-4 mr-1"/> pierreposteria@gmail.com
                    </p>
                  </section>

                  <section>
                    <h3 className="text-lg font-bold text-gray-900 mb-3">2. Datos que Recopilamos</h3>
                    <ul className="list-disc pl-5 space-y-2">
                      <li><strong>Identificación y contacto:</strong> Nombre completo, teléfono, correo electrónico, domicilio.</li>
                      <li><strong>Acceso digital:</strong> Usuario, contraseñas, datos de registro vía redes sociales (Google/Facebook).</li>
                      <li><strong>Transaccionales:</strong> Historial de pedidos y confirmaciones de pago.</li>
                    </ul>
                    <div className="mt-4 bg-yellow-50 border-l-4 border-yellow-400 p-4">
                      <p className="text-sm text-yellow-800 flex items-start gap-2">
                        <AlertCircle className="w-5 h-5 flex-shrink-0" />
                        <span>
                          <strong>Importante:</strong> Pastelería Pier <u>no recopila ni almacena datos financieros sensibles</u> (números de tarjeta, CVV). Todas las transacciones se realizan mediante pasarelas de pago externas y seguras.
                        </span>
                      </p>
                    </div>
                  </section>

                  <section>
                    <h3 className="text-lg font-bold text-gray-900 mb-3">3. Finalidades del Tratamiento</h3>
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="bg-gray-50 p-4 rounded-xl">
                        <h4 className="font-bold text-pier-verde mb-2">Primarias</h4>
                        <ul className="text-sm space-y-1 list-disc pl-4">
                          <li>Gestión de pedidos y entregas.</li>
                          <li>Atención a clientes (quejas/sugerencias).</li>
                          <li>Notificaciones sobre el servicio.</li>
                        </ul>
                      </div>
                      <div className="bg-gray-50 p-4 rounded-xl">
                        <h4 className="font-bold text-pier-dorado mb-2">Secundarias</h4>
                        <ul className="text-sm space-y-1 list-disc pl-4">
                          <li>Envío de publicidad y promociones.</li>
                          <li>Estadísticas internas de uso.</li>
                        </ul>
                      </div>
                    </div>
                  </section>

                  <section>
                    <h3 className="text-lg font-bold text-gray-900 mb-3">4. Derechos ARCO</h3>
                    <p className="mb-4">
                      Usted tiene derecho a <strong>Acceder, Rectificar, Cancelar u Oponerse</strong> al tratamiento de sus datos. Para ejercer estos derechos, envíe una solicitud a nuestro correo electrónico.
                    </p>
                    <ul className="bg-pier-verde/5 p-4 rounded-xl text-sm space-y-2">
                      <li className="flex items-center gap-2"><Check size={16} className="text-pier-verde"/> Tiempo de respuesta: Máximo 20 días hábiles.</li>
                      <li className="flex items-center gap-2"><Check size={16} className="text-pier-verde"/> Requisitos: Identificación oficial vigente y descripción clara de la solicitud.</li>
                    </ul>
                  </section>

                  <section>
                    <h3 className="text-lg font-bold text-gray-900 mb-3">5. Seguridad y Conservación</h3>
                    <p>
                      Implementamos medidas de seguridad administrativas, técnicas y físicas (cifrado, servidores seguros) para proteger sus datos. La información se conservará por un periodo máximo de <strong>5 años</strong> tras su última interacción.
                    </p>
                  </section>
                </m.div>
              )}

              {/* === SECCIÓN TÉRMINOS Y CONDICIONES === */}
              {activeTab === 'terms' && (
                <m.div
                  key="terms"
                  variants={contentVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  className="space-y-8 text-gray-600 leading-relaxed"
                >
                  <div className="border-b border-gray-100 pb-6">
                    <h2 className="text-2xl font-heading font-bold text-pier-verde-oscuro mb-4 flex items-center gap-2">
                      <ScrollText className="text-pier-dorado" /> 
                      Términos y Condiciones de Uso
                    </h2>
                    <p>
                      Al utilizar nuestros servicios digitales, usted acepta los siguientes términos, regidos por la <strong>Ley Federal de Protección al Consumidor (LFPC)</strong> y la Ley de Comercio Electrónico.
                    </p>
                  </div>

                  <section>
                    <h3 className="text-lg font-bold text-gray-900 mb-3">1. Proceso de Compra y Pagos</h3>
                    <p className="mb-3">
                      Todos los precios mostrados incluyen impuestos. Aceptamos pagos en efectivo y tarjetas de crédito/débito (principalmente Santander). La transacción se considera confirmada una vez procesado el pago.
                    </p>
                  </section>

                  <section className="bg-red-50 border border-red-100 rounded-xl p-6">
                    <h3 className="text-lg font-bold text-red-800 mb-3 flex items-center gap-2">
                      <MapPin size={20} /> Política de Envíos y Entregas
                    </h3>
                    <p className="text-red-700 font-medium">
                      Actualmente, Pastelería Pier <u>NO ofrece servicio de envíos a domicilio</u>.
                    </p>
                    <p className="text-red-600 text-sm mt-2">
                      Todos los pedidos realizados a través de la web o app deben ser recolectados directamente en la sucursal seleccionada (Tahuizán o Centro) dentro del horario operativo.
                    </p>
                  </section>

                  <section>
                    <h3 className="text-lg font-bold text-gray-900 mb-3">2. Devoluciones y Garantías</h3>
                    <div className="grid md:grid-cols-2 gap-6">
                      <div className="border border-gray-200 rounded-xl p-4">
                        <h4 className="font-bold text-pier-verde-oscuro mb-2">Condiciones de Devolución</h4>
                        <ul className="list-disc pl-4 text-sm space-y-1">
                          <li>Aplica únicamente el <strong>mismo día</strong> de la compra.</li>
                          <li>Debe presentarse al menos el <strong>50% del producto</strong>.</li>
                          <li>No aplica en productos personalizados o manipulados incorrectamente.</li>
                        </ul>
                      </div>
                      <div className="border border-gray-200 rounded-xl p-4">
                        <h4 className="font-bold text-pier-verde-oscuro mb-2">Reembolsos</h4>
                        <ul className="list-disc pl-4 text-sm space-y-1">
                          <li>Se gestionan en un máximo de <strong>3 horas hábiles</strong>.</li>
                          <li>Garantía de frescura y calidad válida el día de entrega.</li>
                        </ul>
                      </div>
                    </div>
                  </section>

                  <section>
                    <h3 className="text-lg font-bold text-gray-900 mb-3">3. Cancelaciones</h3>
                    <p>
                      El cliente puede cancelar su pedido <strong>únicamente antes</strong> de que inicie su elaboración. Pastelería Pier se reserva el derecho de cancelar pedidos por falta de insumos o errores técnicos en precios (sin cargo para el cliente).
                    </p>
                  </section>

                  <section>
                    <h3 className="text-lg font-bold text-gray-900 mb-3">4. Marco Legal y Controversias</h3>
                    <p>
                      Para la interpretación y cumplimiento de estos términos, las partes se someten a las leyes vigentes en México y a los tribunales competentes de <strong>Huejutla de Reyes, Hidalgo</strong>. Los consumidores pueden acudir a PROFECO si consideran vulnerados sus derechos.
                    </p>
                  </section>
                </m.div>
              )}

            </AnimatePresence>

            {/* Pie de página de legales */}
            <div className="mt-12 pt-8 border-t border-gray-100 text-center text-sm text-gray-500">
              <h4 className="font-bold text-gray-700 mb-4">¿Tienes dudas sobre nuestros términos?</h4>
              <div className="flex flex-col md:flex-row justify-center items-center gap-6">
                <span className="flex items-center gap-2">
                  <MapPin size={16} className="text-pier-verde" /> 
                  Calle Allende, Col. Tahuizan, Huejutla, Hgo.
                </span>
                <span className="flex items-center gap-2">
                  <Phone size={16} className="text-pier-verde" /> 
                  789 896 5413
                </span>
                <a href="mailto:pierreposteria@gmail.com" className="flex items-center gap-2 hover:text-pier-verde transition-colors">
                  <Mail size={16} className="text-pier-verde" /> 
                  pierreposteria@gmail.com
                </a>
              </div>
            </div>

          </div>
        </div>
      </div>
    </LazyMotion>
  );
};

export default Legales;