// La pantalla de la tele (?pantalla), DIBUJADA. El canal del mando y el
// almacén de vídeos del navegador se simulan: aquí se comprueba qué se
// pone en pantalla y cuándo, no cómo se ve (para eso, su captura).
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act } from "react";
import { montar } from "../pruebas/dibujar";

// La red (v126.1): cuándo fue la última prueba de que la hay. null: siempre.
const red = { ultima: null, latidos: 0 };
let ordenes = null; // el onOrden que la pantalla le da al canal
let otraPantalla = null; // su onEstado: lo que cuentan las demás pantallas
const estados = [];
const enviadas = []; // las órdenes que manda la pantalla (v125.5: «finSorpresa»)
// El canal de la música (v125.7): en él se apunta la principal para el
// micrófono de emergencia.
let musica = null;
const estadosMusica = [];
vi.mock("../lib/useMandoMusica", () => ({
  CANAL_VIDEO: "video-evento",
  useMandoMusica: ({ onOrden, onEstado, onSenal, canal, rol }) => {
    if (canal !== "video-evento") {
      musica = { onOrden, onSenal, rol };
      return { enviarEstado: (e) => estadosMusica.push(e), enviarOrden: () => {}, enviarSenal: () => {}, aparato: "yo" };
    }
    ordenes = onOrden;
    otraPantalla = onEstado;
    return { enviarEstado: (e) => estados.push(e), enviarOrden: (...o) => enviadas.push(o), hayPantalla: false, aparato: "yo", ultimaRed: () => red.ultima ?? Date.now(), latir: () => (red.latidos += 1) };
  },
}));
let guardados = {};
// Las pistas (v125.5): solo suenan en la principal.
let pistasGuardadas = {};
// El micrófono, sin red: lo que importa es qué le da la pantalla.
let receptor = null;
vi.mock("../lib/useMicrofonoEvento", () => ({
  useMicroReceptor: (props) => {
    receptor = props;
    return { escuchando: false, alSenal: () => {} };
  },
}));
let almacenRoto = false;
vi.mock("../lib/almacenPistas", () => ({
  leerTodosLosVideos: async () => {
    if (almacenRoto) throw new Error("roto");
    return guardados;
  },
  leerTodasLasPistas: async () => pistasGuardadas,
}));

const { PaginaPantalla } = await import("./PaginaPantalla");
const { VERSION_APP } = await import("../constants");
const { piezasDelMando, momentoDe } = await import("../lib/mandoTiempos");

// Lo que manda el mando: tocar un tiempo, una sorpresa o el Piloto. Sin
// evento, las dos sorpresas de fábrica («Fotos 1» y «Fotos 2»).
const tocar = (valor, extra = {}) => act(async () => ordenes({ accion: "momento", valor, ...extra }));
const sorpresaDe = (clave) => {
  const evento = { botonesVideo: [{ clave: "logo", titulo: "Logo" }, { clave, titulo: clave }] };
  return momentoDe(piezasDelMando(evento).sorpresas[0], evento);
};
const FOTOS = sorpresaDe("fotos1");
const KARAOKE = sorpresaDe("karaoke");
const PILOTO = momentoDe(piezasDelMando({}).piloto, {});

beforeEach(() => {
  Object.defineProperty(navigator, "locks", { configurable: true, value: { request: async (_n, _o, alObtener) => alObtener({}) } });
  URL.createObjectURL = (blob) => `blob:${blob}`;
  URL.revokeObjectURL = () => {};
  estados.length = 0;
  estadosMusica.length = 0;
  musica = null;
  receptor = null;
  enviadas.length = 0;
  red.ultima = null;
  pistasGuardadas = {};
  almacenRoto = false;
  localStorage.clear();
});
// Una prueba que falla no llega a desmontar: sin esto, su pantalla seguiría
// oyendo y contando, y tiraría también las siguientes.
const abiertas = [];
afterEach(() => {
  while (abiertas.length) {
    const v = abiertas.pop();
    try {
      v.desmontar();
    } catch {
      // Ya desmontada.
    }
  }
  delete navigator.locks;
  vi.useRealTimers();
});

async function abrir(data) {
  let vista;
  await act(async () => {
    vista = montar(<PaginaPantalla data={data} />);
  });
  abiertas.push(vista);
  await act(async () => {}); // lee los vídeos
  return vista;
}
const videos = () => [...document.body.querySelectorAll("video")];
const visible = () => videos().find((v) => v.style.opacity === "1");

describe("la pantalla de la tele", () => {
  it("lleva su versión diminuta abajo a la izquierda, legible sobre el Logo blanco (v122.1-122.2)", async () => {
    guardados = {};
    const vista = await abrir();
    const version = document.body.querySelector("[data-version-pantalla]");
    expect(version.textContent).toBe(`v${VERSION_APP}`);
    // Hacia dentro (las teles recortan los bordes) y en su pastilla oscura:
    // en blanco a secas no se veía sobre el Logo blanco (v122.2).
    expect(version.style.left).toBe("3%");
    expect(version.style.bottom).toBe("3%");
    expect(version.style.background).not.toBe("");
    vista.desmontar();
  });

  it("sin el vídeo del logo, lo dice y no pone nada", async () => {
    guardados = {};
    const vista = await abrir();
    expect(document.body.textContent).toContain("Falta el vídeo del Piloto automático");
    expect(visible()).toBeUndefined();
    vista.desmontar();
  });

  // v115.4 (él): «al abrir la pantalla empieza el logo solo, no espera a
  // poner play».
  it("al abrir pone el logo QUIETO, en bucle y en silencio; el toque de «Pantalla completa» no lo arranca, el ▶ del mando sí", async () => {
    const llamadas = [];
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(function () {
      llamadas.push(["play", this]);
      return Promise.resolve();
    });
    const pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(function () {
      llamadas.push(["pause", this]);
    });
    try {
      guardados = { logo: { nombre: "logo.mp4", datos: "LOGO" } };
      const vista = await abrir();
      const logo = visible();
      expect(logo.getAttribute("src")).toBe("blob:LOGO");
      expect(logo.loop).toBe(true);
      expect(logo.muted).toBe(true);
      expect(llamadas.some(([q, el]) => q === "play" && el === logo)).toBe(false);
      expect(estados.at(-1)).toMatchObject({ poniendo: "logo", pausado: true });
      // El toque deja sonar (arranca y para), pero el Logo sigue quieto.
      await pulsar([...document.body.querySelectorAll("button")].find((b) => b.textContent === "Pantalla completa"));
      await act(async () => {});
      expect(llamadas.filter(([, el]) => el === logo).at(-1)[0]).toBe("pause");
      expect(estados.at(-1).pausado).toBe(true);
      // El ▶ del mando, sí.
      await act(async () => ordenes({ accion: "reanudar" }));
      expect(llamadas.filter(([, el]) => el === logo).at(-1)[0]).toBe("play");
      expect(estados.at(-1).pausado).toBe(false);
      vista.desmontar();
    } finally {
      play.mockRestore();
      pause.mockRestore();
    }
  });

  it("«Fotos 1» entra con un fundido, una sola vez, y al terminar vuelve solo al logo", async () => {
    guardados = { logo: { nombre: "logo.mp4", datos: "LOGO" }, fotos1: { nombre: "f1.mp4", datos: "F1" } };
    const vista = await abrir();
    await tocar(FOTOS);
    const fotos = visible();
    expect(fotos.getAttribute("src")).toBe("blob:F1");
    expect(fotos.loop).toBe(false);
    expect(fotos.style.transition).toContain("opacity");
    await act(async () => fotos.dispatchEvent(new Event("ended")));
    expect(visible().getAttribute("src")).toBe("blob:LOGO");
    vista.desmontar();
  });

  it("le cuenta al mando qué se ve y qué tiene cargado", async () => {
    guardados = { logo: { nombre: "logo.mp4", datos: "LOGO" } };
    const vista = await abrir();
    expect(estados.at(-1)).toEqual({
      aparato: "yo",
      version: VERSION_APP,
      numero: null,
      // El relevo (v125.8): ninguno.
      propio: null,
      puestoDesde: 0,
      callada: false,
      poniendo: "logo",
      hay: { logo: true },
      sonido: false,
      puedeSonar: false,
      pausado: true,
      posicion: 0,
      duracion: null,
      volumen: 80,
      silenciado: false,
      mesas: null,
      marcador: null,
      turno: 0,
      // El mando por tiempos (v125.5): aún nada; la principal, la 1.
      momento: null,
      tiempo: null,
      muestra: "piloto",
      principal: 1,
      suena: null,
      // Los vídeos que han fallado (v126.1): ninguno.
      rotos: [],
      hayPista: {},
      // La pista que suena aquí (v125.7): ninguna.
      pista: null,
    });
    vista.desmontar();
  });
});


