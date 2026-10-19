import { useId, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { mensajeError } from '../api/http';
import { ACEPTAR_FOTOS, subirImagen, validarFoto } from '../api/imagenes';
import { useAvisos } from '../componentes/Avisos';
import { Aparecer } from '../movimiento/Aparecer';
import { BotonMovimiento } from '../movimiento/BotonMovimiento';
import { TARJETA, TITULO_SECCION } from '../movimiento/clases';
import { CURVA, DURACION } from '../movimiento/tokens';
import { legible } from '../utilidades/texto';
import { actualizarPerfil } from './api';
import type { UsuarioActualizado, UsuarioPerfil } from './api';

// Foto de perfil (Diseno_Panel_Cliente.md §4.12): se cambia sin entrar a
// «Editar», con la barra de progreso real de la subida y cruce a la foto
// nueva. «Quitar foto» manda avatar_url: null. Un archivo que no es JPG,
// PNG, WebP o GIF, o que pesa más de 5 MB, se rechaza antes de subir.

interface Props {
  usuario: UsuarioPerfil;
  alGuardar: (usuario: UsuarioActualizado) => void;
  retraso?: number;
}

const iniciales = (nombre: string, apellido: string): string =>
  `${nombre.charAt(0)}${apellido.charAt(0)}`.toUpperCase() || 'P';

export function FotoPerfil({ usuario, alGuardar, retraso = 0 }: Props) {
  const { avisar } = useAvisos();
  const idTitulo = useId();
  const entradaRef = useRef<HTMLInputElement>(null);
  const [progreso, setProgreso] = useState<number | null>(null);
  const [quitando, setQuitando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Una URL que no cargó muestra las iniciales
  const [fallida, setFallida] = useState<string | null>(null);

  const nombre = legible(usuario.nombre);
  const apellido = legible(usuario.apellido);
  const foto = usuario.avatar_url && usuario.avatar_url !== fallida ? usuario.avatar_url : null;
  const subiendo = progreso !== null;

  const alElegir = async (evento: ChangeEvent<HTMLInputElement>) => {
    const archivo = evento.target.files?.[0];
    // Vaciar el campo deja volver a elegir el mismo archivo
    evento.target.value = '';
    if (!archivo) return;
    const invalida = validarFoto(archivo);
    if (invalida) {
      setError(invalida);
      return;
    }
    setError(null);
    setProgreso(0);
    try {
      const subida = await subirImagen(archivo, 'perfil', setProgreso);
      const actualizado = await actualizarPerfil({ avatar_url: subida.url });
      alGuardar(actualizado);
      avisar('Actualizamos tu foto');
    } catch (falla) {
      setError(`No pudimos cambiar tu foto. ${mensajeError(falla)}`);
    } finally {
      setProgreso(null);
    }
  };

  const quitar = async () => {
    setQuitando(true);
    setError(null);
    try {
      const actualizado = await actualizarPerfil({ avatar_url: null });
      alGuardar(actualizado);
      avisar('Quitamos tu foto');
    } catch (falla) {
      setError(`No pudimos quitar tu foto. ${mensajeError(falla)}`);
    } finally {
      setQuitando(false);
    }
  };

  const porcentaje = Math.round((progreso ?? 0) * 100);

  return (
    <Aparecer como="section" retraso={retraso} aria-labelledby={idTitulo} className={`${TARJETA} p-5 sm:p-6`}>
      <h2 id={idTitulo} className={TITULO_SECCION}>
        Tu foto
      </h2>
      <div className="mt-4 flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
        <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-full bg-pier-dorado-claro/60 ring-1 ring-black/5">
          <AnimatePresence initial={false}>
            {foto ? (
              <motion.img
                key={foto}
                src={foto}
                alt="Tu foto de perfil"
                onError={() => setFallida(foto)}
                className="absolute inset-0 h-full w-full object-cover"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: DURACION.media, ease: CURVA.estandar }}
              />
            ) : (
              <motion.span
                key="iniciales"
                aria-hidden="true"
                className="absolute inset-0 flex items-center justify-center font-heading text-3xl font-semibold text-pier-verde-oscuro"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: DURACION.media, ease: CURVA.estandar }}
              >
                {iniciales(nombre, apellido)}
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        <div className="min-w-0 flex-1">
          <p className="break-words text-[17px] font-semibold text-gray-900">{`${nombre} ${apellido}`.trim()}</p>
          <p className="break-all text-[14px] text-gray-600">{usuario.email}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
            <BotonMovimiento
              variante="secundario"
              tamano="sm"
              cargando={subiendo}
              disabled={quitando}
              onClick={() => entradaRef.current?.click()}
            >
              {usuario.avatar_url ? 'Cambiar foto' : 'Subir foto'}
            </BotonMovimiento>
            {usuario.avatar_url && (
              <BotonMovimiento variante="fantasma" tamano="sm" cargando={quitando} disabled={subiendo} onClick={() => void quitar()}>
                Quitar foto
              </BotonMovimiento>
            )}
          </div>
          <p className="mt-2 text-[13px] text-gray-500">JPG, PNG o WebP de hasta 5 MB.</p>
          <input
            ref={entradaRef}
            type="file"
            accept={ACEPTAR_FOTOS}
            className="hidden"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(evento) => void alElegir(evento)}
          />
        </div>
      </div>

      {subiendo && (
        <div className="mt-4">
          <div className="flex items-center justify-between text-[13px] text-gray-600">
            <span>Subiendo tu foto…</span>
            <span className="tabular-nums">{porcentaje} %</span>
          </div>
          <div
            role="progressbar"
            aria-label="Subiendo tu foto"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={porcentaje}
            className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-gray-200"
          >
            <motion.div
              className="h-full origin-left rounded-full bg-pier-verde"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: progreso ?? 0 }}
              transition={{ duration: DURACION.corta, ease: CURVA.estandar }}
            />
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-3 text-[13px] text-red-700">
          {error}
        </p>
      )}
    </Aparecer>
  );
}
