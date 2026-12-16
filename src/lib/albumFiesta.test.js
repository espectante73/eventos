import { describe, it, expect, vi } from "vitest";
import {
  reconocerArchivosAlbum,
  fueraDelAlbum,
  prepararAlbum,
  textoAlbumPreparado,
  firmarRutasAlbum,
  leerAlbum,
  archivoFotoAlbum,
  guardarFotoAlbum,
  rutaMini,
  rutaMedio,
  rutaOriginal,
  claveArchivo,
  fotosTuyas,
  fotosDeInvitados,
  anadirTuyas,
  quitarDelAlbum,
  preguntaQuitar,
  vaConLasDeFamilia,
  albumDeRevision,
  elegirUna,
  prepararCopias,
  cajonAlbum,
  cuentaAlbum,
  esVideo,
  LIMITE_VIDEO,
  destinatariosAlbum,
  pendientesAlbum,
  cupoDeHoy,
  albumDeHoy,
  sinProgramar,
  repartirPorFamilias,
  filasCola,
  cuandoSale,
  textoProgramados,
  enviarEmailsAlbum,
  preguntaEmailAlbum,
  textoEmailAlbumEnviado,
  htmlAlbum,
  asuntoAlbum,
  PLANTILLA_ALBUM,
} from "./albumFiesta";
import { nombresDescargaFotosFiesta } from "./fotosFiesta";

const foto = (id, quien, hora, extra = {}) => ({ id, quien, creadaEn: `2026-12-11T${hora}:00Z`, ruta: `fiesta/${id}.jpg`, ...extra });
const FOTOS = [
  foto("a", "García, Ana", "22:47"),
  foto("b", "García, Ana", "22:47"),
  foto("c", "Pérez, Juan", "23:10", { deFamilia: true, elegida: true }),
];
const archivo = (name) => ({ name });

describe("reconocer las fotos arrastradas por el nombre del ZIP", () => {
  const nombres = nombresDescargaFotosFiesta(FOTOS).map((n) => n.nombre);

  it("cada archivo con el nombre que le dio el ZIP, también las del mismo minuto", () => {
    const { reconocidas, desconocidos } = reconocerArchivosAlbum(FOTOS, nombres.map(archivo));
    expect(reconocidas.map((r) => r.foto.id)).toEqual(["a", "b", "c"]);
    expect(desconocidos).toEqual([]);
  });

  it("las tildes del Mac (NFD) valen igual", () => {
    const { reconocidas } = reconocerArchivosAlbum(FOTOS, [archivo(nombres[0].normalize("NFD"))]);
    expect(reconocidas.map((r) => r.foto.id)).toEqual(["a"]);
  });

  it("la que no es del ZIP es tuya, y la repetida cuenta una", () => {
    const { reconocidas, tuyas, desconocidos } = reconocerArchivosAlbum(FOTOS, [archivo("IMG_0001.jpg"), archivo(nombres[2]), archivo(nombres[2])]);
    expect(reconocidas.map((r) => r.foto.id)).toEqual(["c"]);
    expect(tuyas.map((a) => a.name)).toEqual(["IMG_0001.jpg"]);
    expect(desconocidos).toEqual([]);
  });

  it("las que ya estaban y no vienen", () => {
    expect(fueraDelAlbum(FOTOS, [{ foto: FOTOS[0] }]).map((f) => f.id)).toEqual(["c"]);
    expect(fueraDelAlbum(FOTOS, [{ foto: FOTOS[2] }])).toEqual([]);
  });
});

