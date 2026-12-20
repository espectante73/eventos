// Mi cuenta → «Apariencia» (v132.1): el botón la abre y, tras la recarga que
// hace al elegir, vuelve sola abierta en el mismo apartado (una sola vez).
import { it, expect, afterEach } from "vitest";
import { act } from "react";
import { montar } from "../pruebas/dibujar";
import { MiCuenta } from "./MiCuenta";

afterEach(() => sessionStorage.clear());

const boton = (rotulo) => [...document.body.querySelectorAll("button")].find((b) => b.textContent.trim() === rotulo);

it("el botón «Apariencia» de Mi cuenta abre su ventana en «Colores»", async () => {
  let vista;
  await act(async () => {
    vista = montar(<MiCuenta abierta onCerrar={() => {}} onCerrarSesion={() => {}} />);
  });
  expect(boton("Siempre")).toBeUndefined();
  await act(async () => boton("Apariencia").dispatchEvent(new MouseEvent("click", { bubbles: true })));
  expect(boton("Siempre")).toBeDefined();
  vista.desmontar();
});

it("tras recargar, vuelve abierta en el apartado de antes, y solo esa vez", async () => {
  sessionStorage.setItem("reabrirApariencia", "fondo");
  let vista;
  await act(async () => {
    vista = montar(<MiCuenta abierta={false} onCerrar={() => {}} onCerrarSesion={() => {}} />);
  });
  expect(boton("Papel")).toBeDefined();
  expect(boton("Siempre")).toBeUndefined();
  expect(sessionStorage.getItem("reabrirApariencia")).toBe(null);
  vista.desmontar();
});
