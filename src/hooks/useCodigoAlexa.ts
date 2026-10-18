import { useEffect, useState } from 'react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

interface RespuestaCodigo {
  success: boolean;
  codigo?: string;
  expira_en_segundos?: number;
  message?: string;
}

/** Segundos como m:ss (p. ej. 4:05) */
export const formatoTiempo = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/**
 * Código de un solo uso (5 min) para vincular la cuenta con la skill de
 * Alexa. Lo comparten la sección del sitio (components/VincularAlexa) y Mi
 * cuenta del panel de dirección: misma lógica, cada uno con su apariencia
 * (el sitio no puede importar las piezas del panel, que no se precargan).
 */
export function useCodigoAlexa() {
  const [codigo, setCodigo] = useState<string | null>(null);
  const [segundos, setSegundos] = useState(0);
  const [generando, setGenerando] = useState(false);
  const [error, setError] = useState('');
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    if (!codigo) return;
    const timer = setInterval(() => {
      setSegundos(prev => {
        if (prev <= 1) {
          setCodigo(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [codigo]);

  const generar = async () => {
    setGenerando(true);
    setError('');
    setCopiado(false);
    try {
      const res = await fetch(`${API_URL}/api/auth/alexa/generar-codigo`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}`,
          'Content-Type': 'application/json'
        }
      });
      const data: RespuestaCodigo = await res.json();
      if (data.success && data.codigo) {
        setCodigo(data.codigo);
        setSegundos(data.expira_en_segundos || 300);
      } else {
        setError(data.message || 'No se pudo generar el código');
      }
    } catch {
      setError('Error de conexión, intenta de nuevo');
    } finally {
      setGenerando(false);
    }
  };

  const copiar = async () => {
    if (!codigo) return;
    try {
      await navigator.clipboard.writeText(codigo);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      setError('No se pudo copiar el código');
    }
  };

  return { codigo, segundos, generando, error, copiado, generar, copiar };
}