// v113 (él): «con un solo mando, controlar varios Mac o PC… un vídeo en
// varias pantallas»; «por defecto sonido desactivado y la que quiera con
// sonido, que haya que elegirla expresamente… desde el mando».
const pulsar = async (el) => act(async () => el.dispatchEvent(new MouseEvent("click", { bubbles: true })));
const conFotos = { logo: { nombre: "logo.mp4", datos: "LOGO" }, fotos1: { nombre: "f1.mp4", datos: "F1" } };

describe("varias pantallas", () => {
  it("su número, guardado en este ordenador; se cambia tocando otro", async () => {
    guardados = conFotos;
    localStorage.setItem("pantalla-evento-numero", "2");
    const vista = await abrir();
    expect(document.body.querySelector("[data-numero-pantalla]").textContent).toBe("PANTALLA 2");
    expect(document.body.querySelector('[data-elegir-numero="2"]').getAttribute("aria-pressed")).toBe("true");
    await pulsar(document.body.querySelector('[data-elegir-numero="3"]'));
    expect(document.body.querySelector("[data-numero-pantalla]").textContent).toBe("PANTALLA 3");
    expect(localStorage.getItem("pantalla-evento-numero")).toBe("3");
    expect(estados.at(-1).numero).toBe(3);
    vista.desmontar();
  });

  it("la primera vez, tras oír a las demás, el primero libre", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"] });
    guardados = conFotos;
    const vista = await abrir();
    expect(document.body.querySelector("[data-numero-pantalla]").textContent).toBe("PANTALLA");
    await act(async () => otraPantalla({ aparato: "otra", numero: 1 }));
    await act(async () => vi.advanceTimersByTime(4000));
    expect(document.body.querySelector("[data-numero-pantalla]").textContent).toBe("PANTALLA 2");
    expect(localStorage.getItem("pantalla-evento-numero")).toBe("2");
    vista.desmontar();
  });

  it("si otra pantalla tiene el mismo número, lo dice", async () => {
    guardados = conFotos;
    localStorage.setItem("pantalla-evento-numero", "1");
    const vista = await abrir();
    expect(document.body.querySelector("[data-numero-repetido]")).toBeNull();
    await act(async () => otraPantalla({ aparato: "otra", numero: 1 }));
    expect(document.body.querySelector("[data-numero-repetido]").textContent).toContain("Otra pantalla también es la 1");
    vista.desmontar();
  });

  it("suena solo la principal y con su toque, y nunca el Logo; las demás, en silencio", async () => {
    guardados = conFotos;
    localStorage.setItem("pantalla-evento-numero", "1");
    const vista = await abrir();
    // La principal, pero sin toque: el navegador no dejaría.
    await tocar(FOTOS);
    expect(visible().muted).toBe(true);
    expect(estados.at(-1)).toMatchObject({ sonido: true, puedeSonar: false });
    // El toque («Pantalla completa»): suena ya, sin volver a ponerlo.
    await pulsar([...document.body.querySelectorAll("button")].find((b) => b.textContent === "Pantalla completa"));
    expect(estados.at(-1).puedeSonar).toBe(true);
    expect(visible().muted).toBe(false);
    // Al terminar, el Logo: en silencio.
    await act(async () => visible().dispatchEvent(new Event("ended")));
    expect(visible().getAttribute("src")).toBe("blob:LOGO");
    expect(visible().muted).toBe(true);
    vista.desmontar();
    // La 2, con el mismo vídeo y su toque: en silencio.
    localStorage.setItem("pantalla-evento-numero", "2");
    const otra = await abrir();
    await pulsar(document.body);
    await tocar(FOTOS);
    expect(visible().getAttribute("src")).toBe("blob:F1");
    expect(visible().muted).toBe(true);
    expect(estados.at(-1).sonido).toBe(false);
    otra.desmontar();
  });

  it("todas a la vez: se prepara y arranca a la hora que dice el mando", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"] });
    guardados = conFotos;
    const vista = await abrir();
    await tocar(FOTOS, { a: Date.now() + 800 });
    expect(visible().getAttribute("src")).toBe("blob:LOGO");
    await act(async () => vi.advanceTimersByTime(800));
    expect(visible().getAttribute("src")).toBe("blob:F1");
    vista.desmontar();
  });
});

// v113.2 (él): «no tiene para subir volumen y no puedo diferenciar si el
// vídeo está parado o en marcha».
describe("pausa y volumen desde el mando", () => {
  it("pausa y reanuda un vídeo, a la hora que dice el mando; el Logo también (v115.4)", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"] });
    guardados = conFotos;
    const vista = await abrir();
    // El Logo, quieto al abrir: arranca y se vuelve a pausar.
    expect(estados.at(-1).pausado).toBe(true);
    await act(async () => ordenes({ accion: "reanudar" }));
    expect(estados.at(-1).pausado).toBe(false);
    await act(async () => ordenes({ accion: "pausa" }));
    expect(estados.at(-1).pausado).toBe(true);
    await tocar(FOTOS);
    expect(estados.at(-1).pausado).toBe(false);
    await act(async () => ordenes({ accion: "pausa" }));
    expect(estados.at(-1).pausado).toBe(true);
    await act(async () => ordenes({ accion: "reanudar", a: Date.now() + 800, desde: 12 }));
    expect(estados.at(-1).pausado).toBe(true);
    await act(async () => vi.advanceTimersByTime(800));
    expect(estados.at(-1).pausado).toBe(false);
    // Poner otro vídeo lo quita de la pausa.
    await act(async () => ordenes({ accion: "pausa" }));
    await tocar(PILOTO);
    expect(estados.at(-1)).toMatchObject({ poniendo: "logo", pausado: false });
    vista.desmontar();
  });

  // v115.7 (él: «lo que me falta es retroceder»): el ⏮ del mando.
  it("al principio: en marcha, vuelve a empezar a la hora del mando; en pausa, se queda en pausa al principio", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"] });
    guardados = conFotos;
    const vista = await abrir();
    await tocar(FOTOS);
    const fotos = visible();
    fotos.currentTime = 40;
    await act(async () => ordenes({ accion: "principio", a: Date.now() + 800 }));
    expect(fotos.currentTime).toBe(0);
    await act(async () => vi.advanceTimersByTime(900));
    // Sigue en marcha, ya desde el principio; y se lo cuenta al mando.
    expect(estados.at(-1)).toMatchObject({ pausado: false, posicion: 0 });
    // En pausa: al principio y quieto.
    await act(async () => ordenes({ accion: "pausa" }));
    fotos.currentTime = 25;
    await act(async () => ordenes({ accion: "principio", a: Date.now() + 800 }));
    await act(async () => vi.advanceTimersByTime(900));
    expect(fotos.currentTime).toBe(0);
    expect(estados.at(-1).pausado).toBe(true);
    vista.desmontar();
  });

  it("el volumen, con la curva de la música; silenciar calla también a la principal", async () => {
    guardados = conFotos;
    localStorage.setItem("pantalla-evento-numero", "1");
    const vista = await abrir();
    await pulsar([...document.body.querySelectorAll("button")].find((b) => b.textContent === "Pantalla completa"));
    await tocar(FOTOS);
    await act(async () => ordenes({ accion: "volumen", valor: 40 }));
    expect(visible().volume).toBeCloseTo(0.064);
    expect(visible().muted).toBe(false);
    expect(estados.at(-1).volumen).toBe(40);
    await act(async () => ordenes({ accion: "silencio", valor: true }));
    expect(visible().muted).toBe(true);
    expect(estados.at(-1).silenciado).toBe(true);
    // Subir el volumen quita el silencio, como en Audio.
    await act(async () => ordenes({ accion: "volumen", valor: 42 }));
    expect(visible().muted).toBe(false);
    vista.desmontar();
  });
});

