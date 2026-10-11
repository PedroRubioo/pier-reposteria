import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import { Ban, CalendarX2, CircleAlert, ClipboardList, Inbox, PackageCheck, Plus, RefreshCw, SearchX, SlidersHorizontal } from 'lucide-react';
import EncabezadoPagina from '../components/admin/EncabezadoPagina';
import { useAuth } from '../context/AuthContext';
import { useAutoRefresh } from '../hooks/useAutoRefresh';
import { pedir } from './api';
import type { RespuestaAgenda, ResumenComanda, VistaAgenda } from './tipos';
import {
  ESTILO_AREA,
  ESTILO_SEMAFORO,
  ETIQUETA_AREA,
  areaDeRol,
  esCaptura,
  esSupervision,
  useBaseComandas,
} from './utilidades';
import BannerUrgentes from './componentes/BannerUrgentes';
import BuscadorComandas from './componentes/BuscadorComandas';
import ControlVistas from './componentes/ControlVistas';
import { EsqueletoTarjetas } from './componentes/Esqueletos';
import EstadoActualizacion from './componentes/EstadoActualizacion';
import EstadoVacio from './componentes/EstadoVacio';
import PendientesConfirmacion from './componentes/PendientesConfirmacion';
import TarjetaComanda from './componentes/TarjetaComanda';
import {
  BOTON_PRIMARIO,
  BOTON_SECUNDARIO,
  agruparPorDia,
  esAborto,
  esVistaAgenda,
  limpiarBusqueda,
  ordenarPorUrgencia,
  textoError,
} from './componentes/presentacion';

// Agenda de comandas para todos los roles del módulo.
//  - Captura (empleado, gerencia, dirección): aviso de urgentes sin firmas,
//    saldo por cobrar en cada tarjeta, "Nueva comanda" (y "Opciones" para
//    supervisión).
//  - Producción (hornos, decoración): arriba lo que les falta confirmar.
// La vista y la búsqueda viven en la URL (?vista=&buscar=): al volver del
// detalle la agenda queda como estaba.

type ModoCarga = 'completo' | 'busqueda' | 'silencioso';

interface ListaCargada {
  vista: VistaAgenda;
  busqueda: string;
  respuesta: RespuestaAgenda;
}

const INTERVALO_REFRESCO = 30000;
const ESPERA_BUSQUEDA = 400;

const NOMBRE_EN_VISTA: Record<VistaAgenda, [string, string]> = {
  proximas: ['comanda', 'comandas'],
  activas: ['comanda', 'comandas'],
  entregadas: ['entregada', 'entregadas'],
  canceladas: ['cancelada', 'canceladas'],
};

const contar = (n: number, vista: VistaAgenda): string => `${n} ${NOMBRE_EN_VISTA[vista][n === 1 ? 0 : 1]}`;

interface TextoVacio {
  icono: LucideIcon;
  titulo: string;
  texto: string;
}

function textoVacio(vista: VistaAgenda, captura: boolean): TextoVacio {
  switch (vista) {
    case 'proximas':
      return {
        icono: CalendarX2,
        titulo: 'No hay entregas en los próximos 15 días',
        texto: captura
          ? 'Cuando tomes una comanda aparecerá aquí, ordenada por fecha y hora de entrega.'
          : 'Por ahora no hay nada por preparar en estos días. En «Todas las activas» verás lo que viene después.',
      };
    case 'activas':
      return {
        icono: Inbox,
        titulo: 'No hay comandas activas',
        texto: captura
          ? 'Todas las comandas ya se entregaron o se cancelaron.'
          : 'Cuando se tome una comanda nueva aparecerá aquí y te llegará un aviso.',
      };
    case 'entregadas':
      return {
        icono: PackageCheck,
        titulo: 'Aún no hay comandas entregadas',
        texto: 'Las comandas que se marquen como entregadas se guardan aquí.',
      };
    case 'canceladas':
      return {
        icono: Ban,
        titulo: 'No hay comandas canceladas',
        texto: '¡Buena señal! Si alguna se cancela, aquí la encontrarás.',
      };
  }
}

