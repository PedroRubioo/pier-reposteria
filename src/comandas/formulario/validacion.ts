// Validación del formulario en el navegador, equivalente al §4.5 del
// diseño: mismos límites y mismas reglas que el backend, con un mensaje
// claro por campo para mostrarlo junto a él. El backend vuelve a validar
// todo; esto solo evita ida y vuelta y señala el campo exacto.
//
// Las claves de error coinciden con los id de los controles (sin el
// prefijo 'campo-'), en el orden en que aparecen en pantalla: así el
// primer error es también el primer campo a revisar.

import type { Ajustes, DetalleComanda, Opcion, ProductoCatalogo, TipoOpcion } from '../tipos';
import { moneda } from '../utilidades';
import { diasEntre, esFechaValida, esHoraValida } from './fechas';
import { digitosTelefono, formatoPct, mismoTexto, plural } from './formato';
import { COLORES_MESA, LIMITES, OPCIONES_PASTEL, calcularTotales, leerCentavos, leerEntero, limpiarTexto } from './modelo';
import type { FormComanda, PastelForm, ProductoForm, ValoresPrevios } from './modelo';

export type Errores = Record<string, string>;

export interface ContextoValidacion {
  /** 'YYYY-MM-DD' de hoy en Huejutla */
  hoy: string;
  opciones: Record<TipoOpcion, Opcion[]>;
  productos: ReadonlyMap<number, ProductoCatalogo>;
  ajustes: Ajustes;
  /** Al editar: la fecha con la que llegó la comanda (se puede conservar aunque ya pasó) */
  fechaOriginal: string | null;
  /**
   * Al editar: las opciones que tenía el pastel guardado en cada posición
   * (null si ahí había un producto). Como en el backend, un valor ya
   * desactivado solo se conserva si el pastel sigue en la misma posición.
   */
  previosPorPosicion: ReadonlyArray<ValoresPrevios | null>;
}

/** Tope del subtotal en centavos (el mismo del backend) */
const MAX_SUBTOTAL = 9_999_999_999;

/** Opciones de cada posición de la comanda guardada, para el contexto de validación */
export const previosDeDetalle = (detalle: DetalleComanda | null): Array<ValoresPrevios | null> =>
  detalle
    ? [...detalle.items]
        .sort((a, b) => a.orden - b.orden)
        .map((it) => (it.tipo === 'pastel' ? { sabor: it.sabor, tamano: it.tamano, forma: it.forma, decoracion: it.decoracion } : null))
    : [];

/** Caracteres de control, salvo salto de línea y tabulador */
const CONTROL = /[^\P{Cc}\n\t]/u;

const MENSAJES_OPCION: Record<TipoOpcion, { elige: string; yaNo: string; moverlo: string }> = {
  sabor: {
    elige: 'Elige el sabor',
    yaNo: 'Ese sabor ya no se ofrece; elige otro',
    moverlo: 'Ese sabor ya no se ofrece: para conservarlo, regresa este pastel a su lugar original o elige otro',
  },
  tamano: {
    elige: 'Elige el tamaño',
    yaNo: 'Ese tamaño ya no se ofrece; elige otro',
    moverlo: 'Ese tamaño ya no se ofrece: para conservarlo, regresa este pastel a su lugar original o elige otro',
  },
  forma: {
    elige: 'Elige la forma',
    yaNo: 'Esa forma ya no se ofrece; elige otra',
    moverlo: 'Esa forma ya no se ofrece: para conservarla, regresa este pastel a su lugar original o elige otra',
  },
  decoracion: {
    elige: 'Elige la decoración',
    yaNo: 'Esa decoración ya no se ofrece; elige otra',
    moverlo: 'Esa decoración ya no se ofrece: para conservarla, regresa este pastel a su lugar original o elige otra',
  },
};

/** Revisa caracteres invisibles y largo máximo de un texto */
function revisarTexto(texto: string, maximo: number): string | null {
  const t = limpiarTexto(texto);
  if (CONTROL.test(t)) return 'Tiene caracteres especiales que no se pueden guardar; vuelve a escribirlo';
  if (t.length > maximo) {
    return `Máximo ${maximo.toLocaleString('es-MX')} caracteres (llevas ${t.length.toLocaleString('es-MX')})`;
  }
  return null;
}

