// La barra de ventanas del móvil, DIBUJADA: la casita y un cuadradito por
// ventana abierta, cada una con su X encima (menos la casita).
import { describe, it, expect } from "vitest";
import { act } from "react";
import { montar } from "../pruebas/dibujar";
import { BarraVentanas, ALTO_BARRA, contarEscondidas } from "./BarraVentanas";
import { marcarSinGuardar } from "../lib/cambiosSinGuardar";

// Los iconos van escondidos (v116.4): para probar lo demás, se saca el
// submenú tocando su flecha (`plegada: true` lo deja escondido).
const desplegar = (vista) => {
  const flecha = document.body.querySelector("[data-flecha-submenu]");
  if (flecha && flecha.getAttribute("aria-expanded") !== "true") vista.pulsar(flecha);
};
function dibujar({ plegada = false, ...props } = {}) {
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
  if (!plegada) desplegar(vista);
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
    desplegar(vista);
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

  // v116.4 (él): «esconder los iconos y que solo aparezcan cuando yo pincho
  // esa flecha… un submenú que está ahí escondido».
  it("por defecto, los iconos escondidos: solo la flecha «« n», en la esquina del pulgar", () => {
    const { vista, boton } = dibujar({ abiertas: ["musica", "cuentas", "diaEvento"], delante: "inicio", plegada: true, onEquipo: () => {} });
    expect(document.body.querySelector("[data-fila-ventanas]")).toBeNull();
    expect(boton("Inicio")).toBeFalsy();
    expect(boton("Multimedia")).toBeFalsy();
    expect(boton("Equipo")).toBeFalsy();
    // v116.6 (él): cuenta todos los iconos: 3 ventanas, Equipo y la casita.
    const flecha = boton("Ver los 5 iconos escondidos");
    expect(flecha.textContent).toBe("5");
    expect(flecha.parentElement.className).toContain("order-last");
    expect(flecha.parentElement.className).toContain("zurdo:order-first");
    vista.desmontar();
  });

  it("la flecha saca las ventanas y la casita, y «»» las esconde; elegir una las esconde sola", () => {
    const { vista, llamadas, boton } = dibujar({ abiertas: ["musica", "cuentas"], delante: "inicio", plegada: true });
    vista.pulsar(boton("Ver los 3 iconos escondidos"));
    expect(boton("Multimedia")).toBeTruthy();
    expect(boton("Inicio")).toBeTruthy();
    // La flecha no se mueve: es la misma, ahora para esconder.
    expect(boton("Esconder los iconos").getAttribute("aria-expanded")).toBe("true");
    vista.pulsar(boton("Esconder los iconos"));
    expect(boton("Multimedia")).toBeFalsy();
    vista.pulsar(boton("Ver los 3 iconos escondidos"));
    vista.pulsar(boton("Contabilidad"));
    expect(llamadas.elegir).toEqual(["cuentas"]);
    expect(boton("Contabilidad")).toBeFalsy();
    expect(boton("Ver los 3 iconos escondidos")).toBeTruthy();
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
  // v116.6 (él: «el icono de acomodador colaborador es otro icono más»):
  // con ventanas también, dentro del submenú, junto a la casita.
  it("con ventanas, Equipo también, junto a la casita, en la esquina y fuera de la fila", () => {
    const equipo = [];
    const { vista, boton } = dibujar({ abiertas: ["cuentas", "invitaciones"], delante: "cuentas", onEquipo: () => equipo.push(1) });
    const pieza = boton("Inicio").parentElement;
    expect(pieza.contains(boton("Equipo"))).toBe(true);
    expect(pieza.className).toContain("order-last");
    expect(pieza.className).toContain("zurdo:order-first");
    const fila = document.body.querySelector("[data-fila-ventanas]");
    expect(fila.contains(boton("Inicio"))).toBe(false);
    expect(fila.contains(boton("Equipo"))).toBe(false);
    // Abrir Equipo esconde el submenú.
    vista.pulsar(boton("Equipo"));
    expect(equipo).toEqual([1]);
    expect(boton("Equipo")).toBeFalsy();
    vista.desmontar();
  });

  it("sin ventanas, Equipo también escondido: «« 1»", () => {
    const { vista, boton } = dibujar({ abiertas: [], delante: "inicio", onEquipo: () => {}, plegada: true });
    expect(boton("Equipo")).toBeFalsy();
    expect(boton("Ver el icono escondido").textContent).toBe("1");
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
