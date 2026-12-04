// Lo que se oye y se nota al leer un QR en la entrada (él, v111.3: «falta
// la respuesta háptica del lector»). Leer no es un toque del dedo, y sin
// toque el iPhone no deja vibrar a una página (Apple lo cerró en iOS 26.5:
// ver lib/respuestaTactil.js). Así que, para todos los móviles:
// - un bip como el de la caja del súper si vale, y dos graves si no;
// - el destello verde o rojo del recuadro de la cámara (LectorQr);
// - en Android, además, vibra: una vez si vale, dos si no.
// El bip suena aunque el móvil esté en silencio (en la entrada hay ruido y
// el acomodador no mira el móvil): navigator.audioSession «playback».
import { contextoSonido } from "./respuestaTactil";

export const SENAL = { VALE: "vale", NO_VALE: "noVale" };

const VIBRACION = { vale: 80, noVale: [80, 90, 80] };
// En segundos: cuándo empieza cada pitido y cuánto dura.
const PITIDOS = {
  vale: [{ hz: 2000, desde: 0, dura: 0.12 }],
  noVale: [
    { hz: 340, desde: 0, dura: 0.13 },
    { hz: 340, desde: 0.21, dura: 0.13 },
  ],
};
const VOLUMEN = 0.25;

// Al tocar «Leer…»: deja el sonido listo (el iPhone solo lo enciende en un
// toque) y que suene también en silencio.
export function prepararSenal(win = window) {
  try {
    if (win.navigator.audioSession) win.navigator.audioSession.type = "playback";
  } catch {
    /* sin esto suena igual, salvo en silencio */
  }
  try {
    contextoSonido(win);
  } catch {
    /* sin sonido: queda el destello */
  }
}

export function senalLectura(tipo, win = window) {
  if (typeof win.navigator.vibrate === "function") {
    try {
      win.navigator.vibrate(VIBRACION[tipo]);
    } catch {
      /* sin vibración: queda el bip */
    }
  }
  try {
    const ctx = contextoSonido(win);
    if (!ctx) return;
    const inicio = ctx.currentTime + 0.01;
    for (const { hz, desde, dura } of PITIDOS[tipo]) {
      const oscilador = ctx.createOscillator();
      oscilador.type = "square";
      oscilador.frequency.value = hz;
      const volumen = ctx.createGain();
      const a = inicio + desde;
      const b = a + dura;
      volumen.gain.setValueAtTime(0.0001, a);
      volumen.gain.exponentialRampToValueAtTime(VOLUMEN, a + 0.008);
      volumen.gain.setValueAtTime(VOLUMEN, b - 0.02);
      volumen.gain.exponentialRampToValueAtTime(0.0001, b);
      oscilador.connect(volumen).connect(ctx.destination);
      oscilador.start(a);
      oscilador.stop(b + 0.02);
    }
  } catch {
    /* sin sonido: queda el destello */
  }
}
