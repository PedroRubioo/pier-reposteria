// Updated: 11/01/2025 15:27:56
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
// Captura el evento de instalación de la PWA desde el arranque (ver pwa/instalacion.ts)
import './pwa/instalacion'
import App from './App.tsx'

// Poppins y Playfair Display alojadas en el sitio: se ven igual sin conexión
// (Diseno_PWA.md §5; el service worker precarga sus woff2). Su hoja se aplica
// después del primer pintado, como antes la de Google con media="print": así
// sus archivos no compiten con el código de la portada en una conexión lenta
// y el texto aparece antes, con la letra de respaldo (font-display: swap)
function cargarFuentesTrasPintar(): void {
  const cargar = () => void import('./estilos/fuentes.css')
  const trasLaCarga = () => {
    if (document.readyState === 'complete') cargar()
    else window.addEventListener('load', cargar, { once: true })
  }
  try {
    if (!PerformanceObserver.supportedEntryTypes.includes('paint')) {
      trasLaCarga()
      return
    }
    const observador = new PerformanceObserver((lista) => {
      if (lista.getEntriesByName('first-contentful-paint').length === 0) return
      observador.disconnect()
      cargar()
    })
    observador.observe({ type: 'paint', buffered: true })
  } catch {
    // Sin Paint Timing: después de la carga de la página
    trasLaCarga()
  }
}

cargarFuentesTrasPintar()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