function revisarPastel(
  r: PastelForm,
  posicion: number,
  ctx: ContextoValidacion,
  poner: (clave: string, mensaje: string | null) => void,
) {
  const k = (campo: string) => `${r.clave}.${campo}`;
  const previoPosicion = ctx.previosPorPosicion[posicion] ?? null;

  for (const tipo of OPCIONES_PASTEL) {
    const valor = r[tipo].trim();
    if (valor === '') {
      poner(k(tipo), MENSAJES_OPCION[tipo].elige);
      continue;
    }
    if (ctx.opciones[tipo].some((o) => mismoTexto(o.nombre, valor))) continue;
    // Al editar se acepta conservar un valor ya desactivado que el pastel de esa posición tenía
    if (previoPosicion !== null && mismoTexto(previoPosicion[tipo], valor)) continue;
    const eraSuyo = r.previos !== null && mismoTexto(r.previos[tipo], valor);
    poner(k(tipo), eraSuyo ? MENSAJES_OPCION[tipo].moverlo : MENSAJES_OPCION[tipo].yaNo);
  }

  const pisos = leerEntero(r.num_pisos);
  if (pisos === null || pisos < 1 || pisos > LIMITES.pisos) poner(k('num_pisos'), 'Elige de 1 a 6 pisos');

  poner(k('color_fondo'), revisarTexto(r.color_fondo, LIMITES.colorFondo));
  poner(k('leyenda'), revisarTexto(r.leyenda, LIMITES.leyenda));
  poner(k('descripcion'), revisarTexto(r.descripcion, LIMITES.descripcion));
  poner(k('insumos'), revisarTexto(r.insumos, LIMITES.insumos));

  const cantidad = leerEntero(r.cantidad);
  if (cantidad === null || cantidad < 1 || cantidad > LIMITES.pastelesPorRenglon) {
    poner(k('cantidad'), 'La cantidad va de 1 a 20 pasteles');
  }

  const precio = leerCentavos(r.precio_unitario);
  if (precio === null) poner(k('precio_unitario'), 'Escribe el precio del pastel');
  else if (Number.isNaN(precio)) poner(k('precio_unitario'), 'Escribe un precio válido, por ejemplo 450 o 450.50');
  else if (precio > LIMITES.precioPastel * 100) poner(k('precio_unitario'), 'El precio no puede pasar de $100,000');
}

function revisarProducto(r: ProductoForm, ctx: ContextoValidacion, poner: (clave: string, mensaje: string | null) => void) {
  const k = (campo: string) => `${r.clave}.${campo}`;
  const producto = ctx.productos.get(r.producto_id);

  if (r.producto_id <= 0) {
    poner(k('producto'), 'Este producto se borró del sistema; quítalo para poder guardar');
  } else if (!producto && !r.guardado) {
    poner(k('producto'), 'Este producto ya no está disponible; quítalo de la comanda');
  }

  if (r.tamano_catalogo === 'grande' && producto && producto.precio_grande === null) {
    poner(k('tamano_catalogo'), 'Este producto solo se vende en tamaño chico');
  }

  const cantidad = leerEntero(r.cantidad);
  if (cantidad === null || cantidad < 1 || cantidad > LIMITES.piezasPorRenglon) {
    poner(k('cantidad'), 'La cantidad va de 1 a 999 piezas');
  }

  poner(k('indicaciones'), revisarTexto(r.indicaciones, LIMITES.indicaciones));
}

