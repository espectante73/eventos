// v75.2 (él): en la Lista, quién ha entrado al tablón, con un circulito.
import { describe, it, expect } from "vitest";
import { estadoTablon, contarTablon, enElFiltroTablon, SIN_ENTRAR } from "./entradasTablon";

const evento = { fecha: "2026-12-11" };
const g = (extra = {}) => ({ id: "1", confirmado: true, anioNacimiento: "1980", telefono: "+34600000000", ...extra });
const entradas = { 1: "2026-10-27T17:40:00Z" };

describe("estadoTablon", () => {
  it("verde si ha entrado, rojo si no", () => {
    expect(estadoTablon(g(), entradas, evento)).toEqual({ entro: true, cuando: "2026-10-27T17:40:00Z" });
    expect(estadoTablon(g(), {}, evento)).toEqual({ entro: false, sinAnio: false, sinTablon: false });
  });

  it("sin teléfono no tiene tablón (su enlace va por WhatsApp); el negro es fijo: no mira las entradas", () => {
    expect(estadoTablon(g({ telefono: " " }), {}, evento)).toEqual({ entro: false, sinAnio: false, sinTablon: true });
    expect(estadoTablon(g({ telefono: "" }), entradas, evento)).toEqual({ entro: false, sinAnio: false, sinTablon: true });
  });

  it("nada mientras no han llegado las entradas", () => {
    expect(estadoTablon(g(), null, evento)).toBe(null);
  });

  it("solo quien puede entrar: confirmado, no excluido, sin «No asiste»", () => {
    expect(estadoTablon(g({ confirmado: false }), {}, evento)).toBe(null);
    expect(estadoTablon(g({ excluidoTablon: true }), {}, evento)).toBe(null);
    expect(estadoTablon(g({ noAsiste: true }), {}, evento)).toBe(null);
  });

  it("la edad no importa: un menor con teléfono puede entrar; sin él, no (v101.6)", () => {
    expect(estadoTablon(g({ anioNacimiento: "2015" }), {}, evento)).toEqual({ entro: false, sinAnio: false, sinTablon: false });
    expect(estadoTablon(g({ anioNacimiento: "2015", telefono: "" }), {}, evento)).toEqual({ entro: false, sinAnio: false, sinTablon: true });
  });

  it("sin año no puede entrar todavía: rojo, y se dice por qué", () => {
    expect(estadoTablon(g({ anioNacimiento: "" }), {}, evento)).toEqual({ entro: false, sinAnio: true, sinTablon: false });
  });
});

describe("contarTablon", () => {
  it("cuenta los verdes, los rojos y los negros (sin teléfono); los no confirmados, no cuentan", () => {
    const lista = [g(), g({ id: "2" }), g({ id: "5", telefono: "" }), g({ id: "3", confirmado: false }), g({ id: "4", anioNacimiento: "2015" }), g({ id: "6", anioNacimiento: "2018", telefono: "" })];
    expect(contarTablon(lista, entradas, evento)).toEqual({ entraron: 1, sinEntrar: 2, sinTablon: 2 });
    expect(contarTablon(lista, null, evento)).toBe(null);
  });
});

describe("el filtro del número rojo (v105)", () => {
  it("con él puesto, solo los del circulito rojo: los mismos que cuenta", () => {
    const lista = [g({ id: "1" }), g({ id: "2" }), g({ id: "3", telefono: "" }), g({ id: "4", confirmado: false })];
    const rojos = lista.filter((x) => enElFiltroTablon(x, entradas, evento, SIN_ENTRAR)).map((x) => x.id);
    expect(rojos).toEqual(["2"]);
    expect(rojos.length).toBe(contarTablon(lista, entradas, evento).sinEntrar);
  });

  it("sin filtro, todos; sin las entradas aún, nadie", () => {
    expect(enElFiltroTablon(g(), entradas, evento, "")).toBe(true);
    expect(enElFiltroTablon(g(), null, evento, SIN_ENTRAR)).toBe(false);
  });
});
