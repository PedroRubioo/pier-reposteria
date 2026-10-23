import { useSyncExternalStore } from 'react';

// =====================================================================
// Instalación de la PWA
//
// Chrome, Edge y Android disparan `beforeinstallprompt` UNA sola vez, en
// cuanto el sitio cumple los requisitos de instalación. Si ningún
// componente está escuchando en ese momento (por ejemplo, el usuario está
// en un panel sin botón de instalar) el evento se pierde. Por eso se
// captura aquí, a nivel de módulo (main.tsx lo importa al arrancar), y los
// componentes lo leen con useInstalacionPWA().
//
// Safari (iPhone/iPad) no tiene este evento: la instalación es manual
// desde el botón Compartir, así que para iOS solo se muestra la ayuda.
// =====================================================================

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface EstadoInstalacion {
  eventoPendiente: BeforeInstallPromptEvent | null;
  instalada: boolean;
}

// La app ya corre instalada si el navegador la abrió en su propia ventana
// (standalone, o minimal-ui cuando el navegador la degrada a ese modo)
const esStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  window.matchMedia('(display-mode: minimal-ui)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

// iPadOS se identifica como Mac: se distingue por la pantalla táctil
const esIOS =
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1);

let estado: EstadoInstalacion = { eventoPendiente: null, instalada: esStandalone() };
const suscriptores = new Set<() => void>();

const actualizar = (cambios: Partial<EstadoInstalacion>) => {
  estado = { ...estado, ...cambios };
  suscriptores.forEach((avisar) => avisar());
};

window.addEventListener('beforeinstallprompt', (evento) => {
  // Evita la barra de instalación automática del navegador: la app ofrece
  // su propio botón "Instalar app" en el encabezado
  evento.preventDefault();
  actualizar({ eventoPendiente: evento as BeforeInstallPromptEvent });
});

window.addEventListener('appinstalled', () => {
  actualizar({ eventoPendiente: null, instalada: true });
});

/** Abre el diálogo nativo de instalación del navegador */
export async function instalarApp(): Promise<void> {
  const evento = estado.eventoPendiente;
  if (!evento) return;
  await evento.prompt();
  const { outcome } = await evento.userChoice;
  // El evento solo puede usarse una vez, se acepte o no
  actualizar({ eventoPendiente: null, instalada: estado.instalada || outcome === 'accepted' });
}

const suscribir = (avisar: () => void) => {
  suscriptores.add(avisar);
  return () => {
    suscriptores.delete(avisar);
  };
};

export function useInstalacionPWA() {
  const actual = useSyncExternalStore(suscribir, () => estado);
  return {
    /** El navegador permite instalar y la app aún no está instalada */
    puedeInstalar: actual.eventoPendiente !== null && !actual.instalada,
    /** iPhone/iPad sin instalar: solo se puede instalar a mano */
    mostrarAyudaIOS: esIOS && !actual.instalada,
  };
}
