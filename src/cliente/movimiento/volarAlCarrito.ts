import { urlConAncho } from '../feed/api';

// Una fichita con la foto del producto vuela del botón «Agregar» al
// carrito del encabezado (el [data-destino-carrito] visible). Decorativa:
// el lector de pantalla no la ve y el aviso dice qué pasó. Con movimiento
// reducido no hace nada.

const LADO = 48;

const movimientoReducido = (): boolean =>
  typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function volarAlCarrito(origen: HTMLElement | null, imagenUrl: string | null): void {
  if (!origen || movimientoReducido()) return;
  const destino = Array.from(document.querySelectorAll<HTMLElement>('[data-destino-carrito]')).find(
    (elemento) => elemento.getClientRects().length > 0,
  );
  if (!destino) return;

  const desde = origen.getBoundingClientRect();
  const hasta = destino.getBoundingClientRect();
  const x = desde.left + desde.width / 2 - LADO / 2;
  const y = desde.top + desde.height / 2 - LADO / 2;
  const dx = hasta.left + hasta.width / 2 - (x + LADO / 2);
  const dy = hasta.top + hasta.height / 2 - (y + LADO / 2);

  const ficha = document.createElement('div');
  ficha.setAttribute('aria-hidden', 'true');
  ficha.className = imagenUrl ? 'bg-pier-arena' : 'bg-pier-verde';
  Object.assign(ficha.style, {
    position: 'fixed',
    left: `${x}px`,
    top: `${y}px`,
    width: `${LADO}px`,
    height: `${LADO}px`,
    borderRadius: '9999px',
    overflow: 'hidden',
    pointerEvents: 'none',
    zIndex: '70',
    boxShadow: '0 4px 12px rgb(0 0 0 / 0.18)',
  });
  if (imagenUrl) {
    const foto = document.createElement('img');
    foto.src = urlConAncho(imagenUrl, 96);
    foto.alt = '';
    Object.assign(foto.style, { width: '100%', height: '100%', objectFit: 'cover' });
    ficha.appendChild(foto);
  }
  document.body.appendChild(ficha);

  const vuelo = ficha.animate(
    [
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: `translate(${dx}px,${dy}px) scale(.2)`, opacity: 0.3 },
    ],
    { duration: 600, easing: 'cubic-bezier(.22,1,.36,1)' },
  );
  const quitar = () => ficha.remove();
  vuelo.onfinish = quitar;
  vuelo.oncancel = quitar;
}
