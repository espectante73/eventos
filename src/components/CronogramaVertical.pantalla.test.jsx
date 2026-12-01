// El Cronograma en vertical (v108.1), DIBUJADO de verdad.
import { it, expect } from "vitest";
import { montar } from "../pruebas/dibujar";
import { CronogramaVertical, iconoDePaso, PlatoConCubiertos, Silla, ManoAdios, MovilQr } from "./CronogramaVertical";
import { DoorOpen, Music, Sparkles } from "lucide-react";

const bloques = [
  { texto: "Acreditación", duracionMin: 25 },
  { texto: "Picoteo Cena", duracionMin: 90 },
  { texto: "Baile", duracionMin: 150 },
  { texto: "Despedida", duracionMin: 10 },
];

it("cada paso con su hora, su número, su nombre y lo que dura; al final, el fin estimado", () => {
  const vista = montar(<CronogramaVertical horaInicio="19:00" bloques={bloques} />);
  const pasos = [...vista.contenedor.querySelectorAll("[data-paso-cronograma]")];
  expect(pasos.map((p) => p.textContent)).toEqual(["19:001Acreditación25 min", "19:252Picoteo Cena1 h 30", "20:553Baile2 h 30", "23:254Despedida10 min"]);
  expect(vista.contenedor.querySelector("[data-fin-cronograma]").textContent).toBe("23:35Fin estimado");
  expect(vista.contenedor.textContent).toContain("4 h 35 en total");
  vista.desmontar();
});

it("la sombra verde, a escala con el paso más largo", () => {
  const vista = montar(<CronogramaVertical horaInicio="19:00" bloques={bloques} />);
  const anchos = [...vista.contenedor.querySelectorAll("[data-sombra]")].map((s) => parseFloat(s.style.width));
  expect(anchos[2]).toBe(100);
  expect(anchos[1]).toBeCloseTo(60);
  expect(anchos[3]).toBeCloseTo(100 / 15);
  vista.desmontar();
});

it("sin bloques, nada", () => {
  const vista = montar(<CronogramaVertical horaInicio="19:00" bloques={[]} />);
  expect(vista.contenedor.querySelector("[data-cronograma-vertical]")).toBeNull();
  vista.desmontar();
});

it("el icono sale del nombre, sin mayúsculas ni tildes; si no encaja, destellos", () => {
  // v108.3-108.5 (él): Acreditación, un móvil con un QR; la puerta, para la llegada.
  expect(iconoDePaso("ACREDITACIÓN")).toBe(MovilQr);
  expect(iconoDePaso("Llegada")).toBe(DoorOpen);
  // v108.2 (él): tenedor, plato y cuchillo, el de su programa.
  expect(iconoDePaso("Picoteo Cena")).toBe(PlatoConCubiertos);
  expect(iconoDePaso("Baile")).toBe(Music);
  // v108.3 (él): una silla, no un sillón.
  expect(iconoDePaso("Acomodación")).toBe(Silla);
  // v108.4 (él): una mano fina que dice adiós, con un corazón.
  expect(iconoDePaso("Despedida")).toBe(ManoAdios);
  expect(iconoDePaso("Bloque nuevo")).toBe(Sparkles);
});