// v114 (él): «llamar a los acomodadores según el listado de acomodadores
// por la pantalla después de las imágenes de aniversario… una pantalla para
// cada mesa». Nombres inventados.
const inv = (id, nombre, apellido, grupoFamiliar, mesa, extra = {}) => ({
  id, nombre, apellido, grupoFamiliar, mesa, confirmado: true, pagado: true, ...extra,
});
const delAnfitrion = {
  esAnfitrion: true,
  invitados: [
    inv("r1", "Ana", "Rodríguez", "Rodriguez01", 9),
    inv("r2", "Luis", "Rodríguez", "Rodriguez01", 9),
    inv("m1", "Rosa", "Martín", "Martin01", 4),
    inv("c1", "Marta", "Cabrera", "Cabrera01", 4, { rolesTrabajo: ["Acomodadora"] }),
  ],
  ordenFamiliares: {},
  colaboradores: [],
  mesas: [
    { numero: 4, capacidad: 8, turnoSentar: 2 },
    { numero: 9, capacidad: 9, turnoSentar: 1 },
  ],
};
// La noche de fábrica: el marcador, en la 1 durante la Acreditación; las
// mesas, en todas durante la Acomodación; lo demás, el Piloto.
const noche = { cronogramaBloques: [{ texto: "Acreditación" }, { texto: "Cóctel" }, { texto: "Acomodación" }] };
const [ACREDITACION, COCTEL, ACOMODACION] = piezasDelMando(noche).tiempos.map((t) => momentoDe(t, noche));
const diapositiva = () => document.body.querySelector("[data-diapositiva]");
const velo = () => diapositiva()?.parentElement;

describe("la llamada a las mesas", () => {
  it("le cuenta al mando sus mesas, en el orden de la lista, con el EQUIPO al final", async () => {
    guardados = conFotos;
    const vista = await abrir(delAnfitrion);
    expect(estados.at(-1).mesas).toEqual({ titulos: ["Mesa 9", "Mesa 4", "Equipo"], indice: null });
    expect(diapositiva()).toBeNull();
    vista.desmontar();
  });

  it("sin la cuenta del anfitrión no tiene los nombres: lo dice y no enseña nada", async () => {
    guardados = conFotos;
    const vista = await abrir({ ...delAnfitrion, evento: noche, esAnfitrion: false });
    expect(estados.at(-1).mesas).toBeNull();
    await tocar(ACOMODACION);
    await act(async () => ordenes({ accion: "mesas", valor: 0 }));
    expect(diapositiva()).toBeNull();
    vista.desmontar();
  });

  it("en la Acomodación, la primera mesa, con el Logo debajo; y pasa a la siguiente", async () => {
    guardados = conFotos;
    localStorage.setItem("pantalla-evento-numero", "2");
    const vista = await abrir({ ...delAnfitrion, evento: noche });
    await tocar(FOTOS);
    await tocar(ACOMODACION);
    expect(diapositiva().getAttribute("data-diapositiva")).toBe("mesa-9");
    expect(document.body.querySelector("[data-numero-mesa]").textContent).toBe("9");
    expect(document.body.querySelector("[data-mesa-sillas]").getAttribute("data-mesa-sillas")).toBe("2/9");
    expect([...document.body.querySelectorAll("[data-familia-pantalla]")].map((p) => p.textContent)).toEqual(["Rodríguez: Ana y Luis"]);
    expect(visible().getAttribute("src")).toBe("blob:LOGO");
    expect(estados.at(-1).mesas.indice).toBe(0);
    await act(async () => ordenes({ accion: "mesas", valor: 1 }));
    expect(diapositiva().getAttribute("data-diapositiva")).toBe("mesa-4");
    // Lo que no existe, a la última.
    await act(async () => ordenes({ accion: "mesas", valor: 7 }));
    expect(diapositiva().getAttribute("data-diapositiva")).toBe("equipo");
    expect(document.body.querySelector("[data-familia-pantalla]").textContent).toBe("4Cabrera: Marta");
    vista.desmontar();
  });

  it("otro tiempo o una sorpresa las funde; fuera de su tiempo, pasar de mesa no hace nada", async () => {
    guardados = conFotos;
    localStorage.setItem("pantalla-evento-numero", "2");
    const vista = await abrir({ ...delAnfitrion, evento: noche });
    await act(async () => ordenes({ accion: "mesas", valor: 0 }));
    expect(diapositiva()).toBeNull();
    await tocar(ACOMODACION);
    expect(velo().style.opacity).toBe("1");
    await tocar(COCTEL);
    expect(velo().style.opacity).toBe("0");
    expect(estados.at(-1).mesas.indice).toBeNull();
    await act(async () => ordenes({ accion: "mesas", valor: 1 }));
    expect(velo().style.opacity).toBe("0");
    await tocar(ACOMODACION);
    await tocar(FOTOS);
    expect(velo().style.opacity).toBe("0");
    expect(visible().getAttribute("src")).toBe("blob:F1");
    vista.desmontar();
  });

  it("todas a la vez: cambia a la hora que dice el mando", async () => {
    guardados = conFotos;
    localStorage.setItem("pantalla-evento-numero", "2");
    const vista = await abrir({ ...delAnfitrion, evento: noche });
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
    await tocar(ACOMODACION, { a: Date.now() + 800 });
    expect(diapositiva()).toBeNull();
    await act(async () => vi.advanceTimersByTime(800));
    expect(diapositiva().getAttribute("data-diapositiva")).toBe("mesa-9");
    await act(async () => ordenes({ accion: "mesas", valor: 1, a: Date.now() + 800 }));
    expect(diapositiva().getAttribute("data-diapositiva")).toBe("mesa-9");
    await act(async () => vi.advanceTimersByTime(800));
    expect(diapositiva().getAttribute("data-diapositiva")).toBe("mesa-4");
    vista.desmontar();
  });
});

// v115 (él): «si tengo 3 pantallas que solo en una se pueda ver el
// marcador, las demás el logo… se apaga con Cóctel».
describe("el marcador de la entrada", () => {
  const conLlegada = {
    ...delAnfitrion,
    invitados: [...delAnfitrion.invitados.slice(0, 1).map((g) => ({ ...g, presente: true })), ...delAnfitrion.invitados.slice(1)],
    evento: noche,
  };
  const marcador = () => document.body.querySelector("[data-velo-marcador]");

  it("en la 1 durante la Acreditación, encima del Logo; en las demás, el Logo", async () => {
    guardados = conFotos;
    localStorage.setItem("pantalla-evento-numero", "1");
    const vista = await abrir(conLlegada);
    expect(marcador()).toBeNull();
    await tocar(FOTOS);
    await tocar(ACREDITACION);
    expect(marcador().style.opacity).toBe("1");
    expect(document.body.querySelector('[data-marcador="Ya están"]').textContent).toBe("1");
    expect(visible().getAttribute("src")).toBe("blob:LOGO");
    expect(estados.at(-1)).toMatchObject({ muestra: "marcador", mesas: { indice: null } });
    vista.desmontar();
    localStorage.setItem("pantalla-evento-numero", "2");
    const otra = await abrir(conLlegada);
    await tocar(ACREDITACION);
    expect(marcador()).toBeNull();
    expect(estados.at(-1).muestra).toBe("piloto");
    otra.desmontar();
  });

  it("el estilo, desde el mando; y «Cóctel» lo funde", async () => {
    guardados = conFotos;
    localStorage.setItem("pantalla-evento-numero", "1");
    const vista = await abrir(conLlegada);
    expect(estados.at(-1).marcador).toEqual({ estilo: "relleno" });
    await tocar(ACREDITACION);
    await act(async () => ordenes({ accion: "estiloMarcador", valor: "borde" }));
    expect(document.body.querySelector("[data-marcador-entrada]").dataset.marcadorEntrada).toBe("borde");
    expect(estados.at(-1).marcador).toEqual({ estilo: "borde" });
    await tocar(COCTEL);
    expect(marcador().style.opacity).toBe("0");
    vista.desmontar();
  });

  it("la que se abre después aprende el estilo de las demás; luego manda el mando", async () => {
    guardados = conFotos;
    localStorage.setItem("pantalla-evento-numero", "1");
    const vista = await abrir(conLlegada);
    await act(async () => otraPantalla({ aparato: "otra", numero: 2, marcador: { estilo: "borde" } }));
    expect(estados.at(-1).marcador.estilo).toBe("borde");
    await act(async () => ordenes({ accion: "estiloMarcador", valor: "relleno" }));
    await act(async () => otraPantalla({ aparato: "otra", numero: 2, marcador: { estilo: "borde" } }));
    expect(estados.at(-1).marcador.estilo).toBe("relleno");
    vista.desmontar();
  });

  it("sin la cuenta del anfitrión no tiene los nombres: lo dice y no lo enseña", async () => {
    guardados = conFotos;
    localStorage.setItem("pantalla-evento-numero", "1");
    const vista = await abrir({ ...conLlegada, esAnfitrion: false });
    expect(estados.at(-1).marcador).toBeNull();
    await tocar(ACREDITACION);
    expect(marcador()).toBeNull();
    vista.desmontar();
  });
});

