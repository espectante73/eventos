// Ajustes del micrófono de emergencia (v119.2, él: «una ruedita de
// configuración para el micro… y así no queda como algo programado que
// harías tú, sino como una opción de ajuste del micro o de su
// sensibilidad»). Cuatro, cada uno de 0 (o 1) a 10, con − y +:
// - volumen: cuánto sube la voz el ordenador (el 6 es la subida de la
//   v119.1, ×3);
// - filtro de eco: una «puerta» que solo deja pasar el sonido fuerte (la
//   voz directa) y calla el eco, más flojo, en las pausas;
// - cortar graves: quita lo grave, lo que más rebota en una sala (una onda
//   grave mide metros: rodea los altavoces y sale hacia todos lados, él);
// - bajada de la música mientras se habla (antes, fija a un tercio).
// Se guardan en el ordenador que suena, que es donde se aplican; el mando
// los cambia con una orden, como el volumen de la música.

export const AJUSTES_MICRO_DE_FABRICA = { volumen: 6, filtro: 0, graves: 0, bajada: 7 };
export const LIMITES_MICRO = { volumen: [1, 10], filtro: [0, 10], graves: [0, 10], bajada: [0, 10] };
export const CLAVE_AJUSTES_MICRO = "multimedia-ajustes-micro";

// Lo que significa cada número.
export const gananciaMicro = (n) => n / 2;
// En decibelios; null = puerta abierta siempre. Del 1 (deja pasar casi
// todo) al 10 (solo una voz fuerte y cerca).
export const umbralPuerta = (n) => (n ? -55 + 3 * n : null);
// En hercios; 0 = sin cortar. Del 1 (75 Hz, solo el retumbe) al 10
// (300 Hz, la voz queda fina pero se entiende).
export const corteGraves = (n) => (n ? 50 + 25 * n : 0);
// Cuánto de la música queda mientras se habla: 0 no baja, 10 se apaga.
export const factorBajada = (n) => 1 - n / 10;

export function textoAjusteMicro(clave, n) {
  if (clave === "bajada") return n === 0 ? "No baja" : n === 10 ? "Se apaga" : String(n);
  if ((clave === "filtro" || clave === "graves") && n === 0) return "Apagado";
  return String(n);
}

export function normalizarAjustesMicro(ajustes) {
  const limpio = { ...AJUSTES_MICRO_DE_FABRICA };
  for (const [clave, [min, max]] of Object.entries(LIMITES_MICRO)) {
    const n = Math.round(Number(ajustes?.[clave]));
    if (Number.isFinite(n)) limpio[clave] = Math.min(max, Math.max(min, n));
  }
  return limpio;
}

// Un paso arriba o abajo, sin salirse de sus límites.
export const pasoAjusteMicro = (ajustes, clave, direccion) => normalizarAjustesMicro({ ...ajustes, [clave]: (ajustes?.[clave] ?? 0) + direccion });

export function leerAjustesMicro(almacen = globalThis.localStorage) {
  try {
    return normalizarAjustesMicro(JSON.parse(almacen?.getItem(CLAVE_AJUSTES_MICRO) || "null") || {});
  } catch {
    return { ...AJUSTES_MICRO_DE_FABRICA };
  }
}

export function guardarAjustesMicro(ajustes, almacen = globalThis.localStorage) {
  try {
    almacen?.setItem(CLAVE_AJUSTES_MICRO, JSON.stringify(normalizarAjustesMicro(ajustes)));
  } catch {
    // Sin sitio en el navegador: vale para esta vez.
  }
}

// ---------- La puerta del filtro de eco ----------
// Cuánto se queda abierta tras el último sonido fuerte: sin esto se
// comería las sílabas flojas de en medio de una frase.
export const MANTENER_PUERTA = 300;

// El nivel de un trozo de sonido, en decibelios (0 = lo más fuerte).
export function nivelDb(muestras) {
  let suma = 0;
  for (const m of muestras) suma += m * m;
  const rms = Math.sqrt(suma / (muestras.length || 1));
  return 20 * Math.log10(rms || 1e-8);
}

// Abierta si suena por encima del umbral, y un rato más después.
export function siguientePuerta(estado, nivel, umbral, ahora, mantener = MANTENER_PUERTA) {
  if (umbral == null || nivel >= umbral) return { abierta: true, ultimoFuerte: ahora };
  if (estado.abierta && ahora - estado.ultimoFuerte < mantener) return estado;
  return { abierta: false, ultimoFuerte: estado.ultimoFuerte };
}
