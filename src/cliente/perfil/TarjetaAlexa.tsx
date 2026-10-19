import { useId, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { formatoTiempo, useCodigoAlexa } from '../../hooks/useCodigoAlexa';
import { Aparecer } from '../movimiento/Aparecer';
import { BotonMovimiento } from '../movimiento/BotonMovimiento';
import { TARJETA, TITULO_SECCION } from '../movimiento/clases';
import { CURVA, DURACION, RESORTE } from '../movimiento/tokens';
import { useMovimientoReducido } from '../movimiento/useMovimientoReducido';

// Vincular la cuenta con la skill de Alexa (Diseno_Panel_Cliente.md §4.12):
// un código de un solo uso que vence en el tiempo que da el servidor (5
// minutos). La lógica es la de hooks/useCodigoAlexa (la comparte Mi cuenta
// de dirección); aquí solo cambia la apariencia: tres pasos, el código
// grande con sus dígitos en cascada, «Copiar» con palomita y una barra que
// se vacía en el tiempo restante.

/** La barra se monta con cada código: toma su total al montar y se vacía en línea recta */
function BarraTiempo({ segundos }: { segundos: number }) {
  const reducido = useMovimientoReducido();
  const [inicio] = useState(() => ({ total: Math.max(segundos, 1), restante: Math.max(segundos, 0) }));
  const fraccion = Math.min(1, Math.max(0, segundos / inicio.total));

  return (
    <div aria-hidden="true" className="mt-2 h-1.5 overflow-hidden rounded-full bg-white">
      {reducido ? (
        // Sin animación: salta cada segundo al tiempo que queda
        <div className="h-full origin-left rounded-full bg-pier-verde" style={{ transform: `scaleX(${fraccion})` }} />
      ) : (
        <motion.div
          className="h-full origin-left rounded-full bg-pier-verde"
          initial={{ scaleX: inicio.restante / inicio.total }}
          animate={{ scaleX: 0 }}
          transition={{ duration: inicio.restante, ease: 'linear' }}
        />
      )}
    </div>
  );
}

export function TarjetaAlexa({ retraso = 0 }: { retraso?: number }) {
  const idTitulo = useId();
  const { codigo, segundos, generando, error, copiado, generar, copiar } = useCodigoAlexa();
  const digitos = codigo ? codigo.split('') : [];

  const pasos = [
    'Genera tu código.',
    'Di: «Alexa, abre pier asistente».',
    `Di: «vincula mi cuenta con el código ${codigo ? digitos.join(' ') : '…'}».`,
  ];

  return (
    <Aparecer como="section" retraso={retraso} aria-labelledby={idTitulo} className={`${TARJETA} p-5 sm:p-6`}>
      <h2 id={idTitulo} className={TITULO_SECCION}>
        Alexa
      </h2>
      <p className="mt-1 text-[14px] text-gray-600">Vincula tu cuenta con la skill «pier asistente» en tres pasos.</p>

      <ol className="mt-4 space-y-3">
        {pasos.map((texto, indice) => (
          <li key={indice} className="flex gap-3">
            <span
              aria-hidden="true"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-pier-verde/10 text-[13px] font-semibold tabular-nums text-pier-verde-oscuro"
            >
              {indice + 1}
            </span>
            <span className="pt-0.5 text-[15px] text-gray-700">{texto}</span>
          </li>
        ))}
      </ol>

      <AnimatePresence mode="wait" initial={false}>
        {codigo ? (
          <motion.div
            key={codigo}
            className="mt-5 rounded-2xl bg-pier-arena px-4 py-5 text-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: DURACION.corta } }}
            exit={{ opacity: 0, transition: { duration: DURACION.corta, ease: CURVA.salida } }}
          >
            <p className="text-[13px] font-semibold text-gray-700">Tu código</p>
            <p className="mt-1 text-[40px] font-semibold leading-none tracking-[0.2em] text-pier-verde-oscuro tabular-nums sm:text-5xl">
              <span className="sr-only">{digitos.join(' ')}</span>
              {digitos.map((digito, indice) => (
                <motion.span
                  key={indice}
                  aria-hidden="true"
                  className="inline-block"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ ...RESORTE.ui, delay: indice * 0.05 }}
                >
                  {digito}
                </motion.span>
              ))}
            </p>
            <div className="mt-4 flex justify-center">
              <BotonMovimiento variante="secundario" tamano="sm" onClick={() => void copiar()} exito={copiado} textoExito="Copiado">
                Copiar
              </BotonMovimiento>
            </div>
            <p className="mt-4 text-[13px] text-gray-600">
              Vence en <span className="font-semibold tabular-nums text-gray-900">{formatoTiempo(segundos)}</span> · un solo uso
            </p>
            <BarraTiempo segundos={segundos} />
          </motion.div>
        ) : (
          <motion.div
            key="generar"
            className="mt-5"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: DURACION.corta } }}
            exit={{ opacity: 0, transition: { duration: DURACION.corta, ease: CURVA.salida } }}
          >
            <BotonMovimiento cargando={generando} onClick={() => void generar()} className="w-full sm:w-auto">
              Generar código
            </BotonMovimiento>
          </motion.div>
        )}
      </AnimatePresence>

      {error && (
        <p role="alert" className="mt-3 text-[13px] text-red-700">
          {error}
        </p>
      )}
      <p className="mt-4 text-[13px] text-gray-500">
        Para desvincular, dile a tu Alexa: «cierra sesión». Tu cuenta se desconecta de ese dispositivo al instante.
      </p>
    </Aparecer>
  );
}
