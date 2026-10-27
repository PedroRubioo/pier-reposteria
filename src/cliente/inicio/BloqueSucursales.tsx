import { motion } from 'motion/react';
import { ExternalLink, Loader2, LocateFixed, MessageCircle, Phone } from 'lucide-react';
import { geolocalizacionDisponible, pedirUbicacion, useUbicacionActual } from '../../hooks/useUbicacionActual';
import type { EstadoUbicacion } from '../../hooks/useUbicacionActual';
import { useBloque, useContenidoSitio } from '../../sitio/ContenidoSitioProvider';
import { distanciaKm, enlaceRuta, formatoDistancia } from '../../utils/geolocalizacion';
import { Esqueleto } from '../componentes/Esqueleto';
import { PRESIONABLE, TARJETA } from '../movimiento/clases';
import { RESORTE } from '../movimiento/tokens';
import { coordenadasDeMapa, destinoSucursal, direccionSucursal, enlaceComoLlegar, enlacesContacto } from '../utilidades/contacto';
import { BloqueLado } from './BloqueLado';
import { sucursalesHoy, useAhora } from './tienda';
import type { SucursalHoy } from './tienda';

// Sucursales y horario (§3.3), con los datos del Editor del sitio
// (contacto.*): nombre, descripción, horario tal cual y si está abierta en
// hora de Huejutla. La dirección es la propia de la sucursal; la general
// solo si hay UNA sucursal (hoy es la de Tahuizán: en Aviación sería un dato
// falso). «Cómo llegar» abre Google Maps con la dirección, las coordenadas
// del mapa de la sucursal o su nombre. Abajo, «Llamar» y «WhatsApp».

/** Enlace con forma de botón secundario chico (h-9) */
export const BOTON_CHICO = `inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-white px-3 text-[14px] font-semibold text-pier-verde-oscuro ring-1 ring-pier-verde/30 hover:bg-pier-verde/5 ${PRESIONABLE}`;

/** Punto de abierto (verde) o cerrado (gris); el de abierto late una vez al montar */
export function PuntoEstado({ abierta }: { abierta: boolean }) {
  return (
    <motion.span
      aria-hidden="true"
      className={`h-2 w-2 shrink-0 rounded-full ${abierta ? 'bg-emerald-600' : 'bg-stone-400'}`}
      initial={abierta ? { scale: 1.9 } : false}
      animate={{ scale: 1 }}
      transition={RESORTE.rebote}
    />
  );
}

/** «Llamar» y «WhatsApp» con el teléfono del Editor del sitio (nada si no hay un número válido) */
export function BotonesContacto({ className = '' }: { className?: string }) {
  const telefono = useBloque('contacto.telefono');
  const whatsapp = useBloque('contacto.whatsapp');
  const llamada = enlacesContacto(telefono);
  const chat = enlacesContacto(whatsapp);
  if (!llamada && !chat) return null;
  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {llamada && (
        <a href={llamada.tel} className={BOTON_CHICO}>
          <Phone size={16} aria-hidden="true" />
          Llamar
          <span className="sr-only"> al {llamada.texto}</span>
        </a>
      )}
      {chat && (
        <a href={chat.whatsapp} target="_blank" rel="noopener noreferrer" className={BOTON_CHICO}>
          <MessageCircle size={16} aria-hidden="true" />
          WhatsApp
          <span className="sr-only"> (se abre en otra pestaña)</span>
        </a>
      )}
    </div>
  );
}

/** Más de 500 m de margen: la computadora ubica por la red, no por GPS */
const PRECISION_APROXIMADA_M = 500;

/**
 * Sucursal más cercana con el GPS del dispositivo. Antes de tocar el botón no
 * se pide nada; con la ubicación, «Estás a 1.4 km de Sucursal Tahuizán ·
 * abierta». Las coordenadas de cada sucursal salen de su mapa de Google.
 */
function AvisoCercania({ ubicacion, cercana }: { ubicacion: EstadoUbicacion; cercana: { s: SucursalHoy; km: number } | null }) {
  if (ubicacion.tipo === 'lista' && cercana) {
    const { s, km } = cercana;
    return (
      <p role="status" className="mb-3 flex items-start gap-2 rounded-xl bg-pier-verde/5 px-3 py-2 text-[13px] leading-snug text-gray-800">
        <LocateFixed size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-pier-verde-oscuro" />
        <span>
          Estás a <strong>{formatoDistancia(km)}</strong> de <strong>{s.nombre}</strong>
          {s.estado ? ` · ${s.estado.abierta ? 'abierta' : 'cerrada'}` : ''}
          {ubicacion.precisionM > PRECISION_APROXIMADA_M && <span className="text-gray-600"> (ubicación aproximada)</span>}
        </span>
      </p>
    );
  }
  const buscando = ubicacion.tipo === 'buscando';
  return (
    <div className="mb-3">
      <button type="button" onClick={pedirUbicacion} disabled={buscando} className={`${BOTON_CHICO} disabled:opacity-70`}>
        {buscando ? (
          <Loader2 size={16} aria-hidden="true" className="motion-safe:animate-spin" />
        ) : (
          <LocateFixed size={16} aria-hidden="true" />
        )}
        {buscando ? 'Buscando tu ubicación…' : 'Ver la más cercana'}
      </button>
      {ubicacion.tipo === 'error' && (
        <p role="alert" className="mt-1.5 text-[13px] text-amber-800">
          {ubicacion.mensaje}
        </p>
      )}
    </div>
  );
}

