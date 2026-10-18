import { useId, useState } from 'react';
import type { ChangeEvent } from 'react';
import type {
  Campo, CampoAnio, CampoBooleano, CampoEnlace, CampoEstilo, CampoGrupo, CampoIcono, CampoMapa, CampoNumero,
  CampoTexto, CampoTextoLargo,
} from '../../../sitio/tipos';
import { ENLACES_SUGERIDOS } from '../../../sitio/catalogo';
import { contarCaracteres, esEnlaceInterno, esObjeto, esUrlMapa, extraerUrlMapa } from '../../../sitio/normalizar';
import { rutaATexto } from './borrador';
import type { Segmento } from './borrador';
import { aTexto, claseEntrada, describir } from './formulario';
import type { EdicionBloque } from './formulario';
import EnvolturaCampo, { MensajeError } from './EnvolturaCampo';
import EditorImagen from './EditorImagen';
import EditorLista from './EditorLista';

// Formulario GENERADO desde el esquema de cada bloque (src/sitio/catalogo):
// un componente por tipo de campo. Los textos llevan contador con la misma
// cuenta que el backend y una revisión inmediata (largo, vacío, formato);
// el error del backend de ese campo, si lo hay, manda sobre la revisión.

interface PropsCampo<C extends Campo> {
  campo: C;
  valor: unknown;
  ruta: readonly Segmento[];
  edicion: EdicionBloque;
}

const PATRON_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const TIPO_ENTRADA = { texto: 'text', correo: 'email', telefono: 'tel', url: 'url' } as const;

/** Revisión inmediata de un texto (el backend vuelve a validar al publicar) */
function revisarTexto(campo: CampoTexto | CampoTextoLargo, texto: string, caracteres: number): string | null {
  if (caracteres > campo.max) return `Máximo ${campo.max} caracteres: sobran ${caracteres - campo.max}.`;
  const limpio = texto.trim();
  if (!limpio) return campo.opcional ? null : 'Este campo no puede quedar vacío.';
  if (campo.tipo === 'texto') {
    if (campo.formato === 'telefono' && !/^\d{10}$/.test(limpio)) return 'Escribe 10 dígitos, sin espacios ni guiones.';
    if (campo.formato === 'correo' && !PATRON_CORREO.test(limpio)) return 'Escribe un correo válido (nombre@dominio.com).';
    if (campo.formato === 'url' && !/^https:\/\/\S+$/.test(limpio)) return 'Escribe la dirección completa: empieza con https://';
  }
  return null;
}