// v122.4 (él): la principal, la de Windows, «se quedó colgada con el vídeo
// karaoke… al quitarlo las demás respondieron y la principal no». Una orden
// perdida no se repite: cada pantalla cuenta las que ha visto y la que va
// por detrás copia a la que va por delante.
const conKaraoke = { ...conFotos, karaoke: { nombre: "k.mp4", datos: "K" } };
const deOtra = (extra) => ({ aparato: "otra", numero: 2, poniendo: "logo", pausado: false, posicion: 0, duracion: null, volumen: 80, silenciado: false, mesas: null, marcador: null, momento: null, tiempo: null, ...extra });
const relojFalso = () => vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"] });

describe("ponerse al día con las demás pantallas (v122.4)", () => {
  it("cuenta las órdenes cuando ya se ven, no al llegar", async () => {
    relojFalso();
    guardados = conKaraoke;
    const vista = await abrir();
    await tocar(KARAOKE, { a: Date.now() + 800 });
    await act(async () => vi.advanceTimersByTime(3000));
    expect(estados.at(-1)).toMatchObject({ poniendo: "karaoke", turno: 1 });
    // Pedir el estado no es una orden que cambie nada: no cuenta.
    await act(async () => ordenes({ accion: "pedirEstado" }));
    await act(async () => vi.advanceTimersByTime(3000));
    expect(estados.at(-1).turno).toBe(1);
    vista.desmontar();
  });

  it("la que se perdió órdenes copia a la que va por delante: el mismo vídeo, en su punto, y el volumen", async () => {
    relojFalso();
    guardados = conKaraoke;
    localStorage.setItem("pantalla-evento-numero", "1");
    const vista = await abrir();
    expect(visible().getAttribute("src")).toBe("blob:LOGO");
    await act(async () => otraPantalla(deOtra({ turno: 3, momento: KARAOKE, poniendo: "karaoke", posicion: 42, duracion: 193, volumen: 60 })));
    const karaoke = visible();
    expect(karaoke.getAttribute("src")).toBe("blob:K");
    // Lo que tarda en cargar también corre en la otra.
    await act(async () => vi.advanceTimersByTime(500));
    await act(async () => karaoke.dispatchEvent(new Event("loadedmetadata")));
    expect(karaoke.currentTime).toBeCloseTo(42.5, 1);
    await act(async () => vi.advanceTimersByTime(3000));
    expect(estados.at(-1)).toMatchObject({ poniendo: "karaoke", momento: { clave: "karaoke" }, turno: 3, volumen: 60 });
    vista.desmontar();
  });

  it("no copia a la que va igual o por detrás", async () => {
    guardados = conKaraoke;
    const vista = await abrir();
    await act(async () => otraPantalla(deOtra({ turno: 0, momento: KARAOKE, poniendo: "karaoke" })));
    expect(visible().getAttribute("src")).toBe("blob:LOGO");
    vista.desmontar();
  });

  it("con una orden suya a punto de verse no copia: la ve y se queda a la par", async () => {
    relojFalso();
    guardados = conKaraoke;
    const vista = await abrir();
    await tocar(FOTOS, { a: Date.now() + 800 });
    // Otra con el reloj adelantado ya la cuenta: esta no salta dos veces.
    await act(async () => otraPantalla(deOtra({ turno: 1, momento: FOTOS, poniendo: "fotos1", posicion: 0.5 })));
    await act(async () => vi.advanceTimersByTime(3000));
    expect(visible().getAttribute("src")).toBe("blob:F1");
    expect(estados.at(-1).turno).toBe(1);
    vista.desmontar();
  });

  it("antes del primer tiempo, el Logo en marcha o quieto como en la otra; y quien ya va por un tiempo no lo pierde", async () => {
    relojFalso();
    guardados = conKaraoke;
    const vista = await abrir();
    expect(estados.at(-1).pausado).toBe(true);
    await act(async () => otraPantalla(deOtra({ turno: 1 })));
    expect(estados.at(-1)).toMatchObject({ poniendo: "logo", pausado: false });
    await act(async () => otraPantalla(deOtra({ turno: 2, pausado: true })));
    expect(estados.at(-1).pausado).toBe(true);
    await tocar(KARAOKE);
    await act(async () => vi.advanceTimersByTime(500));
    await act(async () => otraPantalla(deOtra({ turno: 9, volumen: 30, pausado: true })));
    expect(estados.at(-1)).toMatchObject({ poniendo: "karaoke", momento: { clave: "karaoke" }, volumen: 30, pausado: false });
    vista.desmontar();
  });

  it("copia también la mesa por la que se va y el estilo del marcador", async () => {
    guardados = conFotos;
    localStorage.setItem("pantalla-evento-numero", "1");
    const vista = await abrir({ ...delAnfitrion, evento: noche });
    await act(async () => otraPantalla(deOtra({ turno: 2, momento: ACOMODACION, mesas: { titulos: ["Mesa 9", "Mesa 4", "Equipo"], indice: 1 }, marcador: { estilo: "borde" } })));
    expect(diapositiva().getAttribute("data-diapositiva")).toBe("mesa-4");
    await act(async () => otraPantalla(deOtra({ turno: 3, momento: ACREDITACION, mesas: { titulos: [], indice: null }, marcador: { estilo: "borde" } })));
    expect(document.body.querySelector("[data-velo-marcador]").style.opacity).toBe("1");
    expect(document.body.querySelector("[data-marcador-entrada]").dataset.marcadorEntrada).toBe("borde");
    vista.desmontar();
  });
});

