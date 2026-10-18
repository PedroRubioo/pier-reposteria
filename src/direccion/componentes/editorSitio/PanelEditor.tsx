import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { ArrowLeft, ChevronRight, CircleAlert, Eye, Info, MousePointerClick, RefreshCw, Undo2, X } from 'lucide-react';
import { BLOQUES, LISTA_SECCIONES, PAGINAS_EDITOR, SECCIONES, seccionesDePagina, valorBase } from '../../../sitio/catalogo';
import type { ContenidoSitio, IdBloque, IdSeccion, Seccion } from '../../../sitio/catalogo';
import type { IdPagina } from '../../../sitio/tipos';
import type { Borrador, ErroresBloques, ErroresCampo, Segmento } from './borrador';
import type { EdicionBloque } from './formulario';
import CampoFormulario from './CampoFormulario';

// Panel lateral del editor del sitio. Sin sección abierta muestra el índice
// de secciones de la página que se ve en la vista previa; con una sección,
// su formulario generado desde el esquema (un bloque tras otro).

type Actualizar = (bloque: IdBloque, ruta: readonly Segmento[], cambio: (actual: unknown) => unknown, estructura?: boolean) => void;

interface PropsPanelEditor {
  /** Página que muestra la vista previa (null: una ruta que no se edita) */
  pagina: IdPagina | null;
  seccion: IdSeccion | null;
  /** null mientras carga lo publicado */
  contenido: ContenidoSitio | null;
  errorCarga: string | null;
  borrador: Borrador;
  cambiados: ReadonlySet<IdBloque>;
  errores: ErroresBloques;
  alReintentar: () => void;
  alAbrirSeccion: (seccion: IdSeccion) => void;
  alVolver: () => void;
  alVerEnPagina: (seccion: IdSeccion) => void;
  alOcultar: () => void;
  alActualizar: Actualizar;
  alDeshacerSeccion: (seccion: IdSeccion) => void;
  className?: string;
}

const RAIZ: readonly Segmento[] = [];
const SIN_ERRORES: ErroresCampo = Object.freeze({});

const nombrePagina = (pagina: IdPagina): string => PAGINAS_EDITOR.find((p) => p.id === pagina)?.etiqueta ?? pagina;

/** ['Inicio', 'Contacto', 'Legales'] → 'Inicio, Contacto y Legales' */
function enumerar(nombres: readonly string[]): string {
  if (nombres.length <= 1) return nombres.join('');
  return `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}`;
}

function BotonCerrarPanel({ alOcultar }: { alOcultar: () => void }) {
  return (
    <button
      type="button"
      onClick={alOcultar}
      aria-label="Ocultar el panel de edición"
      title="Ocultar el panel"
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
    >
      <X size={18} aria-hidden="true" />
    </button>
  );
}

