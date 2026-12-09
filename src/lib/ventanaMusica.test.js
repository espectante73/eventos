import { describe, it, expect, beforeEach } from "vitest";
import {
  esVistaPantalla,
  urlPantalla,
  abrirVentanaPantalla,
  NOMBRE_VENTANA_PANTALLA,
  despuesDe,
  parteRecordada,
  recordarParte,
  pedirParte,
  alPedirParte,
  esVistaMusica,
  abrirVentanaMusica,
  cogerCerrojoMusica,
  PAPEL_VACIO,
  alternarPapel,
  papelElegido,
  papelRecordado,
  recordarPapel,
  textoPapel,
  NOMBRE_VENTANA_MUSICA,
  pantallaAbiertaAqui,
  cogerCerrojoPantalla,
} from "./ventanaMusica";

const URL = "https://nexuspoint.rsvp/?musica=1";

// Una ventana de mentira: lo justo para saber si se recargó o solo se trajo al frente.
function ventanaFalsa(search) {
  const v = { location: { search, href: `https://nexuspoint.rsvp/${search}` }, enfocada: false };
  v.focus = () => (v.enfocada = true);
  return v;
}

describe("la página de Música (?musica)", () => {
  it("se reconoce por su dirección", () => {
    expect(esVistaMusica("?musica=1")).toBe(true);
    expect(esVistaMusica("?tablon=abc")).toBe(false);
    expect(esVistaMusica("")).toBe(false);
  });
});

describe("abrirVentanaMusica", () => {
  it("si ya está abierta, la trae al frente SIN recargarla (cortaría la música)", () => {
    const yaAbierta = ventanaFalsa("?musica=1");
    const hrefAntes = yaAbierta.location.href;
    expect(abrirVentanaMusica({ abrir: () => yaAbierta, url: URL })).toBe(true);
    expect(yaAbierta.location.href).toBe(hrefAntes);
    expect(yaAbierta.enfocada).toBe(true);
  });

  it("si es nueva (o una vieja de antes de v56), carga la de Música", () => {
    const nueva = ventanaFalsa("");
    abrirVentanaMusica({ abrir: () => nueva, url: URL });
    expect(nueva.location.href).toBe(URL);
  });

  it("la busca por su nombre, con su tamaño", () => {
    const llamadas = [];
    abrirVentanaMusica({ abrir: (...a) => (llamadas.push(a), ventanaFalsa("")), url: URL });
    expect(llamadas).toEqual([["", NOMBRE_VENTANA_MUSICA, "width=940,height=800"]]);
  });

  it("si el navegador la bloquea, devuelve false (y la app la abre dentro)", () => {
    expect(abrirVentanaMusica({ abrir: () => null, url: URL })).toBe(false);
  });
});

describe("una sola Música por aparato", () => {
  const cerrojosFalsos = (libre) => ({
    request: async (_nombre, _opciones, alObtener) => alObtener(libre ? {} : null),
  });

  it("la primera coge el cerrojo", async () => {
    let resultado;
    cogerCerrojoMusica((r) => (resultado = r), cerrojosFalsos(true));
    await Promise.resolve();
    expect(resultado).toBe(true);
  });

  it("la segunda no: ya hay otra abierta", async () => {
    let resultado;
    cogerCerrojoMusica((r) => (resultado = r), cerrojosFalsos(false));
    await Promise.resolve();
    expect(resultado).toBe(false);
  });

  it("un navegador sin cerrojos la deja pasar", () => {
    let resultado;
    cogerCerrojoMusica((r) => (resultado = r), undefined);
    expect(resultado).toBe(true);
  });
});

