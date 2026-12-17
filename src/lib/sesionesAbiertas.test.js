import { describe, it, expect, vi } from "vitest";
import { dispositivoDe, leerSesiones, cerrarLasDemas, cerrarUna } from "./sesionesAbiertas";

const APPLE = "AppleWebKit/605.1.15 (KHTML, like Gecko)";
const CHROME = "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0";

describe("qué dispositivo es, por cómo se presenta el navegador", () => {
  it.each([
    [`Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${CHROME} Safari/537.36`, "Windows · Chrome", "ordenador"],
    [`Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${CHROME} Safari/537.36 Edg/143.0.0.0`, "Windows · Edge", "ordenador"],
    ["Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:140.0) Gecko/20100101 Firefox/140.0", "Windows · Firefox", "ordenador"],
    [`Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${CHROME} Safari/537.36`, "Mac · Chrome", "ordenador"],
    [`Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${APPLE} Version/26.0 Safari/605.1.15`, "Mac o iPad · Safari", "ordenador"],
    [`Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) ${APPLE} Version/26.0 Mobile/15E148 Safari/604.1`, "iPhone · Safari", "movil"],
    [`Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) ${APPLE} Mobile/15E148`, "iPhone · app", "movil"],
    [`Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) ${APPLE} CriOS/143.0 Mobile/15E148 Safari/604.1`, "iPhone · Chrome", "movil"],
    [`Mozilla/5.0 (Linux; Android 10; K) ${CHROME} Mobile Safari/537.36`, "Android · Chrome", "movil"],
    [`Mozilla/5.0 (Linux; Android 10; K) ${CHROME} Safari/537.36`, "Tableta Android · Chrome", "tableta"],
    ["", "Sin identificar", "ordenador"],
    [null, "Sin identificar", "ordenador"],
    ["node", "Sin identificar", "ordenador"],
  ])("%s", (agente, nombre, tipo) => expect(dispositivoDe(agente)).toEqual({ nombre, tipo }));
});

const fila = (id, esta) => ({ id, esta, agente: "", ultimoUso: "2026-12-11T23:40:00Z" });
const cliente = ({ filas = [], fallaLeer = null, fallaCerrar = null } = {}) => ({
  rpc: vi.fn(async () => ({ data: fallaLeer ? null : filas, error: fallaLeer })),
  auth: { signOut: vi.fn(async () => ({ error: fallaCerrar })) },
});

describe("cerrar una, la elegida", () => {
  it("pide cerrar esa, y las otras siguen", async () => {
    const c = cliente({ filas: [fila("a", true), fila("c", false)] });
    const r = await cerrarUna("b", c);
    expect(c.rpc).toHaveBeenCalledWith("cerrar_mi_sesion", { p_id: "b" });
    expect(c.auth.signOut).not.toHaveBeenCalled();
    expect(r.error).toBeNull();
    expect(r.sesiones.map((s) => s.id)).toEqual(["a", "c"]);
  });

  it("si sigue en la lista, lo dice", async () => {
    expect((await cerrarUna("b", cliente({ filas: [fila("a", true), fila("b", false)] }))).error).toBe("Siguen abiertas: 1");
  });
});

describe("cerrar las demás", () => {
  it("cierra las otras, nunca esta", async () => {
    const c = cliente({ filas: [fila("a", true)] });
    expect((await cerrarLasDemas(c)).error).toBeNull();
    expect(c.auth.signOut).toHaveBeenCalledWith({ scope: "others" });
  });

  it("si al volver a leer sigue habiendo otra, lo dice: no lo da por hecho", async () => {
    const r = await cerrarLasDemas(cliente({ filas: [fila("a", true), fila("b", false)] }));
    expect(r.error).toBe("Siguen abiertas: 1");
    expect(r.sesiones).toHaveLength(2);
  });

  it("sin conexión, el motivo, y sin lista inventada", async () => {
    expect(await cerrarLasDemas(cliente({ fallaCerrar: { message: "sin red" } }))).toEqual({ sesiones: null, error: "sin red" });
    expect(await leerSesiones(cliente({ fallaLeer: { message: "sin red" } }))).toEqual({ sesiones: null, error: "sin red" });
  });
});
