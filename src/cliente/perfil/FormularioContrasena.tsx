import { useEffect, useId, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { motion } from 'motion/react';
import { Eye, EyeOff } from 'lucide-react';
import { mensajeError } from '../api/http';
import { useAvisos } from '../componentes/Avisos';
import { Aparecer } from '../movimiento/Aparecer';
import { BotonMovimiento } from '../movimiento/BotonMovimiento';
import { CAMPO, CAMPO_ERROR, ERROR_CAMPO, ETIQUETA_CAMPO, PRESIONABLE, TARJETA, TITULO_SECCION } from '../movimiento/clases';
import { Desplegable } from '../movimiento/Desplegable';
import { RESORTE } from '../movimiento/tokens';
import { cambiarContrasena } from './api';

// Cambiar la contraseña (Diseno_Panel_Cliente.md §4.12 y §5.11): actual,
// nueva y confirmación, con un medidor de 3 niveles que sigue las reglas
// reales del servidor (6 o más caracteres, una letra y un número). Una
// contraseña actual equivocada responde 400 (la sesión sigue abierta).

type Campo = 'actual' | 'nueva' | 'confirmar';
type Errores = Partial<Record<Campo, string>>;

const REGLAS = [
  { falta: '6 caracteres o más', cumple: (valor: string) => valor.length >= 6 },
  { falta: 'una letra', cumple: (valor: string) => /[a-zA-Z]/.test(valor) },
  { falta: 'un número', cumple: (valor: string) => /\d/.test(valor) },
] as const;

/** Color del medidor por reglas cumplidas (tonos fijos: no cambian con el tema de temporada) */
const COLOR_NIVEL = ['bg-gray-300', 'bg-red-600', 'bg-amber-500', 'bg-emerald-600'] as const;
const TEXTO_NIVEL = ['', 'Débil', 'Casi lista', 'Lista'] as const;
const REGLA_TEXTO = 'Usa 6 caracteres o más, con letras y números.';

interface Props {
  /** Para el gestor de contraseñas (campo de usuario oculto) */
  correo: string;
  /** La cuenta se creó o se vinculó con Google */
  conGoogle: boolean;
  retraso?: number;
}

export function FormularioContrasena({ correo, conGoogle, retraso = 0 }: Props) {
  const { avisar } = useAvisos();
  const idTitulo = useId();
  const idPanel = useId();
  const ids = { actual: useId(), nueva: useId(), confirmar: useId() };
  const idsError = { actual: useId(), nueva: useId(), confirmar: useId() };
  const idMedidor = useId();

  const [abierto, setAbierto] = useState(false);
  const [campos, setCampos] = useState<Record<Campo, string>>({ actual: '', nueva: '', confirmar: '' });
  const [visibles, setVisibles] = useState(false);
  const [errores, setErrores] = useState<Errores>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [exito, setExito] = useState(false);

  const temporizador = useRef<number | undefined>(undefined);
  const abrirRef = useRef<HTMLButtonElement>(null);
  const actualRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => window.clearTimeout(temporizador.current), []);

  const cumplidas = REGLAS.filter((regla) => regla.cumple(campos.nueva)).length;
  const faltan = REGLAS.filter((regla) => !regla.cumple(campos.nueva)).map((regla) => regla.falta);

  const abrir = () => {
    window.clearTimeout(temporizador.current);
    setExito(false);
    setAbierto(true);
    // El formulario entra con Desplegable en este mismo render
    window.requestAnimationFrame(() => actualRef.current?.focus({ preventScroll: true }));
  };

  const cerrar = () => {
    window.clearTimeout(temporizador.current);
    setAbierto(false);
    setCampos({ actual: '', nueva: '', confirmar: '' });
    setErrores({});
    setErrorGeneral(null);
    setVisibles(false);
    setExito(false);
    window.requestAnimationFrame(() => abrirRef.current?.focus({ preventScroll: true }));
  };

  const cambiar = (campo: Campo, valor: string) => {
    setCampos((previo) => ({ ...previo, [campo]: valor }));
    if (errores[campo]) setErrores((previo) => ({ ...previo, [campo]: undefined }));
  };

  const enviar = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    if (enviando) return;
    const nuevos: Errores = {};
    if (campos.actual === '') nuevos.actual = 'Escribe tu contraseña actual.';
    if (cumplidas < REGLAS.length) nuevos.nueva = REGLA_TEXTO;
    else if (campos.nueva === campos.actual) nuevos.nueva = 'La nueva contraseña debe ser distinta a la actual.';
    if (!nuevos.nueva && campos.confirmar !== campos.nueva) nuevos.confirmar = 'Las contraseñas no coinciden.';
    setErrores(nuevos);
    const primero = (['actual', 'nueva', 'confirmar'] as const).find((campo) => nuevos[campo]);
    if (primero) {
      document.getElementById(ids[primero])?.focus();
      return;
    }

    setEnviando(true);
    setErrorGeneral(null);
    try {
      await cambiarContrasena(campos.actual, campos.nueva);
      avisar('Actualizamos tu contraseña');
      setCampos({ actual: '', nueva: '', confirmar: '' });
      setVisibles(false);
      setExito(true);
      temporizador.current = window.setTimeout(cerrar, 1600);
    } catch (falla) {
      const mensaje = mensajeError(falla);
      if (/actual no es correcta/i.test(mensaje)) {
        setErrores({ actual: mensaje });
        document.getElementById(ids.actual)?.focus();
      } else if (/^La contraseña debe|distinta/i.test(mensaje)) {
        setErrores({ nueva: mensaje });
        document.getElementById(ids.nueva)?.focus();
      } else {
        setErrorGeneral(mensaje);
      }
    } finally {
      setEnviando(false);
    }
  };

  const campo = (clave: Campo, etiqueta: string, autocompletar: string, extra?: string) => (
    <div>
      <label htmlFor={ids[clave]} className={ETIQUETA_CAMPO}>
        {etiqueta}
      </label>
      <input
        ref={clave === 'actual' ? actualRef : undefined}
        id={ids[clave]}
        type={visibles ? 'text' : 'password'}
        value={campos[clave]}
        autoComplete={autocompletar}
        onChange={(e) => cambiar(clave, e.target.value)}
        aria-invalid={Boolean(errores[clave])}
        aria-describedby={[errores[clave] ? idsError[clave] : '', extra ?? ''].filter(Boolean).join(' ') || undefined}
        className={`${CAMPO} ${errores[clave] ? CAMPO_ERROR : ''}`}
      />
      {errores[clave] && (
        <p id={idsError[clave]} className={ERROR_CAMPO}>
          {errores[clave]}
        </p>
      )}
    </div>
  );

  return (
    <Aparecer como="section" retraso={retraso} aria-labelledby={idTitulo} className={`${TARJETA} p-5 sm:p-6`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id={idTitulo} className={TITULO_SECCION}>
            Contraseña
          </h2>
          <p className="mt-1 text-[14px] text-gray-600">{REGLA_TEXTO}</p>
        </div>
        {!abierto && (
          <BotonMovimiento
            ref={abrirRef}
            variante="secundario"
            tamano="sm"
            onClick={abrir}
            aria-expanded={false}
            aria-controls={idPanel}
          >
            Cambiar contraseña
          </BotonMovimiento>
        )}
      </div>
      {conGoogle && (
        <p className="mt-3 rounded-xl bg-pier-arena px-3.5 py-2.5 text-[14px] text-gray-700">
          Entraste con Google. Si nunca creaste una contraseña, usa “¿Olvidaste tu contraseña?” al iniciar sesión.
        </p>
      )}

      <Desplegable abierto={abierto} id={idPanel}>
        <form onSubmit={(e) => void enviar(e)} noValidate className="mt-4 space-y-4">
          {/* Para el gestor de contraseñas: a qué cuenta pertenece */}
          <input type="email" name="username" autoComplete="username" value={correo} readOnly hidden />
          {errorGeneral && (
            <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-[14px] text-red-800 ring-1 ring-red-200">
              {errorGeneral}
            </p>
          )}
          {campo('actual', 'Contraseña actual', 'current-password')}
          <div>
            {campo('nueva', 'Nueva contraseña', 'new-password', idMedidor)}
            <div className="mt-2" aria-hidden="true">
              <div className="h-1.5 overflow-hidden rounded-full bg-gray-200">
                <motion.div
                  className={`h-full origin-left rounded-full transition-colors duration-200 ${COLOR_NIVEL[cumplidas]}`}
                  initial={false}
                  animate={{ scaleX: cumplidas / REGLAS.length }}
                  transition={RESORTE.ui}
                />
              </div>
            </div>
            <p id={idMedidor} className="mt-1 text-[13px] text-gray-600">
              {campos.nueva === ''
                ? REGLA_TEXTO
                : cumplidas === REGLAS.length
                  ? `${TEXTO_NIVEL[cumplidas]}: cumple las reglas.`
                  : `${TEXTO_NIVEL[cumplidas]}. Falta: ${faltan.join(' · ')}.`}
            </p>
          </div>
          {campo('confirmar', 'Confirma la nueva contraseña', 'new-password')}

          <button
            type="button"
            onClick={() => setVisibles((valor) => !valor)}
            aria-pressed={visibles}
            className={`-ml-2 inline-flex h-11 items-center gap-2 rounded-xl px-2 text-[14px] font-semibold text-pier-verde-oscuro hover:bg-pier-verde/10 ${PRESIONABLE}`}
          >
            {visibles ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
            {visibles ? 'Ocultar contraseñas' : 'Mostrar contraseñas'}
          </button>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <BotonMovimiento variante="secundario" onClick={cerrar} disabled={enviando}>
              Cancelar
            </BotonMovimiento>
            <BotonMovimiento type="submit" cargando={enviando} exito={exito} textoExito="Contraseña actualizada">
              Guardar contraseña
            </BotonMovimiento>
          </div>
        </form>
      </Desplegable>
    </Aparecer>
  );
}
