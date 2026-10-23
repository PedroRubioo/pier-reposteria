import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, Loader2, Printer, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ErrorComandas, mensajeError, pedir } from './api';
import type { DetalleComanda, ItemComanda, ItemPastel, PermisosComanda, RespuestaDetalle } from './tipos';
import { aNumero, fechaHoraEvento, fechaLarga, horaLegible, moneda, tieneMontos } from './utilidades';
import { conMayuscula, telefonoLegible } from './formulario/formato';

// Hoja imprimible de una comanda (§5.4 "Impresión"), fuera de los layouts.
//
// Blanco y negro a propósito: los colores pier-* cambian por temporada y la
// hoja debe verse igual en cualquier impresora. Tamaño carta. Al abrir se
// lanza el cuadro de impresión una sola vez, cuando ya cargaron los datos
// y las imágenes de referencia (si no, saldrían en blanco). Solo imprime
// quien cobra, que siempre recibe los montos; si no llegaran, la hoja sale
// sin precios ni cobro.

type Estado =
  | { tipo: 'cargando' }
  // reintentable: falló la carga (sin conexión, servidor), no es que la comanda no exista
  | { tipo: 'error'; mensaje: string; reintentable: boolean }
  | { tipo: 'listo'; comanda: DetalleComanda; permisos: PermisosComanda };

const ESTILO_HOJA = `
@page { size: letter; margin: 12mm; }
@media print {
  html, body { background: #fff !important; }
  body .fixed { display: none !important; }
}
`;

/** Si una imagen nunca termina de cargar, se imprime de todos modos */
const ESPERA_MAXIMA_MS = 8000;

const BOTON =
  'inline-flex min-h-[2.75rem] items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors presionable';

/** La página no vive dentro de un área: la base se toma del rol */
const baseDeRol = (rol: string | undefined): string =>
  rol === 'gerencia' ? '/gerencia' : rol === 'direccion_general' ? '/direccion' : '/empleado';

function Bloque({ titulo, children, className = '' }: { titulo: string; children: ReactNode; className?: string }) {
  return (
    <section className={`break-inside-avoid ${className}`}>
      <h2 className="mb-1.5 border-b border-gray-300 pb-1 text-[11px] font-bold uppercase tracking-[0.14em] text-gray-600">{titulo}</h2>
      {children}
    </section>
  );
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">{etiqueta}</dt>
      <dd className="break-words font-medium">{valor}</dd>
    </div>
  );
}

function DetallePastel({ item }: { item: ItemPastel }) {
  return (
    <>
      <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[13px] sm:grid-cols-3 print:grid-cols-3">
        <Dato etiqueta="Sabor" valor={item.sabor} />
        <Dato etiqueta="Tamaño" valor={item.tamano} />
        <Dato etiqueta="Forma" valor={item.forma} />
        <Dato etiqueta="Pisos" valor={String(item.num_pisos)} />
        <Dato etiqueta="Decoración" valor={item.decoracion} />
        {item.color_fondo && <Dato etiqueta="Pared o fondo" valor={item.color_fondo} />}
      </dl>
      {item.leyenda && (
        <p className="mt-2 rounded-md border-2 border-gray-900 px-3 py-2 text-[15px] font-bold">
          <span className="mr-1 text-[10px] font-semibold uppercase tracking-wide text-gray-600">Leyenda:</span>“{item.leyenda}”
        </p>
      )}
      {item.descripcion && (
        <p className="mt-2 text-[13px]">
          <span className="font-semibold">Descripción: </span>
          <span className="whitespace-pre-line">{item.descripcion}</span>
        </p>
      )}
      {item.insumos && (
        <p className="mt-1 text-[13px]">
          <span className="font-semibold">Insumos: </span>
          <span className="whitespace-pre-line">{item.insumos}</span>
        </p>
      )}
    </>
  );
}

function RenglonHoja({ item, numero }: { item: ItemComanda; numero: number }) {
  return (
    <li className="break-inside-avoid py-3">
      <div className="flex items-start justify-between gap-4">
        <p className="font-semibold">
          <span className="tabular-nums">{numero}.</span> {item.cantidad} × {item.nombre}
          {item.tipo === 'producto' && item.tamano_catalogo === 'grande' ? ' (grande)' : ''}
        </p>
        {item.subtotal !== null && (
          <p className="whitespace-nowrap font-semibold tabular-nums">{moneda(item.subtotal)}</p>
        )}
      </div>
      {item.precio_unitario !== null && (
        <p className="text-xs tabular-nums text-gray-600">
          {item.cantidad} × {moneda(item.precio_unitario)}
        </p>
      )}
      {item.tipo === 'pastel' ? (
        <DetallePastel item={item} />
      ) : (
        item.indicaciones && (
          <p className="mt-1 text-[13px]">
            <span className="font-semibold">Indicaciones: </span>
            <span className="whitespace-pre-line">{item.indicaciones}</span>
          </p>
        )
      )}
    </li>
  );
}