// v125.5 (él, su boceto): el mando toca un tiempo, una sorpresa o el
// Piloto, y cada pantalla hace lo programado para ella; solo la principal
// suena. Lo que decide cada una, en lib/mandoTiempos.js (planDePantalla).
describe("el mando por tiempos", () => {
  // El Cóctel: su vídeo en la 1 y, de sonido, su pista; las demás, el Piloto.
  const evento = {
    pantallaPrincipal: 1,
    cronogramaBloques: [
      { texto: "Recepción", duracionMin: 15 },
      { texto: "Cóctel", duracionMin: 30, programa: { imagenes: { 1: "video", 2: "piloto", 3: "piloto", 4: "piloto" }, audio: "mezcla" } },
    ],
  };
  const piezas = piezasDelMando(evento);
  const coctel = momentoDe(piezas.tiempos[1], evento);
  const sorpresa = momentoDe(piezas.sorpresas[0], evento);
  const conTodo = { ...conFotos, 1: { nombre: "coctel.mp4", datos: "V1" } };
  const pistas = () => [...document.body.querySelectorAll("[data-pista-pantalla]")];

  it("la principal: su vídeo en bucle, callado, y la pista del tiempo en bucle; lo cuenta al mando", async () => {
    guardados = conTodo;
    pistasGuardadas = { 1: { nombre: "jazz.mp3", datos: "P1" } };
    localStorage.setItem("pantalla-evento-numero", "1");
    const vista = await abrir({ evento });
    await act(async () => ordenes({ accion: "momento", valor: coctel }));
    expect(visible().getAttribute("src")).toBe("blob:V1");
    expect(visible().loop).toBe(true);
    expect(visible().muted).toBe(true);
    const pista = pistas().find((a) => a.getAttribute("src"));
    expect(pista.getAttribute("src")).toBe("blob:P1");
    expect(pista.loop).toBe(true);
    expect(estados.at(-1)).toMatchObject({
      momento: { tipo: "tiempo", clave: "1" },
      tiempo: { clave: "1", rotulo: "2 · Cóctel", indice: 1 },
      muestra: "video",
      principal: 1,
      suena: "pista",
      sonido: true,
      hayPista: { 1: true },
    });
    vista.desmontar();
  });

  it("otra pantalla: el Piloto, sin pista, y no suena; sin el vídeo programado, también el Piloto", async () => {
    guardados = conTodo;
    pistasGuardadas = { 1: { nombre: "jazz.mp3", datos: "P1" } };
    localStorage.setItem("pantalla-evento-numero", "2");
    const vista = await abrir({ evento });
    await act(async () => ordenes({ accion: "momento", valor: coctel }));
    expect(visible().getAttribute("src")).toBe("blob:LOGO");
    expect(pistas().some((a) => a.getAttribute("src"))).toBe(false);
    expect(estados.at(-1)).toMatchObject({ muestra: "piloto", suena: null, sonido: false });
    vista.desmontar();
    // La 1 sin el vídeo del Cóctel en este ordenador: el Piloto.
    guardados = conFotos;
    localStorage.setItem("pantalla-evento-numero", "1");
    const otra = await abrir({ evento });
    await act(async () => ordenes({ accion: "momento", valor: coctel }));
    expect(visible().getAttribute("src")).toBe("blob:LOGO");
    otra.desmontar();
  });

  it("una sorpresa encima: una vez y, al acabar, el Piloto aquí y en las demás; la que lo oye no lo repite", async () => {
    guardados = conTodo;
    localStorage.setItem("pantalla-evento-numero", "1");
    const vista = await abrir({ evento });
    await act(async () => ordenes({ accion: "momento", valor: coctel }));
    await act(async () => ordenes({ accion: "momento", valor: sorpresa }));
    expect(visible().getAttribute("src")).toBe("blob:F1");
    expect(visible().loop).toBe(false);
    // El tiempo sigue siendo el Cóctel: el mando lo enseña con «Ahora».
    expect(estados.at(-1)).toMatchObject({ momento: { tipo: "sorpresa", clave: "fotos1" }, tiempo: { clave: "1" } });
    await act(async () => visible().dispatchEvent(new Event("ended")));
    expect(visible().getAttribute("src")).toBe("blob:LOGO");
    expect(estados.at(-1).momento).toMatchObject({ tipo: "piloto", clave: "logo" });
    expect(enviadas).toContainEqual(["finSorpresa", "fotos1"]);
    vista.desmontar();
    // La que oye «finSorpresa»: el Piloto, sin volver a avisar.
    enviadas.length = 0;
    const otra = await abrir({ evento });
    await act(async () => ordenes({ accion: "momento", valor: sorpresa }));
    await act(async () => ordenes({ accion: "finSorpresa", valor: "fotos1" }));
    expect(visible().getAttribute("src")).toBe("blob:LOGO");
    expect(enviadas).toEqual([]);
    otra.desmontar();
  });

  it("una orden que ya no existe (las de antes de los tiempos) no toca nada ni cuenta", async () => {
    guardados = conTodo;
    pistasGuardadas = { 1: { nombre: "jazz.mp3", datos: "P1" } };
    localStorage.setItem("pantalla-evento-numero", "1");
    const vista = await abrir({ ...delAnfitrion, evento });
    await act(async () => ordenes({ accion: "momento", valor: coctel }));
    const antes = estados.at(-1);
    for (const [accion, valor] of [["poner", "fotos1"], ["marcador", 1], ["terminarMesas", null], ["sonido", 2]]) await act(async () => ordenes({ accion, valor }));
    await act(async () => ordenes({ accion: "pedirEstado" }));
    expect(estados.at(-1)).toEqual(antes);
    vista.desmontar();
  });

});

// v125.7: ya no hay «Audio»; el micrófono y el salto de la pista, en la principal.
describe("la principal, sin «Audio»", () => {
  const evento = {
    pantallaPrincipal: 2,
    cronogramaBloques: [
      { texto: "Recepción", duracionMin: 15 },
      { texto: "Cóctel", duracionMin: 30, programa: { imagenes: { 1: "piloto", 2: "piloto", 3: "piloto", 4: "piloto" }, audio: "mezcla" } },
    ],
  };
  const coctel = momentoDe(piezasDelMando(evento).tiempos[1], evento);
  // La que suena va en bucle (la otra, tras el toque, solo se desbloquea).
  const pistaQueSuena = () => [...document.body.querySelectorAll("[data-pista-pantalla]")].find((a) => a.getAttribute("src") && a.loop);

  it("el número elegido en la pregunta de Multimedia es el suyo, al momento", async () => {
    guardados = conFotos;
    localStorage.setItem("pantalla-evento-numero", "1");
    const vista = await abrir({ evento });
    expect(document.body.querySelector("[data-numero-pantalla]").textContent).toBe("PANTALLA 1");
    localStorage.setItem("pantalla-evento-numero", "3");
    await act(async () => window.dispatchEvent(new StorageEvent("storage", { key: "pantalla-evento-numero", newValue: "3" })));
    expect(document.body.querySelector("[data-numero-pantalla]").textContent).toBe("PANTALLA 3");
    vista.desmontar();
  });

  it("el micrófono: solo en la principal y tras su toque; guarda los ajustes y baja todo mientras se habla", async () => {
    guardados = conFotos;
    pistasGuardadas = { 1: { nombre: "mezcla-dj.mp3", datos: "P1" } };
    localStorage.setItem("pantalla-evento-numero", "1");
    const otra = await abrir({ evento });
    await pulsar(document.body);
    expect(musica).toBe(null);
    otra.desmontar();

    localStorage.setItem("pantalla-evento-numero", "2");
    const vista = await abrir({ evento });
    // Sin su toque, el navegador no la dejaría sonar: no se apunta.
    expect(musica).toBe(null);
    await pulsar(document.body);
    expect(musica.rol).toBe("reproductor");
    expect(document.body.querySelector("[data-micro-evento]")).not.toBe(null);
    expect(estadosMusica.at(-1).micro).toBeTruthy();

    // La ruedita del mando: se guarda aquí y se le cuenta.
    await act(async () => musica.onOrden({ accion: "ajustesMicro", valor: { ...estadosMusica.at(-1).micro, bajada: 4 } }));
    expect(JSON.parse(localStorage.getItem("multimedia-ajustes-micro")).bajada).toBe(4);
    expect(estadosMusica.at(-1).micro.bajada).toBe(4);

    // Hablando, la pista baja; al callar, vuelve.
    await act(async () => ordenes({ accion: "momento", valor: coctel }));
    const pista = pistaQueSuena();
    await act(async () => new Promise((r) => setTimeout(r, 1700)));
    const antes = pista.volume;
    expect(antes).toBeGreaterThan(0);
    await act(async () => receptor.alEmpezar());
    expect(pista.volume).toBeLessThan(antes);
    await act(async () => receptor.alTerminar());
    expect(pista.volume).toBeCloseTo(antes);
    vista.desmontar();
  });

  it("la pista que suena: lo cuenta al mando y se adelanta o atrasa con «saltarPista»", async () => {
    guardados = conFotos;
    pistasGuardadas = { 1: { nombre: "mezcla-dj.mp3", datos: "P1" } };
    localStorage.setItem("pantalla-evento-numero", "2");
    const vista = await abrir({ evento });
    await act(async () => ordenes({ accion: "momento", valor: coctel }));
    expect(estados.at(-1).pista).toMatchObject({ clave: "1", nombre: "mezcla-dj.mp3" });
    const pista = pistaQueSuena();
    pista.currentTime = 252;
    await act(async () => ordenes({ accion: "saltarPista", valor: 30 }));
    expect(pista.currentTime).toBe(282);
    await act(async () => ordenes({ accion: "saltarPista", valor: -600 }));
    expect(pista.currentTime).toBe(0);
    await act(async () => new Promise((r) => setTimeout(r, 150)));
    expect(estados.at(-1).pista.posicion).toBe(0);
    vista.desmontar();
  });

  it("las demás no tienen pista: «saltarPista» no hace nada", async () => {
    guardados = conFotos;
    pistasGuardadas = { 1: { nombre: "mezcla-dj.mp3", datos: "P1" } };
    localStorage.setItem("pantalla-evento-numero", "1");
    const vista = await abrir({ evento });
    await act(async () => ordenes({ accion: "momento", valor: coctel }));
    expect(estados.at(-1).pista).toBe(null);
    await act(async () => ordenes({ accion: "saltarPista", valor: 30 }));
    expect(pistaQueSuena()).toBeUndefined();
    vista.desmontar();
  });
});