/** Errores por campo (vacío si todo está bien) */
export function validarComanda(form: FormComanda, ctx: ContextoValidacion): Errores {
  const errores: Errores = {};
  const poner = (clave: string, mensaje: string | null) => {
    if (mensaje && !(clave in errores)) errores[clave] = mensaje;
  };

  // Cliente
  const nombre = limpiarTexto(form.cliente_nombre);
  if (nombre === '') poner('cliente_nombre', 'Escribe el nombre del cliente');
  else if (nombre.length < LIMITES.nombreMin) poner('cliente_nombre', 'El nombre debe tener al menos 2 letras');
  else poner('cliente_nombre', revisarTexto(nombre, LIMITES.nombre));

  const telefono = digitosTelefono(form.cliente_telefono.trim());
  if (telefono === '') poner('cliente_telefono', 'Escribe el teléfono del cliente');
  else if (!/^\d+$/.test(telefono)) poner('cliente_telefono', 'Usa solo números (puedes separarlos con espacios o guiones)');
  else if (telefono.length !== 10) poner('cliente_telefono', `El teléfono debe tener 10 dígitos (llevas ${telefono.length})`);

  // Entrega
  if (form.fecha_entrega === '') {
    poner('fecha_entrega', 'Elige la fecha de entrega');
  } else if (!esFechaValida(form.fecha_entrega)) {
    poner('fecha_entrega', 'Esa fecha no es válida');
  } else {
    const dias = diasEntre(ctx.hoy, form.fecha_entrega) ?? 0;
    const conservaFecha = ctx.fechaOriginal !== null && form.fecha_entrega === ctx.fechaOriginal;
    if (dias < 0 && !conservaFecha) poner('fecha_entrega', 'Esa fecha ya pasó; elige hoy o una fecha posterior');
    else if (dias > LIMITES.diasAdelante) poner('fecha_entrega', 'La entrega no puede ser a más de 400 días');
  }

  const hora = form.hora_entrega.slice(0, 5);
  if (hora === '') poner('hora_entrega', 'Elige la hora de entrega');
  else if (!esHoraValida(hora)) poner('hora_entrega', 'Esa hora no es válida');

  // Productos
  if (form.renglones.length === 0) {
    poner('renglones', 'Agrega al menos un pastel o un producto');
  } else if (form.renglones.length > LIMITES.renglones) {
    poner('renglones', `Una comanda admite hasta 30 renglones (llevas ${form.renglones.length}); divide el pedido en dos comandas`);
  }
  form.renglones.forEach((r, posicion) => {
    if (r.tipo === 'pastel') revisarPastel(r, posicion, ctx, poner);
    else revisarProducto(r, ctx, poner);
  });

  const pct = ctx.ajustes.anticipo_minimo_pct;
  const totales = calcularTotales(form, ctx.productos, pct);
  if (totales.subtotal > MAX_SUBTOTAL) {
    poner('renglones', `El subtotal supera el máximo permitido (${moneda(MAX_SUBTOTAL / 100)}); revisa las cantidades`);
  }

  // Mesa de postres
  for (const campo of COLORES_MESA) poner(campo, revisarTexto(form[campo], LIMITES.colorMesa));

  // Imágenes
  if (form.imagenes.length > LIMITES.imagenes) {
    poner('imagenes', `Máximo 10 imágenes; quita ${plural(form.imagenes.length - LIMITES.imagenes, 'imagen', 'imágenes')}`);
  }

  // Cobro
  const descuento = leerCentavos(form.descuento);
  if (descuento !== null && Number.isNaN(descuento)) {
    poner('descuento', 'Escribe un descuento válido, por ejemplo 50 o 50.00');
  } else if (descuento !== null && descuento > totales.subtotal) {
    poner('descuento', `El descuento no puede ser mayor que el subtotal (${moneda(totales.subtotal / 100)})`);
  }

  const anticipo = leerCentavos(form.anticipo);
  if (anticipo !== null && Number.isNaN(anticipo)) {
    poner('anticipo', 'Escribe un anticipo válido, por ejemplo 200 o 200.50');
  } else if ((anticipo ?? 0) < totales.minimo) {
    poner('anticipo', `El anticipo mínimo es ${moneda(totales.minimo / 100)} (${formatoPct(pct)} % del total)`);
  } else if ((anticipo ?? 0) > totales.total) {
    poner('anticipo', `El anticipo no puede ser mayor que el total (${moneda(totales.total / 100)})`);
  }

  // Notas
  poner('notas', revisarTexto(form.notas, LIMITES.notas));

  return errores;
}
