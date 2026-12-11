// Tiempo real mueve la pantalla (v122): Acreditación pone el marcador,
// Cóctel lo quita y vuelve al Logo, Acomodación empieza las mesas.
import { describe, it, expect } from "vitest";
import { ordenesAlMarcar, pasoAcreditacion } from "./tiempoRealEnPantalla";
import { idsDePasos } from "./horasCronograma";
import { MARGEN_ARRANQUE } from "./pantallas";

const bloques = [
  { duracionMin: 30, texto: "Acreditación" },
  { duracionMin: 45, texto: "Cóctel" },
  { duracionMin: 15, texto: "Acomodación" },
  { duracionMin: 90, texto: "Picoteo y Cena" },
];
const [ACREDITACION, COCTEL, ACOMODACION, CENA] = idsDePasos(bloques);
const AHORA = 1_000_000;
const a = AHORA + MARGEN_ARRANQUE;
const pantalla = (extra) => ({ aparato: "a", numero: 1, poniendo: "logo", visto: AHORA, ...extra });

describe("ordenesAlMarcar", () => {
  it("encuentra la Acreditación por su nombre, con o sin tilde", () => {
    expect(pasoAcreditacion(bloques)).toBe(ACREDITACION);
    expect(pasoAcreditacion([{ texto: "acreditacion" }])).toBe(idsDePasos([{ texto: "acreditacion" }])[0]);
  });

  it("Acreditación: el marcador en la que ya lo tenía, con su estilo", () => {
    const pantallas = { a: pantalla(), b: pantalla({ aparato: "b", numero: 2, marcador: { en: 2, estilo: "borde" } }) };
    const [orden] = ordenesAlMarcar(bloques, ACREDITACION, pantallas, AHORA);
    expect(orden[0]).toBe("marcador");
    expect(orden[1]).toBe(2);
    expect(orden[2]).toEqual({ estilo: "borde", a });
  });

  it("Acreditación sin elegida: la primera con número; sin noticias de ninguna, la 1", () => {
    const pantallas = { b: pantalla({ aparato: "b", numero: 3 }), c: pantalla({ aparato: "c", numero: 2 }) };
    expect(ordenesAlMarcar(bloques, ACREDITACION, pantallas, AHORA)[0][1]).toBe(2);
    expect(ordenesAlMarcar(bloques, ACREDITACION, {}, AHORA)[0][1]).toBe(1);
  });

  it("Cóctel: quita el marcador; el Logo solo si se ve otro vídeo", () => {
    const conLogo = ordenesAlMarcar(bloques, COCTEL, { a: pantalla() }, AHORA);
    expect(conLogo.map(([accion, valor]) => [accion, valor])).toEqual([["marcador", null]]);
    const conOtro = ordenesAlMarcar(bloques, COCTEL, { a: pantalla({ poniendo: "fotos1" }) }, AHORA);
    expect(conOtro.map(([accion, valor]) => [accion, valor])).toEqual([["marcador", null], ["poner", "logo"]]);
  });

  it("Acomodación: la primera mesa en todas, a la vez", () => {
    expect(ordenesAlMarcar(bloques, ACOMODACION, {}, AHORA)).toEqual([["mesas", 0, { a }]]);
  });

  it("los demás pasos, y un cronograma sin esos nombres, no tocan la pantalla", () => {
    expect(ordenesAlMarcar(bloques, CENA, {}, AHORA)).toEqual([]);
    const otros = [{ texto: "Llegada" }, { texto: "Baile" }];
    for (const id of idsDePasos(otros)) expect(ordenesAlMarcar(otros, id, {}, AHORA)).toEqual([]);
    expect(ordenesAlMarcar(bloques, null, {}, AHORA)).toEqual([]);
  });
});
