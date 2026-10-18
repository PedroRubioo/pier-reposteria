import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Printer, ReceiptText, RefreshCw } from 'lucide-react';
import Aviso from '../../components/admin/Aviso';
import Boton from '../../components/admin/Boton';
import EncabezadoPagina from '../../components/admin/EncabezadoPagina';
import EstadoVacio from '../../components/admin/EstadoVacio';
import FranjaKpi, { type CifraKpi } from '../../components/admin/FranjaKpi';
import Insignia from '../../components/admin/Insignia';
import { clasesTabla } from '../../components/admin/clasesTabla';
import { horaLegible } from '../../comandas/utilidades';
import { useAuth } from '../../context/AuthContext';
import {
  entero, esAborto, fechaLarga, hoyNegocio, pesos, sumarDias, textoError,
} from '../../direccion/componentes/ventas/utilidadesVentas';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import {
  pedirCorte, useAreaPersonal, type AreaPersonal, type CorteDia as Corte, type MovimientoCorte, type TipoMovimientoCorte,
  type TotalesCorte,
} from './turno';

// Corte del día (contrato Diseno_Panel_Personal.md §3.4): lo cobrado en
// comandas (anticipos, ajustes y saldos) y quién lo cobró, para cotejarlo con
// las notas y la caja. Lo montan el mostrador (/empleado/corte) y la gerencia
// (/gerencia/corte). El día vive en ?fecha=AAAA-MM-DD (por defecto, hoy): uno
// inválido o futuro se cambia por hoy sin pedirlo al servidor. Las cifras las
// calcula GET /api/turno/corte; el de hoy se refresca cada 60 s.

const INTERVALO_HOY_MS = 60_000;

const ETIQUETA_TIPO: Record<TipoMovimientoCorte, string> = {
  anticipo: 'Anticipo',
  ajuste_anticipo: 'Ajuste de anticipo',
  saldo: 'Saldo',
  cancelada: 'Comanda cancelada',
  pedido: 'Pedido entregado',
};

const CAMPO_DIA =
  'h-9 rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-900 focus:border-acento focus:outline-none focus:ring-1 focus:ring-acento';

// En pantalla los nombres no se parten (en teléfono la tabla se desliza de
// lado y cada renglón queda en una línea); al imprimir se parten para caber
// en la hoja (con letra más chica) y la tabla no se recorta
const CONTENEDOR_TABLA = `${clasesTabla.contenedorInterno} print:overflow-visible`;
const TABLA = `${clasesTabla.tabla} print:text-xs`;
const TD_PERSONA = `${clasesTabla.tdPrincipal} whitespace-nowrap print:whitespace-normal`;
const TD_NOMBRE = `${clasesTabla.td} whitespace-nowrap print:whitespace-normal`;
const TD_NUMERO_FUERTE = 'whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-stone-900';
const TD_NUMERO_INFORMATIVO = 'whitespace-nowrap px-4 py-3 text-right tabular-nums text-stone-500';