function CampoTextoEditor({
  campo,
  valor,
  ruta,
  edicion,
  etiquetaOculta,
}: PropsCampo<CampoTexto | CampoTextoLargo> & { etiquetaOculta?: string }) {
  const id = useId();
  const texto = aTexto(valor);
  const caracteres = contarCaracteres(texto);
  const error = edicion.errores[rutaATexto(ruta)] ?? revisarTexto(campo, texto, caracteres);
  const descrito = describir(id, { ayuda: campo.ayuda, contador: true, error });
  const alCambiar = (evento: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const nuevo = evento.target.value;
    edicion.actualizar(ruta, () => nuevo);
  };

  return (
    <EnvolturaCampo
      id={id}
      etiqueta={etiquetaOculta ?? campo.etiqueta}
      etiquetaOculta={etiquetaOculta !== undefined}
      opcional={campo.opcional}
      ayuda={campo.ayuda}
      error={error}
      contador={{ actual: caracteres, max: campo.max }}
    >
      {campo.tipo === 'texto_largo' ? (
        <textarea
          id={id}
          value={texto}
          onChange={alCambiar}
          rows={campo.renglones ?? 3}
          aria-invalid={error ? true : undefined}
          aria-describedby={descrito}
          className={`${claseEntrada(Boolean(error))} resize-y leading-relaxed`}
        />
      ) : (
        <input
          id={id}
          type={TIPO_ENTRADA[campo.formato ?? 'texto']}
          inputMode={campo.formato === 'telefono' ? 'numeric' : undefined}
          value={texto}
          onChange={alCambiar}
          autoComplete="off"
          spellCheck={campo.formato === undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={descrito}
          className={claseEntrada(Boolean(error))}
        />
      )}
    </EnvolturaCampo>
  );
}

/** Número de pocas opciones (cuántas reseñas, estrellas): una lista para elegir */
function CampoNumeroEditor({ campo, valor, ruta, edicion }: PropsCampo<CampoNumero>) {
  const id = useId();
  const actual = typeof valor === 'number' ? valor : Number(aTexto(valor));
  const error = edicion.errores[rutaATexto(ruta)] ?? null;
  const opciones = Array.from({ length: campo.max - campo.min + 1 }, (_, i) => campo.min + i);

  return (
    <EnvolturaCampo id={id} etiqueta={campo.etiqueta} ayuda={campo.ayuda} error={error}>
      <select
        id={id}
        value={String(actual)}
        onChange={(evento) => {
          const numero = Number(evento.target.value);
          edicion.actualizar(ruta, () => numero);
        }}
        aria-invalid={error ? true : undefined}
        aria-describedby={describir(id, { ayuda: campo.ayuda, error })}
        className={claseEntrada(Boolean(error))}
      >
        {opciones.map((numero) => (
          <option key={numero} value={numero}>
            {numero}
          </option>
        ))}
      </select>
    </EnvolturaCampo>
  );
}

/** Año (o número de muchas opciones): se escribe; al borrarlo todo vuelve al último válido */
function CampoAnioEditor({ campo, valor, ruta, edicion }: PropsCampo<CampoAnio | CampoNumero>) {
  const id = useId();
  const numero = typeof valor === 'number' && Number.isFinite(valor) ? valor : null;
  const [texto, setTexto] = useState(numero === null ? '' : String(numero));
  const [visto, setVisto] = useState(numero);

  // Cambió desde fuera (deshacer, descartar): mostrar el valor nuevo
  if (visto !== numero) {
    setVisto(numero);
    if (numero !== null && Number(texto) !== numero) setTexto(String(numero));
  }

  const fueraDeRango = numero !== null && (numero < campo.min || numero > campo.max);
  const error =
    edicion.errores[rutaATexto(ruta)] ??
    (fueraDeRango
      ? campo.tipo === 'anio'
        ? `Escribe un año entre ${campo.min} y ${campo.max}.`
        : `Escribe un número del ${campo.min} al ${campo.max}.`
      : null);

  return (
    <EnvolturaCampo id={id} etiqueta={campo.etiqueta} opcional={campo.opcional} ayuda={campo.ayuda} error={error}>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        value={texto}
        onChange={(evento) => {
          const limpio = evento.target.value.replace(/\D/g, '').slice(0, String(campo.max).length);
          setTexto(limpio);
          if (limpio !== '') {
            const nuevo = Number(limpio);
            edicion.actualizar(ruta, () => nuevo);
          }
        }}
        onBlur={() => {
          if (texto === '' && numero !== null) setTexto(String(numero));
        }}
        autoComplete="off"
        aria-invalid={error ? true : undefined}
        aria-describedby={describir(id, { ayuda: campo.ayuda, error })}
        className={`${claseEntrada(Boolean(error))} max-w-[8rem] tabular-nums`}
      />
    </EnvolturaCampo>
  );
}

function CampoInterruptor({ campo, valor, ruta, edicion }: PropsCampo<CampoBooleano>) {
  const id = useId();
  const activo = valor === true;
  const error = edicion.errores[rutaATexto(ruta)];

  return (
    <div>
      <div className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-stone-50/70 px-3 py-2.5">
        <span id={`${id}-etiqueta`} className="text-sm font-medium text-stone-700">
          {campo.etiqueta}
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={activo}
          aria-labelledby={`${id}-etiqueta`}
          aria-describedby={describir(id, { ayuda: campo.ayuda, error })}
          onClick={() => edicion.actualizar(ruta, (actual) => actual !== true)}
          className={`relative h-6 w-11 shrink-0 rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-acento/40 focus-visible:ring-offset-2 ${
            activo ? 'bg-acento' : 'bg-stone-300'
          }`}
        >
          <span
            aria-hidden="true"
            className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${activo ? 'left-[1.375rem]' : 'left-0.5'}`}
          />
        </button>
      </div>
      {campo.ayuda && (
        <p id={`${id}-ayuda`} className="mt-1 text-xs text-stone-500">
          {campo.ayuda}
        </p>
      )}
      {error && <MensajeError id={`${id}-error`} texto={error} />}
    </div>
  );
}

const OTRA_PAGINA = '__otra__';

/** Enlace de un botón: una página del sitio de la lista o una ruta escrita a mano */
function CampoEnlaceEditor({ campo, valor, ruta, edicion }: PropsCampo<CampoEnlace>) {
  const id = useId();
  const texto = aTexto(valor);
  const sugerido = ENLACES_SUGERIDOS.some((enlace) => enlace.ruta === texto);
  const [aMano, setAMano] = useState(!sugerido);
  const escribir = aMano || !sugerido;
  let error = edicion.errores[rutaATexto(ruta)] ?? null;
  if (!error && !texto.trim()) error = 'Elige a qué página lleva.';
  if (!error && !esEnlaceInterno(texto)) {
    error = 'Escribe una página del sitio: empieza con / y lleva solo minúsculas, números, - o _ (p. ej. /productos).';
  }
  const descrito = describir(id, { ayuda: campo.ayuda, error });

  return (
    <EnvolturaCampo id={id} etiqueta={campo.etiqueta} ayuda={campo.ayuda} error={error}>
      <select
        id={id}
        value={escribir ? OTRA_PAGINA : texto}
        onChange={(evento) => {
          const elegido = evento.target.value;
          if (elegido === OTRA_PAGINA) {
            setAMano(true);
            return;
          }
          setAMano(false);
          edicion.actualizar(ruta, () => elegido);
        }}
        aria-invalid={error ? true : undefined}
        aria-describedby={descrito}
        className={claseEntrada(Boolean(error))}
      >
        {ENLACES_SUGERIDOS.map((enlace) => (
          <option key={enlace.ruta} value={enlace.ruta}>
            {enlace.nombre} ({enlace.ruta})
          </option>
        ))}
        <option value={OTRA_PAGINA}>Otra página…</option>
      </select>
      {escribir && (
        <input
          type="text"
          value={texto}
          onChange={(evento) => {
            const nuevo = evento.target.value;
            edicion.actualizar(ruta, () => nuevo);
          }}
          placeholder="/productos"
          autoComplete="off"
          spellCheck={false}
          aria-label={`${campo.etiqueta}: dirección de la página`}
          aria-invalid={error ? true : undefined}
          aria-describedby={descrito}
          className={`${claseEntrada(Boolean(error))} mt-2 font-mono`}
        />
      )}
    </EnvolturaCampo>
  );
}

/** Mapa de Google: acepta el código completo de "Insertar un mapa" y guarda solo su URL */
function CampoMapaEditor({ campo, valor, ruta, edicion }: PropsCampo<CampoMapa>) {
  const id = useId();
  const texto = aTexto(valor);
  let error = edicion.errores[rutaATexto(ruta)] ?? null;
  if (!error && !texto.trim() && !campo.opcional) error = 'Pega el mapa de Google Maps.';
  if (!error && texto.trim() && !esUrlMapa(texto)) {
    error = 'No es un mapa para insertar. En Google Maps: Compartir → Insertar un mapa, copia el código y pégalo aquí.';
  }

  return (
    <EnvolturaCampo id={id} etiqueta={campo.etiqueta} opcional={campo.opcional} ayuda={campo.ayuda} error={error}>
      <textarea
        id={id}
        value={texto}
        onChange={(evento) => {
          const url = extraerUrlMapa(evento.target.value);
          edicion.actualizar(ruta, () => url);
        }}
        rows={3}
        spellCheck={false}
        placeholder="https://www.google.com/maps/embed?…"
        aria-invalid={error ? true : undefined}
        aria-describedby={describir(id, { ayuda: campo.ayuda, error })}
        className={`${claseEntrada(Boolean(error))} resize-y break-all font-mono text-xs`}
      />
    </EnvolturaCampo>
  );
}

/** Ícono de una lista cerrada: botones de opción con el dibujo de cada uno */
function SelectorIcono({ campo, valor, ruta, edicion }: PropsCampo<CampoIcono>) {
  const nombreGrupo = useId();
  const elegido = aTexto(valor);
  const nombre = campo.opciones.find((opcion) => opcion.valor === elegido)?.nombre;
  const error = edicion.errores[rutaATexto(ruta)];

  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium text-stone-700">
        {campo.etiqueta}
        {nombre && <span className="font-normal text-stone-500"> · {nombre}</span>}
      </legend>
      <div className="grid grid-cols-5 gap-1.5">
        {campo.opciones.map(({ valor: opcion, nombre: nombreOpcion, Icono }) => (
          <label key={opcion} title={nombreOpcion} className="relative">
            <input
              type="radio"
              name={nombreGrupo}
              value={opcion}
              checked={elegido === opcion}
              onChange={() => edicion.actualizar(ruta, () => opcion)}
              className="peer sr-only"
            />
            <span className="flex h-11 cursor-pointer items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-500 transition-colors hover:bg-stone-50 peer-checked:border-acento peer-checked:bg-acento/10 peer-checked:text-acento peer-focus-visible:ring-2 peer-focus-visible:ring-acento/40">
              <Icono size={20} aria-hidden="true" />
              <span className="sr-only">{nombreOpcion}</span>
            </span>
          </label>
        ))}
      </div>
      {campo.ayuda && <p className="mt-1 text-xs text-stone-500">{campo.ayuda}</p>}
      {error && <MensajeError texto={error} />}
    </fieldset>
  );
}

/** Juego de colores de una lista cerrada: muestra de cada uno con su nombre */
function SelectorEstilo({ campo, valor, ruta, edicion }: PropsCampo<CampoEstilo>) {
  const nombreGrupo = useId();
  const elegido = aTexto(valor);
  const error = edicion.errores[rutaATexto(ruta)];

  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium text-stone-700">{campo.etiqueta}</legend>
      <div className="grid grid-cols-3 gap-2">
        {campo.opciones.map((opcion) => (
          <label key={opcion.valor} className="relative">
            <input
              type="radio"
              name={nombreGrupo}
              value={opcion.valor}
              checked={elegido === opcion.valor}
              onChange={() => edicion.actualizar(ruta, () => opcion.valor)}
              className="peer sr-only"
            />
            <span className="block cursor-pointer rounded-xl border-2 border-transparent bg-white p-1 ring-1 ring-stone-200 transition-colors hover:ring-stone-300 peer-checked:border-acento peer-checked:ring-acento/30 peer-focus-visible:ring-2 peer-focus-visible:ring-acento/40">
              <span
                aria-hidden="true"
                className="flex h-10 items-center justify-between rounded-lg px-2"
                style={{ backgroundColor: opcion.fondo }}
              >
                <span className="text-sm font-bold" style={{ color: opcion.texto }}>
                  Aa
                </span>
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: opcion.acento }} />
              </span>
              <span className="mt-1 block text-center text-xs font-medium text-stone-700">{opcion.nombre}</span>
            </span>
          </label>
        ))}
      </div>
      {campo.ayuda && <p className="mt-1 text-xs text-stone-500">{campo.ayuda}</p>}
      {error && <MensajeError texto={error} />}
    </fieldset>
  );
}

function CampoGrupoEditor({ campo, valor, ruta, edicion, sinMarco }: PropsCampo<CampoGrupo> & { sinMarco: boolean }) {
  const objeto = esObjeto(valor) ? valor : {};
  const error = edicion.errores[rutaATexto(ruta)];
  const avisos = (
    <>
      {campo.ayuda && <p className="text-xs text-stone-500">{campo.ayuda}</p>}
      {error && <MensajeError texto={error} />}
    </>
  );
  const campos = Object.entries(campo.campos).map(([clave, subcampo]) => (
    <CampoFormulario key={clave} campo={subcampo} valor={objeto[clave]} ruta={[...ruta, clave]} edicion={edicion} />
  ));

  if (sinMarco) {
    return (
      <div className="space-y-4">
        {avisos}
        {campos}
      </div>
    );
  }
  return (
    <fieldset className="space-y-3 rounded-xl border border-stone-200 bg-stone-50/50 p-3">
      <legend className="px-1 text-sm font-semibold text-stone-700">{campo.etiqueta}</legend>
      {avisos}
      {campos}
    </fieldset>
  );
}

interface PropsCampoFormulario extends PropsCampo<Campo> {
  /** Nombre accesible en lugar de la etiqueta, que no se muestra (texto de una lista de textos) */
  etiquetaOculta?: string;
  /** Grupo sin recuadro ni título: el bloque entero o un elemento de lista, que ya tienen el suyo */
  sinMarco?: boolean;
}

export default function CampoFormulario({ campo, valor, ruta, edicion, etiquetaOculta, sinMarco = false }: PropsCampoFormulario) {
  switch (campo.tipo) {
    case 'texto':
    case 'texto_largo':
      return <CampoTextoEditor campo={campo} valor={valor} ruta={ruta} edicion={edicion} etiquetaOculta={etiquetaOculta} />;
    case 'numero':
      return campo.max - campo.min <= 30 ? (
        <CampoNumeroEditor campo={campo} valor={valor} ruta={ruta} edicion={edicion} />
      ) : (
        <CampoAnioEditor campo={campo} valor={valor} ruta={ruta} edicion={edicion} />
      );
    case 'anio':
      return <CampoAnioEditor campo={campo} valor={valor} ruta={ruta} edicion={edicion} />;
    case 'booleano':
      return <CampoInterruptor campo={campo} valor={valor} ruta={ruta} edicion={edicion} />;
    case 'imagen':
      return <EditorImagen campo={campo} valor={valor} ruta={ruta} edicion={edicion} />;
    case 'enlace':
      return <CampoEnlaceEditor campo={campo} valor={valor} ruta={ruta} edicion={edicion} />;
    case 'mapa':
      return <CampoMapaEditor campo={campo} valor={valor} ruta={ruta} edicion={edicion} />;
    case 'icono':
      return <SelectorIcono campo={campo} valor={valor} ruta={ruta} edicion={edicion} />;
    case 'estilo':
      return <SelectorEstilo campo={campo} valor={valor} ruta={ruta} edicion={edicion} />;
    case 'grupo':
      return <CampoGrupoEditor campo={campo} valor={valor} ruta={ruta} edicion={edicion} sinMarco={sinMarco} />;
    case 'lista': {
      const elemento = campo.elemento;
      return (
        <EditorLista
          campo={campo}
          valor={valor}
          ruta={ruta}
          edicion={edicion}
          renderElemento={(valorElemento, rutaElemento, nombre) => (
            <CampoFormulario
              campo={elemento}
              valor={valorElemento}
              ruta={rutaElemento}
              edicion={edicion}
              etiquetaOculta={elemento.tipo === 'texto' ? nombre : undefined}
              sinMarco
            />
          )}
        />
      );
    }
  }
}
