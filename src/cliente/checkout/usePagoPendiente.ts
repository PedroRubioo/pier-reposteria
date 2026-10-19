import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { confirmarPagoPendiente, guardarPagoPendiente, leerPagoPendiente } from './pagoPendiente';
import type { PagoPendiente, ResultadoFinal } from './pagoPendiente';

// Registro del pago pendiente para Carrito y Checkout (§4.5): al abrir la
// página con uno guardado, primero se llama a /confirmar y se muestra el
// resultado. Mientras siga pendiente, la página muestra AvisoPagoPendiente
// y nunca ofrece «Pagar».

export type EstadoRegistro =
  | { fase: 'libre' }
  | { fase: 'registrando'; pago: PagoPendiente; procesando: boolean }
  | { fase: 'pendiente'; pago: PagoPendiente; procesando: boolean; mensaje: string };

const idDeUsuario = (usuario: { id?: number } | null): number | null =>
  typeof usuario?.id === 'number' && Number.isInteger(usuario.id) ? usuario.id : null;

export function usePagoPendiente(alResolver: (resultado: ResultadoFinal) => void) {
  const { user } = useAuth();
  const usuarioId = idDeUsuario(user);
  const [estado, setEstado] = useState<EstadoRegistro>(() => {
    const pago = usuarioId === null ? null : leerPagoPendiente(usuarioId);
    return pago ? { fase: 'registrando', pago, procesando: false } : { fase: 'libre' };
  });
  const alResolverRef = useRef(alResolver);
  const montado = useRef(false);
  const enCurso = useRef(false);

  useEffect(() => {
    alResolverRef.current = alResolver;
  });

  const registrar = useCallback(
    async (pago: PagoPendiente, procesando: boolean) => {
      if (enCurso.current) return;
      enCurso.current = true;
      setEstado({ fase: 'registrando', pago, procesando });
      const resultado = await confirmarPagoPendiente(usuarioId, pago);
      enCurso.current = false;
      if (!montado.current) return;
      if (resultado.tipo === 'pendiente') {
        setEstado({ fase: 'pendiente', pago, procesando: resultado.procesando, mensaje: resultado.mensaje });
        return;
      }
      setEstado({ fase: 'libre' });
      alResolverRef.current(resultado);
    },
    [usuarioId],
  );

  // Al abrir la página (o al conocer al usuario) con un pago guardado, primero se registra
  useEffect(() => {
    montado.current = true;
    const pago = usuarioId === null ? null : leerPagoPendiente(usuarioId);
    if (pago) void registrar(pago, false);
    return () => {
      montado.current = false;
    };
  }, [usuarioId, registrar]);

  /** Después del cobro de Stripe: guarda el pago y lo registra */
  const iniciar = useCallback(
    (pago: PagoPendiente, procesando: boolean) => {
      if (usuarioId !== null) guardarPagoPendiente(usuarioId, pago);
      void registrar(pago, procesando);
    },
    [usuarioId, registrar],
  );

  const reintentar = useCallback(() => {
    if (estado.fase === 'pendiente') void registrar(estado.pago, estado.procesando);
  }, [estado, registrar]);

  return { estado, iniciar, reintentar };
}
