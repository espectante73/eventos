// El mando por tiempos (v125.5): lo que hace cada pantalla, cómo se apunta
// en Tiempo real y lo que enseña el mando.
import { describe, it, expect } from "vitest";
import { momentoDe, piezasDelMando, planDePantalla, marcasParaIr, horaDeTiempo, ordenAlMarcar, ordenAlDesmarcar, desdeDeTiempo, resumenMando, textoSuena, faltasDePieza, textoFaltaEn, conCortinilla, marcasDeToques, textosRotos, preguntaAlTocar, indiceDeAhora } from "./mandoTiempos";
import { idsDePasos, ID_FIN } from "./horasCronograma";
import { MARGEN_ARRANQUE } from "./pantallas";

const bloques = [
  { texto: "Acreditación", duracionMin: 15 },
  { texto: "Cóctel", duracionMin: 20, programa: { clave: "1", imagenes: { 1: "video", 2: "video", 3: "piloto", 4: "mesas" }, audio: "video" } },
  { texto: "Acomodación", duracionMin: 10 },
  { texto: "Baile", duracionMin: 140, programa: { clave: "3", imagenes: { 1: "piloto", 2: "piloto", 3: "piloto", 4: "piloto" }, audio: "ninguno" } },
];
const evento = {
  cronogramaBloques: bloques,
  pantallaPrincipal: 1,
  botonesVideo: [
    { clave: "logo", titulo: "Logo" },
    { clave: "karaoke", titulo: "Karaoke", imagenes: { 1: "video", 2: "video", 3: "sigue", 4: "sigue" } },
    { clave: "mesas", titulo: "Acomodación" },
    { clave: "marcador", titulo: "Marcador" },
  ],
};
const piezas = piezasDelMando(evento);
const [ACREDITACION, COCTEL, ACOMODACION, BAILE] = idsDePasos(bloques);

describe("la orden de cada pieza", () => {
  it("lleva la pieza entera; la sorpresa, también lo que viene al acabar: el Piloto", () => {
    const coctel = momentoDe(piezas.tiempos[1], evento);
    expect(coctel).toMatchObject({ tipo: "tiempo", clave: "1", rotulo: "2 · Cóctel", indice: 1, audio: "video", principal: 1 });
    expect(coctel.imagenes).toEqual({ 1: "video", 2: "video", 3: "piloto", 4: "mesas" });
    expect(coctel.alAcabar).toBeUndefined();
    const karaoke = momentoDe(piezas.sorpresas[0], evento);
    expect(karaoke).toMatchObject({ tipo: "sorpresa", clave: "karaoke", titulo: "Karaoke" });
    expect(karaoke.alAcabar).toMatchObject({ tipo: "piloto", clave: "logo", audio: "mezcla" });
    expect(momentoDe(null)).toBeNull();
  });
});

