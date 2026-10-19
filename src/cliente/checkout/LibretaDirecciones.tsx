import { useId, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { motion } from 'motion/react';
import { Pencil, Plus, RotateCw, Trash2 } from 'lucide-react';
import { mensajeError } from '../api/http';
import type { Recurso } from '../api/useRecurso';
import { useAvisos } from '../componentes/Avisos';
import { Esqueleto } from '../componentes/Esqueleto';
import { InsigniaEstado } from '../componentes/InsigniaEstado';
import { BotonMovimiento } from '../movimiento/BotonMovimiento';
import { Dialogo } from '../movimiento/Dialogo';
import { ElementoAnimado, ListaAnimada } from '../movimiento/ListaAnimada';
import { ERROR_CAMPO, ETIQUETA_CAMPO, PRESIONABLE } from '../movimiento/clases';
import { RESORTE } from '../movimiento/tokens';
import { useMovimientoReducido } from '../movimiento/useMovimientoReducido';
import { dinero } from '../utilidades/texto';
import { borrarDireccion } from './api';
import { FormularioDireccion } from './FormularioDireccion';
import type { ColoniaCobertura, Direccion } from './tipos';

// Libreta de direcciones del envío a domicilio (§4.5): elegir (radios con
// teclado y fondo que se desliza), «Nueva», «Editar» y «Borrar» (con
// diálogo). Cada una dice su zona y tarifa, o «Sin cobertura» (no se puede
// elegir). Al borrar, la tarjeta sale y las demás suben.

interface Props {
  recurso: Recurso<Direccion[]>;
  /** La elegida (o la que viene elegida) */
  elegida: number | null;
  onElegir: (id: number) => void;
  colonias: ColoniaCobertura[] | null;
  error?: string;
}

const BOTON_ACCION = `inline-flex h-11 items-center gap-1.5 rounded-xl px-3 text-[13px] font-semibold text-gray-700 hover:bg-black/5 hover:text-gray-900 ${PRESIONABLE}`;

export function LibretaDirecciones({ recurso, elegida, onElegir, colonias, error }: Props) {
  const { avisar } = useAvisos();
  const reducido = useMovimientoReducido();
  const idRotulo = useId();
  const idError = useId();
  const idSeleccion = useId();
  const radios = useRef(new Map<number, HTMLButtonElement>());
  const [formulario, setFormulario] = useState<{ abierto: boolean; direccion: Direccion | null }>({
    abierto: false,
    direccion: null,
  });
  // La dirección se conserva al cerrar: el diálogo la sigue mostrando mientras sale
  const [borrado, setBorrado] = useState<{ abierto: boolean; direccion: Direccion | null }>({ abierto: false, direccion: null });
  const [borrando, setBorrando] = useState(false);

  const direcciones = recurso.datos ?? [];
  const elegibles = direcciones.filter((d) => d.tarifa !== null);

  const alTeclear = (evento: KeyboardEvent<HTMLButtonElement>, id: number) => {
    const posicion = elegibles.findIndex((d) => d.id === id);
    if (posicion < 0) return;
    let destino: Direccion | undefined;
    if (evento.key === 'ArrowDown' || evento.key === 'ArrowRight') destino = elegibles[(posicion + 1) % elegibles.length];
    else if (evento.key === 'ArrowUp' || evento.key === 'ArrowLeft')
      destino = elegibles[(posicion - 1 + elegibles.length) % elegibles.length];
    else if (evento.key === 'Home') destino = elegibles[0];
    else if (evento.key === 'End') destino = elegibles[elegibles.length - 1];
    if (!destino) return;
    evento.preventDefault();
    onElegir(destino.id);
    radios.current.get(destino.id)?.focus();
  };

  const cerrarBorrado = () => setBorrado((actual) => ({ ...actual, abierto: false }));

  const confirmarBorrado = async () => {
    const porBorrar = borrado.direccion;
    if (!porBorrar) return;
    setBorrando(true);
    try {
      await borrarDireccion(porBorrar.id);
      recurso.actualizar((lista) => lista.filter((d) => d.id !== porBorrar.id));
      cerrarBorrado();
      avisar('Dirección borrada');
    } catch (e) {
      avisar(mensajeError(e), 'error');
    } finally {
      setBorrando(false);
    }
  };

  const enfocable = elegida ?? elegibles[0]?.id ?? null;

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <p id={idRotulo} className={`${ETIQUETA_CAMPO} mb-0`}>
          Dirección de entrega
        </p>
        <button
          type="button"
          onClick={() => setFormulario({ abierto: true, direccion: null })}
          className={`-mr-2 inline-flex h-11 items-center gap-1.5 rounded-xl px-3 text-[14px] font-semibold text-pier-verde-oscuro hover:bg-pier-verde/10 ${PRESIONABLE}`}
        >
          <Plus size={16} aria-hidden="true" />
          Nueva
        </button>
      </div>

      {recurso.cargando && !recurso.datos ? (
        <div className="space-y-3">
          <Esqueleto className="h-[118px] w-full rounded-2xl" />
          <Esqueleto className="h-[118px] w-full rounded-2xl" />
        </div>
      ) : recurso.error && !recurso.datos ? (
        <div role="alert" className="rounded-2xl bg-white p-4 text-[14px] text-gray-700 ring-1 ring-black/10">
          No pudimos cargar tus direcciones. Revisa tu conexión y vuelve a intentarlo.
          <BotonMovimiento variante="secundario" tamano="sm" className="mt-3 flex" onClick={recurso.recargar}>
            <RotateCw size={14} aria-hidden="true" />
            Reintentar
          </BotonMovimiento>
        </div>
      ) : direcciones.length === 0 ? (
        <div className="rounded-2xl bg-white p-5 text-center ring-1 ring-black/10">
          <p className="text-[15px] text-gray-700">Aún no tienes direcciones guardadas.</p>
          <BotonMovimiento className="mt-3" onClick={() => setFormulario({ abierto: true, direccion: null })}>
            <Plus size={16} aria-hidden="true" />
            Agregar dirección
          </BotonMovimiento>
        </div>
      ) : (
        <div role="radiogroup" aria-labelledby={idRotulo} aria-describedby={error ? idError : undefined}>
          <ListaAnimada como="div" className="space-y-3">
            {direcciones.map((d, i) => {
              const sinCobertura = d.tarifa === null;
              const esElegida = d.id === elegida;
              return (
                <ElementoAnimado key={d.id} indice={i} layout={direcciones.length <= 30} className="relative">
                  <motion.button
                    ref={(boton) => {
                      if (boton) radios.current.set(d.id, boton);
                      else radios.current.delete(d.id);
                    }}
                    type="button"
                    role="radio"
                    aria-checked={esElegida}
                    disabled={sinCobertura}
                    tabIndex={d.id === enfocable ? 0 : -1}
                    onClick={() => {
                      if (!esElegida) onElegir(d.id);
                    }}
                    onKeyDown={(evento) => alTeclear(evento, d.id)}
                    whileTap={sinCobertura || reducido ? undefined : { scale: 0.98 }}
                    className={`relative block w-full rounded-2xl p-4 pb-14 text-left shadow-sm ring-1 transition-[box-shadow,background-color] duration-150 ${
                      sinCobertura
                        ? 'cursor-not-allowed bg-gray-50 ring-black/5'
                        : esElegida
                          ? 'bg-white ring-transparent'
                          : 'bg-white ring-black/10 hover:ring-pier-verde/40'
                    }`}
                  >
                    {esElegida && (
                      <motion.span
                        layoutId={reducido ? undefined : `direccion-${idSeleccion}`}
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-2xl bg-pier-verde/5 ring-2 ring-pier-verde"
                        transition={RESORTE.ui}
                      />
                    )}
                    <span className="relative block">
                      <span className="block text-[15px] font-semibold text-gray-900">{d.alias}</span>
                      <span className="mt-0.5 block break-words text-[14px] text-gray-700">
                        {d.calle_numero}, {d.colonia}
                      </span>
                      {d.referencias && <span className="mt-0.5 block break-words text-[13px] text-gray-600">{d.referencias}</span>}
                      <span className="mt-2 block text-[13px]">
                        {sinCobertura ? (
                          <InsigniaEstado tono="problema" texto="Sin cobertura" />
                        ) : (
                          <span className="font-semibold text-gray-800">
                            {d.tarifa === 0 ? 'Envío gratis' : `Envío ${dinero(d.tarifa ?? 0)}`}
                            {d.zona_nombre ? <span className="font-normal text-gray-600"> · {d.zona_nombre}</span> : null}
                          </span>
                        )}
                      </span>
                    </span>
                  </motion.button>
                  <span className="absolute bottom-2 right-2 z-10 flex gap-1">
                    <button
                      type="button"
                      onClick={() => setFormulario({ abierto: true, direccion: d })}
                      className={BOTON_ACCION}
                      aria-label={`Editar ${d.alias}`}
                    >
                      <Pencil size={14} aria-hidden="true" />
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => setBorrado({ abierto: true, direccion: d })}
                      className={BOTON_ACCION}
                      aria-label={`Borrar ${d.alias}`}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                      Borrar
                    </button>
                  </span>
                </ElementoAnimado>
              );
            })}
          </ListaAnimada>
        </div>
      )}
      {error && (
        <p id={idError} className={ERROR_CAMPO}>
          {error}
        </p>
      )}

      <FormularioDireccion
        abierto={formulario.abierto}
        direccion={formulario.direccion}
        colonias={colonias}
        onCerrar={() => setFormulario((actual) => ({ ...actual, abierto: false }))}
        onGuardada={(id) => {
          const editada = formulario.direccion !== null;
          setFormulario((actual) => ({ ...actual, abierto: false }));
          recurso.recargar();
          onElegir(id);
          avisar(editada ? 'Dirección actualizada' : 'Dirección guardada');
        }}
      />

      <Dialogo
        abierto={borrado.abierto}
        onCerrar={cerrarBorrado}
        titulo="¿Borrar esta dirección?"
        descripcion={
          borrado.direccion
            ? `${borrado.direccion.alias}: ${borrado.direccion.calle_numero}, ${borrado.direccion.colonia}. Tus pedidos anteriores la conservan.`
            : undefined
        }
        tamano="sm"
        bloqueado={borrando}
        pie={
          <>
            <BotonMovimiento variante="secundario" onClick={cerrarBorrado} disabled={borrando}>
              Cancelar
            </BotonMovimiento>
            <BotonMovimiento variante="peligro" cargando={borrando} onClick={() => void confirmarBorrado()}>
              Borrar
            </BotonMovimiento>
          </>
        }
      />
    </div>
  );
}
