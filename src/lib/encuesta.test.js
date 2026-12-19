// «Tu opinión del evento» (v104): las cuentas, las preguntas y la fecha.
import { describe, it, expect, vi, afterEach } from "vitest";
import {
  PREGUNTAS_POR_DEFECTO,
  ID_GENERAL,
  preguntasDe,
  pasosDelPrograma,
  idDePaso,
  esPaso,
  limpiarRespuestas,
  resumirOpiniones,
  participacion,
  resultadoParaPublicar,
  porEstrellas,
  ordenParaVer,
  mediaTexto,
  hoyEnCanarias,
  fotosAbiertasAhora,
  fechaCierrePasada,
  textoHasta,
  claveOpinionMovil,
  guardarOpinion,
  leerMiOpinion,
  preguntasParaEditar,
  cambiarPregunta,
  quitarPregunta,
  anadirPregunta,
  MAX_COMENTARIO,
} from "./encuesta";

describe("las preguntas", () => {
  it("sin las suyas, las de partida, con «El evento en general» la última", () => {
    const p = preguntasDe({});
    expect(p.map((x) => x.id)).toEqual(PREGUNTAS_POR_DEFECTO.map((x) => x.id));
    expect(p.at(-1).id).toBe(ID_GENERAL);
    expect(p.filter((x) => x.tipo === "sino").map((x) => x.id)).toEqual(["invitacion", "confidencia"]);
  });

  it("las suyas, sin las vacías; la general, siempre la última y con estrellas", () => {
    const suyas = [
      { id: ID_GENERAL, texto: "Todo", tipo: "sino" },
      { id: "a", texto: "Cena", tipo: "estrellas" },
      { id: "b", texto: "  ", tipo: "estrellas" },
      { id: "c", texto: "Raro", tipo: "otro" },
    ];
    expect(preguntasDe({ encuestaPreguntas: suyas })).toEqual([
      { id: "a", texto: "Cena", tipo: "estrellas" },
      { id: ID_GENERAL, texto: "Todo", tipo: "estrellas" },
    ]);
    // Si la quitara alguien a mano en la base, vuelve la de partida.
    expect(preguntasDe({ encuestaPreguntas: [{ id: "a", texto: "Cena", tipo: "estrellas" }] }).at(-1).texto).toBe("El evento en general");
  });

  it("arriba, los pasos del Cronograma en su orden, con estrellas; y la general, la última", () => {
    const evento = {
      cronogramaBloques: [
        { texto: "Acreditación", duracionMin: 25 },
        { texto: "Picoteo Cena", duracionMin: 90 },
        { texto: "  ", duracionMin: 5 },
        { texto: "picoteo  cena", duracionMin: 10 },
        { texto: "Baile", duracionMin: 150 },
      ],
    };
    const pasos = pasosDelPrograma(evento);
    // Sin nombre no se pregunta, y el mismo nombre dos veces, una sola.
    expect(pasos.map((p) => p.texto)).toEqual(["Acreditación", "Picoteo Cena", "Baile"]);
    expect(pasos.every((p) => p.tipo === "estrellas" && esPaso(p))).toBe(true);
    const todas = preguntasDe(evento);
    expect(todas.map((p) => p.id)).toEqual([...pasos.map((p) => p.id), ...PREGUNTAS_POR_DEFECTO.map((p) => p.id)]);
    expect(todas.at(-1).id).toBe(ID_GENERAL);
  });

  it("la respuesta de un paso cuelga de su nombre, sin mayúsculas ni tildes", () => {
    expect(idDePaso("Acreditación")).toBe(idDePaso("  acreditacion "));
    expect(idDePaso("Cóctel")).not.toBe(idDePaso("Postre"));
    // Una pregunta suya no puede hacerse pasar por un paso.
    expect(preguntasDe({ encuestaPreguntas: [{ id: idDePaso("Baile"), texto: "Baile", tipo: "estrellas" }] }).some(esPaso)).toBe(false);
  });

  it("los momentos de la noche ya no van en las de partida: son los pasos", () => {
    expect(PREGUNTAS_POR_DEFECTO.map((p) => p.id)).toEqual(["aniversario", "invitacion", "confidencia", ID_GENERAL]);
  });

  it("solo se mandan respuestas válidas a preguntas que existen", () => {
    const preguntas = [
      { id: "cena", texto: "Cena", tipo: "estrellas" },
      { id: "si", texto: "¿Sí?", tipo: "sino" },
    ];
    expect(limpiarRespuestas(preguntas, { cena: 4, si: false, otra: 5 })).toEqual({ cena: 4, si: false });
    expect(limpiarRespuestas(preguntas, { cena: 6, si: "no" })).toEqual({});
    expect(limpiarRespuestas(preguntas, { cena: 0 })).toEqual({});
    expect(limpiarRespuestas(preguntas, { cena: 2.5 })).toEqual({});
  });
});

