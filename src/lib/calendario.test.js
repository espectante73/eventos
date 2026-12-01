// Las horas del calendario (v92.6): de las Canarias, en verano y en
// invierno; el fin de madrugada, al día siguiente; sin hora, todo el día.
import { it, expect } from "vitest";
import { utcDeHoraLocal, eventoDelCalendario, icsDelEvento } from "./calendario";

it("la hora de Canarias, en UTC: igual en invierno, una menos en verano", () => {
  expect(new Date(utcDeHoraLocal("2026-12-11", "19:00")).toISOString()).toBe("2026-12-11T19:00:00.000Z");
  expect(new Date(utcDeHoraLocal("2026-07-11", "19:00")).toISOString()).toBe("2026-07-11T18:00:00.000Z");
});

it("acaba en el fin estimado del Cronograma (de madrugada, al día siguiente); sin cronograma, 5 horas", () => {
  const base = { fecha: "2026-12-11", hora: "19:00" };
  const cronograma = { cronogramaHoraInicio: "19:00", cronogramaBloques: [{ duracionMin: 90 }, { duracionMin: 240 }] };
  expect(new Date(eventoDelCalendario({ ...base, ...cronograma }).fin).toISOString()).toBe("2026-12-12T00:30:00.000Z");
  expect(new Date(eventoDelCalendario({ ...base, cronogramaHoraInicio: "19:00", cronogramaBloques: [{ duracionMin: 120 }] }).fin).toISOString()).toBe("2026-12-11T21:00:00.000Z");
  // La vieja «hora de fin» escrita aparte ya no cuenta: solo hay una.
  expect(new Date(eventoDelCalendario({ ...base, cronogramaHoraFin: "02:00" }).fin).toISOString()).toBe("2026-12-12T00:00:00.000Z");
});

it("sin hora, el día entero", () => {
  const cal = eventoDelCalendario({ nombre: "Boda", fecha: "2026-12-11" });
  expect(cal.todoElDia).toBe(true);
  const ics = icsDelEvento(cal, 0);
  expect(ics).toContain("DTSTART;VALUE=DATE:20261211");
  expect(ics).toContain("DTEND;VALUE=DATE:20261212");
});