// v125.9 (hablado con él): una sorpresa sin sonido deja seguir la música, y
// con el DJ la app calla también al acabar la sorpresa.
describe("las reglas del sonido", () => {
  const [acreditacion, coctel, , baile] = piezas.tiempos;
  const fotos = { ...piezas.sorpresas[0], clave: "fotos", titulo: "Fotos", rotulo: "Fotos", audio: "sigue" };
  const karaoke = piezas.sorpresas[0];

  it("«Sigue igual»: la orden dice qué música sigue, también al acabar; la pantalla no la corta", () => {
    const m = momentoDe(fotos, evento, { visto: momentoDe(acreditacion, evento), tiempo: acreditacion });
    expect(m).toMatchObject({ audio: "mezcla", pistaDe: "0", alAcabar: { tipo: "piloto", audio: "mezcla", pistaDe: "0" } });
    expect(planDePantalla(m, 1)).toMatchObject({ video: "fotos", bucle: false, sonido: "pista", pista: "0" });
    expect(planDePantalla(m, 2)).toMatchObject({ video: "fotos", sonido: null, pista: null });
    expect(planDePantalla(m.alAcabar, 1)).toMatchObject({ video: "logo", pista: "0" });
  });

  it("encima del Piloto, sigue la del Piloto; tras otra sorpresa con su sonido, la del tiempo; encadenadas, la misma", () => {
    const piloto = momentoDe(piezas.piloto, evento, { tiempo: acreditacion });
    expect(momentoDe(fotos, evento, { visto: piloto, tiempo: acreditacion }).pistaDe).toBe("logo");
    expect(momentoDe(fotos, evento, { visto: momentoDe(karaoke, evento), tiempo: acreditacion }).pistaDe).toBe("0");
    const primera = momentoDe(fotos, evento, { visto: piloto, tiempo: acreditacion });
    expect(momentoDe({ ...fotos, clave: "mas" }, evento, { visto: primera, tiempo: acreditacion }).pistaDe).toBe("logo");
    expect(momentoDe(fotos, evento)).toMatchObject({ audio: "ninguno", alAcabar: { audio: "mezcla" } });
  });

  it("sobre un tiempo que suena por su vídeo: sigue solo si la principal lo sigue viendo", () => {
    const visto = momentoDe(coctel, evento);
    const tapado = momentoDe(fotos, evento, { visto, tiempo: coctel });
    expect(planDePantalla(tapado, 1)).toMatchObject({ video: "fotos", sonido: null });
    const aLaVista = momentoDe({ ...fotos, imagenes: { 1: "sigue", 2: "video", 3: "video", 4: "video" } }, evento, { visto, tiempo: coctel });
    expect(planDePantalla(aLaVista, 1)).toMatchObject({ sigue: true, sonido: "video", suenaDe: "1" });
  });

  it("con el DJ, el Piloto no suena: ni al acabar el karaoke ni si se toca; el karaoke, sí", () => {
    const m = momentoDe(karaoke, evento, { visto: momentoDe(baile, evento), tiempo: baile });
    expect(planDePantalla(m, 1).sonido).toBe("video");
    expect(m.alAcabar.audio).toBe("ninguno");
    expect(planDePantalla(momentoDe(piezas.piloto, evento, { tiempo: baile }), 1)).toMatchObject({ video: "logo", sonido: null });
    expect(planDePantalla(momentoDe(fotos, evento, { visto: momentoDe(baile, evento), tiempo: baile }), 1).sonido).toBeNull();
  });

  it("la cortinilla: solo al pasar a un tiempo de después, y no si es del DJ", () => {
    const en = (t) => ({ clave: t.clave, indice: t.indice });
    expect(conCortinilla(en(acreditacion), momentoDe(coctel, evento))).toBe(true);
    expect(conCortinilla(null, momentoDe(acreditacion, evento))).toBe(false);
    expect(conCortinilla(en(coctel), momentoDe(acreditacion, evento))).toBe(false);
    expect(conCortinilla(en(coctel), momentoDe(coctel, evento))).toBe(false);
    expect(conCortinilla(en(coctel), momentoDe(baile, evento))).toBe(false);
    expect(conCortinilla(en(coctel), momentoDe(karaoke, evento))).toBe(false);
  });
});

describe("lo que hace cada pantalla", () => {
  const coctel = momentoDe(piezas.tiempos[1], evento);
  it("un tiempo: su vídeo en bucle donde toca; debajo de las mesas y del marcador, el Piloto", () => {
    expect(planDePantalla(coctel, 1)).toMatchObject({ video: "1", bucle: true, sonido: "video", pista: null });
    expect(planDePantalla(coctel, 2)).toMatchObject({ video: "1", sonido: null });
    expect(planDePantalla(coctel, 3)).toMatchObject({ video: "logo", mesas: false, marcador: false });
    expect(planDePantalla(coctel, 4)).toMatchObject({ video: "logo", mesas: true });
    const acreditacion = momentoDe(piezas.tiempos[0], evento);
    expect(planDePantalla(acreditacion, 1)).toMatchObject({ video: "logo", marcador: true, sonido: "pista", pista: "0" });
  });

  it("solo suena la principal; «DJ» no suena", () => {
    expect(planDePantalla(momentoDe({ ...piezas.tiempos[0], principal: 2 }), 1).sonido).toBeNull();
    expect(planDePantalla(momentoDe(piezas.tiempos[3]), 1).sonido).toBeNull();
  });

  it("una sorpresa: su vídeo una vez; con «Sigue igual», no se toca lo que se ve", () => {
    const karaoke = momentoDe(piezas.sorpresas[0], evento);
    expect(planDePantalla(karaoke, 1)).toMatchObject({ video: "karaoke", bucle: false, sonido: "video" });
    expect(planDePantalla(karaoke, 3)).toMatchObject({ sigue: true, video: null });
  });

  it("el Piloto, en todas, en bucle, con su pista en la principal", () => {
    expect(planDePantalla(momentoDe(piezas.piloto), 1)).toMatchObject({ video: "logo", bucle: true, sonido: "pista", pista: "logo" });
    expect(planDePantalla(momentoDe(piezas.piloto), 4)).toMatchObject({ video: "logo", sonido: null });
    expect(planDePantalla(null, 1)).toBeNull();
  });
});

