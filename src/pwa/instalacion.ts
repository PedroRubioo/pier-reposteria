import { useSyncExternalStore } from 'react';

// =====================================================================
// Instalación de la PWA
//
// La instalan los propios navegadores: Chrome y Edge con el ícono de
// instalar de la barra de direcciones (junto a las extensiones) y Android
// con su aviso «Instalar app». La app ya no tiene botón propio ni
// intercepta `beforeinstallprompt` (sin preventDefault): el docente pidió
// quitar el botón «Instalar app» del encabezado porque duplicaba el del
// navegador, y así el aviso nativo de Android vuelve a salir solo.
//
// Safari (iPhone/iPad) no tiene botón de instalar: el menú móvil explica
// cómo hacerlo desde Compartir, salvo que ya esté instalada.
// =====================================================================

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

let instalada = esStandalone();
const suscriptores = new Set<() => void>();

window.addEventListener('appinstalled', () => {
  instalada = true;
  suscriptores.forEach((avisar) => avisar());
});

const suscribir = (avisar: () => void) => {
  suscriptores.add(avisar);
  return () => {
    suscriptores.delete(avisar);
  };
};

export function useInstalacionPWA() {
  const yaInstalada = useSyncExternalStore(suscribir, () => instalada);
  return {
    /** iPhone/iPad sin instalar: solo se puede instalar a mano desde Safari */
    mostrarAyudaIOS: esIOS && !yaInstalada,
  };
}