const AgendaComandas = () => {
  const base = useBaseComandas();
  const { user } = useAuth();
  const area = areaDeRol(user?.rol);
  const captura = esCaptura(user?.rol);
  const supervision = esSupervision(user?.rol);
  const location = useLocation();
  const volverA = `${location.pathname}${location.search}`;

  const [params, setParams] = useSearchParams();
  const vistaUrl = params.get('vista');
  const vista: VistaAgenda = esVistaAgenda(vistaUrl) ? vistaUrl : 'proximas';
  const textoAplicado = params.get('buscar') ?? '';
  const busqueda = limpiarBusqueda(textoAplicado);
  const [texto, setTexto] = useState(textoAplicado);

  const [lista, setLista] = useState<ListaCargada | null>(null);
  const [activas, setActivas] = useState<ResumenComanda[] | null>(null);
  const [errorLista, setErrorLista] = useState<string | null>(null);
  const [errorRecarga, setErrorRecarga] = useState<string | null>(null);
  const [actualizado, setActualizado] = useState<string | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [recargando, setRecargando] = useState(false);

  const controlador = useRef<AbortController | null>(null);
  const secuencia = useRef(0);
  const enVuelo = useRef(false);
  const hayLista = useRef(false);
  const vistaAnterior = useRef<VistaAgenda | null>(null);
  /** Última búsqueda que esta página puso en la URL */
  const busquedaPuesta = useRef(textoAplicado);

  useEffect(() => {
    hayLista.current = lista !== null;
  }, [lista]);

  // Una sola petición viva: la más reciente gana y las anteriores se cancelan
  const cargar = useCallback(
    async (modo: ModoCarga) => {
      controlador.current?.abort();
      const ctrl = new AbortController();
      controlador.current = ctrl;
      const turno = ++secuencia.current;
      enVuelo.current = true;

      if (modo === 'completo') {
        setLista(null);
        setErrorLista(null);
      } else if (modo === 'busqueda') {
        setBuscando(true);
      } else {
        setRecargando(true);
      }

      const consulta = new URLSearchParams({ vista });
      if (busqueda) consulta.set('busqueda', busqueda);
      // Pendientes de producción y aviso de urgentes salen de TODAS las
      // activas, sin importar la vista ni la búsqueda en pantalla
      const listaSirveDeActivas = vista === 'activas' && !busqueda;
      const pedirActivas = !listaSirveDeActivas && modo !== 'busqueda';

      try {
        const [principal, todasActivas] = await Promise.all([
          pedir<RespuestaAgenda>(`?${consulta.toString()}`, { signal: ctrl.signal }),
          pedirActivas ? pedir<RespuestaAgenda>('?vista=activas', { signal: ctrl.signal }) : Promise.resolve(null),
        ]);
        if (turno !== secuencia.current) return;
        setLista({ vista, busqueda, respuesta: principal });
        if (listaSirveDeActivas) setActivas(principal.comandas);
        else if (todasActivas) setActivas(todasActivas.comandas);
        setErrorLista(null);
        setErrorRecarga(null);
        setActualizado(new Date().toISOString());
      } catch (error) {
        if (esAborto(error) || turno !== secuencia.current) return;
        const mensaje = textoError(error);
        if (modo === 'silencioso' && hayLista.current) {
          setErrorRecarga(mensaje);
        } else {
          setLista(null);
          setErrorLista(mensaje);
        }
      } finally {
        if (turno === secuencia.current) {
          enVuelo.current = false;
          setBuscando(false);
          setRecargando(false);
        }
      }
    },
    [vista, busqueda],
  );

  // Cambiar de vista muestra esqueletos; una búsqueda nueva conserva la
  // lista anterior con un indicador en el buscador
  useEffect(() => {
    const cambioVista = vistaAnterior.current !== vista;
    vistaAnterior.current = vista;
    void cargar(cambioVista || !hayLista.current ? 'completo' : 'busqueda');
  }, [cargar, vista]);

  useEffect(() => () => controlador.current?.abort(), []);

  useAutoRefresh(() => {
    if (!enVuelo.current) void cargar('silencioso');
  }, INTERVALO_REFRESCO);

  const aplicarBusqueda = useCallback(
    (valor: string) => {
      const limpio = valor.trim();
      busquedaPuesta.current = limpio;
      setParams(
        (previos) => {
          const siguientes = new URLSearchParams(previos);
          if (limpio) siguientes.set('buscar', limpio);
          else siguientes.delete('buscar');
          return siguientes;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  // Si la búsqueda de la URL cambió desde fuera (p. ej. el menú lateral
  // regresó a la agenda sin filtros), el campo la sigue; si no, la espera de
  // abajo volvería a aplicar el texto viejo
  useEffect(() => {
    if (textoAplicado === busquedaPuesta.current) return;
    busquedaPuesta.current = textoAplicado;
    setTexto(textoAplicado);
  }, [textoAplicado]);

  // Busca solo cuando la persona deja de escribir
  useEffect(() => {
    if (texto.trim() === textoAplicado) return;
    const espera = window.setTimeout(() => aplicarBusqueda(texto), ESPERA_BUSQUEDA);
    return () => window.clearTimeout(espera);
  }, [texto, textoAplicado, aplicarBusqueda]);

  const cambiarVista = (nueva: VistaAgenda) => {
    if (nueva === vista) return;
    setParams(
      (previos) => {
        const siguientes = new URLSearchParams(previos);
        if (nueva === 'proximas') siguientes.delete('vista');
        else siguientes.set('vista', nueva);
        return siguientes;
      },
      { replace: true },
    );
  };

  const limpiarBusquedaActual = () => {
    setTexto('');
    aplicarBusqueda('');
  };

  // Los datos en pantalla deben ser de la vista elegida (entre el clic y la
  // respuesta se muestran esqueletos, nunca la lista de otra vista)
  const datos = lista && lista.vista === vista ? lista : null;
  const grupos = useMemo(
    () => (datos ? agruparPorDia(datos.respuesta.comandas, datos.vista, datos.respuesta.hoy) : []),
    [datos],
  );
  const pendientes = useMemo(
    () =>
      area && activas
        ? activas.filter((c) => c.estado === 'activa' && !c.firmas[area].vigente).sort(ordenarPorUrgencia)
        : null,
    [area, activas],
  );

  let contenido: ReactNode;
  if (!datos && errorLista) {
    contenido = (
      <EstadoVacio
        icono={CircleAlert}
        tono="error"
        titulo="No pudimos cargar las comandas"
        texto={errorLista}
        accion={
          <button type="button" onClick={() => void cargar('completo')} className={BOTON_SECUNDARIO}>
            <RefreshCw size={16} aria-hidden="true" /> Reintentar
          </button>
        }
      />
    );
  } else if (!datos) {
    contenido = <EsqueletoTarjetas />;
  } else if (datos.respuesta.comandas.length === 0) {
    if (datos.busqueda) {
      contenido = (
        <EstadoVacio
          icono={SearchX}
          titulo={`No encontramos comandas con «${datos.busqueda}»`}
          texto="Prueba con el número de folio (por ejemplo 5003), con otra parte del nombre del cliente o en otra vista."
          accion={
            <button type="button" onClick={limpiarBusquedaActual} className={BOTON_SECUNDARIO}>
              Limpiar búsqueda
            </button>
          }
        />
      );
    } else {
      const vacio = textoVacio(datos.vista, captura);
      contenido = (
        <EstadoVacio
          icono={vacio.icono}
          titulo={vacio.titulo}
          texto={vacio.texto}
          accion={
            captura && (datos.vista === 'proximas' || datos.vista === 'activas') ? (
              <Link to={`${base}/comandas/nueva`} className={BOTON_PRIMARIO}>
                <Plus size={16} aria-hidden="true" /> Nueva comanda
              </Link>
            ) : undefined
          }
        />
      );
    }
  } else {
    const historica = datos.vista === 'entregadas' || datos.vista === 'canceladas';
    contenido = (
      <div className={`space-y-8 transition-opacity ${buscando ? 'opacity-60' : ''}`} aria-busy={buscando}>
        {datos.busqueda && (
          <p className="text-sm text-gray-500">
            Resultados de «<span className="font-semibold text-gray-700">{datos.busqueda}</span>»:{' '}
            {contar(datos.respuesta.comandas.length, datos.vista)}
          </p>
        )}
        {grupos.map((grupo) => (
          <section key={grupo.clave} aria-labelledby={`dia-${grupo.clave}`} className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-gray-200/70 pb-2">
              <h3
                id={`dia-${grupo.clave}`}
                className="flex flex-wrap items-center gap-x-2 gap-y-1 text-base font-bold text-gray-800"
              >
                {grupo.titulo}
                {!historica && grupo.dias < 0 && (
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${ESTILO_SEMAFORO.vencida.chip}`}>
                    Ya pasó la fecha
                  </span>
                )}
              </h3>
              <span className="text-xs font-medium text-gray-500">{contar(grupo.comandas.length, datos.vista)}</span>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 lista-escalonada">
              {grupo.comandas.map((comanda) => (
                <li key={comanda.id} className="min-w-0">
                  <TarjetaComanda
                    comanda={comanda}
                    enlace={`${base}/comandas/${comanda.id}`}
                    volverA={volverA}
                    mostrarSaldo={captura}
                    areaPropia={area}
                  />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Comandas"
        subtitulo={
          area
            ? `Lo que ${ETIQUETA_AREA[area]} tiene que preparar, por fecha de entrega`
            : 'Pedidos tomados en la sucursal, ordenados por fecha de entrega'
        }
        icono={ClipboardList}
        acento={area ? ESTILO_AREA[area].chip : undefined}
        acciones={
          captura || supervision ? (
            <>
              {supervision && (
                <Link to={`${base}/comandas/opciones`} className={BOTON_SECUNDARIO}>
                  <SlidersHorizontal size={16} aria-hidden="true" /> Opciones
                </Link>
              )}
              {captura && (
                <Link to={`${base}/comandas/nueva`} className={BOTON_PRIMARIO}>
                  <Plus size={16} aria-hidden="true" /> Nueva comanda
                </Link>
              )}
            </>
          ) : undefined
        }
      />

      {area && (
        <PendientesConfirmacion
          area={area}
          comandas={pendientes}
          error={errorLista}
          base={base}
          volverA={volverA}
        />
      )}

      {captura && activas && <BannerUrgentes comandas={activas} base={base} volverA={volverA} />}

      <div className="space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <ControlVistas vista={vista} onCambiar={cambiarVista} />
          <BuscadorComandas
            valor={texto}
            onCambiar={setTexto}
            onAplicar={() => aplicarBusqueda(texto)}
            onLimpiar={limpiarBusquedaActual}
            buscando={buscando}
          />
        </div>
        <EstadoActualizacion
          actualizado={actualizado}
          error={errorRecarga}
          recargando={recargando}
          onRecargar={() => void cargar('silencioso')}
        />
      </div>

      {contenido}
    </div>
  );
};

export default AgendaComandas;