// v126.1 (él): sin internet, «la salvaguarda es que se ponga el piloto
// automático… al resto de pantallas»; y un vídeo que falla, también.
describe("el Piloto automático, de reserva", () => {
  const de = (i) => momentoDe(piezas.tiempos[i], evento);

  it("sin internet: las demás, el Piloto, hicieran lo que hicieran; la principal sigue, menos el marcador", () => {
    const sinRed = true;
    for (const n of [2, 3, 4]) expect(planDePantalla(de(1), n, { sinRed })).toMatchObject({ video: "logo", bucle: true, mesas: false, marcador: false, sonido: null });
    expect(planDePantalla(momentoDe(piezas.sorpresas[0], evento), 3, { sinRed })).toMatchObject({ sigue: false, video: "logo" });
    expect(planDePantalla(de(1), 1, { sinRed })).toEqual(planDePantalla(de(1), 1));
    expect(planDePantalla(de(0), 1, { sinRed })).toMatchObject({ video: "logo", marcador: false, sonido: "pista", pista: "0" });
    // Las mesas, en la principal, se siguen llamando.
    expect(planDePantalla({ ...de(1), principal: 4 }, 4, { sinRed }).mesas).toBe(true);
    // La que perdió el puesto es una más.
    expect(planDePantalla(de(1), 1, { sinRed, callada: true })).toMatchObject({ video: "logo", sonido: null });
  });

  it("un vídeo que falta o falla: el Piloto, en bucle; si sonaba él, la pista del Piloto", () => {
    const falta = (clave) => clave !== "logo";
    const piloto = piezas.piloto;
    expect(planDePantalla(de(1), 1, { falta, piloto })).toMatchObject({ video: "logo", bucle: true, sonido: "pista", pista: "logo" });
    expect(planDePantalla(de(1), 2, { falta, piloto })).toMatchObject({ video: "logo", sonido: null, pista: null });
    // El tiempo con su propia pista no la pierde.
    expect(planDePantalla({ ...de(1), audio: "mezcla" }, 1, { falta, piloto })).toMatchObject({ video: "logo", sonido: "pista", pista: "1" });
    expect(planDePantalla(momentoDe(piezas.sorpresas[0], evento), 1, { falta, piloto })).toMatchObject({ video: "logo", bucle: true, sonido: "pista", pista: "logo" });
    // Con el DJ, la app sigue callada.
    expect(planDePantalla(momentoDe(piezas.sorpresas[0], evento, { tiempo: piezas.tiempos[3] }), 1, { falta, piloto })).toMatchObject({ video: "logo", sonido: null, pista: null });
  });

  it("el mando lo cuenta: qué vídeo, dónde y qué suena", () => {
    expect(textosRotos({ a: { numero: 3, rotos: ["1"] }, b: { numero: 1, rotos: ["1", "karaoke"] }, c: { numero: 2 } }, piezas)).toEqual([
      "El vídeo de «2 · Cóctel» falla en la 1 y la 3: sale el Piloto automático.",
      "El vídeo de «Karaoke» falla en la 1: sale el Piloto automático.",
    ]);
    const la1 = { aparato: "a", numero: 1, puedeSonar: true, momento: de(1), suena: "pista", hayPista: { logo: true }, pista: { clave: "logo" } };
    expect(textoSuena(resumenMando({ a: la1 }, piezas, 1), piezas, 1)).toBe("Suena la 1: la pista de «Piloto automático», en bucle.");
  });
});

