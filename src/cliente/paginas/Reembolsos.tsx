import { useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { aNumero } from '../api/tipos';
import { useRecurso } from '../api/useRecurso';
import { EncabezadoPagina } from '../componentes/EncabezadoPagina';
import { Esqueleto } from '../componentes/Esqueleto';
import { EstadoError } from '../componentes/EstadoError';
import { EstadoVacio } from '../componentes/EstadoVacio';
import { Segmentado } from '../componentes/Segmentado';
import { CONTENEDOR } from '../layout/contenedor';
import { MontoAnimado } from '../movimiento/MontoAnimado';
import { NumeroAnimado } from '../movimiento/NumeroAnimado';
import { ElementoAnimado, ListaAnimada } from '../movimiento/ListaAnimada';
import { CURVA, DURACION } from '../movimiento/tokens';
import { leerIdEnlace } from '../pedidos/grupos';
import { obtenerMisPedidos } from '../pedidos/usePedidosCliente';
import { FormularioReembolso } from '../reembolsos/FormularioReembolso';
import { TarjetaReembolso } from '../reembolsos/TarjetaReembolso';
import { obtenerMisReembolsos } from '../reembolsos/tipos';
import type { ReembolsoCliente } from '../reembolsos/tipos';

// Reembolsos (Diseno_Panel_Cliente.md §4.8). Dos vistas: «Mis solicitudes»
// (tarjetas desplegables con sus pasos) y «Nueva solicitud» (el
// formulario). Los pedidos se piden una vez, sin refresco: solo los usa el
// formulario. ?pedido={id} abre el formulario con ese pedido elegido. Al
// enviar, se vuelve a «Mis solicitudes» con la nueva resaltada. Un error
// de carga ya no se ve como «no tienes solicitudes».

type Vista = 'solicitudes' | 'nueva';

/** Con más tarjetas pintadas, las que quedan no se reacomodan con layout (§2.6) */
const MAX_LAYOUT = 30;
const RESALTADO_MS = 1500;

const esVista = (valor: string): valor is Vista => valor === 'solicitudes' || valor === 'nueva';

/** «1 en revisión · $350 devueltos» (devueltos = aprobados y devueltos) */
function resumen(reembolsos: ReembolsoCliente[]) {
  const enRevision = reembolsos.filter((r) => r.estado === 'pendiente' || r.estado === 'en_revision').length;
  const devuelto = reembolsos
    .filter((r) => r.estado === 'aprobado' || r.estado === 'procesado')
    .reduce((suma, r) => suma + (aNumero(r.monto) ?? 0), 0);
  return { enRevision, devuelto };
}

export default function Reembolsos() {
  const [parametros, setParametros] = useSearchParams();
  const enlace = leerIdEnlace(parametros.get('pedido'));

  const reembolsos = useRecurso<ReembolsoCliente[]>((signal) => obtenerMisReembolsos(signal), []);
  const pedidos = useRecurso((signal) => obtenerMisPedidos(signal), []);
  const recargarReembolsos = reembolsos.recargar;
  const recargarPedidos = pedidos.recargar;

  const [vista, setVista] = useState<Vista>(enlace !== null ? 'nueva' : 'solicitudes');
  /** El formulario se monta la primera vez que se abre y se conserva (con lo escrito) al cambiar de vista */
  const [formularioMontado, setFormularioMontado] = useState(enlace !== null);
  /** Cambia al enviar: la siguiente solicitud empieza con el formulario limpio */
  const [versionFormulario, setVersionFormulario] = useState(0);
  const [enlaceVisto, setEnlaceVisto] = useState(enlace);
  const [abiertos, setAbiertos] = useState<ReadonlySet<number>>(() => new Set());
  const [resaltado, setResaltado] = useState<number | null>(null);

  // Otro ?pedido= sin salir de la página: se abre el formulario con ese pedido
  if (enlace !== enlaceVisto) {
    setEnlaceVisto(enlace);
    if (enlace !== null) {
      setVista('nueva');
      setFormularioMontado(true);
      setVersionFormulario((v) => v + 1);
    }
  }

  const lista = reembolsos.datos;
  const presente = resaltado !== null && (lista ?? []).some((r) => r.id === resaltado);

  // La recién enviada se lleva a la vista en cuanto aparece y el anillo se quita después
  useEffect(() => {
    if (!presente || resaltado === null) return;
    document.getElementById(`reembolso-${resaltado}`)?.scrollIntoView({ block: 'center' });
    const temporizador = window.setTimeout(() => setResaltado(null), RESALTADO_MS);
    return () => window.clearTimeout(temporizador);
  }, [presente, resaltado]);

  const cambiarVista = (valor: string) => {
    if (!esVista(valor)) return;
    setVista(valor);
    if (valor === 'nueva') setFormularioMontado(true);
  };

  const alternar = useCallback((id: number) => {
    setAbiertos((previos) => {
      const siguientes = new Set(previos);
      if (siguientes.has(id)) siguientes.delete(id);
      else siguientes.add(id);
      return siguientes;
    });
  }, []);

  const alEnviar = useCallback(
    (idReembolso: number) => {
      recargarReembolsos();
      recargarPedidos();
      setResaltado(idReembolso);
      setVista('solicitudes');
      setFormularioMontado(false);
      setVersionFormulario((v) => v + 1);
      // El pedido del enlace ya tiene su solicitud: el próximo formulario empieza sin elegir
      if (parametros.has('pedido')) {
        setParametros(
          (actuales) => {
            const siguientes = new URLSearchParams(actuales);
            siguientes.delete('pedido');
            return siguientes;
          },
          { replace: true },
        );
      }
    },
    [parametros, recargarPedidos, recargarReembolsos, setParametros],
  );

  const alRechazar = useCallback(() => {
    recargarReembolsos();
    recargarPedidos();
  }, [recargarPedidos, recargarReembolsos]);

  const { enRevision, devuelto } = resumen(lista ?? []);
  // Sin solicitudes no hay línea de datos: el estado vacío ya lo dice
  const detalle = !lista ? (
    reembolsos.cargando ? <Esqueleto className="h-5 w-60 max-w-full rounded-md" /> : undefined
  ) : lista.length === 0 ? undefined : enRevision === 0 && devuelto === 0 ? (
    `${lista.length} ${lista.length === 1 ? 'solicitud' : 'solicitudes'}`
  ) : (
    <span>
      {enRevision > 0 && (
        <>
          <NumeroAnimado valor={enRevision} /> en revisión
        </>
      )}
      {enRevision > 0 && devuelto > 0 && ' · '}
      {devuelto > 0 && (
        <>
          <MontoAnimado valor={devuelto} /> devueltos
        </>
      )}
    </span>
  );

  return (
    <div className={`${CONTENEDOR} py-6 sm:py-8`}>
      <div className="mx-auto max-w-3xl">
        <EncabezadoPagina titulo="Reembolsos" detalle={detalle} />

        <div className="mb-5">
          <Segmentado
            etiqueta="Vista de reembolsos"
            valor={vista}
            onCambio={cambiarVista}
            opciones={[
              { valor: 'solicitudes', texto: 'Mis solicitudes', contador: lista ? lista.length : undefined },
              { valor: 'nueva', texto: 'Nueva solicitud' },
            ]}
          />
        </div>

        <Panel activo={vista === 'solicitudes'}>
          {!lista ? (
            reembolsos.cargando ? (
              <EsqueletoSolicitudes />
            ) : (
              <EstadoError
                titulo="No pudimos cargar tus solicitudes"
                mensaje={reembolsos.error ?? 'Revisa tu conexión y vuelve a intentarlo.'}
                onReintentar={reembolsos.recargar}
              />
            )
          ) : lista.length === 0 ? (
            <EstadoVacio
              titulo="Aún no tienes solicitudes de reembolso."
              texto="Si algo salió mal con un pedido entregado o recogido, pide aquí su reembolso."
              accion={{ texto: 'Nueva solicitud', alPulsar: () => cambiarVista('nueva') }}
            />
          ) : (
            <ListaAnimada como="ul" className="space-y-3">
              {lista.map((reembolso, i) => (
                <ElementoAnimado
                  key={reembolso.id}
                  id={`reembolso-${reembolso.id}`}
                  indice={i}
                  layout={lista.length <= MAX_LAYOUT}
                  className="scroll-mt-28"
                >
                  <TarjetaReembolso
                    reembolso={reembolso}
                    abierto={abiertos.has(reembolso.id)}
                    resaltado={resaltado === reembolso.id}
                    onAlternar={alternar}
                  />
                </ElementoAnimado>
              ))}
            </ListaAnimada>
          )}
        </Panel>

        {formularioMontado && (
          <Panel activo={vista === 'nueva'}>
            {!pedidos.datos ? (
              pedidos.cargando ? (
                <EsqueletoFormulario />
              ) : (
                <EstadoError
                  titulo="No pudimos cargar tus pedidos"
                  mensaje={pedidos.error ?? 'Revisa tu conexión y vuelve a intentarlo.'}
                  onReintentar={pedidos.recargar}
                />
              )
            ) : (
              <FormularioReembolso
                key={versionFormulario}
                pedidos={pedidos.datos}
                reembolsos={lista}
                pedidoInicial={enlace}
                onEnviado={alEnviar}
                onRechazado={alRechazar}
              />
            )}
          </Panel>
        )}
      </div>
    </div>
  );
}

/**
 * Una de las dos vistas. La inactiva se oculta sin desmontarse (el
 * formulario conserva lo escrito); la que se activa entra con opacidad y 8 px.
 */
function Panel({ activo, children }: { activo: boolean; children: ReactNode }) {
  return (
    <motion.div
      hidden={!activo}
      initial={false}
      animate={activo ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
      transition={{ duration: activo ? DURACION.media : 0, ease: CURVA.entrada }}
    >
      {children}
    </motion.div>
  );
}

/** Silueta de las tarjetas mientras llegan */
function EsqueletoSolicitudes() {
  return (
    <div aria-busy="true" className="space-y-3">
      <span className="sr-only">Cargando tus solicitudes…</span>
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex items-start justify-between gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5 sm:p-5">
          <div className="min-w-0 flex-1 space-y-2">
            <Esqueleto className="h-7 w-28 rounded-md" />
            <Esqueleto className="h-3.5 w-48 max-w-full rounded-md" />
          </div>
          <Esqueleto className="h-5 w-24 rounded-md" />
        </div>
      ))}
    </div>
  );
}

/** Silueta del formulario mientras llegan los pedidos */
function EsqueletoFormulario() {
  return (
    <div aria-busy="true" className="mx-auto max-w-2xl space-y-5 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5 sm:p-6">
      <span className="sr-only">Cargando tus pedidos…</span>
      {[0, 1, 2].map((i) => (
        <div key={i} className="space-y-2">
          <Esqueleto className="h-3.5 w-20 rounded-md" />
          <Esqueleto className="h-11 w-full rounded-xl" />
        </div>
      ))}
      <Esqueleto className="h-28 w-full rounded-xl" />
      <Esqueleto className="h-11 w-40 rounded-xl" />
    </div>
  );
}
