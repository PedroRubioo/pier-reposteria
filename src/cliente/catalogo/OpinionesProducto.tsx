import { useId, useRef, useState } from 'react';
import type { Ref } from 'react';
import { motion } from 'motion/react';
import { mensajeError } from '../api/http';
import type { ResenaApi } from '../api/tipos';
import type { Recurso } from '../api/useRecurso';
import { useAvisos } from '../componentes/Avisos';
import { Estrellas } from '../componentes/Estrellas';
import { InsigniaEstado } from '../componentes/InsigniaEstado';
import { Aparecer } from '../movimiento/Aparecer';
import { BotonMovimiento } from '../movimiento/BotonMovimiento';
import { TARJETA, TITULO_SECCION, TITULO_TARJETA } from '../movimiento/clases';
import { Desplegable } from '../movimiento/Desplegable';
import { Dialogo } from '../movimiento/Dialogo';
import { PalomitaAnimada } from '../movimiento/PalomitaAnimada';
import { RESORTE, retrasoEscalon } from '../movimiento/tokens';
import { legible } from '../utilidades/texto';
import { alternarUtil } from './api';
import type { Distribucion, Estrella } from './api';
import { AvisoParcial } from './AvisoParcial';
import { FormularioOpinion } from './FormularioOpinion';
import { confirmacionGuardada, estadoMiOpinion } from './opiniones';
import { ResumenOpiniones } from './ResumenOpiniones';
import { TarjetaOpinion } from './TarjetaOpinion';
import type { EstadoUtil } from './TarjetaOpinion';
import { TodasLasOpiniones } from './TodasLasOpiniones';

// Opiniones del detalle (§4.3, sección id="opiniones": a ella llevan las
// estrellas de arriba y «Lo que dicen de Pier» del Inicio).
// - Resumen con promedio, total y distribución del servidor.
// - «Tu opinión» (la propia, detectada en mis-resenas aunque esté en
//   revisión o no publicada) con su estado y «Editar». Quien ya opinó no ve
//   «Escribir una opinión» y al editar no se duplica.
// - Las 3 más recientes sin la propia y «Todas las opiniones (N)» en un
//   diálogo con orden y filtro por estrellas.
// - «Útil» conectado al servidor: estado inicial de mis-utiles y el conteo
//   que devuelve el like; la propia no tiene botón.
// - El formulario (id="tu-opinion") se abre con su botón o con #tu-opinion
//   en la URL (lo usa Mis opiniones). Tras guardar, la página vuelve a pedir
//   el producto y mis-resenas.

const VISIBLES = 3;

interface Props {
  productoId: number;
  /** Nombre ya legible */
  nombre: string;
  promedio: number;
  /** Aprobadas, según el servidor */
  total: number;
  distribucion: Distribucion;
  /** Las aprobadas más recientes que trae el detalle (hasta 10) */
  recientes: readonly ResenaApi[];
  misResenas: Recurso<ResenaApi[]>;
  misUtiles: Recurso<number[]>;
  /** Usuario de la sesión: reconoce la propia en la lista aunque mis-resenas no cargue */
  usuarioId: number | null;
  /** Abre el formulario al montar (#tu-opinion) */
  formularioInicial: boolean;
  /** Después de guardar: la página vuelve a pedir el producto (resumen y lista) */
  onGuardada: () => void;
}

