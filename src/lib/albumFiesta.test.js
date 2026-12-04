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
  destinatariosAlbum,
  pendientesAlbum,
  cupoDeHoy,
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

  it("una renombrada no se reconoce, y la repetida cuenta una", () => {
    const { reconocidas, desconocidos } = reconocerArchivosAlbum(FOTOS, [archivo("IMG_0001.jpg"), archivo(nombres[2]), archivo(nombres[2])]);
    expect(reconocidas.map((r) => r.foto.id)).toEqual(["c"]);
    expect(desconocidos).toEqual(["IMG_0001.jpg"]);
  });

  it("las que ya estaban y no vienen", () => {
    expect(fueraDelAlbum(FOTOS, [{ foto: FOTOS[0] }]).map((f) => f.id)).toEqual(["c"]);
    expect(fueraDelAlbum(FOTOS, [{ foto: FOTOS[2] }])).toEqual([]);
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
    expect(m.subidas).toEqual([rutaMini("a"), rutaMedio("a"), rutaMini("b"), rutaMedio("b")]);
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
    const t = textoAlbumPreparado({ total: 1, fallidas: 2, desconocidos: ["x.jpg"] });
    expect(t).toContain("El álbum tiene 1 foto.");
    expect(t).toContain("1 no se reconoce: tienen que llevar el nombre que les dio el ZIP");
    expect(t).toContain("2 no se pudieron subir: vuelve a arrastrarlas.");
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

  it("sale hasta el cupo; en Modo Pruebas, uno solo", async () => {
    const pendientes = ["a", "b", "c"].map((x) => ({ email: `${x}@x.es` }));
    const enviar = vi.fn(async (d) => d.email !== "b@x.es");
    const r = await enviarEmailsAlbum({ pendientes, cupo: 2, enviar });
    expect(enviar).toHaveBeenCalledTimes(2);
    expect(r).toEqual({ enviados: ["a@x.es"], fallidos: 1, quedan: 2 });
    const prueba = await enviarEmailsAlbum({ pendientes, cupo: 50, enviar: async () => true, modoPruebas: true });
    expect(prueba.enviados).toHaveLength(1);
    expect(prueba.quedan).toBe(3);
  });

  it("lo que se pregunta y lo que se cuenta", () => {
    expect(preguntaEmailAlbum({ pendientes: 40, cupo: 100 })).toBe("A 40 personas, cada una con su enlace.");
    expect(preguntaEmailAlbum({ pendientes: 113, cupo: 100 })).toContain("Hoy a 100 de 113");
    expect(preguntaEmailAlbum({ pendientes: 113, cupo: 100 })).toContain("A los 13 restantes");
    expect(preguntaEmailAlbum({ pendientes: 113, cupo: 100, modoPruebas: true })).toContain("uno solo, a tu email");
    expect(textoEmailAlbumEnviado({ enviados: 100, fallidos: 0, quedan: 13 })).toBe("Enviado a 100 personas.\nFaltan 13: pulsa «Enviar» otro día (100 al día).");
    expect(textoEmailAlbumEnviado({ enviados: 1, fallidos: 0, quedan: 0, modoPruebas: true })).toContain("te ha llegado");
  });

  it("el texto: el suyo o el de la app, con sus saltos de línea; el asunto con el evento", () => {
    expect(htmlAlbum({})).toBe(PLANTILLA_ALBUM.replace(/\n/g, "<br>\n"));
    expect(htmlAlbum({ plantillaAlbum: "Uno\nDos" })).toBe("Uno<br>\nDos");
    expect(asuntoAlbum({ nombre: "Las Bodas de todos" })).toBe("Álbum del evento — Las Bodas de todos");
    // Sin «yo» ni vosotros (1.5).
    expect(PLANTILLA_ALBUM).not.toMatch(/\b(os|vosotros|vuestro|yo)\b/i);
  });
});
