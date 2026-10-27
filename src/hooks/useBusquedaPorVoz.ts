import { useCallback, useEffect, useRef, useState } from 'react';

// Búsqueda por voz con el micrófono (Web Speech API, reconocimiento de voz).
// - Español de México; muestra lo que va entendiendo y, al terminar la
//   frase, entrega el texto final.
// - Solo arranca cuando la persona toca el micrófono: el navegador pide el
//   permiso en ese momento.
// - Dos formas de reconocer:
//   1. EN EL EQUIPO (processLocally, Chrome reciente): si el idioma ya está
//      instalado se usa siempre. No depende de internet ni de un servidor,
//      así que la búsqueda por voz también funciona sin conexión.
//   2. EN LÍNEA (servidores de Chrome, Edge o Safari): la de siempre.
//   Si la de en línea falla con internet (el navegador no llega a su
//   servicio de voz), se ofrece instalar la del equipo con un toque.
// - Si el navegador no tiene la API (Firefox), el botón no se muestra.

// Tipos mínimos de la API (no vienen en lib.dom de TypeScript)
interface AlternativaVoz {
  readonly transcript: string;
}
interface ResultadoVoz {
  readonly isFinal: boolean;
  readonly length: number;
  readonly [indice: number]: AlternativaVoz;
}
interface ListaResultadosVoz {
  readonly length: number;
  readonly [indice: number]: ResultadoVoz;
}
interface EventoResultadoVoz extends Event {
  readonly resultIndex: number;
  readonly results: ListaResultadosVoz;
}
interface EventoErrorVoz extends Event {
  readonly error: string;
}
interface ReconocedorVoz extends EventTarget {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  /** Reconocer en el equipo (solo navegadores que lo soportan) */
  processLocally?: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((evento: EventoResultadoVoz) => void) | null;
  onerror: ((evento: EventoErrorVoz) => void) | null;
  onend: (() => void) | null;
}
type DisponibilidadLocal = 'unavailable' | 'downloadable' | 'downloading' | 'available';
interface OpcionesLocal {
  langs: string[];
  processLocally: boolean;
}
type ConstructorReconocedor = (new () => ReconocedorVoz) & {
  available?: (opciones: OpcionesLocal) => Promise<DisponibilidadLocal>;
  install?: (opciones: OpcionesLocal) => Promise<boolean>;
};

const IDIOMA = 'es-MX';
const OPCIONES_LOCAL: OpcionesLocal = { langs: [IDIOMA], processLocally: true };

function constructorReconocedor(): ConstructorReconocedor | null {
  if (typeof window === 'undefined') return null;
  const ventana = window as unknown as {
    SpeechRecognition?: ConstructorReconocedor;
    webkitSpeechRecognition?: ConstructorReconocedor;
  };
  return ventana.SpeechRecognition ?? ventana.webkitSpeechRecognition ?? null;
}

/** true si este navegador puede reconocer voz */
export const vozDisponible = constructorReconocedor() !== null;

/** ¿El español se puede reconocer en el equipo? */
async function disponibilidadLocal(Reconocedor: ConstructorReconocedor): Promise<DisponibilidadLocal> {
  if (typeof Reconocedor.available !== 'function') return 'unavailable';
  try {
    return await Reconocedor.available(OPCIONES_LOCAL);
  } catch {
    return 'unavailable';
  }
}

const esBrave = (): boolean => (navigator as Navigator & { brave?: unknown }).brave !== undefined;

/** Mensaje cuando el servicio en línea no responde aunque haya internet */
const sinServicioDeVoz = (): string =>
  esBrave()
    ? 'Brave bloquea el reconocimiento de voz. Para buscar con tu voz usa Chrome, Edge o Safari.'
    : 'Tu navegador no pudo conectarse a su servicio de reconocimiento de voz. Prueba en Google Chrome, Microsoft Edge o Safari.';

function mensajeDeError(codigo: string): string | null {
  switch (codigo) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Permite el micrófono en el navegador para buscar con tu voz.';
    case 'no-speech':
      return 'No te escuchamos. Toca el micrófono y di, por ejemplo, «pastel de chocolate».';
    case 'audio-capture':
      return 'No encontramos un micrófono en este dispositivo.';
    case 'language-not-supported':
      return 'Tu navegador no reconoce español con el micrófono.';
    case 'aborted':
      return null;
    default:
      return 'No pudimos escucharte. Intenta de nuevo.';
  }
}

