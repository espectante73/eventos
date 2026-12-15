// El Cronograma en vertical (v108.1), DIBUJADO de verdad.
import { it, expect } from "vitest";
import { act } from "react";
import { montar } from "../pruebas/dibujar";
import { CronogramaVertical, iconoDePaso, PlatoConCubiertos, Silla, ManoAdios, MovilQr } from "./CronogramaVertical";
import { DoorOpen, Music, Sparkles } from "lucide-react";
import { idDePaso } from "../lib/horasCronograma";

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
const reales = { "paso:acreditacion": "2025-12-11T19:04:00Z", "paso:picoteo cena": "2025-12-11T19:31:00Z" };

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

  vista.pulsar(vista.contenedor.querySelector('[aria-label="Quitar la hora real de Picoteo Cena"]'));
  expect(llamadas).toHaveLength(1);
  expect(document.body.textContent).toContain("¿Quitar la hora real?");
  await act(async () => botonTexto("Sí").click());
  expect(llamadas[1]).toEqual(["paso:picoteo cena", null]);
  vista.desmontar();
});

// v109.1 (él, con una captura: Acomodación marcada antes que Acreditación y
// Cóctel sin marcar en medio): en orden; solo se quita la última.
it("en orden: solo el siguiente se marca y solo la última se quita", () => {
  const vista = montar(<CronogramaVertical horaInicio="19:00" bloques={bloques} reales={reales} puedeMarcar onMarcar={async () => ({ aviso: "" })} />);
  vista.pulsar(botonTexto("Tiempo real"));
  const circulo = (etiqueta) => vista.contenedor.querySelector(`[aria-label="${etiqueta}"]`);
  // Marcados Acreditación y Picoteo Cena: toca Baile; Despedida y el fin, aún no.
  expect(circulo("Empieza ahora: Baile").disabled).toBe(false);
  expect(circulo("Empieza ahora: Despedida").disabled).toBe(true);
  expect(circulo("Empieza ahora: el fin").disabled).toBe(true);
  // Se quita solo la última: Picoteo Cena sí, Acreditación no.
  expect(circulo("Quitar la hora real de Picoteo Cena").disabled).toBe(false);
  expect(circulo("Quitar la hora real de Acreditación").disabled).toBe(true);
  vista.desmontar();
});

it("con un hueco (como en su captura), el siguiente es el de después de la última marca", () => {
  const conHueco = { "paso:acreditacion": "2025-12-11T19:04:00Z", "paso:baile": "2025-12-11T19:03:00Z" };
  const vista = montar(<CronogramaVertical horaInicio="19:00" bloques={bloques} reales={conHueco} puedeMarcar onMarcar={async () => ({ aviso: "" })} />);
  vista.pulsar(botonTexto("Tiempo real"));
  const circulo = (etiqueta) => vista.contenedor.querySelector(`[aria-label="${etiqueta}"]`);
  // Picoteo Cena se quedó atrás: para marcarlo, primero se quita Baile.
  expect(circulo("Empieza ahora: Picoteo Cena").disabled).toBe(true);
  expect(circulo("Quitar la hora real de Baile").disabled).toBe(false);
  expect(circulo("Empieza ahora: Despedida").disabled).toBe(false);
  vista.desmontar();
});

it("nunca antes que la marca de antes (el reloj de otro móvil adelantado)", async () => {
  const llamadas = [];
  const futuro = { "paso:acreditacion": new Date(Date.now() + 60 * 60 * 1000).toISOString() };
  const vista = montar(<CronogramaVertical horaInicio="19:00" bloques={bloques} reales={futuro} puedeMarcar onMarcar={async (id, hora) => (llamadas.push([id, hora]), { aviso: "" })} />);
  vista.pulsar(botonTexto("Tiempo real"));
  await act(async () => vista.contenedor.querySelector('[aria-label="Empieza ahora: Picoteo Cena"]').click());
  expect(llamadas).toEqual([]);
  expect(vista.contenedor.textContent).toContain("es anterior a la del paso de antes");
  vista.desmontar();
});