// v127 (él): «fotos que añade el administrador», las que no son del ZIP.
describe("las tuyas: las que añade el anfitrión", () => {
  const suya = { id: "t", quien: "Anfitrión", familia: "(anfitrión)", creadaEn: "2026-12-15T10:00:00Z", ruta: rutaOriginal("t"), elegida: true, archivo: "IMG_1.jpg|600" };
  const todas = [...FOTOS, suya];

  it("ya añadida (mismo nombre y peso) no se repite; con el mismo nombre y otro peso, es otra", () => {
    const r = reconocerArchivosAlbum(todas, [
      { name: "IMG_1.jpg", size: 600 },
      { name: "IMG_1.jpg", size: 900 },
      { name: "IMG_1.jpg", size: 900 },
    ]);
    expect(r.tuyas.map(claveArchivo)).toEqual(["IMG_1.jpg|900"]);
    expect(r.repetidas).toBe(2);
  });

  it("un vídeo o una carpeta no son fotos; una HEIC sin tipo, sí", () => {
    const r = reconocerArchivosAlbum(todas, [{ name: "baile.mov", type: "video/quicktime" }, { name: "Carpeta", type: "", size: 96 }, { name: "IMG_2.HEIC", type: "", size: 5 }]);
    expect(r.desconocidos).toEqual(["baile.mov", "Carpeta"]);
    expect(r.tuyas.map((a) => a.name)).toEqual(["IMG_2.HEIC"]);
  });

  it("las del ZIP se siguen reconociendo aunque haya tuyas, y elegirlas no las saca", async () => {
    const nombre = nombresDescargaFotosFiesta(FOTOS)[0].nombre;
    expect(reconocerArchivosAlbum([suya, ...FOTOS], [archivo(nombre)]).reconocidas.map((r) => r.foto.id)).toEqual(["a"]);
    expect(fueraDelAlbum(todas, []).map((f) => f.id)).toEqual(["c"]);
    const borradas = [];
    const elegidas = [];
    await prepararAlbum({ fotos: todas, reconocidas: [{ foto: FOTOS[0] }], quitarOtras: true, subir: async () => {}, elegir: async (ids) => elegidas.push(ids), borrar: async (r) => borradas.push(...r), reducir: async () => ({}) });
    expect(elegidas).toEqual([["a"]]);
    expect(borradas).toEqual([rutaMini("c"), rutaMedio("c")]);
    expect(fotosTuyas(todas)).toEqual([suya]);
    expect(fotosDeInvitados(todas)).toEqual(FOTOS);
  });

  const montar = ({ fallaSubir = "", noAnota = "", noAbre = "", corta = 0 } = {}) => {
    const hecho = { subidas: [], anotadas: [], borradas: [], avance: [], de: [] };
    let n = 0;
    let cortes = corta;
    return {
      hecho,
      esperar: async () => {},
      nuevoId: () => `n${++n}`,
      reducir: async (a, lado) => {
        if (a.name === noAbre) throw new Error("no se lee");
        hecho.de.push(a.name || a.lado);
        return { size: 10, lado };
      },
      subir: async (ruta, blob) => {
        if (fallaSubir && ruta.startsWith(fallaSubir)) throw new Error("no");
        if (cortes-- > 0) throw new Error("se cortó");
        hecho.subidas.push([ruta, blob.lado]);
      },
      anotar: async (f) => {
        hecho.anotadas.push(f);
        return f.archivo !== noAnota;
      },
      borrar: async (rutas) => hecho.borradas.push(...rutas),
      alAvanzar: (hechas, de) => hecho.avance.push(`${hechas} de ${de}`),
    };
  };

  it("sube las tres copias, la apunta y va por el orden del nombre", async () => {
    const m = montar();
    const r = await anadirTuyas({ archivos: [{ name: "IMG_10.jpg", size: 2 }, { name: "IMG_9.jpg", size: 1 }], deFamilia: true, ...m });
    expect(m.hecho.subidas.slice(0, 3)).toEqual([["album/n1-original.jpg", 2560], ["album/n1-medio.jpg", 1600], ["album/n1-mini.jpg", 640]]);
    expect(m.hecho.anotadas).toEqual([{ id: "n1", archivo: "IMG_9.jpg|1", deFamilia: true }, { id: "n2", archivo: "IMG_10.jpg|2", deFamilia: true }]);
    expect(m.hecho.avance).toEqual(["1 de 2", "2 de 2"]);
    expect(r).toMatchObject({ anadidas: 2, fallidas: 0, ilegibles: [] });
  });

  it("si una copia no sube o la base no la apunta, se borra lo suyo y sigue con las demás", async () => {
    const tres = [{ name: "1.jpg", size: 1 }, { name: "2.jpg", size: 2 }, { name: "3.jpg", size: 3 }];
    const m = montar({ fallaSubir: "album/n1-medio", noAnota: "2.jpg|2" });
    const r = await anadirTuyas({ archivos: tres, deFamilia: false, ...m });
    expect(r).toMatchObject({ anadidas: 1, fallidas: 2, ilegibles: [] });
    expect(m.hecho.anotadas.map((a) => a.archivo)).toEqual(["2.jpg|2", "3.jpg|3"]);
    expect(m.hecho.borradas).toEqual(["n1", "n2"].flatMap((id) => [rutaOriginal(id), rutaMedio(id), rutaMini(id)]));
  });

  it("la foto grande se abre una sola vez: cada copia sale de la anterior", async () => {
    const m = montar();
    await anadirTuyas({ archivos: [{ name: "1.jpg", size: 1 }], deFamilia: false, ...m });
    expect(m.hecho.de).toEqual(["1.jpg", 2560, 1600]);
  });

  it("una subida que se corta se intenta otra vez", async () => {
    const m = montar({ corta: 2 });
    expect(await anadirTuyas({ archivos: [{ name: "1.jpg", size: 1 }], deFamilia: false, ...m })).toMatchObject({ anadidas: 1, fallidas: 0, ilegibles: [] });
    expect(m.hecho.subidas.length).toBe(3);
  });

  it("la que este navegador no abre se cuenta por su nombre y no sube nada", async () => {
    const m = montar({ noAbre: "IMG_2.HEIC" });
    const r = await anadirTuyas({ archivos: [{ name: "IMG_2.HEIC", size: 1 }], deFamilia: false, ...m });
    expect(r).toMatchObject({ anadidas: 0, fallidas: 0, ilegibles: ["IMG_2.HEIC"] });
    expect(m.hecho.subidas).toEqual([]);
  });

  // v128 (él): «dos vídeos de 30 segundos».
  it("un vídeo: va entero, con su portada en las copias pequeñas, y nunca es de familia", async () => {
    const m = montar();
    const baile = { name: "Baile.mp4", type: "video/mp4", size: 9 };
    const r = await anadirTuyas({ archivos: [baile, { name: "1.jpg", size: 1 }], deFamilia: true, fotograma: async (v) => ({ name: `portada de ${v.name}` }), ...m });
    expect(m.hecho.subidas.slice(3).map(([ruta]) => ruta)).toEqual(["album/n2.mp4", rutaMedio("n2"), rutaMini("n2")]);
    expect(m.hecho.de.slice(3)).toEqual(["portada de Baile.mp4", 1600]);
    expect(m.hecho.anotadas[1]).toEqual({ id: "n2", archivo: "Baile.mp4|9", deFamilia: false });
    expect(r).toEqual({ anadidas: 2, videos: 1, fallidas: 0, ilegibles: [], sinCajon: false });
  });

  it("un vídeo sin el SQL de la v128: se borra lo subido y se sabe por qué", async () => {
    const m = montar();
    const subir = async (ruta) => {
      if (ruta.endsWith(".mp4")) throw new Error("Bucket not found");
    };
    const r = await anadirTuyas({ archivos: [{ name: "Baile.mp4", size: 9 }], deFamilia: false, fotograma: async () => ({}), ...m, subir });
    expect(r).toMatchObject({ anadidas: 0, fallidas: 1, sinCajon: true });
    expect(m.hecho.borradas).toContain("album/n1.mp4");
    expect(textoAlbumPreparado({ total: 3, ...r })).toBe("El álbum tiene 3 fotos.\nFalta subir el SQL de la versión 128 para añadir vídeos.");
  });

  it("reconoce los MP4; los que pesan demasiado y los demás formatos, aparte", () => {
    const video = (name, size = 9) => ({ name, size, type: "video/mp4" });
    const r = reconocerArchivosAlbum([...FOTOS, { ...suya, archivo: "Cena.mp4|9" }], [video("Baile.mp4"), video("Cena.mp4"), video("Largo.mp4", LIMITE_VIDEO + 1), { name: "x.mov", size: 1, type: "video/quicktime" }]);
    expect(r.tuyas.map((a) => a.name)).toEqual(["Baile.mp4"]);
    expect([r.repetidas, r.grandes, r.desconocidos]).toEqual([1, ["Largo.mp4"], ["x.mov"]]);
    expect(textoAlbumPreparado({ total: 79, videos: 2, grandes: r.grandes })).toBe("El álbum tiene 77 fotos y 2 vídeos.\n1 vídeo pesa más de 12 MB: Largo.mp4. Hay que encogerlo antes.");
    expect([cuentaAlbum(0), cuentaAlbum(1), cuentaAlbum(0, 1)]).toEqual(["0 fotos", "1 foto", "1 vídeo"]);
  });

  it("los vídeos, en su cajón: subir, enlaces y borrar van cada uno al suyo", async () => {
    const llamadas = [];
    const supabase = {
      storage: {
        from: (cubo) => ({
          upload: async (ruta, _, o) => (llamadas.push([cubo, ruta, o.contentType]), {}),
          remove: async (rutas) => (llamadas.push([cubo, ...rutas]), {}),
          createSignedUrls: async (rutas) => (cubo === "roto" ? {} : { data: rutas.map((path) => ({ path, signedUrl: `${cubo}:${path}` })) }),
        }),
      },
    };
    const c = cajonAlbum(supabase);
    await c.subir("album/v.mp4", {});
    await c.subir(rutaMini("v"), {});
    await c.borrar(["album/v.mp4", rutaMini("v")]);
    expect(llamadas).toEqual([["videos-fiesta", "album/v.mp4", "video/mp4"], ["fotos-fiesta", rutaMini("v"), "image/jpeg"], ["fotos-fiesta", rutaMini("v")], ["videos-fiesta", "album/v.mp4"]]);
    expect(await c.enlaces(["album/v.mp4", rutaMini("v")], 60)).toEqual({ "album/v.mp4": "videos-fiesta:album/v.mp4", [rutaMini("v")]: `fotos-fiesta:${rutaMini("v")}` });
    const sinRed = cajonAlbum({ storage: { from: () => ({ createSignedUrls: async () => ({ data: null }) }) } });
    expect(await sinRed.enlaces([rutaMini("v")], 60)).toBeNull();
  });

  it("un vídeo en el álbum: marcado como tal, y sin su enlace no sale", () => {
    const v = { ...suya, id: "v", ruta: "album/v.mp4" };
    const enlaces = { [rutaMini("v")]: "MINI", [rutaMedio("v")]: "MEDIO" };
    expect(esVideo(v)).toBe(true);
    expect(albumDeRevision([v], enlaces).fotos).toEqual([]);
    expect(albumDeRevision([v], { ...enlaces, "album/v.mp4": "VIDEO" }).fotos).toEqual([{ id: "v", deFamilia: false, mini: "MINI", medio: "MEDIO", original: "VIDEO", video: true }]);
    expect(preguntaQuitar(v).titulo).toBe("¿Eliminar este vídeo?");
  });

  it("quitar: primero la base; si falla, los archivos no se tocan", async () => {
    const borradas = [];
    const borrar = async (r) => borradas.push(...r);
    expect((await quitarDelAlbum({ foto: suya, quitar: async () => false, borrar })).aviso).toMatch(/No se pudo quitar/);
    expect(borradas).toEqual([]);
    expect(await quitarDelAlbum({ foto: suya, quitar: async (id) => id === "t", borrar })).toEqual({ aviso: "" });
    expect(borradas).toEqual([rutaOriginal("t"), rutaMedio("t"), rutaMini("t")]);
  });

  it("quitar la de un invitado no borra ningún archivo, y la pregunta lo dice", async () => {
    const borradas = [];
    expect(await quitarDelAlbum({ foto: FOTOS[2], quitar: async () => true, borrar: async (r) => borradas.push(...r) })).toEqual({ aviso: "" });
    expect(borradas).toEqual([]);
    expect(preguntaQuitar(FOTOS[2]).texto).toContain("no se borra");
    expect(preguntaQuitar(FOTOS[2]).rotulo).toBeUndefined();
    expect(preguntaQuitar(suya).rotulo).toBe("Sí, eliminar");
  });

  // v127.3: el apartado, aparte de la marca del invitado. Con ella cambiaría
  // el nombre de la foto en el ZIP, y el ya descargado no se reconocería.
  it("revisar: manda el apartado del anfitrión, y el nombre del ZIP no cambia", () => {
    expect([{ deFamilia: true }, { deFamilia: true, albumFamilia: false }, { albumFamilia: true }, { deFamilia: false, albumFamilia: null }].map(vaConLasDeFamilia)).toEqual([true, false, true, false]);
    expect(nombresDescargaFotosFiesta([{ ...FOTOS[2], albumFamilia: false }])).toEqual(nombresDescargaFotosFiesta([FOTOS[2]]));
  });

  it("revisar: las elegidas, por su hora, con sus enlaces; la que no los tiene no sale", () => {
    const enlaces = Object.fromEntries(["c", "t"].flatMap((id) => [rutaMini(id), rutaMedio(id)]).map((r) => [r, `URL:${r}`]));
    const album = albumDeRevision([suya, ...FOTOS, { ...FOTOS[0], id: "z", elegida: true }], { ...enlaces, "fiesta/c.jpg": "URL:original" });
    expect(album.fotos.map((f) => [f.id, f.deFamilia, f.original])).toEqual([["c", true, "URL:original"], ["t", false, undefined]]);
  });

  // v127.4: la base marca la lista que recibe y desmarca las demás.
  it("elegir una: entra con las que ya estaban; las tuyas no van en la lista", async () => {
    const pedidas = [];
    const elegir = async (ids) => pedidas.push(ids);
    expect(await elegirUna({ id: "a", leer: async () => [suya, ...FOTOS], elegir })).toEqual({ aviso: "" });
    expect(pedidas).toEqual([["c", "a"]]);
  });

  it("elegir una: sin conexión, o si la eliminó quien la subió, el álbum no se toca", async () => {
    const elegir = vi.fn(async () => 1);
    expect((await elegirUna({ id: "a", leer: async () => [], elegir })).aviso).toMatch(/No se pudo añadir/);
    expect((await elegirUna({ id: "a", leer: async () => [FOTOS[2]], elegir })).aviso).toMatch(/la ha eliminado/);
    expect(elegir).not.toHaveBeenCalled();
    expect((await elegirUna({ id: "a", leer: async () => FOTOS, elegir: async () => null })).aviso).toMatch(/No se pudo/);
  });

  it("sin elegir: solo las de los invitados, la más nueva primero; sin sus dos copias, sin enlaces", () => {
    const enlaces = { [rutaMini("a")]: "MINI", [rutaMedio("a")]: "MEDIO", [rutaMini("b")]: "MINI" };
    const nueva = foto("n", "Ana", "23:59");
    const { sinElegir } = albumDeRevision([suya, { ...suya, id: "t2", elegida: false }, ...FOTOS, nueva], enlaces);
    expect(sinElegir[0]).toEqual({ id: "n" });
    expect(sinElegir.map((f) => f.id).sort()).toEqual(["a", "b", "n"]);
    expect(sinElegir.find((f) => f.id === "a")).toEqual({ id: "a", mini: "MINI", medio: "MEDIO" });
    expect(sinElegir.find((f) => f.id === "b")).toEqual({ id: "b" });
  });

  it("las copias de «Sin elegir»: de tres en tres, la que falla se cuenta y al cerrar se para", async () => {
    const fotos = [..."123456"].map((id) => foto(id, "Ana", "20:00"));
    const subidas = [];
    const tengo = [];
    let aLaVez = 0;
    let maximo = 0;
    const comun = {
      fotos,
      bajar: async (ruta) => {
        maximo = Math.max(maximo, ++aLaVez);
        await new Promise((r) => setTimeout(r, 2));
        aLaVez--;
        if (ruta === "fiesta/4.jpg") throw new Error("no");
        return {};
      },
      subir: async (ruta) => subidas.push(ruta),
      reducir: async (_, lado) => lado,
    };
    expect(await prepararCopias({ ...comun, alTener: (c) => tengo.push(c) })).toBe(1);
    expect(maximo).toBe(3);
    expect(tengo).toHaveLength(5);
    expect(tengo[0]).toEqual([[rutaMedio("1"), 1600], [rutaMini("1"), 640]]);
    expect(subidas).toHaveLength(10);
    const otras = [];
    await prepararCopias({ ...comun, sigue: () => false, alTener: (c) => otras.push(c) });
    expect(otras).toEqual([]);
    expect(fotos).toHaveLength(6);
  });
});

