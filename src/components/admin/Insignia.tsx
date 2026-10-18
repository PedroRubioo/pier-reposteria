import type { ReactNode } from 'react';

export type TonoInsignia = 'neutro' | 'positivo' | 'aviso' | 'peligro';

// Insignia del panel (contrato §1): rounded-md y neutra; el color se usa
// solo para comunicar un estado (positivo oliva, aviso ámbar, peligro rojo).
const TONOS: Record<TonoInsignia, string> = {
  neutro: 'bg-stone-100 text-stone-700 ring-stone-200',
  positivo: 'bg-oliva-50 text-oliva-700 ring-oliva-200',
  aviso: 'bg-amber-50 text-amber-800 ring-amber-200',
  peligro: 'bg-red-50 text-red-700 ring-red-200',
};

interface InsigniaProps {
  tono?: TonoInsignia;
  children: ReactNode;
  className?: string;
}

const Insignia = ({ tono = 'neutro', children, className = '' }: InsigniaProps) => (
  <span
    className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${TONOS[tono]} ${className}`}
  >
    {children}
  </span>
);

export default Insignia;