// v115.3 (él): el móvil y el iPad, siempre mando; el ordenador elige.
describe("qué hace el ordenador en Multimedia", () => {
  beforeEach(() => localStorage.clear());

  it("Audio y Vídeo van juntos; «Solo mando», solo", () => {
    let p = alternarPapel(PAPEL_VACIO, "audio");
    expect(p).toEqual({ audio: true, video: false, mando: false });
    p = alternarPapel(p, "video");
    expect(p).toEqual({ audio: true, video: true, mando: false });
    p = alternarPapel(p, "mando");
    expect(p).toEqual({ audio: false, video: false, mando: true });
    p = alternarPapel(p, "video");
    expect(p).toEqual({ audio: false, video: true, mando: false });
    expect(alternarPapel(p, "video")).toEqual(PAPEL_VACIO);
  });

  it("sin nada marcado no se puede seguir", () => {
    expect(papelElegido(PAPEL_VACIO)).toBe(false);
    expect(papelElegido({ ...PAPEL_VACIO, mando: true })).toBe(true);
  });

  it("lo de la última vez sale ya marcado; lo raro o vacío, sin marcar", () => {
    expect(papelRecordado()).toEqual(PAPEL_VACIO);
    recordarPapel({ audio: true, video: true, mando: false });
    expect(papelRecordado()).toEqual({ audio: true, video: true, mando: false });
    localStorage.setItem("multimedia-papel", "{roto");
    expect(papelRecordado()).toEqual(PAPEL_VACIO);
    expect(papelRecordado({ getItem: () => { throw new Error("privado"); } })).toEqual(PAPEL_VACIO);
  });

  it("la cabecera lo dice en corto", () => {
    expect(textoPapel({ audio: true, video: true })).toBe("Audio · Vídeo");
    expect(textoPapel({ video: true })).toBe("Vídeo");
    expect(textoPapel({ mando: true })).toBe("Mando");
    expect(textoPapel(null)).toBe("Mando");
  });
});

