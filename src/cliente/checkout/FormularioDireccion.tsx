import { lazy, Suspense, useEffect, useId, useState } from 'react';
import { motion } from 'motion/react';
import { Check, ExternalLink, LocateFixed, MapPin } from 'lucide-react';
import type { CoordenadasMapa } from '../../components/SelectorUbicacionMapa';
import { mensajeError } from '../api/http';
import { BotonMovimiento } from '../movimiento/BotonMovimiento';
import { Desplegable } from '../movimiento/Desplegable';
import { Dialogo } from '../movimiento/Dialogo';
import { CAMPO, CAMPO_ERROR, ERROR_CAMPO, ETIQUETA_CAMPO, PRESIONABLE } from '../movimiento/clases';
import { CURVA, DURACION } from '../movimiento/tokens';
import { dinero, normalizarTexto } from '../utilidades/texto';
import { guardarDireccion } from './api';
import { parsearCoordenadas, redondear } from './coordenadas';
import type { ColoniaCobertura, Direccion } from './tipos';

// Alta y edición de una dirección (§4.5), en una hoja que sube desde abajo
// en teléfono y sin agarradera (arrastrar dentro no la cierra). Con algo
// escrito, cerrarla pide confirmar. La colonia se compara sin acentos ni
// mayúsculas con el catálogo de cobertura y se guarda con el nombre EXACTO
// del catálogo («tahuizan» → «Tahuizán»); si no coincide con ninguna, no se
// guarda. El mapa (Leaflet) se carga aparte y se abre encima, en su portal.

const SelectorUbicacionMapa = lazy(() => import('../../components/SelectorUbicacionMapa'));
const precargarMapa = () => import('../../components/SelectorUbicacionMapa');

interface Campos {
  alias: string;
  calle_numero: string;
  colonia: string;
  referencias: string;
  telefono_contacto: string;
}

type Errores = Partial<Record<keyof Campos | 'coords', string>>;

const camposDe = (d: Direccion | null): Campos => ({
  alias: d?.alias ?? '',
  calle_numero: d?.calle_numero ?? '',
  colonia: d?.colonia ?? '',
  referencias: d?.referencias ?? '',
  telefono_contacto: d?.telefono_contacto ?? '',
});

const coordsDe = (d: Direccion | null): CoordenadasMapa | null =>
  d && d.lat !== null && d.lng !== null ? { lat: d.lat, lng: d.lng } : null;

const MENSAJES_GPS: Record<number, string> = {
  1: 'El permiso de ubicación está bloqueado para este sitio. Actívalo en el candado de la barra de direcciones o elige el punto en el mapa.',
  2: 'Tu equipo no pudo saber dónde estás. Elige el punto en el mapa o pega las coordenadas.',
  3: 'Tardó demasiado en encontrar tu ubicación. Inténtalo de nuevo o elige el punto en el mapa.',
};

const tarifaTexto = (tarifa: number): string => (tarifa === 0 ? 'Envío gratis' : `Envío ${dinero(tarifa)}`);

interface Props {
  abierto: boolean;
  /** null = dirección nueva */
  direccion: Direccion | null;
  /** Catálogo de colonias con cobertura; null si no cargó (entonces decide el servidor) */
  colonias: ColoniaCobertura[] | null;
  onCerrar: () => void;
  onGuardada: (id: number) => void;
}

