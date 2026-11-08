import React, { useState, useEffect } from 'react';
import { Shield, ScrollText, Mail, Phone, MapPin, ChevronLeft, Loader2, RotateCcw, UserX } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { m, AnimatePresence, LazyMotion, domAnimation } from 'framer-motion';

import { useBloque, useContenidoSitio, useUltimaActualizacion } from '../../sitio/ContenidoSitioProvider';
import SeccionEditable from '../../sitio/SeccionEditable';
import type { IdSeccion } from '../../sitio/catalogo';
import { FECHA_TEXTOS_LEGALES } from '../../sitio/bloques/legales';

// Los tres textos salen del editor del sitio (legales.*) y el pie, de los
// datos de contacto. "Última actualización" es la publicación más reciente
// de los tres textos (Diseno_Editor_Sitio.md §3.2).

type Pestana = 'privacy' | 'terms' | 'refunds';

const PESTANAS: readonly Pestana[] = ['privacy', 'terms', 'refunds'];

/** Sección del editor que corresponde a cada pestaña */
const SECCION_DE_PESTANA: Record<Pestana, IdSeccion> = {
  privacy: 'legales-privacidad',
  terms: 'legales-terminos',
  refunds: 'legales-reembolsos',
};

/** <title> de cada pestaña: un enlace a ?tab=terms se ve con su nombre */
const TITULO_DE_PESTANA: Record<Pestana, string> = {
  privacy: 'Aviso de privacidad',
  terms: 'Términos y condiciones',
  refunds: 'Reembolsos',
};

const BLOQUES_CON_FECHA = ['legales.privacidad', 'legales.terminos', 'legales.reembolsos'] as const;

const FORMATO_FECHA: Intl.DateTimeFormatOptions = {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'America/Mexico_City',
};

function formatPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) {
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
  }
  return phone;
}

/** Renderiza texto plano con saltos de línea en párrafos */
function renderTextContent(text: string) {
  return text.split('\n').filter(Boolean).map((line, i) => (
    <p key={i} className="mb-2">{line}</p>
  ));
}

const Legales: React.FC = () => {
  const [searchParams] = useSearchParams();
  const valorTab = searchParams.get('tab');
  const tabParam = PESTANAS.find((p) => p === valorTab) ?? null;
  const [activeTab, setActiveTab] = useState<Pestana>(tabParam || 'privacy');

  // Los enlaces del pie (?tab=privacy|terms|refunds) cambian la pestaña aunque
  // la página ya esté abierta
  useEffect(() => {
    if (tabParam) setActiveTab(tabParam);
  }, [tabParam]);
  const { cargando, resaltada } = useContenidoSitio();
  const privacidad = useBloque('legales.privacidad');
  const terminos = useBloque('legales.terminos');
  const reembolsos = useBloque('legales.reembolsos');
  const telefono = useBloque('contacto.telefono');
  const email = useBloque('contacto.email');
  const direccion = useBloque('contacto.direccion');
  // Ya cargado y sin ninguno de los tres guardado: la fecha de los textos por defecto
  const ultimaActualizacion = useUltimaActualizacion(BLOQUES_CON_FECHA) ?? new Date(FECHA_TEXTOS_LEGALES);

  // Vista previa: si el editor abre el formulario de otra pestaña, se muestra esa
  useEffect(() => {
    const pestana = PESTANAS.find((p) => SECCION_DE_PESTANA[p] === resaltada);
    if (pestana) setActiveTab(pestana);
  }, [resaltada]);

  // Variantes de animación para el contenido
  const contentVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
    exit: { opacity: 0, y: -20, transition: { duration: 0.3 } }
  };

  return (
    <LazyMotion features={domAnimation}>
      <div className="min-h-screen bg-gradient-to-br from-white via-pier-arena/10 to-pier-verde/5 font-sans">
        {/* ?tab= puede traer cualquier texto: sin pestaña conocida, el nombre de la página */}
        <title>{`${TITULO_DE_PESTANA[activeTab] ?? 'Marco legal'} · Pier Repostería`}</title>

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
            {/* Mientras llegan los datos no hay fecha que mostrar: el renglón queda vacío del mismo alto */}
            <p className="text-sm text-gray-400 mt-4">
              {cargando ? ' ' : `Última actualización: ${ultimaActualizacion.toLocaleDateString('es-MX', FORMATO_FECHA)}`}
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
            {/* La pestaña activa es la sección que se edita */}
            <SeccionEditable seccion={SECCION_DE_PESTANA[activeTab] ?? 'legales-privacidad'}>
              {cargando ? (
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
                        {renderTextContent(privacidad)}
                      </div>
                      {/* El texto del editor es plano: el enlace a la baja va aparte y siempre está */}
                      <div className="mt-8 flex items-start gap-3 rounded-2xl border border-pier-verde/20 bg-pier-verde/5 p-5">
                        <UserX className="text-pier-verde flex-shrink-0 mt-0.5" size={22} aria-hidden="true" />
                        <p>
                          ¿Quieres eliminar tu cuenta?{' '}
                          <Link to="/eliminar-cuenta" className="font-medium text-pier-verde underline hover:text-pier-verde-oscuro">
                            Consulta cómo pedirlo y qué datos borramos
                          </Link>
                          .
                        </p>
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
                        {renderTextContent(terminos)}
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
                        {renderTextContent(reembolsos)}
                      </div>
                    </m.div>
                  )}

                </AnimatePresence>
              )}
            </SeccionEditable>

            {/* Pie de página de legales: los datos de contacto */}
            <SeccionEditable seccion="contacto-datos" className="mt-12 pt-8 border-t border-gray-100 text-center text-sm text-gray-500">
              <h4 className="font-bold text-gray-700 mb-4">¿Tienes dudas sobre nuestros términos?</h4>
              <div className="flex flex-col md:flex-row justify-center items-center gap-6">
                <span className="flex items-center gap-2">
                  <MapPin size={16} className="text-pier-verde" />
                  {direccion.calle}, {direccion.ciudad}
                </span>
                <span className="flex items-center gap-2">
                  <Phone size={16} className="text-pier-verde" />
                  {formatPhone(telefono)}
                </span>
                <a href={`mailto:${email}`} className="flex items-center gap-2 hover:text-pier-verde transition-colors">
                  <Mail size={16} className="text-pier-verde" />
                  {email}
                </a>
              </div>
            </SeccionEditable>

          </div>
        </div>
      </div>
    </LazyMotion>
  );
};

export default Legales;
