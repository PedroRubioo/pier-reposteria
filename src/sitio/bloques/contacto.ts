import type { DefinicionBloque } from '../tipos';
import { esUrlMapa } from '../normalizar';
import { grupo, lista, mapa, texto } from './comunes';

// Bloques de Contacto (/contacto). También los usan las tarjetas de
// sucursales de Inicio, el pie de todas las páginas, el pie de Legales y el
// correo del llamado final de Preguntas frecuentes. La app Flutter los lee
// (GET /api/configuracion/contacto): conservan sus nombres de campo y las
// sucursales solo ganan `direccion` y `mapa`, opcionales.
//
// Valores por defecto: los que mostraba el pie de página sin datos guardados
// (PieDePaginaPublico.tsx), que son los reales del negocio y los mismos que
// FAQ y Legales tenían escritos a mano. Contacto.tsx traía un teléfono y un
// correo de relleno (771 123 4567, contacto@pierreposteria.com) que no se
// conservan. Las sucursales son las de siempre (iguales en las tres páginas).

/**
 * Los dos mapas que la página Contacto tenía fijos, por POSICIÓN: mientras
 * ninguna sucursal tenga mapa propio, la 1 y la 2 usan estos (con su título
 * de siempre). Ver conMapasActuales.
 */
export const MAPAS_ACTUALES = [
  {
    titulo: 'Pier Repostería — Aviación Civil',
    url: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3697.2!2d-98.4024122!3d21.1508682!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x85d7270022171915%3A0x4ad6703d01740688!2sPier%20Reposter%C3%ADa%20Aviaci%C3%B3n%20Civil!5e0!3m2!1ses!2smx!4v1713200000000!5m2!1ses!2smx',
  },
  {
    titulo: 'Pier Repostería — Sucursal Tahuizan',
    url: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3697.4!2d-98.4255347!3d21.1439676!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x85d72745d0a78adb%3A0x24f30133cf513179!2sPier%20Reposter%C3%ADa!5e0!3m2!1ses!2smx!4v1713200000001!5m2!1ses!2smx',
  },
] as const;

export interface DireccionContacto {
  calle: string;
  ciudad: string;
}

export interface SucursalHorario {
  sucursal: string;
  horario: string;
  descripcion?: string;
  /** Sin dirección propia, la página usa contacto.direccion */
  direccion?: string;
  /** Si ninguna sucursal tiene mapa propio, useBloque pone el de MAPAS_ACTUALES de su posición (si hay) */
  mapa?: string;
}

// Opcionales: vacías, el backend las guarda como '' (la app sigue recibiendo texto)
export interface RedesSociales {
  facebook?: string;
  instagram?: string;
}

/**
 * Los mapas de siempre van por posición solo mientras ninguna sucursal tenga
 * mapa propio (lo de hoy, nunca publicado desde el editor). El formulario
 * arranca con ellos ya puestos (`inicial`), así que al publicar cada mapa se
 * guarda con su sucursal: quitar o mover una no le pasa su mapa a otra.
 */
const conMapasActuales = (sucursales: SucursalHorario[]): SucursalHorario[] => {
  if (sucursales.some((sucursal) => sucursal.mapa && esUrlMapa(sucursal.mapa))) return sucursales;
  return sucursales.map((sucursal, i) => {
    const actual = MAPAS_ACTUALES[i];
    return actual ? { ...sucursal, mapa: actual.url } : sucursal;
  });
};

const AYUDA_TELEFONO = '10 dígitos, sin espacios ni lada internacional, p. ej. 7898965413.';

const telefono: DefinicionBloque<string> = {
  id: 'contacto.telefono',
  etiqueta: 'Teléfono',
  pagina: 'contacto',
  esquema: texto('Teléfono', 10, { formato: 'telefono', ayuda: AYUDA_TELEFONO }),
  defecto: '7898965413',
};

const whatsapp: DefinicionBloque<string> = {
  id: 'contacto.whatsapp',
  etiqueta: 'WhatsApp',
  pagina: 'contacto',
  esquema: texto('WhatsApp', 10, { formato: 'telefono', ayuda: AYUDA_TELEFONO }),
  defecto: '7898965413',
};

const email: DefinicionBloque<string> = {
  id: 'contacto.email',
  etiqueta: 'Correo',
  pagina: 'contacto',
  esquema: texto('Correo', 120, { formato: 'correo' }),
  defecto: 'pierreposteria@gmail.com',
};

const direccion: DefinicionBloque<DireccionContacto> = {
  id: 'contacto.direccion',
  etiqueta: 'Dirección',
  pagina: 'contacto',
  esquema: grupo(
    'Dirección general',
    {
      calle: texto('Calle y colonia', 100),
      ciudad: texto('Ciudad y estado', 60),
    },
    { ayuda: 'Se usa en el pie de página y en cada sucursal que no tenga dirección propia.' },
  ),
  defecto: {
    calle: 'Calle Allende, Col. Tahuizan',
    ciudad: 'Huejutla de Reyes, Hidalgo',
  },
};

const horarios: DefinicionBloque<SucursalHorario[]> = {
  id: 'contacto.horarios',
  etiqueta: 'Sucursales y horarios',
  pagina: 'contacto',
  esquema: lista(
    'Sucursales',
    grupo('Sucursal', {
      sucursal: texto('Nombre', 60),
      horario: texto('Horario', 60, { ayuda: 'Tal como se ve, p. ej. Lun - Dom: 9:00 AM - 8:00 PM' }),
      descripcion: texto('Descripción', 120, { opcional: true }),
      direccion: texto('Dirección', 100, {
        opcional: true,
        ayuda: 'Si queda vacía se usa la dirección general.',
      }),
      mapa: mapa('Mapa de Google', { opcional: true }),
    }),
    {
      min: 1,
      max: 4,
      nombreElemento: 'sucursal',
      campoTitulo: 'sucursal',
      ayuda: 'Las dos primeras aparecen como tarjetas en Inicio y Contacto; todas, en el pie de página.',
    },
  ),
  defecto: [
    { sucursal: 'Sucursal Repostería', horario: 'Lun - Dom: 9:00 AM - 8:00 PM', descripcion: 'Especializada en pasteles' },
    { sucursal: 'Sucursal Cafetería', horario: 'Lun - Dom: 10:00 AM - 9:00 PM', descripcion: 'Café y sodas italianas' },
  ],
  completar: conMapasActuales,
  inicial: conMapasActuales,
};

const redesSociales: DefinicionBloque<RedesSociales> = {
  id: 'contacto.redes_sociales',
  etiqueta: 'Redes sociales',
  pagina: 'contacto',
  esquema: grupo('Redes sociales', {
    facebook: texto('Facebook', 300, {
      formato: 'url',
      opcional: true,
      ayuda: 'Dirección completa de la página, empieza con https://. Vacío = sin ícono.',
    }),
    instagram: texto('Instagram', 300, {
      formato: 'url',
      opcional: true,
      ayuda: 'Dirección completa del perfil, empieza con https://. Vacío = sin ícono.',
    }),
  }),
  defecto: {
    facebook: 'https://facebook.com/Pierreposteria',
    instagram: 'https://instagram.com/pierreposteria',
  },
};

export const BLOQUES_CONTACTO = {
  'contacto.telefono': telefono,
  'contacto.whatsapp': whatsapp,
  'contacto.email': email,
  'contacto.direccion': direccion,
  'contacto.horarios': horarios,
  'contacto.redes_sociales': redesSociales,
} as const;