describe("preparar el álbum", () => {
  const montar = ({ fallaSubir = [], total = 2 } = {}) => {
    const subidas = [];
    const borradas = [];
    const elegidas = [];
    return {
      subidas,
      borradas,
      elegidas,
      subir: async (ruta) => {
        if (fallaSubir.some((id) => ruta.includes(`/${id}-`))) throw new Error("no");
        subidas.push(ruta);
      },
      elegir: async (ids) => {
        elegidas.push(ids);
        return total;
      },
      borrar: async (rutas) => borradas.push(...rutas),
      reducir: async (_a, lado) => ({ lado }),
    };
  };

  it("sube la mini y la mediana solo de las nuevas, y las de antes que no vienen salen", async () => {
    const m = montar({ total: 2 });
    const r = await prepararAlbum({ fotos: FOTOS, reconocidas: [{ foto: FOTOS[0] }, { foto: FOTOS[1] }], quitarOtras: true, ...m });
    expect(m.subidas).toEqual([rutaMedio("a"), rutaMini("a"), rutaMedio("b"), rutaMini("b")]);
    expect(m.elegidas).toEqual([["a", "b"]]);
    expect(m.borradas).toEqual([rutaMini("c"), rutaMedio("c")]);
    expect(r).toEqual({ total: 2, fallidas: 0, aviso: "" });
  });

  it("con «No», las de antes se quedan y no se borra nada", async () => {
    const m = montar({ total: 2 });
    await prepararAlbum({ fotos: FOTOS, reconocidas: [{ foto: FOTOS[0] }], quitarOtras: false, ...m });
    expect(m.elegidas).toEqual([["c", "a"]]);
    expect(m.borradas).toEqual([]);
  });

  it("la que no se pudo subir no entra; si la base falla, no se borra nada", async () => {
    const m = montar({ fallaSubir: ["b"], total: 1 });
    const r = await prepararAlbum({ fotos: FOTOS, reconocidas: [{ foto: FOTOS[0] }, { foto: FOTOS[1] }], quitarOtras: true, ...m });
    expect(m.elegidas).toEqual([["a"]]);
    expect(r.fallidas).toBe(1);
    const sinBase = montar({ total: null });
    const r2 = await prepararAlbum({ fotos: FOTOS, reconocidas: [{ foto: FOTOS[0] }], quitarOtras: true, ...sinBase });
    expect(r2.aviso).toMatch(/No se pudo guardar/);
    expect(sinBase.borradas).toEqual([]);
  });

  it("lo que se le cuenta al terminar", () => {
    expect(textoAlbumPreparado({ total: 52, fallidas: 0, desconocidos: [] })).toBe("El álbum tiene 52 fotos.");
    const t = textoAlbumPreparado({ total: 1, fallidas: 2, desconocidos: ["x.mov"], repetidas: 3, ilegibles: ["a.HEIC", "b.HEIC", "c.HEIC", "d.HEIC"] });
    expect(t).toContain("El álbum tiene 1 foto.");
    expect(t).toContain("3 ya estaban: no se repiten.");
    expect(t).toContain("1 no es una foto ni un vídeo MP4 y no se ha añadido: x.mov");
    expect(t).toContain("4 no se pudieron abrir: a.HEIC, b.HEIC, c.HEIC…. Si son del iPhone (HEIC)");
    expect(t).toContain("2 no se pudieron subir: vuelve a elegirlas; las que ya están no se repiten.");
  });
});

