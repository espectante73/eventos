import { describe, it, expect } from "vitest";
import {
  tiemposDe,
  cambiarTiempo,
  sorpresasDe,
  pilotoDe,
  cambiarBoton,
  cambiarPrincipal,
  pantallaPrincipalDe,
  faltaSqlPrincipal,
  moverSorpresa,
  ordenarSorpresas,
  anadirSorpresa,
  resumen,
  suenaEn,
  textoImagen,
  pideVideo,
  pideMezcla,
  archivosDe,
  fijarClaves,
} from "./programacion";
import { botonesVideo } from "./botonesVideo";

const BLOQUES = [
  { texto: "Acreditación", duracionMin: 30 },
  { texto: "Cóctel", duracionMin: 30 },
  { texto: "Acomodación", duracionMin: 15 },
  { texto: "Postre", duracionMin: 15 },
];
const imagenes = (a, b, c, d) => ({ 1: a, 2: b, 3: c, 4: d });

describe("la pantalla principal (él: una para toda la noche, la que suena)", () => {
  it("la guardada, o la 1; sin la columna, falta el SQL", () => {
    expect(pantallaPrincipalDe({ pantallaPrincipal: 3 })).toBe(3);
    expect(pantallaPrincipalDe({ pantallaPrincipal: null })).toBe(1);
    expect(pantallaPrincipalDe({ pantallaPrincipal: 9 })).toBe(1);
    expect(faltaSqlPrincipal({})).toBe(true);
    expect(faltaSqlPrincipal({ pantallaPrincipal: null })).toBe(false);
  });

  it("solo suena la principal, y no con «DJ»", () => {
    const [t] = tiemposDe({ cronogramaBloques: BLOQUES, pantallaPrincipal: 2 });
    expect([1, 2, 3, 4].map((n) => suenaEn(t, n))).toEqual([false, true, false, false]);
    const callado = tiemposDe({ cronogramaBloques: cambiarTiempo(BLOQUES, 0, { audio: "ninguno" }).bloques })[0];
    expect(suenaEn(callado, 1)).toBe(false);
  });

  it("cambiarla avisa de dónde «Del vídeo» pasa a la pista (lo guardado no se toca)", () => {
    const conVideo = cambiarTiempo(cambiarTiempo(BLOQUES, 1, { pantalla: 1, imagen: "video" }).bloques, 1, { audio: "video" }).bloques;
    const evento = { cronogramaBloques: conVideo, botonesVideo: [{ clave: "fotos1", titulo: "Fotos 1", imagenes: imagenes("video", "sigue", "sigue", "sigue") }], pantallaPrincipal: 1 };
    const r = cambiarPrincipal(evento, 2);
    expect(r.cambios).toEqual({ pantallaPrincipal: 2 });
    expect(r.aviso).toBe("En «2 · Cóctel» y «Fotos 1» deja de sonar el vídeo: la pantalla 2 no lo enseña.");
    expect(tiemposDe({ ...evento, pantallaPrincipal: 2 })[1].audio).toBe("mezcla");
    // Si vuelve a la 1, vuelve «Del vídeo».
    expect(tiemposDe(evento)[1].audio).toBe("video");
    expect(cambiarPrincipal(evento, 1).cambios).toBeNull();
    expect(cambiarPrincipal(evento, 7).cambios).toBeNull();
  });
});

