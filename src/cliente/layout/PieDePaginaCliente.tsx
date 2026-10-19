import { Link } from 'react-router-dom';
import { ExternalLink, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import Logo from '../assets/PierLogo.webp';
import { useBloque } from '../../sitio/ContenidoSitioProvider';
import { direccionSucursal, enlaceComoLlegar, enlacesContacto } from '../utilidades/contacto';
import { hoyHuejutla } from '../utilidades/horario';
import { CONTENEDOR } from './contenedor';

// Pie del cliente (Diseno_Panel_Cliente.md §4.1). Fondo pier-footer (el
// verde oscurecido del tema, con contraste AA para el texto arena), el logo
// real y los datos del Editor del sitio (antes: un teléfono y un correo
// fijos, y un logo dibujado con la letra «P»). Ninguna sucursal lleva la
// dirección general mientras haya dos (es la de Tahuizán).

const CUENTA = [
  { texto: 'Inicio', a: '/cliente/dashboard' },
  { texto: 'Mis pedidos', a: '/cliente/pedidos' },
  { texto: 'Favoritos', a: '/cliente/favoritos' },
  { texto: 'Notificaciones', a: '/cliente/notificaciones' },
  { texto: 'Mi perfil', a: '/cliente/perfil' },
];

const AYUDA = [
  { texto: 'Quejas y sugerencias', a: '/cliente/quejas' },
  { texto: 'Reembolsos', a: '/cliente/reembolsos' },
];

const ENLACE = 'rounded-sm text-pier-arena underline-offset-4 hover:text-white hover:underline';
const TITULO = 'mb-4 font-heading text-lg font-semibold text-pier-dorado-claro';

const PieDePaginaCliente = () => {
  const marca = useBloque('pie.marca');
  const telefono = useBloque('contacto.telefono');
  const whatsapp = useBloque('contacto.whatsapp');
  const correo = useBloque('contacto.email');
  const direccion = useBloque('contacto.direccion');
  const sucursales = useBloque('contacto.horarios');

  const llamada = enlacesContacto(telefono);
  const chat = enlacesContacto(whatsapp);
  const anio = hoyHuejutla().slice(0, 4);
  const ciudad = direccion.ciudad.trim();

  return (
    <footer className="bg-pier-footer text-pier-arena">
      <div className={`${CONTENEDOR} grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1.5fr] lg:gap-8`}>
        <div className="max-w-sm">
          <Link to="/cliente/dashboard" className="inline-flex items-center gap-3 rounded-xl">
            <img src={Logo} alt="" width={48} height={48} className="h-12 w-12 rounded-xl object-cover" />
            <span className="font-heading text-xl font-bold text-white">Pier Repostería</span>
          </Link>
          {marca.descripcion && <p className="mt-4 text-[14px] leading-relaxed text-pier-arena">{marca.descripcion}</p>}
        </div>

        <nav aria-labelledby="pie-cuenta">
          <h2 id="pie-cuenta" className={TITULO}>
            Tu cuenta
          </h2>
          <ul className="space-y-2.5 text-[14px]">
            {CUENTA.map((enlace) => (
              <li key={enlace.a}>
                <Link to={enlace.a} className={ENLACE}>
                  {enlace.texto}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-labelledby="pie-ayuda">
          <h2 id="pie-ayuda" className={TITULO}>
            Ayuda
          </h2>
          <ul className="space-y-2.5 text-[14px]">
            {AYUDA.map((enlace) => (
              <li key={enlace.a}>
                <Link to={enlace.a} className={ENLACE}>
                  {enlace.texto}
                </Link>
              </li>
            ))}
            <li>
              {/* La página pública abre aparte: su encabezado no conoce la sesión */}
              <a href="/legales" target="_blank" rel="noopener" className={`inline-flex items-center gap-1.5 ${ENLACE}`}>
                Términos y privacidad
                <ExternalLink size={14} aria-hidden="true" />
                <span className="sr-only">(se abre en otra pestaña)</span>
              </a>
            </li>
          </ul>
        </nav>

        <section aria-labelledby="pie-visitanos">
          <h2 id="pie-visitanos" className={TITULO}>
            Visítanos
          </h2>
          <ul className="space-y-4 text-[14px]">
            {sucursales.map((sucursal, indice) => {
              const domicilio = direccionSucursal(sucursal, direccion, sucursales.length);
              return (
                <li key={`${sucursal.sucursal}-${indice}`}>
                  <p className="font-semibold text-white">{sucursal.sucursal}</p>
                  <p className="text-pier-arena">{sucursal.horario}</p>
                  {domicilio && <p className="text-pier-arena">{domicilio}</p>}
                  <a
                    href={enlaceComoLlegar(sucursal, direccion, sucursales.length)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`mt-1 inline-flex items-center gap-1.5 font-semibold ${ENLACE}`}
                  >
                    <MapPin size={14} aria-hidden="true" />
                    Cómo llegar
                    <span className="sr-only">a {sucursal.sucursal} (se abre en otra pestaña)</span>
                  </a>
                </li>
              );
            })}
          </ul>
          <ul className="mt-5 space-y-2 text-[14px]">
            {llamada && (
              <li>
                <a href={llamada.tel} className={`inline-flex items-center gap-2 ${ENLACE}`}>
                  <Phone size={15} aria-hidden="true" />
                  <span className="sr-only">Teléfono: </span>
                  {llamada.texto}
                </a>
              </li>
            )}
            {chat && (
              <li>
                <a href={chat.whatsapp} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-2 ${ENLACE}`}>
                  <MessageCircle size={15} aria-hidden="true" />
                  WhatsApp {chat.texto}
                  <span className="sr-only"> (se abre en otra pestaña)</span>
                </a>
              </li>
            )}
            {correo.trim() && (
              <li>
                <a href={`mailto:${correo.trim()}`} className={`inline-flex items-center gap-2 break-all ${ENLACE}`}>
                  <Mail size={15} aria-hidden="true" />
                  {correo.trim()}
                </a>
              </li>
            )}
          </ul>
        </section>
      </div>

      <div className="border-t border-white/10">
        <p className={`${CONTENEDOR} py-5 text-[13px] text-pier-arena`}>
          © {anio} Pier Repostería{ciudad ? ` · ${ciudad}` : ''}
        </p>
      </div>
    </footer>
  );
};

export default PieDePaginaCliente;
