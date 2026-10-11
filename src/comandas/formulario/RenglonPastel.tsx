import { Cake } from 'lucide-react';
import type { Opcion, TipoOpcion } from '../tipos';
import { moneda } from '../utilidades';
import Campo from './Campo';
import CampoTexto from './CampoTexto';
import ControlesRenglon from './ControlesRenglon';
import EntradaMonto from './EntradaMonto';
import Selector from './Selector';
import SelectorCantidad from './SelectorCantidad';
import { describir } from './estilos';
import { mismoTexto } from './formato';
import { LIMITES, OPCIONES_PASTEL, leerCentavos, leerEntero } from './modelo';
import type { CampoPastel, PastelForm } from './modelo';

interface RenglonPastelProps {
  renglon: PastelForm;
  /** Número entre los pasteles de la comanda: "Pastel 1", "Pastel 2"… */
  numero: number;
  posicion: number;
  totalRenglones: number;
  opciones: Record<TipoOpcion, Opcion[]>;
  errorDe: (clave: string) => string | undefined;
  onCambio: (campo: CampoPastel, valor: string) => void;
  onMover: (direccion: -1 | 1) => void;
  onQuitar: () => void;
}

const ETIQUETAS: Record<TipoOpcion, { etiqueta: string; elige: string }> = {
  sabor: { etiqueta: 'Sabor', elige: 'Elige el sabor' },
  tamano: { etiqueta: 'Tamaño', elige: 'Elige el tamaño' },
  forma: { etiqueta: 'Forma', elige: 'Elige la forma' },
  decoracion: { etiqueta: 'Decoración', elige: 'Elige la decoración' },
};

interface OpcionLista {
  valor: string;
  etiqueta: string;
}

/**
 * Opciones activas del catálogo y, si el renglón trae un valor que ya no
 * se ofrece (comanda capturada antes de desactivarlo), ese valor también,
 * marcado, para poder conservarlo.
 */
function opcionesDe(activas: Opcion[], actual: string, previo: string | null): OpcionLista[] {
  const lista: OpcionLista[] = activas.map((o) => ({ valor: o.nombre, etiqueta: o.nombre }));
  for (const extra of [previo, actual]) {
    if (!extra || lista.some((o) => o.valor === extra)) continue;
    const sigueActiva = activas.some((o) => mismoTexto(o.nombre, extra));
    lista.push({ valor: extra, etiqueta: sigueActiva ? extra : `${extra} (ya no se ofrece)` });
  }
  return lista;
}

const PISOS = [1, 2, 3, 4, 5, 6];

