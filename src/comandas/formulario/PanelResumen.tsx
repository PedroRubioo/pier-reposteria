import type { MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CalendarClock, Images, Loader2, Package, Save, User } from 'lucide-react';
import { fechaLarga, horaLegible, moneda } from '../utilidades';
import { BOTON_PRIMARIO, BOTON_SECUNDARIO } from './estilos';
import { esFechaValida, esHoraValida, horaDeMarca } from './fechas';
import { conMayuscula, plural } from './formato';
import type { Totales } from './modelo';

interface PanelResumenProps {
  esEdicion: boolean;
  /** Edición con cambios que todavía no se guardan */
  hayCambios: boolean;
  clienteNombre: string;
  fechaEntrega: string;
  horaEntrega: string;
  anioActual: number;
  numRenglones: number;
  numPiezas: number;
  numImagenes: number;
  totales: Totales;
  guardando: boolean;
  /** Imágenes en cola o subiéndose */
  subiendo: number;
  /** Errores del formulario que ya se están mostrando */
  numErrores: number;
  /** Lo que respondió el servidor al intentar guardar */
  erroresServidor: string[];
  /** Alta: cuándo se guardó el borrador por última vez */
  borradorEn: string | null;
  volverA: string;
  /** Clic en "Salir sin guardar": la página puede pedir confirmación */
  onSalir: (e: MouseEvent<HTMLAnchorElement>) => void;
  onIrAlError: () => void;
}

const FILA = 'flex items-baseline justify-between gap-3';

// Resumen siempre a la vista (fijo a la derecha en pantallas anchas, al
// final en teléfono) con el botón de guardar y lo que impide guardar.
export default function PanelResumen({
  esEdicion,
  hayCambios,
  clienteNombre,
  fechaEntrega,
  horaEntrega,
  anioActual,
  numRenglones,
  numPiezas,
  numImagenes,
  totales,
  guardando,
  subiendo,
  numErrores,
  erroresServidor,
  borradorEn,
  volverA,
  onSalir,
  onIrAlError,
}: PanelResumenProps) {
  const cliente = clienteNombre.trim();
  // Guardar con fotos a medio subir dejaría la comanda sin ellas
  const esperandoImagenes = subiendo > 0;
  const fechaOk = esFechaValida(fechaEntrega);
  const hora = horaEntrega.slice(0, 5);
  const horaOk = esHoraValida(hora);

  return (
    <div className="tarjeta-admin space-y-4 p-5 anim-aparicion">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-wide text-gray-400">Resumen</p>
        <p className="mt-1 flex items-center gap-2 text-base font-bold text-gray-800">
          <User size={16} className="flex-shrink-0 text-gray-400" aria-hidden="true" />
          <span className="truncate">{cliente || 'Falta el nombre del cliente'}</span>
        </p>
        <p className="mt-1 flex items-start gap-2 text-sm text-gray-600">
          <CalendarClock size={16} className="mt-0.5 flex-shrink-0 text-gray-400" aria-hidden="true" />
          <span>
            {fechaOk ? conMayuscula(fechaLarga(fechaEntrega, anioActual)) : 'Falta la fecha de entrega'}
            {fechaOk && horaOk ? ` · ${horaLegible(hora)}` : ''}
          </span>
        </p>
        <p className="mt-1 flex items-center gap-2 text-sm text-gray-600">
          <Package size={16} className="flex-shrink-0 text-gray-400" aria-hidden="true" />
          {numRenglones === 0 ? 'Sin productos todavía' : `${plural(numRenglones, 'renglón', 'renglones')} · ${plural(numPiezas, 'pieza', 'piezas')}`}
        </p>
        <p className="mt-1 flex items-center gap-2 text-sm text-gray-600">
          <Images size={16} className="flex-shrink-0 text-gray-400" aria-hidden="true" />
          {numImagenes === 0 ? 'Sin imágenes de referencia' : plural(numImagenes, 'imagen', 'imágenes')}
        </p>
      </div>

      <dl className="space-y-1.5 border-t border-gray-100 pt-4 text-sm">
        <div className={FILA}>
          <dt className="text-gray-600">Total</dt>
          <dd className="text-lg font-bold tabular-nums text-gray-900">{moneda(totales.total / 100)}</dd>
        </div>
        <div className={FILA}>
          <dt className="text-gray-600">Anticipo</dt>
          <dd className="tabular-nums text-gray-800">{moneda(totales.anticipo / 100)}</dd>
        </div>
        <div className={FILA}>
          <dt className="text-gray-600">Saldo al recoger</dt>
          <dd className="font-semibold tabular-nums text-gray-800">{moneda(totales.saldo / 100)}</dd>
        </div>
      </dl>

      {erroresServidor.length > 0 && (
        <div id="errores-servidor" role="alert" className="scroll-mt-6 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <p className="flex items-center gap-1.5 font-semibold">
            <AlertCircle size={16} aria-hidden="true" /> No se pudo guardar
          </p>
          <ul className="mt-1.5 list-disc space-y-0.5 pl-5">
            {erroresServidor.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        </div>
      )}

      {numErrores > 0 && (
        <button
          type="button"
          onClick={onIrAlError}
          className="flex w-full items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-left text-sm font-medium text-red-700 transition-colors hover:bg-red-100 presionable"
        >
          <span className="flex items-center gap-1.5">
            <AlertCircle size={16} className="flex-shrink-0" aria-hidden="true" />
            {numErrores === 1 ? 'Revisa 1 campo marcado' : `Revisa ${numErrores} campos marcados`}
          </span>
          <span className="flex-shrink-0 font-bold underline-offset-2 hover:underline">Ir al primero</span>
        </button>
      )}

      {esperandoImagenes && (
        <p id="aviso-subida" className="flex items-start gap-2 text-sm text-gray-600">
          <Loader2 size={16} className="mt-0.5 flex-shrink-0 animate-spin text-pier-verde-oscuro" aria-hidden="true" />
          <span>
            {subiendo === 1 ? 'Subiendo 1 imagen…' : `Subiendo ${subiendo} imágenes…`} Podrás guardar en cuanto termine.
          </span>
        </p>
      )}

      <div className="space-y-2">
        <button
          type="submit"
          disabled={guardando || esperandoImagenes}
          aria-describedby={esperandoImagenes ? 'aviso-subida' : undefined}
          className={`${BOTON_PRIMARIO} min-h-[3rem] w-full text-base`}
        >
          {guardando ? (
            <>
              <Loader2 size={18} className="animate-spin" aria-hidden="true" /> Guardando…
            </>
          ) : (
            <>
              <Save size={18} aria-hidden="true" /> {esEdicion ? 'Guardar cambios' : 'Guardar comanda'}
            </>
          )}
        </button>
        <Link to={volverA} onClick={onSalir} className={`${BOTON_SECUNDARIO} min-h-[2.75rem] w-full`}>
          <ArrowLeft size={16} aria-hidden="true" />{' '}
          {esEdicion ? (hayCambios ? 'Salir sin guardar' : 'Volver a la comanda') : 'Volver a comandas'}
        </Link>
      </div>

      {!esEdicion && (
        <p className="text-center text-[11px] leading-snug text-gray-400">
          {borradorEn
            ? `Borrador guardado en esta pestaña a las ${horaDeMarca(borradorEn)}. Si recargas, lo recuperas.`
            : 'Lo que captures se guarda como borrador en esta pestaña.'}
        </p>
      )}
    </div>
  );
}
