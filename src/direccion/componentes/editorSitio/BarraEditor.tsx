import { Monitor, Palette, PanelRight, Send, Smartphone, Undo2 } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { PAGINAS_EDITOR } from '../../../sitio/catalogo';
import type { IdPagina } from '../../../sitio/tipos';
import Boton from '../../../components/admin/Boton';
import type { Dispositivo } from './VistaPrevia';

// Barra superior del editor del sitio: páginas, vista Computadora/Teléfono,
// estado del borrador, Descartar y Publicar cambios, y los botones que abren
// los paneles laterales (Tema de temporada y secciones). Las páginas con
// cambios sin publicar llevan un punto ámbar; con errores del backend, rojo.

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
  temaAbierto: boolean;
  /** Hay un tema elegido que todavía no se aplica */
  temaPendiente: boolean;
  alAlternarTema: () => void;
}

const DISPOSITIVOS: readonly { valor: Dispositivo; nombre: string; Icono: LucideIcon }[] = [
  { valor: 'computadora', nombre: 'Computadora', Icono: Monitor },
  { valor: 'telefono', nombre: 'Teléfono', Icono: Smartphone },
];

const ENFOQUE = 'focus:outline-none focus-visible:ring-2 focus-visible:ring-acento/40';

/** Botón que abre o cierra un panel lateral (aria-pressed) */
const claseAlternar = (activo: boolean): string =>
  `inline-flex h-9 items-center justify-center gap-2 rounded-lg border text-sm font-medium transition-colors ${ENFOQUE} ${
    activo ? 'border-acento/30 bg-acento/10 text-acento' : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-50'
  }`;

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
  temaAbierto,
  temaPendiente,
  alAlternarTema,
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
              className={`inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-sm font-medium transition-colors ${ENFOQUE} ${
                activa ? 'bg-acento/10 text-acento' : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
              }`}
            >
              {etiqueta}
              {marca && (
                <>
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 rounded-full ${marca === 'errores' ? 'bg-red-600' : 'bg-amber-500'}`}
                  />
                  <span className="sr-only">{marca === 'errores' ? '(tiene errores)' : '(tiene cambios sin publicar)'}</span>
                </>
              )}
            </button>
          );
        })}
      </nav>

      <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
        <div role="group" aria-label="Tamaño de la vista previa" className="flex h-9 items-center rounded-lg border border-stone-300 bg-white p-0.5">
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
                className={`inline-flex h-full items-center gap-1.5 rounded-md px-2.5 text-sm font-medium transition-colors ${ENFOQUE} ${
                  elegido ? 'bg-acento/10 text-acento' : 'text-stone-500 hover:text-stone-800'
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

        <p role="status" className={`whitespace-nowrap px-1 text-sm ${hayCambios ? 'font-medium text-amber-800' : 'text-stone-500'}`}>
          {estado}
        </p>

        <Boton variante="secundario" icono={Undo2} onClick={alDescartar} disabled={!hayCambios || publicando}>
          Descartar
        </Boton>
        <Boton icono={Send} onClick={alPublicar} cargando={publicando} disabled={!puedePublicar}>
          {publicando ? 'Publicando…' : 'Publicar cambios'}
        </Boton>

        <button
          type="button"
          onClick={alAlternarTema}
          aria-pressed={temaAbierto}
          title={temaAbierto ? 'Cerrar el tema de temporada' : 'Elegir el tema de temporada del sitio y de la app'}
          className={`${claseAlternar(temaAbierto)} px-3`}
        >
          <Palette size={16} aria-hidden="true" />
          Tema de temporada
          {temaPendiente && (
            <>
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              <span className="sr-only">(sin aplicar)</span>
            </>
          )}
        </button>
        <button
          type="button"
          onClick={alAlternarPanel}
          aria-pressed={panelVisible}
          aria-label="Panel de edición"
          title={panelVisible ? 'Ocultar el panel de edición' : 'Mostrar el panel de edición'}
          className={`${claseAlternar(panelVisible)} w-9`}
        >
          <PanelRight size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
