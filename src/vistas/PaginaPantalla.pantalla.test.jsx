// La pantalla de la tele (?pantalla), DIBUJADA. El canal del mando y el
// almacén de vídeos del navegador se simulan: aquí se comprueba qué se
// pone en pantalla y cuándo, no cómo se ve (para eso, su captura).
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act } from "react";
import { montar } from "../pruebas/dibujar";

let ordenes = null; // el onOrden que la pantalla le da al canal
let otraPantalla = null; // su onEstado: lo que cuentan las demás pantallas
const estados = [];
vi.mock("../lib/useMandoMusica", () => ({
  CANAL_VIDEO: "video-evento",
  useMandoMusica: ({ onOrden, onEstado }) => {
    ordenes = onOrden;
    otraPantalla = onEstado;
    return { enviarEstado: (e) => estados.push(e), enviarOrden: () => {}, hayPantalla: false, aparato: "yo" };
  },
}));
let guardados = {};
vi.mock("../lib/almacenPistas", () => ({ leerTodosLosVideos: async () => guardados }));

const { PaginaPantalla } = await import("./PaginaPantalla");
const { VERSION_APP } = await import("../constants");

beforeEach(() => {
  Object.defineProperty(navigator, "locks", { configurable: true, value: { request: async (_n, _o, alObtener) => alObtener({}) } });
  URL.createObjectURL = (blob) => `blob:${blob}`;
  URL.revokeObjectURL = () => {};
  estados.length = 0;
  localStorage.clear();
});
afterEach(() => {
  delete navigator.locks;
  vi.useRealTimers();
});

async function abrir() {
  let vista;
  await act(async () => {
    vista = montar(<PaginaPantalla />);
  });
  await act(async () => {}); // lee los vídeos
  return vista;
}
const videos = () => [...document.body.querySelectorAll("video")];
const visible = () => videos().find((v) => v.style.opacity === "1");

describe("la pantalla de la tele", () => {
  it("sin el vídeo del logo, lo dice y no pone nada", async () => {
    guardados = {};
    const vista = await abrir();
    expect(document.body.textContent).toContain("Falta el vídeo del logo");
    expect(visible()).toBeUndefined();
    vista.desmontar();
  });

  it("al abrir pone el logo, en bucle y en silencio", async () => {
    guardados = { logo: { nombre: "logo.mp4", datos: "LOGO" } };
    const vista = await abrir();
    const logo = visible();
    expect(logo.getAttribute("src")).toBe("blob:LOGO");
    expect(logo.loop).toBe(true);
    expect(logo.muted).toBe(true);
    expect(document.body.textContent).toContain("Pantalla completa");
    vista.desmontar();
  });

  it("«Fotos 1» entra con un fundido, una sola vez, y al terminar vuelve solo al logo", async () => {
    guardados = { logo: { nombre: "logo.mp4", datos: "LOGO" }, fotos1: { nombre: "f1.mp4", datos: "F1" } };
    const vista = await abrir();
    await act(async () => ordenes({ accion: "poner", valor: "fotos1" }));
    const fotos = visible();
    expect(fotos.getAttribute("src")).toBe("blob:F1");
    expect(fotos.loop).toBe(false);
    expect(fotos.style.transition).toContain("opacity");
    await act(async () => fotos.dispatchEvent(new Event("ended")));
    expect(visible().getAttribute("src")).toBe("blob:LOGO");
    vista.desmontar();
  });

  it("le cuenta al mando qué se ve y qué tiene cargado", async () => {
    guardados = { logo: { nombre: "logo.mp4", datos: "LOGO" } };
    const vista = await abrir();
    expect(estados.at(-1)).toEqual({
      aparato: "yo",
      version: VERSION_APP,
      numero: null,
      poniendo: "logo",
      hay: { logo: true, fotos1: false, fotos2: false },
      sonido: false,
      puedeSonar: false,
      pausado: false,
      posicion: 0,
      duracion: null,
      volumen: 80,
      silenciado: false,
    });
    vista.desmontar();
  });
});

// v113 (él): «con un solo mando, controlar varios Mac o PC… un vídeo en
// varias pantallas»; «por defecto sonido desactivado y la que quiera con
// sonido, que haya que elegirla expresamente… desde el mando».
const pulsar = async (el) => act(async () => el.dispatchEvent(new MouseEvent("click", { bubbles: true })));
const conFotos = { logo: { nombre: "logo.mp4", datos: "LOGO" }, fotos1: { nombre: "f1.mp4", datos: "F1" } };