describe("el álbum en el tablón", () => {
  it("pide los enlaces con el pase en la cabecera; la que falla no sale", async () => {
    const pedir = vi.fn(async () => ({ ok: true, json: async () => [{ path: "album/a-mini.jpg", signedURL: "/object/sign/x?token=1" }, { path: "album/b-mini.jpg", error: "no" }] }));
    const enlaces = await firmarRutasAlbum("PASE", ["album/a-mini.jpg", "album/b-mini.jpg"], { url: "https://s.co", clave: "anon", pedir });
    expect(enlaces).toEqual({ "album/a-mini.jpg": "https://s.co/storage/v1/object/sign/x?token=1" });
    const [direccion, opciones] = pedir.mock.calls[0];
    expect(direccion).toBe("https://s.co/storage/v1/object/sign/fotos-fiesta");
    expect(opciones.headers["x-album"]).toBe("PASE");
    expect(JSON.parse(opciones.body).expiresIn).toBe(7200);
  });

  it("sin enlace personal no se pregunta; sin pase o sin fotos, nada", async () => {
    const rpc = vi.fn(async () => ({ data: null }));
    expect(await leerAlbum({ rpc }, { token: "t", clave: "", respuesta: "r" })).toBeNull();
    expect(rpc).not.toHaveBeenCalled();
    expect(await leerAlbum({ rpc }, { token: "t", clave: "k", respuesta: "r" })).toBeNull();
    expect(rpc).toHaveBeenCalledWith("tablon_album", { p_token: "t", p_clave: "k", p_respuesta: "r" });
  });

  it("cada foto con su mini, su mediana y su original; sin enlace, fuera", async () => {
    const rpc = async () => ({ data: { pase: "P", fotos: [{ id: "a", ruta: "fiesta/a.jpg", deFamilia: true }, { id: "b", ruta: "fiesta/b.jpg" }] } });
    const firmar = async (pase, rutas) => {
      expect(pase).toBe("P");
      return Object.fromEntries(rutas.filter((r) => !r.includes("/b")).map((r) => [r, `URL:${r}`]));
    };
    const album = await leerAlbum({ rpc }, { token: "t", clave: "k", respuesta: "r" }, firmar);
    expect(album.fotos).toEqual([{ id: "a", deFamilia: true, mini: "URL:album/a-mini.jpg", medio: "URL:album/a-medio.jpg", original: "URL:fiesta/a.jpg" }]);
  });

  it("el archivo descargado no lleva el nombre de nadie", () => {
    expect(archivoFotoAlbum({ nombre: "Las Bodas de todos" }, 12)).toBe("Las Bodas de todos - 12.jpg");
  });

  it("en el móvil, con su menú de compartir; si no, a Descargas", async () => {
    const pedir = async () => ({ ok: true, blob: async () => new Blob(["x"], { type: "image/jpeg" }) });
    const share = vi.fn(async () => {});
    const descargar = vi.fn();
    const movil = await guardarFotoAlbum("u", "f.jpg", { pedir, nav: { canShare: () => true, share }, tactil: true, descargar });
    expect(share).toHaveBeenCalled();
    expect(movil).toEqual({ aviso: "", enDescargas: false });
    const mac = await guardarFotoAlbum("u", "f.jpg", { pedir, nav: { canShare: () => true, share }, tactil: false, descargar });
    expect(descargar).toHaveBeenCalledWith("f.jpg", expect.any(Blob));
    expect(mac.enDescargas).toBe(true);
    const falla = await guardarFotoAlbum("u", "f.jpg", { pedir: async () => ({ ok: false }), descargar });
    expect(falla.aviso).toMatch(/No se pudo descargar/);
  });
});

