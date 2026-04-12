import React, { useState, useEffect } from 'react';
import { Shield, ScrollText, AlertCircle, Check, Mail, Phone, MapPin, ChevronLeft, Loader2, RotateCcw } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { m, AnimatePresence, LazyMotion, domAnimation } from 'framer-motion';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

interface LegalesContent {
  privacidad: string;
  terminos: string;
  reembolsos: string;
}

interface LegalesAPIResponse {
  success: boolean;
  config: LegalesContent;
}

const DEFAULT_PRIVACIDAD = `En cumplimiento con la Ley Federal de Protección de Datos Personales en Posesión de los Particulares (LFPDPPP), Pastelería Pier hace de su conocimiento los términos bajo los cuales se tratarán sus datos personales.

1. Responsable del Tratamiento
Pastelería Pier, con domicilio en Calle Allende, Colonia Tahuizan, Huejutla de Reyes, Hidalgo, C.P. 43000.
Contacto: pierreposteria@gmail.com

2. Datos que Recopilamos
- Identificación y contacto: Nombre completo, teléfono, correo electrónico, domicilio.
- Acceso digital: Usuario, contraseñas, datos de registro vía redes sociales (Google/Facebook).
- Transaccionales: Historial de pedidos y confirmaciones de pago.
Importante: Pastelería Pier no recopila ni almacena datos financieros sensibles (números de tarjeta, CVV). Todas las transacciones se realizan mediante pasarelas de pago externas y seguras.

3. Finalidades del Tratamiento
Primarias: Gestión de pedidos y entregas, atención a clientes (quejas/sugerencias), notificaciones sobre el servicio.
Secundarias: Envío de publicidad y promociones, estadísticas internas de uso.

4. Derechos ARCO
Usted tiene derecho a Acceder, Rectificar, Cancelar u Oponerse al tratamiento de sus datos. Para ejercer estos derechos, envíe una solicitud a nuestro correo electrónico.
- Tiempo de respuesta: Máximo 20 días hábiles.
- Requisitos: Identificación oficial vigente y descripción clara de la solicitud.

5. Seguridad y Conservación
Implementamos medidas de seguridad administrativas, técnicas y físicas (cifrado, servidores seguros) para proteger sus datos. La información se conservará por un periodo máximo de 5 años tras su última interacción.`;

const DEFAULT_TERMINOS = `Al utilizar nuestros servicios digitales, usted acepta los siguientes términos, regidos por la Ley Federal de Protección al Consumidor (LFPC) y la Ley de Comercio Electrónico.

1. Proceso de Compra y Pagos
Todos los precios mostrados incluyen impuestos. Aceptamos pagos en efectivo y tarjetas de crédito/débito (principalmente Santander). La transacción se considera confirmada una vez procesado el pago.

Política de Envíos y Entregas
Actualmente, Pastelería Pier NO ofrece servicio de envíos a domicilio. Todos los pedidos realizados a través de la web o app deben ser recolectados directamente en la sucursal seleccionada dentro del horario operativo.

2. Devoluciones y Garantías
Condiciones de Devolución: Aplica únicamente el mismo día de la compra. Debe presentarse al menos el 50% del producto. No aplica en productos personalizados o manipulados incorrectamente.
Reembolsos: Se gestionan en un máximo de 3 horas hábiles. Garantía de frescura y calidad válida el día de entrega.

3. Cancelaciones
El cliente puede cancelar su pedido únicamente antes de que inicie su elaboración. Pastelería Pier se reserva el derecho de cancelar pedidos por falta de insumos o errores técnicos en precios (sin cargo para el cliente).

4. Marco Legal y Controversias
Para la interpretación y cumplimiento de estos términos, las partes se someten a las leyes vigentes en México y a los tribunales competentes de Huejutla de Reyes, Hidalgo. Los consumidores pueden acudir a PROFECO si consideran vulnerados sus derechos.`;

const DEFAULT_REEMBOLSOS = `Política de Reembolsos de Pastelería Pier

Las devoluciones aplican únicamente el mismo día de la compra. Es requisito indispensable presentar al menos la mitad (50%) del producto en buenas condiciones para validar la incidencia.

Si tu devolución es aprobada, el reembolso se gestionará en un máximo de 3 horas hábiles posteriores a la validación de la compra. El costo es absorbido por nosotros si se cumplen las condiciones.

Garantizamos la frescura y calidad el día de la compra. Sin embargo, la garantía NO cubre daños ocasionados por mal manejo, almacenamiento inadecuado (falta de refrigeración) o transporte realizado por el cliente.`;