/** 'AAAA-MM-DD' que existe en el calendario (2026-02-31 no) */
const esDia = (valor: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(valor) && sumarDias(valor, 0) === valor;

/** "1 comanda", "3 comandas" */
const contar = (n: number, uno: string, varios: string): string => `${entero(n)} ${n === 1 ? uno : varios}`;

const cifrasCorte = (t: TotalesCorte | null): CifraKpi[] => {
  if (!t) return [];
  const notaAnticipos = contar(t.num_anticipos, 'comanda', 'comandas')
    + (t.num_ajustes > 0 ? ` · ${contar(t.num_ajustes, 'ajuste', 'ajustes')}` : '');
  return [
    { etiqueta: 'Cobrado en comandas', valor: pesos(t.cobrado), nota: 'Anticipos, ajustes y saldos' },
    { etiqueta: 'Anticipos', valor: pesos(t.anticipos + t.ajustes_anticipo), nota: notaAnticipos },
    { etiqueta: 'Saldos al entregar', valor: pesos(t.saldos), nota: contar(t.comandas_entregadas, 'entrega', 'entregas') },
    { etiqueta: 'Pedidos en línea entregados', valor: entero(t.pedidos_entregados), nota: 'Ya pagados en línea' },
  ];
};

/** La comanda o el pedido del movimiento, dentro del área; null si no hay a dónde ir */
const enlaceMovimiento = (area: AreaPersonal, m: MovimientoCorte): string | null => {
  if (m.tipo === 'pedido') {
    const numero = m.referencia.replace(/^#/, '');
    return m.pedido_id === null || numero === '' ? null : `${area}/pedidos?buscar=${encodeURIComponent(numero)}`;
  }
  return m.comanda_id === null ? null : `${area}/comandas/${m.comanda_id}`;
};

const RenglonesGrises = ({ cuantos }: { cuantos: number }) => (
  <div className="space-y-4 px-5 py-4" aria-hidden="true">
    {Array.from({ length: cuantos }, (_, i) => <div key={i} className="h-4 rounded bg-stone-100" />)}
  </div>
);

const CorteDia = () => {
  const area = useAreaPersonal();
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const [hoy, setHoy] = useState(hoyNegocio);

  const crudo = params.get('fecha');
  const fecha = crudo !== null && esDia(crudo) && crudo <= hoy ? crudo : hoy;
  const urlInvalida = crudo !== null && crudo !== fecha;

  const [corte, setCorte] = useState<Corte | null>(null);
  const [error, setError] = useState<string | null>(null);
  const idPersonas = useId();
  const idMovimientos = useId();

  // El campo «Día» guarda lo que se va tecleando; solo un día completo, que
  // exista y no sea futuro, cambia la URL. Si la URL cambia por otro lado
  // (atrás, un enlace), el campo la sigue.
  const [borrador, setBorrador] = useState(fecha);
  const [fechaDelCampo, setFechaDelCampo] = useState(fecha);
  if (fechaDelCampo !== fecha) {
    setFechaDelCampo(fecha);
    setBorrador(fecha);
  }

  const controlador = useRef<AbortController | null>(null);
  const secuencia = useRef(0);
  const enVuelo = useRef(false);

  // Un ?fecha= inválido o futuro se cambia por hoy (el día por defecto)
  useEffect(() => {
    if (!urlInvalida) return;
    setParams(
      (previos) => {
        const siguientes = new URLSearchParams(previos);
        siguientes.delete('fecha');
        return siguientes;
      },
      { replace: true },
    );
  }, [urlInvalida, setParams]);

  // Una sola consulta viva: la más reciente gana y cancela la anterior. Al
  // cambiar de día no se dejan a la vista las cifras del día anterior.
  const cargar = useCallback(async (silencioso: boolean) => {
    controlador.current?.abort();
    const ctrl = new AbortController();
    controlador.current = ctrl;
    const turno = ++secuencia.current;
    enVuelo.current = true;
    if (!silencioso) {
      setCorte(null);
      setError(null);
    }
    try {
      const nuevo = await pedirCorte(fecha, ctrl.signal);
      if (turno !== secuencia.current) return;
      setCorte(nuevo);
      setError(null);
    } catch (e) {
      if (esAborto(e) || turno !== secuencia.current) return;
      // Un refresco silencioso que falla conserva lo que hay en pantalla
      if (!silencioso) setError(textoError(e));
    } finally {
      if (turno === secuencia.current) enVuelo.current = false;
    }
  }, [fecha]);

  useEffect(() => {
    void cargar(false);
  }, [cargar]);

  useEffect(() => () => controlador.current?.abort(), []);

  // El corte de hoy sigue cambiando: se refresca solo. Si ya cambió el día y
  // la URL no fija uno, se pasa al nuevo día.
  useAutoRefresh(() => {
    const ahora = hoyNegocio();
    if (ahora !== hoy) {
      setHoy(ahora);
      return;
    }
    if (fecha === hoy && !enVuelo.current) void cargar(true);
  }, INTERVALO_HOY_MS);

  const alCambiarDia = (valor: string) => {
    setBorrador(valor);
    if (!esDia(valor) || valor > hoy || valor === fecha) return;
    setParams(
      (previos) => {
        const siguientes = new URLSearchParams(previos);
        if (valor === hoy) siguientes.delete('fecha');
        else siguientes.set('fecha', valor);
        return siguientes;
      },
      { replace: true },
    );
  };

  const totales = corte?.totales ?? null;
  // Los permisos y las marcas se deciden por el rol de la sesión
  const veReembolsos = user?.rol === 'gerencia' || user?.rol === 'direccion_general';
  const marcaPropia = user?.rol === 'empleado';
  const miId = Number(user?.id);

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Corte del día"
        subtitulo={fechaLarga(fecha)}
        acciones={
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <label className="flex items-center gap-2 text-sm font-medium text-stone-700">
              Día
              <input
                type="date"
                value={borrador}
                max={hoy}
                required
                onChange={(e) => alCambiarDia(e.target.value)}
                onBlur={() => setBorrador(fecha)}
                className={CAMPO_DIA}
              />
            </label>
            <Boton variante="secundario" icono={Printer} onClick={() => window.print()}>
              Imprimir
            </Boton>
          </div>
        }
      />

      {error ? (
        <Aviso
          tono="error"
          titulo="No pudimos cargar el corte"
          accion={
            <Boton variante="secundario" icono={RefreshCw} onClick={() => void cargar(false)} className="print:hidden">
              Reintentar
            </Boton>
          }
        >
          {error}
        </Aviso>
      ) : (
        <>
          <FranjaKpi cifras={cifrasCorte(totales)} cargando={totales === null} celdasCargando={4} etiqueta="Cifras del corte" />

          <div className="space-y-3">
            {totales && totales.num_cancelados > 0 && (
              <Aviso tono="aviso">
                {totales.num_cancelados === 1
                  ? 'Se canceló 1 comanda'
                  : `Se cancelaron ${entero(totales.num_cancelados)} comandas`}{' '}
                con anticipo por {pesos(totales.anticipos_cancelados)}. Si devolviste el dinero, réstalo de la caja.
              </Aviso>
            )}
            <Aviso tono="info">
              Estas cifras son solo de comandas. No incluyen la venta de vitrina, que el sistema no registra, ni la
              forma de pago (efectivo, tarjeta o transferencia). Cotéjalas con tus notas y la caja.
            </Aviso>
            {totales && veReembolsos && (
              <Aviso tono="info">
                Reembolsos resueltos este día: {entero(totales.reembolsos_resueltos)} por {pesos(totales.reembolsos_monto)}.
                {' '}Se devuelven por Stripe, no salen de caja.
              </Aviso>
            )}
          </div>

          <section aria-labelledby={idPersonas} className="tarjeta-admin min-w-0 overflow-hidden">
            <div className="border-b border-stone-200 px-5 py-4">
              <h2 id={idPersonas} className="text-[15px] font-semibold text-stone-900">Por persona</h2>
              <p className="mt-0.5 text-sm text-stone-500">Lo que cobró cada quien en comandas y los pedidos que entregó.</p>
            </div>
            {!corte ? (
              <RenglonesGrises cuantos={3} />
            ) : corte.por_persona.length === 0 ? (
              <EstadoVacio titulo="Nadie registró movimientos este día" />
            ) : (
              <div className={CONTENEDOR_TABLA}>
                <table className={TABLA}>
                  <thead className={clasesTabla.cabecera}>
                    <tr>
                      <th scope="col" className={clasesTabla.th}>Persona</th>
                      <th scope="col" className={clasesTabla.thNumero}>Anticipos</th>
                      <th scope="col" className={clasesTabla.thNumero}>Saldos</th>
                      <th scope="col" className={clasesTabla.thNumero}>Cobrado</th>
                      <th scope="col" className={clasesTabla.thNumero}>Pedidos entregados</th>
                    </tr>
                  </thead>
                  <tbody className={clasesTabla.cuerpo}>
                    {corte.por_persona.map((p, i) => (
                      <tr key={p.usuario_id ?? `sin-persona-${i}`} className={clasesTabla.fila}>
                        <td className={TD_PERSONA}>
                          {p.nombre || 'Sin registrar'}
                          {marcaPropia && p.usuario_id === miId && (
                            <span className="font-normal text-stone-500"> (tú)</span>
                          )}
                        </td>
                        <td className={clasesTabla.tdNumero}>{pesos(p.anticipos + p.ajustes_anticipo)}</td>
                        <td className={clasesTabla.tdNumero}>{pesos(p.saldos)}</td>
                        <td className={TD_NUMERO_FUERTE}>{pesos(p.cobrado)}</td>
                        <td className={clasesTabla.tdNumero}>{entero(p.pedidos_entregados)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section aria-labelledby={idMovimientos} className="tarjeta-admin min-w-0 overflow-hidden">
            <div className="border-b border-stone-200 px-5 py-4">
              <h2 id={idMovimientos} className="text-[15px] font-semibold text-stone-900">Movimientos</h2>
              <p className="mt-0.5 text-sm text-stone-500">En orden de hora, en hora de Huejutla.</p>
            </div>
            {!corte ? (
              <RenglonesGrises cuantos={4} />
            ) : corte.movimientos.length === 0 ? (
              <EstadoVacio icono={ReceiptText} titulo="Sin movimientos este día" />
            ) : (
              <div className={CONTENEDOR_TABLA}>
                <table className={TABLA}>
                  <thead className={clasesTabla.cabecera}>
                    <tr>
                      <th scope="col" className={clasesTabla.th}>Hora</th>
                      <th scope="col" className={clasesTabla.th}>Tipo</th>
                      <th scope="col" className={clasesTabla.th}>Referencia</th>
                      <th scope="col" className={clasesTabla.th}>Cliente</th>
                      <th scope="col" className={clasesTabla.th}>Persona</th>
                      <th scope="col" className={clasesTabla.thNumero}>Monto</th>
                    </tr>
                  </thead>
                  <tbody className={clasesTabla.cuerpo}>
                    {corte.movimientos.map((m, i) => {
                      const enlace = enlaceMovimiento(area, m);
                      // Solo anticipos, ajustes y saldos suman al cobro; lo demás se informa en gris
                      const informativo = m.tipo === 'pedido' || m.tipo === 'cancelada';
                      return (
                        <tr key={`${m.tipo}-${m.momento}-${i}`} className={clasesTabla.fila}>
                          <td className={`${clasesTabla.td} whitespace-nowrap tabular-nums`}>{horaLegible(m.hora)}</td>
                          <td className={clasesTabla.td}>
                            <Insignia>{ETIQUETA_TIPO[m.tipo]}</Insignia>
                          </td>
                          <td className={`${clasesTabla.td} whitespace-nowrap tabular-nums`}>
                            {enlace ? (
                              <Link to={enlace} className="font-medium text-acento hover:underline">
                                {m.referencia}
                              </Link>
                            ) : (
                              m.referencia
                            )}
                          </td>
                          <td className={TD_NOMBRE}>
                            {m.cliente || 'Sin nombre'}
                            {m.tipo === 'cancelada' && m.nota && (
                              <span className="mt-0.5 block max-w-xs whitespace-normal text-xs text-stone-500">Motivo: {m.nota}</span>
                            )}
                          </td>
                          <td className={TD_NOMBRE}>{m.usuario_nombre || 'Sin registrar'}</td>
                          <td className={informativo ? TD_NUMERO_INFORMATIVO : clasesTabla.tdNumero}>
                            {pesos(m.monto)}
                            {informativo && (
                              <span className="block text-xs font-normal">
                                {m.tipo === 'pedido' ? 'Pagado en línea' : 'Anticipo'}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};

export default CorteDia;
