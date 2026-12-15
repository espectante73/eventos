// Una pantalla que se queda sin internet (v126.1, paso 4 de la reforma de
// Multimedia; CLAUDE.md 1.11, regla 8). Lo hablado con él:
//
// - A los 30 segundos, TODAS menos la principal pasan al Piloto automático,
//   hicieran lo que hicieran: paradas en una mesa o en un tiempo que ya
//   pasó, engañan. Solo si están a mitad de una sorpresa, la terminan.
// - La principal sigue con su imagen y su música, y se lleva desde su
//   propio ordenador (lib/enlaceLocal.js). Solo el marcador se va: sus
//   cifras estarían congeladas.
// - Si vuelve antes, no cambia nada. Al volver, cada una a lo que esté
//   haciendo la principal, sola.
//
// Cómo se sabe: cualquier mensaje que llegue POR LA RED, o la respuesta a un
// latido, es prueba de que la hay. Con un rato de silencio se pregunta, y
// solo cuenta como «sin red» si nadie contesta a la pregunta: una página
// detrás de otra ventana tiene el reloj frenado, y mirar solo la hora del
// último mensaje la daría por sorda sin estarlo.
import { useEffect, useRef } from "react";

// Silencio a partir del cual se pregunta: las demás pantallas hablan cada 3
// segundos. Sin respuesta, se insiste más a menudo, para enterarse pronto de
// que ha vuelto.
export const PREGUNTAR_A_LOS = 8000;
export const INSISTIR_CADA = 4000;
// Desde que se pregunta sin respuesta. Con lo de arriba, 33 segundos desde
// el último mensaje; como el corte pudo llegar hasta 3 después de él, nunca
// menos de 30 desde el corte.
export const SIN_RESPUESTA = 25000;
// Al volver, lo que tiene que aguantar la red antes de dejar el Piloto: en
// este rato ya ha hablado la principal, y se va derecho a lo suyo sin pasar
// por lo viejo. Y si solo volvió un instante, no hay vaivén.
export const VUELTA = 4000;

// `ultima()`: cuándo fue la última prueba de red; `latir()`: preguntar.
// Devuelve `repasar(ahora)`: ¿está sin red? Se llama cada segundo.
export function crearVigiaDeRed({ ultima, latir }) {
  let preguntado = null; // la primera pregunta que nadie ha contestado
  let ultimaPregunta = 0;
  let sin = false;
  let vuelta = null; // desde cuándo se vuelve a oír
  return function repasar(ahora = Date.now()) {
    const oido = ultima();
    if (preguntado != null && oido >= preguntado) preguntado = null;
    const cada = sin || preguntado != null ? INSISTIR_CADA : PREGUNTAR_A_LOS;
    if (ahora - oido >= cada && ahora - ultimaPregunta >= cada) {
      preguntado ??= ahora;
      ultimaPregunta = ahora;
      latir();
    }
    if (!sin) {
      sin = preguntado != null && ahora - preguntado >= SIN_RESPUESTA;
      vuelta = null;
    } else if (preguntado == null) {
      vuelta ??= oido;
      sin = oido - vuelta < VUELTA;
    } else if (ahora - preguntado >= INSISTIR_CADA) vuelta = null;
    return sin;
  };
}

// Vigilar la red de esta página; avisa solo cuando cambia.
export function useSinRed({ ultima, latir, alCambiar }) {
  const ref = useRef({});
  ref.current = { ultima, latir, alCambiar };
  useEffect(() => {
    const repasar = crearVigiaDeRed({ ultima: () => ref.current.ultima?.() ?? Date.now(), latir: () => ref.current.latir?.() });
    let antes = false;
    const reloj = setInterval(() => {
      const sin = repasar();
      if (sin === antes) return;
      antes = sin;
      ref.current.alCambiar(sin);
    }, 1000);
    return () => clearInterval(reloj);
  }, []);
}

// ¿Le toca ya a esta pantalla hacer lo de «sin red»? A mitad de una
// sorpresa que se ve aquí, la termina primero (parada, no acabaría nunca).
export const cortadaYa = ({ sinRed, esPrincipal, enSorpresa, pausado }) => Boolean(sinRed) && (Boolean(esPrincipal) || !enSorpresa || Boolean(pausado));