/** Renderiza texto plano con saltos de línea en párrafos */
function renderTextContent(text: string) {
  return text.split('\n').filter(Boolean).map((line, i) => (
    <p key={i} className="mb-2">{line}</p>
  ));
}

const Legales: React.FC = () => {
  const [searchParams] = useSearchParams();
  const tabParam = searchParams.get('tab') as 'privacy' | 'terms' | 'refunds' | null;
  const [activeTab, setActiveTab] = useState<'privacy' | 'terms' | 'refunds'>(tabParam || 'privacy');
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState<LegalesContent>({
    privacidad: DEFAULT_PRIVACIDAD,
    terminos: DEFAULT_TERMINOS,
    reembolsos: DEFAULT_REEMBOLSOS,
  });

  useEffect(() => {
    const fetchLegales = async () => {
      try {
        const res = await fetch(`${API_URL}/api/configuracion/legales`);
        if (!res.ok) throw new Error('Error al obtener legales');
        const data: LegalesAPIResponse = await res.json();
        if (data.success) {
          setContent({
            privacidad: data.config.privacidad || DEFAULT_PRIVACIDAD,
            terminos: data.config.terminos || DEFAULT_TERMINOS,
            reembolsos: data.config.reembolsos || DEFAULT_REEMBOLSOS,
          });
        }
      } catch {
        // Fallback: keep defaults
      } finally {
        setLoading(false);
      }
    };
    fetchLegales();
  }, []);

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
            <button
              onClick={() => setActiveTab('refunds')}
              className={`flex-1 flex items-center justify-center gap-2 py-4 rounded-xl font-bold transition-all duration-300 ${
                activeTab === 'refunds'
                  ? 'bg-red-500 text-white shadow-lg ring-2 ring-red-500/50'
                  : 'text-gray-500 hover:bg-gray-50'
              }`}
            >
              <RotateCcw size={20} />
              Reembolsos
            </button>
          </div>

          {/* Área de Contenido */}
          <div className="bg-white rounded-3xl shadow-lg p-8 md:p-12 min-h-[600px] border border-gray-100">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20">
                <Loader2 className="w-10 h-10 text-pier-verde animate-spin mb-4" />
                <p className="text-gray-500 font-medium">Cargando información legal...</p>
              </div>
            ) : (
              <AnimatePresence mode='wait'>

                {/* === SECCIÓN AVISO DE PRIVACIDAD === */}
                {activeTab === 'privacy' && (
                  <m.div
                    key="privacy"
                    variants={contentVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    className="space-y-4 text-gray-600 leading-relaxed"
                  >
                    <div className="border-b border-gray-100 pb-6">
                      <h2 className="text-2xl font-heading font-bold text-pier-verde-oscuro mb-4 flex items-center gap-2">
                        <Shield className="text-pier-verde" />
                        Aviso de Privacidad Integral
                      </h2>
                    </div>
                    <div className="prose prose-gray max-w-none">
                      {renderTextContent(content.privacidad)}
                    </div>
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
                    className="space-y-4 text-gray-600 leading-relaxed"
                  >
                    <div className="border-b border-gray-100 pb-6">
                      <h2 className="text-2xl font-heading font-bold text-pier-verde-oscuro mb-4 flex items-center gap-2">
                        <ScrollText className="text-pier-dorado" />
                        Términos y Condiciones de Uso
                      </h2>
                    </div>
                    <div className="prose prose-gray max-w-none">
                      {renderTextContent(content.terminos)}
                    </div>
                  </m.div>
                )}

                {/* === SECCIÓN REEMBOLSOS === */}
                {activeTab === 'refunds' && (
                  <m.div
                    key="refunds"
                    variants={contentVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    className="space-y-4 text-gray-600 leading-relaxed"
                  >
                    <div className="border-b border-gray-100 pb-6">
                      <h2 className="text-2xl font-heading font-bold text-pier-verde-oscuro mb-4 flex items-center gap-2">
                        <RotateCcw className="text-red-500" />
                        Política de Reembolsos
                      </h2>
                    </div>
                    <div className="prose prose-gray max-w-none">
                      {renderTextContent(content.reembolsos)}
                    </div>
                  </m.div>
                )}

              </AnimatePresence>
            )}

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