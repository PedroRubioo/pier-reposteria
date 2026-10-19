import { useId, useState } from 'react';
import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { ChevronDown } from 'lucide-react';
import { Desplegable } from '../movimiento/Desplegable';
import { CAMPO, ETIQUETA_CAMPO, PRESIONABLE } from '../movimiento/clases';
import { RESORTE } from '../movimiento/tokens';
import { legible } from '../utilidades/texto';
import type { OpcionesFiltro } from './api';
import { AvisoParcial } from './AvisoParcial';
import { ORDENES } from './filtros';
import type { FiltrosLocales, Orden } from './filtros';
import { GrupoOpciones } from './GrupoOpciones';
import type { OpcionGrupo } from './GrupoOpciones';
import { RangoPrecio } from './RangoPrecio';

// Filtros del catálogo (§4.2). En escritorio es la columna izquierda, con
// cada sección plegable (Desplegable y la flecha que gira); en teléfono y
// tableta va dentro de la hoja «Filtros y orden», con el orden arriba (las
// categorías allí son las pestañas de la barra). Todo es local: cambiar un
// filtro no vuelve a pedir nada al servidor.

interface Props {
  variante: 'lateral' | 'hoja';
  /** null mientras carga /api/filtros (o si falló) */
  opciones: OpcionesFiltro | null;
  errorOpciones: string | null;
  onReintentarOpciones: () => void;
  filtros: FiltrosLocales;
  onFiltros: (filtros: FiltrosLocales) => void;
  /** Mínimo y máximo reales del catálogo; null mientras cargan los productos */
  limites: { min: number; max: number } | null;
  /** Solo en el lateral */
  categorias?: { opciones: readonly OpcionGrupo[]; valor: string; onCambio: (valor: string) => void };
  /** Solo en la hoja */
  orden?: { valor: Orden; onCambio: (orden: Orden) => void };
}

export function PanelFiltros({
  variante,
  opciones,
  errorOpciones,
  onReintentarOpciones,
  filtros,
  onFiltros,
  limites,
  categorias,
  orden,
}: Props) {
  const lateral = variante === 'lateral';
  const idSabor = useId();
  const idTamano = useId();
  const idTipo = useId();

  const selector = (id: string, etiqueta: string, valores: readonly string[], valor: string | null, cambiar: (v: string | null) => void) => (
    <div>
      <label htmlFor={id} className={ETIQUETA_CAMPO}>
        {etiqueta}
      </label>
      <select id={id} className={CAMPO} value={valor ?? ''} onChange={(e) => cambiar(e.target.value || null)}>
        <option value="">Todos</option>
        {valor !== null && !valores.includes(valor) && <option value={valor}>{legible(valor)}</option>}
        {valores.map((v) => (
          <option key={v} value={v}>
            {legible(v)}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <div className={lateral ? 'space-y-1' : 'space-y-6'}>
      {orden && (
        <Seccion titulo="Ordenar por" lateral={lateral}>
          <GrupoOpciones
            opciones={ORDENES}
            valor={orden.valor}
            onCambio={(v) => orden.onCambio(ORDENES.find((o) => o.valor === v)?.valor ?? 'destacados')}
            etiqueta="Ordenar por"
            columnas={2}
          />
        </Seccion>
      )}

      {categorias && (
        <Seccion titulo="Categorías" lateral={lateral}>
          <GrupoOpciones
            opciones={categorias.opciones}
            valor={categorias.valor}
            onCambio={categorias.onCambio}
            etiqueta="Categorías"
            compacto={lateral}
          />
        </Seccion>
      )}

      <Seccion titulo="Sabor, tamaño y tipo" lateral={lateral}>
        {opciones ? (
          <div className="space-y-3">
            {selector(idSabor, 'Sabor', opciones.sabores, filtros.sabor, (sabor) => onFiltros({ ...filtros, sabor }))}
            {selector(idTamano, 'Tamaño', opciones.tamanos, filtros.tamano, (tamano) => onFiltros({ ...filtros, tamano }))}
            {selector(idTipo, 'Tipo', opciones.tipos, filtros.tipo, (tipo) => onFiltros({ ...filtros, tipo }))}
          </div>
        ) : errorOpciones ? (
          <AvisoParcial texto="No pudimos cargar los sabores, tamaños y tipos." onReintentar={onReintentarOpciones} />
        ) : (
          <div className="space-y-3" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <div key={i}>
                <div className="esqueleto mb-1.5 h-4 w-16 rounded" />
                <div className="esqueleto h-11 w-full rounded-xl" />
              </div>
            ))}
          </div>
        )}
      </Seccion>

      <Seccion titulo="Precio" lateral={lateral}>
        {limites ? (
          <RangoPrecio
            minimo={limites.min}
            maximo={limites.max}
            valor={filtros.precio}
            onCambio={(precio) => onFiltros({ ...filtros, precio })}
            compacto={lateral}
          />
        ) : (
          <div className="esqueleto h-24 w-full rounded-xl" aria-hidden="true" />
        )}
      </Seccion>
    </div>
  );
}

/** En el lateral, plegable con su flecha; en la hoja, un título fijo */
function Seccion({ titulo, lateral, children }: { titulo: string; lateral: boolean; children: ReactNode }) {
  const [abierta, setAbierta] = useState(true);
  const idContenido = useId();

  if (!lateral) {
    return (
      <section>
        <h3 className="mb-2 text-[15px] font-semibold text-gray-900">{titulo}</h3>
        {children}
      </section>
    );
  }

  return (
    <section className="border-b border-black/5 pb-2 last:border-b-0">
      <h3>
        <button
          type="button"
          aria-expanded={abierta}
          aria-controls={idContenido}
          onClick={() => setAbierta((v) => !v)}
          className={`flex h-11 w-full items-center justify-between rounded-xl px-1 text-left text-[15px] font-semibold text-gray-900 hover:text-pier-verde-oscuro ${PRESIONABLE}`}
        >
          {titulo}
          <motion.span
            aria-hidden="true"
            className="inline-flex text-gray-500"
            initial={false}
            animate={{ rotate: abierta ? 180 : 0 }}
            transition={RESORTE.ui}
          >
            <ChevronDown size={18} />
          </motion.span>
        </button>
      </h3>
      <Desplegable abierto={abierta} id={idContenido} className="block px-1 pb-3 pt-1">
        {children}
      </Desplegable>
    </section>
  );
}
