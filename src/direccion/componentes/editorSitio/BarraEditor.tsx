import { Loader2, Monitor, PanelRight, Send, Smartphone, Undo2 } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { PAGINAS_EDITOR } from '../../../sitio/catalogo';
import type { IdPagina } from '../../../sitio/tipos';
import type { Dispositivo } from './VistaPrevia';

// Barra superior del editor del sitio: páginas, vista Computadora/Teléfono,
// estado del borrador, Descartar y Publicar cambios. Las páginas con cambios
// sin publicar llevan un punto ámbar; con errores del backend, rojo.

export type MarcaPagina = 'cambios' | 'errores';

interface PropsBarraEditor {
  /** Página que muestra la vista previa (null: una ruta que no se edita) */
  pagina: IdPagina | null;
  marcas: Partial<Record<IdPagina, MarcaPagina>>;
  alElegirPagina: (pagina: IdPagina) => void;
  dispositivo: Dispositivo;
  alCambiarDispositivo: (dispositivo: Dispositivo) => void;
  /** "Sin cambios", "3 cambios sin publicar"… */
  estado: string;
  hayCambios: boolean;
  publicando: boolean;
  /** Ya se puede publicar (hay cambios y el contenido publicado cargó) */
  puedePublicar: boolean;
  alDescartar: () => void;
  alPublicar: () => void;
  panelVisible: boolean;
  alAlternarPanel: () => void;
}

const DISPOSITIVOS: readonly { valor: Dispositivo; nombre: string; Icono: LucideIcon }[] = [
  { valor: 'computadora', nombre: 'Computadora', Icono: Monitor },
  { valor: 'telefono', nombre: 'Teléfono', Icono: Smartphone },
];

export default function BarraEditor({
  pagina,
  marcas,
  alElegirPagina,
  dispositivo,
  alCambiarDispositivo,
  estado,
  hayCambios,
  publicando,
  puedePublicar,
  alDescartar,
  alPublicar,
  panelVisible,
  alAlternarPanel,
}: PropsBarraEditor) {
  return (
    // Si no caben páginas y acciones en un renglón, las acciones bajan a otro
    // (las páginas nunca quedan escondidas); solo en pantallas muy angostas
    // las páginas se desplazan de lado
    <div className="tarjeta-admin flex flex-wrap items-center gap-x-3 gap-y-2 px-2.5 py-2">
      <nav aria-label="Páginas del sitio" className="flex min-w-0 max-w-full flex-auto items-center gap-1 overflow-x-auto p-0.5">
        {PAGINAS_EDITOR.map(({ id, etiqueta }) => {
          const activa = id === pagina;
          const marca = marcas[id];
          return (
            <button
              key={id}
              type="button"
              onClick={() => alElegirPagina(id)}
              aria-current={activa ? 'page' : undefined}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 ${
                activa ? 'bg-[#2d1b4e] text-white shadow-sm' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              {etiqueta}
              {marca && (
                <>
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 rounded-full ${marca === 'errores' ? 'bg-red-500' : 'bg-amber-400'}`}
                  />
                  <span className="sr-only">{marca === 'errores' ? '(tiene errores)' : '(tiene cambios sin publicar)'}</span>
                </>
              )}
            </button>
          );
        })}
      </nav>

      <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
        <div role="group" aria-label="Tamaño de la vista previa" className="flex items-center rounded-lg bg-gray-100 p-0.5">
          {DISPOSITIVOS.map(({ valor, nombre, Icono }) => {
            const elegido = dispositivo === valor;
            return (
              <button
                key={valor}
                type="button"
                onClick={() => alCambiarDispositivo(valor)}
                aria-pressed={elegido}
                aria-label={nombre}
                title={nombre}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 ${
                  elegido ? 'bg-white text-[#2d1b4e] shadow-sm' : 'text-gray-500 hover:text-gray-800'
                }`}
              >
                <Icono size={16} aria-hidden="true" />
                <span aria-hidden="true" className="hidden 2xl:inline">
                  {nombre}
                </span>
              </button>
            );
          })}
        </div>

        <p role="status" className={`whitespace-nowrap px-1 text-sm ${hayCambios ? 'font-semibold text-amber-700' : 'text-gray-500'}`}>
          {estado}
        </p>

        <button
          type="button"
          onClick={alDescartar}
          disabled={!hayCambios || publicando}
          className="presionable inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Undo2 size={16} aria-hidden="true" /> Descartar
        </button>
        <button
          type="button"
          onClick={alPublicar}
          disabled={!puedePublicar || publicando}
          className="presionable inline-flex items-center gap-1.5 rounded-xl bg-[#2d1b4e] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#3a2260] focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {publicando ? (
            <Loader2 size={16} aria-hidden="true" className="motion-safe:animate-spin" />
          ) : (
            <Send size={16} aria-hidden="true" />
          )}
          {publicando ? 'Publicando…' : 'Publicar cambios'}
        </button>
        <button
          type="button"
          onClick={alAlternarPanel}
          aria-pressed={panelVisible}
          aria-label="Panel de edición"
          title={panelVisible ? 'Ocultar el panel de edición' : 'Mostrar el panel de edición'}
          className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 ${
            panelVisible ? 'border-purple-200 bg-purple-50 text-purple-700' : 'border-gray-200 text-gray-500 hover:bg-gray-50'
          }`}
        >
          <PanelRight size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