describe("varias pantallas", () => {
  it("su número, guardado en este ordenador; se cambia tocando otro", async () => {
    guardados = conFotos;
    localStorage.setItem("pantalla-evento-numero", "2");
    const vista = await abrir();
    expect(document.body.querySelector("[data-numero-pantalla]").textContent).toBe("PANTALLA 2");
    expect(document.body.querySelector('[data-elegir-numero="2"]').getAttribute("aria-pressed")).toBe("true");
    await pulsar(document.body.querySelector('[data-elegir-numero="3"]'));
    expect(document.body.querySelector("[data-numero-pantalla]").textContent).toBe("PANTALLA 3");
    expect(localStorage.getItem("pantalla-evento-numero")).toBe("3");
    expect(estados.at(-1).numero).toBe(3);
    vista.desmontar();
  });

  it("la primera vez, tras oír a las demás, el primero libre", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"] });
    guardados = conFotos;
    const vista = await abrir();
    expect(document.body.querySelector("[data-numero-pantalla]").textContent).toBe("PANTALLA");
    await act(async () => otraPantalla({ aparato: "otra", numero: 1 }));
    await act(async () => vi.advanceTimersByTime(4000));
    expect(document.body.querySelector("[data-numero-pantalla]").textContent).toBe("PANTALLA 2");
    expect(localStorage.getItem("pantalla-evento-numero")).toBe("2");
    vista.desmontar();
  });

  it("si otra pantalla tiene el mismo número, lo dice", async () => {
    guardados = conFotos;
    localStorage.setItem("pantalla-evento-numero", "1");
    const vista = await abrir();
    expect(document.body.querySelector("[data-numero-repetido]")).toBeNull();
    await act(async () => otraPantalla({ aparato: "otra", numero: 1 }));
    expect(document.body.querySelector("[data-numero-repetido]").textContent).toContain("Otra pantalla también es la 1");
    vista.desmontar();
  });

  it("en silencio por defecto; suena solo si el mando la elige y ha tenido su toque, y nunca el Logo", async () => {
    guardados = conFotos;
    localStorage.setItem("pantalla-evento-numero", "2");
    const vista = await abrir();
    // Elegida, pero sin toque: el navegador no dejaría.
    await act(async () => ordenes({ accion: "sonido", valor: 2 }));
    await act(async () => ordenes({ accion: "poner", valor: "fotos1" }));
    expect(visible().muted).toBe(true);
    expect(estados.at(-1)).toMatchObject({ sonido: true, puedeSonar: false });
    // El toque («Pantalla completa»): suena ya, sin volver a ponerlo.
    await pulsar([...document.body.querySelectorAll("button")].find((b) => b.textContent === "Pantalla completa"));
    expect(estados.at(-1).puedeSonar).toBe(true);
    expect(visible().muted).toBe(false);
    // Al terminar, el Logo: en silencio.
    await act(async () => visible().dispatchEvent(new Event("ended")));
    expect(visible().getAttribute("src")).toBe("blob:LOGO");
    expect(visible().muted).toBe(true);
    // Otra pantalla elegida, o «Ninguna»: esta, en silencio.
    await act(async () => ordenes({ accion: "poner", valor: "fotos1" }));
    expect(visible().muted).toBe(false);
    await act(async () => ordenes({ accion: "sonido", valor: 1 }));
    expect(visible().muted).toBe(true);
    expect(estados.at(-1).sonido).toBe(false);
    vista.desmontar();
  });

  it("todas a la vez: se prepara y arranca a la hora que dice el mando", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"] });
    guardados = conFotos;
    const vista = await abrir();
    await act(async () => ordenes({ accion: "poner", valor: "fotos1", a: Date.now() + 800 }));
    expect(visible().getAttribute("src")).toBe("blob:LOGO");
    await act(async () => vi.advanceTimersByTime(800));
    expect(visible().getAttribute("src")).toBe("blob:F1");
    vista.desmontar();
  });
});

// v113.2 (él): «no tiene para subir volumen y no puedo diferenciar si el
// vídeo está parado o en marcha».
describe("pausa y volumen desde el mando", () => {
  it("pausa y reanuda un vídeo, a la hora que dice el mando; el Logo no se pausa", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"] });
    guardados = conFotos;
    const vista = await abrir();
    await act(async () => ordenes({ accion: "pausa" }));
    expect(estados.at(-1).pausado).toBe(false);
    await act(async () => ordenes({ accion: "poner", valor: "fotos1" }));
    await act(async () => ordenes({ accion: "pausa" }));
    expect(estados.at(-1).pausado).toBe(true);
    await act(async () => ordenes({ accion: "reanudar", a: Date.now() + 800, desde: 12 }));
    expect(estados.at(-1).pausado).toBe(true);
    await act(async () => vi.advanceTimersByTime(800));
    expect(estados.at(-1).pausado).toBe(false);
    // Poner otro vídeo lo quita de la pausa.
    await act(async () => ordenes({ accion: "pausa" }));
    await act(async () => ordenes({ accion: "poner", valor: "logo" }));
    expect(estados.at(-1)).toMatchObject({ poniendo: "logo", pausado: false });
    vista.desmontar();
  });

  it("el volumen, con la curva de la música; silenciar calla aunque sea la elegida", async () => {
    guardados = conFotos;
    localStorage.setItem("pantalla-evento-numero", "1");
    const vista = await abrir();
    await pulsar([...document.body.querySelectorAll("button")].find((b) => b.textContent === "Pantalla completa"));
    await act(async () => ordenes({ accion: "sonido", valor: 1 }));
    await act(async () => ordenes({ accion: "poner", valor: "fotos1" }));
    await act(async () => ordenes({ accion: "volumen", valor: 40 }));
    expect(visible().volume).toBeCloseTo(0.064);
    expect(visible().muted).toBe(false);
    expect(estados.at(-1).volumen).toBe(40);
    await act(async () => ordenes({ accion: "silencio", valor: true }));
    expect(visible().muted).toBe(true);
    expect(estados.at(-1).silenciado).toBe(true);
    // Subir el volumen quita el silencio, como en Audio.
    await act(async () => ordenes({ accion: "volumen", valor: 42 }));
    expect(visible().muted).toBe(false);
    vista.desmontar();
  });
});
