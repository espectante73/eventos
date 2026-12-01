// El Cronograma en vertical (v108.1), DIBUJADO de verdad.
import { it, expect } from "vitest";
import { act } from "react";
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

// «Tiempo real» (v109): el botón solo para quien puede marcar; tocar un
// círculo apunta la hora del móvil; quitarla pregunta antes.
const botonTexto = (texto) => [...document.body.querySelectorAll("button")].find((b) => b.textContent.trim() === texto);
const reales = { "paso:acreditacion": "2026-12-11T19:04:00Z", "paso:picoteo cena": "2026-12-11T19:31:00Z" };

it("sin permiso, ni botón ni círculos para marcar: el total en su sitio", () => {
  const vista = montar(<CronogramaVertical horaInicio="19:00" bloques={bloques} reales={reales} />);
  expect(botonTexto("Tiempo real")).toBeUndefined();
  expect(vista.contenedor.textContent).toContain("en total");
  expect(vista.contenedor.querySelector("[data-marca-real]")).toBeNull();
  expect(vista.contenedor.querySelector("[data-hora-real]")).toBeNull();
  vista.desmontar();
});

it("con «Tiempo real»: la hora real, cuánto se desvía y lo que duró de verdad", () => {
  const vista = montar(<CronogramaVertical horaInicio="19:00" bloques={bloques} reales={reales} puedeMarcar onMarcar={async () => ({ aviso: "" })} />);
  vista.pulsar(botonTexto("Tiempo real"));
  const marcas = [...vista.contenedor.querySelectorAll("[data-marca-real]")].map((m) => m.dataset.marcaReal);
  // Cuatro pasos y el fin.
  expect(marcas).toEqual(["si", "si", "no", "no", "no"]);
  const [primera, segunda] = [...vista.contenedor.querySelectorAll("[data-hora-real]")].map((h) => h.textContent);
  expect(primera).toBe("19:04+4 min");
  expect(segunda).toBe("19:31+6 min");
  // Acreditación duró de 19:04 a 19:31; Picoteo Cena aún no se sabe.
  expect([...vista.contenedor.querySelectorAll("[data-duracion-real]")].map((d) => d.textContent)).toEqual(["real 27 min"]);
  expect(vista.contenedor.textContent).toContain("Fin real");
  vista.desmontar();
});

it("tocar un círculo apunta la hora del móvil; quitarla pregunta antes", async () => {
  const llamadas = [];
  const vista = montar(
    <CronogramaVertical horaInicio="19:00" bloques={bloques} reales={reales} puedeMarcar onMarcar={async (id, hora) => (llamadas.push([id, hora]), { aviso: "" })} />
  );
  vista.pulsar(botonTexto("Tiempo real"));
  const antes = Date.now();
  await act(async () => vista.contenedor.querySelector('[aria-label="Empieza ahora: Baile"]').click());
  expect(llamadas[0][0]).toBe("paso:baile");
  expect(Date.parse(llamadas[0][1])).toBeGreaterThanOrEqual(antes - 1000);

  vista.pulsar(vista.contenedor.querySelector('[aria-label="Quitar la hora real de Acreditación"]'));
  expect(llamadas).toHaveLength(1);
  expect(document.body.textContent).toContain("¿Quitar la hora real?");
  await act(async () => botonTexto("Sí").click());
  expect(llamadas[1]).toEqual(["paso:acreditacion", null]);
  vista.desmontar();
});

it("si no se guarda, lo dice", async () => {
  const vista = montar(<CronogramaVertical horaInicio="19:00" bloques={bloques} reales={{}} puedeMarcar onMarcar={async () => ({ aviso: "No tienes permiso para marcar tiempos reales." })} />);
  vista.pulsar(botonTexto("Tiempo real"));
  await act(async () => vista.contenedor.querySelector('[aria-label="Empieza ahora: el fin"]').click());
  expect(vista.contenedor.textContent).toContain("No tienes permiso para marcar tiempos reales.");
  vista.desmontar();
});
