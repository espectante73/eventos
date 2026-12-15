// El mando y la pantalla del mismo ordenador, por dentro (v126.1).
import { describe, it, expect } from "vitest";
import { abrirEnlaceLocal, conId, crearFiltro } from "./enlaceLocal";

// Como el del navegador: llega a los demás del mismo nombre, no a uno mismo.
function navegador() {
  const abiertos = [];
  return class {
    constructor(nombre) {
      this.nombre = nombre;
      abiertos.push(this);
    }
    postMessage(data) {
      abiertos.filter((c) => c !== this && c.nombre === this.nombre).forEach((c) => c.onmessage?.({ data }));
    }
    close() {
      abiertos.splice(abiertos.indexOf(this), 1);
    }
  };
}

describe("por dentro del ordenador", () => {
  it("llega a la otra página, no a esta misma; cerrado, a nadie", () => {
    const Canal = navegador();
    const oidos = [];
    const mando = abrirEnlaceLocal("video", "mando", (...m) => oidos.push(["mando", ...m]), Canal);
    const otraDelMando = abrirEnlaceLocal("video", "mando", (...m) => oidos.push(["otra", ...m]), Canal);
    const tele = abrirEnlaceLocal("video", "tele", (...m) => oidos.push(["tele", ...m]), Canal);
    mando.enviar("orden", { accion: "pausa" });
    expect(oidos).toEqual([["tele", "orden", { accion: "pausa" }]]);
    otraDelMando.cerrar();
    tele.cerrar();
    mando.enviar("orden", { accion: "pausa" });
    tele.enviar("estado", {});
    expect(oidos).toHaveLength(1);
  });

  it("sin BroadcastChannel no hay enlace, y nada se rompe", () => {
    const enlace = abrirEnlaceLocal("video", "mando", () => {}, null);
    expect(() => enlace.enviar("orden", {})).not.toThrow();
    expect(() => enlace.cerrar()).not.toThrow();
  });

  it("la orden que llega por los dos caminos se hace una vez; la de un mando de antes, siempre", () => {
    const esNueva = crearFiltro();
    const orden = conId({ accion: "saltarPista", valor: 30 });
    expect([esNueva(orden), esNueva(orden)]).toEqual([true, false]);
    expect(esNueva(conId({ accion: "saltarPista", valor: 30 }))).toBe(true);
    expect([esNueva({ accion: "pausa" }), esNueva({ accion: "pausa" })]).toEqual([true, true]);
  });
});
