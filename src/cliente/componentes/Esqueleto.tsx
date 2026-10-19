// Silueta de carga con el brillo de .esqueleto (index.css:299-309, que ya se
// detiene con movimiento reducido). La página le da la forma real de lo que
// viene (mismo alto: sin saltos al llegar los datos).
export function Esqueleto({ className }: { className: string }) {
  return <div aria-hidden="true" className={`esqueleto ${className}`} />;
}
