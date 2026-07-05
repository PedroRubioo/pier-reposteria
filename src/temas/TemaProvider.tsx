import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { aplicarTema, temaPorFecha, temaPorId, TEMA_NORMAL, type Tema } from './catalogo';
import { useAutoRefresh } from '../hooks/useAutoRefresh';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

interface TemaContexto {
  tema: Tema;
  modoAuto: boolean;
}

const Contexto = createContext<TemaContexto>({ tema: TEMA_NORMAL, modoAuto: false });

// Lee la personalización pública y viste el sitio completo vía variables CSS.
// Modo automático: el tema se resuelve por calendario (temaPorFecha) y el
// negocio no tiene que tocar nada; manual: usa el tema elegido por Dirección.
export const TemaProvider = ({ children }: { children: ReactNode }) => {
  const [tema, setTema] = useState<Tema>(TEMA_NORMAL);
  const [modoAuto, setModoAuto] = useState(false);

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
    setTema(prev => {
      if (prev.id !== nuevo.id) aplicarTema(nuevo);
      return nuevo;
    });
  }, []);

  useEffect(() => { resolverTema(); }, [resolverTema]);

  // El tema cambia sin redeploy y sin recargar: si Dirección activa otro,
  // el sitio entero transiciona solo en <1 min
  useAutoRefresh(resolverTema, 60000);

  return <Contexto.Provider value={{ tema, modoAuto }}>{children}</Contexto.Provider>;
};

// El hook convive con el Provider a propósito: son una unidad de tema
// eslint-disable-next-line react-refresh/only-export-components
export const useTema = () => useContext(Contexto);
