import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Archive, ChevronLeft, Clock, Mail, Shield, Smartphone, Trash2 } from 'lucide-react';

// Cómo pedir la baja de la cuenta: es la URL de Google Play → Seguridad de los
// datos → «Eliminación de datos», así que abre sin sesión y no depende del
// editor del sitio (Play la revisa: no debe quedar vacía ni cambiar sola).
// El texto lo aprobó la Lic. Itzel (aviso_privacidad_seccion_eliminar_cuenta.txt):
// no se cambia aquí sin su visto bueno. Mismo estilo que Legales.tsx.

const CORREO_BAJA = 'pierreposteria@gmail.com';
const ASUNTO_BAJA = 'Eliminar mi cuenta';

const DATOS: readonly { icono: typeof Trash2; titulo: string; texto: string }[] = [
  {
    icono: Trash2,
    titulo: 'Qué borramos:',
    texto:
      'tu nombre, correo, teléfono, foto de perfil y el vínculo con tu cuenta de Google; tus direcciones de entrega, favoritos, carrito y notificaciones. La cuenta queda desactivada y ya no se puede entrar con ella.',
  },
  {
    icono: Archive,
    titulo: 'Qué conservamos:',
    texto:
      'tus pedidos y pagos, sin tu nombre ni tus datos de contacto, durante 5 años por obligaciones fiscales; después se eliminan. Tus reseñas se quedan publicadas sin tu nombre ni tus fotos.',
  },
  {
    icono: Clock,
    titulo: 'Plazo:',
    texto: 'te confirmamos por correo en un máximo de 20 días hábiles.',
  },
];

const EliminarCuenta: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  // Desde Google Play se llega directo: sin historial dentro del sitio, «Volver» lleva al inicio
  const volver = () => (location.key === 'default' ? navigate('/') : navigate(-1));

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-pier-arena/10 to-pier-verde/5 font-sans">
      <title>Eliminar tu cuenta · Pier Repostería</title>

      {/* Encabezado, como el de Legales */}
      <div className="bg-pier-verde-oscuro text-white pt-32 pb-12 px-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-pier-verde rounded-full blur-3xl opacity-20 -translate-y-1/2 translate-x-1/2"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-pier-dorado rounded-full blur-3xl opacity-20 translate-y-1/2 -translate-x-1/2"></div>

        <div className="max-w-4xl mx-auto relative z-10 text-center">
          <button onClick={volver} className="inline-flex items-center text-pier-arena hover:text-white mb-6 transition-colors">
            <ChevronLeft size={20} className="mr-1" />
            Volver
          </button>
          <h1 className="text-3xl md:text-5xl font-heading font-bold mb-4">Eliminar tu cuenta de Pier Repostería</h1>
          <p className="text-pier-arena text-lg max-w-2xl mx-auto">
            Puedes pedir que borremos tu cuenta de la app <strong className="text-white">Pier Repostería</strong> (Pier
            Repostería, Huejutla de Reyes, Hidalgo, México) y los datos asociados a ella.
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 -mt-8">
        <div className="bg-white rounded-3xl shadow-lg p-6 sm:p-8 md:p-12 border border-gray-100 relative z-20 text-gray-600 leading-relaxed">
          {/* Las dos formas de pedirla */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-pier-verde/20 bg-pier-verde/5 p-5">
              <Smartphone className="text-pier-verde mb-3" size={24} aria-hidden="true" />
              <p>
                <strong className="text-pier-verde-oscuro">Desde la app:</strong> Más → Mis datos → «Eliminar mi cuenta». Se
                abre un correo ya escrito; envíalo desde el correo con el que te registraste.
              </p>
            </div>
            <div className="rounded-2xl border border-pier-dorado/30 bg-pier-dorado/5 p-5">
              <Mail className="text-pier-dorado mb-3" size={24} aria-hidden="true" />
              <p>
                <strong className="text-pier-verde-oscuro">Sin la app:</strong> escribe a{' '}
                <a
                  href={`mailto:${CORREO_BAJA}?subject=${encodeURIComponent(ASUNTO_BAJA)}`}
                  className="font-medium text-pier-verde underline hover:text-pier-verde-oscuro break-words"
                >
                  {CORREO_BAJA}
                </a>{' '}
                desde el correo de tu cuenta, con el asunto «{ASUNTO_BAJA}».
              </p>
            </div>
          </div>

          {/* Qué se borra, qué se conserva y en cuánto tiempo */}
          <ul className="mt-8 space-y-6">
            {DATOS.map(({ icono: Icono, titulo, texto }) => (
              <li key={titulo} className="flex gap-4">
                <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-pier-arena/40 text-pier-verde-oscuro">
                  <Icono size={20} aria-hidden="true" />
                </span>
                <p className="pt-1.5">
                  <strong className="text-pier-verde-oscuro">{titulo}</strong> {texto}
                </p>
              </li>
            ))}
          </ul>

          <p className="mt-10 pt-8 border-t border-gray-100 flex items-center gap-2 text-sm">
            <Shield size={16} className="text-pier-verde flex-shrink-0" aria-hidden="true" />
            <span>
              Más información en nuestro{' '}
              <Link to="/legales?tab=privacy" className="font-medium text-pier-verde underline hover:text-pier-verde-oscuro">
                Aviso de privacidad
              </Link>
              .
            </span>
          </p>
        </div>
      </div>
    </div>
  );
};

export default EliminarCuenta;