describe("el resumen, sin nombres", () => {
  const preguntas = [
    { id: "cena", texto: "Cena", tipo: "estrellas" },
    { id: "inv", texto: "¿En persona?", tipo: "sino" },
    { id: ID_GENERAL, texto: "El evento en general", tipo: "estrellas" },
  ];
  const opiniones = [
    { respuestas: { cena: 5, inv: true, general: 5 }, comentario: "  Precioso  " },
    { respuestas: { cena: 4, inv: false, general: 4 }, comentario: "" },
    { respuestas: { inv: true, general: 5 }, comentario: "Gracias" },
  ];

  it("la media de cada pregunta, sin contar a quien no la valoró; los Sí y los No", () => {
    const { filas, comentarios } = resumirOpiniones(preguntas, opiniones);
    expect(filas[0]).toMatchObject({ cuantos: 2, media: 4.5 });
    expect(filas[1]).toMatchObject({ cuantos: 3, si: 2, no: 1 });
    expect(filas[2].media).toBeCloseTo(14 / 3);
    expect(comentarios).toEqual(["Precioso", "Gracias"]);
  });

  it("sin nadie, media vacía", () => {
    expect(resumirOpiniones(preguntas, []).filas[0]).toMatchObject({ cuantos: 0, media: null });
    expect(mediaTexto(null)).toBe("—");
    expect(mediaTexto(14 / 3)).toBe("4,7");
    expect(mediaTexto(5)).toBe("5,0");
  });

  it("la participación, sobre los que entraron al tablón", () => {
    expect(participacion(12, 40)).toEqual({ cuantos: 12, de: 40, porcentaje: 30 });
    expect(participacion(0, 0)).toEqual({ cuantos: 0, de: 0, porcentaje: 0 });
    // Nunca más del 100 %.
    expect(participacion(5, 3)).toEqual({ cuantos: 5, de: 5, porcentaje: 100 });
  });

  it("el recuadro que se publica: participación, la media de «El evento en general» y cada parte de más a menos estrellas", () => {
    expect(resultadoParaPublicar(preguntas, opiniones, 6)).toEqual({
      participan: 3, de: 6, porcentaje: 50, media: 14 / 3,
      estrellas: [{ id: "cena", texto: "Cena", media: 4.5, cuantos: 2 }],
    });
  });

  // v131.1 (él: «debe aparecer filtrado de más a menos»).
  it("de más a menos estrellas: a igual media, la de más votos; sin votos, Sí / No y la general, detrás", () => {
    const filas = [
      { id: "a", texto: "Acreditación", tipo: "estrellas", media: 4.0, cuantos: 50 },
      { id: "b", texto: "Cóctel", tipo: "estrellas", media: 4.9, cuantos: 56 },
      { id: "c", texto: "Invitación", tipo: "estrellas", media: 4.9, cuantos: 62 },
      { id: "d", texto: "Nadie", tipo: "estrellas", media: null, cuantos: 0 },
      { id: "e", texto: "¿Confidencial?", tipo: "sino", si: 46, no: 11, cuantos: 57 },
      { id: ID_GENERAL, texto: "El evento", tipo: "estrellas", media: 5, cuantos: 63 },
    ];
    expect(porEstrellas(filas).map((f) => f.id)).toEqual(["c", "b", "a"]);
    expect(ordenParaVer(filas).map((f) => f.id)).toEqual(["c", "b", "a", "d", "e", ID_GENERAL]);
  });
});

describe("abiertas, con su fecha de cierre", () => {
  // 11 de diciembre de 2026, a las 23:30 en Canarias (UTC+0 en invierno).
  const noche = new Date("2026-12-11T23:30:00Z");
  it("el día, el de Canarias", () => {
    expect(hoyEnCanarias(noche)).toBe("2026-12-11");
    expect(hoyEnCanarias(new Date("2026-12-12T00:10:00Z"))).toBe("2026-12-12");
  });

  it("el botón manda; con fecha, hasta el final de ese día", () => {
    expect(fotosAbiertasAhora({ fotosFiestaAbierta: false, fotosFiestaHasta: "2026-12-13" }, noche)).toBe(false);
    expect(fotosAbiertasAhora({ fotosFiestaAbierta: true }, noche)).toBe(true);
    expect(fotosAbiertasAhora({ fotosFiestaAbierta: true, fotosFiestaHasta: "" }, noche)).toBe(true);
    expect(fotosAbiertasAhora({ fotosFiestaAbierta: true, fotosFiestaHasta: "2026-12-11" }, noche)).toBe(true);
    expect(fotosAbiertasAhora({ fotosFiestaAbierta: true, fotosFiestaHasta: "2026-12-10" }, noche)).toBe(false);
    expect(fechaCierrePasada({ fotosFiestaHasta: "2026-12-10" }, noche)).toBe(true);
    expect(fechaCierrePasada({ fotosFiestaHasta: "" }, noche)).toBe(false);
    expect(textoHasta({ fotosFiestaHasta: "2026-12-13" })).toBe("hasta el 13 dic");
    expect(textoHasta({})).toBe("");
  });
});