export function OpinionesProducto({
  productoId,
  nombre,
  promedio,
  total,
  distribucion,
  recientes,
  misResenas,
  misUtiles,
  usuarioId,
  formularioInicial,
  onGuardada,
}: Props) {
  const idTitulo = useId();
  const idFormulario = useId();
  const { avisar } = useAvisos();
  const disparador = useRef<HTMLButtonElement>(null);
  const [formulario, setFormulario] = useState({ abierto: formularioInicial, enfocar: false });
  const [confirmacion, setConfirmacion] = useState<string | null>(null);
  const [dialogo, setDialogo] = useState<{ abierto: boolean; estrella: Estrella | null }>({ abierto: false, estrella: null });
  const [cambiosUtil, setCambiosUtil] = useState<Record<number, EstadoUtil>>({});
  const utilEnCurso = useRef(new Set<number>());

  const propia = misResenas.datos?.find((resena) => resena.producto_id === productoId) ?? null;
  const puedeOpinar = misResenas.datos !== null;

  const esPropia = (resena: ResenaApi): boolean =>
    (propia !== null && resena.id === propia.id) || (usuarioId !== null && resena.usuario_id === usuarioId);

  // Sin mis-resenas, la propia solo se reconoce por usuario_id, que trae el
  // detalle pero no la lista de «Todas las opiniones»: si no se puede saber,
  // no se ofrece «Útil» (el servidor rechaza marcar la propia)
  const propiaIncierta = (resena: ResenaApi): boolean =>
    misResenas.datos === null && (usuarioId === null || resena.usuario_id === undefined);

  const utilDe = (resena: ResenaApi): EstadoUtil | null => {
    if (esPropia(resena) || propiaIncierta(resena) || misUtiles.datos === null) return null;
    return cambiosUtil[resena.id] ?? { marcada: misUtiles.datos.includes(resena.id), conteo: resena.util_count ?? 0 };
  };

  // Cambia al instante y se queda con lo que diga el servidor (o regresa si falla)
  const tocarUtil = async (resena: ResenaApi) => {
    const actual = utilDe(resena);
    if (!actual || utilEnCurso.current.has(resena.id)) return;
    utilEnCurso.current.add(resena.id);
    const optimista = { marcada: !actual.marcada, conteo: Math.max(0, actual.conteo + (actual.marcada ? -1 : 1)) };
    setCambiosUtil((previos) => ({ ...previos, [resena.id]: optimista }));
    try {
      const { liked, util_count } = await alternarUtil(resena.id);
      setCambiosUtil((previos) => ({ ...previos, [resena.id]: { marcada: liked, conteo: util_count } }));
    } catch (error) {
      setCambiosUtil((previos) => ({ ...previos, [resena.id]: actual }));
      avisar(mensajeError(error), 'error');
    } finally {
      utilEnCurso.current.delete(resena.id);
    }
  };

  const abrirFormulario = () => {
    setConfirmacion(null);
    setFormulario({ abierto: true, enfocar: true });
  };

  const cerrarFormulario = () => {
    setFormulario({ abierto: false, enfocar: false });
    requestAnimationFrame(() => disparador.current?.focus({ preventScroll: true }));
  };

  const alGuardar = (resena: ResenaApi) => {
    setFormulario({ abierto: false, enfocar: false });
    setConfirmacion(confirmacionGuardada(resena));
    misResenas.actualizar((lista) => [resena, ...lista.filter((r) => r.id !== resena.id)]);
    misResenas.recargar();
    onGuardada();
    requestAnimationFrame(() => disparador.current?.focus({ preventScroll: true }));
  };

  const otrasPublicadas = total - (propia?.estado === 'aprobada' ? 1 : 0);
  const visibles = recientes.filter((resena) => !esPropia(resena)).slice(0, VISIBLES);
  const hayMas = otrasPublicadas > visibles.length;

  return (
    <section id="opiniones" aria-labelledby={idTitulo} className="scroll-mt-24">
      <Aparecer>
        <h2 id={idTitulo} className={TITULO_SECCION}>
          Opiniones
        </h2>
      </Aparecer>

      <div className="mt-5 grid items-start gap-8 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)] lg:gap-12">
        <Aparecer className="lg:sticky lg:top-24">
          {total > 0 ? (
            <ResumenOpiniones
              promedio={promedio}
              total={total}
              distribucion={distribucion}
              onVerEstrella={(estrella) => setDialogo({ abierto: true, estrella })}
            />
          ) : (
            <p className="text-[15px] text-gray-600">Aún no hay opiniones publicadas de este producto.</p>
          )}
        </Aparecer>

        <div className="min-w-0 space-y-6">
          {misResenas.error && !misResenas.datos && (
            <AvisoParcial texto="No pudimos revisar si ya opinaste de este producto." onReintentar={misResenas.recargar} />
          )}
          {misUtiles.error && !misUtiles.datos && otrasPublicadas > 0 && (
            <AvisoParcial
              texto="No pudimos revisar qué opiniones marcaste como útiles: reintenta para poder marcarlas."
              onReintentar={misUtiles.recargar}
            />
          )}

          <p className="sr-only" aria-live="polite">
            {confirmacion ?? ''}
          </p>

          {/* Sin space-y: el Desplegable es display: contents y no recibiría el margen */}
          <div id="tu-opinion" className="scroll-mt-24">
            {propia ? (
              <MiOpinion
                resena={propia}
                confirmacion={confirmacion}
                formularioAbierto={formulario.abierto}
                idFormulario={idFormulario}
                refEditar={disparador}
                onEditar={abrirFormulario}
              />
            ) : (
              puedeOpinar &&
              !formulario.abierto && (
                <Aparecer>
                  <BotonMovimiento ref={disparador} variante="secundario" aria-controls={idFormulario} aria-expanded={false} onClick={abrirFormulario}>
                    Escribir una opinión
                  </BotonMovimiento>
                </Aparecer>
              )
            )}
            <Desplegable abierto={formulario.abierto && puedeOpinar} id={idFormulario} className={propia ? 'mt-4 block' : 'block'}>
              <FormularioOpinion
                key={propia?.id ?? 'nueva'}
                productoId={productoId}
                propia={propia}
                enfocar={formulario.enfocar}
                onGuardada={alGuardar}
                onCancelar={cerrarFormulario}
              />
            </Desplegable>
          </div>

          {/* El formulario no anima su alto: lo de abajo se acomoda con layout */}
          <motion.div layout="position" transition={RESORTE.ui} className="space-y-4">
            {visibles.length > 0 && (
              <ul className={`${TARJETA} divide-y divide-black/5 px-4 sm:px-6`}>
                {visibles.map((resena, i) => (
                  <Aparecer como="li" key={resena.id} retraso={retrasoEscalon(i)}>
                    <TarjetaOpinion resena={resena} propia={false} util={utilDe(resena)} onUtil={() => tocarUtil(resena)} />
                  </Aparecer>
                ))}
              </ul>
            )}
            {hayMas && (
              <BotonMovimiento variante="secundario" onClick={() => setDialogo({ abierto: true, estrella: null })}>
                Todas las opiniones ({total})
              </BotonMovimiento>
            )}
          </motion.div>
        </div>
      </div>

      <Dialogo
        abierto={dialogo.abierto}
        onCerrar={() => setDialogo((previo) => ({ ...previo, abierto: false }))}
        titulo="Todas las opiniones"
        descripcion={nombre}
        variante="hoja"
        tamano="lg"
      >
        <TodasLasOpiniones
          productoId={productoId}
          estrellaInicial={dialogo.estrella}
          esPropia={esPropia}
          utilDe={utilDe}
          onUtil={tocarUtil}
        />
      </Dialogo>
    </section>
  );
}