it("fuera del día del evento, los círculos quietos y se dice", () => {
  const vista = montar(<CronogramaVertical horaInicio="19:00" bloques={bloques} reales={reales} puedeMarcar abierto={false} onMarcar={async () => ({ aviso: "" })} />);
  vista.pulsar(botonTexto("Tiempo real"));
  expect([...vista.contenedor.querySelectorAll("[data-marca-real]")].every((b) => b.disabled)).toBe(true);
  expect(vista.contenedor.querySelector("[data-marcas-cerradas]").textContent).toContain("solo el día del evento");
  // Lo marcado se sigue viendo.
  expect(vista.contenedor.querySelectorAll("[data-hora-real]")).toHaveLength(2);
  vista.desmontar();
});

it("al marcar, dice cuál es la última que ve este móvil", async () => {
  const llamadas = [];
  const vista = montar(<CronogramaVertical horaInicio="19:00" bloques={bloques} reales={reales} puedeMarcar onMarcar={async (...a) => (llamadas.push(a), { aviso: "" })} />);
  vista.pulsar(botonTexto("Tiempo real"));
  await act(async () => vista.contenedor.querySelector('[aria-label="Empieza ahora: Baile"]').click());
  expect(llamadas[0][0]).toBe("paso:baile");
  expect(llamadas[0][2]).toBe("paso:picoteo cena");
  vista.desmontar();
});

it("si no se guarda, lo dice", async () => {
  const vista = montar(<CronogramaVertical horaInicio="19:00" bloques={bloques} reales={{}} puedeMarcar onMarcar={async () => ({ aviso: "No tienes permiso para marcar tiempos reales." })} />);
  vista.pulsar(botonTexto("Tiempo real"));
  await act(async () => vista.contenedor.querySelector('[aria-label="Empieza ahora: Acreditación"]').click());
  expect(vista.contenedor.textContent).toContain("No tienes permiso para marcar tiempos reales.");
  vista.desmontar();
});

// v109.2 (él): la ventana «Tiempo real» de «Día del evento», ya marcando.
it("solo tiempo real: los círculos de entrada, sin el botón para apagarlo", () => {
  const vista = montar(<CronogramaVertical horaInicio="19:00" bloques={bloques} reales={reales} puedeMarcar soloReal onMarcar={async () => ({ aviso: "" })} />);
  expect(botonTexto("Tiempo real")).toBeUndefined();
  expect(vista.contenedor.querySelectorAll("[data-marca-real]")).toHaveLength(5);
  expect(vista.contenedor.textContent).toContain("en total");
  vista.desmontar();
});

// v126.2: quien lleva solo algunos tiempos en Multimedia marca solo esos.
it("con `soloPasos`, solo se tocan los suyos, y cuando les toca", () => {
  const ids = bloques.map((b) => idDePaso(b.texto));
  const tocables = (soloPasos, hechos) => {
    const vista = montar(<CronogramaVertical horaInicio="19:00" bloques={bloques} reales={hechos} puedeMarcar soloReal soloPasos={soloPasos} onMarcar={async () => ({ aviso: "" })} />);
    const lista = [...document.body.querySelectorAll("[data-marca-real]")].map((b, i) => (b.disabled ? null : i)).filter((i) => i !== null);
    vista.desmontar();
    return lista;
  };
  expect(tocables(null, {})).toEqual([0]);
  expect(tocables([ids[1]], {})).toEqual([]);
  expect(tocables([ids[1]], { [ids[0]]: "2026-12-11T19:00:00Z" })).toEqual([1]);
  expect(tocables([ids[1]], { [ids[0]]: "2026-12-11T19:00:00Z", [ids[1]]: "2026-12-11T19:20:00Z" })).toEqual([1]);
});