// Tarjeta de un pastel personalizado: opciones del catálogo, pisos,
// colores, leyenda, descripción, insumos, cantidad y precio.
export default function RenglonPastel({
  renglon,
  numero,
  posicion,
  totalRenglones,
  opciones,
  errorDe,
  onCambio,
  onMover,
  onQuitar,
}: RenglonPastelProps) {
  const id = (campo: string) => `campo-${renglon.clave}.${campo}`;
  const error = (campo: string) => errorDe(`${renglon.clave}.${campo}`);

  const cantidad = leerEntero(renglon.cantidad);
  const precio = leerCentavos(renglon.precio_unitario);
  const subtotal = cantidad !== null && precio !== null && !Number.isNaN(precio) ? cantidad * precio : null;
  const titulo = `Pastel ${numero}`;
  const resumen = [renglon.sabor && `Pastel ${renglon.sabor}`, renglon.tamano].filter(Boolean).join(' · ');

  return (
    <article
      id={`renglon-${renglon.clave}`}
      aria-labelledby={`${renglon.clave}-titulo`}
      className="scroll-mt-6 overflow-hidden rounded-2xl border border-l-4 border-gray-200 border-l-pier-dorado bg-white anim-aparicion"
    >
      {/* En pantallas angostas los botones bajan a otra línea y el resumen queda legible */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 bg-pier-arena/40 px-3 py-2.5 sm:px-4">
        <div className="flex min-w-[11rem] flex-1 items-center gap-2.5">
          <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-pier-dorado/15 text-pier-dorado-oscuro">
            <Cake size={18} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h4 id={`${renglon.clave}-titulo`} className="font-bold text-gray-800">
              {titulo}
            </h4>
            <p className="truncate text-xs text-gray-500">{resumen || 'Pastel personalizado'}</p>
          </div>
        </div>
        <ControlesRenglon
          clave={renglon.clave}
          etiqueta={titulo}
          puedeSubir={posicion > 0}
          puedeBajar={posicion < totalRenglones - 1}
          onMover={onMover}
          onQuitar={onQuitar}
        />
      </header>

      <div className="grid grid-cols-1 gap-4 p-3 sm:grid-cols-2 sm:p-4">
        {OPCIONES_PASTEL.map((tipo) => {
          const lista = opcionesDe(opciones[tipo], renglon[tipo], renglon.previos?.[tipo] ?? null);
          const err = error(tipo);
          const sinOpciones = lista.length === 0;
          return (
            <Campo
              key={tipo}
              id={id(tipo)}
              etiqueta={ETIQUETAS[tipo].etiqueta}
              error={err}
              ayuda={sinOpciones ? 'No hay opciones activas: pide a gerencia que las agregue en Opciones.' : undefined}
            >
              <Selector
                id={id(tipo)}
                valor={renglon[tipo]}
                onCambio={(v) => onCambio(tipo, v)}
                error={err}
                describedBy={describir(id(tipo), err, sinOpciones)}
              >
                <option value="" disabled>
                  {ETIQUETAS[tipo].elige}
                </option>
                {lista.map((o) => (
                  <option key={o.valor} value={o.valor}>
                    {o.etiqueta}
                  </option>
                ))}
              </Selector>
            </Campo>
          );
        })}

        <Campo id={id('num_pisos')} etiqueta="Pisos" error={error('num_pisos')}>
          <Selector
            id={id('num_pisos')}
            valor={renglon.num_pisos}
            onCambio={(v) => onCambio('num_pisos', v)}
            error={error('num_pisos')}
            describedBy={describir(id('num_pisos'), error('num_pisos'), false)}
          >
            {PISOS.map((n) => (
              <option key={n} value={String(n)}>
                {n === 1 ? '1 piso' : `${n} pisos`}
              </option>
            ))}
          </Selector>
        </Campo>

        <CampoTexto
          id={id('color_fondo')}
          etiqueta="Pared o fondo"
          opcional
          valor={renglon.color_fondo}
          onCambio={(v) => onCambio('color_fondo', v)}
          error={error('color_fondo')}
          maximo={LIMITES.colorFondo}
          placeholder="Ej. Rosa pastel con dorado"
        />

        <CampoTexto
          id={id('leyenda')}
          etiqueta="Leyenda"
          opcional
          valor={renglon.leyenda}
          onCambio={(v) => onCambio('leyenda', v)}
          error={error('leyenda')}
          maximo={LIMITES.leyenda}
          contador
          ayuda="Tal como se escribirá en el pastel"
          placeholder="Ej. ¡Feliz cumpleaños, Sofía!"
          className="sm:col-span-2"
        />

        <CampoTexto
          id={id('descripcion')}
          etiqueta="Descripción"
          opcional
          multilinea
          filas={3}
          valor={renglon.descripcion}
          onCambio={(v) => onCambio('descripcion', v)}
          error={error('descripcion')}
          maximo={LIMITES.descripcion}
          contador
          placeholder="Cómo lo quiere el cliente: diseño, detalles, figuras…"
          className="sm:col-span-2"
        />

        <CampoTexto
          id={id('insumos')}
          etiqueta="Insumos"
          opcional
          multilinea
          filas={2}
          valor={renglon.insumos}
          onCambio={(v) => onCambio('insumos', v)}
          error={error('insumos')}
          maximo={LIMITES.insumos}
          contador
          ayuda="Lo que decoración necesita conseguir: flores naturales, toppers, figuras…"
          className="sm:col-span-2"
        />

        <Campo id={id('cantidad')} etiqueta="Cantidad" error={error('cantidad')}>
          <SelectorCantidad
            id={id('cantidad')}
            valor={renglon.cantidad}
            min={1}
            max={LIMITES.pastelesPorRenglon}
            onCambio={(v) => onCambio('cantidad', v)}
            error={error('cantidad')}
            describedBy={describir(id('cantidad'), error('cantidad'), false)}
          />
        </Campo>

        <Campo id={id('precio_unitario')} etiqueta="Precio por pastel" error={error('precio_unitario')}>
          <EntradaMonto
            id={id('precio_unitario')}
            valor={renglon.precio_unitario}
            onCambio={(v) => onCambio('precio_unitario', v)}
            error={error('precio_unitario')}
            describedBy={describir(id('precio_unitario'), error('precio_unitario'), false)}
          />
        </Campo>
      </div>

      <footer className="flex items-center justify-end gap-2 border-t border-gray-100 px-3 py-2.5 text-sm sm:px-4">
        <span className="text-gray-500">Subtotal</span>
        <span className="font-bold tabular-nums text-gray-800">{subtotal !== null ? moneda(subtotal / 100) : '—'}</span>
      </footer>
    </article>
  );
}