describe("los tiempos: los pasos del Cronograma", () => {
  it("con su número y su nombre (él: «1 · Acreditación»), y lo que se ve por defecto en cada pantalla", () => {
    const t = tiemposDe({ cronogramaBloques: BLOQUES });
    expect(t.map((x) => x.rotulo)).toEqual(["1 · Acreditación", "2 · Cóctel", "3 · Acomodación", "4 · Postre"]);
    // El marcador en la 1; las mesas en todas en la Acomodación; los demás,
    // el Piloto automático. Todos con su pista.
    expect(t.map((x) => x.imagenes)).toEqual([
      imagenes("marcador", "piloto", "piloto", "piloto"),
      imagenes("piloto", "piloto", "piloto", "piloto"),
      imagenes("mesas", "mesas", "mesas", "mesas"),
      imagenes("piloto", "piloto", "piloto", "piloto"),
    ]);
    expect(t.every((x) => x.audio === "mezcla")).toBe(true);
    // La clave, su posición: la de la pista que Audio ya tenía guardada.
    expect(t.map((x) => x.clave)).toEqual(["0", "1", "2", "3"]);
  });

  it("lee lo guardado en la v125 (una imagen y sus pantallas)", () => {
    const viejo = [{ texto: "Cóctel", programa: { clave: "1", imagen: "video", pantallas: [1, 3], audio: "video" } }];
    expect(tiemposDe({ cronogramaBloques: viejo })[0]).toMatchObject({ clave: "1", imagenes: imagenes("video", "piloto", "video", "piloto"), audio: "video" });
  });

  it("sin Cronograma, ninguno; un paso sin nombre, «Tiempo N»", () => {
    expect(tiemposDe({})).toEqual([]);
    expect(tiemposDe({ cronogramaBloques: [{ texto: "  " }] })[0].rotulo).toBe("1 · Tiempo 1");
  });

  it("se elige pantalla a pantalla; al guardar uno, TODOS se quedan con su clave", () => {
    const { bloques, aviso } = cambiarTiempo(BLOQUES, 1, { pantalla: 2, imagen: "video" });
    expect(aviso).toBe("");
    expect(bloques.map((b) => b.programa.clave)).toEqual(["0", "1", "2", "3"]);
    expect(bloques[1].programa).toEqual({ clave: "1", imagenes: imagenes("piloto", "video", "piloto", "piloto"), audio: "mezcla" });
    // Los demás, solo con su clave: lo de fábrica sigue siendo de fábrica.
    expect(bloques[0].programa).toEqual({ clave: "0" });
    // El resto de cada paso, intacto.
    expect(bloques[1]).toMatchObject({ texto: "Cóctel", duracionMin: 30 });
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
    expect(tiemposDe({ cronogramaBloques: movido })[0]).toMatchObject({ rotulo: "1 · Tarta", clave: "3", audio: "ninguno" });
  });

  it("«Del vídeo» solo si la principal enseña un vídeo: si no, no se hace; quitarle el vídeo pasa a la pista y lo cuenta", () => {
    const r = cambiarTiempo(BLOQUES, 2, { audio: "video" });
    expect(r.bloques).toBe(BLOQUES);
    expect(r.aviso).toBe("«Del vídeo» solo vale si la pantalla principal (la 1) enseña un vídeo.");
    // Un vídeo en la 2 no basta si la principal es la 1.
    const enLa2 = cambiarTiempo(BLOQUES, 1, { pantalla: 2, imagen: "video" }).bloques;
    expect(cambiarTiempo(enLa2, 1, { audio: "video" }).bloques).toBe(enLa2);
    expect(cambiarTiempo(enLa2, 1, { audio: "video" }, 2).bloques[1].programa.audio).toBe("video");
    // Con el vídeo en la principal, sí; y quitárselo pasa a la pista.
    const conVideo = cambiarTiempo(cambiarTiempo(BLOQUES, 1, { pantalla: 1, imagen: "video" }).bloques, 1, { audio: "video" }).bloques;
    expect(conVideo[1].programa.audio).toBe("video");
    // Cambiar otra pantalla no lo toca.
    expect(cambiarTiempo(conVideo, 1, { pantalla: 3, imagen: "mesas" }).bloques[1].programa.audio).toBe("video");
    const a = cambiarTiempo(conVideo, 1, { pantalla: 1, imagen: "piloto" });
    expect(a.bloques[1].programa).toMatchObject({ imagenes: imagenes("piloto", "piloto", "piloto", "piloto"), audio: "mezcla" });
    expect(a.aviso).toBe("El audio pasa a «Pista»: la pantalla principal (la 1) ya no enseña un vídeo.");
  });

  it("lo que no es una opción no se guarda", () => {
    expect(cambiarTiempo(BLOQUES, 0, { pantalla: 1, imagen: "otra" }).bloques).toBe(BLOQUES);
    expect(cambiarTiempo(BLOQUES, 0, { pantalla: 7, imagen: "video" }).bloques).toBe(BLOQUES);
    expect(cambiarTiempo(BLOQUES, 0, { audio: "otro" }).bloques).toBe(BLOQUES);
    expect(cambiarTiempo(BLOQUES, 9, { audio: "ninguno" }).bloques).toBe(BLOQUES);
  });
});

