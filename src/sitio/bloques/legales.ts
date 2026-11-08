import type { DefinicionBloque } from '../tipos';
import { textoLargo } from './comunes';

// Bloques de Legales (/legales): un texto largo por pestaña. Cada renglón se
// pinta como un párrafo. Los valores por defecto nacieron de los textos que la
// página mostraba sin datos guardados (Legales.tsx); el 8-nov-2026 se
// corrigieron para Google Play (aviso: sin Facebook, con ubicación, fotos,
// reportes de fallos y la baja de la cuenta; términos: sí hay envío a
// domicilio). Lo publicado vive en la base y se cambia en el Editor del sitio.
// "Última actualización" sale de la fecha más reciente de estos tres bloques.
// La app Flutter los lee (GET /api/configuracion/legales): siguen siendo texto.

const AYUDA_LEGAL = 'Cada renglón se muestra como un párrafo; deja un renglón vacío entre apartados.';

/**
 * "Última actualización" mientras ninguno de los tres textos se ha publicado:
 * la fecha de los textos por defecto (la que la página mostraba fija). Al
 * mediodía de Huejutla, para que ninguna zona horaria la cambie de día.
 */
export const FECHA_TEXTOS_LEGALES = '2026-11-08T12:00:00-06:00';

const privacidad: DefinicionBloque<string> = {
  id: 'legales.privacidad',
  etiqueta: 'Aviso de privacidad',
  pagina: 'legales',
  esquema: textoLargo('Aviso de privacidad', 20000, { renglones: 18, ayuda: AYUDA_LEGAL }),
  defecto: `En cumplimiento con la Ley Federal de Protección de Datos Personales en Posesión de los Particulares (LFPDPPP), Pastelería Pier hace de su conocimiento los términos bajo los cuales se tratarán sus datos personales.

1. Responsable del Tratamiento
Pastelería Pier, con domicilio en Calle Allende, Colonia Tahuizan, Huejutla de Reyes, Hidalgo, C.P. 43000.
Contacto: pierreposteria@gmail.com

2. Datos que Recopilamos
- Identificación y contacto: Nombre completo, teléfono, correo electrónico, domicilio.
- Acceso digital: Usuario, contraseñas y datos de registro con su cuenta de Google.
- Transaccionales: Historial de pedidos y confirmaciones de pago.
- Ubicación (opcional): solo para ubicar su dirección de entrega en el mapa, cuando usted lo autoriza.
- Fotografías: su foto de perfil (opcional) y las que sube como evidencia en una solicitud de reembolso o en sus reseñas.
- Reportes de fallos de la app: información técnica del error, que se envía al servicio Sentry sin datos personales.
Importante: Pastelería Pier no recopila ni almacena datos financieros sensibles (números de tarjeta, CVV). Todas las transacciones se realizan mediante pasarelas de pago externas y seguras.

3. Finalidades del Tratamiento
Primarias: Gestión de pedidos y entregas, atención a clientes (quejas/sugerencias), notificaciones sobre el servicio.
Secundarias: Envío de publicidad y promociones, estadísticas internas de uso.

4. Derechos ARCO
Usted tiene derecho a Acceder, Rectificar, Cancelar u Oponerse al tratamiento de sus datos. Para ejercer estos derechos, envíe una solicitud a nuestro correo electrónico.
- Tiempo de respuesta: Máximo 20 días hábiles.
- Requisitos: Identificación oficial vigente y descripción clara de la solicitud.

5. Seguridad y Conservación
Implementamos medidas de seguridad administrativas, técnicas y físicas (cifrado, servidores seguros) para proteger sus datos. La información se conservará por un periodo máximo de 5 años tras su última interacción.

6. Eliminación de su Cuenta
Puede pedir en cualquier momento que eliminemos su cuenta y los datos asociados a ella, desde la app (Más → Mis datos → «Eliminar mi cuenta») o escribiendo a pierreposteria@gmail.com desde el correo de su cuenta. Qué datos se borran, cuáles se conservan y por cuánto tiempo: https://pier-reposteria.vercel.app/eliminar-cuenta`,
};

const terminos: DefinicionBloque<string> = {
  id: 'legales.terminos',
  etiqueta: 'Términos y condiciones',
  pagina: 'legales',
  esquema: textoLargo('Términos y condiciones', 20000, { renglones: 18, ayuda: AYUDA_LEGAL }),
  defecto: `Al utilizar nuestros servicios digitales, usted acepta los siguientes términos, regidos por la Ley Federal de Protección al Consumidor (LFPC) y la Ley de Comercio Electrónico.

1. Proceso de Compra y Pagos
Todos los precios mostrados incluyen impuestos. Aceptamos pagos en efectivo y tarjetas de crédito/débito (principalmente Santander). La transacción se considera confirmada una vez procesado el pago.

Política de Envíos y Entregas
Los pedidos realizados a través de la web o app pueden recogerse en la sucursal seleccionada dentro del horario operativo o enviarse a domicilio dentro de las zonas de cobertura, con el costo de envío que se muestra antes de confirmar el pedido.

2. Devoluciones y Garantías
Condiciones de Devolución: Aplica únicamente el mismo día de la compra. Debe presentarse al menos el 50% del producto. No aplica en productos personalizados o manipulados incorrectamente.
Reembolsos: Se gestionan en un máximo de 3 horas hábiles. Garantía de frescura y calidad válida el día de entrega.

3. Cancelaciones
El cliente puede cancelar su pedido únicamente antes de que inicie su elaboración. Pastelería Pier se reserva el derecho de cancelar pedidos por falta de insumos o errores técnicos en precios (sin cargo para el cliente).

4. Marco Legal y Controversias
Para la interpretación y cumplimiento de estos términos, las partes se someten a las leyes vigentes en México y a los tribunales competentes de Huejutla de Reyes, Hidalgo. Los consumidores pueden acudir a PROFECO si consideran vulnerados sus derechos.`,
};

const reembolsos: DefinicionBloque<string> = {
  id: 'legales.reembolsos',
  etiqueta: 'Política de reembolsos',
  pagina: 'legales',
  esquema: textoLargo('Política de reembolsos', 20000, { renglones: 18, ayuda: AYUDA_LEGAL }),
  defecto: `Política de Reembolsos de Pastelería Pier

Las devoluciones aplican únicamente el mismo día de la compra. Es requisito indispensable presentar al menos la mitad (50%) del producto en buenas condiciones para validar la incidencia.

Si tu devolución es aprobada, el reembolso se gestionará en un máximo de 3 horas hábiles posteriores a la validación de la compra. El costo es absorbido por nosotros si se cumplen las condiciones.

Garantizamos la frescura y calidad el día de la compra. Sin embargo, la garantía NO cubre daños ocasionados por mal manejo, almacenamiento inadecuado (falta de refrigeración) o transporte realizado por el cliente.`,
};

export const BLOQUES_LEGALES = {
  'legales.privacidad': privacidad,
  'legales.terminos': terminos,
  'legales.reembolsos': reembolsos,
} as const;
