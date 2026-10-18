// Teléfonos de las cuentas: las que se crearon sin número (p. ej. con Google)
// guardan el relleno 0000000000, que no debe mostrarse como si fuera real.

const soloDigitos = (telefono: string | null | undefined): string => (telefono ?? '').replace(/\D/g, '');

/** Teléfono para mostrar ("771 123 4567"); null si falta o es el relleno de ceros */
export const telefonoLegible = (telefono: string | null | undefined): string | null => {
  const digitos = soloDigitos(telefono);
  if (!digitos || /^0+$/.test(digitos)) return null;
  return digitos.length === 10
    ? `${digitos.slice(0, 3)} ${digitos.slice(3, 6)} ${digitos.slice(6)}`
    : (telefono ?? '').trim();
};

/** Valor inicial de un campo de teléfono: solo dígitos y vacío si es el relleno */
export const telefonoEditable = (telefono: string | null | undefined): string => {
  const digitos = soloDigitos(telefono);
  return /^0*$/.test(digitos) ? '' : digitos;
};
