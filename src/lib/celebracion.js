// «¡Es hoy!» lo celebra (v121, él: «cuando llegue mañana, emular fuegos
// artificiales o confeti… que se repita como el parpadeo del contador»;
// eligió los dos a la vez, «más protagonista», y luego que fluyera natural:
// boceto 3, «excelente, me gusta así»).
//
// Aquí solo la física, sin pantalla (se prueba sin navegador); la dibuja
// components/CelebracionEsHoy.jsx. Con cada latido del sello (cada 3 s):
// - el confeti sale del sello hacia el centro de la pantalla, el aire lo
//   frena y cae despacio, balanceándose y dándose la vuelta como un papel;
// - tres cohetes suben desde abajo, uno tras otro, frenando, y estallan en
//   chispas que se abren, caen despacio y se apagan.
// ⚠️ «Escalonado» (él, boceto 2): era animar por tramos con CSS, que frena
// y arranca en cada tramo. Por eso física por imagen, no keyframes.
import { C } from "../theme";

// El latido del sello: el mismo de .sello-es-hoy en index.css.
export const PERIODO_LATIDO = 3;
// El momento de más fuerza del latido (la mitad).
export const PICO_LATIDO = PERIODO_LATIDO / 2;
// Lo que tarda un cohete en llegar arriba: fijo, para que estalle con el
// latido en cualquier pantalla (un móvil o el Mac).
export const SUBIDA_COHETE = 0.8;
export const CONFETI_POR_LATIDO = 70;
// Cuánto frena el aire al confeti (lo que le queda de velocidad tras 1 s).
const AIRE_PAPEL = 0.18;
// La velocidad a la que cae un papel, en px/s. Se llega a ella sola: la
// gravedad y el aire se equilibran ahí. ⚠️ Sin tope de golpe: con tope, el
// confeti lanzado hacia abajo (el tablón) bajaba en fila, todo a la vez.
export const CAIDA_PAPEL = 150;
const GRAVEDAD_PAPEL = CAIDA_PAPEL * -Math.log(AIRE_PAPEL);
export const CHISPAS_POR_ESTALLIDO = 64;

export const COLORES_CONFETI = [C.goldClaro, C.gold, C.ink, C.blanco, C.champanClaro, C.verdeHondo];
export const COLORES_CHISPAS = [
  [C.champanClaro, C.goldClaro, C.blanco],
  [C.verdeHondo, C.ink, C.goldClaro],
  [C.gold, C.champanClaro, C.blanco],
];

const entre = (azar, a, b) => a + azar() * (b - a);

export function crearCelebracion() {
  return { papeles: [], cohetes: [], chispas: [], destellos: [], programados: [], ultimoCiclo: null };
}

// Hacia dónde sale el confeti: hacia el centro de la pantalla, algo más
// arriba si el sello está abajo (la esquina de la app) y algo más abajo si
// está arriba (el recuadro verde del tablón). Vale también para zurdos.
export function direccionConfeti(sello, ancho, alto) {
  const objetivoY = sello.y > alto / 2 ? alto * 0.3 : alto * 0.6;
  return Math.atan2(objetivoY - sello.y, ancho / 2 - sello.x);
}

export function lanzarConfeti(estado, sello, { ancho, alto, azar = Math.random }) {
  const centro = direccionConfeti(sello, ancho, alto);
  const abierto = sello.y > alto / 2 ? 0.9 : 1.15; // radianes a cada lado
  for (let i = 0; i < CONFETI_POR_LATIDO; i++) {
    const angulo = centro + entre(azar, -abierto, abierto);
    const velocidad = entre(azar, 260, 760);
    estado.papeles.push({
      x: sello.x,
      y: sello.y,
      vx: Math.cos(angulo) * velocidad,
      vy: Math.sin(angulo) * velocidad,
      ancho: entre(azar, 6, 10),
      alto: entre(azar, 9, 15),
      giro: entre(azar, 0, Math.PI * 2),
      vgiro: entre(azar, -9, 9),
      vuelta: entre(azar, 0, Math.PI * 2),
      vvuelta: entre(azar, 5, 12),
      balanceo: entre(azar, 0, Math.PI * 2),
      color: COLORES_CONFETI[i % COLORES_CONFETI.length],
      redondo: azar() < 0.2,
      vida: 0,
      dura: entre(azar, 3.2, 4.6),
    });
  }
}

// Sube frenando y llega a (destX, destY) justo en SUBIDA_COHETE.
export function lanzarCohete(estado, desde, destino, colores) {
  const subida = Math.max(1, desde.y - destino.y);
  const gravedad = (2 * subida) / SUBIDA_COHETE ** 2;
  estado.cohetes.push({ x: desde.x, y: desde.y, vx: (destino.x - desde.x) / SUBIDA_COHETE, vy: -gravedad * SUBIDA_COHETE, gravedad, colores, vida: 0, rastro: [] });
}

