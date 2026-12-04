import { describe, it, expect } from "vitest";
import { pantallaInicial, seleccionInicial, sePuedeMarcar, senalDeLectura, textoMesas, pasoTrasRecepcion, faltanPorEntrar, alarmaLlegadas } from "./acreditar";
import { cuentaLlegadas } from "./invitados";

const m = (id, extra = {}) => ({ id, nombre: id, presente: false, mesa: 5, enRegla: true, ...extra });
const datos = (miembros, exigir = true) => ({ familia: "Pacheco", abierta: true, exigir, miembros });

describe("la pantalla al leer el QR (v83.2)", () => {
  it("nadie dentro: «¿Vienen todos?»", () => {
    expect(pantallaInicial(datos([m("a"), m("b")]))).toBe("pregunta");
  });
  it("todos dentro: hecho", () => {
    expect(pantallaInicial(datos([m("a", { presente: true })]))).toBe("hecho");
  });
  it("alguno dentro, o alguno sin poder marcar: a elegir", () => {
    expect(pantallaInicial(datos([m("a", { presente: true }), m("b")]))).toBe("elegir");
    expect(pantallaInicial(datos([m("a"), m("b", { enRegla: false })]))).toBe("elegir");
  });
  it("en Modo Pruebas no se exige estar en regla", () => {
    expect(pantallaInicial(datos([m("a", { enRegla: false })], false))).toBe("pregunta");
    expect(sePuedeMarcar(m("a", { enRegla: false }), datos([], false))).toBe(true);
  });
  it("sin nadie dentro, salen marcados todos los que se pueden marcar; si no, los de dentro", () => {
    expect([...seleccionInicial(datos([m("a"), m("b", { enRegla: false })]))]).toEqual(["a"]);
    expect([...seleccionInicial(datos([m("a", { presente: true }), m("b")]))]).toEqual(["a"]);
  });
  it("la mesa, o las mesas si la familia estuviera repartida", () => {
    expect(textoMesas([m("a"), m("b")])).toBe("Mesa 5");
    expect(textoMesas([m("a", { mesa: 7 }), m("b", { mesa: 5 })])).toBe("Mesas 5, 7");
    expect(textoMesas([m("a", { mesa: null })])).toBe("Sin mesa");
  });
});

describe("lo que suena al leer (v111.3)", () => {
  it("vale si hay alguien a quien acreditar", () => {
    expect(senalDeLectura(datos([m("a"), m("b")]))).toBe("vale");
    expect(senalDeLectura(datos([m("a", { presente: true }), m("b")]))).toBe("vale");
    expect(senalDeLectura(datos([m("a", { enRegla: false })], false))).toBe("vale");
  });
  it("no vale: ya acreditados, llegadas cerradas, nadie en regla, o sin datos", () => {
    expect(senalDeLectura(datos([m("a", { presente: true })]))).toBe("noVale");
    expect(senalDeLectura({ ...datos([m("a")]), abierta: false })).toBe("noVale");
    expect(senalDeLectura(datos([m("a", { enRegla: false })]))).toBe("noVale");
    expect(senalDeLectura(null)).toBe("noVale");
  });
});

describe("la alarma de Tiempo real (v111.5)", () => {
  const pasos = (...textos) => textos.map((texto) => ({ texto, duracionMin: 20 }));
  it("el paso de después de la Recepción (o de la Acreditación); sin ella, el segundo", () => {
    expect(pasoTrasRecepcion(pasos("Ceremonia", "Recepción", "Cóctel", "Cena"))).toBe("paso:coctel");
    expect(pasoTrasRecepcion(pasos("Acreditación", "Cóctel"))).toBe("paso:coctel");
    expect(pasoTrasRecepcion(pasos("Llegada", "Cóctel"))).toBe("paso:coctel");
    expect(pasoTrasRecepcion(pasos("Recepción"))).toBeNull();
    expect(pasoTrasRecepcion(undefined)).toBeNull();
  });

  const g = (id, nombre, apellido, extra = {}) => ({ id, nombre, apellido, confirmado: true, pagado: true, presente: false, ...extra });
  const invitados = [
    g("1", "Luis", "García", { grupoFamiliar: "García 2" }),
    g("2", "Ana", "García", { grupoFamiliar: "García 2" }),
    g("3", "Juan", "Abreu"),
    g("4", "Eva", "Abreu", { presente: true }),
    g("5", "Rosa", "Díaz", { noAsiste: true }),
    g("6", "Pepe", "Díaz", { confirmado: false }),
  ];

  it("faltan por entrar: los mismos que «Faltan» del marcador, por familias y en orden", () => {
    const familias = faltanPorEntrar(invitados, {});
    expect(familias.map((f) => [f.clave, f.nombre, f.miembros.map((x) => x.nombre)])).toEqual([
      ["Abreu", "Abreu", ["Juan"]],
      ["García 2", "García", ["Luis", "Ana"]],
    ]);
    expect(familias.reduce((n, f) => n + f.miembros.length, 0)).toBe(cuentaLlegadas(invitados, {}).faltan);
  });

  it("salta solo con ese paso marcado y alguien sin entrar", () => {
    const evento = { cronogramaBloques: pasos("Recepción", "Cóctel"), cronogramaReales: {} };
    expect(alarmaLlegadas(evento, invitados)).toBeNull();
    const marcado = { ...evento, cronogramaReales: { "paso:coctel": "2026-12-11T20:00:00Z" } };
    expect(alarmaLlegadas(marcado, invitados).faltan).toBe(3);
    expect(alarmaLlegadas(marcado, invitados.map((x) => ({ ...x, presente: true })))).toBeNull();
  });
});
