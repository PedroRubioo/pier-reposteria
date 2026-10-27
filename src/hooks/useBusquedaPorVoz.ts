import { useCallback, useEffect, useRef, useState } from 'react';

// Búsqueda por voz con el micrófono (Web Speech API, reconocimiento de voz).
// - Español de México; muestra lo que va entendiendo y, al terminar la
//   frase, entrega el texto final.
// - Solo arranca cuando la persona toca el micrófono: el navegador pide el
//   permiso en ese momento.
// - Necesita internet (Chrome y Safari reconocen la voz en sus servidores).
//   Sin conexión se avisa y no se intenta.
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
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((evento: EventoResultadoVoz) => void) | null;
  onerror: ((evento: EventoErrorVoz) => void) | null;
  onend: (() => void) | null;
}
type ConstructorReconocedor = new () => ReconocedorVoz;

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

function mensajeDeError(codigo: string): string | null {
  switch (codigo) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Permite el micrófono en el navegador para buscar con tu voz.';
    case 'no-speech':
      return 'No te escuchamos. Toca el micrófono y di, por ejemplo, «pastel de chocolate».';
    case 'audio-capture':
      return 'No encontramos un micrófono en este dispositivo.';
    case 'network':
      return 'La búsqueda por voz necesita internet.';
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
  /** Lo que va entendiendo mientras la persona habla */
  parcial: string;
  error: string | null;
  iniciar: () => void;
  detener: () => void;
  limpiarError: () => void;
}

export function useBusquedaPorVoz(onTexto: (texto: string) => void): BusquedaPorVoz {
  const [escuchando, setEscuchando] = useState(false);
  const [parcial, setParcial] = useState('');
  const [error, setError] = useState<string | null>(null);
  const reconocedor = useRef<ReconocedorVoz | null>(null);
  const alTexto = useRef(onTexto);

  useEffect(() => {
    alTexto.current = onTexto;
  }, [onTexto]);

  // Al salir de la página se suelta el micrófono
  useEffect(() => () => reconocedor.current?.abort(), []);

  const detener = useCallback(() => {
    reconocedor.current?.stop();
  }, []);

  const iniciar = useCallback(() => {
    const Reconocedor = constructorReconocedor();
    if (!Reconocedor) return;
    if (!navigator.onLine) {
      setError('La búsqueda por voz necesita internet.');
      return;
    }
    reconocedor.current?.abort();
    const nuevo = new Reconocedor();
    nuevo.lang = 'es-MX';
    nuevo.interimResults = true;
    nuevo.continuous = false;
    nuevo.maxAlternatives = 1;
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
    nuevo.onerror = (evento) => setError(mensajeDeError(evento.error));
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

  const limpiarError = useCallback(() => setError(null), []);

  return { escuchando, parcial, error, iniciar, detener, limpiarError };
}
