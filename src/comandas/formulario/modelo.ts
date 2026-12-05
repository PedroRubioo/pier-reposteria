// Modelo del formulario de comandas (alta y edición).
//
// En pantalla todo se edita como texto, tal cual lo escribe la persona, y
// solo al guardar se convierte a ComandaEntrada (§4.5 del diseño). Los
// montos se calculan en centavos enteros para que el total en vivo
// coincida al centavo con el que calcula el servidor.

import type { ComandaEntrada, DetalleComanda, ItemEntrada, ProductoCatalogo, TipoOpcion } from '../tipos';
import { aNumero } from '../utilidades';
import { digitosTelefono } from './formato';

// ── Límites del §4.5 (los mismos que valida el backend) ──

export const LIMITES = {
  nombreMin: 2,
  nombre: 120,
  notas: 1000,
  colorMesa: 80,
  colorFondo: 120,
  leyenda: 200,
  descripcion: 2000,
  insumos: 500,
  indicaciones: 500,
  renglones: 30,
  imagenes: 10,
  diasAdelante: 400,
  pastelesPorRenglon: 20,
  piezasPorRenglon: 999,
  pisos: 6,
  precioPastel: 100_000,
} as const;

/** Opciones del catálogo que se eligen en un pastel, en el orden del formulario */
export const OPCIONES_PASTEL: readonly TipoOpcion[] = ['sabor', 'tamano', 'forma', 'decoracion'];

export const CAMPOS_GENERALES = [
  'cliente_nombre',
  'cliente_telefono',
  'fecha_entrega',
  'hora_entrega',
  'notas',
  'mesa_color_capacillos',
  'mesa_color_betun',
  'mesa_color_grageas',
  'descuento',
  'anticipo',
] as const;
export type CampoGeneral = (typeof CAMPOS_GENERALES)[number];

export const COLORES_MESA = ['mesa_color_capacillos', 'mesa_color_betun', 'mesa_color_grageas'] as const;

export const CAMPOS_PASTEL = [
  'cantidad',
  'sabor',
  'tamano',
  'forma',
  'num_pisos',
  'decoracion',
  'color_fondo',
  'leyenda',
  'descripcion',
  'insumos',
  'precio_unitario',
] as const;
export type CampoPastel = (typeof CAMPOS_PASTEL)[number];

export type ValoresPrevios = Record<TipoOpcion, string>;

export interface PastelForm extends Record<CampoPastel, string> {
  clave: string;
  tipo: 'pastel';
  /** Al editar: los valores con los que llegó el renglón (pueden ser opciones ya desactivadas) */
  previos: ValoresPrevios | null;
}

export interface GuardadoProducto {
  nombre: string;
  categoria: string | null;
  tipo_producto: string | null;
  imagen_url: string | null;
  tamano_catalogo: 'chico' | 'grande';
  /** null si no llegó: solo quien cobra recibe montos */
  precio_unitario: string | null;
}

export interface ProductoForm {
  clave: string;
  tipo: 'producto';
  /** 0 si el producto se borró del sistema */
  producto_id: number;
  tamano_catalogo: 'chico' | 'grande';
  cantidad: string;
  indicaciones: string;
  /** Al editar: cómo quedó guardado, por si el producto ya salió del catálogo */
  guardado: GuardadoProducto | null;
}

export type CambiosProducto = Partial<Pick<ProductoForm, 'cantidad' | 'indicaciones' | 'tamano_catalogo'>>;

export type RenglonForm = PastelForm | ProductoForm;

export interface ImagenForm {
  url: string;
  public_id: string;
}

export interface FormComanda extends Record<CampoGeneral, string> {
  renglones: RenglonForm[];
  imagenes: ImagenForm[];
}

// ── Creación ──

let consecutivo = 0;

/** Llave estable de un renglón para React (no depende de crypto.randomUUID, que exige HTTPS) */
export function nuevaClave(): string {
  consecutivo += 1;
  return `r${Date.now().toString(36)}${consecutivo.toString(36)}`;
}

export const formVacio = (): FormComanda => ({
  cliente_nombre: '',
  cliente_telefono: '',
  fecha_entrega: '',
  hora_entrega: '',
  notas: '',
  mesa_color_capacillos: '',
  mesa_color_betun: '',
  mesa_color_grageas: '',
  descuento: '',
  anticipo: '',
  renglones: [],
  imagenes: [],
});

