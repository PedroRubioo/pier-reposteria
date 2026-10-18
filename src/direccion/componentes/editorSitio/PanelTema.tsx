import { useId, useMemo } from 'react';
import { LoaderCircle, X } from 'lucide-react';
import { TEMA_NORMAL, temaPorFecha, temaPorId, textoFechas } from '../../../temas/catalogo';
import type { Tema } from '../../../temas/catalogo';
import Aviso from '../../../components/admin/Aviso';
import Boton from '../../../components/admin/Boton';
import Insignia from '../../../components/admin/Insignia';
import Segmentado from '../../../components/admin/Segmentado';
import type { OpcionSegmentado } from '../../../components/admin/Segmentado';
import { siguienteCambio, TEMAS_CALENDARIO, TEMAS_EN_ORDEN, temaQueSeVe } from './temaSitio';
import type { AjusteTema } from './temaSitio';

// Panel "Tema de temporada" del editor del sitio: ocupa el lugar del panel de
// secciones. Muestra el calendario (el tema de hoy y el siguiente), el modo
// (por calendario o a mano) y los temas con su paleta real. Lo elegido se ve
// en la vista previa al momento; el sitio y la app cambian solo con
// "Aplicar al sitio y a la app".

type Modo = 'auto' | 'manual';

const MODOS: readonly OpcionSegmentado<Modo>[] = [
  { valor: 'auto', etiqueta: 'Por calendario' },
  { valor: 'manual', etiqueta: 'A mano' },
];

const FECHA_LARGA = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'long' });

const fechasDe = (tema: Tema): string => (tema.fechas ? textoFechas(tema) : 'El resto del año');

const faltan = (dias: number): string => (dias === 1 ? 'mañana' : `en ${dias} días`);

interface PropsPanelTema {
  /** Lo que tienen el sitio y la app (null mientras carga o si falló) */
  guardado: AjusteTema | null;
  /** Lo que se muestra: la elección sin aplicar o lo guardado */
  actual: AjusteTema | null;
  hayCambios: boolean;
  cargando: boolean;
  errorCarga: string | null;
  aplicando: boolean;
  errorAplicar: string | null;
  alReintentar: () => void;
  alElegir: (ajuste: AjusteTema) => void;
  alDeshacer: () => void;
  alAplicar: () => void;
  alCerrar: () => void;
  className?: string;
}

/** Los colores reales del tema: principal, oscuro, dorado y fondo */
function Muestras({ tema }: { tema: Tema }) {
  const { verde, verdeOscuro, dorado, arena } = tema.colores;
  const colores = [
    ['principal', verde],
    ['oscuro', verdeOscuro],
    ['dorado', dorado],
    ['fondo', arena],
  ] as const;
  return (
    <span className="flex shrink-0 items-center gap-1" aria-hidden="true">
      {colores.map(([nombre, color]) => (
        <span key={nombre} className="h-4 w-4 rounded-full ring-1 ring-inset ring-stone-900/10" style={{ backgroundColor: color }} />
      ))}
    </span>
  );
}

