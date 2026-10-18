import { useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { ArrowDown, ArrowUp, ChevronRight, Plus, Trash2 } from 'lucide-react';
import type { CampoLista } from '../../../sitio/tipos';
import { esObjeto, valorNuevo } from '../../../sitio/normalizar';
import { urlImagen } from '../../../sitio/imagenesLocales';
import { rutaATexto } from './borrador';
import type { Segmento } from './borrador';
import { aTexto, conMayuscula, hayErrorEn } from './formulario';
import type { EdicionBloque } from './formulario';
import { MensajeError } from './EnvolturaCampo';

// Lista del formulario (diapositivas, tarjetas, preguntas, personas…):
// agregar, quitar con confirmación y subir/bajar, dentro de los límites del
// esquema. Los elementos con subcampos se pliegan (título y miniatura en la
// cabecera); un elemento con errores del backend se abre solo. Los campos
// de cada elemento los pinta el formulario (renderElemento).

interface PropsEditorLista {
  campo: CampoLista;
  valor: unknown;
  ruta: readonly Segmento[];
  edicion: EdicionBloque;
  /** Campos de un elemento; `nombre` es su nombre accesible ("Valor 3") */
  renderElemento: (valor: unknown, ruta: readonly Segmento[], nombre: string) => ReactNode;
}

// Claves estables por elemento: al quitar o mover, cada elemento conserva lo
// que se escribe en él y si está abierto o plegado
let ultimaClave = 0;
const nuevaClave = (): string => {
  ultimaClave += 1;
  return `elemento-${ultimaClave}`;
};

function intercambiar<T>(lista: readonly T[], a: number, b: number): T[] {
  const copia = lista.slice();
  [copia[a], copia[b]] = [copia[b], copia[a]];
  return copia;
}

const comoLista = (valor: unknown): unknown[] => (Array.isArray(valor) ? valor : []);

function BotonIcono({
  etiqueta,
  onClick,
  disabled = false,
  peligro = false,
  children,
}: {
  etiqueta: string;
  onClick: () => void;
  disabled?: boolean;
  peligro?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={etiqueta}
      title={etiqueta}
      className={`flex h-8 w-8 items-center justify-center rounded-lg text-stone-400 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-acento/40 disabled:cursor-not-allowed disabled:opacity-30 ${
        peligro ? 'hover:bg-red-50 hover:text-red-600' : 'hover:bg-stone-100 hover:text-stone-700'
      } disabled:hover:bg-transparent disabled:hover:text-stone-400`}
    >
      {children}
    </button>
  );
}

export default function EditorLista({ campo, valor, ruta, edicion, renderElemento }: PropsEditorLista) {
  const id = useId();
  const elementos = comoLista(valor);
  const [claves, setClaves] = useState<string[]>(() => elementos.map(() => nuevaClave()));
  const [abiertos, setAbiertos] = useState<ReadonlySet<string>>(() => new Set());
  const [porQuitar, setPorQuitar] = useState<string | null>(null);
  const [enfocar, setEnfocar] = useState<string | null>(null);
  const titulo = useRef<HTMLHeadingElement>(null);

  // La lista cambió desde fuera (deshacer, descartar, publicar): una clave por elemento
  let vigentes = claves;
  if (vigentes.length !== elementos.length) {
    vigentes = elementos.map((_, indice) => claves[indice] ?? nuevaClave());
    setClaves(vigentes);
  }

  // Elemento recién agregado: a la vista y con el foco en su primer campo
  useEffect(() => {
    if (!enfocar) return;
    const contenedor = document.getElementById(`${id}-${enfocar}`);
    contenedor?.scrollIntoView({ block: 'nearest' });
    contenedor?.querySelector<HTMLElement>('input:not([type="file"]), textarea, select')?.focus();
    setEnfocar(null);
  }, [enfocar, id]);

  const { elemento: forma, nombreElemento: nombre } = campo;
  const esTexto = forma.tipo === 'texto';
  const fijo = campo.min === campo.max;
  const lleno = elementos.length >= campo.max;
  const enMinimo = elementos.length <= campo.min;
  const campoFoto = forma.tipo === 'grupo' ? Object.keys(forma.campos).find((clave) => forma.campos[clave].tipo === 'imagen') : undefined;
  const errorLista = edicion.errores[rutaATexto(ruta)];

  const tituloDe = (elemento: unknown, indice: number): string => {
    let propio = '';
    if (esTexto) propio = aTexto(elemento);
    else if (campo.campoTitulo && esObjeto(elemento)) propio = aTexto(elemento[campo.campoTitulo]);
    return propio.trim() || `${conMayuscula(nombre)} ${indice + 1}`;
  };

  const agregar = () => {
    if (lleno) return;
    const clave = nuevaClave();
    setClaves([...vigentes, clave]);
    setAbiertos((previos) => new Set(previos).add(clave));
    setEnfocar(clave);
    const nuevo = valorNuevo(forma);
    edicion.actualizar(ruta, (actual) => [...comoLista(actual), nuevo], true);
  };

  const quitar = (indice: number) => {
    setClaves(vigentes.filter((_, i) => i !== indice));
    setPorQuitar(null);
    edicion.actualizar(ruta, (actual) => comoLista(actual).filter((_, i) => i !== indice), true);
    // El elemento desaparece: el foco vuelve al título de la lista
    titulo.current?.focus();
  };

  const mover = (indice: number, destino: number) => {
    setClaves(intercambiar(vigentes, indice, destino));
    edicion.actualizar(ruta, (actual) => intercambiar(comoLista(actual), indice, destino), true);
  };

  const alternar = (clave: string) =>
    setAbiertos((previos) => {
      const siguientes = new Set(previos);
      if (!siguientes.delete(clave)) siguientes.add(clave);
      return siguientes;
    });

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <h4 ref={titulo} tabIndex={-1} className="text-sm font-semibold text-stone-800 focus:outline-none">
          {campo.etiqueta}
        </h4>
        <span className="text-xs tabular-nums text-stone-400">
          {fijo ? elementos.length : `${elementos.length} de ${campo.max}`}
        </span>
      </div>
      {campo.ayuda && <p className="text-xs text-stone-500">{campo.ayuda}</p>}
      {errorLista && <MensajeError texto={errorLista} />}

      {elementos.length === 0 ? (
        <p className="rounded-xl border border-dashed border-stone-200 px-3 py-4 text-center text-sm text-stone-500">
          La lista está vacía.
        </p>
      ) : (
        <ol className="space-y-2">
          {elementos.map((elemento, indice) => {
            const clave = vigentes[indice];
            const rutaElemento = [...ruta, indice];
            const conError = hayErrorEn(edicion.errores, rutaATexto(rutaElemento));
            const nombreElemento = tituloDe(elemento, indice);
            const numero = `${nombre} ${indice + 1}`;
            const abierto = esTexto || abiertos.has(clave) || conError;
            const foto = campoFoto && esObjeto(elemento) ? urlImagen(aTexto(elemento[campoFoto]), 120) : null;

            const acciones = (
              <div className="flex shrink-0 items-center">
                <BotonIcono etiqueta={`Subir ${numero}`} disabled={indice === 0} onClick={() => mover(indice, indice - 1)}>
                  <ArrowUp size={15} aria-hidden="true" />
                </BotonIcono>
                <BotonIcono
                  etiqueta={`Bajar ${numero}`}
                  disabled={indice === elementos.length - 1}
                  onClick={() => mover(indice, indice + 1)}
                >
                  <ArrowDown size={15} aria-hidden="true" />
                </BotonIcono>
                {!fijo && (
                  <BotonIcono etiqueta={`Quitar ${numero}`} disabled={enMinimo} peligro onClick={() => setPorQuitar(clave)}>
                    <Trash2 size={15} aria-hidden="true" />
                  </BotonIcono>
                )}
              </div>
            );

            const confirmacion = porQuitar === clave && (
              <div
                role="group"
                aria-label={`Confirmar: quitar ${numero}`}
                className="flex flex-wrap items-center gap-2 border-t border-red-100 bg-red-50 px-3 py-2"
              >
                <p className="min-w-0 flex-1 text-sm text-red-800">
                  ¿Quitar «<span className="font-semibold">{nombreElemento}</span>»?
                </p>
                <button
                  type="button"
                  autoFocus
                  onClick={() => setPorQuitar(null)}
                  className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => quitar(indice)}
                  className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                >
                  Quitar
                </button>
              </div>
            );

            if (esTexto) {
              return (
                <li key={clave} id={`${id}-${clave}`} className={`rounded-xl ${porQuitar === clave ? 'border border-red-100' : ''}`}>
                  <div className="flex items-start gap-1">
                    <div className="min-w-0 flex-1">{renderElemento(elemento, rutaElemento, conMayuscula(numero))}</div>
                    <div className="pt-0.5">{acciones}</div>
                  </div>
                  {confirmacion}
                </li>
              );
            }

            return (
              <li
                key={clave}
                id={`${id}-${clave}`}
                className={`overflow-hidden rounded-xl border bg-white ${conError ? 'border-red-300' : 'border-stone-200'}`}
              >
                <div className="flex items-center gap-1 pl-1 pr-1">
                  <button
                    type="button"
                    onClick={() => alternar(clave)}
                    aria-expanded={abierto}
                    aria-controls={`${id}-${clave}-campos`}
                    className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-1.5 py-2 text-left hover:bg-stone-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-acento/40"
                  >
                    <ChevronRight
                      size={16}
                      aria-hidden="true"
                      className={`shrink-0 text-stone-400 transition-transform ${abierto ? 'rotate-90' : ''}`}
                    />
                    <span className="flex h-5 min-w-[1.25rem] shrink-0 items-center justify-center rounded bg-stone-100 px-1 text-xs font-semibold tabular-nums text-stone-500">
                      {indice + 1}
                    </span>
                    {foto !== null &&
                      (foto ? (
                        <img src={foto} alt="" className="h-7 w-9 shrink-0 rounded object-cover" />
                      ) : (
                        <span aria-hidden="true" className="h-7 w-9 shrink-0 rounded bg-stone-100" />
                      ))}
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-stone-800">{nombreElemento}</span>
                    {conError && (
                      <span className="shrink-0 rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-600">
                        Revisar
                      </span>
                    )}
                  </button>
                  {acciones}
                </div>
                {confirmacion}
                {abierto && (
                  <div id={`${id}-${clave}-campos`} className="space-y-4 border-t border-stone-100 px-3 py-3">
                    {renderElemento(elemento, rutaElemento, nombreElemento)}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}

      {!fijo && (
        <button
          type="button"
          onClick={agregar}
          disabled={lleno}
          className="presionable flex w-full items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-stone-200 px-3 py-2 text-sm font-medium text-acento transition-colors hover:border-acento/40 hover:bg-acento/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-acento/40 disabled:cursor-not-allowed disabled:text-stone-400 disabled:hover:border-stone-200 disabled:hover:bg-transparent"
        >
          <Plus size={16} aria-hidden="true" />
          {lleno ? `Máximo ${campo.max}` : `Agregar ${nombre}`}
        </button>
      )}
    </div>
  );
}