export const nuevoPastel = (): PastelForm => ({
  clave: nuevaClave(),
  tipo: 'pastel',
  cantidad: '1',
  sabor: '',
  tamano: '',
  forma: '',
  num_pisos: '1',
  decoracion: '',
  color_fondo: '',
  leyenda: '',
  descripcion: '',
  insumos: '',
  precio_unitario: '',
  previos: null,
});

export const nuevoProducto = (producto: ProductoCatalogo): ProductoForm => ({
  clave: nuevaClave(),
  tipo: 'producto',
  producto_id: producto.id,
  tamano_catalogo: 'chico',
  cantidad: '1',
  indicaciones: '',
  guardado: null,
});

// ── Lectura de lo escrito ──

/** Normaliza los saltos de línea y quita espacios de los extremos */
export const limpiarTexto = (texto: string): string => texto.replace(/\r\n?/g, '\n').trim();

const opcional = (texto: string): string | null => {
  const t = limpiarTexto(texto);
  return t === '' ? null : t;
};

/** Entero positivo escrito por la persona, o null */
export const leerEntero = (texto: string): number | null => {
  const t = texto.trim();
  return /^\d{1,6}$/.test(t) ? Number(t) : null;
};

/**
 * Monto escrito por la persona en centavos. '' → null; formato inválido → NaN.
 * La coma solo vale como separador de miles ('1,250.50'): '450,50' se
 * rechaza en lugar de leerse como $45,050.
 */
export function leerCentavos(texto: string): number | null {
  const limpio = texto.replace(/[\s$]/g, '');
  if (limpio === '') return null;
  const m = /^(\d{1,3}(?:,\d{3}){1,2}|\d{0,9})(?:\.(\d{0,2}))?$/.exec(limpio);
  const enteros = (m?.[1] ?? '').replace(/,/g, '');
  const decimales = m?.[2] ?? '';
  if (!m || (enteros === '' && decimales === '')) return Number.NaN;
  return Number(enteros || '0') * 100 + Number(decimales.padEnd(2, '0'));
}

const centavosSeguros = (texto: string): number => {
  const c = leerCentavos(texto);
  return c === null || Number.isNaN(c) ? 0 : c;
};

/** NUMERIC del backend ('450.00') en centavos */
export const centavosDe = (valor: string | number): number => Math.round(aNumero(valor) * 100);

/** Centavos como texto editable: '450.00' */
export const textoMonto = (centavos: number): string => (centavos / 100).toFixed(2);

/** Monto del backend como texto editable; vacío si no llegó (nunca un cero inventado) */
const textoMontoDe = (valor: string | null): string => (valor === null ? '' : textoMonto(centavosDe(valor)));

/** Anticipo mínimo en centavos: pct del total redondeado hacia arriba al centavo */
export const anticipoMinimo = (totalCentavos: number, pct: number): number =>
  Math.max(0, Math.ceil(Number(((totalCentavos * pct) / 100).toFixed(6))));

// ── Precios y totales ──

/** Precio por pieza de un producto (centavos): el del catálogo, o el guardado si ya salió del catálogo */
export function precioProducto(renglon: ProductoForm, producto: ProductoCatalogo | undefined): number | null {
  if (producto) {
    const precio = renglon.tamano_catalogo === 'grande' ? producto.precio_grande : producto.precio_chico;
    return precio === null ? null : centavosDe(precio);
  }
  return renglon.guardado && renglon.guardado.precio_unitario !== null
    ? centavosDe(renglon.guardado.precio_unitario)
    : null;
}

export function precioUnitario(renglon: RenglonForm, productos: ReadonlyMap<number, ProductoCatalogo>): number | null {
  if (renglon.tipo === 'producto') return precioProducto(renglon, productos.get(renglon.producto_id));
  const c = leerCentavos(renglon.precio_unitario);
  return c === null || Number.isNaN(c) ? null : c;
}

export function subtotalRenglon(renglon: RenglonForm, productos: ReadonlyMap<number, ProductoCatalogo>): number | null {
  const precio = precioUnitario(renglon, productos);
  const cantidad = leerEntero(renglon.cantidad);
  return precio === null || cantidad === null ? null : precio * cantidad;
}

/** Todo en centavos */
export interface Totales {
  subtotal: number;
  descuento: number;
  total: number;
  minimo: number;
  anticipo: number;
  saldo: number;
}

export function calcularTotales(form: FormComanda, productos: ReadonlyMap<number, ProductoCatalogo>, pct: number): Totales {
  const subtotal = form.renglones.reduce((suma, r) => suma + (subtotalRenglon(r, productos) ?? 0), 0);
  const descuento = centavosSeguros(form.descuento);
  const total = Math.max(0, subtotal - descuento);
  const anticipo = centavosSeguros(form.anticipo);
  return {
    subtotal,
    descuento,
    total,
    minimo: anticipoMinimo(total, pct),
    anticipo,
    saldo: Math.max(0, total - anticipo),
  };
}

