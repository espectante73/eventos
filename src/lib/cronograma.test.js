import { describe, it, expect } from "vitest";
import {
  calcularHorasAbsolutas,
  horaFinCronograma,
  duracionCorta,
  personasAsignables,
  estaAsignada,
  alternarPersonaAsignada,
} from "./cronograma";

const bloques = [
  { duracionMin: 15, texto: "Recepción" },
  { duracionMin: 30, texto: "Cóctel" },
  { duracionMin: 15, texto: "Foto 1" },
  { duracionMin: 15, texto: "Mesas" },
  { duracionMin: 90, texto: "Cena" },
  { duracionMin: 15, texto: "Foto 2" },
  { duracionMin: 15, texto: "Postre" },
  { duracionMin: 135, texto: "Baile" },
  { duracionMin: 15, texto: "Final" },
];

describe("calcularHorasAbsolutas", () => {
  it("calcula la hora de inicio de cada bloque sumando las duraciones anteriores", () => {
    expect(calcularHorasAbsolutas("18:00", bloques)).toEqual([
      "18:00",
      "18:15",
      "18:45",
      "19:00",
      "19:15",
      "20:45",
      "21:00",
      "21:15",
      "23:30",
    ]);
  });

  it("resuelve el cruce de medianoche", () => {
    const cruzaMedianoche = [
      { duracionMin: 60, texto: "Baile" },
      { duracionMin: 45, texto: "Final" },
    ];
    expect(calcularHorasAbsolutas("23:30", cruzaMedianoche)).toEqual(["23:30", "00:30"]);
  });

  it("un bloque sin duracionMin no rompe el cálculo (se trata como 0)", () => {
    const conHueco = [
      { texto: "Sin duración" },
      { duracionMin: 10, texto: "Siguiente" },
    ];
    expect(calcularHorasAbsolutas("10:00", conHueco)).toEqual(["10:00", "10:00"]);
  });
});

describe("horaFinCronograma: el fin estimado, el único", () => {
  it("es el inicio más todos los minutos, también pasada la medianoche", () => {
    expect(horaFinCronograma("18:00", bloques)).toBe("23:45");
    expect(horaFinCronograma("19:00", [{ duracionMin: 330 }])).toBe("00:30");
  });

  it("sin bloques o sin hora de inicio, no hay fin", () => {
    expect(horaFinCronograma("19:00", [])).toBe("");
    expect(horaFinCronograma("", bloques)).toBe("");
    expect(horaFinCronograma("19:00", undefined)).toBe("");
  });
});

describe("duracionCorta: lo que dura un paso, en corto", () => {
  it("minutos, horas justas y horas con minutos", () => {
    expect(duracionCorta(25)).toBe("25 min");
    expect(duracionCorta(60)).toBe("1 h");
    expect(duracionCorta(90)).toBe("1 h 30");
    expect(duracionCorta(150)).toBe("2 h 30");
    expect(duracionCorta(undefined)).toBe("0 min");
  });
});

describe("personasAsignables: una sola fila por persona", () => {
  const noelia = { id: "col-1", nombre: "Álvarez, Noelia", invitadoId: "inv-1" };
  const alma = { id: "col-2", nombre: "Gatel, Alma", invitadoId: "inv-9" };
  const noeliaInvitada = { id: "inv-1", nombre: "Noelia", rolesTrabajo: ["Acomodador"] };
  const omar = { id: "inv-7", nombre: "Omar", rolesTrabajo: ["Acomodador"] };

  it("quien es colaborador Y acomodador sale una vez, con su rol al lado", () => {
    const personas = personasAsignables([noelia], [noeliaInvitada, omar]);
    expect(personas.map((p) => p.nombre)).toEqual(["Álvarez, Noelia", "Omar"]);
    expect(personas[0].roles).toEqual(["Acomodador"]);
  });

  it("un colaborador sin rol de trabajo sale sin paréntesis", () => {
    expect(personasAsignables([alma], [omar])[0].roles).toEqual([]);
  });

  it("la estrella del responsable se conserva", () => {
    const [p] = personasAsignables([], [omar], { Acomodador: "inv-7" });
    expect(p.roles).toEqual(["★ Acomodador"]);
  });

  // El caso real de su boda: los colaboradores se crearon escribiendo el
  // nombre, así que NINGUNO tiene el enlace a su ficha de invitado. Sin
  // este camino, los cinco que son colaborador y acomodador seguían
  // saliendo dos veces (él, 2026-09-24, con la lista delante).
  it("sin enlace explícito, los junta por nombre y apellido", () => {
    const jacobCol = { id: "col-9", nombre: "Barrios, Jacob", invitadoId: null };
    const jacobInv = { id: "inv-3", nombre: "Jacob", apellido: "Barrios", rolesTrabajo: ["Acomodador"] };
    const personas = personasAsignables([jacobCol], [jacobInv, omar]);
    expect(personas.map((p) => p.nombre)).toEqual(["Barrios, Jacob", "Omar"]);
    expect(personas[0].roles).toEqual(["Acomodador"]);
    expect(personas[0].alias).toEqual(["inv-3"]);
  });

  it("quien solo es invitado también sale con su apellido, y la lista va ordenada", () => {
    const rubenInv = { id: "inv-4", nombre: "Rubén", apellido: "Pacheco", rolesTrabajo: ["Acomodador"] };
    const noelia = { id: "col-1", nombre: "Álvarez, Noelia", invitadoId: null };
    expect(personasAsignables([noelia], [rubenInv]).map((p) => p.nombre)).toEqual([
      "Álvarez, Noelia",
      "Pacheco, Rubén",
    ]);
  });

  it("las tildes y las mayúsculas no impiden juntarlos", () => {
    const col = { id: "col-8", nombre: "JORDÁN, Adrian", invitadoId: null };
    const inv = { id: "inv-8", nombre: "adrian", apellido: "jordan", rolesTrabajo: ["Acomodador"] };
    expect(personasAsignables([col], [inv])).toHaveLength(1);
  });

  it("dos personas distintas de la misma familia NO se juntan", () => {
    const dani = { id: "col-5", nombre: "Luis, Dani", invitadoId: null };
    const miriam = { id: "inv-5", nombre: "Míriam", apellido: "Luis", rolesTrabajo: ["Acomodador"] };
    expect(personasAsignables([dani], [miriam]).map((p) => p.nombre)).toEqual(["Luis, Dani", "Luis, Míriam"]);
  });

  it("manda el id del colaborador, y el de invitado queda de alias", () => {
    const [p] = personasAsignables([noelia], [noeliaInvitada]);
    expect(p.id).toBe("col-1");
    expect(p.alias).toEqual(["inv-1"]);
  });
});

describe("marcar a una persona en un bloque", () => {
  const persona = { id: "col-1", nombre: "Noelia", roles: [], alias: ["inv-1"] };

  it("lo guardado con el id viejo sigue saliendo marcado", () => {
    expect(estaAsignada(["inv-1"], persona)).toBe(true);
    expect(estaAsignada(["col-1"], persona)).toBe(true);
    expect(estaAsignada(["otro"], persona)).toBe(false);
  });

  it("al marcarla se queda SOLO su id principal, no los dos", () => {
    expect(alternarPersonaAsignada(["otro"], persona)).toEqual(["otro", "col-1"]);
  });

  it("al desmarcarla se va también el id viejo", () => {
    expect(alternarPersonaAsignada(["inv-1", "otro"], persona)).toEqual(["otro"]);
  });

  it("un bloque sin nadie asignado no rompe nada", () => {
    expect(alternarPersonaAsignada(undefined, persona)).toEqual(["col-1"]);
  });
});