// v125.8 (él): «si surge una emergencia, elegir que la pantalla 2 se
// comporte como la 1, porque ya lo tiene todo».
describe("el relevo: que otra haga de la que falla", () => {
  // El Cóctel: en la 1, su vídeo y su pista; en las demás, el Piloto.
  const evento = {
    pantallaPrincipal: 1,
    cronogramaBloques: [
      { texto: "Recepción", duracionMin: 15 },
      { texto: "Cóctel", duracionMin: 30, programa: { imagenes: { 1: "video", 2: "piloto", 3: "piloto", 4: "piloto" }, audio: "mezcla" } },
    ],
  };
  const coctel = momentoDe(piezasDelMando(evento).tiempos[1], evento);
  const conCoctel = { ...conFotos, 1: { nombre: "coctel.mp4", datos: "V1" } };
  const pistaPuesta = () => [...document.body.querySelectorAll("[data-pista-pantalla]")].find((a) => a.getAttribute("src") && a.loop);
  const numeroPuesto = () => document.body.querySelector("[data-numero-pantalla]").textContent;
  const laUno = (extra = {}) => ({ ...deOtra({ aparato: "uno", numero: 1, turno: 1, poniendo: "1", posicion: 40, duracion: 90 }), propio: null, puestoDesde: 0, callada: false, momento: coctel, pista: { clave: "1", nombre: "dj.mp3", posicion: 600, duracion: 1200, pausado: false }, ...extra });

  async function abrirDe(numero) {
    guardados = conCoctel;
    pistasGuardadas = { 1: { nombre: "dj.mp3", datos: "P1" } };
    localStorage.setItem("pantalla-evento-numero", String(numero));
    const vista = await abrir({ evento });
    await act(async () => ordenes({ accion: "momento", valor: coctel }));
    return vista;
  }

  it("la 2 hace de la 1 a mitad del tiempo: su imagen y la pista por donde iba, sin esperar a otra orden", async () => {
    relojFalso();
    const vista = await abrirDe(2);
    await act(async () => otraPantalla(laUno()));
    expect(visible().getAttribute("src")).toBe("blob:LOGO");
    expect(pistaPuesta()).toBeUndefined();
    // La 1 se apaga: pasan veinte segundos hasta que se pide el relevo.
    await act(async () => vi.advanceTimersByTime(20000));
    await act(async () => ordenes({ accion: "relevo", valor: { aparato: "yo", numero: 1, desde: 1000 } }));
    expect(numeroPuesto()).toBe("PANTALLA 1");
    expect(visible().getAttribute("src")).toBe("blob:V1");
    const pista = pistaPuesta();
    expect(pista.getAttribute("src")).toBe("blob:P1");
    await act(async () => pista.dispatchEvent(new Event("loadedmetadata")));
    expect(pista.currentTime).toBe(600);
    expect(estados.at(-1)).toMatchObject({ numero: 1, propio: 2, puestoDesde: 1000, callada: false, suena: "pista", sonido: true, momento: { clave: "1" } });
    vista.desmontar();
    // Recargada, sigue haciendo de la 1.
    const otra = await abrir({ evento });
    expect(estados.at(-1)).toMatchObject({ numero: 1, propio: 2, puestoDesde: 1000 });
    otra.desmontar();
  });

  it("la 1 que vuelve se calla sola y sigue con su imagen; al devolverle el puesto, suena por donde iba la 2", async () => {
    const vista = await abrirDe(1);
    expect(estados.at(-1)).toMatchObject({ suena: "pista", sonido: true });
    await pulsar(document.body);
    expect(musica).not.toBeNull();
    await act(async () => otraPantalla(laUno({ aparato: "dos", propio: 2, puestoDesde: 1000, pista: { clave: "1", nombre: "dj.mp3", posicion: 700, duracion: 1200, pausado: true } })));
    expect(estados.at(-1)).toMatchObject({ numero: 1, callada: true, suena: null, sonido: false, pista: null });
    expect(visible().getAttribute("src")).toBe("blob:V1");
    expect(document.body.querySelector("[data-numero-repetido]")).toBeNull();
    expect(document.body.querySelector("[data-relevo-pantalla]").textContent).toContain("callada");
    // Una orden nueva tampoco la hace sonar.
    await act(async () => ordenes({ accion: "momento", valor: momentoDe(piezasDelMando(evento).tiempos[0], evento) }));
    expect(estados.at(-1).sonido).toBe(false);
    await act(async () => ordenes({ accion: "momento", valor: coctel }));
    await act(async () => ordenes({ accion: "devolver", valor: { numero: 1, desde: 2000 } }));
    expect(estados.at(-1)).toMatchObject({ numero: 1, callada: false, puestoDesde: 2000, suena: "pista", sonido: true });
    const pista = pistaPuesta();
    await act(async () => pista.dispatchEvent(new Event("loadedmetadata")));
    expect(pista.currentTime).toBe(700);
    vista.desmontar();
  });

  it("al devolver el puesto, la 2 vuelve a ser la 2: su imagen y sin sonido", async () => {
    const vista = await abrirDe(2);
    await act(async () => ordenes({ accion: "relevo", valor: { aparato: "yo", numero: 1, desde: 1000 } }));
    expect(estados.at(-1).sonido).toBe(true);
    await act(async () => ordenes({ accion: "devolver", valor: { numero: 1, desde: 2000 } }));
    expect(numeroPuesto()).toBe("PANTALLA 2");
    expect(visible().getAttribute("src")).toBe("blob:LOGO");
    expect(estados.at(-1)).toMatchObject({ numero: 2, propio: null, sonido: false, suena: null, pista: null });
    vista.desmontar();
  });

  it("cambiar el número a mano, a mitad del tiempo, también pone lo de ese número", async () => {
    const vista = await abrirDe(2);
    await pulsar(document.body.querySelector('[data-elegir-numero="1"]'));
    expect(visible().getAttribute("src")).toBe("blob:V1");
    expect(estados.at(-1)).toMatchObject({ numero: 1, propio: null, suena: "pista" });
    vista.desmontar();
  });
});

// v125.9: las reglas del sonido (paso 3 de la reforma).
describe("la cortinilla y la música que sigue", () => {
  const piloto = { 1: "piloto", 2: "piloto", 3: "piloto", 4: "piloto" };
  const evento = {
    pantallaPrincipal: 1,
    cortinillaRealce: 10,
    cronogramaBloques: [
      { texto: "Cóctel", duracionMin: 30, programa: { clave: "0", imagenes: piloto, audio: "mezcla" } },
      { texto: "Cena", duracionMin: 60, programa: { clave: "1", imagenes: piloto, audio: "mezcla" } },
      { texto: "Baile", duracionMin: 90, programa: { clave: "2", imagenes: piloto, audio: "ninguno" } },
    ],
    botonesVideo: [{ clave: "logo", titulo: "Logo" }, { clave: "fotos1", titulo: "Fotos", audio: "sigue" }, { clave: "fotos2", titulo: "Karaoke" }],
  };
  const { tiempos, sorpresas } = piezasDelMando(evento);
  const [coctel, cena, baile] = tiempos.map((t) => momentoDe(t, evento));
  const cortinilla = () => document.body.querySelector("[data-cortinilla-pantalla]");
  const pistaDe = (datos) => [...document.body.querySelectorAll("[data-pista-pantalla]")].find((a) => a.getAttribute("src") === `blob:${datos}`);
  const mandar = (valor) => act(async () => ordenes({ accion: "momento", valor }));
  const esperar = (ms) => act(async () => new Promise((r) => setTimeout(r, ms)));
  let sonadas;
  beforeEach(() => {
    sonadas = [];
    vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(function () {
      if (!this.muted) sonadas.push(this.getAttribute("src"));
      return Promise.resolve();
    });
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  });
  afterEach(() => vi.restoreAllMocks());
  const suenaCortinilla = () => sonadas.filter((x) => x === "blob:C").length;

  async function abrirCon(numero = 1) {
    guardados = { ...conFotos, fotos2: { nombre: "k.mp4", datos: "K" } };
    pistasGuardadas = { 0: { nombre: "a.mp3", datos: "P0" }, 1: { nombre: "b.mp3", datos: "P1" }, logo: { nombre: "l.mp3", datos: "PL" }, cortinilla: { nombre: "c.mp3", datos: "C" } };
    localStorage.setItem("pantalla-evento-numero", String(numero));
    const vista = await abrir({ evento });
    await pulsar(document.body); // su toque
    await act(async () => {});
    return vista;
  }

  it("al pasar al tiempo siguiente, en la principal y por encima de la música; no al empezar, ni atrás, ni con el DJ", async () => {
    const vista = await abrirCon();
    await mandar(coctel);
    expect(suenaCortinilla()).toBe(0);
    await mandar(cena);
    expect(suenaCortinilla()).toBe(1);
    // La música, al 80; ella, al 90 (su realce: +10).
    expect(cortinilla().volume).toBeCloseTo(0.9 ** 3, 2);
    expect(cortinilla().volume).toBeGreaterThan(0.8 ** 3);
    await mandar(coctel);
    await mandar(baile);
    expect(suenaCortinilla()).toBe(1);
    expect(estados.at(-1)).toMatchObject({ suena: null, pista: null });
    vista.desmontar();
  });

  it("las demás pantallas, ni al pasar de tiempo ni con «Probar»", async () => {
    const vista = await abrirCon(2);
    await mandar(coctel);
    await mandar(cena);
    await act(async () => ordenes({ accion: "cortinilla", valor: 10 }));
    expect(suenaCortinilla()).toBe(0);
    vista.desmontar();
  });

  it("«Probar»: suena sola, con lo que se acaba de elegir", async () => {
    const vista = await abrirCon();
    await act(async () => ordenes({ accion: "cortinilla", valor: -30 }));
    expect(suenaCortinilla()).toBe(1);
    expect(cortinilla().volume).toBeCloseTo(0.5 ** 3, 2);
    vista.desmontar();
  });

  it("unas fotos con «Sigue igual»: la pista del tiempo no se corta, ni al acabar", async () => {
    const vista = await abrirCon();
    await mandar(coctel);
    await esperar(1700);
    const pista = pistaDe("P0");
    const antes = pista.volume;
    expect(antes).toBeGreaterThan(0);
    await mandar(momentoDe(sorpresas[0], evento, { visto: coctel, tiempo: tiempos[0] }));
    expect(visible().getAttribute("src")).toBe("blob:F1");
    expect(estados.at(-1)).toMatchObject({ suena: "pista", pista: { clave: "0" } });
    await act(async () => visible().dispatchEvent(new Event("ended")));
    expect(visible().getAttribute("src")).toBe("blob:LOGO");
    await esperar(1700);
    expect(estados.at(-1)).toMatchObject({ suena: "pista", pista: { clave: "0" } });
    expect(pista.volume).toBeCloseTo(antes);
    vista.desmontar();
  });

  it("el karaoke con el DJ: se oye y, al acabar, el Logo vuelve sin su pista", async () => {
    const vista = await abrirCon();
    await mandar(baile);
    await mandar(momentoDe(sorpresas[1], evento, { visto: baile, tiempo: tiempos[2] }));
    expect(visible().getAttribute("src")).toBe("blob:K");
    expect(estados.at(-1).suena).toBe("video");
    await act(async () => visible().dispatchEvent(new Event("ended")));
    expect(visible().getAttribute("src")).toBe("blob:LOGO");
    expect(estados.at(-1)).toMatchObject({ suena: null, pista: null });
    expect(pistaDe("PL")).toBeUndefined();
    vista.desmontar();
  });
});

