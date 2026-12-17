// @vitest-environment jsdom
import { it, expect } from "vitest";
import { createRoot } from "react-dom/client";
import { act } from "react";
import { LetreroLocal } from "./LetreroLocal";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const pintar = async (props) => {
  document.body.innerHTML = "";
  const div = document.body.appendChild(document.createElement("div"));
  await act(async () => createRoot(div).render(<LetreroLocal {...props} />));
};

it("en la aplicación de siempre no sale ni pregunta nada", async () => {
  let preguntas = 0;
  await pintar({ vigilar: () => (preguntas++, () => {}) });
  expect(document.querySelector("[data-letrero-local]")).toBe(null);
  expect(preguntas).toBe(0);
});

it("en la del Mac, dice en qué está y cambia cuando cambia", async () => {
  let saber;
  const vigilar = (f) => ((saber = f), () => {});
  await pintar({ enElMac: true, vigilar });
  await act(async () => saber({ estado: { base: true, modo: "activo", pendientes: 2 }, fallos: 0 }));
  expect(document.body.textContent).toContain("Modo local · conectado · 2 por subir");
  await act(async () => saber({ estado: { base: true, modo: "activo" }, fallos: 2 }));
  expect(document.body.textContent).toContain("Sin conexión");
});
