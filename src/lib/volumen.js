// Curva de volumen ajustada al oído, para "Música del evento".
//
// El volumen que entiende el navegador (`audio.volume`) es LINEAL: 0.5
// es literalmente la mitad de amplitud. Pero el oído humano no funciona
// así -- con pasos iguales sobre esa escala, la zona baja del recorrido
// pega saltos enormes y la zona alta apenas se nota. A petición del
// usuario (2026-08-31): "que los pasos de subida sean cortos para que
// no haya una subida brusca de volumen".
//
// Solución: la persona mueve un porcentaje del 0 al 100 (escala
// perceptual, pasos regulares al oído) y aquí se convierte a lo que el
// navegador necesita, elevándolo al cubo -- la aproximación clásica de
// "audio taper". Con eso, subir 2 puntos suena igual de grande al 20%
// que al 90%, y el 0 sigue siendo silencio real.
const EXPONENTE = 3;

// Paso corto a propósito (2%): 50 posiciones en todo el recorrido, para
// poder afinar sin saltos -- ver el comentario de arriba.
export const PASO_VOLUMEN = 2;

export function porcentajeAVolumen(porcentaje) {
  const p = Math.min(100, Math.max(0, Number(porcentaje) || 0));
  return Math.pow(p / 100, EXPONENTE);
}

// La inversa: solo hace falta si algún día hay que partir de un
// `audio.volume` ya puesto y mostrar el porcentaje correspondiente.
export function volumenAPorcentaje(volumen) {
  const v = Math.min(1, Math.max(0, Number(volumen) || 0));
  return Math.round(Math.pow(v, 1 / EXPONENTE) * 100);
}

// Sube o baja un paso, sin salirse de 0-100.
export function ajustarPorcentaje(porcentaje, pasos) {
  const siguiente = (Number(porcentaje) || 0) + pasos * PASO_VOLUMEN;
  return Math.min(100, Math.max(0, siguiente));
}

// ---------- Fundido cruzado entre bloques ----------
// Cuánto dura el solape de dos pistas al cambiar de bloque. Se ajusta a
// la cortinilla si la hay: la idea es que la cortinilla quepa ENTERA
// dentro del cruce, que para eso está -- antes la pista se cortaba en
// seco y la cortinilla entraba sobre un silencio, que era justo la
// pausa incómoda que se quería evitar (2026-09-01).
//
// Topes: por debajo de 1,5s el cruce no se percibe como tal, y por
// encima de 6s las dos pistas conviven demasiado tiempo y se emborrona
// todo. Sin cortinilla (o con una duración que el navegador todavía no
// sabe: `undefined`, NaN, Infinity) se usa un valor medio.
export const CRUCE_POR_DEFECTO = 2500;
export const CRUCE_MINIMO = 1500;
export const CRUCE_MAXIMO = 6000;

export function duracionCruce(segundosCortinilla) {
  const ms = Number(segundosCortinilla) * 1000;
  if (!Number.isFinite(ms) || ms <= 0) return CRUCE_POR_DEFECTO;
  return Math.min(CRUCE_MAXIMO, Math.max(CRUCE_MINIMO, ms));
}