export function FormularioDireccion({ abierto, direccion, colonias, onCerrar, onGuardada }: Props) {
  const idForm = useId();
  const idLista = useId();
  const idManual = useId();
  const ids = {
    alias: useId(),
    colonia: useId(),
    calle_numero: useId(),
    referencias: useId(),
    telefono_contacto: useId(),
    coords: useId(),
  };

  const [campos, setCampos] = useState<Campos>(() => camposDe(direccion));
  const [coords, setCoords] = useState<CoordenadasMapa | null>(() => coordsDe(direccion));
  const [errores, setErrores] = useState<Errores>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [fallos, setFallos] = useState(0);
  const [guardando, setGuardando] = useState(false);
  const [mapaAbierto, setMapaAbierto] = useState(false);
  const [mapaUsado, setMapaUsado] = useState(false);
  const [buscandoGps, setBuscandoGps] = useState(false);
  const [manual, setManual] = useState(false);
  const [textoCoords, setTextoCoords] = useState('');
  /** Se intentó leer lo escrito (al pegar, al salir del campo o con Enter) y no trae coordenadas */
  const [coordsIlegibles, setCoordsIlegibles] = useState(false);
  const [listaAbierta, setListaAbierta] = useState(false);
  const [activa, setActiva] = useState(-1);

  // Cada vez que se abre, el formulario empieza con la dirección que se edita (o vacío)
  const [abiertoAntes, setAbiertoAntes] = useState(abierto);
  if (abierto !== abiertoAntes) {
    setAbiertoAntes(abierto);
    if (abierto) {
      setCampos(camposDe(direccion));
      setCoords(coordsDe(direccion));
      setErrores({});
      setErrorGeneral(null);
      setGuardando(false);
      setManual(false);
      setTextoCoords('');
      setCoordsIlegibles(false);
      setListaAbierta(false);
      setActiva(-1);
    }
  }

  // Leaflet se descarga mientras se llena el formulario, no al tocar «mapa»
  useEffect(() => {
    if (abierto) void precargarMapa();
  }, [abierto]);

  const original = camposDe(direccion);
  const coordsOriginales = coordsDe(direccion);
  const hayCambios =
    (Object.keys(campos) as (keyof Campos)[]).some((campo) => campos[campo].trim() !== original[campo].trim()) ||
    coords?.lat !== coordsOriginales?.lat ||
    coords?.lng !== coordsOriginales?.lng;

  const textoColonia = normalizarTexto(campos.colonia);
  const sugerencias =
    colonias && textoColonia ? colonias.filter((c) => normalizarTexto(c.colonia).includes(textoColonia)).slice(0, 8) : [];
  const sinCoincidencias = colonias !== null && textoColonia !== '' && sugerencias.length === 0;
  const mostrarLista = listaAbierta && (sugerencias.length > 0 || sinCoincidencias);
  const exacta = colonias && textoColonia ? (colonias.find((c) => normalizarTexto(c.colonia) === textoColonia) ?? null) : null;

  const cambiar = (campo: keyof Campos, valor: string) => {
    setCampos((previos) => ({ ...previos, [campo]: valor }));
    if (errores[campo]) setErrores((previos) => ({ ...previos, [campo]: undefined }));
  };

  const elegirColonia = (colonia: ColoniaCobertura) => {
    cambiar('colonia', colonia.colonia);
    setListaAbierta(false);
    setActiva(-1);
  };

  const fijarCoords = (nuevas: CoordenadasMapa) => {
    setCoords(nuevas);
    setManual(false);
    setTextoCoords('');
    setCoordsIlegibles(false);
    setErrores((previos) => ({ ...previos, coords: undefined }));
  };

  // Lo pegado se lee al momento; lo que se escribe, al salir del campo o con
  // Enter. Leerlo en cada tecla fijaba «21.1416, -98.4» antes de terminar
  // «-98.4198» (el campo se cierra al marcar la ubicación)
  const leerCoords = (texto: string) => {
    const leidas = parsearCoordenadas(texto);
    if (leidas) fijarCoords(leidas);
    else setCoordsIlegibles(texto.trim() !== '');
  };

  const usarGps = () => {
    if (!navigator.geolocation) {
      setErrores((previos) => ({ ...previos, coords: 'Tu navegador no permite usar el GPS. Elige el punto en el mapa.' }));
      return;
    }
    setBuscandoGps(true);
    navigator.geolocation.getCurrentPosition(
      (posicion) => {
        fijarCoords(redondear(posicion.coords.latitude, posicion.coords.longitude));
        setBuscandoGps(false);
      },
      (error) => {
        setErrores((previos) => ({
          ...previos,
          coords: MENSAJES_GPS[error.code] ?? 'No pudimos obtener tu ubicación. Elige el punto en el mapa.',
        }));
        setBuscandoGps(false);
        setManual(true);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const abrirMapa = () => {
    setMapaUsado(true);
    setMapaAbierto(true);
  };

  const guardar = async () => {
    const nuevos: Errores = {};
    const alias = campos.alias.trim();
    const calle = campos.calle_numero.trim();
    let colonia = campos.colonia.trim();
    const telefono = campos.telefono_contacto.replace(/\D/g, '');
    const telefonoOriginal = original.telefono_contacto.replace(/\D/g, '');

    if (!alias) nuevos.alias = 'Escribe un nombre para reconocerla, p. ej. Casa';
    if (!calle) nuevos.calle_numero = 'Escribe la calle y el número';
    else if (!/\d/.test(calle)) nuevos.calle_numero = 'Incluye el número de la casa, p. ej. Iturbide 356';
    if (!colonia) {
      nuevos.colonia = 'Escribe tu colonia o comunidad';
    } else if (colonias) {
      if (exacta) colonia = exacta.colonia;
      else nuevos.colonia = `Sin cobertura en "${colonia}". Revisa el nombre o elige recoger en sucursal.`;
    }
    if (telefono && telefono !== telefonoOriginal && telefono.length !== 10) {
      nuevos.telefono_contacto = 'El teléfono debe tener 10 dígitos';
    }
    if (!coords) nuevos.coords = 'Marca la ubicación de tu domicilio en el mapa o con tu GPS';

    setErrores(nuevos);
    const primero = (Object.keys(ids) as (keyof typeof ids)[]).find((campo) => nuevos[campo]);
    if (primero || !coords) {
      if (primero) document.getElementById(ids[primero])?.focus();
      return;
    }

    setGuardando(true);
    setErrorGeneral(null);
    try {
      const id = await guardarDireccion(
        {
          alias,
          calle_numero: calle,
          colonia,
          referencias: campos.referencias.trim(),
          telefono_contacto: telefono,
          lat: coords.lat,
          lng: coords.lng,
        },
        direccion?.id ?? null,
      );
      setGuardando(false);
      onGuardada(id);
    } catch (error) {
      setGuardando(false);
      setErrorGeneral(mensajeError(error));
      setFallos((n) => n + 1);
    }
  };

  const describir = (campo: keyof Errores) => (errores[campo] ? `${ids[campo]}-error` : undefined);

  const error = (campo: keyof Errores) =>
    errores[campo] ? (
      <p id={`${ids[campo]}-error`} className={ERROR_CAMPO}>
        {errores[campo]}
      </p>
    ) : null;

  return (
    <>
      <Dialogo
        abierto={abierto}
        onCerrar={onCerrar}
        titulo={direccion ? 'Editar dirección' : 'Nueva dirección'}
        descripcion="Con ella calculamos el envío y el repartidor llega a tu puerta."
        variante="hoja"
        arrastrable={false}
        tamano="lg"
        bloqueado={guardando}
        cambiosSinGuardar={hayCambios && !guardando}
        pie={
          <BotonMovimiento type="submit" form={idForm} cargando={guardando} className="w-full sm:w-auto">
            {direccion ? 'Guardar cambios' : 'Guardar dirección'}
          </BotonMovimiento>
        }
      >
        <form
          id={idForm}
          noValidate
          onSubmit={(evento) => {
            evento.preventDefault();
            if (!guardando) void guardar();
          }}
          className="space-y-4 pt-1"
        >
          <Desplegable abierto={errorGeneral !== null} id={`${idForm}-error`}>
            <motion.p
              key={fallos}
              role="alert"
              animate={{ x: [0, -6, 6, -3, 3, 0] }}
              transition={{ duration: DURACION.larga, ease: CURVA.estandar }}
              className="rounded-xl bg-red-50 px-4 py-3 text-[14px] font-medium text-red-800 ring-1 ring-red-200"
            >
              {errorGeneral}
            </motion.p>
          </Desplegable>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={ids.alias} className={ETIQUETA_CAMPO}>
                Nombre de la dirección
              </label>
              <input
                id={ids.alias}
                type="text"
                value={campos.alias}
                onChange={(e) => cambiar('alias', e.target.value)}
                maxLength={50}
                placeholder="Casa, Trabajo…"
                autoComplete="off"
                aria-invalid={errores.alias ? true : undefined}
                aria-describedby={describir('alias')}
                className={`${CAMPO} ${errores.alias ? CAMPO_ERROR : ''}`}
              />
              {error('alias')}
            </div>

            <div className="relative">
              <label htmlFor={ids.colonia} className={ETIQUETA_CAMPO}>
                Colonia o comunidad
              </label>
              <input
                id={ids.colonia}
                type="text"
                role="combobox"
                aria-expanded={mostrarLista}
                aria-controls={idLista}
                aria-autocomplete="list"
                aria-activedescendant={mostrarLista && activa >= 0 ? `${idLista}-${activa}` : undefined}
                aria-invalid={errores.colonia ? true : undefined}
                aria-describedby={describir('colonia')}
                value={campos.colonia}
                onChange={(e) => {
                  cambiar('colonia', e.target.value);
                  setListaAbierta(true);
                  setActiva(-1);
                }}
                onFocus={() => setListaAbierta(true)}
                onBlur={() => setListaAbierta(false)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown' && sugerencias.length > 0) {
                    e.preventDefault();
                    setListaAbierta(true);
                    setActiva((i) => Math.min(i + 1, sugerencias.length - 1));
                  } else if (e.key === 'ArrowUp' && sugerencias.length > 0) {
                    e.preventDefault();
                    setActiva((i) => Math.max(i - 1, 0));
                  } else if (e.key === 'Enter' && mostrarLista && sugerencias[activa]) {
                    e.preventDefault();
                    elegirColonia(sugerencias[activa]);
                  } else if (e.key === 'Escape' && mostrarLista) {
                    // Cierra la lista sin cerrar la hoja (el diálogo respeta defaultPrevented)
                    e.preventDefault();
                    setListaAbierta(false);
                  }
                }}
                maxLength={120}
                placeholder="Escribe para buscar"
                autoComplete="off"
                className={`${CAMPO} ${errores.colonia ? CAMPO_ERROR : ''}`}
              />
              {mostrarLista && (
                <ul
                  id={idLista}
                  role="listbox"
                  aria-label="Colonias con envío"
                  className="absolute left-0 right-0 z-20 mt-1 max-h-64 overflow-y-auto rounded-xl bg-white py-1 shadow-xl ring-1 ring-black/10"
                >
                  {sugerencias.map((colonia, i) => (
                    <li
                      key={colonia.colonia}
                      id={`${idLista}-${i}`}
                      role="option"
                      aria-selected={i === activa}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => elegirColonia(colonia)}
                      className={`flex cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 text-[14px] ${
                        i === activa ? 'bg-pier-verde/10' : 'hover:bg-pier-arena'
                      }`}
                    >
                      <span className="font-medium text-gray-900">{colonia.colonia}</span>
                      <span className="shrink-0 text-[13px] text-gray-600">{tarifaTexto(colonia.tarifa)}</span>
                    </li>
                  ))}
                  {sinCoincidencias && (
                    <li role="presentation" className="px-3.5 py-2.5 text-[13px] text-gray-600">
                      Sin cobertura en "{campos.colonia.trim()}". Revisa el nombre o elige recoger en sucursal.
                    </li>
                  )}
                </ul>
              )}
              {exacta && !errores.colonia && (
                <p className="mt-1 text-[13px] text-gray-600">
                  {exacta.colonia} · {tarifaTexto(exacta.tarifa)}
                </p>
              )}
              {error('colonia')}
            </div>
          </div>

          <div>
            <label htmlFor={ids.calle_numero} className={ETIQUETA_CAMPO}>
              Calle y número
            </label>
            <input
              id={ids.calle_numero}
              type="text"
              value={campos.calle_numero}
              onChange={(e) => cambiar('calle_numero', e.target.value)}
              maxLength={150}
              placeholder="Iturbide 356"
              autoComplete="street-address"
              aria-invalid={errores.calle_numero ? true : undefined}
              aria-describedby={describir('calle_numero')}
              className={`${CAMPO} ${errores.calle_numero ? CAMPO_ERROR : ''}`}
            />
            {error('calle_numero')}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={ids.referencias} className={ETIQUETA_CAMPO}>
                Referencias (opcional)
              </label>
              <input
                id={ids.referencias}
                type="text"
                value={campos.referencias}
                onChange={(e) => cambiar('referencias', e.target.value)}
                maxLength={200}
                placeholder="Portón negro, frente a la tienda"
                autoComplete="off"
                className={CAMPO}
              />
            </div>
            <div>
              <label htmlFor={ids.telefono_contacto} className={ETIQUETA_CAMPO}>
                Teléfono de contacto (opcional)
              </label>
              <input
                id={ids.telefono_contacto}
                type="tel"
                inputMode="numeric"
                value={campos.telefono_contacto}
                onChange={(e) => cambiar('telefono_contacto', e.target.value)}
                maxLength={14}
                placeholder="10 dígitos"
                autoComplete="tel-national"
                aria-invalid={errores.telefono_contacto ? true : undefined}
                aria-describedby={describir('telefono_contacto')}
                className={`${CAMPO} ${errores.telefono_contacto ? CAMPO_ERROR : ''}`}
              />
              {error('telefono_contacto')}
            </div>
          </div>

          <div>
            <p id={ids.coords} tabIndex={-1} className={`${ETIQUETA_CAMPO} outline-none`}>
              Ubicación del domicilio
            </p>
            {coords ? (
              <div className="rounded-xl bg-emerald-50 px-4 py-3 ring-1 ring-emerald-200">
                <p className="flex items-center gap-2 text-[14px] font-semibold text-gray-900">
                  <Check size={16} aria-hidden="true" className="text-emerald-700" />
                  Ubicación marcada
                </p>
                <p className="mt-0.5 text-[13px] tabular-nums text-gray-700">
                  {coords.lat}, {coords.lng} · el repartidor irá a este punto
                </p>
                <div className="mt-2 flex flex-wrap gap-x-1 gap-y-1">
                  <button
                    type="button"
                    onClick={abrirMapa}
                    className={`inline-flex h-11 items-center gap-1.5 rounded-xl px-3 text-[14px] font-semibold text-pier-verde-oscuro hover:bg-pier-verde/10 ${PRESIONABLE}`}
                  >
                    <MapPin size={16} aria-hidden="true" />
                    Ajustar en el mapa
                  </button>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${coords.lat},${coords.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex h-11 items-center gap-1.5 rounded-xl px-3 text-[14px] font-semibold text-pier-verde-oscuro hover:bg-pier-verde/10 ${PRESIONABLE}`}
                  >
                    Ver en Google Maps
                    <ExternalLink size={14} aria-hidden="true" />
                    <span className="sr-only">(se abre en otra pestaña)</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setCoords(null)}
                    className={`inline-flex h-11 items-center rounded-xl px-3 text-[14px] font-semibold text-gray-700 hover:bg-black/5 ${PRESIONABLE}`}
                  >
                    Quitar
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="grid gap-2 sm:grid-cols-2">
                  <BotonMovimiento variante="secundario" onClick={abrirMapa} aria-describedby={describir('coords')}>
                    <MapPin size={16} aria-hidden="true" />
                    Elegir en el mapa
                  </BotonMovimiento>
                  <BotonMovimiento variante="secundario" onClick={usarGps} cargando={buscandoGps}>
                    <LocateFixed size={16} aria-hidden="true" />
                    Usar mi GPS
                  </BotonMovimiento>
                </div>
                <button
                  type="button"
                  aria-expanded={manual}
                  aria-controls={idManual}
                  onClick={() => setManual((abiertoManual) => !abiertoManual)}
                  className={`mt-1 inline-flex min-h-11 items-center rounded-xl px-1 text-left text-[13px] font-semibold text-pier-verde-oscuro underline-offset-2 hover:underline ${PRESIONABLE}`}
                >
                  ¿Prefieres pegar un enlace o coordenadas de Google Maps?
                </button>
                <Desplegable abierto={manual} id={idManual} className="mt-1 space-y-2 rounded-xl bg-pier-arena/60 p-3">
                  <p className="text-[13px] text-gray-700">
                    En Google Maps mantén presionado sobre tu casa y copia las coordenadas (p. ej. 21.1416, -98.4198), o pega
                    el enlace completo del lugar.
                  </p>
                  <input
                    type="text"
                    value={textoCoords}
                    aria-label="Coordenadas o enlace de Google Maps"
                    onChange={(e) => {
                      setTextoCoords(e.target.value);
                      setCoordsIlegibles(false);
                      const tipo = e.nativeEvent instanceof InputEvent ? e.nativeEvent.inputType : '';
                      if (tipo === 'insertFromPaste' || tipo === 'insertFromDrop') leerCoords(e.target.value);
                    }}
                    onBlur={() => leerCoords(textoCoords)}
                    onKeyDown={(e) => {
                      if (e.key !== 'Enter') return;
                      // Enter marca la ubicación en lugar de enviar el formulario
                      e.preventDefault();
                      leerCoords(textoCoords);
                    }}
                    placeholder="21.1416, -98.4198"
                    autoComplete="off"
                    className={`${CAMPO} tabular-nums`}
                  />
                  {coordsIlegibles && (
                    <p className="text-[13px] text-gray-700">
                      No encontramos coordenadas en ese texto. Si es un enlace corto (maps.app.goo.gl), ábrelo y copia el enlace
                      completo o las coordenadas.
                    </p>
                  )}
                </Desplegable>
              </>
            )}
            {error('coords')}
          </div>
        </form>
      </Dialogo>

      {mapaUsado && (
        <Suspense fallback={null}>
          <SelectorUbicacionMapa
            abierto={mapaAbierto}
            inicial={coords}
            onConfirmar={(nuevas) => {
              fijarCoords(nuevas);
              setMapaAbierto(false);
            }}
            onCerrar={() => setMapaAbierto(false)}
          />
        </Suspense>
      )}
    </>
  );
}