export const piezasTotales = (form: FormComanda): number =>
  form.renglones.reduce((suma, r) => suma + (leerEntero(r.cantidad) ?? 0), 0);

// ── Conversiones ──

/** public_id de Cloudinary a partir de la URL (para imágenes viejas que no lo traigan) */
export function publicIdDesdeUrl(url: string): string {
  const inicio = url.indexOf('pier-reposteria/comandas/');
  if (inicio < 0) return '';
  return url.slice(inicio).split(/[?#]/)[0].replace(/\.[a-z0-9]+$/i, '');
}

/** El detalle de una comanda como formulario editable */
export function formDesdeDetalle(d: DetalleComanda): FormComanda {
  const descuento = d.descuento === null ? 0 : centavosDe(d.descuento);
  return {
    cliente_nombre: d.cliente_nombre,
    cliente_telefono: d.cliente_telefono,
    fecha_entrega: d.fecha_entrega.slice(0, 10),
    hora_entrega: d.hora_entrega.slice(0, 5),
    notas: d.notas ?? '',
    mesa_color_capacillos: d.mesa_color_capacillos ?? '',
    mesa_color_betun: d.mesa_color_betun ?? '',
    mesa_color_grageas: d.mesa_color_grageas ?? '',
    descuento: descuento > 0 ? textoMonto(descuento) : '',
    anticipo: textoMontoDe(d.anticipo),
    renglones: [...d.items]
      .sort((a, b) => a.orden - b.orden)
      .map((item): RenglonForm =>
        item.tipo === 'pastel'
          ? {
              clave: nuevaClave(),
              tipo: 'pastel',
              cantidad: String(item.cantidad),
              sabor: item.sabor,
              tamano: item.tamano,
              forma: item.forma,
              num_pisos: String(item.num_pisos),
              decoracion: item.decoracion,
              color_fondo: item.color_fondo ?? '',
              leyenda: item.leyenda ?? '',
              descripcion: item.descripcion ?? '',
              insumos: item.insumos ?? '',
              precio_unitario: textoMontoDe(item.precio_unitario),
              previos: { sabor: item.sabor, tamano: item.tamano, forma: item.forma, decoracion: item.decoracion },
            }
          : {
              clave: nuevaClave(),
              tipo: 'producto',
              producto_id: item.producto_id ?? 0,
              tamano_catalogo: item.tamano_catalogo,
              cantidad: String(item.cantidad),
              indicaciones: item.indicaciones ?? '',
              guardado: {
                nombre: item.nombre,
                categoria: item.categoria,
                tipo_producto: item.tipo_producto ?? null,
                imagen_url: item.imagen_url,
                tamano_catalogo: item.tamano_catalogo,
                precio_unitario: item.precio_unitario,
              },
            },
      ),
    imagenes: [...d.imagenes]
      .sort((a, b) => a.orden - b.orden)
      .map((img) => ({ url: img.url, public_id: img.public_id ?? publicIdDesdeUrl(img.url) })),
  };
}

/** Lo que se manda al backend (POST y PUT) */
export function entradaDesdeForm(form: FormComanda): ComandaEntrada {
  return {
    cliente_nombre: limpiarTexto(form.cliente_nombre),
    cliente_telefono: digitosTelefono(form.cliente_telefono),
    fecha_entrega: form.fecha_entrega,
    hora_entrega: form.hora_entrega.slice(0, 5),
    notas: opcional(form.notas),
    mesa_color_capacillos: opcional(form.mesa_color_capacillos),
    mesa_color_betun: opcional(form.mesa_color_betun),
    mesa_color_grageas: opcional(form.mesa_color_grageas),
    descuento: centavosSeguros(form.descuento) / 100,
    anticipo: centavosSeguros(form.anticipo) / 100,
    items: form.renglones.map(
      (r): ItemEntrada =>
        r.tipo === 'pastel'
          ? {
              tipo: 'pastel',
              cantidad: leerEntero(r.cantidad) ?? 0,
              sabor: limpiarTexto(r.sabor),
              tamano: limpiarTexto(r.tamano),
              forma: limpiarTexto(r.forma),
              num_pisos: leerEntero(r.num_pisos) ?? 0,
              decoracion: limpiarTexto(r.decoracion),
              color_fondo: opcional(r.color_fondo),
              leyenda: opcional(r.leyenda),
              descripcion: opcional(r.descripcion),
              insumos: opcional(r.insumos),
              precio_unitario: centavosSeguros(r.precio_unitario) / 100,
            }
          : {
              tipo: 'producto',
              producto_id: r.producto_id,
              tamano_catalogo: r.tamano_catalogo,
              cantidad: leerEntero(r.cantidad) ?? 0,
              indicaciones: opcional(r.indicaciones),
            },
    ),
    imagenes: form.imagenes.map(({ url, public_id }) => ({ url, public_id })),
  };
}

export const formTieneDatos = (form: FormComanda): boolean =>
  CAMPOS_GENERALES.some((c) => form[c].trim() !== '') || form.renglones.length > 0 || form.imagenes.length > 0;

// ── Borrador del alta (sessionStorage) ──
//
// Sobrevive a recargar la pestaña (p. ej. al aceptar una versión nueva de
// la app) para no perder una captura a medias. Todo con try/catch: en modo
// privado o con el almacenamiento bloqueado simplemente no hay borrador.

const CLAVE_BORRADOR = 'pier_comanda_borrador';
const VERSION_BORRADOR = 1;

export interface Borrador {
  form: FormComanda;
  guardado_en: string;
}

const esObjeto = (valor: unknown): valor is Record<string, unknown> =>
  typeof valor === 'object' && valor !== null && !Array.isArray(valor);

/** Los campos de texto pedidos, o null si falta alguno o no es texto */
function textos<K extends string>(origen: Record<string, unknown>, campos: readonly K[]): Record<K, string> | null {
  const salida = {} as Record<K, string>;
  for (const campo of campos) {
    const valor = origen[campo];
    if (typeof valor !== 'string') return null;
    salida[campo] = valor;
  }
  return salida;
}

function leerRenglon(valor: unknown): RenglonForm | null {
  if (!esObjeto(valor) || typeof valor.clave !== 'string') return null;
  if (valor.tipo === 'pastel') {
    const campos = textos(valor, CAMPOS_PASTEL);
    return campos ? { ...campos, clave: valor.clave, tipo: 'pastel', previos: null } : null;
  }
  if (valor.tipo === 'producto') {
    const campos = textos(valor, ['cantidad', 'indicaciones'] as const);
    const tamano = valor.tamano_catalogo;
    const id = valor.producto_id;
    if (!campos || (tamano !== 'chico' && tamano !== 'grande') || typeof id !== 'number' || !Number.isInteger(id)) return null;
    return { ...campos, clave: valor.clave, tipo: 'producto', producto_id: id, tamano_catalogo: tamano, guardado: null };
  }
  return null;
}

function leerImagen(valor: unknown): ImagenForm | null {
  if (!esObjeto(valor) || typeof valor.url !== 'string' || typeof valor.public_id !== 'string') return null;
  return { url: valor.url, public_id: valor.public_id };
}

function leerForm(valor: unknown): FormComanda | null {
  if (!esObjeto(valor) || !Array.isArray(valor.renglones) || !Array.isArray(valor.imagenes)) return null;
  const campos = textos(valor, CAMPOS_GENERALES);
  if (!campos) return null;
  return {
    ...campos,
    renglones: valor.renglones.map(leerRenglon).filter((r): r is RenglonForm => r !== null),
    imagenes: valor.imagenes.map(leerImagen).filter((i): i is ImagenForm => i !== null),
  };
}

export function leerBorrador(): Borrador | null {
  try {
    const crudo = sessionStorage.getItem(CLAVE_BORRADOR);
    if (!crudo) return null;
    const datos: unknown = JSON.parse(crudo);
    if (!esObjeto(datos) || datos.version !== VERSION_BORRADOR || typeof datos.guardado_en !== 'string') return null;
    const form = leerForm(datos.form);
    return form && formTieneDatos(form) ? { form, guardado_en: datos.guardado_en } : null;
  } catch {
    return null;
  }
}

/** Guarda el borrador y devuelve cuándo, o null si el navegador no lo permitió */
export function guardarBorrador(form: FormComanda): string | null {
  try {
    const guardado_en = new Date().toISOString();
    sessionStorage.setItem(CLAVE_BORRADOR, JSON.stringify({ version: VERSION_BORRADOR, guardado_en, form }));
    return guardado_en;
  } catch {
    return null;
  }
}

export function borrarBorrador(): void {
  try {
    sessionStorage.removeItem(CLAVE_BORRADOR);
  } catch {
    // sin almacenamiento disponible: no hay nada que borrar
  }
}
