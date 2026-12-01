import { describe, it, expect } from "vitest";
import {
  calcularHorasAbsolutas,
  horaFinCronograma,
  repartirEnFilas,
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

// El ancho de cada recuadro tiene que ser proporcional a sus minutos EN
// TODO el cronograma, no solo dentro de su fila. Él lo pidió así al
// diseñarlo (2026-08-27) y lo volvió a cazar el 2026-09-24: "Final
// apenas son unos minutos y se ve más grande que Baile".
describe("repartirEnFilas: el minuto vale lo mismo en todo el dibujo", () => {
  const conDuracion = (mins) => mins.map((m, i) => ({ duracion: m, texto: `B${i}` }));
  const todos = (filas) => filas.flat();

  it("el bloque más largo manda: ocupa el ancho entero y los demás se miden contra él", () => {
    const filas = repartirEnFilas(conDuracion([50, 100]), 400, 0, 0);
    expect(todos(filas).map((b) => b.ancho)).toEqual([200, 400]);
  });

  it("el doble de minutos es el doble de ancho, aunque caigan en filas distintas", () => {
    const [corto, largo] = todos(repartirEnFilas(conDuracion([20, 40, 200]), 400, 0, 0));
    expect(largo.ancho).toBe(corto.ancho * 2);
  });

  it("un bloque corto que se quede solo en su fila NO se estira", () => {
    // El caso de la captura: Baile llena una fila y Final cae detrás.
    const filas = repartirEnFilas(conDuracion([140, 20]), 400, 0, 0);
    expect(filas).toHaveLength(2);
    expect(filas[1][0].ancho).toBeLessThan(filas[0][0].ancho);
  });

  it("ningún recuadro se sale del ancho disponible", () => {
    for (const b of todos(repartirEnFilas(conDuracion([5, 600, 30]), 400))) {
      expect(b.ancho).toBeLessThanOrEqual(400);
    }
  });

  it("por debajo del mínimo se respeta el mínimo: si no, la hora no cabe", () => {
    const [diminuto] = todos(repartirEnFilas(conDuracion([5, 600]), 400, 8, 58));
    expect(diminuto.ancho).toBe(58);
  });

  it("caben varios en una fila mientras quepan, y el que no cabe abre fila", () => {
    // Tres cortos seguidos de uno largo: los tres cortos comparten fila y
    // el largo, que ya no cabe detrás, abre la suya.
    const filas = repartirEnFilas(conDuracion([10, 10, 10, 100]), 400, 0, 0);
    expect(filas.map((f) => f.length)).toEqual([3, 1]);
  });

  it("el orden nunca se toca: es una cronología, no un puzle", () => {
    const filas = repartirEnFilas(conDuracion([10, 100, 10]), 400, 0, 0);
    expect(filas.flat().map((b) => b.texto)).toEqual(["B0", "B1", "B2"]);
  });
});

// Él, 2026-09-24, con una captura de "¿Quién lo atiende?": "tiene los
// nombres duplicados cuando son acomodadores". Un colaborador casi
// siempre es también invitado; si además tiene rol de trabajo, salía en
// las dos listas.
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
