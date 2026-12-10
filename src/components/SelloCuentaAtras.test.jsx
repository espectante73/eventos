// El sello de los días que faltan en el panel del colaborador (v73.1).
import { it, expect, vi } from "vitest";
import { montar } from "../pruebas/dibujar";
import { SelloCuentaAtras } from "./SelloCuentaAtras";

const sello = (vista) => vista.contenedor.querySelector("[data-sello-cuenta-atras]");

it("los días que faltan, latiendo y del lado contrario al pulgar", () => {
  const vista = montar(<SelloCuentaAtras evento={{ fecha: "2026-12-11" }} hoy={new Date("2026-10-23T10:00:00")} />);
  expect(sello(vista).textContent).toBe("Faltan49días");
  expect(sello(vista).className).toContain("sello-cuenta-atras");
  expect(sello(vista).className).toContain("zurdo:right-4");
  vista.desmontar();
});

it("el día del evento, «¡Es hoy!»; con la fecha sin confirmar, no sale", () => {
  const hoy = montar(<SelloCuentaAtras evento={{ fecha: "2026-12-11" }} hoy={new Date("2026-12-11T10:00:00")} />);
  expect(sello(hoy).textContent).toBe("¡Es hoy!");
  hoy.desmontar();
  const sinFecha = montar(<SelloCuentaAtras evento={{ fecha: "2026-12-11", fechaSinConfirmar: true }} hoy={new Date("2026-10-23T10:00:00")} />);
  expect(sello(sinFecha)).toBeNull();
  sinFecha.desmontar();
});

// v121 (él): el día del evento, «¡Es hoy!» late más fuerte y lo celebra con
// confeti y fuegos artificiales, también en el tablón (donde estaba quieto).
const lienzo = () => document.body.querySelector("[data-celebracion-es-hoy]");
const sinDibujo = () => vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);

it("el día del evento, late más fuerte y lo celebra, aunque esté quieto; otro día, no", () => {
  const dibujo = sinDibujo();
  for (const quieto of [false, true]) {
    const vista = montar(<SelloCuentaAtras evento={{ fecha: "2026-12-11" }} hoy={new Date("2026-12-11T10:00:00")} enLinea quieto={quieto} />);
    expect(sello(vista).className).toContain("sello-es-hoy");
    expect(sello(vista).className).not.toContain("sello-cuenta-atras");
    expect(sello(vista).dataset.quieto).toBeUndefined();
    expect(sello(vista).style.animationDelay).toMatch(/^-\d+(\.\d+)?s$/);
    expect(lienzo()).not.toBeNull();
    expect(lienzo().className).toContain("pointer-events-none");
    vista.desmontar();
    expect(lienzo()).toBeNull();
  }
  const antes = montar(<SelloCuentaAtras evento={{ fecha: "2026-12-11" }} hoy={new Date("2026-12-10T10:00:00")} />);
  expect(sello(antes).textContent).toBe("Falta1día");
  expect(sello(antes).className).toContain("sello-cuenta-atras");
  expect(lienzo()).toBeNull();
  antes.desmontar();
  dibujo.mockRestore();
});

it("con «Reducir movimiento» en el móvil, sin celebración", () => {
  const dibujo = sinDibujo();
  const antes = window.matchMedia;
  window.matchMedia = (q) => ({ matches: q.includes("reduced-motion"), addEventListener() {}, removeEventListener() {} });
  const vista = montar(<SelloCuentaAtras evento={{ fecha: "2026-12-11" }} hoy={new Date("2026-12-11T10:00:00")} />);
  expect(sello(vista).textContent).toBe("¡Es hoy!");
  expect(lienzo()).toBeNull();
  vista.desmontar();
  window.matchMedia = antes;
  dibujo.mockRestore();
});