interface PropsMiOpinion {
  resena: ResenaApi;
  /** Lo que se confirma al guardar (con la palomita) o null */
  confirmacion: string | null;
  formularioAbierto: boolean;
  idFormulario: string;
  refEditar: Ref<HTMLButtonElement>;
  onEditar: () => void;
}

/** La opinión propia en cualquier estado, con «Editar» */
function MiOpinion({ resena, confirmacion, formularioAbierto, idFormulario, refEditar, onEditar }: PropsMiOpinion) {
  const idConfirmacion = useId();
  const estado = estadoMiOpinion(resena);
  const titulo = legible(resena.titulo);
  const respuesta = legible(resena.respuesta_negocio);
  const utiles = resena.estado === 'aprobada' ? (resena.util_count ?? 0) : 0;

  return (
    <Aparecer>
      <article className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-pier-verde/25 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <h3 className={TITULO_TARJETA}>Tu opinión</h3>
          <InsigniaEstado tono={estado.tono} texto={estado.texto} />
        </div>
        {estado.detalle && <p className="mt-1 text-[13px] text-gray-600">{estado.detalle}</p>}

        <Desplegable abierto={confirmacion !== null} id={idConfirmacion}>
          <div className="mt-3 flex items-center gap-2.5 rounded-xl bg-pier-verde/5 px-3 py-2 text-pier-verde">
            <PalomitaAnimada tamano={28} />
            <p className="text-[14px] font-semibold text-gray-900">{confirmacion}</p>
          </div>
        </Desplegable>

        <div className="mt-3">
          <Estrellas valor={resena.rating} tamano={15} />
        </div>
        {titulo && <p className="mt-2 text-[15px] font-semibold text-gray-900">{titulo}</p>}
        <p className="mt-1 whitespace-pre-line break-words text-[15px] text-gray-700">{legible(resena.comentario)}</p>

        {respuesta && (
          <div className="mt-3 rounded-r-xl border-l-[3px] border-pier-dorado bg-pier-arena/70 px-3 py-2.5">
            <p className="text-[13px] font-semibold text-gray-900">Respuesta de Pier</p>
            <p className="mt-0.5 whitespace-pre-line break-words text-[14px] text-gray-700">{respuesta}</p>
          </div>
        )}

        {utiles > 0 && (
          <p className="mt-2 text-[13px] text-gray-600">
            {utiles === 1 ? 'A 1 persona le pareció útil' : `A ${utiles} personas les pareció útil`}
          </p>
        )}

        {!formularioAbierto && (
          <BotonMovimiento
            ref={refEditar}
            variante="secundario"
            tamano="sm"
            aria-controls={idFormulario}
            aria-expanded={false}
            onClick={onEditar}
            className="mt-4"
          >
            Editar
          </BotonMovimiento>
        )}
      </article>
    </Aparecer>
  );
}
