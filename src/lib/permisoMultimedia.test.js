// El permiso «Multimedia» (v126.2): todo el mando, o solo los tiempos y las
// sorpresas que el anfitrión marque.
import { describe, it, expect } from "vitest";
import { multimediaDe, ponerTodo, alternarPieza, etiquetasDePermisos, clavePieza } from "./permisoMultimedia";
import { piezasDelMando } from "./mandoTiempos";
import { PERMISOS } from "./permisos";

const evento = {
  cronogramaBloques: [{ texto: "Acreditación" }, { texto: "Cóctel" }, { texto: "Acomodación", programa: { clave: "sillas" } }, { texto: "Baile" }],
  botonesVideo: [
    { clave: "logo", titulo: "Logo" },
    { clave: "fotos1", titulo: "Fotos 1" },
    { clave: "karaoke", titulo: "Karaoke" },
  ],
};
const piezas = piezasDelMando(evento);
const [ACREDITACION, COCTEL, ACOMODACION, BAILE] = piezas.tiempos;
const [FOTOS, KARAOKE] = piezas.sorpresas;
const de = (...permisos) => multimediaDe({ colaborador: { permisos }, evento });
const rotulos = (lista) => lista.map((x) => x.rotulo);

describe("qué lleva cada uno", () => {
  it("el anfitrión y quien tiene Multimedia, todo el mando, también el fin de la noche", () => {
    for (const m of [multimediaDe({ esAnfitrion: true, evento }), de("multimedia")]) {
      expect(m).toMatchObject({ todo: true, alguno: true });
      expect(m.lleva(COCTEL) && m.lleva(KARAOKE) && m.lleva(piezas.piloto)).toBe(true);
      expect(m.pasos).toEqual(["paso:acreditacion", "paso:coctel", "paso:acomodacion", "paso:baile", "fin"]);
    }
  });

  it("el capitán, solo su tiempo: ni los demás, ni las sorpresas, ni el Piloto, ni el fin", () => {
    const m = de(clavePieza(ACOMODACION));
    expect(clavePieza(ACOMODACION)).toBe("multimedia:tiempo:sillas");
    expect(m).toMatchObject({ todo: false, alguno: true, sorpresas: [], pasos: ["paso:acomodacion"] });
    expect(rotulos(m.tiempos)).toEqual(["3 · Acomodación"]);
    expect([ACREDITACION, COCTEL, BAILE, FOTOS, KARAOKE, piezas.piloto, undefined, null].some((x) => m.lleva(x))).toBe(false);
  });

  it("solo una sorpresa: su botón, y no marca tiempos; quien lleva el último tiempo marca también el fin", () => {
    expect(de("multimedia:sorpresa:karaoke")).toMatchObject({ todo: false, alguno: true, tiempos: [], pasos: [] });
    expect(de(clavePieza(BAILE)).pasos).toEqual(["paso:baile", "fin"]);
  });

  it("sin permisos, o con un botón que ya no existe: nada", () => {
    for (const m of [de(), de("canciones_dj"), de("multimedia:sorpresa:quitada"), multimediaDe(), multimediaDe({ colaborador: { permisos: null }, evento })]) {
      expect(m).toMatchObject({ todo: false, alguno: false, pasos: [] });
    }
  });

  it("la clave manda: renombrar o mover el paso no cambia quién lo lleva", () => {
    const movido = { ...evento, cronogramaBloques: [{ texto: "A sus sitios", programa: { clave: "sillas" } }, { texto: "Cóctel", programa: { clave: "1" } }] };
    expect(rotulos(multimediaDe({ colaborador: { permisos: ["multimedia:tiempo:sillas"] }, evento: movido }).tiempos)).toEqual(["1 · A sus sitios"]);
  });
});

// Los tres que se juntaron en «Multimedia» (v126.2): el SQL pasó a todos al
// de ahora, y un «Deshacer» a una copia anterior los traería. Ya no abren
// nada: se vuelven a marcar.
it("los permisos de antes de la v126.2 ya no dan nada", () => {
  for (const p of ["llamar_mesas", "marcador_pantalla", "tiempos_reales"]) expect(de(p), p).toMatchObject({ todo: false, alguno: false, pasos: [] });
});

describe("darlo y quitarlo", () => {
  it("todo el mando: fuera los botones sueltos; al quitarlo, no queda ninguno por debajo", () => {
    expect(ponerTodo(["canciones_dj", clavePieza(COCTEL)], true)).toEqual(["canciones_dj", "multimedia"]);
    expect(ponerTodo(["canciones_dj", "multimedia", clavePieza(COCTEL)], false)).toEqual(["canciones_dj"]);
    expect(ponerTodo(null, true)).toEqual(["multimedia"]);
  });

  it("un botón: se da y se quita, y lo demás no se toca", () => {
    const con = alternarPieza(["canciones_dj"], evento, ACOMODACION);
    expect(con).toEqual(["canciones_dj", "multimedia:tiempo:sillas"]);
    expect(alternarPieza(con, evento, KARAOKE)).toEqual(["canciones_dj", "multimedia:tiempo:sillas", "multimedia:sorpresa:karaoke"]);
    expect(alternarPieza(con, evento, ACOMODACION)).toEqual(["canciones_dj"]);
  });

  it("un botón que ya no existe se va al tocar otro", () => {
    expect(alternarPieza([clavePieza(ACOMODACION), "multimedia:sorpresa:quitada"], evento, FOTOS)).toEqual(["multimedia:tiempo:sillas", "multimedia:sorpresa:fotos1"]);
  });
});

it("cómo se lee: los botones sueltos, en uno; en el orden de Permisos", () => {
  expect(etiquetasDePermisos(["canciones_dj", "multimedia"], evento)).toEqual(["Multimedia (todo el mando)", "Canciones para bailar (ver la lista del DJ)"]);
  expect(etiquetasDePermisos([clavePieza(ACOMODACION)], evento)).toEqual(["Multimedia (solo «3 · Acomodación»)"]);
  expect(etiquetasDePermisos(["canciones_dj", clavePieza(KARAOKE), clavePieza(ACOMODACION), clavePieza(COCTEL)], evento)[0]).toBe(
    "Multimedia (solo «2 · Cóctel», «3 · Acomodación» y «Karaoke»)"
  );
  expect(etiquetasDePermisos(["multimedia:sorpresa:quitada"], evento)).toEqual([]);
  expect(etiquetasDePermisos([PERMISOS.NOVEDADES_EDITAR, "viejo"], evento)).toEqual(["Editar el texto de Novedades", "viejo"]);
  expect(etiquetasDePermisos(undefined, evento)).toEqual([]);
});
