import { describe, it, expect } from "vitest";
import { asignarMesaConSuFamilia, confirmarConSuFamilia, claveFamiliaMesa, textoCambioMesa, ocupacion, sinSitioEnMesa, marcarSinSitioPropio } from "./mesas";

// La regla del usuario: una familia no se separa nunca.
const persona = (id, extra) => ({ id, nombre: id, apellido: "Abreu", grupoFamiliar: "Abreu01", confirmado: true, mesa: null, ...extra });
const mesas = [
  { numero: 1, capacidad: 10 },
  { numero: 2, capacidad: 3 },
];
const mesaDe = (lista, id) => lista.find((g) => g.id === id).mesa;

describe("una familia no se separa", () => {
  const familia = [persona("padre"), persona("hijo1"), persona("hijo2")];

  it("poner mesa a uno la pone a toda su familia", () => {
    const { invitados, aviso } = asignarMesaConSuFamilia(familia, "hijo1", 1, mesas);
    expect(aviso).toBe("");
    expect(invitados.map((g) => g.mesa)).toEqual([1, 1, 1]);
  });

  it("quitarla a uno la quita a todos", () => {
    const sentados = familia.map((g) => ({ ...g, mesa: 1 }));
    const { invitados } = asignarMesaConSuFamilia(sentados, "padre", null, mesas);
    expect(invitados.every((g) => g.mesa === null)).toBe(true);
  });

  it("si no caben todos, no se sienta a nadie y avisa", () => {
    const otros = [persona("x", { grupoFamiliar: "Otra" , mesa: 2 })];
    const { invitados, aviso } = asignarMesaConSuFamilia([...familia, ...otros], "padre", 2, mesas);
    expect(aviso).toContain("solo quedan 2 sitios");
    expect(mesaDe(invitados, "padre")).toBe(null);
    expect(mesaDe(invitados, "hijo1")).toBe(null);
  });

  it("otra familia (el hijo mayor con otro apellido) no se mueve", () => {
    const mayor = persona("mayor", { apellido: "Pérez", grupoFamiliar: "Pérez01" });
    const { invitados } = asignarMesaConSuFamilia([...familia, mayor], "padre", 1, mesas);
    expect(mesaDe(invitados, "mayor")).toBe(null);
  });

  it("los no confirmados de la familia se quedan sin mesa", () => {
    const conPendiente = [...familia, persona("tia", { confirmado: false })];
    const { invitados } = asignarMesaConSuFamilia(conPendiente, "padre", 1, mesas);
    expect(mesaDe(invitados, "tia")).toBe(null);
    expect(mesaDe(invitados, "hijo2")).toBe(1);
  });

  it("a un no confirmado no se le puede poner mesa", () => {
    const { aviso } = asignarMesaConSuFamilia([persona("a", { confirmado: false })], "a", 1, mesas);
    expect(aviso).toContain("confírmalo");
  });

  it("sin grupo familiar, la familia es el apellido (igual que el Auto-asignar)", () => {
    expect(claveFamiliaMesa({ apellido: " Abreu " })).toBe("abreu");
    expect(claveFamiliaMesa({ grupoFamiliar: "Abreu01", apellido: "Abreu" })).toBe("abreu01");
  });
});

describe("al confirmar, se sienta con los suyos", () => {
  it("si su familia ya tiene mesa, va a esa mesa", () => {
    const lista = [persona("padre", { mesa: 1 }), persona("hijo", { confirmado: false })];
    const { invitados, aviso } = confirmarConSuFamilia(lista, "hijo", mesas);
    expect(aviso).toBe("");
    expect(invitados.find((g) => g.id === "hijo")).toMatchObject({ confirmado: true, mesa: 1 });
  });

  it("si no cabe, se confirma igual pero sin mesa, y avisa", () => {
    const llena = [persona("a", { mesa: 2 }), persona("b", { mesa: 2 }), persona("c", { mesa: 2 }), persona("d", { confirmado: false })];
    const { invitados, aviso } = confirmarConSuFamilia(llena, "d", mesas);
    expect(invitados.find((g) => g.id === "d")).toMatchObject({ confirmado: true, mesa: null });
    expect(aviso).toContain("no queda sitio");
  });

  it("desconfirmar no toca la mesa de nadie", () => {
    const lista = [persona("padre", { mesa: 1 }), persona("hijo", { mesa: 1 })];
    const { invitados } = confirmarConSuFamilia(lista, "hijo", mesas);
    expect(invitados.map((g) => g.mesa)).toEqual([1, 1]);
    expect(invitados.find((g) => g.id === "hijo").confirmado).toBe(false);
  });
});

describe("el aviso de la invitación nueva (v83.1)", () => {
  it("«su mesa» a una familia y «tu mesa» a quien viene solo", () => {
    expect(textoCambioMesa(5, false)).toBe("Por cuestiones organizativas hemos tenido que cambiar su mesa asignada. Ahora su mesa asignada es la 5.");
    expect(textoCambioMesa(5, true)).toBe("Por cuestiones organizativas hemos tenido que cambiar tu mesa asignada. Ahora tu mesa asignada es la 5.");
  });
});

// v110.9 (él: la familia que llega tarde cena en los sitios de los
// anfitriones mientras bailan): sentados en la mesa sin ocupar sitio.
describe("sin sitio propio", () => {
  const p = (id, apellido, extra = {}) => ({ id, apellido, nombre: id, grupoFamiliar: `${apellido}01`, confirmado: true, mesa: null, ...extra });
  const lista = [p("a", "Anfitrion", { mesa: 13 }), p("b", "Anfitrion", { mesa: 13 }), p("m1", "Muñoz"), p("m2", "Muñoz"), p("x", "Otro")];
  const mesas = [{ numero: 13, capacidad: 2 }];

  it("la marca va a toda la familia; quitarla, también", () => {
    const marcada = marcarSinSitioPropio(lista, "m1", true);
    expect(marcada.filter((g) => g.sinSitioPropio).map((g) => g.id)).toEqual(["m1", "m2"]);
    expect(marcarSinSitioPropio(marcada, "m2", false).some((g) => g.sinSitioPropio)).toBe(false);
  });

  it("en la mesa llena no caben; con la marca, se sientan sin ocupar sitio", () => {
    const r = asignarMesaConSuFamilia(lista, "m1", 13, mesas);
    expect(r.faltaSitio).toBe(true);
    const sentados = asignarMesaConSuFamilia(marcarSinSitioPropio(lista, "m1", true), "m1", 13, mesas);
    expect(sentados.aviso).toBe("");
    expect(sentados.invitados.filter((g) => g.mesa === 13)).toHaveLength(4);
    expect(ocupacion(sentados.invitados, 13)).toBe(2);
    expect(sinSitioEnMesa(sentados.invitados, 13)).toBe(2);
  });
});