// v126: la que se cierra a propósito se despide; así el mando sabe que no
// se ha colgado.
it("al cerrarla, se despide; y la que se despide deja de contar", async () => {
  const vista = await abrir();
  await act(async () => window.dispatchEvent(new Event("pagehide")));
  expect(estados.at(-1)).toEqual({ aparato: expect.any(String), cerrada: true });
  vista.desmontar();
});

// v126.1 (él): sin conexión, «la salvaguarda es que se ponga el piloto
// automático… me refiero al resto de pantallas»; la principal sigue.
describe("sin internet, y los vídeos que fallan", () => {
  const imagenes = (una, resto) => ({ 1: una, 2: resto, 3: resto, 4: resto });
  const evento = {
    pantallaPrincipal: 1,
    cronogramaBloques: [
      { texto: "Acreditación", duracionMin: 15, programa: { clave: "0", imagenes: imagenes("marcador", "video"), audio: "mezcla" } },
      { texto: "Cóctel", duracionMin: 30, programa: { clave: "1", imagenes: imagenes("video", "video"), audio: "video" } },
      { texto: "Acomodación", duracionMin: 30, programa: { clave: "2", imagenes: imagenes("mesas", "mesas"), audio: "mezcla" } },
    ],
    botonesVideo: [{ clave: "logo", titulo: "Logo" }, { clave: "karaoke", titulo: "Karaoke" }],
  };
  const { tiempos, sorpresas } = piezasDelMando(evento);
  const [acreditacion, coctel, acomodacion] = tiempos.map((t) => momentoDe(t, evento));
  const karaoke = momentoDe(sorpresas[0], evento);
  const mandar = (valor) => act(async () => ordenes({ accion: "momento", valor }));
  const segundos = async (n) => {
    for (let i = 0; i < n; i++) {
      // Los vídeos, en marcha: cada segundo, uno más.
      for (const v of videos()) if (!v.dataset.congelado) v.currentTime += 1;
      await act(async () => vi.advanceTimersByTime(1000));
    }
  };
  const seCorta = () => (red.ultima = Date.now());
  const seVe = () => visible().getAttribute("src");
  const mesa = () => document.body.querySelector("[data-diapositiva]")?.parentElement.style.opacity === "1";
  const suena = () => [...document.body.querySelectorAll("[data-pista-pantalla]")].find((a) => a.getAttribute("src") && a.loop)?.getAttribute("src");

  async function abrirLa(numero, momento) {
    relojFalso();
    guardados = { ...conKaraoke, 0: { nombre: "a.mp4", datos: "V0" }, 1: { nombre: "c.mp4", datos: "V1" } };
    pistasGuardadas = { 0: { nombre: "a.mp3", datos: "P0" }, 2: { nombre: "b.mp3", datos: "P2" }, logo: { nombre: "l.mp3", datos: "PL" } };
    localStorage.setItem("pantalla-evento-numero", String(numero));
    const vista = await abrir({ ...delAnfitrion, evento });
    if (momento) await mandar(momento);
    return vista;
  }

  it("la 2: a los 30 segundos, el Piloto; al volver, derecha al tiempo en que está la principal", async () => {
    const vista = await abrirLa(2, coctel);
    expect(seVe()).toBe("blob:V1");
    seCorta();
    await segundos(32);
    expect(seVe()).toBe("blob:V1");
    await segundos(2);
    expect(seVe()).toBe("blob:LOGO");
    expect(estados.at(-1)).toMatchObject({ muestra: "piloto", momento: { clave: "1" } });
    // Vuelve: la principal ya va por la Acomodación. Nada de pasar antes por
    // el Cóctel.
    const turno = estados.at(-1).turno;
    red.ultima = null;
    await act(async () => otraPantalla(deOtra({ aparato: "uno", numero: 1, turno: turno + 1, momento: acomodacion, tiempo: { clave: "2", rotulo: "3 · Acomodación", indice: 2 }, mesas: { titulos: ["a", "b"], indice: 1 } })));
    expect(seVe()).toBe("blob:LOGO");
    expect(mesa()).toBe(false);
    await segundos(7);
    expect(mesa()).toBe(true);
    expect(estados.at(-1)).toMatchObject({ muestra: "mesas", momento: { clave: "2" }, mesas: { indice: 1 } });
    vista.desmontar();
  });

  it("un corte de menos de 30 segundos no cambia nada; si sigue igual que la principal, vuelve por donde va ella", async () => {
    const vista = await abrirLa(2, coctel);
    const entradas = vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(() => Promise.resolve());
    seCorta();
    await segundos(25);
    red.ultima = null;
    await segundos(20);
    expect(seVe()).toBe("blob:V1");
    expect(entradas).not.toHaveBeenCalled();
    entradas.mockRestore();
    seCorta();
    await segundos(34);
    expect(seVe()).toBe("blob:LOGO");
    red.ultima = null;
    await segundos(3);
    await act(async () => otraPantalla(deOtra({ aparato: "uno", numero: 1, turno: estados.at(-1).turno, momento: coctel, poniendo: "1", posicion: 50, duracion: 90 })));
    await segundos(4);
    expect(seVe()).toBe("blob:V1");
    await act(async () => visible().dispatchEvent(new Event("loadedmetadata")));
    expect(visible().currentTime).toBeGreaterThan(50);
    vista.desmontar();
  });

  it("a mitad de una sorpresa, la termina; luego, el Piloto", async () => {
    const vista = await abrirLa(2, coctel);
    await mandar(karaoke);
    seCorta();
    await segundos(40);
    expect(seVe()).toBe("blob:K");
    await act(async () => visible().dispatchEvent(new Event("ended")));
    expect(seVe()).toBe("blob:LOGO");
    vista.desmontar();
  });

  it("la principal: sigue con su vídeo, su música y las mesas; solo se le va el marcador, y vuelve", async () => {
    const vista = await abrirLa(1, acreditacion);
    const marcador = () => document.body.querySelector("[data-velo-marcador]").style.opacity === "1";
    expect(marcador()).toBe(true);
    seCorta();
    await segundos(34);
    expect(marcador()).toBe(false);
    expect(suena()).toBe("blob:P0");
    // Desde su ordenador, por dentro, la noche sigue.
    await act(async () => ordenes({ accion: "momento", valor: coctel }, { local: true }));
    expect(seVe()).toBe("blob:V1");
    await act(async () => ordenes({ accion: "momento", valor: acomodacion }, { local: true }));
    await act(async () => ordenes({ accion: "mesas", valor: 1 }, { local: true }));
    expect(mesa()).toBe(true);
    expect(estados.at(-1).mesas.indice).toBe(1);
    await act(async () => ordenes({ accion: "momento", valor: acreditacion }, { local: true }));
    expect(marcador()).toBe(false);
    red.ultima = null;
    await segundos(7);
    expect(marcador()).toBe(true);
    vista.desmontar();
  });

  it("en otra que no es la principal, el mando de su ordenador no la saca del Piloto ni cuenta", async () => {
    const vista = await abrirLa(2, coctel);
    seCorta();
    await segundos(34);
    const { turno } = estados.at(-1);
    await act(async () => ordenes({ accion: "momento", valor: acomodacion }, { local: true }));
    await segundos(4);
    expect(estados.at(-1)).toMatchObject({ turno, momento: { clave: "1" }, muestra: "piloto" });
    vista.desmontar();
  });

  it("abierta sin red y sin ningún tiempo: se queda con el Logo y, al volver, se pone con las demás", async () => {
    const vista = await abrirLa(2);
    seCorta();
    await segundos(34);
    expect(seVe()).toBe("blob:LOGO");
    red.ultima = null;
    await segundos(7);
    await act(async () => otraPantalla(deOtra({ aparato: "uno", numero: 1, turno: 1, momento: coctel, tiempo: { clave: "1", rotulo: "2 · Cóctel", indice: 1 }, poniendo: "1", posicion: 5, duracion: 90 })));
    expect(seVe()).toBe("blob:V1");
    vista.desmontar();
  });

  it("un vídeo congelado 15 segundos: el Piloto con su pista, y lo cuenta; tocarlo otra vez lo reintenta", async () => {
    const vista = await abrirLa(1, coctel);
    expect(estados.at(-1)).toMatchObject({ suena: "video", rotos: [] });
    visible().dataset.congelado = "1";
    await segundos(14);
    expect(seVe()).toBe("blob:V1");
    await segundos(2);
    expect(seVe()).toBe("blob:LOGO");
    expect(visible().loop).toBe(true);
    expect(suena()).toBe("blob:PL");
    expect(estados.at(-1)).toMatchObject({ rotos: ["1"], suena: "pista", pista: { clave: "logo" }, momento: { clave: "1" } });
    videos().forEach((v) => delete v.dataset.congelado);
    await mandar(coctel);
    expect(seVe()).toBe("blob:V1");
    expect(estados.at(-1)).toMatchObject({ rotos: [], suena: "video", pista: null });
    vista.desmontar();
  });

  it("en pausa no está congelado", async () => {
    const vista = await abrirLa(1, coctel);
    await act(async () => ordenes({ accion: "pausa" }));
    visible().dataset.congelado = "1";
    await segundos(40);
    expect(seVe()).toBe("blob:V1");
    vista.desmontar();
  });

  it("una sorpresa dañada: en la principal acaba en todas, aunque aún no hubiera entrado; en otra, solo allí", async () => {
    const vista = await abrirLa(1, acomodacion);
    await act(async () => ordenes({ accion: "momento", valor: karaoke, a: Date.now() + 1000 }));
    const entra = videos().find((v) => v.getAttribute("src") === "blob:K");
    await act(async () => entra.dispatchEvent(new Event("error")));
    await segundos(2);
    expect(seVe()).toBe("blob:LOGO");
    expect(enviadas).toContainEqual(["finSorpresa", "karaoke"]);
    expect(estados.at(-1)).toMatchObject({ momento: { tipo: "piloto" }, rotos: ["karaoke"] });
    vista.desmontar();
    enviadas.length = 0;
    const otra = await abrirLa(2, acomodacion);
    await mandar(karaoke);
    await act(async () => visible().dispatchEvent(new Event("error")));
    expect(seVe()).toBe("blob:LOGO");
    expect(visible().loop).toBe(true);
    expect(enviadas).toEqual([]);
    expect(estados.at(-1)).toMatchObject({ momento: { tipo: "sorpresa" }, rotos: ["karaoke"] });
    otra.desmontar();
  });

  it("tocar una sorpresa y, antes de que entre, el Piloto: la sorpresa ya no entra", async () => {
    const vista = await abrirLa(1, acomodacion);
    await act(async () => ordenes({ accion: "momento", valor: karaoke, a: Date.now() + 1000 }));
    await act(async () => ordenes({ accion: "momento", valor: momentoDe(piezasDelMando(evento).piloto, evento), a: Date.now() + 1000 }));
    await segundos(3);
    expect(seVe()).toBe("blob:LOGO");
    vista.desmontar();
  });
});

