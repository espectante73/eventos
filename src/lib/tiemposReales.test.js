// «Tiempo real» del Cronograma (v109).
import { describe, it, expect } from "vitest";
import { horaDeReal, diferenciaMin, textoDiferencia, duracionRealMin, guardarTiempoReal, AVISOS_TIEMPO_REAL } from "./tiemposReales";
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

describe("guardar una marca", () => {
  const base = (respuesta) => {
    const llamadas = [];
    return { llamadas, supabase: { rpc: async (f, p) => (llamadas.push([f, p]), respuesta) } };
  };

  it("manda solo su paso y devuelve las horas guardadas", async () => {
    const { supabase, llamadas } = base({ data: { "paso:coctel": "2026-12-11T19:31:00+00:00" }, error: null });
    const r = await guardarTiempoReal(supabase, { paso: "paso:coctel", hora: "2026-12-11T19:31:00.000Z" });
    expect(llamadas).toEqual([["marcar_tiempo_real", { p_paso: "paso:coctel", p_hora: "2026-12-11T19:31:00.000Z" }]]);
    expect(r).toEqual({ reales: { "paso:coctel": "2026-12-11T19:31:00+00:00" }, aviso: "" });
  });

  it("quitarla es mandar la hora vacía", async () => {
    const { supabase, llamadas } = base({ data: {}, error: null });
    await guardarTiempoReal(supabase, { paso: "fin", hora: null });
    expect(llamadas[0][1]).toEqual({ p_paso: "fin", p_hora: null });
  });

  it("sin el SQL, sin permiso o sin conexión, se dice y no cambia nada", async () => {
    expect((await guardarTiempoReal(base({ data: null, error: { code: "PGRST202" } }).supabase, { paso: "fin", hora: null })).aviso).toBe(AVISOS_TIEMPO_REAL.sinSql);
    expect((await guardarTiempoReal(base({ data: null, error: { code: "P0001", message: "No autorizado para marcar tiempos reales" } }).supabase, { paso: "fin", hora: null })).aviso).toBe(AVISOS_TIEMPO_REAL.sinPermiso);
    const sinRed = await guardarTiempoReal(base({ data: null, error: { code: "", message: "Failed to fetch" } }).supabase, { paso: "fin", hora: null });
    expect(sinRed).toEqual({ reales: null, aviso: AVISOS_TIEMPO_REAL.conexion });
  });
});
