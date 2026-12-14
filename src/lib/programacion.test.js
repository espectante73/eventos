import { describe, it, expect } from "vitest";
import {
  tiemposDe,
  cambiarTiempo,
  sorpresasDe,
  pilotoDe,
  cambiarBoton,
  moverSorpresa,
  ordenarSorpresas,
  anadirSorpresa,
  resumen,
  pideVideo,
  pideMezcla,
} from "./programacion";
import { botonesVideo } from "./botonesVideo";

const BLOQUES = [
  { texto: "Acreditación", duracionMin: 30 },
  { texto: "Cóctel", duracionMin: 30 },
  { texto: "Acomodación", duracionMin: 15 },
  { texto: "Postre", duracionMin: 15 },
];

describe("los tiempos: los pasos del Cronograma", () => {
  it("con su número y su nombre (él: «1 · Acreditación»), y lo que sale por defecto", () => {
    const t = tiemposDe({ cronogramaBloques: BLOQUES });
    expect(t.map((x) => x.rotulo)).toEqual(["1 · Acreditación", "2 · Cóctel", "3 · Acomodación", "4 · Postre"]);
    // El marcador en una pantalla; las mesas en la Acomodación; los demás,
    // el Piloto automático. Todos con su mezcla.
    expect(t.map((x) => [x.imagen, x.pantallas])).toEqual([
      ["marcador", [1]],
      ["piloto", [1, 2, 3, 4]],
      ["mesas", [1, 2, 3, 4]],
      ["piloto", [1, 2, 3, 4]],
    ]);
    expect(t.every((x) => x.audio === "mezcla")).toBe(true);
    // La clave, su posición: la de la pista que Audio ya tenía guardada.
    expect(t.map((x) => x.clave)).toEqual(["0", "1", "2", "3"]);
  });

  it("sin Cronograma, ninguno; un paso sin nombre, «Tiempo N»", () => {
    expect(tiemposDe({})).toEqual([]);
    expect(tiemposDe({ cronogramaBloques: [{ texto: "  " }] })[0].rotulo).toBe("1 · Tiempo 1");
  });

  it("al guardar uno, TODOS se quedan con su clave: un paso nuevo no se lleva la mezcla de otro", () => {
    const { bloques, aviso } = cambiarTiempo(BLOQUES, 1, { imagen: "video" });
    expect(aviso).toBe("");
    expect(bloques.map((b) => b.programa.clave)).toEqual(["0", "1", "2", "3"]);
    expect(bloques[1].programa).toEqual({ clave: "1", imagen: "video", pantallas: [1, 2, 3, 4], audio: "mezcla" });
    // El resto de cada paso, intacto.
    expect(bloques[1].texto).toBe("Cóctel");
    expect(bloques[1].duracionMin).toBe(30);
    // Un paso nuevo al principio: los demás siguen con la suya y el nuevo
    // no repite ninguna.
    const conNuevo = [{ texto: "Bienvenida", duracionMin: 10 }, ...bloques];
    const claves = tiemposDe({ cronogramaBloques: conNuevo }).map((x) => x.clave);
    expect(claves.slice(1)).toEqual(["0", "1", "2", "3"]);
    expect(new Set(claves).size).toBe(5);
  });

  it("renombrar o mover un paso en el Cronograma no pierde su programación", () => {
    const { bloques } = cambiarTiempo(BLOQUES, 3, { audio: "ninguno" });
    const renombrado = bloques.map((b, i) => (i === 3 ? { ...b, texto: "Tarta" } : b));
    const movido = [renombrado[3], ...renombrado.slice(0, 3)];
    const t = tiemposDe({ cronogramaBloques: movido });
    expect(t[0]).toMatchObject({ rotulo: "1 · Tarta", clave: "3", audio: "ninguno" });
  });

  it("sin pantallas, no se cambia y dice por qué", () => {
    const r = cambiarTiempo(BLOQUES, 1, { pantallas: [] });
    expect(r.bloques).toBe(BLOQUES);
    expect(r.aviso).toBe("Elige al menos una pantalla: sin ninguna, no se vería en ningún sitio.");
  });

  it("«Del vídeo» solo con un vídeo: elegirlo con otra imagen no se hace; cambiar la imagen lo pasa a la mezcla y lo cuenta", () => {
    const r = cambiarTiempo(BLOQUES, 2, { audio: "video" });
    expect(r.bloques).toBe(BLOQUES);
    expect(r.aviso).toBe("«Del vídeo» solo vale con un vídeo: «Mesas» no trae sonido.");
    const conVideo = cambiarTiempo(cambiarTiempo(BLOQUES, 1, { imagen: "video" }).bloques, 1, { audio: "video" }).bloques;
    expect(conVideo[1].programa.audio).toBe("video");
    const a = cambiarTiempo(conVideo, 1, { imagen: "piloto" });
    expect(a.bloques[1].programa).toMatchObject({ imagen: "piloto", audio: "mezcla" });
    expect(a.aviso).toBe("El audio pasa a «Solo audio»: «Piloto» no trae sonido.");
  });

  it("lo que no es una opción no se guarda", () => {
    expect(cambiarTiempo(BLOQUES, 0, { imagen: "otra" }).bloques).toBe(BLOQUES);
    expect(cambiarTiempo(BLOQUES, 0, { audio: "otro" }).bloques).toBe(BLOQUES);
    expect(cambiarTiempo(BLOQUES, 9, { audio: "ninguno" }).bloques).toBe(BLOQUES);
    expect(cambiarTiempo(BLOQUES, 0, { pantallas: [7, 2] }).bloques[0].programa.pantallas).toEqual([2]);
  });
});