describe("Tiempo real desde el mando", () => {
  it("lo tocado sin internet se apunta al volver, cada cosa con su hora", () => {
    const a = Date.parse("2026-12-11T19:00:00Z");
    const reales = { [ACREDITACION]: "2026-12-11T18:00:00.000Z" };
    const iso = (ms) => new Date(ms).toISOString();
    expect(marcasDeToques(bloques, reales, [{ indice: 1, hora: a }, { indice: 2, hora: a + 600000 }])).toEqual([
      { paso: COCTEL, hora: iso(a), anterior: ACREDITACION },
      { paso: ACOMODACION, hora: iso(a + 600000), anterior: COCTEL },
    ]);
    // Adelante y atrás: se deshace igual.
    expect(marcasDeToques(bloques, reales, [{ indice: 1, hora: a }, { indice: 0, hora: a + 1000 }]).at(-1)).toEqual({ paso: COCTEL, hora: null, anterior: null });
    expect(marcasDeToques(bloques, reales, [])).toEqual([]);
  });

  const AHORA = Date.parse("2026-12-11T19:00:00.000Z");
  const HORA = "2026-12-11T19:00:00.000Z";
  it("sin marcas: hasta el tocado, a la vez (los saltados duran 0), un milisegundo detrás de otro", () => {
    expect(marcasParaIr(bloques, {}, 0, AHORA)).toEqual([{ paso: ACREDITACION, hora: HORA, anterior: null }]);
    expect(marcasParaIr(bloques, {}, 2, AHORA)).toEqual([
      { paso: ACREDITACION, hora: HORA, anterior: null },
      { paso: COCTEL, hora: "2026-12-11T19:00:00.001Z", anterior: ACREDITACION },
      { paso: ACOMODACION, hora: "2026-12-11T19:00:00.002Z", anterior: COCTEL },
    ]);
  });

  it("el siguiente, solo él; el mismo, nada", () => {
    const reales = { [ACREDITACION]: "2026-12-11T18:00:00Z" };
    expect(marcasParaIr(bloques, reales, 1, AHORA)).toEqual([{ paso: COCTEL, hora: HORA, anterior: ACREDITACION }]);
    expect(marcasParaIr(bloques, reales, 0, AHORA)).toEqual([]);
  });

  it("volver atrás quita las marcas de después, de la última hacia atrás (también la del fin)", () => {
    const reales = { [ACREDITACION]: "a", [COCTEL]: "b", [ACOMODACION]: "c", [BAILE]: "d", [ID_FIN]: "e" };
    expect(marcasParaIr(bloques, reales, 1, AHORA)).toEqual([
      { paso: ID_FIN, hora: null, anterior: null },
      { paso: BAILE, hora: null, anterior: null },
      { paso: ACOMODACION, hora: null, anterior: null },
    ]);
  });

  it("un tiempo que no existe, nada", () => {
    expect(marcasParaIr(bloques, {}, 9, AHORA)).toEqual([]);
    expect(marcasParaIr(bloques, {}, -1, AHORA)).toEqual([]);
  });

  it("la hora real de cada tiempo, a la hora del evento", () => {
    const reales = { [COCTEL]: "2026-12-11T20:14:00Z" };
    expect(horaDeTiempo(bloques, reales, 1)).toBe("20:14");
    expect(horaDeTiempo(bloques, reales, 0)).toBe("");
  });

  it("marcar en Tiempo real manda lo mismo que el mando; el fin, nada", () => {
    const AHORA = 1_000_000;
    const [accion, valor, extra] = ordenAlMarcar(evento, COCTEL, AHORA);
    expect(accion).toBe("momento");
    expect(valor).toMatchObject({ tipo: "tiempo", clave: "1", indice: 1, desde: new Date(AHORA).toISOString() });
    expect(extra).toEqual({ a: AHORA + MARGEN_ARRANQUE });
    expect(ordenAlMarcar(evento, ID_FIN, AHORA)).toBeNull();
    expect(ordenAlMarcar(evento, "paso:otro", AHORA)).toBeNull();
  });

  // Él: «el mando ya es tiempo real, son lo mismo». Desmarcar en Tiempo real
  // = volver atrás en el mando.
  it("quitar la última marca vuelve las pantallas al tiempo que queda, desde su hora real; sin ninguno, el Piloto", () => {
    const AHORA = Date.parse("2026-12-11T21:00:00Z");
    const reales = { [ACREDITACION]: "2026-12-11T19:58:00Z", [COCTEL]: "2026-12-11T20:14:00Z", [ID_FIN]: "2026-12-11T23:59:00Z" };
    const delDia = { ...evento, modoPruebasActivo: true, cronogramaReales: reales };
    const [accion, valor, extra] = ordenAlDesmarcar(delDia, COCTEL, AHORA);
    expect(accion).toBe("momento");
    expect(valor).toMatchObject({ tipo: "tiempo", clave: "0", indice: 0, desde: "2026-12-11T19:58:00Z" });
    expect(extra).toEqual({ a: AHORA + MARGEN_ARRANQUE });
    expect(ordenAlDesmarcar({ ...delDia, cronogramaReales: { [ACREDITACION]: reales[ACREDITACION] } }, ACREDITACION, AHORA)[1]).toMatchObject({ tipo: "piloto", clave: "logo" });
    // El fin: las pantallas siguen en el último tiempo.
    expect(ordenAlDesmarcar(delDia, ID_FIN, AHORA)).toBeNull();
  });

  it("desde cuándo se está en un tiempo: su hora real si está marcado (el día del evento o en Modo Pruebas); si no, ahora", () => {
    const AHORA = Date.parse("2026-12-11T21:00:00Z");
    const reales = { [ACREDITACION]: "2026-12-11T19:58:00Z" };
    expect(desdeDeTiempo({ ...evento, modoPruebasActivo: true, cronogramaReales: reales }, 0, AHORA)).toBe("2026-12-11T19:58:00Z");
    expect(desdeDeTiempo({ ...evento, modoPruebasActivo: true, cronogramaReales: reales }, 1, AHORA)).toBe(new Date(AHORA).toISOString());
    // Las de otro evento, pasado: no cuentan.
    expect(desdeDeTiempo({ ...evento, fecha: "2026-11-13", cronogramaReales: reales }, 0, AHORA)).toBe(new Date(AHORA).toISOString());
  });
});