// v111.1: el email del álbum, uno a cada persona con email y su enlace.
describe("el email del álbum", () => {
  const EVENTO = { nombre: "Las Bodas de todos", urlPublica: "https://nexuspoint.rsvp" };
  const ficha = (id, extra = {}) => ({ id, nombre: "Ana", apellido: `Apellido${id}`, confirmado: true, claveTablon: `k${id}`, email: `${id}@x.es`, ...extra });

  it("a quien tiene email y enlace personal; el de su cuenta de colaborador vale; dos con el mismo email, uno", () => {
    const invitados = [
      ficha("a"),
      ficha("b", { email: "" }),
      ficha("c", { email: "" }),
      ficha("d", { noAsiste: true }),
      ficha("e", { claveTablon: "" }),
      ficha("f", { email: "A@x.es " }),
    ];
    const lista = destinatariosAlbum(invitados, [{ invitadoId: "c", email: "colab@x.es" }], EVENTO, "TOKEN");
    expect(lista.map((d) => d.email)).toEqual(["a@x.es", "colab@x.es"]);
    expect(lista[0].enlace).toBe("https://nexuspoint.rsvp?tablon=TOKEN&yo=ka");
    expect(lista[0].nombre).toBe("Apellidoa, Ana");
    expect(destinatariosAlbum(invitados, [], EVENTO, null)).toEqual([]);
  });

  it("pendientes: sin ninguno del álbum, o con uno que no llegó; los recién salidos ya no", () => {
    const d = [{ email: "a@x.es" }, { email: "b@x.es" }, { email: "c@x.es" }, { email: "d@x.es" }];
    const avisos = [
      { tipo: "album", destinatario: "A@x.es", exito: true },
      { tipo: "album", destinatario: "b@x.es", exito: false },
      { tipo: "invitacion", destinatario: "c@x.es", exito: true },
    ];
    expect(pendientesAlbum(d, avisos).map((x) => x.email)).toEqual(["b@x.es", "c@x.es", "d@x.es"]);
    expect(pendientesAlbum(d, avisos, new Set(["d@x.es"])).map((x) => x.email)).toEqual(["b@x.es", "c@x.es"]);
  });

  it("caben hoy: 100 menos lo que salió hoy, de cualquier tipo", () => {
    const ahora = new Date("2026-12-14T10:00:00Z");
    const avisos = [...Array(30)].map(() => ({ creadoEn: "2026-12-14T08:00:00Z" })).concat([{ creadoEn: "2026-12-13T23:00:00Z" }]);
    expect(cupoDeHoy(avisos, ahora)).toBe(70);
    expect(cupoDeHoy([...Array(120)].map(() => ({ creadoEn: "2026-12-14T08:00:00Z" })), ahora)).toBe(0);
  });

  it("cada uno con su familia (la de la ficha; sin ella, su email)", () => {
    const invitados = [ficha("a", { grupoFamiliar: "García Pérez" }), ficha("b", { grupoFamiliar: "García Pérez" }), ficha("c", { apellido: "", grupoFamiliar: "" })];
    expect(destinatariosAlbum(invitados, [], EVENTO, "T").map((d) => d.familia)).toEqual(["garcía pérez", "garcía pérez", "c@x.es"]);
  });

  it("del álbum hoy: solo los del álbum de hoy", () => {
    const ahora = new Date("2026-12-14T10:00:00Z");
    const avisos = [
      { tipo: "album", creadoEn: "2026-12-14T09:00:00Z" },
      { tipo: "album", creadoEn: "2026-12-13T09:00:00Z" },
      { tipo: "invitacion", creadoEn: "2026-12-14T09:00:00Z" },
    ];
    expect(albumDeHoy(avisos, ahora)).toBe(1);
  });

  // Familias: «A» de 3, «B» de 2, «C» de 1… en el orden de la lista.
  const gente = (familias) => familias.flatMap(([f, n]) => [...Array(n)].map((_, i) => ({ email: `${f}${i}@x.es`, familia: f })));
  const tamanos = (tanda) => tanda.map((d) => d.familia).join("");

  it("reparto: nunca parte una familia; la que no cabe pasa entera al día siguiente", () => {
    const r = repartirPorFamilias(gente([["a", 3], ["b", 2], ["c", 1]]), 4, 4);
    expect(tamanos(r.hoy)).toBe("aaa");
    expect(r.despues.map(tamanos)).toEqual(["bbc"]);
  });

  it("reparto: hasta 60 al día; 113 en dos tandas con familias enteras", () => {
    const familias = [...Array(40)].map((_, i) => [`f${i}-`, (i % 4) + 1]); // 1, 2, 3, 4… = 100
    const lista = gente(familias).concat(gente([["z", 13]]).map((d, i) => ({ ...d, familia: `z${i}` })));
    expect(lista).toHaveLength(113);
    const r = repartirPorFamilias(lista, 60);
    const todas = [r.hoy, ...r.despues];
    expect(todas.every((t) => t.length <= 60)).toBe(true);
    expect(todas.flat()).toHaveLength(113);
    // Ninguna familia en dos tandas.
    const tandasDe = new Map();
    todas.forEach((t, i) => t.forEach((d) => tandasDe.set(d.familia, new Set([...(tandasDe.get(d.familia) || []), i]))));
    expect([...tandasDe.values()].every((tandas) => tandas.size === 1)).toBe(true);
    expect(r.despues).toHaveLength(1);
  });

  it("reparto: si hoy no cabe ninguno, todo desde mañana; una familia enorme va sola", () => {
    const r = repartirPorFamilias(gente([["a", 2], ["b", 5], ["c", 1]]), 0, 4);
    expect(r.hoy).toEqual([]);
    expect(r.despues.map(tamanos)).toEqual(["aa", "bbbbb", "c"]);
  });

  it("los que esperan tanda no se cuentan como pendientes; las filas de la lista de espera", () => {
    const p = [{ email: "a@x.es" }, { email: "b@x.es" }];
    expect(sinProgramar(p, [{ email: "A@x.es" }])).toEqual([{ email: "b@x.es" }]);
    expect(sinProgramar(p, null)).toEqual(p);
    const despues = [[{ email: "a@x.es", enlace: "https://e/a" }], [{ email: "b@x.es", enlace: "https://e/b" }]];
    expect(filasCola(despues)).toEqual([
      { email: "a@x.es", enlace: "https://e/a", tanda: 1 },
      { email: "b@x.es", enlace: "https://e/b", tanda: 2 },
    ]);
  });

  it("cuándo sale: mañana, el sábado… a las 10:00 de Canarias; pasada la hora, en la próxima", () => {
    const ahora = new Date("2026-12-14T18:00:00Z"); // lunes
    expect(cuandoSale("2026-12-15T10:00:00Z", ahora)).toBe("mañana a las 10:00");
    expect(cuandoSale("2026-12-19T10:00:00Z", ahora)).toBe("el sábado a las 10:00");
    expect(cuandoSale("2026-12-14T10:00:00Z", ahora)).toBe("en la próxima hora");
    expect(textoProgramados([{ enviarDesde: "2026-12-15T10:00:00Z" }, { enviarDesde: "2026-12-15T10:00:00Z" }], ahora)).toBe(
      "Programados 2: el siguiente, mañana a las 10:00."
    );
    expect(textoProgramados([], ahora)).toBe("");
  });

  it("sale la tanda de hoy; en Modo Pruebas, uno solo", async () => {
    const tanda = ["a", "b", "c"].map((x) => ({ email: `${x}@x.es` }));
    const enviar = vi.fn(async (d) => d.email !== "b@x.es");
    // Con una pausa entre uno y otro: el servicio admite 10 por segundo.
    const pausas = [];
    const r = await enviarEmailsAlbum({ tanda, enviar, pausar: async (ms) => pausas.push(ms) });
    expect(enviar).toHaveBeenCalledTimes(3);
    expect(pausas).toHaveLength(2);
    expect(1000 / pausas[0]).toBeLessThan(10);
    expect(r).toEqual({ enviados: ["a@x.es", "c@x.es"], fallidos: 1 });
    const prueba = await enviarEmailsAlbum({ tanda, enviar: async () => true, modoPruebas: true });
    expect(prueba.enviados).toHaveLength(1);
  });

  it("lo que se pregunta y lo que se cuenta", () => {
    expect(preguntaEmailAlbum({ hoy: 40, despues: [] })).toBe("Ahora, a 40 personas, cada una con su enlace.");
    expect(preguntaEmailAlbum({ hoy: 57, despues: [56] })).toBe(
      "Ahora, a 57 personas, cada una con su enlace.\nEl resto sale solo, a las 10:00: 56 mañana. Como mucho 60 al día, sin partir familias."
    );
    expect(preguntaEmailAlbum({ hoy: 0, despues: [58, 3] })).toContain("Salen solos, a las 10:00: 58 mañana, 3 pasado mañana.");
    expect(preguntaEmailAlbum({ hoy: 1, despues: [], modoPruebas: true })).toContain("uno solo, a tu email");
    expect(textoEmailAlbumEnviado({ enviados: 57, fallidos: 0, programados: 56 })).toBe(
      "Enviado a 57 personas.\nProgramados 56: salen solos, a las 10:00, en los días siguientes."
    );
    expect(textoEmailAlbumEnviado({ enviados: 1, fallidos: 0, modoPruebas: true })).toContain("te ha llegado");
  });

  it("el texto: el suyo o el de la app, con sus saltos de línea; el asunto con el evento", () => {
    expect(htmlAlbum({})).toBe(PLANTILLA_ALBUM.replace(/\n/g, "<br>\n"));
    expect(htmlAlbum({ plantillaAlbum: "Uno\nDos" })).toBe("Uno<br>\nDos");
    expect(asuntoAlbum({ nombre: "Las Bodas de todos" })).toBe("Álbum del evento — Las Bodas de todos");
    // Sin «yo» ni vosotros (1.5).
    expect(PLANTILLA_ALBUM).not.toMatch(/\b(os|vosotros|vuestro|yo)\b/i);
  });
});