describe("las sorpresas y el Piloto automático", () => {
  const LISTA = [
    { clave: "logo", titulo: "Logo" },
    { clave: "fotos1", titulo: "Fotos 1" },
    { clave: "mesas", titulo: "Acomodación" },
    { clave: "karaoke", titulo: "Karaoke", pantallas: [1, 3] },
    { clave: "marcador", titulo: "Marcador" },
  ];
  const evento = { botonesVideo: LISTA };

  it("las sorpresas son los vídeos sueltos: en todas y con su sonido por defecto; lo de la v125, en sus pantallas", () => {
    expect(sorpresasDe(evento).map((s) => [s.rotulo, s.audio, s.imagenes])).toEqual([
      ["Fotos 1", "video", imagenes("video", "video", "video", "video")],
      ["Karaoke", "video", imagenes("video", "sigue", "video", "sigue")],
    ]);
    expect(pilotoDe(evento)).toMatchObject({ rotulo: "Piloto automático", titulo: "Logo", audio: "mezcla" });
  });

  it("cambiar una sorpresa guarda lo de cada pantalla y su audio en su botón, y botonesVideo no lo pierde", () => {
    const { lista, aviso } = cambiarBoton(LISTA, "karaoke", { pantalla: 2, imagen: "video" });
    expect(aviso).toBe("");
    const karaoke = { clave: "karaoke", titulo: "Karaoke", imagenes: imagenes("video", "video", "video", "sigue"), audio: "video" };
    expect(lista[3]).toEqual(karaoke);
    expect(botonesVideo({ botonesVideo: lista })[3]).toEqual(karaoke);
  });

  it("sin el vídeo en ninguna pantalla, no se cambia y dice por qué; sin él en la principal, sigue la música del tiempo (v125.9)", () => {
    let lista = LISTA;
    for (const n of [2, 3, 4]) lista = cambiarBoton(lista, "fotos1", { pantalla: n, imagen: "sigue" }).lista;
    const r = cambiarBoton(lista, "fotos1", { pantalla: 1, imagen: "sigue" });
    expect(r.lista).toBe(lista);
    expect(r.aviso).toBe("Al menos una pantalla tiene que enseñar el vídeo: si no, la sorpresa no se vería en ningún sitio.");
    const sinLa1 = cambiarBoton(LISTA, "fotos1", { pantalla: 1, imagen: "sigue" });
    expect(sinLa1.aviso).toBe("El audio pasa a «Sigue igual»: la pantalla principal (la 1) ya no enseña un vídeo.");
    expect(sorpresasDe({ botonesVideo: sinLa1.lista })[0].audio).toBe("sigue");
    expect(cambiarBoton(LISTA, "fotos1", { audio: "sigue" }).lista.find((b) => b.clave === "fotos1").audio).toBe("sigue");
  });

  it("el Piloto: su audio sí (pista o nada); lo que se ve no se elige", () => {
    expect(cambiarBoton(LISTA, "logo", { audio: "ninguno" }).lista[0]).toEqual({ clave: "logo", titulo: "Logo", audio: "ninguno" });
    expect(cambiarBoton(LISTA, "logo", { audio: "video" }).lista).toBe(LISTA);
    expect(cambiarBoton(LISTA, "logo", { pantalla: 1, imagen: "video" }).lista).toBe(LISTA);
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
  it("el resumen (boceto 3): qué se ve, dónde y qué suena", () => {
    const [acreditacion, coctel, acomodacion] = tiemposDe({ cronogramaBloques: BLOQUES });
    expect(resumen(acreditacion)).toBe("Marcador en la 1 · Pista");
    expect(resumen(coctel)).toBe("Piloto en todas · Pista");
    expect(resumen(acomodacion)).toBe("Mesas en todas · Pista");
    let b = cambiarTiempo(BLOQUES, 1, { pantalla: 1, imagen: "video" }).bloques;
    b = cambiarTiempo(b, 1, { pantalla: 2, imagen: "video" }).bloques;
    b = cambiarTiempo(b, 1, { pantalla: 4, imagen: "mesas" }).bloques;
    b = cambiarTiempo(b, 1, { audio: "video" }).bloques;
    expect(resumen(tiemposDe({ cronogramaBloques: b })[1])).toBe("Vídeo en las 1 y 2 · Mesas en la 4 · Del vídeo");
    expect(resumen(sorpresasDe({})[0])).toBe("Vídeo en todas · Del vídeo");
    expect(resumen(pilotoDe({}))).toBe("En todas · Pista");
  });

  it("lo que pone cada pantalla, y los archivos que pide", () => {
    const [acreditacion] = tiemposDe({ cronogramaBloques: BLOQUES });
    expect([1, 2].map((n) => textoImagen(acreditacion, n))).toEqual(["Marcador", "Piloto"]);
    expect(pideVideo(acreditacion)).toBe(false);
    expect(pideMezcla(acreditacion)).toBe(true);
    const karaoke = sorpresasDe({ botonesVideo: [{ clave: "k", titulo: "K", imagenes: imagenes("sigue", "video", "sigue", "sigue") }] })[0];
    expect(textoImagen(karaoke, 1)).toBe("Sigue igual");
    expect(pideVideo(karaoke)).toBe(true);
    // Sin el vídeo en la principal, sigue la música del tiempo: ni pista propia.
    expect(karaoke.audio).toBe("sigue");
    expect(pideMezcla(karaoke)).toBe(false);
  });
});

// v125.8 (él): los mismos archivos en todos los ordenadores.
describe("los archivos de la noche", () => {
  it("vídeos y pistas de los tiempos, las sorpresas, el Piloto y la cortinilla, en el orden del mando; sin mirar en qué pantalla salen", () => {
    const b1 = cambiarTiempo(BLOQUES, 1, { pantalla: 3, imagen: "video" }).bloques;
    const bloques = cambiarTiempo(b1, 0, { audio: "ninguno" }).bloques;
    const lista = archivosDe({ cronogramaBloques: bloques });
    expect(lista.slice(0, 4)).toEqual([
      { tipo: "video", clave: "1", nombre: "2 · Cóctel" },
      { tipo: "pista", clave: "1", nombre: "2 · Cóctel" },
      { tipo: "pista", clave: "2", nombre: "3 · Acomodación" },
      { tipo: "pista", clave: "3", nombre: "4 · Postre" },
    ]);
    expect(lista.slice(4).map((a) => [a.tipo, a.nombre])).toEqual([["video", "Fotos 1"], ["video", "Fotos 2"], ["video", "Logo"], ["pista", "Logo"], ["pista", "Cortinilla"]]);
    // Cambiar la principal no cambia lo que hay que cargar.
    expect(archivosDe({ cronogramaBloques: bloques, pantallaPrincipal: 2 })).toEqual(lista);
  });
});

// v126.2: los permisos por tiempo se guardan con su clave.
describe("fijarClaves", () => {
  it("cada paso con su clave, la misma que enseña el mando; si ya la tienen, la misma lista", () => {
    const bloques = [{ texto: "Cena" }, { texto: "Baile", programa: { clave: "0", audio: "ninguno" } }];
    const fijos = fijarClaves(bloques);
    expect(fijos.map((b) => b.programa.clave)).toEqual(tiemposDe({ cronogramaBloques: bloques }).map((t) => t.clave));
    expect(fijos[0]).toMatchObject({ texto: "Cena" });
    expect(fijos[1]).toBe(bloques[1]);
    expect(fijarClaves(fijos)).toBe(fijos);
    expect(fijarClaves(null)).toEqual([]);
  });
});