describe("lo que enseña el mando", () => {
  const tiempo = { clave: "1", rotulo: "2 · Cóctel", indice: 1, desde: "2026-12-11T20:14:00Z" };
  const pantallas = {
    a: { numero: 1, tiempo, momento: { tipo: "sorpresa", clave: "karaoke" }, poniendo: "karaoke", muestra: "video", puedeSonar: true, suena: "video", hayPista: {} },
    b: { numero: 2, tiempo, momento: { tipo: "sorpresa", clave: "karaoke" }, poniendo: "karaoke", muestra: "video" },
    c: { numero: 4, tiempo, momento: { tipo: "sorpresa", clave: "karaoke" }, poniendo: "logo", muestra: "mesas" },
  };

  it("dónde se está, qué hay encima y qué enseña cada una", () => {
    const r = resumenMando(pantallas, piezas, 1);
    expect(r.tiempo).toEqual(tiempo);
    expect(r.momento).toEqual({ tipo: "sorpresa", clave: "karaoke" });
    expect(r.cajas.map((c) => c.texto)).toEqual(["Karaoke", "Karaoke", "Sin abrir", "Mesas"]);
    expect(r.cajas.map((c) => c.principal)).toEqual([true, false, false, false]);
    expect(resumenMando({}, piezas, 1)).toMatchObject({ tiempo: null, momento: null, principal: null });
  });

  it("qué suena, en una línea", () => {
    const r = resumenMando(pantallas, piezas, 1);
    expect(textoSuena(r, piezas, 1)).toBe("Suena la 1: el sonido de «Karaoke».");
    const conPista = resumenMando({ a: { ...pantallas.a, momento: { tipo: "tiempo", clave: "0" }, suena: "pista", hayPista: { 0: true } } }, piezas, 1);
    expect(textoSuena(conPista, piezas, 1)).toBe("Suena la 1: la pista de «1 · Acreditación», en bucle.");
    const sinPista = resumenMando({ a: { ...pantallas.a, momento: { tipo: "tiempo", clave: "0" }, suena: "pista" } }, piezas, 1);
    expect(textoSuena(sinPista, piezas, 1)).toBe("A la 1 le falta la pista de «1 · Acreditación»: no suena nada.");
    // Con «Sigue igual», de quién es la música; con el DJ, que la app calla.
    const sigue = resumenMando({ a: { ...pantallas.a, momento: { tipo: "sorpresa", clave: "karaoke", pistaDe: "0" }, suena: "pista", hayPista: { 0: true } } }, piezas, 1);
    expect(textoSuena(sigue, piezas, 1)).toBe("Suena la 1: la pista de «1 · Acreditación», en bucle.");
    const dj = resumenMando({ a: { ...pantallas.a, tiempo: { clave: "3", rotulo: "4 · Baile", indice: 3 }, momento: { tipo: "piloto", clave: "logo" }, suena: null } }, piezas, 1);
    expect(textoSuena(dj, piezas, 1)).toBe("Suena el DJ: la app calla.");
    expect(textoSuena(resumenMando({ a: { ...pantallas.a, puedeSonar: false } }, piezas, 1), piezas, 1)).toContain("aún no puede sonar");
    expect(textoSuena(resumenMando({}, piezas, 2), piezas, 2)).toBe("La pantalla principal (la 2) no está abierta: no suena nada.");
  });

  it("lo que le falta a cada pieza, en las pantallas abiertas", () => {
    const abiertas = {
      a: { numero: 1, hay: { logo: true }, hayPista: { 1: true } },
      b: { numero: 2, hay: { logo: true, 1: true } },
      c: { numero: 4, hay: {} },
    };
    // El Cóctel: vídeo en la 1 y la 2 (a la 1 le falta); en la 4, mesas
    // (debajo no se ve el Piloto: no hace falta).
    expect(faltasDePieza(piezas.tiempos[1], abiertas)).toEqual([1]);
    // La Acreditación: pista en la 1 (falta) y marcador; en las demás, el
    // Piloto (a la 4 le falta).
    expect(faltasDePieza(piezas.tiempos[0], abiertas)).toEqual([1, 4]);
    // El Piloto: el Logo en todas (falta en la 4) y su pista en la 1.
    expect(faltasDePieza(piezas.piloto, abiertas)).toEqual([1, 4]);
    expect(textoFaltaEn([1])).toBe("Falta en la 1");
    expect(textoFaltaEn([1, 3, 4])).toBe("Falta en la 1, 3 y 4");
  });
});

