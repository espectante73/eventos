// El email de opinión y fotos (v124): qué abre su enlace en el tablón y su
// cuerpo. Los nombres del enlace los pone la base (opinion_email_html): un
// vigilante comprueba que son los mismos que lee el tablón.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { queAbrir, sinQueAbrir, htmlOpinion, asuntoOpinion, PLANTILLA_OPINION, PARAM_ABRIR, PARAM_NOTA, ABRIR_OPINION, ABRIR_FOTOS } from "./emailOpinion";

describe("lo que pide abrir el enlace", () => {
  it("la encuesta con su nota (1 a 5), la encuesta sola o las fotos; lo demás, nada", () => {
    expect(queAbrir("?tablon=t&yo=k&abrir=opinion&nota=4")).toEqual({ abrir: "opinion", nota: 4 });
    expect(queAbrir("?abrir=opinion")).toEqual({ abrir: "opinion", nota: null });
    expect(queAbrir("?abrir=opinion&nota=7")).toEqual({ abrir: "opinion", nota: null });
    expect(queAbrir("?abrir=opinion&nota=2.5")).toEqual({ abrir: "opinion", nota: null });
    expect(queAbrir("?abrir=fotos&nota=3")).toEqual({ abrir: "fotos", nota: null });
    expect(queAbrir("?abrir=otra")).toEqual({ abrir: null, nota: null });
    expect(queAbrir("")).toEqual({ abrir: null, nota: null });
  });
  it("sin lo que pedía abrir, la dirección sigue entrando con su enlace", () => {
    expect(sinQueAbrir("?tablon=t&yo=k&abrir=opinion&nota=4")).toBe("?tablon=t&yo=k");
    expect(sinQueAbrir("?abrir=fotos")).toBe("");
  });
});

describe("el cuerpo del email", () => {
  it("su texto (o el de partida) y debajo la pregunta general, la suya si la cambió y sin HTML colado", () => {
    expect(htmlOpinion({})).toContain("Gracias por formar parte del evento.");
    expect(htmlOpinion({})).toContain(">El evento en general</p>");
    const suyo = htmlOpinion({ plantillaOpinion: "Hola\nqué tal", encuestaPreguntas: [{ id: "general", texto: "¿Te <gustó>?", tipo: "estrellas" }] });
    expect(suyo).toContain("Hola<br>\nqué tal");
    expect(suyo).toContain("¿Te &lt;gustó&gt;?");
    expect(PLANTILLA_OPINION).toContain("anónima");
    expect(asuntoOpinion({ nombre: "Las Bodas de todos." })).toBe("Tu opinión y tus fotos — Las Bodas de todos");
  });
  it("la base construye los enlaces con los mismos nombres que lee el tablón", () => {
    const sql = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../../supabase/schema.sql"), "utf-8");
    const i = sql.indexOf("FUNCTION public.opinion_email_html(");
    const cuerpo = sql.slice(i, sql.indexOf("\n$$;", i));
    expect(cuerpo).toContain(`'&${PARAM_ABRIR}=${ABRIR_OPINION}&${PARAM_NOTA}=' || n`);
    expect(cuerpo).toContain(`'&${PARAM_ABRIR}=${ABRIR_OPINION}' ||`);
    expect(cuerpo).toContain(`'&${PARAM_ABRIR}=${ABRIR_FOTOS}' ||`);
    expect(cuerpo).toContain("generate_series(1, 5)");
    expect(cuerpo).toContain(`coalesce(p_enlace, '') ~ '^https://[^"<>[:space:]]+$'`);
  });
});
