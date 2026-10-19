import { useState } from 'react';
import type { ResenaApi } from '../api/tipos';
import { useRecurso } from '../api/useRecurso';
import { Esqueleto } from '../componentes/Esqueleto';
import { EstadoError } from '../componentes/EstadoError';
import { Segmentado } from '../componentes/Segmentado';
import { ElementoAnimado, ListaAnimada } from '../movimiento/ListaAnimada';
import { ESTRELLAS, obtenerResenasProducto } from './api';
import type { Estrella } from './api';
import { TarjetaOpinion } from './TarjetaOpinion';
import type { EstadoUtil } from './TarjetaOpinion';

// «Todas las opiniones (N)» (§4.3), dentro del diálogo: GET
// /api/resenas/producto/:id al abrirlo, con orden (recientes o más útiles)
// y filtro por estrellas. Filtrar no vuelve a pedir nada: las que salen se
// desvanecen y las demás se acomodan (layout con 30 o menos).

type OrdenOpiniones = 'recientes' | 'utiles';

const ORDENES_OPINION: { valor: OrdenOpiniones; texto: string }[] = [
  { valor: 'recientes', texto: 'Recientes' },
  { valor: 'utiles', texto: 'Más útiles' },
];

const TODAS = 'todas';

interface Props {
  productoId: number;
  /** Con qué calificación abre (desde las barras del resumen) o null para todas */
  estrellaInicial: Estrella | null;
  esPropia: (resena: ResenaApi) => boolean;
  utilDe: (resena: ResenaApi) => EstadoUtil | null;
  onUtil: (resena: ResenaApi) => void;
}

export function TodasLasOpiniones({ productoId, estrellaInicial, esPropia, utilDe, onUtil }: Props) {
  const resenas = useRecurso((signal) => obtenerResenasProducto(productoId, signal), [productoId]);
  const [orden, setOrden] = useState<OrdenOpiniones>('recientes');
  const [estrella, setEstrella] = useState<Estrella | null>(estrellaInicial);

  if (resenas.error && !resenas.datos) {
    return <EstadoError titulo="No pudimos cargar las opiniones" mensaje={resenas.error} onReintentar={resenas.recargar} />;
  }

  if (!resenas.datos) {
    return (
      <div aria-hidden="true" className="space-y-6 py-2">
        <Esqueleto className="h-9 w-56 rounded-xl" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex gap-3">
            <Esqueleto className="h-10 w-10 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2">
              <Esqueleto className="h-4 w-1/3 rounded" />
              <Esqueleto className="h-3 w-1/4 rounded" />
              <Esqueleto className="h-4 w-full rounded" />
              <Esqueleto className="h-4 w-4/5 rounded" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  const lista = resenas.datos;
  const conteo = (valor: Estrella): number => lista.filter((resena) => resena.rating === valor).length;
  const opcionesEstrella = [
    { valor: TODAS, texto: 'Todas', contador: lista.length },
    ...ESTRELLAS.filter((valor) => conteo(valor) > 0 || valor === estrella).map((valor) => ({
      valor: String(valor),
      texto: valor === 1 ? '1 estrella' : `${valor} estrellas`,
      contador: conteo(valor),
    })),
  ];

  const filtradas = estrella === null ? lista : lista.filter((resena) => resena.rating === estrella);
  // El servidor las manda de la más reciente a la más vieja. «Más útiles» usa el conteo
  // con el que se abrió: marcar una aquí no la cambia de lugar
  const visibles =
    orden === 'utiles'
      ? [...filtradas].sort(
          (a, b) => (b.util_count ?? 0) - (a.util_count ?? 0) || Date.parse(b.created_at) - Date.parse(a.created_at),
        )
      : filtradas;

  return (
    <div>
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <Segmentado
          etiqueta="Ordenar opiniones"
          opciones={ORDENES_OPINION}
          valor={orden}
          onCambio={(valor) => setOrden(valor === 'utiles' ? 'utiles' : 'recientes')}
        />
        <Segmentado
          etiqueta="Filtrar por calificación"
          opciones={opcionesEstrella}
          valor={estrella === null ? TODAS : String(estrella)}
          onCambio={(valor) => setEstrella(ESTRELLAS.find((e) => String(e) === valor) ?? null)}
        />
      </div>

      {visibles.length === 0 ? (
        <p className="py-10 text-center text-[15px] text-gray-600">
          {lista.length === 0 ? 'Este producto aún no tiene opiniones publicadas.' : 'No hay opiniones con esa calificación.'}
        </p>
      ) : (
        <ListaAnimada como="ul" className="mt-2 divide-y divide-black/5">
          {visibles.map((resena, i) => {
            const propia = esPropia(resena);
            return (
              <ElementoAnimado key={resena.id} indice={i} layout={visibles.length <= 30}>
                <TarjetaOpinion
                  resena={resena}
                  propia={propia}
                  util={propia ? null : utilDe(resena)}
                  onUtil={() => onUtil(resena)}
                />
              </ElementoAnimado>
            );
          })}
        </ListaAnimada>
      )}
    </div>
  );
}
