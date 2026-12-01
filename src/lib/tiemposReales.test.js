// «Tiempo real» del Cronograma (v109).
import { describe, it, expect } from "vitest";
import { horaDeReal, diferenciaMin, textoDiferencia, duracionRealMin, guardarTiempoReal, AVISOS_TIEMPO_REAL, turnoDeMarcas, horaAnteriorALaPrevia, marcasAbiertas, cuentaMarcas } from "./tiemposReales";
import { idsDePasos, ID_FIN } from "./horasCronograma";

describe("las horas", () => {
  it("la hora real, la de Canarias aunque el móvil esté en otra zona", () => {
    expect(horaDeReal("2026-12-11T19:04:30.000Z")).toBe("19:04");
    expect(horaDeReal("2026-07-11T18:04:00.000Z")).toBe("19:04");
    expect(horaDeReal("nada")).toBe("");
  });

  it("cuánto va por detrás o por delante, también pasada la medianoche", () => {
    expect(diferenciaMin("19:04", "19:00")).toBe(4);
    expect(diferenciaMin("18:57", "19:00")).toBe(-3);
    expect(diferenciaMin("00:10", "23:50")).toBe(20);
    expect(diferenciaMin("23:50", "00:10")).toBe(-20);
    expect(textoDiferencia(4)).toBe("+4 min");
    expect(textoDiferencia(-3)).toBe("−3 min");
    expect(textoDiferencia(0)).toBe("en hora");
  });

  it("lo que duró de verdad: de una marca a la siguiente", () => {
    expect(duracionRealMin("2026-12-11T19:04:00Z", "2026-12-11T19:31:00Z")).toBe(27);
    expect(duracionRealMin("2026-12-11T23:50:00Z", "2026-12-12T00:20:00Z")).toBe(30);
    expect(duracionRealMin("2026-12-11T19:31:00Z", "2026-12-11T19:04:00Z")).toBeNull();
    expect(duracionRealMin(null, "2026-12-11T19:04:00Z")).toBeNull();
  });
});

describe("cada paso, su id", () => {
  it("por su nombre; el repetido no comparte hora", () => {
    expect(idsDePasos([{ texto: "Cóctel" }, { texto: "Baile" }, { texto: "cóctel " }])).toEqual(["paso:coctel", "paso:baile", "paso:coctel#2"]);
    expect(ID_FIN).toBe("fin");
  });
});

describe("en orden (v109.1)", () => {
  const ids = ["paso:a", "paso:b", "paso:c", "fin"];
  it("toca el de detrás de la última marca; con todo marcado, ninguno", () => {
    expect(turnoDeMarcas(ids, {})).toEqual({ ultimo: -1, siguiente: 0 });
    expect(turnoDeMarcas(ids, { "paso:a": "x" })).toEqual({ ultimo: 0, siguiente: 1 });
    expect(turnoDeMarcas(ids, { "paso:a": "x", "paso:c": "y" })).toEqual({ ultimo: 2, siguiente: 3 });
    expect(turnoDeMarcas(ids, { "paso:a": 1, "paso:b": 1, "paso:c": 1, fin: 1 })).toEqual({ ultimo: 3, siguiente: -1 });
  });
  it("una hora anterior a la de antes no vale", () => {
    expect(horaAnteriorALaPrevia("2026-12-11T19:03:00Z", "2026-12-11T19:04:00Z")).toBe(true);
    expect(horaAnteriorALaPrevia("2026-12-11T19:04:00Z", "2026-12-11T19:04:00Z")).toBe(false);
    expect(horaAnteriorALaPrevia("2026-12-11T19:05:00Z", null)).toBe(false);
  });
});

describe("solo el día del evento (v109.1)", () => {
  const evento = { fecha: "2026-12-11" };
  const en = (iso) => Date.parse(iso);
  it("todo el día del evento y hasta las 12 del siguiente, hora de Canarias", () => {
    expect(marcasAbiertas(evento, en("2026-12-11T00:00:00Z"))).toBe(true);
    expect(marcasAbiertas(evento, en("2026-12-11T23:59:00Z"))).toBe(true);
    expect(marcasAbiertas(evento, en("2026-12-12T11:59:00Z"))).toBe(true);
    expect(marcasAbiertas(evento, en("2026-12-12T12:00:00Z"))).toBe(false);
    expect(marcasAbiertas(evento, en("2026-12-10T23:59:00Z"))).toBe(false);
    expect(marcasAbiertas(evento, en("2026-12-01T15:54:00Z"))).toBe(false);
  });
  it("en verano, Canarias va una hora por delante", () => {
    expect(marcasAbiertas({ fecha: "2027-07-10" }, en("2027-07-09T23:30:00Z"))).toBe(true);
    expect(marcasAbiertas({ fecha: "2027-07-10" }, en("2027-07-11T11:30:00Z"))).toBe(false);
  });
  it("en Modo Pruebas, siempre; sin fecha, nunca", () => {
    expect(marcasAbiertas({ ...evento, modoPruebasActivo: true }, en("2026-12-01T15:54:00Z"))).toBe(true);
    expect(marcasAbiertas({ fecha: "" }, en("2026-12-11T20:00:00Z"))).toBe(false);
    expect(marcasAbiertas(null)).toBe(false);
  });
});