/** «Pastel de chocolate.» → «pastel de chocolate» */
const limpiar = (texto: string): string => texto.trim().replace(/[.,;:!¡?¿]+$/u, '').toLocaleLowerCase('es-MX');

export interface BusquedaPorVoz {
  escuchando: boolean;
  /** Instalando el reconocimiento de voz en el equipo (una sola vez) */
  instalando: boolean;
  /** Lo que va entendiendo mientras la persona habla */
  parcial: string;
  error: string | null;
  iniciar: () => void;
  detener: () => void;
  limpiarError: () => void;
}

export function useBusquedaPorVoz(onTexto: (texto: string) => void): BusquedaPorVoz {
  const [escuchando, setEscuchando] = useState(false);
  const [instalando, setInstalando] = useState(false);
  const [parcial, setParcial] = useState('');
  const [error, setError] = useState<string | null>(null);
  const reconocedor = useRef<ReconocedorVoz | null>(null);
  const alTexto = useRef(onTexto);
  /** El siguiente toque instala el reconocimiento en el equipo */
  const ofrecerInstalar = useRef(false);

  useEffect(() => {
    alTexto.current = onTexto;
  }, [onTexto]);

  // Al salir de la página se suelta el micrófono
  useEffect(() => () => reconocedor.current?.abort(), []);

  const detener = useCallback(() => {
    reconocedor.current?.stop();
  }, []);

  const arrancar = useCallback((Reconocedor: ConstructorReconocedor, enEquipo: boolean) => {
    reconocedor.current?.abort();
    const nuevo = new Reconocedor();
    nuevo.lang = IDIOMA;
    nuevo.interimResults = true;
    nuevo.continuous = false;
    nuevo.maxAlternatives = 1;
    if (enEquipo) nuevo.processLocally = true;
    nuevo.onresult = (evento) => {
      let texto = '';
      let final = false;
      for (let i = 0; i < evento.results.length; i++) {
        const resultado = evento.results[i];
        texto += resultado[0]?.transcript ?? '';
        if (resultado.isFinal) final = true;
      }
      setParcial(texto);
      if (final && limpiar(texto)) alTexto.current(limpiar(texto));
    };
    nuevo.onerror = (evento) => {
      if (evento.error !== 'network') {
        setError(mensajeDeError(evento.error));
        return;
      }
      // Error de red: sin internet de verdad, o el navegador no llega a su servicio de voz
      if (!navigator.onLine) {
        setError('La búsqueda por voz necesita internet.');
        return;
      }
      void disponibilidadLocal(Reconocedor).then((local) => {
        if (local === 'downloadable') {
          ofrecerInstalar.current = true;
          setError('El servicio de voz en línea no respondió. Toca el micrófono otra vez para instalar el reconocimiento de voz en este equipo (una sola vez).');
        } else if (local === 'downloading') {
          setError('Se está instalando el reconocimiento de voz en este equipo. Intenta en un momento.');
        } else {
          setError(sinServicioDeVoz());
        }
      });
    };
    nuevo.onend = () => {
      setEscuchando(false);
      setParcial('');
    };
    reconocedor.current = nuevo;
    setError(null);
    setParcial('');
    setEscuchando(true);
    try {
      nuevo.start();
    } catch {
      setEscuchando(false);
      setError('No pudimos usar el micrófono. Intenta de nuevo.');
    }
  }, []);

  const iniciar = useCallback(() => {
    const Reconocedor = constructorReconocedor();
    if (!Reconocedor) return;
    setError(null);

    // Segundo toque después del aviso: instalar el español en el equipo
    if (ofrecerInstalar.current && typeof Reconocedor.install === 'function') {
      ofrecerInstalar.current = false;
      setInstalando(true);
      void Reconocedor.install(OPCIONES_LOCAL)
        .catch(() => false)
        .then((instalado) => {
          setInstalando(false);
          if (instalado) arrancar(Reconocedor, true);
          else setError('No se pudo instalar el reconocimiento de voz. Intenta más tarde.');
        });
      return;
    }

    void disponibilidadLocal(Reconocedor).then((local) => {
      if (local === 'available') {
        arrancar(Reconocedor, true);
        return;
      }
      if (!navigator.onLine) {
        setError(local === 'downloadable'
          ? 'La búsqueda por voz necesita internet la primera vez, para instalarse en este equipo.'
          : 'La búsqueda por voz necesita internet.');
        return;
      }
      arrancar(Reconocedor, false);
    });
  }, [arrancar]);

  const limpiarError = useCallback(() => setError(null), []);

  return { escuchando, instalando, parcial, error, iniciar, detener, limpiarError };
}