// v126.2: quien lleva solo algunos botones no mueve la noche sin querer.
describe("preguntar antes de mover la noche más de un paso", () => {
  const [T0, T1, T2, T3] = piezas.tiempos;
  const pregunta = (pieza, va) => preguntaAlTocar(pieza, piezas.tiempos, va);

  it("en el que se está, el siguiente o una sorpresa: nada que preguntar", () => {
    expect([pregunta(T0, -1), pregunta(T1, 0), pregunta(T1, 1), pregunta(piezas.sorpresas[0], 3)]).toEqual([null, null, null, null]);
  });

  it("volver atrás, o saltarse alguno: dice qué pasa", () => {
    expect(pregunta(T2, 3)).toEqual({ titulo: "¿Volver a «3 · Acomodación»?", texto: "Ahora va «4 · Baile». Todas las pantallas vuelven atrás, y se quitan las horas reales de después." });
    expect(pregunta(T2, 0)).toEqual({ titulo: "¿Pasar ya a «3 · Acomodación»?", texto: "Ahora va «1 · Acreditación». Se salta «2 · Cóctel»." });
    expect(pregunta(T3, -1).texto).toBe("Todavía no ha empezado ninguno. Se saltan «1 · Acreditación», «2 · Cóctel» y «3 · Acomodación».");
  });

  it("dónde va la noche: lo que dicen las pantallas o, si callan, lo marcado en Tiempo real", () => {
    const marcado = { ...evento, modoPruebasActivo: true, cronogramaReales: { [ACREDITACION]: "2026-12-11T19:00:00Z", [COCTEL]: "2026-12-11T19:20:00Z" } };
    expect(indiceDeAhora(marcado, { indice: 3 })).toBe(3);
    expect(indiceDeAhora(marcado, { indice: 0 })).toBe(0);
    expect(indiceDeAhora(marcado, null)).toBe(1);
    expect(indiceDeAhora({ ...marcado, modoPruebasActivo: false }, null)).toBe(-1);
    expect(indiceDeAhora(null, null)).toBe(-1);
  });
});