export default function PanelTema({
  guardado,
  actual,
  hayCambios,
  cargando,
  errorCarga,
  aplicando,
  errorAplicar,
  alReintentar,
  alElegir,
  alDeshacer,
  alAplicar,
  alCerrar,
  className = '',
}: PropsPanelTema) {
  const idTitulo = useId();
  const idGrupo = useId();
  const idLista = useId();

  // Se calcula al abrir el panel: el editor no se queda abierto de un día a otro
  const { hoy, deHoy, siguiente } = useMemo(() => {
    const fecha = new Date();
    return { hoy: fecha, deHoy: temaPorFecha(fecha), siguiente: siguienteCambio(fecha) };
  }, []);

  const enUso = guardado ? temaQueSeVe(guardado) : null;

  return (
    <aside
      aria-labelledby={idTitulo}
      className={`flex min-h-0 flex-col overflow-hidden rounded-xl border border-stone-200 bg-white ${className}`}
    >
      <div className="flex items-start justify-between gap-3 border-b border-stone-200 px-4 py-3">
        <div className="min-w-0">
          <h2 id={idTitulo} className="text-[15px] font-semibold text-stone-900">
            Tema de temporada
          </h2>
          <p className="mt-0.5 text-xs text-stone-500">Colores y adornos del sitio público y de la app.</p>
        </div>
        <button
          type="button"
          onClick={alCerrar}
          aria-label="Cerrar el tema de temporada"
          title="Cerrar"
          className="-mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-acento/40"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-4 py-4">
        {cargando && (
          <p role="status" className="flex items-center gap-2 text-sm text-stone-500">
            <LoaderCircle size={16} aria-hidden="true" className="animate-spin" />
            Cargando el tema publicado…
          </p>
        )}

        {errorCarga && (
          <Aviso
            tono="error"
            titulo="No se pudo leer el tema publicado"
            accion={
              <Boton variante="secundario" onClick={alReintentar}>
                Reintentar
              </Boton>
            }
          >
            {errorCarga}
          </Aviso>
        )}

        {actual && (
          <>
            <section aria-label="Calendario">
              <h3 className="text-sm font-semibold text-stone-900">Calendario</h3>
              <dl className="mt-2 divide-y divide-stone-100 rounded-lg border border-stone-200">
                <div className="flex gap-3 px-3 py-2.5">
                  <dt className="w-16 shrink-0 pt-px text-xs text-stone-500">Hoy</dt>
                  <dd className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <Muestras tema={deHoy} />
                      <span className="text-sm font-medium text-stone-900">{deHoy.nombre}</span>
                    </span>
                    <span className="mt-0.5 block text-xs text-stone-500">{FECHA_LARGA.format(hoy)}</span>
                  </dd>
                </div>
                {siguiente && (
                  <div className="flex gap-3 px-3 py-2.5">
                    <dt className="w-16 shrink-0 pt-px text-xs text-stone-500">Después</dt>
                    <dd className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <Muestras tema={siguiente.tema} />
                        <span className="text-sm font-medium text-stone-900">{siguiente.tema.nombre}</span>
                      </span>
                      <span className="mt-0.5 block text-xs text-stone-500">
                        Desde el {FECHA_LARGA.format(siguiente.desde)} ({faltan(siguiente.dias)})
                      </span>
                    </dd>
                  </div>
                )}
              </dl>
            </section>

            <section aria-label="Cómo se elige el tema">
              <h3 className="mb-2 text-sm font-semibold text-stone-900">Cómo se elige</h3>
              <Segmentado
                opciones={MODOS}
                valor={actual.auto ? 'auto' : 'manual'}
                alCambiar={(modo) => alElegir({ tema: actual.tema, auto: modo === 'auto' })}
                etiqueta="Cómo se elige el tema"
                deshabilitado={aplicando}
              />
              <p className="mt-2 text-xs text-stone-500">
                {actual.auto
                  ? `Cada día se usa el tema que marca el calendario, sin que tengas que cambiarlo. Hoy toca ${deHoy.nombre}.`
                  : 'Se queda el tema que elijas hasta que lo cambies, sin importar la fecha.'}
              </p>
            </section>

            <section aria-labelledby={idLista}>
              <h3 id={idLista} className="mb-2 text-sm font-semibold text-stone-900">
                {actual.auto ? 'Temas del calendario' : 'Elige un tema'}
              </h3>
              {actual.auto ? (
                <ul className="divide-y divide-stone-100 rounded-lg border border-stone-200">
                  {[...TEMAS_CALENDARIO, TEMA_NORMAL].map((tema) => (
                    <li key={tema.id} className={`flex items-center gap-3 px-3 py-2.5 ${tema.id === deHoy.id ? 'bg-acento/5' : ''}`}>
                      <Muestras tema={tema} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm text-stone-900">{tema.nombre}</span>
                        <span className="block text-xs text-stone-500">{fechasDe(tema)}</span>
                      </span>
                      {tema.id === deHoy.id && <Insignia>Hoy</Insignia>}
                    </li>
                  ))}
                </ul>
              ) : (
                <div role="radiogroup" aria-labelledby={idLista} className="space-y-2">
                  {TEMAS_EN_ORDEN.map((tema) => {
                    const elegido = tema.id === actual.tema;
                    return (
                      <label
                        key={tema.id}
                        className={`flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 transition-colors ${
                          elegido ? 'border-acento bg-acento/5' : 'border-stone-200 hover:bg-stone-50'
                        }`}
                      >
                        <input
                          type="radio"
                          name={idGrupo}
                          value={tema.id}
                          checked={elegido}
                          disabled={aplicando}
                          onChange={() => alElegir({ tema: tema.id, auto: false })}
                          className="mt-0.5 h-4 w-4 shrink-0 accent-acento"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="text-sm font-medium text-stone-900">{tema.nombre}</span>
                            {tema.id === enUso && <Insignia tono="positivo">En uso</Insignia>}
                          </span>
                          <span className="mt-0.5 block text-xs text-stone-500">{tema.descripcion}</span>
                          <span className="mt-2 flex items-center gap-2">
                            <Muestras tema={tema} />
                            <span className="text-xs text-stone-500">{fechasDe(tema)}</span>
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </div>

      {actual && (
        <div className="space-y-3 border-t border-stone-200 px-4 py-3">
          {errorAplicar && (
            <Aviso tono="error" titulo="No se aplicó el tema">
              {errorAplicar}
            </Aviso>
          )}
          <p className="text-xs text-stone-500">
            {hayCambios
              ? 'La vista previa muestra tu elección. El sitio y la app no cambian hasta que la apliques.'
              : `El sitio y la app usan ${guardado?.auto ? 'el calendario' : (temaPorId(actual.tema)?.nombre ?? 'este tema')}.`}
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <Boton variante="secundario" onClick={alDeshacer} disabled={!hayCambios || aplicando}>
              Deshacer
            </Boton>
            <Boton onClick={alAplicar} cargando={aplicando} disabled={!hayCambios}>
              Aplicar al sitio y a la app
            </Boton>
          </div>
        </div>
      )}
    </aside>
  );
}
