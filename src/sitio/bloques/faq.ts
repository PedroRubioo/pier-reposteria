import type { DefinicionBloque } from '../tipos';
import { grupo, lista, texto, textoLargo } from './comunes';

// Bloque de Preguntas frecuentes (/preguntas-frecuentes). El valor por
// defecto son EXACTAMENTE las 14 preguntas que la página mostraba sin datos
// guardados (FAQ.tsx), en el mismo orden. faq.preguntas lo lee también la app
// Flutter: conserva { categoria, pregunta, respuesta }. El correo del llamado
// final de la página sale de contacto.email.

export interface PreguntaFrecuente {
  /** Agrupa las preguntas en los filtros de la página */
  categoria: string;
  pregunta: string;
  respuesta: string;
}

const preguntas: DefinicionBloque<PreguntaFrecuente[]> = {
  id: 'faq.preguntas',
  etiqueta: 'Preguntas',
  pagina: 'faq',
  esquema: lista(
    'Preguntas',
    grupo('Pregunta', {
      categoria: texto('Categoría', 40, {
        ayuda: 'Las preguntas con la misma categoría se agrupan en un filtro, p. ej. Pedidos o Pagos.',
      }),
      pregunta: texto('Pregunta', 200),
      respuesta: textoLargo('Respuesta', 1500, { renglones: 5 }),
    }),
    { min: 1, max: 40, nombreElemento: 'pregunta', campoTitulo: 'pregunta' },
  ),
  defecto: [
    {
      categoria: 'Pedidos',
      pregunta: '¿Ofrecen servicio de entrega a domicilio?',
      respuesta:
        'Sí. Al hacer tu pedido en la web o en la app eliges recogerlo en la sucursal seleccionada en Huejutla de Reyes o recibirlo a domicilio dentro de las zonas de cobertura, con el costo de envío que se muestra antes de confirmar.',
    },
    {
      categoria: 'Pedidos',
      pregunta: '¿Puedo cancelar mi pedido después de pagarlo?',
      respuesta:
        'Puedes solicitar la cancelación de un pedido únicamente ANTES de que el producto comience a ser elaborado. Si el proceso de producción ya inició, no será posible cancelar. Tampoco generamos cargos si la cancelación es por falta de insumos de nuestra parte.',
    },
    {
      categoria: 'Pedidos',
      pregunta: '¿Con cuánto tiempo de anticipación debo pedir?',
      respuesta:
        'Para garantizar la disponibilidad y frescura, recomendamos realizar tus pedidos con anticipación. Recuerda que nuestros productos son artesanales y elaborados el mismo día para asegurar su calidad.',
    },
    {
      categoria: 'Devoluciones',
      pregunta: '¿Cuál es su política de devoluciones?',
      respuesta:
        'Las devoluciones aplican únicamente el mismo día de la compra. Es requisito indispensable presentar al menos la mitad (50%) del producto en buenas condiciones para validar la incidencia.',
    },
    {
      categoria: 'Devoluciones',
      pregunta: '¿Cuánto tardan en realizar un reembolso?',
      respuesta:
        'Si tu devolución es aprobada, el reembolso se gestionará en un máximo de 3 horas hábiles posteriores a la validación de la compra. El costo es absorbido por nosotros si se cumplen las condiciones.',
    },
    {
      categoria: 'Devoluciones',
      pregunta: '¿Qué cubren sus garantías?',
      respuesta:
        'Garantizamos la frescura y calidad el día de la compra. Sin embargo, la garantía NO cubre daños ocasionados por mal manejo, almacenamiento inadecuado (falta de refrigeración) o transporte realizado por el cliente.',
    },
    {
      categoria: 'Seguridad',
      pregunta: '¿Es seguro ingresar mis datos en su sitio?',
      respuesta:
        'Sí. Implementamos medidas de seguridad como cifrado de datos en tránsito (TLS/SSL) y servidores seguros para proteger tu información. Cumplimos con los estándares de seguridad para prevenir accesos no autorizados.',
    },
    {
      categoria: 'Seguridad',
      pregunta: '¿Guardan los datos de mi tarjeta de crédito?',
      respuesta:
        'No. Pastelería Pier NO recopila ni almacena datos financieros sensibles como números de tarjeta, CVV o cuentas bancarias. Todas las transacciones se procesan a través de plataformas de pago externas y seguras.',
    },
    {
      categoria: 'Pagos',
      pregunta: '¿Qué métodos de pago aceptan?',
      respuesta:
        'Aceptamos pagos en efectivo directamente en sucursal y pagos electrónicos mediante tarjeta de crédito o débito (principalmente Santander) a través de nuestra plataforma.',
    },
    {
      categoria: 'Privacidad',
      pregunta: '¿Qué hacen con mis datos personales?',
      respuesta:
        'Tus datos (nombre, teléfono, correo) se usan principalmente para gestionar tus pedidos y comunicarnos contigo. Solo enviamos publicidad si nos das tu consentimiento expreso. Cumplimos estrictamente con la LFPDPPP.',
    },
    {
      categoria: 'Privacidad',
      pregunta: '¿Cómo puedo ejercer mis derechos ARCO?',
      respuesta:
        'Puedes Acceder, Rectificar, Cancelar u Oponerse al tratamiento de tus datos enviando una solicitud a pierreposteria@gmail.com o llamando al 789 896 5413. Responderemos en un plazo máximo de 20 días hábiles.',
    },
    {
      categoria: 'Privacidad',
      pregunta: '¿Por cuánto tiempo guardan mi información?',
      respuesta:
        'Conservamos tus datos personales por un periodo máximo de 5 años a partir de tu última interacción con nosotros, salvo que la ley disponga lo contrario.',
    },
    {
      categoria: 'Legal',
      pregunta: '¿Dónde puedo presentar una queja legal?',
      respuesta:
        'Si consideras que tus derechos como consumidor han sido vulnerados, puedes acudir a la PROFECO. Para temas de datos personales, la autoridad competente es el INAI. Nos regimos por las leyes de Huejutla de Reyes, Hidalgo.',
    },
    {
      categoria: 'Sucursales',
      pregunta: '¿Dónde están ubicados?',
      respuesta:
        'Nuestra matriz se encuentra en Calle Allende, Colonia Tahuizán, Huejutla de Reyes, Hidalgo, C.P. 43000. Contamos con atención para recolección de pedidos en nuestros horarios habituales.',
    },
  ],
};

export const BLOQUES_FAQ = {
  'faq.preguntas': preguntas,
} as const;
