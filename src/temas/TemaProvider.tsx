import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { aplicarTema, temaPorFecha, temaPorId, TEMA_NORMAL, type Tema } from './catalogo';
import { useAutoRefresh } from '../hooks/useAutoRefresh';
import { ES_VISTA_PREVIA, leerMensajeAlIframe } from '../sitio/vistaPrevia';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

interface TemaContexto {
  tema: Tema;
  modoAuto: boolean;
}

const Contexto = createContext<TemaContexto>({ tema: TEMA_NORMAL, modoAuto: false });

// Lee la personalización pública y viste el sitio completo vía variables CSS.
// Modo automático: el tema se resuelve por calendario (temaPorFecha) y el
// negocio no tiene que tocar nada; manual: usa el tema elegido por Dirección.
//
// Solo dentro de la vista previa del editor del sitio (ES_VISTA_PREVIA), el
// editor puede pedir otro tema con 'pier-editor:tema' para que Dirección lo
// vea antes de aplicarlo; con null se vuelve al publicado. Fuera del editor
// ese mensaje no se escucha.
export const TemaProvider = ({ children }: { children: ReactNode }) => {
  const [temaSitio, setTemaSitio] = useState<Tema>(TEMA_NORMAL);
  const [modoAuto, setModoAuto] = useState(false);
  const [temaPrueba, setTemaPrueba] = useState<Tema | null>(null);
  // Las variables CSS arrancan con la paleta de Pier Clásico (index.css)
  const aplicado = useRef(TEMA_NORMAL.id);

  const resolverTema = useCallback(async () => {
    let nuevo = TEMA_NORMAL;
    let auto = false;
    try {
      const res = await fetch(`${API_URL}/api/configuracion/personalizacion`);
      const data = await res.json();
      if (data.success && data.config) {
        auto = data.config.modo_auto === true || data.config.modo_auto === 'true';
        if (auto) {
          nuevo = temaPorFecha();
        } else if (typeof data.config.tema_activo === 'string') {
          nuevo = temaPorId(data.config.tema_activo.replaceAll('"', '')) || TEMA_NORMAL;
        }
      }
    } catch {
      // Sin conexión: se queda el tema por defecto (Normal) o el último aplicado
      return;
    }
    setModoAuto(auto);
    setTemaSitio(nuevo);
  }, []);

  useEffect(() => { resolverTema(); }, [resolverTema]);

  // El tema cambia sin redeploy y sin recargar: si Dirección activa otro,
  // el sitio entero transiciona solo en <1 min
  useAutoRefresh(resolverTema, 60000);

  // Vista previa del editor: el tema que Dirección está probando
  useEffect(() => {
    if (!ES_VISTA_PREVIA) return;
    const alMensaje = (evento: MessageEvent) => {
      const mensaje = leerMensajeAlIframe(evento);
      if (!mensaje || mensaje.tipo !== 'pier-editor:tema') return;
      setTemaPrueba(mensaje.tema === null ? null : temaPorId(mensaje.tema) ?? null);
    };
    window.addEventListener('message', alMensaje);
    return () => window.removeEventListener('message', alMensaje);
  }, []);

  const tema = temaPrueba ?? temaSitio;

  useEffect(() => {
    if (aplicado.current === tema.id) return;
    aplicado.current = tema.id;
    aplicarTema(tema);
  }, [tema]);

  const valor = useMemo(() => ({ tema, modoAuto }), [tema, modoAuto]);

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
};

// El hook convive con el Provider a propósito: son una unidad de tema
// eslint-disable-next-line react-refresh/only-export-components
export const useTema = () => useContext(Contexto);