describe("la clave de este móvil", () => {
  afterEach(() => window.localStorage.clear());
  it("una por persona y por tablón, y se recuerda", () => {
    const a = claveOpinionMovil("t1", "Pérez, Ana");
    expect(a.length).toBeGreaterThanOrEqual(32);
    expect(claveOpinionMovil("t1", "Pérez, Ana")).toBe(a);
    expect(claveOpinionMovil("t1", "Pérez, Luis")).not.toBe(a);
    expect(claveOpinionMovil("t2", "Pérez, Ana")).not.toBe(a);
  });
});

describe("leer y guardar en la base", () => {
  it("guardar manda la clave y el comentario recortado; cada motivo, su aviso", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: "ok", error: null });
    const largo = "x".repeat(MAX_COMENTARIO + 20);
    expect(await guardarOpinion({ rpc }, { token: "t", respuesta: "r", clave: "k", respuestas: { general: 5 }, comentario: largo })).toEqual({ aviso: "" });
    expect(rpc).toHaveBeenCalledWith("tablon_guardar_opinion", {
      p_token: "t",
      p_respuesta: "r",
      p_clave: "k",
      p_respuestas: { general: 5 },
      p_comentario: "x".repeat(MAX_COMENTARIO),
    });
    for (const [motivo, texto] of [
      ["cerrada", "cerradas"],
      ["otro", "otro móvil"],
      ["nombre", "vuelve a entrar"],
      ["raro", "Prueba otra vez"],
    ]) {
      rpc.mockResolvedValueOnce({ data: motivo, error: null });
      expect((await guardarOpinion({ rpc }, {})).aviso).toContain(texto);
    }
    rpc.mockResolvedValueOnce({ data: null, error: { code: "PGRST202" } });
    expect((await guardarOpinion({ rpc }, {})).aviso).toContain("conexión");
  });

  it("leer: sin el SQL o sin reconocerle, null", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: null, error: { code: "PGRST202" } });
    expect(await leerMiOpinion({ rpc }, { token: "t", respuesta: "r", clave: "k" })).toBeNull();
    rpc.mockResolvedValueOnce({ data: { abierta: true, yaOpino: false, mia: null }, error: null });
    expect(await leerMiOpinion({ rpc }, {})).toEqual({ abierta: true, yaOpino: false, mia: null });
  });
});

describe("editar las preguntas", () => {
  const lista = [
    { id: "a", texto: "Cena", tipo: "estrellas" },
    { id: ID_GENERAL, texto: "El evento en general", tipo: "estrellas" },
  ];
  it("sin las suyas, se editan las de partida", () => {
    expect(preguntasParaEditar({})).toBe(PREGUNTAS_POR_DEFECTO);
    expect(preguntasParaEditar({ encuestaPreguntas: lista })).toBe(lista);
  });
  it("cambiar el texto o el tipo; la general, siempre con estrellas", () => {
    expect(cambiarPregunta(lista, "a", { texto: "La cena" }).lista[0].texto).toBe("La cena");
    expect(cambiarPregunta(lista, "a", { tipo: "sino" }).lista[0].tipo).toBe("sino");
    const general = cambiarPregunta(lista, ID_GENERAL, { tipo: "sino" });
    expect(general.lista).toBe(lista);
    expect(general.aviso).toContain("estrellas");
    expect(cambiarPregunta(lista, "a", { tipo: "otro" }).aviso).not.toBe("");
  });
  it("quitar cualquiera menos la general", () => {
    expect(quitarPregunta(lista, "a").lista.map((p) => p.id)).toEqual([ID_GENERAL]);
    const general = quitarPregunta(lista, ID_GENERAL);
    expect(general.lista).toBe(lista);
    expect(general.aviso).toContain("no se quita");
  });
  it("la nueva, antes de la general", () => {
    const nueva = { id: "n", texto: "", tipo: "estrellas" };
    expect(anadirPregunta(lista, nueva).lista.map((p) => p.id)).toEqual(["a", "n", ID_GENERAL]);
  });
});
