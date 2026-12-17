// @vitest-environment jsdom
// La pantalla del primer QR del acomodador, DIBUJADA de verdad.
import { it, expect } from "vitest";
import { act } from "react";
import { montar } from "../pruebas/dibujar";
import { VistaListoAcreditar } from "./VistaListoAcreditar";

it("solo dice «Todo listo» cuando se puede acreditar, y en rojo si se va la wifi", async () => {
  let saber;
  montar(<VistaListoAcreditar vigilar={(f) => ((saber = f), () => {})}>cámara encendida</VistaListoAcreditar>);
  const dice = () => document.body.textContent;
  expect(dice()).not.toContain("cámara encendida");
  await act(async () => saber({ estado: { base: true, modo: "activo" }, fallos: 0 }));
  expect(dice()).toContain("Todo listo");
  expect(dice()).toContain("cámara encendida");
  await act(async () => saber({ estado: { base: true, modo: "activo" }, fallos: 2 }));
  expect(dice()).not.toContain("cámara encendida");
  expect(dice()).toContain("vuelve a la wifi del evento");
  await act(async () => saber({ estado: { base: true, modo: "preparado" }, fallos: 0 }));
  expect(dice()).not.toContain("Todo listo");
  expect(dice()).toContain("sin activar");
});