// v126.3: quitar en Multimedia el vídeo que se ve. Antes, todas las
// pantallas se iban al Logo y olvidaban por qué tiempo iban.
describe("quitar de este ordenador el vídeo que se ve", () => {
  const evento = {
    pantallaPrincipal: 1,
    cronogramaBloques: [{ texto: "Cóctel", programa: { clave: "1", imagenes: { 1: "video", 2: "video", 3: "video", 4: "video" }, audio: "mezcla" } }],
  };
  const coctel = momentoDe(piezasDelMando(evento).tiempos[0], evento);
  const pista = () => [...document.body.querySelectorAll("[data-pista-pantalla]")].find((a) => a.getAttribute("src") && a.loop)?.getAttribute("src");
  const seVe = () => visible().getAttribute("src");
  async function abrirCon(numero, momento) {
    guardados = { ...conKaraoke, 1: { nombre: "c.mp4", datos: "V1" } };
    pistasGuardadas = { 1: { nombre: "jazz.mp3", datos: "P1" } };
    localStorage.setItem("pantalla-evento-numero", String(numero));
    const vista = await abrir({ evento });
    await tocar(momento);
    enviadas.length = 0;
    return vista;
  }
  const quitar = async (clave) => {
    guardados = Object.fromEntries(Object.entries(guardados).filter(([c]) => c !== clave));
    await act(async () => ordenes({ accion: "recargar" }));
  };

  it("el de un tiempo: aquí, el Piloto; el tiempo y su música siguen, y a las demás no se les dice nada", async () => {
    const vista = await abrirCon(1, coctel);
    expect(seVe()).toBe("blob:V1");
    await quitar("1");
    expect(seVe()).toBe("blob:LOGO");
    expect(visible().loop).toBe(true);
    expect(pista()).toBe("blob:P1");
    expect(estados.at(-1)).toMatchObject({ momento: { tipo: "tiempo", clave: "1" }, tiempo: { clave: "1" }, muestra: "piloto", suena: "pista" });
    expect(enviadas).toEqual([]);
    vista.desmontar();
  });

  it("el de una sorpresa: en la principal acaba en todas, que es la que suena; en otra, solo allí", async () => {
    const uno = await abrirCon(1, KARAOKE);
    await quitar("karaoke");
    expect(seVe()).toBe("blob:LOGO");
    expect(enviadas).toEqual([["finSorpresa", "karaoke"]]);
    uno.desmontar();
    const dos = await abrirCon(2, KARAOKE);
    await quitar("karaoke");
    expect(seVe()).toBe("blob:LOGO");
    expect(enviadas).toEqual([]);
    expect(estados.at(-1).momento).toMatchObject({ tipo: "sorpresa", clave: "karaoke" });
    dos.desmontar();
  });

  it("otro que no se ve, o si los archivos no se pueden leer: nada cambia", async () => {
    const vista = await abrirCon(1, coctel);
    await quitar("karaoke");
    expect(seVe()).toBe("blob:V1");
    vista.desmontar();
    // La principal con una sorpresa: un fallo al leer no la acaba en todas.
    const otra = await abrirCon(1, KARAOKE);
    almacenRoto = true;
    await act(async () => ordenes({ accion: "recargar" }));
    expect(seVe()).toBe("blob:K");
    expect(enviadas).toEqual([]);
    otra.desmontar();
  });
});