describe("la pantalla de la tele (?pantalla)", () => {
  it("se reconoce por su dirección", () => {
    expect(esVistaPantalla("?pantalla=1")).toBe(true);
    expect(esVistaPantalla("?pantalla")).toBe(true);
    expect(esVistaPantalla("?musica=1")).toBe(false);
  });

  it("su dirección no lleva número: no se confunde con el de la pantalla (v113.1)", () => {
    expect(urlPantalla({ origin: "https://nexuspoint.rsvp", pathname: "/" })).toBe("https://nexuspoint.rsvp/?pantalla");
  });

  it("si ya está abierta, la trae al frente sin recargarla", () => {
    const yaAbierta = ventanaFalsa("?pantalla=1");
    const hrefAntes = yaAbierta.location.href;
    const llamadas = [];
    abrirVentanaPantalla({ abrir: (...a) => (llamadas.push(a), yaAbierta), url: "https://nexuspoint.rsvp/?pantalla=1" });
    expect(yaAbierta.location.href).toBe(hrefAntes);
    expect(llamadas[0][1]).toBe(NOMBRE_VENTANA_PANTALLA);
  });

  // v120.1: «Abrir la pantalla» → «PANTALLA ABIERTA» mientras la de este
  // ordenador tiene su cerrojo.
  it("sabe si la pantalla de este ordenador está abierta, por su cerrojo", async () => {
    const con = (...nombres) => ({ query: async () => ({ held: nombres.map((name) => ({ name })), pending: [] }) });
    expect(await pantallaAbiertaAqui(con(NOMBRE_VENTANA_PANTALLA))).toBe(true);
    expect(await pantallaAbiertaAqui(con(NOMBRE_VENTANA_MUSICA))).toBe(false);
    expect(await pantallaAbiertaAqui(con())).toBe(false);
    expect(await pantallaAbiertaAqui({})).toBe(false);
    expect(await pantallaAbiertaAqui(undefined)).toBe(false);
  });

  // v120.2 (él: tras «Actualizar» con la pantalla abierta, «la pantalla
  // nueva aparece en negro y la anterior seguía reproduciendo»).
  describe("una pantalla por ordenador: la nueva releva a la anterior", () => {
    // Cerrojos de mentira: uno por nombre, con su cola.
    function cerrojosFalsos() {
      let dueño = null;
      const cola = [];
      const dar = (cb) => {
        dueño = cb;
        Promise.resolve(cb({ name: "x" })).then(() => {
          dueño = null;
          if (cola.length) dar(cola.shift());
        });
      };
      return {
        request: async (_n, opciones, cb) => {
          if (typeof opciones === "function") {
            if (dueño) cola.push(opciones);
            else dar(opciones);
            return;
          }
          if (dueño) return cb(null);
          dar(cb);
        },
      };
    }
    // El canal entre pestañas, de mentira: lo que una manda lo oyen las demás.
    function canalesFalsos() {
      const todos = [];
      return class {
        constructor() {
          todos.push(this);
        }
        postMessage(data) {
          for (const c of todos) if (c !== this) c.onmessage?.({ data });
        }
        close() {
          todos.splice(todos.indexOf(this), 1);
        }
      };
    }
    const esperar = () => new Promise((r) => setTimeout(r, 0));

    it("la primera se queda; la segunda la sustituye y la primera se entera", async () => {
      const cerrojos = cerrojosFalsos();
      const Canal = canalesFalsos();
      const primera = [];
      const segunda = [];
      const soltarPrimera = cogerCerrojoPantalla((e) => primera.push(e), { cerrojos, Canal });
      await esperar();
      expect(primera).toEqual(["libre"]);
      const soltarSegunda = cogerCerrojoPantalla((e) => segunda.push(e), { cerrojos, Canal });
      await esperar();
      await esperar();
      expect(primera).toEqual(["libre", "relevada"]);
      expect(segunda).toEqual(["esperando", "libre"]);
      soltarPrimera();
      soltarSegunda();
    });

    it("con una de antes que no sabe irse, espera y arranca al cerrarla", async () => {
      const cerrojos = cerrojosFalsos();
      const Canal = canalesFalsos();
      let cerrarVieja;
      cerrojos.request("pantalla-evento", {}, () => new Promise((r) => (cerrarVieja = r)));
      const nueva = [];
      cogerCerrojoPantalla((e) => nueva.push(e), { cerrojos, Canal });
      await esperar();
      expect(nueva).toEqual(["esperando"]);
      cerrarVieja();
      await esperar();
      await esperar();
      expect(nueva).toEqual(["esperando", "libre"]);
    });

    it("sin cerrojos (navegador antiguo), se deja pasar", () => {
      const estados = [];
      cogerCerrojoPantalla((e) => estados.push(e), { cerrojos: undefined });
      expect(estados).toEqual(["libre"]);
    });
  });

  it("el logo no termina nunca; las fotos, al terminar, vuelven al logo", () => {
    expect(despuesDe("logo")).toBe(null);
    expect(despuesDe("fotos1")).toBe("logo");
    expect(despuesDe("fotos2")).toBe("logo");
  });

  it("cada aparato recuerda su pestaña de Multimedia", () => {
    localStorage.clear();
    expect(parteRecordada()).toBe("audio");
    recordarParte("video");
    expect(parteRecordada()).toBe("video");
  });

  // v115.2: «Acreditación» abre Multimedia en Vídeo, donde está el «Marcador».
  it("pedir una pestaña: se recuerda y la oye Multimedia, en esta página o en otra", () => {
    localStorage.clear();
    const oidas = [];
    const soltar = alPedirParte((p) => oidas.push(p));
    pedirParte("video");
    expect(parteRecordada()).toBe("video");
    // La otra página se entera por el almacén, aunque repita la pestaña.
    window.dispatchEvent(new StorageEvent("storage", { key: "multimedia-parte-pedida", newValue: "video:123" }));
    window.dispatchEvent(new StorageEvent("storage", { key: "otra-cosa", newValue: "video:1" }));
    window.dispatchEvent(new StorageEvent("storage", { key: "multimedia-parte-pedida", newValue: "rara:1" }));
    expect(oidas).toEqual(["video", "video", "audio"]);
    soltar();
    pedirParte("audio");
    expect(oidas).toHaveLength(3);
  });
});
