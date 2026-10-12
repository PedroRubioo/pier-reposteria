import Logo from '../assets/PierLogo.webp';

// Avatar de Pier Repostería en las publicaciones, las promociones y las
// respuestas oficiales. Decorativo: el nombre siempre va escrito al lado.
export default function AvatarMarca({ chico = false }: { chico?: boolean }) {
  const lado = chico ? 32 : 40;
  return (
    <img
      src={Logo}
      alt=""
      width={lado}
      height={lado}
      className={`${chico ? 'h-8 w-8' : 'h-10 w-10'} shrink-0 rounded-full object-cover ring-1 ring-black/5`}
    />
  );
}
