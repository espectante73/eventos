// El email de aniversario (v131.2): quién lo recibe, su cuerpo, el enlace
// que abre la tarjeta y cómo lee el tablón las dos fotos.
import { describe, it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import {
  conFotoDeAniversario,
  leerFotosAniversario,
  htmlAniversario,
  asuntoAniversario,
  archivoFotoAniversario,
  PLANTILLA_ANIVERSARIO,
} from "./emailAniversario";
import { destinatariosConEnlace } from "./emailsEnTandas";
import { queAbrir, PARAM_ABRIR, ABRIR_ANIVERSARIO } from "./emailOpinion";

const persona = (id, extra) => ({ id, apellido: "Perez", nombre: id, confirmado: true, claveTablon: `clave-${id}`, ...extra });

describe("quién lo recibe", () => {
  const invitados = [
    persona("Luis", { grupoFamiliar: "Perez01", rolFamiliar: "esposo", email: "casa@ejemplo.es" }),
    persona("Rosa", { grupoFamiliar: "Perez01", rolFamiliar: "esposa", email: "casa@ejemplo.es" }),
    persona("Hija", { grupoFamiliar: "Perez01", rolFamiliar: "hijo", email: "hija@ejemplo.es" }),
    persona("Ana", { grupoFamiliar: "Perez02", rolFamiliar: "esposa", email: "ana@ejemplo.es" }),
    persona("Juan", { grupoFamiliar: "", apellido: "Diaz", rolFamiliar: "esposo", email: "juan@ejemplo.es" }),
  ];
  it("solo esposos y esposas de una familia con foto de aniversario (por su código de familia)", () => {
    const fotos = { Perez01: "aniversario/perez01.jpg", Perez02: "", Diaz: "aniversario/diaz.jpg" };
    expect(conFotoDeAniversario(invitados, fotos).map((g) => g.id)).toEqual(["Luis", "Rosa", "Juan"]);
    expect(conFotoDeAniversario(invitados, {})).toEqual([]);
  });
  it("si la pareja comparte email, les llega uno", () => {
    const fotos = { Perez01: "aniversario/perez01.jpg" };
    const lista = destinatariosConEnlace(conFotoDeAniversario(invitados, fotos), [], { urlPublica: "https://ejemplo.rsvp" }, "tok");
    expect(lista.map((d) => d.email)).toEqual(["casa@ejemplo.es"]);
  });
});

describe("el cuerpo y el enlace", () => {
  it("su texto (o el de partida), con sus saltos de línea", () => {
    expect(htmlAniversario({})).toContain("Ya pueden descargar su foto de boda original");
    expect(htmlAniversario({ plantillaAniversario: "Hola\nya están" })).toContain("Hola<br>\nya están");
    expect(PLANTILLA_ANIVERSARIO).toContain("El enlace es solo para ti");
    expect(asuntoAniversario({ nombre: "Las Bodas de todos." })).toBe("Sus fotos de aniversario — Las Bodas de todos");
    expect(archivoFotoAniversario({ nombre: "Las Bodas de todos" }, "boda")).toBe("Las Bodas de todos - Foto de boda.jpg");
    expect(archivoFotoAniversario({}, "aniversario")).toBe("Evento - Foto de aniversario.jpg");
  });
  it("el tablón entiende lo que pide el botón, y la base lo construye con los mismos nombres", () => {
    expect(queAbrir("?tablon=t&yo=k&abrir=aniversario")).toEqual({ abrir: "aniversario", nota: null });
    const sql = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../../supabase/schema.sql"), "utf-8");
    const i = sql.indexOf("FUNCTION public.aniversario_email_html(");
    const cuerpo = sql.slice(i, sql.indexOf("\n$$;", i));
    expect(cuerpo).toContain(`'&${PARAM_ABRIR}=${ABRIR_ANIVERSARIO}' ||`);
    expect(cuerpo).toContain("Ver las fotos");
    expect(cuerpo).toContain(`coalesce(p_enlace, '') ~ '^https://[^"<>[:space:]]+$'`);
  });
});

describe("las dos fotos en el tablón", () => {
  const conRespuesta = (data, error = null) => ({ rpc: vi.fn(async () => ({ data, error })) });
  const firmarTodo = vi.fn(async (cubo, pase, rutas) => Object.fromEntries(rutas.map((r) => [r, `https://firmado/${cubo}/${pase}/${r}`])));

  it("sin enlace personal ni se pregunta; sin pase o sin la de aniversario, nada", async () => {
    const s = conRespuesta({ pase: "p1", aniversario: "aniversario/a.jpg" });
    expect(await leerFotosAniversario(s, { token: "t", clave: "", respuesta: "r" }, firmarTodo)).toBeNull();
    expect(s.rpc).not.toHaveBeenCalled();
    expect(await leerFotosAniversario(conRespuesta(null), { token: "t", clave: "k", respuesta: "r" }, firmarTodo)).toBeNull();
    expect(await leerFotosAniversario(conRespuesta(null, { code: "PGRST202" }), { token: "t", clave: "k", respuesta: "r" }, firmarTodo)).toBeNull();
  });
  it("las dos, firmadas con su pase en el cajón de las fotos de matrimonio; la de aniversario se ve por su miniatura", async () => {
    const s = conRespuesta({ pase: "p1", boda: "boda/perez01.jpg", aniversario: "aniversario/perez01.jpg" });
    const r = await leerFotosAniversario(s, { token: "t", clave: "k", respuesta: "r" }, firmarTodo);
    expect(s.rpc).toHaveBeenCalledWith("tablon_fotos_aniversario", { p_token: "t", p_clave: "k", p_respuesta: "r" });
    expect(r.aniversario).toEqual({
      ver: "https://firmado/fotos-matrimonios/p1/miniaturas/aniversario/perez01.jpg",
      original: "https://firmado/fotos-matrimonios/p1/aniversario/perez01.jpg",
    });
    expect(r.boda).toEqual({ ver: "https://firmado/fotos-matrimonios/p1/boda/perez01.jpg", original: "https://firmado/fotos-matrimonios/p1/boda/perez01.jpg" });
  });
  it("sin la de boda, solo la de aniversario; sin miniatura, se ve la grande; sin enlace de la de aniversario, nada", async () => {
    const sinMini = vi.fn(async (cubo, pase, rutas) => Object.fromEntries(rutas.filter((x) => !x.startsWith("miniaturas/")).map((x) => [x, `https://f/${x}`])));
    const r = await leerFotosAniversario(conRespuesta({ pase: "p1", boda: null, aniversario: "aniversario/a.jpg" }), { token: "t", clave: "k", respuesta: "r" }, sinMini);
    expect(r.boda).toBeNull();
    expect(r.aniversario.ver).toBe("https://f/aniversario/a.jpg");
    const nada = vi.fn(async () => ({}));
    expect(await leerFotosAniversario(conRespuesta({ pase: "p1", aniversario: "aniversario/a.jpg" }), { token: "t", clave: "k", respuesta: "r" }, nada)).toBeNull();
  });
});
