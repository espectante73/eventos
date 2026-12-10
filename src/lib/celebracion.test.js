// «¡Es hoy!» lo celebra (v121): la física del confeti y los fuegos.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import {
  crearCelebracion,
  avanzar,
  programarLatido,
  lanzarCohete,
  direccionConfeti,
  PERIODO_LATIDO,
  PICO_LATIDO,
  SUBIDA_COHETE,
  CONFETI_POR_LATIDO,
  CHISPAS_POR_ESTALLIDO,
  CAIDA_PAPEL,
} from "./celebracion";

// Azar de mentira, siempre igual.
const azarFijo = () => {
  let s = 7;
  return () => ((s = (s * 9301 + 49297) % 233280) / 233280);
};
const ANCHO = 390;
const ALTO = 844;
// El sello de la app: abajo a la izquierda.
const SELLO_APP = { x: 54, y: ALTO - 54 };

// Una sola pieza: el latido de la hoja de estilos dura lo mismo que el del motor.
it("el latido de .sello-es-hoy (index.css) dura PERIODO_LATIDO", () => {
  const css = readFileSync("src/index.css", "utf-8");
  expect(css).toMatch(new RegExp(`\\.sello-es-hoy \\{\\s*animation: latido-es-hoy ${PERIODO_LATIDO}s ease-in-out infinite;`));
});

describe("hacia dónde sale el confeti", () => {
  it("con el sello abajo a la izquierda, hacia arriba y a la derecha; con el sello arriba a la derecha, hacia abajo y a la izquierda", () => {
    const desdeAbajo = direccionConfeti(SELLO_APP, ANCHO, ALTO);
    expect(Math.cos(desdeAbajo)).toBeGreaterThan(0);
    expect(Math.sin(desdeAbajo)).toBeLessThan(0);
    const desdeArriba = direccionConfeti({ x: 330, y: 230 }, ANCHO, ALTO);
    expect(Math.cos(desdeArriba)).toBeLessThan(0);
    expect(Math.sin(desdeArriba)).toBeGreaterThan(0);
  });

  it("para los zurdos (sello abajo a la derecha), hacia arriba y a la izquierda", () => {
    const zurdo = direccionConfeti({ x: ANCHO - 54, y: ALTO - 54 }, ANCHO, ALTO);
    expect(Math.cos(zurdo)).toBeLessThan(0);
    expect(Math.sin(zurdo)).toBeLessThan(0);
  });
});

describe("con cada latido", () => {
  it("se prepara una vez por latido: el confeti justo antes del pico y tres cohetes que estallan con él", () => {
    const estado = crearCelebracion();
    const entorno = { ancho: ANCHO, alto: ALTO, sello: () => SELLO_APP, azar: azarFijo() };
    programarLatido(estado, 0.2, entorno);
    programarLatido(estado, 1.9, entorno);
    expect(estado.programados.map((p) => p.tipo)).toEqual(["confeti", "cohete", "cohete", "cohete"]);
    const [confeti, ...cohetes] = estado.programados;
    expect(confeti.en).toBeCloseTo(PICO_LATIDO - 0.12);
    // Cada cohete estalla al llegar arriba: en el pico o muy poco después.
    for (const c of cohetes) {
      expect(c.en + SUBIDA_COHETE).toBeGreaterThanOrEqual(PICO_LATIDO);
      expect(c.en + SUBIDA_COHETE).toBeLessThan(PICO_LATIDO + 0.8);
      expect(c.desde.y).toBeGreaterThan(ALTO);
    }
    programarLatido(estado, PERIODO_LATIDO + 0.1, entorno);
    expect(estado.programados).toHaveLength(8);
  });

  it("al pasar el latido salen el confeti y las chispas de los tres cohetes, y luego se apagan todos", () => {
    const estado = crearCelebracion();
    const entorno = { ancho: ANCHO, alto: ALTO, sello: () => SELLO_APP, azar: azarFijo() };
    const dt = 1 / 60;
    let maxPapeles = 0;
    let maxChispas = 0;
    let caidaTardia = 0;
    for (let t = 0; t < 2 * PERIODO_LATIDO; t += dt) {
      avanzar(estado, t, dt, entorno);
      maxPapeles = Math.max(maxPapeles, estado.papeles.length);
      maxChispas = Math.max(maxChispas, estado.chispas.length);
      for (const p of estado.papeles) if (p.vida > 2) caidaTardia = Math.max(caidaTardia, p.vy);
    }
    expect(maxPapeles).toBeGreaterThanOrEqual(CONFETI_POR_LATIDO);
    expect(maxChispas).toBeGreaterThanOrEqual(3 * CHISPAS_POR_ESTALLIDO);
    // Pasado el impulso, un papel cae despacio, a su velocidad.
    expect(caidaTardia).toBeGreaterThan(CAIDA_PAPEL * 0.8);
    expect(caidaTardia).toBeLessThan(CAIDA_PAPEL * 1.2);
    // Sin sello (se ha ido de la pantalla), sin confeti nuevo; lo que hay se apaga solo.
    const sinSello = { ...entorno, sello: () => null };
    for (let t = PERIODO_LATIDO; t < 4 * PERIODO_LATIDO; t += dt) avanzar(estado, t, dt, sinSello);
    expect(estado.papeles).toHaveLength(0);
  });

  // El fallo del tablón: con un tope de golpe, lo lanzado hacia abajo bajaba en fila.
  it("con el sello arriba (el tablón), el confeti baja repartido, no en fila", () => {
    const estado = crearCelebracion();
    const sello = { x: 320, y: 200 };
    const entorno = { ancho: ANCHO, alto: ALTO, sello: () => sello, azar: azarFijo() };
    const dt = 1 / 60;
    let t = 0;
    while (!estado.papeles.length) avanzar(estado, (t += dt), dt, entorno);
    for (let k = 0; k < 30; k++) avanzar(estado, (t += dt), dt, entorno);
    const alturas = estado.papeles.map((p) => p.y);
    expect(Math.max(...alturas) - Math.min(...alturas)).toBeGreaterThan(150);
  });

  it("un cohete llega a su sitio frenando y estalla ahí", () => {
    const estado = crearCelebracion();
    lanzarCohete(estado, { x: 60, y: ALTO + 10 }, { x: 120, y: 200 }, ["oro"]);
    const c = estado.cohetes[0];
    const dt = 1 / 240;
    let velocidades = [];
    while (estado.cohetes.length) {
      velocidades.push(Math.abs(c.vy));
      avanzar(estado, 0, dt, { ancho: ANCHO, alto: ALTO, sello: () => null, azar: azarFijo() });
      // `avanzar` también programa latidos: aquí solo interesa el cohete.
      estado.programados.length = 0;
    }
    expect(c.x).toBeCloseTo(120, -1);
    expect(c.y).toBeCloseTo(200, -1);
    // Frena al subir.
    expect(velocidades.at(-1)).toBeLessThan(velocidades[0] / 5);
    expect(estado.chispas).toHaveLength(CHISPAS_POR_ESTALLIDO);
    expect(estado.destellos).toHaveLength(1);
  });
});
