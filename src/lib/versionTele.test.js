// La versión de la tele, vista desde la ventana principal del mismo
// ordenador (v122.1): la pantalla la dice, la principal la escucha.
import { describe, it, expect } from "vitest";
import { anunciarVersionTele, vigilarVersionTele, teleAtrasada, CANAL_VERSION_TELE } from "./versionTele";

// Un canal del navegador de mentira: lo que dice uno lo oyen los demás del
// mismo nombre (no él mismo), como BroadcastChannel.
function canales() {
  const abiertos = new Set();
  return class {
    constructor(nombre) {
      this.nombre = nombre;
      this.onmessage = null;
      abiertos.add(this);
    }
    postMessage(data) {
      for (const otro of abiertos) if (otro !== this && otro.nombre === this.nombre) otro.onmessage?.({ data });
    }
    close() {
      abiertos.delete(this);
    }
  };
}
const ventanaFalsa = () => {
  const oyentes = {};
  return {
    addEventListener: (tipo, fn) => (oyentes[tipo] = fn),
    removeEventListener: (tipo) => delete oyentes[tipo],
    disparar: (tipo) => oyentes[tipo]?.(),
  };
};

describe("la versión de la tele", () => {
  it("la principal abierta después pregunta y la tele contesta; al cerrarla, ninguna", () => {
    const Canal = canales();
    const ventana = ventanaFalsa();
    const dejar = anunciarVersionTele("122", { Canal, ventana });
    const vistas = [];
    vigilarVersionTele((v) => vistas.push(v), { Canal });
    expect(vistas).toEqual(["122"]);
    ventana.disparar("pagehide");
    expect(vistas).toEqual(["122", null]);
    dejar();
  });

  it("la tele abierta después lo dice sola", () => {
    const Canal = canales();
    const vistas = [];
    vigilarVersionTele((v) => vistas.push(v), { Canal });
    const dejar = anunciarVersionTele("122.1", { Canal, ventana: ventanaFalsa() });
    expect(vistas).toEqual(["122.1"]);
    dejar();
    expect(vistas).toEqual(["122.1", null]);
  });

  it("solo avisa si la tele va por detrás de esta ventana", () => {
    expect(teleAtrasada("122", "122.1")).toBe(true);
    expect(teleAtrasada("122.1", "122.1")).toBe(false);
    expect(teleAtrasada("123", "122.1")).toBe(false);
    expect(teleAtrasada(null, "122.1")).toBe(false);
  });

  it("sin canal en el navegador, no hace nada ni revienta", () => {
    expect(() => anunciarVersionTele("122", { Canal: undefined })()).not.toThrow();
    expect(() => vigilarVersionTele(() => {}, { Canal: undefined })()).not.toThrow();
    expect(CANAL_VERSION_TELE).toMatch(/\S/);
  });
});
