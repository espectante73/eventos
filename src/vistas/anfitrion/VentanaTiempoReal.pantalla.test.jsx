// «Tiempo real» desde «Día del evento» (v109.2, él): solo el Cronograma, ya marcando.
import { it, expect } from "vitest";
import { montar } from "../../pruebas/dibujar";
import { VentanaTiempoReal } from "./VentanaTiempoReal";

const evento = {
  cronogramaHoraInicio: "19:00",
  cronogramaBloques: [
    { texto: "Acreditación", duracionMin: 25 },
    { texto: "Cóctel", duracionMin: 20 },
  ],
  cronogramaReales: { "paso:acreditacion": "2025-12-11T19:04:00Z" },
  fecha: "2025-12-11",
};

it("los círculos de entrada, con lo marcado, sin los ajustes del Cronograma", () => {
  const vista = montar(<VentanaTiempoReal data={{ evento, marcarTiempoReal: async () => ({ aviso: "" }) }} onCerrar={() => {}} />);
  expect(document.body.textContent).toContain("Tiempo real");
  expect([...document.body.querySelectorAll("[data-marca-real]")].map((m) => m.dataset.marcaReal)).toEqual(["si", "no", "no"]);
  expect(document.body.querySelector("[data-hora-real]").textContent).toBe("19:04+4 min");
  expect(document.body.textContent).not.toContain("Fin estimado");
  // Fuera del día del evento, quietos y lo dice.
  expect(document.body.querySelector("[data-marcas-cerradas]")).not.toBeNull();
  vista.desmontar();
});

it("sin pasos, dice dónde se crean", () => {
  const vista = montar(<VentanaTiempoReal data={{ evento: {} }} onCerrar={() => {}} />);
  expect(document.body.textContent).toContain("créalos en Configuración → Cronograma");
  vista.desmontar();
});
