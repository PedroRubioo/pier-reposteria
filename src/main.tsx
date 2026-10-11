// Updated: 11/01/2025 15:27:56
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
// Captura el evento de instalación de la PWA desde el arranque (ver pwa/instalacion.ts)
import './pwa/instalacion'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)