/** Avisa cuando la imagen cargó o falló (también si ya estaba en caché al montarse) */
function ImagenHoja({ url, numero, onLista }: { url: string; numero: number; onLista: () => void }) {
  const ref = useRef<HTMLImageElement>(null);
  const onListaRef = useRef(onLista);

  useEffect(() => {
    onListaRef.current = onLista;
  });

  useEffect(() => {
    if (ref.current?.complete) onListaRef.current();
  }, []);

  return (
    <img
      ref={ref}
      src={url}
      alt={`Imagen de referencia ${numero}`}
      onLoad={onLista}
      onError={onLista}
      className="aspect-square w-full rounded border border-gray-300 object-cover grayscale"
    />
  );
}

function FilaCobro({ etiqueta, valor, fuerte = false }: { etiqueta: string; valor: string; fuerte?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-4 ${fuerte ? 'border-t border-gray-900 pt-1 text-base font-bold' : ''}`}>
      <dt>{etiqueta}</dt>
      <dd className="tabular-nums">{valor}</dd>
    </div>
  );
}

function Hoja({ comanda, impresaEn, onImagenLista }: { comanda: DetalleComanda; impresaEn: string; onImagenLista: (id: number) => void }) {
  const items = [...comanda.items].sort((a, b) => a.orden - b.orden);
  const imagenes = [...comanda.imagenes].sort((a, b) => a.orden - b.orden);
  const colores = [
    { etiqueta: 'Capacillos', valor: comanda.mesa_color_capacillos },
    { etiqueta: 'Betún', valor: comanda.mesa_color_betun },
    { etiqueta: 'Grageas', valor: comanda.mesa_color_grageas },
  ].filter((c): c is { etiqueta: string; valor: string } => Boolean(c.valor));

  return (
    <article className="mx-auto w-full max-w-[8.5in] bg-white p-5 text-[14px] leading-relaxed text-gray-900 shadow-xl ring-1 ring-gray-200 sm:p-10 print:max-w-none print:p-0 print:text-[11pt] print:shadow-none print:ring-0">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 border-b-2 border-gray-900 pb-3">
        <h1 className="text-xl font-bold leading-tight sm:text-2xl">
          <span className="font-heading">Pier Repostería</span> <span className="font-normal text-gray-400">·</span> Comanda{' '}
          <span className="tabular-nums">#{comanda.folio}</span>
        </h1>
        <p className="rounded-md border border-gray-900 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide">
          Versión {comanda.version}
        </p>
      </header>
      <p className="mt-2 text-xs text-gray-600">
        Capturada el {fechaHoraEvento(comanda.created_at)} · Sucursal {comanda.sucursal} · Tomó el pedido: {comanda.tomado_por.nombre}
      </p>

      {comanda.estado === 'cancelada' && (
        <div className="mt-4 break-inside-avoid rounded-md border-2 border-gray-900 px-4 py-3">
          <p className="text-sm font-bold uppercase tracking-wide">Comanda cancelada</p>
          <p className="text-sm">
            {comanda.cancelada_at ? `El ${fechaHoraEvento(comanda.cancelada_at)}` : 'Cancelada'}
            {comanda.cancelada_por_nombre ? ` por ${comanda.cancelada_por_nombre}` : ''}.
            {comanda.motivo_cancelacion ? ` Motivo: ${comanda.motivo_cancelacion}` : ''}
          </p>
        </div>
      )}
      {comanda.estado === 'entregada' && (
        <div className="mt-4 break-inside-avoid rounded-md border-2 border-gray-900 px-4 py-3">
          <p className="text-sm font-bold uppercase tracking-wide">Comanda entregada</p>
          <p className="text-sm">
            {comanda.entregada_at ? `El ${fechaHoraEvento(comanda.entregada_at)}` : 'Entregada'}
            {comanda.entregada_por_nombre ? ` por ${comanda.entregada_por_nombre}` : ''}
            {comanda.saldo_cobrado !== null ? ` · Saldo cobrado: ${moneda(comanda.saldo_cobrado)}` : ''}
          </p>
        </div>
      )}

      <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 print:grid-cols-2">
        <Bloque titulo="Cliente">
          <p className="text-base font-semibold">{comanda.cliente_nombre}</p>
          <p>Tel. {telefonoLegible(comanda.cliente_telefono)}</p>
        </Bloque>
        <Bloque titulo="Entrega">
          <p className="text-base font-semibold">{conMayuscula(fechaLarga(comanda.fecha_entrega, 0))}</p>
          <p>A las {horaLegible(comanda.hora_entrega)}</p>
        </Bloque>
      </div>

      <section className="mt-6">
        <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-gray-600">Pedido</h2>
        <ol className="mt-1 divide-y divide-gray-300 border-y border-gray-300">
          {items.map((item, i) => (
            <RenglonHoja key={item.id} item={item} numero={i + 1} />
          ))}
        </ol>
      </section>

      {colores.length > 0 && (
        <Bloque titulo="Mesa de postres" className="mt-5">
          <dl className="grid grid-cols-1 gap-x-4 gap-y-1.5 text-[13px] sm:grid-cols-3 print:grid-cols-3">
            {colores.map((c) => (
              <Dato key={c.etiqueta} etiqueta={c.etiqueta} valor={c.valor} />
            ))}
          </dl>
        </Bloque>
      )}

      {comanda.notas && (
        <Bloque titulo="Notas" className="mt-5">
          <p className="whitespace-pre-line text-[13px]">{comanda.notas}</p>
        </Bloque>
      )}

      {imagenes.length > 0 && (
        <Bloque titulo="Imágenes de referencia" className="mt-5">
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 print:grid-cols-5">
            {imagenes.map((img, i) => (
              <ImagenHoja key={img.id} url={img.url} numero={i + 1} onLista={() => onImagenLista(img.id)} />
            ))}
          </div>
        </Bloque>
      )}

      {tieneMontos(comanda) && (
        <section className="mt-6 flex break-inside-avoid justify-end">
          <dl className="w-full max-w-xs space-y-1 text-sm">
            <FilaCobro etiqueta="Subtotal" valor={moneda(comanda.subtotal)} />
            {aNumero(comanda.descuento) > 0 && <FilaCobro etiqueta="Descuento" valor={`−${moneda(comanda.descuento)}`} />}
            <FilaCobro etiqueta="Total" valor={moneda(comanda.total)} fuerte />
            <FilaCobro etiqueta="Anticipo" valor={moneda(comanda.anticipo)} />
            <div className="!mt-2 flex items-center justify-between gap-4 rounded-md border-2 border-gray-900 px-3 py-2">
              <dt className="text-xs font-bold uppercase leading-tight tracking-wide">Saldo a pagar al recoger</dt>
              <dd className="text-lg font-bold tabular-nums">{moneda(comanda.saldo)}</dd>
            </div>
          </dl>
        </section>
      )}

      <footer className="mt-8 border-t border-gray-300 pt-2 text-[11px] text-gray-600">
        Tomó el pedido: {comanda.tomado_por.nombre} · Versión {comanda.version} · Impresa el {fechaHoraEvento(impresaEn)}
      </footer>
    </article>
  );
}

export default function ImpresionComanda() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const idValido = id !== undefined && /^\d+$/.test(id);

  const [estado, setEstado] = useState<Estado>({ tipo: 'cargando' });
  // «Reintentar» lo sube para volver a pedir la comanda
  const [intento, setIntento] = useState(0);
  const [imagenesListas, setImagenesListas] = useState<ReadonlySet<number>>(() => new Set());
  const [esperaAgotada, setEsperaAgotada] = useState(false);
  const [impresaEn] = useState(() => new Date().toISOString());
  const yaImprimio = useRef(false);

  useEffect(() => {
    if (!idValido) return;
    const controlador = new AbortController();
    pedir<RespuestaDetalle>(`/${id}`, { signal: controlador.signal })
      .then((r) => setEstado({ tipo: 'listo', comanda: r.comanda, permisos: r.permisos }))
      .catch((error: unknown) => {
        if (controlador.signal.aborted) return;
        const noExiste = error instanceof ErrorComandas && error.status === 404;
        setEstado({
          tipo: 'error',
          mensaje: noExiste ? 'No encontramos esta comanda.' : mensajeError(error),
          reintentable: !noExiste,
        });
      });
    return () => controlador.abort();
  }, [id, idValido, intento]);

  const reintentar = () => {
    setEstado({ tipo: 'cargando' });
    setIntento((previo) => previo + 1);
  };

  const comanda = estado.tipo === 'listo' ? estado.comanda : null;
  const puedeImprimir = estado.tipo === 'listo' && estado.permisos.imprimir;
  const totalImagenes = comanda?.imagenes.length ?? 0;
  const listo = puedeImprimir && (imagenesListas.size >= totalImagenes || esperaAgotada);

  useEffect(() => {
    if (!puedeImprimir) return;
    const temporizador = window.setTimeout(() => setEsperaAgotada(true), ESPERA_MAXIMA_MS);
    return () => window.clearTimeout(temporizador);
  }, [puedeImprimir]);

  // El cuadro de impresión se abre una sola vez, con la letra ya cargada
  useEffect(() => {
    if (!listo || yaImprimio.current) return;
    let cancelado = false;
    const temporizador = window.setTimeout(() => {
      void document.fonts.ready.then(() => {
        if (cancelado || yaImprimio.current) return;
        yaImprimio.current = true;
        window.print();
      });
    }, 300);
    return () => {
      cancelado = true;
      window.clearTimeout(temporizador);
    };
  }, [listo]);

  // Nombre sugerido al guardar como PDF
  useEffect(() => {
    if (!comanda) return;
    const anterior = document.title;
    document.title = `Comanda #${comanda.folio} · Pier Repostería`;
    return () => {
      document.title = anterior;
    };
  }, [comanda]);

  const marcarImagen = (idImagen: number) =>
    setImagenesListas((previas) => (previas.has(idImagen) ? previas : new Set(previas).add(idImagen)));

  const destino = idValido ? `${baseDeRol(user?.rol)}/comandas/${id}` : `${baseDeRol(user?.rol)}/comandas`;

  // Se abre en una pestaña nueva desde el detalle: "Volver" la cierra. Si el
  // navegador no lo permite (o se llegó navegando), se regresa al detalle.
  const volver = () => {
    if (location.key !== 'default') {
      navigate(-1);
      return;
    }
    window.close();
    window.setTimeout(() => navigate(destino, { replace: true }), 200);
  };

  let contenido: ReactNode;
  if (!idValido || estado.tipo === 'error') {
    // Sin conexión y sin copia guardada (o con el servidor caído) se puede
    // volver a intentar sin recargar la página
    contenido = (
      <div className="mx-auto max-w-md rounded-2xl bg-white p-8 text-center shadow-sm" role="alert">
        <AlertTriangle size={36} className="mx-auto mb-3 text-gray-400" aria-hidden="true" />
        <h1 className="font-semibold text-gray-800">No se pudo preparar la hoja</h1>
        <p className="mt-1 text-sm text-gray-500">{estado.tipo === 'error' ? estado.mensaje : 'No encontramos esta comanda.'}</p>
        {idValido && estado.tipo === 'error' && estado.reintentable && (
          <button type="button" onClick={reintentar} className={`${BOTON} mt-5 bg-gray-900 text-white hover:bg-gray-800`}>
            <RefreshCw size={16} aria-hidden="true" /> Reintentar
          </button>
        )}
      </div>
    );
  } else if (estado.tipo === 'cargando') {
    contenido = (
      <div className="flex items-center justify-center gap-3 py-24 text-gray-500" role="status">
        <Loader2 size={22} className="animate-spin" aria-hidden="true" />
        Preparando la hoja…
      </div>
    );
  } else if (!estado.permisos.imprimir) {
    contenido = (
      <div className="mx-auto max-w-md rounded-2xl bg-white p-8 text-center shadow-sm" role="alert">
        <AlertTriangle size={36} className="mx-auto mb-3 text-gray-400" aria-hidden="true" />
        <p className="font-semibold text-gray-800">Tu cuenta no puede imprimir comandas</p>
        <p className="mt-1 text-sm text-gray-500">Pide a quien tomó el pedido, a gerencia o a dirección que la imprima.</p>
      </div>
    );
  } else {
    contenido = <Hoja comanda={estado.comanda} impresaEn={impresaEn} onImagenLista={marcarImagen} />;
  }

  return (
    <div className="min-h-screen bg-gray-100 px-3 py-4 sm:px-6 sm:py-8 print:min-h-0 print:bg-white print:p-0">
      <style>{ESTILO_HOJA}</style>
      <div className="mx-auto mb-4 flex max-w-[8.5in] flex-wrap items-center justify-between gap-2 print:hidden">
        <button type="button" onClick={volver} className={`${BOTON} border border-gray-300 bg-white text-gray-800 hover:bg-gray-50`}>
          <ArrowLeft size={16} aria-hidden="true" /> Volver
        </button>
        {puedeImprimir && (
          <button type="button" onClick={() => window.print()} className={`${BOTON} bg-gray-900 text-white hover:bg-gray-800`}>
            <Printer size={16} aria-hidden="true" /> Imprimir
          </button>
        )}
      </div>
      {contenido}
    </div>
  );
}
