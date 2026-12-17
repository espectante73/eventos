import { describe, it, expect, vi, afterEach } from "vitest";
import { letreroLocal, llaveParaElMac, situacion, valorLegible, vigilarMac, CADA_MS, EN_EL_MAC } from "./modoLocal";
import { motivoSinGuardar } from "./acreditar";
import { leerLlave } from "../../local/programa/llave.mjs";

describe("el letrero del Mac", () => {
  const activo = { base: true, modo: "activo", pendientes: 3 };
  it("la aplicación publicada no lo lleva", () => expect(EN_EL_MAC).toBe(false));
  it("activo: conectado y cuánto queda por subir", () => {
    expect(letreroLocal({ estado: activo })).toEqual({ mal: false, texto: "Modo local · conectado · 3 por subir" });
    expect(letreroLocal({ estado: { ...activo, pendientes: 1 } }).texto).toContain("1 por subir");
    expect(letreroLocal({ estado: { ...activo, pendientes: 0 } }).texto).toContain("nada por subir");
  });
  it("un corte suelto no alarma; dos seguidos, sí", () => {
    expect(letreroLocal({ estado: activo, fallos: 1 }).mal).toBe(false);
    expect(letreroLocal({ estado: activo, fallos: 2 })).toMatchObject({ mal: true, texto: expect.stringContaining("Sin conexión") });
  });
  it("si la base no contesta, o ya se terminó, no finge que se puede trabajar", () => {
    expect(letreroLocal({ estado: { base: false } }).mal).toBe(true);
    for (const modo of ["cerrando", "terminado", "vacio"]) expect(letreroLocal({ estado: { base: true, modo, pendientes: 0 } }).mal).toBe(true);
  });
});

it("cabe en una línea del móvil", () => {
  const todos = ["activo", "preparado", "cerrando", "terminado", "vacio"].map((modo) => letreroLocal({ estado: { base: true, modo, pendientes: 128 } }));
  for (const { texto } of [...todos, letreroLocal({ estado: null }), letreroLocal({ estado: { base: false } }), letreroLocal({ fallos: 2 })]) expect(texto.length, texto).toBeLessThanOrEqual(42);
});

describe("vigilar el Mac", () => {
  afterEach(() => vi.useRealTimers());
  it("cuenta los fallos seguidos, se queda con lo último sabido y para cuando se le dice", async () => {
    vi.useFakeTimers();
    const doc = new EventTarget();
    const respuestas = [{ ok: true, json: async () => ({ base: true, modo: "activo" }) }, null, { ok: false, status: 502 }, { ok: true, json: async () => ({ base: true, modo: "cerrando" }) }];
    const pedir = vi.fn(async () => {
      const r = respuestas.shift();
      if (!r) throw new Error("sin red");
      return r;
    });
    const visto = [];
    const parar = vigilarMac((v) => visto.push([v.estado?.modo, v.fallos]), { pedir, doc });
    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(CADA_MS * 3);
    expect(visto).toEqual([["activo", 0], ["activo", 1], ["activo", 2], ["cerrando", 0]]);
    parar();
    await vi.advanceTimersByTimeAsync(CADA_MS * 3);
    expect(pedir).toHaveBeenCalledTimes(4);
  });
});

describe("la llave", () => {
  const llave = "ab".repeat(32);
  it("lo que copia la aplicación lo entiende el Mac", () => {
    const texto = llaveParaElMac({ url: "https://ejemplo.supabase.co", anon: "clave-publica-de-ejemplo-??>>", llave });
    expect(texto).toMatch(/^local1\.[A-Za-z0-9_-]+$/);
    expect(leerLlave(`  ${texto}\n`)).toEqual({ nubeUrl: "https://ejemplo.supabase.co", nubeAnon: "clave-publica-de-ejemplo-??>>", llave });
  });
  it("a medias o de otro sitio, no", () => {
    const texto = llaveParaElMac({ url: "https://ejemplo.supabase.co", anon: "clave-publica-de-ejemplo", llave });
    for (const t of ["", "hola", texto.slice(0, 40), texto.replace("local1", "local2"), llaveParaElMac({ url: "http://ejemplo.co", anon: "clave-publica-de-ejemplo", llave })]) expect(leerLlave(t)).toBe(null);
  });
});

describe("la situación, en la ventana", () => {
  const caduca = "2027-01-30T10:00:00Z";
  const ahora = new Date("2026-12-20T10:00:00Z");
  const casos = [
    [null, "Sin preparar"],
    [{ caduca }, "Llave creada"],
    [{ caduca: "2026-12-19T10:00:00Z" }, "La llave ha caducado"],
    [{ caduca, preparadoEn: "2026-12-20T09:00:00Z" }, "El Mac tiene su copia"],
    [{ caduca, preparadoEn: "x", activadoEn: "2026-12-20T09:00:00Z", activo: true }, "ACTIVO: manda el Mac"],
    [{ caduca, activadoEn: "2026-12-20T09:00:00Z", activo: false }, "Abierto a mano"],
    [{ caduca, activadoEn: "x", terminadoEn: "2026-12-20T09:00:00Z", activo: false }, "Terminado"],
  ];
  it.each(casos)("%j → %s", (estado, titulo) => expect(situacion(estado, ahora).titulo).toBe(titulo));
});

it("un valor se lee como lo diría una persona", () => {
  expect([null, true, false, 7, "", { a: 1 }].map(valorLegible)).toEqual(["nada", "Sí", "No", "7", "nada", "otra versión"]);
});

it("con los datos del móvil y el evento en modo local, dice que hay que ir a la wifi", () => {
  expect(motivoSinGuardar({ message: "El evento está en modo local: esto se cambia en el Mac del local, no aquí." })).toContain("wifi del evento");
  expect(motivoSinGuardar({ message: "Failed to fetch" })).toContain("Comprueba la conexión");
  expect(motivoSinGuardar(null)).toContain("Comprueba la conexión");
});