describe("guardar una marca", () => {
  const base = (respuesta) => {
    const llamadas = [];
    return { llamadas, supabase: { rpc: async (f, p) => (llamadas.push([f, p]), respuesta) } };
  };

  it("manda solo su paso, con la última marca que ve, y devuelve las horas guardadas", async () => {
    const guardadas = { "paso:acreditacion": "2026-12-11T19:04:00+00:00", "paso:coctel": "2026-12-11T19:31:00+00:00" };
    const { supabase, llamadas } = base({ data: { reales: guardadas, motivo: "" }, error: null });
    const r = await guardarTiempoReal(supabase, { paso: "paso:coctel", hora: "2026-12-11T19:31:00.000Z", anterior: "paso:acreditacion" });
    expect(llamadas).toEqual([["marcar_tiempo_real", { p_paso: "paso:coctel", p_hora: "2026-12-11T19:31:00.000Z", p_anterior: "paso:acreditacion" }]]);
    expect(r).toEqual({ reales: guardadas, aviso: "" });
  });

  it("la base de la v109 (las marcas a secas) también se entiende", async () => {
    const { supabase } = base({ data: { "paso:coctel": "2026-12-11T19:31:00+00:00" }, error: null });
    expect(await guardarTiempoReal(supabase, { paso: "paso:coctel", hora: "2026-12-11T19:31:00.000Z" })).toEqual({ reales: { "paso:coctel": "2026-12-11T19:31:00+00:00" }, aviso: "" });
  });

  it("quitarla es mandar la hora vacía", async () => {
    const { supabase, llamadas } = base({ data: { reales: {}, motivo: "" }, error: null });
    await guardarTiempoReal(supabase, { paso: "fin", hora: null });
    expect(llamadas[0][1]).toEqual({ p_paso: "fin", p_hora: null, p_anterior: null });
  });

  // v109.1: la base frena lo que llega fuera de orden (dos móviles a la
  // vez) y devuelve lo que hay, para ponerse al día ya.
  it("otra persona a la vez: se dice y trae lo que hay de verdad", async () => {
    const hay = { "paso:acreditacion": "2026-12-11T19:04:00+00:00", "paso:coctel": "2026-12-11T19:30:00+00:00" };
    for (const motivo of ["ya_marcado", "orden"]) {
      const r = await guardarTiempoReal(base({ data: { reales: hay, motivo }, error: null }).supabase, { paso: "paso:coctel", hora: "2026-12-11T19:31:00.000Z", anterior: "paso:acreditacion" });
      expect(r).toEqual({ reales: hay, aviso: AVISOS_TIEMPO_REAL.aLaVez });
    }
    const antes = await guardarTiempoReal(base({ data: { reales: hay, motivo: "antes" }, error: null }).supabase, { paso: "paso:acomodacion", hora: "2026-12-11T19:20:00.000Z", anterior: "paso:coctel" });
    expect(antes.aviso).toBe(AVISOS_TIEMPO_REAL.antes("19:30"));
  });

  it("fuera del día del evento, se dice", async () => {
    const r = await guardarTiempoReal(base({ data: null, error: { code: "P0001", message: "Fuera del día del evento" } }).supabase, { paso: "fin", hora: null });
    expect(r).toEqual({ reales: null, aviso: AVISOS_TIEMPO_REAL.fueraDeDia });
  });

  it("sin el SQL, sin permiso o sin conexión, se dice y no cambia nada", async () => {
    expect((await guardarTiempoReal(base({ data: null, error: { code: "PGRST202" } }).supabase, { paso: "fin", hora: null })).aviso).toBe(AVISOS_TIEMPO_REAL.sinSql);
    expect((await guardarTiempoReal(base({ data: null, error: { code: "P0001", message: "No autorizado para marcar tiempos reales" } }).supabase, { paso: "fin", hora: null })).aviso).toBe(AVISOS_TIEMPO_REAL.sinPermiso);
    const sinRed = await guardarTiempoReal(base({ data: null, error: { code: "", message: "Failed to fetch" } }).supabase, { paso: "fin", hora: null });
    expect(sinRed).toEqual({ reales: null, aviso: AVISOS_TIEMPO_REAL.conexion });
  });
});

describe("cuántos llevan su hora (v109.2)", () => {
  const bloques = [{ texto: "Acreditación" }, { texto: "Cóctel" }];
  it("los pasos y el fin; una marca de un paso que ya no está no cuenta", () => {
    expect(cuentaMarcas(bloques, {})).toEqual({ marcados: 0, de: 3 });
    expect(cuentaMarcas(bloques, { "paso:acreditacion": "x", "paso:viejo": "y", fin: "z" })).toEqual({ marcados: 2, de: 3 });
  });
  it("sin Cronograma, nada", () => {
    expect(cuentaMarcas([], { fin: "z" })).toEqual({ marcados: 0, de: 0 });
    expect(cuentaMarcas(undefined, null)).toEqual({ marcados: 0, de: 0 });
  });
});