export function estallar(estado, cohete, azar = Math.random) {
  for (let i = 0; i < CHISPAS_POR_ESTALLIDO; i++) {
    const angulo = (i / CHISPAS_POR_ESTALLIDO) * Math.PI * 2 + entre(azar, -0.05, 0.05);
    const velocidad = entre(azar, 90, 230) * (azar() < 0.85 ? 1 : 0.5);
    estado.chispas.push({
      x: cohete.x,
      y: cohete.y,
      vx: Math.cos(angulo) * velocidad + cohete.vx * 0.15,
      vy: Math.sin(angulo) * velocidad,
      color: cohete.colores[i % cohete.colores.length],
      grueso: entre(azar, 1.6, 2.6),
      vida: 0,
      dura: entre(azar, 1.1, 1.7),
    });
  }
  estado.destellos.push({ x: cohete.x, y: cohete.y, vida: 0, dura: 0.35 });
}

// Prepara el latido que viene: el confeti al llegar al pico y los tres
// cohetes antes, con un poco de desfase, para que estallen con él.
export function programarLatido(estado, ahora, { ancho, alto, sello, azar = Math.random }) {
  const ciclo = Math.floor(ahora / PERIODO_LATIDO);
  if (ciclo === estado.ultimoCiclo) return;
  estado.ultimoCiclo = ciclo;
  const base = ciclo * PERIODO_LATIDO;
  estado.programados.push({ en: base + PICO_LATIDO - 0.12, tipo: "confeti" });
  const destinos = [
    { x: ancho * entre(azar, 0.2, 0.4), y: alto * entre(azar, 0.18, 0.28) },
    { x: ancho * entre(azar, 0.6, 0.82), y: alto * entre(azar, 0.3, 0.42) },
    { x: ancho * entre(azar, 0.35, 0.65), y: alto * entre(azar, 0.08, 0.16) },
  ];
  let retraso = 0;
  destinos.forEach((destino, i) => {
    // Desde abajo: bajo el sello si está abajo (la esquina de la app); si
    // no, por el medio de la pantalla.
    const s = sello?.();
    const x = s && s.y > alto / 2 ? s.x + entre(azar, -10, 20) : ancho * entre(azar, 0.3, 0.7);
    estado.programados.push({ en: base + PICO_LATIDO - SUBIDA_COHETE + 0.05 + retraso, tipo: "cohete", desde: { x, y: alto + 10 }, destino, colores: COLORES_CHISPAS[i % COLORES_CHISPAS.length] });
    retraso += entre(azar, 0.18, 0.32);
  });
}

// Una imagen: lo programado que toca, y cada cosa se mueve `dt` segundos.
export function avanzar(estado, ahora, dt, { ancho, alto, sello, azar = Math.random }) {
  programarLatido(estado, ahora + 1, { ancho, alto, sello, azar });
  for (let i = estado.programados.length - 1; i >= 0; i--) {
    const p = estado.programados[i];
    if (p.en > ahora) continue;
    estado.programados.splice(i, 1);
    if (p.tipo === "confeti") {
      const s = sello?.();
      if (s) lanzarConfeti(estado, s, { ancho, alto, azar });
    } else lanzarCohete(estado, p.desde, p.destino, p.colores);
  }

  for (let i = estado.cohetes.length - 1; i >= 0; i--) {
    const c = estado.cohetes[i];
    c.rastro.push({ x: c.x, y: c.y });
    if (c.rastro.length > 10) c.rastro.shift();
    c.vida += dt;
    c.vy += c.gravedad * dt;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    if (c.vida >= SUBIDA_COHETE) {
      estallar(estado, c, azar);
      estado.cohetes.splice(i, 1);
    }
  }

  // Las chispas: el aire las frena y caen despacio.
  const roceChispa = Math.pow(0.12, dt);
  for (let i = estado.chispas.length - 1; i >= 0; i--) {
    const s = estado.chispas[i];
    s.vida += dt;
    if (s.vida >= s.dura) {
      estado.chispas.splice(i, 1);
      continue;
    }
    s.vx *= roceChispa;
    s.vy = s.vy * roceChispa + 110 * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
  }
  for (let i = estado.destellos.length - 1; i >= 0; i--) {
    estado.destellos[i].vida += dt;
    if (estado.destellos[i].vida >= estado.destellos[i].dura) estado.destellos.splice(i, 1);
  }

  // El confeti: el aire lo frena y cae a la velocidad de un papel.
  const roceConfeti = Math.pow(AIRE_PAPEL, dt);
  for (let i = estado.papeles.length - 1; i >= 0; i--) {
    const p = estado.papeles[i];
    p.vida += dt;
    if (p.vida >= p.dura || p.y > alto + 30) {
      estado.papeles.splice(i, 1);
      continue;
    }
    p.vx *= roceConfeti;
    p.vy = p.vy * roceConfeti + GRAVEDAD_PAPEL * dt;
    p.balanceo += dt * 3.2;
    p.x += (p.vx + Math.sin(p.balanceo) * 28) * dt;
    p.y += p.vy * dt;
    p.giro += p.vgiro * dt;
    p.vuelta += p.vvuelta * dt;
  }
  return estado;
}

// Lo transparente que se ve cada cosa al acabar su vida (se apaga suave).
export const alfaPapel = (p) => (p.vida > p.dura - 0.6 ? Math.max(0, (p.dura - p.vida) / 0.6) : 1);
export const alfaChispa = (s) => {
  const t = s.vida / s.dura;
  return t < 0.7 ? 1 : Math.max(0, 1 - (t - 0.7) / 0.3);
};
