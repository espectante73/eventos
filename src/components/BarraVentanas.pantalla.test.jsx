// La barra de ventanas del móvil, DIBUJADA: la casita y un cuadradito por
// ventana abierta, cada una con su X encima (menos la casita).
import { describe, it, expect } from "vitest";
import { act } from "react";
import { montar } from "../pruebas/dibujar";
import { BarraVentanas, ALTO_BARRA, contarEscondidas } from "./BarraVentanas";
import { marcarSinGuardar } from "../lib/cambiosSinGuardar";

function dibujar(props = {}) {
  const llamadas = { elegir: [], cerrar: [] };
  const vista = montar(
    <BarraVentanas
      abiertas={["musica"]}
      delante="musica"
      onElegir={(c) => llamadas.elegir.push(c)}
      onCerrar={(c) => llamadas.cerrar.push(c)}
      {...props}
    />
  );
  const boton = (nombre) => [...document.body.querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === nombre);
  return { vista, llamadas, boton };
}

describe("la barra de ventanas", () => {
  it("la casita y Multimedia; la de delante, marcada", () => {
    const { vista, boton } = dibujar();
    expect(boton("Inicio")).toBeTruthy();
    expect(boton("Multimedia").getAttribute("aria-pressed")).toBe("true");
    expect(boton("Inicio").getAttribute("aria-pressed")).toBe("false");
    vista.desmontar();
  });

  // v90.3 (él: «no hay un icono en el pie como sí pasa con otras ventanas»).
  it("Contabilidad e Invitaciones tienen su cuadradito, con su X", () => {
    const { vista, boton } = dibujar({ abiertas: ["cuentas", "invitaciones"], delante: "cuentas" });
    expect(boton("Contabilidad").getAttribute("aria-pressed")).toBe("true");
    expect(boton("Invitaciones").getAttribute("aria-pressed")).toBe("false");
    expect(boton("Cerrar Contabilidad")).toBeTruthy();
    expect(boton("Cerrar Invitaciones")).toBeTruthy();
    vista.desmontar();
  });

  // v90.4 (él, opción A): todas las ventanas del anfitrión van a la barra.
  it("cualquier ventana del anfitrión tiene su cuadradito, con nombre e icono", async () => {
    const { VENTANAS_DEL_ANFITRION, VENTANAS_MOVIL } = await import("./BarraVentanas");
    for (const clave of VENTANAS_DEL_ANFITRION) {
      expect(VENTANAS_MOVIL[clave].titulo).toBeTruthy();
      expect(VENTANAS_MOVIL[clave].icono).toBeTruthy();
    }
    const { vista, boton } = dibujar({ abiertas: ["mesas", "config-zona-peligro", "nuevo-invitado"], delante: "mesas" });
    expect(boton("Acomodación").getAttribute("aria-pressed")).toBe("true");
    expect(boton("Cerrar Borrado total")).toBeTruthy();
    expect(boton("Cerrar Nuevo invitado")).toBeTruthy();
    vista.desmontar();
  });

  it("si no caben, la fila se desliza de lado; la casita se queda fuera de ella, quieta", () => {
    const { vista, boton } = dibujar({
      abiertas: ["cuentas", "invitaciones", "mesas", "progreso", "versiones"],
      delante: "cuentas",
      onEquipo: () => {},
    });
    const fila = document.body.querySelector("[data-fila-ventanas]");
    expect(fila.className).toContain("overflow-x-auto");
    expect(fila.contains(boton("Versiones"))).toBe(true);
    expect(fila.contains(boton("Contabilidad"))).toBe(true);
    expect(fila.contains(boton("Inicio"))).toBe(false);
    vista.desmontar();
  });

  // v115.6 (él): el difuminado «es excesivo… quitar difuminado y poner
  // contorno dorado más grueso».
  it("sin halo detrás: cada cuadradito, con su contorno dorado grueso", () => {
    const { vista, boton } = dibujar({ onEquipo: () => {} });
    expect(document.body.querySelector("[data-halo-barra]")).toBeNull();
    expect(boton("Inicio").style.border).toMatch(/^2px solid/);
    expect(boton("Multimedia").style.border).toMatch(/^2px solid/);
    vista.desmontar();
  });

  it("tocar un cuadradito pone esa ventana delante", () => {
    const { vista, llamadas, boton } = dibujar();
    vista.pulsar(boton("Inicio"));
    expect(llamadas.elegir).toEqual(["inicio"]);
    vista.desmontar();
  });

  // v116.1 (él): «que volver a tocar el icono con la ventana abierta haga
  // que esta se minimice».
  it("tocar la que ya está delante la minimiza: va al inicio, sin cerrarla", () => {
    const { vista, llamadas, boton } = dibujar({ abiertas: ["cuentas", "musica"], delante: "musica" });
    vista.pulsar(boton("Multimedia"));
    vista.pulsar(boton("Contabilidad"));
    expect(llamadas.elegir).toEqual(["inicio", "cuentas"]);
    expect(llamadas.cerrar).toEqual([]);
    vista.desmontar();
  });

  // v116.1 (él): una flecha lateral que diga que hay iconos escondidos.
  it("cuenta las escondidas a cada lado por su centro", () => {
    const fila = { left: 100, right: 300 };
    const pieza = (left) => ({ left, right: left + 52 });
    expect(contarEscondidas(fila, [pieza(20), pieza(84), pieza(150), pieza(280), pieza(340)])).toEqual({ antes: 1, despues: 2 });
    expect(contarEscondidas(fila, [pieza(110), pieza(200)])).toEqual({ antes: 0, despues: 0 });
  });

  it("con ventanas escondidas, la flecha «‹ n» o «n ›» las dice y desliza la fila hasta ellas", () => {
    const { vista, boton } = dibujar({ abiertas: ["cuentas", "invitaciones", "mesas", "progreso", "versiones"], delante: "cuentas" });
    const fila = document.body.querySelector("[data-fila-ventanas]");
    expect(document.body.querySelector("[data-flecha-ventanas]")).toBeNull();
    // Se ven 3 de 5: las dos últimas, a la derecha.
    fila.getBoundingClientRect = () => ({ left: 0, right: 200 });
    [...fila.children].forEach((h, i) => (h.getBoundingClientRect = () => ({ left: i * 64 - fila.scrollLeft, right: i * 64 + 52 - fila.scrollLeft })));
    Object.defineProperty(fila, "clientWidth", { configurable: true, value: 200 });
    act(() => fila.dispatchEvent(new Event("scroll")));
    const flecha = boton("2 ventanas más a la derecha");
    expect(flecha.textContent).toBe("2");
    expect(document.body.querySelector('[data-flecha-ventanas="antes"]')).toBeNull();
    vista.pulsar(flecha);
    expect(fila.scrollLeft).toBeGreaterThan(0);
    vista.desmontar();
  });

  it("la X cierra, pero pregunta antes; la casita no tiene X", async () => {
    const { vista, llamadas, boton } = dibujar();
    expect(boton("Cerrar Inicio")).toBeFalsy();
    vista.pulsar(boton("Cerrar Multimedia"));
    expect(document.body.textContent).toContain("¿Cerrar Multimedia?");
    expect(llamadas.cerrar).toEqual([]);
    const si = [...document.body.querySelectorAll("button")].find((b) => b.textContent.trim() === "Sí");
    await act(async () => si.dispatchEvent(new MouseEvent("click", { bubbles: true })));
    expect(llamadas.cerrar).toEqual(["musica"]);
    vista.desmontar();
  });

  // v61.2: con una ficha a medio escribir, cerrar el formulario la perdería.
  it("con algo sin guardar en el formulario, su X pregunta «¿Descartar los cambios?»", async () => {
    const { vista, llamadas, boton } = dibujar({ abiertas: ["formulario"], delante: "formulario" });
    marcarSinGuardar("formulario", true);
    await act(async () => {});
    vista.pulsar(boton("Cerrar Formulario"));
    expect(document.body.textContent).toContain("¿Descartar los cambios?");
    const si = [...document.body.querySelectorAll("button")].find((b) => b.textContent.trim() === "Sí, descartar");
    await act(async () => si.dispatchEvent(new MouseEvent("click", { bubbles: true })));
    expect(llamadas.cerrar).toEqual(["formulario"]);
    marcarSinGuardar("formulario", false);
    vista.desmontar();
  });

  it("mientras se ve, las ventanas flotantes dejan su hueco abajo", () => {
    const { vista } = dibujar();
    expect(document.documentElement.style.getPropertyValue("--hueco-barra-ventanas")).toBe(`${ALTO_BARRA}px`);
    vista.desmontar();
    expect(document.documentElement.style.getPropertyValue("--hueco-barra-ventanas")).toBe("");
  });
});

