// Insignia del ícono de la app instalada con los avisos sin leer (Badging
// API, Diseno_PWA.md §3.3). La muestran Chrome y Edge con la app instalada y
// Safari 16.4+; donde no existe, no hace nada.
//
// Se llama SOLO después de una carga correcta de los avisos: con el 0
// inicial o tras una carga fallida no se toca (si no, recargar sin red
// borraría la insignia). Al cerrar sesión la borra limpiarDatosPrivados.

/** Lo que se usa de la Badging API, como opcional: no todos los navegadores la tienen */
interface NavegadorConInsignia {
  setAppBadge?: (contenido?: number) => Promise<void>;
  clearAppBadge?: () => Promise<void>;
}

export function actualizarInsignia(noLeidas: number): void {
  const navegador: NavegadorConInsignia = navigator;
  try {
    if (noLeidas > 0) {
      if (typeof navegador.setAppBadge === 'function') {
        navegador.setAppBadge(Math.floor(noLeidas)).catch(() => undefined);
      }
    } else if (typeof navegador.clearAppBadge === 'function') {
      navegador.clearAppBadge().catch(() => undefined);
    }
  } catch {
    // El navegador puede negarla (p. ej. sin permiso o fuera de la app instalada)
  }
}
