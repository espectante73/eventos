// Un vídeo que se queda congelado (v126.1; él, la noche del evento: «se
// quedó colgada con el vídeo karaoke»). Si su segundero no se mueve en 15
// segundos, estando en marcha y a la vista, se da por perdido y entra el
// Piloto automático (PaginaPantalla.jsx). Los dañados avisan solos (el
// «error» del propio <video>).
export const TOPE_PARADO = 15; // repasos seguidos sin moverse, uno por segundo

// Devuelve `repasar({ el, quieto })`: ¿hay que darlo por perdido? `quieto`:
// está parado a propósito (en pausa) o no se ve (la página, detrás). Se
// cuentan repasos, no segundos: con la página detrás el reloj va frenado.
export function crearVigiaDeVideo(tope = TOPE_PARADO) {
  let visto = { el: null, src: null, punto: null };
  let quietos = 0;
  return function repasar({ el, quieto = false } = {}) {
    const src = el?.getAttribute("src") ?? null;
    const punto = el?.currentTime ?? null;
    const igual = Boolean(src) && el === visto.el && src === visto.src && punto === visto.punto;
    visto = { el, src, punto };
    quietos = igual && !quieto && !el.ended ? quietos + 1 : 0;
    if (quietos < tope) return false;
    quietos = 0;
    return true;
  };
}