function Etiqueta({ tono, children }: { tono: 'ambar' | 'rojo'; children: ReactNode }) {
  return (
    <span
      className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
        tono === 'rojo' ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-700'
      }`}
    >
      {children}
    </span>
  );
}

// ---------------------------------------------------------------------
// Índice de secciones
// ---------------------------------------------------------------------

function IndiceSecciones({
  pagina,
  cambiados,
  errores,
  alAbrirSeccion,
  alOcultar,
}: Pick<PropsPanelEditor, 'pagina' | 'cambiados' | 'errores' | 'alAbrirSeccion' | 'alOcultar'>) {
  const secciones: readonly Seccion[] = pagina ? seccionesDePagina(pagina) : LISTA_SECCIONES.filter((s) => s.pagina === null);

  return (
    <>
      <div className="flex items-start gap-2 border-b border-gray-100 px-4 py-3">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-base font-bold text-gray-900">
            {pagina ? `Secciones de ${nombrePagina(pagina)}` : 'Secciones'}
          </h2>
          <p className="text-xs text-gray-500">Elige qué quieres cambiar</p>
        </div>
        <BotonCerrarPanel alOcultar={alOcultar} />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        <p className="mb-3 flex items-start gap-2 rounded-xl bg-purple-50 px-3 py-2.5 text-xs text-purple-900">
          <MousePointerClick size={16} aria-hidden="true" className="mt-px shrink-0 text-purple-600" />
          <span>Pasa el mouse sobre la vista previa y usa el botón «Editar», o elige una sección de esta lista.</span>
        </p>
        {!pagina && (
          <p className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
            Esta página no se edita desde aquí. Elige una página en la barra de arriba; el pie de página sí se puede editar.
          </p>
        )}
        <ul className="space-y-1.5">
          {secciones.map((seccion) => {
            const conCambios = seccion.bloques.some((bloque) => cambiados.has(bloque));
            const conErrores = seccion.bloques.some((bloque) => errores[bloque] !== undefined);
            let detalle: string | null = null;
            if (seccion.pagina === null) detalle = 'En todas las páginas';
            else if (seccion.pagina !== pagina) detalle = `Viene de ${nombrePagina(seccion.pagina)}`;
            else if (seccion.tambienEn) detalle = `También en ${enumerar(seccion.tambienEn.map(nombrePagina))}`;
            return (
              <li key={seccion.id}>
                <button
                  type="button"
                  onClick={() => alAbrirSeccion(seccion.id)}
                  className="group flex w-full items-center gap-3 rounded-xl border border-gray-100 bg-white px-3 py-2.5 text-left transition-colors hover:border-purple-200 hover:bg-purple-50/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-gray-800">{seccion.etiqueta}</span>
                    {detalle && <span className="block truncate text-xs text-gray-500">{detalle}</span>}
                  </span>
                  {conErrores ? (
                    <Etiqueta tono="rojo">Revisar</Etiqueta>
                  ) : (
                    conCambios && <Etiqueta tono="ambar">Sin publicar</Etiqueta>
                  )}
                  <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-gray-300 group-hover:text-purple-500" />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}

// ---------------------------------------------------------------------
// Formulario de una sección
// ---------------------------------------------------------------------

function FormularioBloque({
  id,
  valor,
  errores,
  conTitulo,
  cambiado,
  alActualizar,
}: {
  id: IdBloque;
  valor: unknown;
  errores: ErroresCampo;
  conTitulo: boolean;
  cambiado: boolean;
  alActualizar: Actualizar;
}) {
  const definicion = BLOQUES[id];
  const edicion = useMemo<EdicionBloque>(
    () => ({ actualizar: (ruta, cambio, estructura) => alActualizar(id, ruta, cambio, estructura), errores }),
    [id, alActualizar, errores],
  );

  return (
    <section aria-label={definicion.etiqueta} className="space-y-3">
      {conTitulo && (
        <h3 className="flex items-center gap-2 border-b border-gray-100 pb-1.5 text-xs font-bold uppercase tracking-wide text-gray-500">
          {definicion.etiqueta}
          {cambiado && <Etiqueta tono="ambar">Sin publicar</Etiqueta>}
        </h3>
      )}
      <CampoFormulario campo={definicion.esquema} valor={valor} ruta={RAIZ} edicion={edicion} sinMarco />
    </section>
  );
}

function FormularioSeccion({
  id,
  contenido,
  borrador,
  cambiados,
  errores,
  alVolver,
  alVerEnPagina,
  alOcultar,
  alActualizar,
  alDeshacerSeccion,
}: Pick<
  PropsPanelEditor,
  'borrador' | 'cambiados' | 'errores' | 'alVolver' | 'alVerEnPagina' | 'alOcultar' | 'alActualizar' | 'alDeshacerSeccion'
> & { id: IdSeccion; contenido: ContenidoSitio }) {
  const seccion: Seccion = SECCIONES[id];
  const titulo = useRef<HTMLHeadingElement>(null);
  const [confirmarDeshacer, setConfirmarDeshacer] = useState(false);
  const conCambios = seccion.bloques.some((bloque) => cambiados.has(bloque));
  const conErrores = seccion.bloques.some((bloque) => errores[bloque] !== undefined);
  const varios = seccion.bloques.length > 1;

  // Al abrir la sección el foco llega a su título (también desde la vista previa)
  useEffect(() => {
    titulo.current?.focus({ preventScroll: true });
  }, []);

  return (
    <>
      <div className="flex items-start gap-1.5 border-b border-gray-100 px-2.5 py-3">
        <button
          type="button"
          onClick={alVolver}
          aria-label="Volver a las secciones"
          title="Secciones"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
        >
          <ArrowLeft size={18} aria-hidden="true" />
        </button>
        <div className="min-w-0 flex-1 pt-0.5">
          <h2 ref={titulo} tabIndex={-1} className="truncate text-base font-bold text-gray-900 focus:outline-none">
            {seccion.etiqueta}
          </h2>
          <p className="truncate text-xs text-gray-500">
            {seccion.pagina ? nombrePagina(seccion.pagina) : 'Todas las páginas'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => alVerEnPagina(id)}
          aria-label="Ver la sección en la vista previa"
          title="Ver en la página"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
        >
          <Eye size={18} aria-hidden="true" />
        </button>
        <BotonCerrarPanel alOcultar={alOcultar} />
      </div>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-4">
        {seccion.tambienEn && (
          <p className="flex items-start gap-2 rounded-xl bg-blue-50 px-3 py-2.5 text-xs text-blue-900">
            <Info size={16} aria-hidden="true" className="mt-px shrink-0 text-blue-600" />
            <span>Estos datos también se ven en {enumerar(seccion.tambienEn.map(nombrePagina))}.</span>
          </p>
        )}
        {conErrores && (
          <p role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800">
            <CircleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
            <span>No se publicó: corrige los campos marcados en rojo y vuelve a publicar.</span>
          </p>
        )}
        {seccion.bloques.map((bloque) => {
          // Con varios bloques, los grupos llevan su nombre (las listas ya tienen título propio)
          const conTitulo = varios && BLOQUES[bloque].esquema.tipo === 'grupo';
          return (
            <FormularioBloque
              key={bloque}
              id={bloque}
              valor={borrador[bloque] !== undefined ? borrador[bloque] : valorBase(bloque, contenido)}
              errores={errores[bloque] ?? SIN_ERRORES}
              conTitulo={conTitulo}
              cambiado={conTitulo && cambiados.has(bloque)}
              alActualizar={alActualizar}
            />
          );
        })}
      </div>

      {conCambios && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-amber-100 bg-amber-50/70 px-4 py-2.5">
          {confirmarDeshacer ? (
            <>
              <p className="text-xs font-medium text-amber-900">¿Deshacer los cambios sin publicar de esta sección?</p>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  autoFocus
                  onClick={() => setConfirmarDeshacer(false)}
                  className="rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                >
                  No
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmarDeshacer(false);
                    alDeshacerSeccion(id);
                    titulo.current?.focus({ preventScroll: true });
                  }}
                  className="rounded-lg bg-amber-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-amber-700"
                >
                  Sí, deshacer
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="text-xs font-medium text-amber-800">Esta sección tiene cambios sin publicar.</p>
              <button
                type="button"
                onClick={() => setConfirmarDeshacer(true)}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                <Undo2 size={14} aria-hidden="true" /> Deshacer
              </button>
            </>
          )}
        </div>
      )}
    </>
  );
}

// ---------------------------------------------------------------------
// Panel
// ---------------------------------------------------------------------

export default function PanelEditor({
  pagina,
  seccion,
  contenido,
  errorCarga,
  borrador,
  cambiados,
  errores,
  alReintentar,
  alAbrirSeccion,
  alVolver,
  alVerEnPagina,
  alOcultar,
  alActualizar,
  alDeshacerSeccion,
  className = '',
}: PropsPanelEditor) {
  let cuerpo: ReactNode;
  if (contenido === null) {
    cuerpo = errorCarga ? (
      <div role="alert" className="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-500">
          <CircleAlert size={24} aria-hidden="true" />
        </div>
        <h2 className="text-sm font-semibold text-gray-700">No pudimos cargar el contenido publicado</h2>
        <p className="mt-1 text-sm text-gray-500">{errorCarga}</p>
        <button
          type="button"
          onClick={alReintentar}
          className="presionable mt-4 inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
        >
          <RefreshCw size={16} aria-hidden="true" /> Reintentar
        </button>
      </div>
    ) : (
      <div className="space-y-3 p-4">
        <p role="status" className="sr-only">
          Cargando el contenido del sitio…
        </p>
        <div className="h-6 w-2/3 esqueleto" />
        <div className="h-12 esqueleto" />
        <div className="h-12 esqueleto" />
        <div className="h-12 esqueleto" />
        <div className="h-12 esqueleto" />
      </div>
    );
  } else if (seccion) {
    cuerpo = (
      <FormularioSeccion
        key={seccion}
        id={seccion}
        contenido={contenido}
        borrador={borrador}
        cambiados={cambiados}
        errores={errores}
        alVolver={alVolver}
        alVerEnPagina={alVerEnPagina}
        alOcultar={alOcultar}
        alActualizar={alActualizar}
        alDeshacerSeccion={alDeshacerSeccion}
      />
    );
  } else {
    cuerpo = (
      <IndiceSecciones
        pagina={pagina}
        cambiados={cambiados}
        errores={errores}
        alAbrirSeccion={alAbrirSeccion}
        alOcultar={alOcultar}
      />
    );
  }

  return (
    <aside
      aria-label="Panel de edición"
      className={`flex min-h-0 flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white ${className}`}
    >
      {cuerpo}
    </aside>
  );
}