describe("las sorpresas y el Piloto automático", () => {
  const LISTA = [
    { clave: "logo", titulo: "Logo" },
    { clave: "fotos1", titulo: "Fotos 1" },
    { clave: "mesas", titulo: "Acomodación" },
    { clave: "karaoke", titulo: "Karaoke" },
    { clave: "marcador", titulo: "Marcador" },
  ];
  const evento = { botonesVideo: LISTA };

  it("las sorpresas son los vídeos sueltos, con el sonido del vídeo por defecto; el Piloto, el Logo", () => {
    expect(sorpresasDe(evento).map((s) => [s.rotulo, s.audio, s.pantallas])).toEqual([
      ["Fotos 1", "video", [1, 2, 3, 4]],
      ["Karaoke", "video", [1, 2, 3, 4]],
    ]);
    expect(pilotoDe(evento)).toMatchObject({ rotulo: "Piloto automático", titulo: "Logo", audio: "mezcla", pantallas: [1, 2, 3, 4] });
  });

  it("cambiar una sorpresa guarda sus pantallas y su audio en su botón, y botonesVideo no los pierde", () => {
    const { lista, aviso } = cambiarBoton(LISTA, "karaoke", { pantallas: [1, 3] });
    expect(aviso).toBe("");
    expect(lista[3]).toEqual({ clave: "karaoke", titulo: "Karaoke", pantallas: [1, 3], audio: "video" });
    expect(botonesVideo({ botonesVideo: lista })[3]).toEqual({ clave: "karaoke", titulo: "Karaoke", pantallas: [1, 3], audio: "video" });
    expect(sorpresasDe({ botonesVideo: lista })[1].pantallas).toEqual([1, 3]);
  });

  it("el Piloto: su audio sí (mezcla o ninguno); sus pantallas no, son todas", () => {
    expect(cambiarBoton(LISTA, "logo", { audio: "ninguno" }).lista[0]).toEqual({ clave: "logo", titulo: "Logo", audio: "ninguno" });
    expect(cambiarBoton(LISTA, "logo", { audio: "video" }).lista).toBe(LISTA);
    expect(cambiarBoton(LISTA, "logo", { pantallas: [1] }).lista).toBe(LISTA);
    expect(cambiarBoton(LISTA, "mesas", { audio: "ninguno" }).lista).toBe(LISTA);
  });

  it("una sorpresa nueva: al final, «Sorpresa N» con el primer número libre", () => {
    const r = anadirSorpresa(LISTA);
    expect(r.lista.at(-1)).toEqual({ clave: r.clave, titulo: "Sorpresa 3" });
    const otra = anadirSorpresa([...LISTA, { clave: "x", titulo: "Sorpresa 3" }]);
    expect(otra.lista.at(-1).titulo).toBe("Sorpresa 4");
  });

  it("mover y arrastrar una sorpresa: entre las sorpresas; los botones de la app, en su sitio", () => {
    expect(moverSorpresa(LISTA, "karaoke", -1).lista.map((b) => b.clave)).toEqual(["logo", "karaoke", "mesas", "fotos1", "marcador"]);
    expect(moverSorpresa(LISTA, "fotos1", -1).lista).toBe(LISTA);
    expect(ordenarSorpresas(LISTA, ["karaoke", "fotos1"]).lista.map((b) => b.clave)).toEqual(["logo", "karaoke", "mesas", "fotos1", "marcador"]);
  });
});

describe("la fila plegada y los archivos", () => {
  it("el resumen: qué se ve, dónde y qué suena", () => {
    const [acreditacion, coctel] = tiemposDe({ cronogramaBloques: BLOQUES });
    expect(resumen(acreditacion)).toBe("Marcador · 1 · Solo audio");
    expect(resumen(coctel)).toBe("Piloto · Todas · Solo audio");
    expect(resumen(pilotoDe({}))).toBe("Todas · Solo audio");
  });

  it("pide el vídeo solo si su imagen es un vídeo, y la mezcla solo si suena una", () => {
    const [acreditacion] = tiemposDe({ cronogramaBloques: BLOQUES });
    expect(pideVideo(acreditacion)).toBe(false);
    expect(pideMezcla(acreditacion)).toBe(true);
    expect(pideVideo(sorpresasDe({})[0])).toBe(true);
  });
});