// v73.3 (él): Equipo, un cuadradito fijo de la barra, siempre en la esquina
// del pulgar; la casita y las ventanas abiertas salen a su lado.
describe("el cuadradito de Equipo", () => {
  it("sin ventanas abiertas, la barra es solo Equipo: sin casita", () => {
    const equipo = [];
    const { vista, boton } = dibujar({ abiertas: [], delante: "inicio", onEquipo: () => equipo.push(1) });
    expect(boton("Equipo")).toBeTruthy();
    expect(boton("Inicio")).toBeFalsy();
    vista.pulsar(boton("Equipo"));
    expect(equipo).toEqual([1]);
    vista.desmontar();
  });

  it("sin ventanas, Equipo va en la esquina del pulgar: el último, y el primero para el zurdo", () => {
    const { vista, boton } = dibujar({ abiertas: [], delante: "inicio", onEquipo: () => {} });
    const pieza = boton("Equipo").parentElement;
    expect(pieza.className).toContain("order-last");
    expect(pieza.className).toContain("zurdo:order-first");
    expect(boton("Cerrar Equipo")).toBeFalsy();
    vista.desmontar();
  });

  // v90.5 (él): «el icono inicio no debería moverse, mejor el primero de la
  // derecha, según elección pulgar y estático, y el icono colaboradores solo
  // visible si no hay ventanas abiertas».
  it("con ventanas, Equipo no sale y la casita ocupa su esquina, quieta", () => {
    const { vista, boton } = dibujar({ abiertas: ["cuentas", "invitaciones"], delante: "cuentas", onEquipo: () => {} });
    expect(boton("Equipo")).toBeFalsy();
    const pieza = boton("Inicio").parentElement;
    expect(pieza.className).toContain("order-last");
    expect(pieza.className).toContain("zurdo:order-first");
    expect(document.body.querySelector("[data-fila-ventanas]").contains(boton("Inicio"))).toBe(false);
    vista.desmontar();
  });
});

// v74.5 (él): «el sello y el botón son para verlos al abrir; con una ventana
// abierta no son útiles, y ella tiene que poder agrandarse».
describe("las capas", () => {
  it("con Equipo solo, la barra va debajo de las ventanas flotantes y no les quita sitio", async () => {
    const { Z_INICIO } = await import("./BarraVentanas");
    const { vista, boton } = dibujar({ abiertas: [], delante: "inicio", onEquipo: () => {} });
    const barra = boton("Equipo").closest(".fixed");
    expect(Number(barra.style.zIndex)).toBe(Z_INICIO);
    expect(document.documentElement.style.getPropertyValue("--hueco-barra-ventanas")).toBe("");
    vista.desmontar();
  });

  it("con ventanas de la barra abiertas (el móvil), va por encima y deja su hueco", async () => {
    const { Z_BARRA } = await import("./BarraVentanas");
    const { vista, boton } = dibujar({ onEquipo: () => {} });
    expect(Number(boton("Inicio").closest(".fixed").style.zIndex)).toBe(Z_BARRA);
    expect(document.documentElement.style.getPropertyValue("--hueco-barra-ventanas")).toBe(`${ALTO_BARRA}px`);
    vista.desmontar();
  });
});
