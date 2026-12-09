// Los cuatro ajustes del micro (v119.2, él: «una ruedita de configuración
// para el micro… y así no queda como algo programado que harías tú»).
import { describe, it, expect } from "vitest";
import {
  AJUSTES_MICRO_DE_FABRICA,
  gananciaMicro,
  umbralPuerta,
  corteGraves,
  factorBajada,
  textoAjusteMicro,
  normalizarAjustesMicro,
  pasoAjusteMicro,
  leerAjustesMicro,
  guardarAjustesMicro,
  CLAVE_AJUSTES_MICRO,
  nivelDb,
  siguientePuerta,
  MANTENER_PUERTA,
} from "./ajustesMicro";

const almacenFalso = () => {
  const datos = {};
  return { datos, getItem: (k) => datos[k] ?? null, setItem: (k, v) => (datos[k] = v) };
};

describe("ajustes del micro", () => {
  it("de fábrica, lo de la v119.1: subida ×3, sin filtro ni corte, la música a un 30 %", () => {
    expect(AJUSTES_MICRO_DE_FABRICA).toEqual({ volumen: 6, filtro: 0, graves: 0, bajada: 7 });
    expect(gananciaMicro(6)).toBe(3);
    expect(umbralPuerta(0)).toBeNull();
    expect(corteGraves(0)).toBe(0);
    expect(factorBajada(7)).toBeCloseTo(0.3);
  });

  it("qué significa cada número", () => {
    expect([gananciaMicro(1), gananciaMicro(10)]).toEqual([0.5, 5]);
    expect([umbralPuerta(1), umbralPuerta(10)]).toEqual([-52, -25]);
    expect([corteGraves(1), corteGraves(10)]).toEqual([75, 300]);
    expect([factorBajada(0), factorBajada(10)]).toEqual([1, 0]);
  });

  it("lo que se lee en el visor", () => {
    expect(textoAjusteMicro("volumen", 6)).toBe("6");
    expect(textoAjusteMicro("filtro", 0)).toBe("Apagado");
    expect(textoAjusteMicro("graves", 0)).toBe("Apagado");
    expect(textoAjusteMicro("graves", 3)).toBe("3");
    expect(textoAjusteMicro("bajada", 0)).toBe("No baja");
    expect(textoAjusteMicro("bajada", 10)).toBe("Se apaga");
    expect(textoAjusteMicro("bajada", 7)).toBe("7");
  });

  it("− y + no se salen de sus límites; lo raro vuelve a lo de fábrica", () => {
    expect(pasoAjusteMicro(AJUSTES_MICRO_DE_FABRICA, "volumen", 1).volumen).toBe(7);
    expect(pasoAjusteMicro({ ...AJUSTES_MICRO_DE_FABRICA, volumen: 1 }, "volumen", -1).volumen).toBe(1);
    expect(pasoAjusteMicro({ ...AJUSTES_MICRO_DE_FABRICA, filtro: 10 }, "filtro", 1).filtro).toBe(10);
    expect(pasoAjusteMicro(AJUSTES_MICRO_DE_FABRICA, "filtro", -1).filtro).toBe(0);
    expect(normalizarAjustesMicro({ volumen: "x", graves: 3.6, bajada: 40 })).toEqual({ volumen: 6, filtro: 0, graves: 4, bajada: 10 });
  });

  it("se guardan en el ordenador y se leen igual; sin nada guardado, los de fábrica", () => {
    const almacen = almacenFalso();
    expect(leerAjustesMicro(almacen)).toEqual(AJUSTES_MICRO_DE_FABRICA);
    guardarAjustesMicro({ volumen: 8, filtro: 4, graves: 2, bajada: 10 }, almacen);
    expect(JSON.parse(almacen.datos[CLAVE_AJUSTES_MICRO])).toEqual({ volumen: 8, filtro: 4, graves: 2, bajada: 10 });
    expect(leerAjustesMicro(almacen)).toEqual({ volumen: 8, filtro: 4, graves: 2, bajada: 10 });
  });
});

describe("la puerta del filtro de eco", () => {
  it("el nivel de un trozo de sonido, en decibelios", () => {
    expect(nivelDb(new Float32Array(8).fill(1))).toBeCloseTo(0);
    expect(nivelDb(new Float32Array(8).fill(0.1))).toBeCloseTo(-20);
    expect(nivelDb(new Float32Array(8))).toBeLessThan(-100);
  });

  it("fuerte, abierta; flojo, se cierra pasado el rato; sin filtro, siempre abierta", () => {
    let puerta = { abierta: true, ultimoFuerte: 0 };
    puerta = siguientePuerta(puerta, -10, -40, 1000);
    expect(puerta).toEqual({ abierta: true, ultimoFuerte: 1000 });
    // Una sílaba floja en medio de la frase: sigue abierta.
    expect(siguientePuerta(puerta, -60, -40, 1000 + MANTENER_PUERTA - 1).abierta).toBe(true);
    // El eco en la pausa: se cierra.
    expect(siguientePuerta(puerta, -60, -40, 1000 + MANTENER_PUERTA + 1).abierta).toBe(false);
    expect(siguientePuerta({ abierta: false, ultimoFuerte: 0 }, -90, null, 5000).abierta).toBe(true);
  });
});