// ---------- La curva del cruce ----------
// ⚠️ El fundido NO puede usar `porcentajeAVolumen` sobre la rampa, que
// es lo que hacía hasta el 2026-09-16. Esa curva (elevar al cubo) es la
// correcta para el MANDO de volumen: reparte los pasos de forma pareja
// al oído. Pero aplicada al avance del cruce hace esto:
//
//   avance 25%  -> sale 42%, entra  2%
//   avance 50%  -> sale 12%, entra 12%
//   avance 75%  -> sale  2%, entra 42%
//
// Es decir: la pista que sale se esfuma en el primer cuarto y la que
// entra no aparece hasta el final, con un agujero en medio donde las
// dos están casi calladas. El usuario lo describió exactamente así:
// "la transición suena brusca y se corta antes de tiempo". Las dos
// quejas eran el mismo fallo.
//
// Lo correcto al solapar dos sonidos es un cruce de IGUAL POTENCIA
// (seno/coseno): la suma de energía se mantiene constante de principio
// a fin, así que no hay hueco. A mitad de camino las dos suenan al 71%,
// que es lo que hace que el cambio se perciba continuo.
//
// `amplitudObjetivo` ya viene convertida (es un `audio.volume` real,
// 0-1), no un porcentaje: la conversión perceptual la hace quien llama,
// una sola vez, y aquí solo se reparte entre las dos pistas.
// CON cortinilla el reparto es otro, y a propósito. El usuario lo
// explicó con tres personas hablando (2026-09-16): la que está
// hablando, un moderador que da paso, y la que entra.
//
//   "la que habla va bajando poco a poco mientras el moderador cobra
//    protagonismo... se tiene que notar que hay un moderador... y la
//    entrada tiene que ser como la salida, empezar a subir poco a poco,
//    los dos a la vez, uno bajando y el otro subiendo... y de esta
//    forma nunca habrá silencio"
//
// Traducido a curvas: las dos pistas se APARTAN del centro para dejarle
// ese tramo a la cortinilla, en vez de sonar las dos a plena potencia y
// taparla (que es lo que pasaba, y por eso se oía bajita aunque
// estuviera al máximo).
//
//   avance   sale   entra
//    0%      100%     0%
//   30%       65%     0%
//   50%       14%    14%   <- aquí manda el moderador
//   70%        0%    65%
//  100%        0%   100%
//
// La curva de entrada es la de salida del revés, que es justo lo que
// pidió. Y el centro no queda en silencio: ahí está la cortinilla.
//
// SIN cortinilla no hay quien llene ese hueco, así que se usa igual
// potencia: las dos al 71% en el punto medio y energía constante.
// Cuánto dura la rampa de cada pista, sobre el total del cruce. Cuanto
// más corta, más se apartan las dos del centro y más sitio le dejan a
// la cortinilla. Bajado de 0,6 a 0,55 el 2026-09-16 ("baja un poco
// más"): el hueco del centro pasa del 26% al 14%. No conviene llegar a
// 0,5 -- ahí las dos pistas se quedan exactamente a cero a la vez y el
// relevo se nota como un corte, aunque la cortinilla esté sonando.
const SOLAPE = 0.55;

export function volumenesDeCruce(amplitudObjetivo, avance, hayCortinilla = false) {
  const a = Math.min(1, Math.max(0, Number(avance) || 0));
  const amplitud = Math.min(1, Math.max(0, Number(amplitudObjetivo) || 0));

  if (!hayCortinilla) {
    const angulo = (a * Math.PI) / 2;
    return {
      saliente: amplitud * Math.cos(angulo),
      entrante: amplitud * Math.sin(angulo),
    };
  }

  // La saliente recorre su rampa en el primer 60%; la entrante empieza
  // la suya en el 40% y la termina al final. Se solapan en el centro.
  const salida = Math.min(1, a / SOLAPE);
  const entrada = Math.max(0, (a - (1 - SOLAPE)) / SOLAPE);
  return {
    saliente: amplitud * Math.cos((salida * Math.PI) / 2),
    entrante: amplitud * Math.sin((entrada * Math.PI) / 2),
  };
}

// ---------- Volumen de la cortinilla ----------
// Se guarda como un REALCE en puntos sobre el volumen de la música, no
// como un volumen suyo aparte. Dos motivos:
//
//  - Sigue al volumen general. Si se baja la música al 30%, la
//    cortinilla baja con ella. Un volumen independiente reviviría un
//    fallo ya arreglado en su día: "bajar la música al 30% dejaba la
//    cortinilla atronando al 70".
//  - Y aun así puede sonar POR ENCIMA de la música, que es lo que pedía
//    el usuario (2026-09-16) para que se distinga bien del fondo.
//
// El resultado se recorta a 0-100: con la música al 95 y un realce de
// +15, la cortinilla se queda en 100, no en 110.
export const REALCE_CORTINILLA_POR_DEFECTO = 15;
export const REALCE_CORTINILLA_MINIMO = -30;
export const REALCE_CORTINILLA_MAXIMO = 40;
export const PASO_REALCE = 5;

// El guardado en el evento, o el de fábrica. Y cambiarlo, sin pasarse.
const acotarRealce = (r) => Math.min(REALCE_CORTINILLA_MAXIMO, Math.max(REALCE_CORTINILLA_MINIMO, r));
export function realceDe(evento) {
  const r = evento?.cortinillaRealce;
  return r != null && Number.isFinite(Number(r)) ? acotarRealce(Number(r)) : REALCE_CORTINILLA_POR_DEFECTO;
}
export const cambiarRealce = (actual, pasos) => acotarRealce(actual + pasos * PASO_REALCE);

export function porcentajeCortinilla(volumenMusica, realce) {
  const base = Math.min(100, Math.max(0, Number(volumenMusica) || 0));
  const r = Number.isFinite(Number(realce)) ? Number(realce) : REALCE_CORTINILLA_POR_DEFECTO;
  return Math.min(100, Math.max(0, base + acotarRealce(r)));
}
