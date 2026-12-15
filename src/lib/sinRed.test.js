// ¿Se ha quedado esta pantalla sin internet? (v126.1). El reloj, a mano.
import { describe, it, expect } from "vitest";
import { crearVigiaDeRed, cortadaYa, PREGUNTAR_A_LOS, SIN_RESPUESTA } from "./sinRed";

// Una red de mentira: `hay` dice si contesta a los latidos.
function red() {
  const r = { ahora: 1000, ultima: 1000, hay: true, latidos: 0 };
  const repasar = crearVigiaDeRed({
    ultima: () => r.ultima,
    latir: () => {
      r.latidos += 1;
      if (r.hay) r.ultima = r.ahora;
    },
  });
  // Pasan `segundos`, repasando cada uno (o cada `paso`).
  r.pasar = (segundos, paso = 1) => {
    let sin = false;
    for (let s = 0; s < segundos; s += paso) {
      r.ahora += paso * 1000;
      sin = repasar(r.ahora);
    }
    return sin;
  };
  return r;
}

describe("sin internet", () => {
  it("a los 30 segundos de no oír nada, y no antes", () => {
    // Desde el último mensaje, que pudo ser 3 segundos antes del corte.
    expect(PREGUNTAR_A_LOS + SIN_RESPUESTA - 3000).toBe(30000);
    const r = red();
    r.hay = false;
    expect(r.pasar(32)).toBe(false);
    expect(r.pasar(1)).toBe(true);
  });

  it("un corte más corto no cambia nada, y la cuenta empieza de cero", () => {
    const r = red();
    r.hay = false;
    expect(r.pasar(25)).toBe(false);
    r.hay = true;
    expect(r.pasar(9)).toBe(false);
    r.hay = false;
    expect(r.pasar(20)).toBe(false);
  });

  it("sola y con internet: pregunta de vez en cuando y sigue conectada", () => {
    const r = red();
    expect(r.pasar(600)).toBe(false);
    expect(r.latidos).toBeGreaterThan(60);
    expect(r.latidos).toBeLessThan(80);
  });

  it("detrás de otra ventana (el reloj, una vez por minuto), no se da por sorda", () => {
    const r = red();
    expect(r.pasar(600, 60)).toBe(false);
  });

  it("al volver, espera a oír a la principal antes de moverse; también si está sola", () => {
    const r = red();
    r.hay = false;
    expect(r.pasar(40)).toBe(true);
    r.hay = true;
    expect(r.pasar(5)).toBe(true);
    expect(r.pasar(7)).toBe(false);
    expect(r.pasar(60)).toBe(false);
  });

  it("si vuelve solo un instante, sigue sin red: nada de ir y venir", () => {
    const r = red();
    r.hay = false;
    r.pasar(40);
    r.ultima = r.ahora + 1; // un mensaje suelto
    for (let i = 0; i < 60; i++) expect(r.pasar(1)).toBe(true);
  });
});

describe("cuándo le toca", () => {
  it("la principal, ya; las demás, al acabar la sorpresa que se ve (parada no acabaría nunca)", () => {
    expect(cortadaYa({ sinRed: false })).toBe(false);
    expect(cortadaYa({ sinRed: true })).toBe(true);
    expect(cortadaYa({ sinRed: true, enSorpresa: true })).toBe(false);
    expect(cortadaYa({ sinRed: true, enSorpresa: true, pausado: true })).toBe(true);
    expect(cortadaYa({ sinRed: true, enSorpresa: true, esPrincipal: true })).toBe(true);
  });
});