/**
 * Las sucursales con su estado, horario, dirección (si la tienen) y «Cómo
 * llegar». Con la ubicación del GPS se ordenan de la más cercana a la más
 * lejana, cada una dice a cuántos km está y «Cómo llegar» traza la ruta
 * desde donde está la persona.
 */
export function ListaSucursales({ sucursales }: { sucursales: readonly SucursalHoy[] }) {
  const general = useBloque('contacto.direccion');
  const ubicacion = useUbicacionActual();
  const total = sucursales.length;
  const posicion = ubicacion.tipo === 'lista' ? ubicacion.posicion : null;
  const medidas = sucursales.map((s) => {
    const punto = s.sucursal.mapa ? coordenadasDeMapa(s.sucursal.mapa) : null;
    return { s, punto, km: posicion && punto ? distanciaKm(posicion, punto) : null };
  });
  const ordenadas = posicion
    ? [...medidas].sort((a, b) => (a.km ?? Number.POSITIVE_INFINITY) - (b.km ?? Number.POSITIVE_INFINITY))
    : medidas;
  const primera = ordenadas[0];
  const cercana = primera && primera.km !== null ? { s: primera.s, km: primera.km } : null;
  const puedeMedir = geolocalizacionDisponible && medidas.some((m) => m.punto);

  return (
    <div>
      {puedeMedir && <AvisoCercania ubicacion={ubicacion} cercana={cercana} />}
      <ul className="divide-y divide-gray-100">
        {ordenadas.map(({ s, km }, i) => {
          const direccion = direccionSucursal(s.sucursal, general, total);
          const ruta = posicion
            ? enlaceRuta(posicion, destinoSucursal(s.sucursal, general, total))
            : enlaceComoLlegar(s.sucursal, general, total);
          return (
            <li key={`${s.nombre}-${i}`} className="py-3 first:pt-0 last:pb-0">
              <p className="flex flex-wrap items-baseline gap-x-2 text-[15px] font-semibold text-gray-900">
                {s.nombre}
                {km !== null && <span className="text-[13px] font-medium text-pier-verde-oscuro">a {formatoDistancia(km)}</span>}
              </p>
              {s.descripcion && <p className="text-[13px] text-gray-600">{s.descripcion}</p>}
              {s.estado && (
                <p className="mt-1.5 flex items-center gap-1.5 text-[13px] font-medium text-gray-800">
                  <PuntoEstado abierta={s.estado.abierta} />
                  {s.estado.texto}
                </p>
              )}
              <p className="mt-0.5 text-[13px] text-gray-600">{s.horario}</p>
              {direccion && <p className="mt-0.5 text-[13px] text-gray-600">{direccion}</p>}
              <a
                href={ruta}
                target="_blank"
                rel="noopener noreferrer"
                className="group mt-1.5 inline-flex items-center gap-1 rounded-md text-[13px] font-semibold text-pier-verde-oscuro hover:underline"
              >
                {posicion ? 'Cómo llegar desde aquí' : 'Cómo llegar'}
                <ExternalLink size={14} aria-hidden="true" />
                <span className="sr-only"> a {s.nombre} (se abre en otra pestaña)</span>
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Mientras llega /api/contenido no se muestran los valores por defecto (no son las sucursales reales) */
export function EsqueletoSucursales({ cantidad = 2 }: { cantidad?: number }) {
  return (
    <div aria-hidden="true" className="space-y-4">
      {Array.from({ length: cantidad }, (_, i) => (
        <div key={i} className="space-y-2">
          <Esqueleto className="h-4 w-2/3" />
          <Esqueleto className="h-3 w-full" />
          <Esqueleto className="h-3 w-1/2" />
        </div>
      ))}
    </div>
  );
}

export function BloqueSucursales({ retraso = 0 }: { retraso?: number }) {
  const bloque = useBloque('contacto.horarios');
  const { cargando } = useContenidoSitio();
  const ahora = useAhora();
  const sucursales = sucursalesHoy(bloque, ahora);
  return (
    <BloqueLado titulo="Sucursales y horario" retraso={retraso}>
      <div className={`${TARJETA} p-4`}>
        {cargando ? (
          <EsqueletoSucursales cantidad={Math.max(1, bloque.length)} />
        ) : (
          <>
            <ListaSucursales sucursales={sucursales} />
            <BotonesContacto className="mt-4 border-t border-gray-100 pt-4" />
          </>
        )}
      </div>
    </BloqueLado>
  );
}
