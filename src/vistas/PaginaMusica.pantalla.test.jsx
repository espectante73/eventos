// La página de Música (?musica), DIBUJADA de verdad, con la ventana de
// Música dentro. Lo que sale de la pantalla (el canal del mando, el
// almacén de pistas del navegador, el fondo en Supabase) se simula: aquí
// se comprueba que la página y la ventana se pueden abrir.
import { describe, it, expect, vi, afterEach } from "vitest";
import { act, useState } from "react";
import { montar as montarDeVerdad } from "../pruebas/dibujar";
import { idsDePasos } from "../lib/horasCronograma";

// Cuántos OTROS aparatos del canal dicen que suenan (v102.2).
const presencia = vi.hoisted(() => ({ reproductoresOtros: 0, pantalla: false }));
// El canal del vídeo (v113): lo que cuentan las pantallas y las órdenes.
const video = vi.hoisted(() => ({ estado: null, ordenes: [] }));
// El de la música: las órdenes del mando (v119.2, los ajustes del micro).
const musica = vi.hoisted(() => ({ ordenes: [] }));
vi.mock("../lib/useMandoMusica", () => ({
  CANAL_VIDEO: "video-evento",
  useMandoMusica: ({ canal, onEstado } = {}) => {
    if (canal === "video-evento") video.estado = onEstado;
    return {
    conectado: true,
    estadoCanal: "SUBSCRIBED",
    detalleCanal: "",
    hayReproductor: presencia.reproductoresOtros > 0,
    hayMando: false,
    hayPantalla: presencia.pantalla,
    reproductoresOtros: presencia.reproductoresOtros,
    enviarOrden: (...orden) => (canal === "video-evento" ? video : musica).ordenes.push(orden),
    enviarEstado: () => {},
    };
  },
}));
// Lo guardado en el navegador; las papeleras (v117) apuntan lo que borran.
const almacen = vi.hoisted(() => ({ pistas: {}, videos: null, borrados: [] }));
vi.mock("../lib/almacenPistas", () => ({
  guardarPista: async () => {},
  borrarPista: async (clave) => almacen.borrados.push(["pista", String(clave)]),
  leerTodasLasPistas: async () => almacen.pistas,
  guardarVideo: async () => {},
  borrarVideo: async (clave) => {
    almacen.borrados.push(["video", clave]);
    almacen.videos = {};
  },
  leerTodosLosVideos: async () => almacen.videos ?? { logo: { nombre: "logo.mp4" } },
}));
vi.mock("../lib/fondoMusica", async (original) => ({ ...(await original()), leerFondo: async () => null }));

const { PaginaMusica } = await import("./PaginaMusica");
const { VERSION_APP } = await import("../constants");
const { pedirParte } = await import("../lib/ventanaMusica");

const data = {
  esAnfitrion: true,
  evento: {
    fecha: "2026-11-13",
    cronogramaHoraInicio: "18:00",
    cronogramaBloques: [
      { texto: "Recepción", duracionMin: 15 },
      { texto: "Cóctel", duracionMin: 30 },
      { texto: "Baile", duracionMin: 140 },
    ],
  },
  persistEvento: () => {},
};

// Las que una prueba no llegó a desmontar (falló antes), fuera al acabar:
// abiertas, seguirían oyendo el canal y enredarían las pruebas siguientes.
const abiertas = new Set();
function montar(elemento) {
  const vista = montarDeVerdad(elemento);
  abiertas.add(vista);
  const desmontar = vista.desmontar;
  vista.desmontar = () => {
    abiertas.delete(vista);
    desmontar();
  };
  return vista;
}

const conCerrojos = (libre) =>
  Object.defineProperty(navigator, "locks", {
    configurable: true,
    value: { request: async (_n, _o, alObtener) => alObtener(libre ? {} : null) },
  });

afterEach(() => {
  for (const vista of [...abiertas]) vista.desmontar();
  delete navigator.locks;
  localStorage.clear();
  presencia.reproductoresOtros = 0;
  presencia.pantalla = false;
  almacen.pistas = {};
  almacen.videos = null;
  almacen.borrados = [];
  musica.ordenes = [];
});

// Al marcar «Audio», la colocación en horizontal del ordenador mide con
// ResizeObserver, que el navegador de pruebas no trae.
globalThis.ResizeObserver ??= class {
  observe() {}
  disconnect() {}
};

// v115.3: el ordenador dice primero qué hace; para probar lo demás, «Solo
// mando».
async function soloMando() {
  const pulsarEn = (sel) => act(async () => document.body.querySelector(sel).dispatchEvent(new MouseEvent("click", { bubbles: true })));
  // Lo de la última vez sale ya marcado: pulsarlo otra vez lo desmarcaría.
  if (document.body.querySelector('[data-papel="mando"]').getAttribute("aria-pressed") !== "true") await pulsarEn('[data-papel="mando"]');
  await pulsarEn("[data-confirmar-papel]");
}

// El nombre de cada botón del mando por tiempos (v125.5), en su orden: el
// primer rótulo (debajo va su nota: «Ahora», lo que falta, la hora real).
const nombresDelMando = () =>
  [...document.body.querySelectorAll("[data-mando-tiempos] [data-pieza], [data-mando-tiempos] [data-pieza-puesta]")].map((b) => b.querySelector("span").textContent.trim());
const pulsar = (el) => act(async () => el.dispatchEvent(new MouseEvent("click", { bubbles: true })));
const de = (sel) => document.body.querySelector(sel);
const boton = (texto) => [...document.body.querySelectorAll("button")].find((b) => b.textContent.trim() === texto);
// Lo que enseña cada pantalla en «Ahora»: [número, lo que enseña].
const cajas = () => [...document.body.querySelectorAll("[data-caja-pantalla]")].map((c) => [c.dataset.cajaPantalla, c.querySelector("[data-que-ensena]").textContent]);

// El mando por tiempos, con el Cronograma de la prueba y la principal.
async function mandoPorTiempos(evento = {}, extra = {}) {
  let vista;
  await act(async () => {
    vista = montar(<PaginaMusica data={{ ...data, ...extra, evento: { ...data.evento, pantallaPrincipal: 1, ...evento } }} />);
  });
  await soloMando();
  await pulsar(boton("Vídeo"));
  return vista;
}

async function dibujar() {
  let vista;
  await act(async () => {
    vista = montar(<PaginaMusica data={data} />);
  });
  const texto = document.body.textContent;
  vista.desmontar();
  return texto;
}

describe("la página de Música", () => {
  it("en el ordenador, la primera de este dispositivo pregunta qué hace (VentanaMusicaEvento)", async () => {
    conCerrojos(true);
    expect(await dibujar()).toContain("¿Qué hace este ordenador?");
  });

  // v115.3 (él): «si el dispositivo es móvil siempre sea mando, y que solo
  // pregunte si es Mac o PC».
  it("el iPad y el móvil entran siempre como mando, sin preguntar", async () => {
    conCerrojos(true);
    const matchMediaAntes = window.matchMedia;
    window.matchMedia = () => ({ matches: true });
    let vista;
    try {
      await act(async () => {
        vista = montar(<PaginaMusica data={data} />);
      });
      expect(document.body.textContent).not.toContain("¿Qué hace este ordenador?");
      expect(document.body.querySelector("[data-papel-cabecera]").textContent).toBe("Mando");
      vista.desmontar();
    } finally {
      window.matchMedia = matchMediaAntes;
    }
  });

  // v119 (él): «solo sería para avisos y como una medida auxiliar». En el
  // mando, el botón del micrófono; apagado mientras no hay ordenador que
  // suene. Cómo conecta, en lib/useMicrofonoEvento.test.jsx.
  it("el móvil tiene «Micro» en la cabecera, apagado sin ordenador que suene y encendido con él", async () => {
    conCerrojos(true);
    const matchMediaAntes = window.matchMedia;
    window.matchMedia = () => ({ matches: true });
    let vista;
    try {
      await act(async () => {
        vista = montar(<PaginaMusica data={data} />);
      });
      const boton = () => document.body.querySelector("[data-microfono]");
      expect(boton().textContent.trim()).toBe("Micro");
      // En la cabecera, junto a Audio y Vídeo, en el mismo recuadro.
      expect(boton().parentElement.matches("[data-cabecera-partes]")).toBe(true);
      expect(boton().dataset.microfono).toBe("cerrado");
      expect(boton().disabled).toBe(true);
      vista.desmontar();
      presencia.reproductoresOtros = 1;
      await act(async () => {
        vista = montar(<PaginaMusica data={data} />);
      });
      expect(boton().disabled).toBe(false);
      vista.desmontar();
    } finally {
      window.matchMedia = matchMediaAntes;
    }
  });

  // v119.2 (él: «una ruedita de configuración para el micro»): cuatro
  // líneas con − y +. Desde el mando van al ordenador que suena como una
  // orden; en él, se aplican y se guardan.
  it("la ruedita del micro: en el móvil manda el ajuste al ordenador; en el ordenador se guarda", async () => {
    conCerrojos(true);
    const pulsarEn = (sel) => act(async () => document.body.querySelector(sel).dispatchEvent(new MouseEvent("click", { bubbles: true })));
    const matchMediaAntes = window.matchMedia;
    window.matchMedia = () => ({ matches: true });
    presencia.reproductoresOtros = 1;
    let vista;
    try {
      await act(async () => {
        vista = montar(<PaginaMusica data={data} />);
      });
      await pulsarEn("[data-ruedita-micro]");
      const panel = document.body.querySelector("[data-panel-ajustes-micro]");
      expect(panel.textContent).toContain("Volumen del micro");
      expect(panel.textContent).toContain("Filtro de eco");
      expect(panel.textContent).toContain("Cortar graves");
      expect(panel.textContent).toContain("Bajada de la música");
      expect(document.body.querySelector('[data-valor-micro="filtro"]').textContent).toBe("Apagado");
      await pulsarEn('[data-ajuste-micro="graves-mas"]');
      expect(document.body.querySelector('[data-valor-micro="graves"]').textContent).toBe("1");
      expect(musica.ordenes.filter(([accion]) => accion === "ajustesMicro")).toEqual([["ajustesMicro", { volumen: 6, filtro: 0, graves: 1, bajada: 7 }]]);
      vista.desmontar();
    } finally {
      window.matchMedia = matchMediaAntes;
    }

    // En el ordenador que suena: se aplica aquí y se guarda.
    presencia.reproductoresOtros = 0;
    await act(async () => {
      vista = montar(<PaginaMusica data={data} />);
    });
    await pulsarEn('[data-papel="audio"]');
    await pulsarEn("[data-confirmar-papel]");
    await pulsarEn("[data-ruedita-micro]");
    await pulsarEn('[data-ajuste-micro="bajada-mas"]');
    expect(document.body.querySelector('[data-valor-micro="bajada"]').textContent).toBe("8");
    expect(JSON.parse(localStorage.getItem("multimedia-ajustes-micro")).bajada).toBe(8);
    vista.desmontar();
  });

  it("el ordenador: Audio y Vídeo juntos, o Solo mando; sin nada marcado no sigue; lo elegido se recuerda", async () => {
    conCerrojos(true);
    let vista;
    await act(async () => {
      vista = montar(<PaginaMusica data={data} />);
    });
    const de = (sel) => document.body.querySelector(sel);
    const pulsarEn = (sel) => act(async () => de(sel).dispatchEvent(new MouseEvent("click", { bubbles: true })));
    // Sin pestañas hasta contestar.
    expect([...document.body.querySelectorAll("button")].some((b) => b.textContent.trim() === "Audio")).toBe(false);
    expect(de("[data-confirmar-papel]").disabled).toBe(true);
    await pulsarEn('[data-papel="audio"]');
    await pulsarEn('[data-papel="video"]');
    expect(de('[data-papel="audio"]').getAttribute("aria-pressed")).toBe("true");
    expect(de('[data-papel="video"]').getAttribute("aria-pressed")).toBe("true");
    await pulsarEn('[data-papel="mando"]');
    expect(de('[data-papel="audio"]').getAttribute("aria-pressed")).toBe("false");
    await pulsarEn('[data-papel="audio"]');
    await pulsarEn("[data-confirmar-papel]");
    expect(de("[data-pregunta-papel]")).toBeNull();
    expect(de("[data-papel-cabecera]").textContent).toBe("Audio");
    expect(JSON.parse(localStorage.getItem("multimedia-papel"))).toEqual({ audio: true, video: false, mando: false });
    vista.desmontar();
    // La próxima vez sale ya marcado.
    await act(async () => {
      vista = montar(<PaginaMusica data={data} />);
    });
    expect(de('[data-papel="audio"]').getAttribute("aria-pressed")).toBe("true");
    expect(de("[data-confirmar-papel]").disabled).toBe(false);
    vista.desmontar();
  });

  it("con «VÍDEO», el «Listo» abre la pantalla de la tele y, si es solo Vídeo, va a su parte", async () => {
    conCerrojos(true);
    const abiertas = [];
    const abrirAntes = window.open;
    window.open = (...a) => {
      abiertas.push(a[1]);
      return { location: { search: "", href: "" }, focus: () => {} };
    };
    let vista;
    try {
      await act(async () => {
        vista = montar(<PaginaMusica data={data} />);
      });
      const pulsarEn = (sel) => act(async () => document.body.querySelector(sel).dispatchEvent(new MouseEvent("click", { bubbles: true })));
      await pulsarEn('[data-papel="video"]');
      await pulsarEn("[data-confirmar-papel]");
      expect(abiertas).toEqual(["pantalla-evento"]);
      expect(document.body.textContent).toContain("Vídeos de este ordenador");
      expect(document.body.querySelector("[data-papel-cabecera]").textContent).toBe("Vídeo");
      vista.desmontar();
    } finally {
      window.open = abrirAntes;
    }
  });

  // Multimedia → Vídeo (PanelVideo, v58): los tres botones y, en el
  // ordenador, los vídeos de este Mac y abrir la pantalla.
  it("la pestaña Vídeo: Logo, Fotos 1 y Fotos 2, y los vídeos de este ordenador (PanelVideo)", async () => {
    conCerrojos(true);
    let vista;
    await act(async () => {
      vista = montar(<PaginaMusica data={data} />);
    });
    await soloMando();
    const boton = (texto) => [...document.body.querySelectorAll("button")].find((b) => b.textContent.trim() === texto);
    await act(async () => boton("Vídeo").dispatchEvent(new MouseEvent("click", { bubbles: true })));
    // Plegada (v117, él): solo el título y la cuenta, hasta abrirla; «Abrir
    // la pantalla», fuera de lo plegado (v117.1, él).
    expect(document.body.textContent).toContain("Vídeos de este ordenador1/3");
    expect(document.body.textContent).not.toContain("logo.mp4");
    expect(document.body.querySelector("[data-abrir-pantalla]")).not.toBeNull();
    await act(async () => document.body.querySelector("[data-plegar-videos]").dispatchEvent(new MouseEvent("click", { bubbles: true })));
    const texto = document.body.textContent;
    for (const t of ["Logo", "Fotos 1", "Fotos 2", "Vídeos de este ordenador", "logo.mp4", "Abrir la pantalla", "La pantalla no está abierta"]) {
      expect(texto).toContain(t);
    }
    // Sin pantalla abierta, un botón lo dice en vez de no hacer nada.
    await act(async () => boton("Fotos 1").dispatchEvent(new MouseEvent("click", { bubbles: true })));
    expect(document.body.textContent).toContain("Ábrela en el ordenador de la tele");
    vista.desmontar();
  });

  // v115.9 (él: «cuando yo toque skin, que se me abra el panel»): la paleta
  // abre el panel también en Vídeo. v116.5: el panel flota, como «Acciones».
  // v117 (él: «un botón que diga vídeo y configuro vídeo; audio y configuro
  // audio… un único lugar de mando»): el panel elige la parte, y cada una
  // guarda su acabado, su colocación y su orden.
  it("la Apariencia elige qué parte se configura, y cada una guarda su acabado", async () => {
    conCerrojos(true);
    let vista;
    await act(async () => {
      vista = montar(<PaginaMusica data={data} />);
    });
    await soloMando();
    const pulsar = (el) => act(async () => el.dispatchEvent(new MouseEvent("click", { bubbles: true })));
    await pulsar(document.body.querySelector('[aria-label="Apariencia"]'));
    const panel = () => document.body.querySelector("[data-menu-panel]");
    expect(panel().textContent).toContain("Apariencia");
    const parteDelPanel = (texto) => [...panel().querySelectorAll("[data-parte-aspecto] button")].find((b) => b.textContent.trim() === texto);
    expect(parteDelPanel("Audio").getAttribute("aria-pressed")).toBe("true");
    // Desde el panel, «Vídeo»: la ventana lo enseña detrás.
    await pulsar(parteDelPanel("Vídeo"));
    expect(parteDelPanel("Vídeo").getAttribute("aria-pressed")).toBe("true");
    expect(document.body.textContent).toContain("Vídeos de este ordenador");
    // Los cinco en fila, con el nombre corto; y la colocación, también en Vídeo.
    expect([...panel().querySelectorAll("[data-panel-aspecto] button[title]")].map((b) => b.textContent.trim()).slice(0, 4)).toEqual(["Verde", "Champán", "Grafito", "Marfil"]);
    expect(panel().textContent).toContain("Mi imagen");
    for (const t of ["Horizontal", "Vertical", "Mover paneles"]) expect(panel().textContent).toContain(t);
    await pulsar(panel().querySelector('button[title="Grafito"]'));
    expect(JSON.parse(localStorage.getItem("multimedia-aspecto-video")).tema).toBe("grafito");
    expect(localStorage.getItem("musica-evento-aspecto")).toBeNull();
    // En Audio, lo suyo: Grafito no está marcado.
    await pulsar(parteDelPanel("Audio"));
    expect(panel().querySelector('button[title="Grafito"]').getAttribute("aria-pressed")).toBe("false");
    expect(panel().querySelector('button[title="Verde anodizado"]').getAttribute("aria-pressed")).toBe("true");
    // v116.7 (él: «la propia ventana debería de cambiar con la selección»):
    // el panel se viste con el acabado, también su título.
    const colorTitulo = () => document.body.querySelector("[data-barra-panel] span").style.color;
    const antes = colorTitulo();
    await pulsar(panel().querySelector('button[title="Champán"]'));
    expect(colorTitulo()).not.toBe(antes);
    expect(JSON.parse(localStorage.getItem("musica-evento-aspecto")).tema).toBe("champan");
    expect(JSON.parse(localStorage.getItem("multimedia-aspecto-video")).tema).toBe("grafito");
    // La X lo cierra.
    await pulsar(panel().querySelector("[data-cerrar-panel]"));
    expect(panel()).toBeNull();
    vista.desmontar();
  });

  // v117 (él: «si estoy configurando vídeo, que yo pueda mover los paneles,
  // ponerlo en vertical, ponerlo en horizontal»).
  it("en Vídeo, «Mover paneles» pone su barra a cada panel y «Horizontal» los pone en fila", async () => {
    conCerrojos(true);
    let vista;
    await act(async () => {
      vista = montar(<PaginaMusica data={data} />);
    });
    await soloMando();
    const pulsar = (el) => act(async () => el.dispatchEvent(new MouseEvent("click", { bubbles: true })));
    const boton = (texto, dentro = document.body) => [...dentro.querySelectorAll("button")].find((b) => b.textContent.trim() === texto);
    await pulsar(document.body.querySelector('[aria-label="Apariencia"]'));
    const panel = document.body.querySelector("[data-menu-panel]");
    await pulsar(boton("Vídeo", panel.querySelector("[data-parte-aspecto]")));
    const asas = () => [...document.body.querySelectorAll('[data-paneles="video"] [data-asa-panel]')].map((a) => a.dataset.asaPanel);
    expect(asas()).toEqual([]);
    await pulsar(boton("Mover paneles", panel));
    // Sin pantalla abierta no hay «Sonido del vídeo»: no sale.
    expect(asas()).toEqual(["pantalla", "botones", "videos"]);
    await pulsar(document.body.querySelector('[data-asa-panel="pantalla"] [aria-label="Moverlo después"]'));
    expect(asas()).toEqual(["botones", "pantalla", "videos"]);
    expect(JSON.parse(localStorage.getItem("multimedia-aspecto-video")).orden).toEqual(["botones", "pantalla", "sonido", "videos"]);
    // Audio no se ha movido.
    expect(localStorage.getItem("musica-evento-aspecto")).toBeNull();
    const enFila = () => document.body.querySelector('[data-paneles="video"]').className.includes("flex-wrap");
    expect(enFila()).toBe(false);
    await pulsar(boton("Horizontal", panel));
    expect(enFila()).toBe(true);
    // «Listo»: las barras se van.
    await pulsar(boton("Listo", panel));
    expect(asas()).toEqual([]);
    vista.desmontar();
  });

  // v120.1 (él: «Cuando la pantalla esté abierta el botón "Abrir
  // pantalla", debería estar resaltado y parpadeando con el nombre
  // "PANTALLA ABIERTA"»): la de ESTE ordenador, por su cerrojo.
  it("con la pantalla de este ordenador abierta, el botón dice «PANTALLA ABIERTA», en rojo y latiendo", async () => {
    let abierta = false;
    Object.defineProperty(navigator, "locks", {
      configurable: true,
      value: {
        request: async (_n, _o, alObtener) => alObtener({}),
        query: async () => ({ held: abierta ? [{ name: "pantalla-evento" }] : [], pending: [] }),
      },
    });
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    let vista;
    try {
      await act(async () => {
        vista = montar(<PaginaMusica data={data} />);
      });
      await soloMando();
      const pulsar = (el) => act(async () => el.dispatchEvent(new MouseEvent("click", { bubbles: true })));
      await pulsar([...document.body.querySelectorAll("button")].find((b) => b.textContent.trim() === "Vídeo"));
      const boton = () => document.body.querySelector("[data-abrir-pantalla]");
      expect(boton().textContent.trim()).toBe("Abrir la pantalla");
      expect(boton().className).not.toContain("pantalla-abierta-latido");
      abierta = true;
      await act(async () => vi.advanceTimersByTime(1000));
      expect(boton().textContent.trim()).toBe("PANTALLA ABIERTA");
      expect(boton().className).toContain("pantalla-abierta-latido");
      expect(boton().style.background).toContain("linear-gradient");
      // Al cerrarla, vuelve.
      abierta = false;
      await act(async () => vi.advanceTimersByTime(1000));
      expect(boton().textContent.trim()).toBe("Abrir la pantalla");
    } finally {
      vi.useRealTimers();
      vista?.desmontar();
    }
  });

  // v125 (paso 1 de la reforma de Multimedia): «Programación»
  // (ProgramacionMultimedia, dentro de PanelVideo) sustituye a «Ordenar
  // botones» (v120). Tiempos del Cronograma («1 · Recepción»),
  // sorpresas y Piloto automático; una sola fila abierta. v125.2: primero
  // la pantalla, y la principal, una para toda la noche (la que suena).
  it("«Programación»: primero la pantalla; lo de cada una, guardado en su paso; la principal, la única que suena", async () => {
    conCerrojos(true);
    const guardados = [];
    function ConEvento() {
      const [evento, setEvento] = useState({ ...data.evento, botonesVideo: null, pantallaPrincipal: null });
      const persistEvento = (e) => {
        guardados.push(e);
        setEvento(e);
      };
      return <PaginaMusica data={{ ...data, evento, persistEvento }} />;
    }
    let vista;
    await act(async () => {
      vista = montar(<ConEvento />);
    });
    await soloMando();
    const pulsar = (el) => act(async () => el.dispatchEvent(new MouseEvent("click", { bubbles: true })));
    const de = (selector) => document.body.querySelector(selector);
    await pulsar(de('[aria-label="Apariencia"]'));
    const panel = de("[data-menu-panel]");
    await pulsar([...panel.querySelectorAll("[data-parte-aspecto] button")].find((b) => b.textContent.trim() === "Vídeo"));
    expect(de("[data-programacion]")).toBeNull();
    expect(panel.querySelector("[data-ordenar-botones]").textContent).toContain("Programación");
    await pulsar(panel.querySelector("[data-ordenar-botones]"));
    // Mientras se programa, la rejilla no está: nada se pone sin querer.
    expect(de("[data-boton-video]")).toBeNull();
    const filas = (grupo) => [...document.body.querySelectorAll(`[data-grupo-programacion="${grupo}"] [data-abrir-pieza]`)].map((b) => b.querySelector("span").textContent);
    expect(filas("tiempos")).toEqual(["1 · Recepción", "2 · Cóctel", "3 · Baile"]);
    expect(filas("sorpresas")).toEqual(["Fotos 1", "Fotos 2"]);
    expect(filas("piloto")).toEqual(["Piloto automático"]);
    // La principal, de entrada la 1: la única con el altavoz verde; las
    // demás, tachado (él).
    expect(de('[data-principal="1"]').getAttribute("aria-pressed")).toBe("true");
    expect([1, 2, 3, 4].map((n) => de(`[data-principal="${n}"] [data-icono-sonido]`).dataset.iconoSonido)).toEqual(["si", "no", "no", "no"]);
    expect(de("[data-falta-sql-principal]")).toBeNull();
    // Plegadas, cada una dice en una línea qué se ve, dónde y qué suena.
    const resumenDe = (id) => de(`[data-pieza="${id}"] [data-resumen-pieza]`).textContent;
    expect(resumenDe("tiempo:1")).toBe("Piloto en todas · Pista");
    // Una sola abierta.
    await pulsar(de('[data-abrir-pieza="tiempo:1"]'));
    await pulsar(de('[data-abrir-pieza="sorpresa:fotos1"]'));
    expect([...document.body.querySelectorAll("[data-pieza-abierta]")].map((d) => d.dataset.piezaAbierta)).toEqual(["sorpresa:fotos1"]);
    // Abierta: los números de las pantallas y, pegado, el recuadro de la
    // principal, con sonido.
    await pulsar(de('[data-abrir-pieza="tiempo:1"]'));
    const recuadro = () => de('[data-pieza-abierta="tiempo:1"] [data-recuadro-pantalla]');
    expect(recuadro().dataset.recuadroPantalla).toBe("1");
    expect(recuadro().textContent).toContain("Principal");
    expect(recuadro().querySelector("[data-sonido-pantalla]").dataset.sonidoPantalla).toBe("si");
    expect(de('[data-pantalla-pieza="1-1"]').getAttribute("aria-pressed")).toBe("true");
    // Lo que se ve en la 1 y lo que suena, guardado DENTRO de su paso.
    await pulsar(de('[data-opcion="imagen-1-1-video"]'));
    await pulsar(de('[data-opcion="audio-1-video"]'));
    let bloques = guardados.at(-1).cronogramaBloques;
    expect(bloques[1]).toEqual({ texto: "Cóctel", duracionMin: 30, programa: { clave: "1", imagenes: { 1: "video", 2: "piloto", 3: "piloto", 4: "piloto" }, audio: "video" } });
    expect(bloques.map((b) => b.programa.clave)).toEqual(["0", "1", "2"]);
    expect(resumenDe("tiempo:1")).toBe("Vídeo en la 1 · Del vídeo");
    // En el ordenador, su archivo, justo debajo de lo que lo pide: el vídeo
    // bajo «Se ve» y, sin pista, ninguno bajo «Se oye».
    expect(recuadro().querySelector('[data-archivo="video-1"]').textContent).toBe("Sin cargar");
    expect(recuadro().querySelector('[data-archivo="audio-1"]')).toBeNull();
    expect([...recuadro().children].slice(1).map((l) => l.firstChild.textContent)).toEqual(["Se ve", "Archivo", "Se oye"]);
    // Otra pantalla: su recuadro, sin sonido y sin «Se oye».
    await pulsar(de('[data-pantalla-pieza="1-3"]'));
    expect(recuadro().dataset.recuadroPantalla).toBe("3");
    expect(recuadro().querySelector("[data-sonido-pantalla]").dataset.sonidoPantalla).toBe("no");
    expect(recuadro().querySelector('[data-opcion^="audio-"]')).toBeNull();
    expect(recuadro().querySelector("[data-suena-principal]").textContent).toBe("Suena la principal (la 1).");
    await pulsar(de('[data-opcion="imagen-1-3-mesas"]'));
    expect(guardados.at(-1).cronogramaBloques[1].programa.imagenes[3]).toBe("mesas");
    expect(de('[data-pantalla-pieza="1-3"]').textContent).toBe("Pantalla 3Mesas");
    // Quitarle el vídeo a la principal: suena la pista, y lo dice.
    await pulsar(de('[data-pantalla-pieza="1-1"]'));
    await pulsar(de('[data-opcion="imagen-1-1-piloto"]'));
    expect(guardados.at(-1).cronogramaBloques[1].programa.audio).toBe("mezcla");
    expect(de("[data-aviso-programacion]").textContent).toBe("El audio pasa a «Pista»: la pantalla principal (la 1) ya no enseña un vídeo.");
    // La principal pasa a la 2: guardada en el evento, y ahora suena ella.
    await pulsar(de('[data-principal="2"]'));
    expect(guardados.at(-1).pantallaPrincipal).toBe(2);
    expect([1, 2, 3, 4].map((n) => de(`[data-principal="${n}"] [data-icono-sonido]`).dataset.iconoSonido)).toEqual(["no", "si", "no", "no"]);
    expect(recuadro().querySelector("[data-sonido-pantalla]").dataset.sonidoPantalla).toBe("no");
    expect(recuadro().querySelector("[data-suena-principal]").textContent).toBe("Suena la principal (la 2).");
    vista.desmontar();
  });

  // v125.3 (su captura: «hay una norma que impide botones desiguales»,
  // 1.2.4): los botones de una línea, todos iguales; si el más largo no
  // cabe, todos en su forma corta («Marc.»).
  it("«Programación»: los botones de una línea, iguales; si no caben, abreviados", async () => {
    conCerrojos(true);
    // Medidas de mentira SOLO para la línea de botones y sus rótulos
    // medidos; lo demás mide como siempre (si no, otras pantallas guardan
    // medidas falsas y fallan las pruebas siguientes).
    const proto = HTMLElement.prototype;
    const ancho = Object.getOwnPropertyDescriptor(Element.prototype, "clientWidth");
    const ocupa = Object.getOwnPropertyDescriptor(proto, "offsetWidth");
    let anchoLinea = 400;
    const esLinea = (el) => el.style?.gridTemplateColumns?.startsWith("repeat(");
    Object.defineProperty(proto, "clientWidth", { configurable: true, get() { return esLinea(this) ? anchoLinea : ancho.get.call(this); } });
    Object.defineProperty(proto, "offsetWidth", { configurable: true, get() { return this.parentElement?.parentElement && esLinea(this.parentElement.parentElement) ? this.textContent.length * 8 : ocupa.get.call(this); } });
    let vista;
    try {
      const montarCon = async () => {
        await act(async () => {
          vista = montar(<PaginaMusica data={{ ...data, evento: { ...data.evento, botonesVideo: null, pantallaPrincipal: null } }} />);
        });
        await soloMando();
        const pulsar = (el) => act(async () => el.dispatchEvent(new MouseEvent("click", { bubbles: true })));
        await pulsar(document.body.querySelector('[aria-label="Apariencia"]'));
        const panel = document.body.querySelector("[data-menu-panel]");
        await pulsar([...panel.querySelectorAll("[data-parte-aspecto] button")].find((b) => b.textContent.trim() === "Vídeo"));
        await pulsar(panel.querySelector("[data-ordenar-botones]"));
        await pulsar(document.body.querySelector('[data-abrir-pieza="tiempo:0"]'));
      };
      const textos = () => [...document.body.querySelectorAll('[data-opcion^="imagen-0-1-"]')].map((b) => b.textContent);
      await montarCon();
      // Cabe: enteros, y la línea, cuatro columnas iguales.
      expect(textos()).toEqual(["Vídeo", "Mesas", "Marcador", "Piloto"]);
      expect(document.body.querySelector('[data-opcion="imagen-0-1-video"]').parentElement.style.gridTemplateColumns).toBe("repeat(4, minmax(0, 1fr))");
      vista.desmontar();
      // No cabe («Marcador» pide 64 + relleno y el hueco es de 50): abreviado.
      anchoLinea = 212;
      await montarCon();
      expect(textos()).toEqual(["Vídeo", "Mesas", "Marc.", "Piloto"]);
    } finally {
      vista?.desmontar();
      delete proto.clientWidth;
      Object.defineProperty(proto, "offsetWidth", ocupa);
    }
  });

  it("«Programación»: las sorpresas se renombran, se mueven, se añaden y se quitan; el Piloto, su nombre y su audio", async () => {
    conCerrojos(true);
    const guardados = [];
    function ConEvento() {
      const [evento, setEvento] = useState({ ...data.evento, botonesVideo: null });
      const persistEvento = (e) => {
        guardados.push(e.botonesVideo);
        setEvento(e);
      };
      return <PaginaMusica data={{ ...data, evento, persistEvento }} />;
    }
    let vista;
    await act(async () => {
      vista = montar(<ConEvento />);
    });
    await soloMando();
    const pulsar = (el) => act(async () => el.dispatchEvent(new MouseEvent("click", { bubbles: true })));
    const boton = (texto, dentro = document.body) => [...dentro.querySelectorAll("button")].find((b) => b.textContent.trim() === texto);
    const escribir = async (input, valor) => {
      await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, valor);
        input.dispatchEvent(new Event("input", { bubbles: true }));
      });
      await act(async () => input.dispatchEvent(new FocusEvent("focusout", { bubbles: true })));
    };
    await pulsar(document.body.querySelector('[aria-label="Apariencia"]'));
    const panel = document.body.querySelector("[data-menu-panel]");
    await pulsar(boton("Vídeo", panel.querySelector("[data-parte-aspecto]")));
    await pulsar(panel.querySelector("[data-ordenar-botones]"));
    const sorpresas = () => [...document.body.querySelectorAll('[data-grupo-programacion="sorpresas"] [data-pieza]')].map((f) => f.dataset.pieza);
    // El nombre, escribiendo encima; repetido, no se guarda y lo dice.
    await pulsar(document.body.querySelector('[data-abrir-pieza="sorpresa:fotos1"]'));
    await escribir(document.body.querySelector('[data-nombre-boton="fotos1"]'), "Nuestra historia");
    expect(guardados.at(-1).find((b) => b.clave === "fotos1").titulo).toBe("Nuestra historia");
    await pulsar(document.body.querySelector('[data-abrir-pieza="sorpresa:fotos2"]'));
    const cuantos = guardados.length;
    await escribir(document.body.querySelector('[data-nombre-boton="fotos2"]'), "nuestra HISTORIA");
    expect(guardados).toHaveLength(cuantos);
    expect(document.body.querySelector("[data-aviso-programacion]").textContent).toContain("Ya hay un botón «Nuestra historia»");
    expect(document.body.querySelector('[data-nombre-boton="fotos2"]').value).toBe("Fotos 2");
    // Las flechas: entre las sorpresas; los botones de la app, en su sitio.
    await pulsar(document.body.querySelector('[data-mover-sorpresa="fotos2-antes"]'));
    expect(sorpresas()).toEqual(["sorpresa:fotos2", "sorpresa:fotos1"]);
    expect(guardados.at(-1).map((b) => b.clave)).toEqual(["logo", "fotos2", "fotos1", "mesas", "marcador"]);
    // Sus pantallas y su audio, en su botón.
    await pulsar(document.body.querySelector('[data-opcion="audio-fotos2-ninguno"]'));
    expect(guardados.at(-1).find((b) => b.clave === "fotos2")).toMatchObject({ imagenes: { 1: "video", 2: "video", 3: "video", 4: "video" }, audio: "ninguno" });
    // Añadir: al final y ya abierta.
    await pulsar(document.body.querySelector("[data-anadir-sorpresa]"));
    const nueva = guardados.at(-1).at(-1);
    expect(sorpresas().at(-1)).toBe(`sorpresa:${nueva.clave}`);
    expect(document.body.querySelector(`[data-pieza-abierta="sorpresa:${nueva.clave}"]`)).not.toBeNull();
    // Quitar: pregunta antes.
    await pulsar(document.body.querySelector('[data-abrir-pieza="sorpresa:fotos2"]'));
    await pulsar(document.body.querySelector('[data-quitar-sorpresa="fotos2"]'));
    expect(document.body.textContent).toContain("¿Eliminar la sorpresa «Fotos 2»?");
    await pulsar(boton("Sí, eliminar"));
    expect(sorpresas()).not.toContain("sorpresa:fotos2");
    // El Piloto: su audio, sin «Del vídeo» (el Logo nunca suena).
    await pulsar(document.body.querySelector('[data-abrir-pieza="piloto:logo"]'));
    expect(document.body.querySelector('[data-opcion="audio-piloto-video"]')).toBeNull();
    await pulsar(document.body.querySelector('[data-opcion="audio-piloto-ninguno"]'));
    expect(guardados.at(-1).find((b) => b.clave === "logo").audio).toBe("ninguno");
    // «Listo»: vuelve el mando (v125.5), con los nombres nuevos.
    await pulsar(panel.querySelector("[data-ordenar-botones]"));
    expect(nombresDelMando()).toEqual(["1 · Recepción", "2 · Cóctel", "3 · Baile", "Nuestra historia", "Sorpresa 3", "Logo"]);
    vista.desmontar();
  });

  it("«Programación» sin el SQL de la v120 ni el de la v125.2: lo dice y no guarda las sorpresas ni la principal", async () => {
    conCerrojos(true);
    const guardados = [];
    let vista;
    await act(async () => {
      vista = montar(<PaginaMusica data={{ ...data, persistEvento: (e) => guardados.push(e) }} />);
    });
    await soloMando();
    const pulsar = (el) => act(async () => el.dispatchEvent(new MouseEvent("click", { bubbles: true })));
    await pulsar(document.body.querySelector('[aria-label="Apariencia"]'));
    const panel = document.body.querySelector("[data-menu-panel]");
    await pulsar([...panel.querySelectorAll("[data-parte-aspecto] button")].find((b) => b.textContent.trim() === "Vídeo"));
    await pulsar(panel.querySelector("[data-ordenar-botones]"));
    expect(document.body.querySelector("[data-aviso-programacion]").textContent).toContain("Falta subir el SQL de la versión 120");
    await pulsar(document.body.querySelector('[data-abrir-pieza="sorpresa:fotos2"]'));
    await pulsar(document.body.querySelector('[data-mover-sorpresa="fotos2-antes"]'));
    // Sin el de la v125.2, la principal es la 1 y no se cambia: lo dice.
    expect(document.body.querySelector("[data-falta-sql-principal]").textContent).toContain("Falta subir el SQL de la versión 125.2");
    await pulsar(document.body.querySelector('[data-principal="3"]'));
    expect(document.body.querySelector('[data-principal="1"]').getAttribute("aria-pressed")).toBe("true");
    expect(guardados).toEqual([]);
    vista.desmontar();
  });

  it("un colaborador con Multimedia ve los botones en el orden del anfitrión, sin «Programación»", async () => {
    conCerrojos(true);
    const evento = { ...data.evento, botonesVideo: [{ clave: "fotos1", titulo: "Historia" }, { clave: "logo", titulo: "Portada" }] };
    let vista;
    await act(async () => {
      vista = montar(<PaginaMusica data={{ ...data, esAnfitrion: false, evento }} botones={{ todo: true, mesas: true, marcador: false }} />);
    });
    await soloMando();
    const pulsar = (el) => act(async () => el.dispatchEvent(new MouseEvent("click", { bubbles: true })));
    await pulsar(document.body.querySelector('[aria-label="Apariencia"]'));
    const panel = document.body.querySelector("[data-menu-panel]");
    await pulsar([...panel.querySelectorAll("[data-parte-aspecto] button")].find((b) => b.textContent.trim() === "Vídeo"));
    expect(panel.querySelector("[data-ordenar-botones]")).toBeNull();
    // El nombre, el primer rótulo de cada botón (debajo puede ir por qué
    // está apagado).
    expect(nombresDelMando()).toEqual(["1 · Recepción", "2 · Cóctel", "3 · Baile", "Historia", "Portada"]);
    vista.desmontar();
  });

  // v117, su boceto 2: la papelera a la izquierda de cada vídeo cargado.
  it("la papelera de un vídeo cargado pregunta y lo borra de este ordenador", async () => {
    conCerrojos(true);
    let vista;
    await act(async () => {
      vista = montar(<PaginaMusica data={data} />);
    });
    await soloMando();
    const pulsar = (el) => act(async () => el.dispatchEvent(new MouseEvent("click", { bubbles: true })));
    const boton = (texto) => [...document.body.querySelectorAll("button")].find((b) => b.textContent.trim() === texto);
    await pulsar(boton("Vídeo"));
    await pulsar(document.body.querySelector("[data-plegar-videos]"));
    // Solo el que está cargado lleva papelera.
    expect([...document.body.querySelectorAll("[data-quitar-video]")].map((b) => b.dataset.quitarVideo)).toEqual(["logo"]);
    video.ordenes = [];
    await pulsar(document.body.querySelector('[data-quitar-video="logo"]'));
    expect(document.body.textContent).toContain("¿Eliminar «Logo» de este ordenador?");
    expect(almacen.borrados).toEqual([]);
    await pulsar(boton("Sí, eliminar"));
    expect(almacen.borrados).toEqual([["video", "logo"]]);
    expect(video.ordenes).toContainEqual(["recargar"]);
    expect(document.body.querySelector("[data-quitar-video]")).toBeNull();
    expect(document.body.textContent).toContain("Sin cargar");
    vista.desmontar();
  });

  it("la papelera de una pista, en el ordenador que suena, la borra del navegador", async () => {
    conCerrojos(true);
    const crearAntes = URL.createObjectURL;
    URL.createObjectURL = () => "blob:prueba";
    almacen.pistas = { 0: { nombre: "jazz-suave.mp3", datos: {} }, cortinilla: { nombre: "campanilla.mp3", datos: {} } };
    let vista;
    try {
      await act(async () => {
        vista = montar(<PaginaMusica data={data} />);
      });
      const pulsar = (el) => act(async () => el.dispatchEvent(new MouseEvent("click", { bubbles: true })));
      if (document.body.querySelector('[data-papel="audio"]').getAttribute("aria-pressed") !== "true") await pulsar(document.body.querySelector('[data-papel="audio"]'));
      if (document.body.querySelector('[data-papel="mando"]')?.getAttribute("aria-pressed") === "true") await pulsar(document.body.querySelector('[data-papel="mando"]'));
      await pulsar(document.body.querySelector("[data-confirmar-papel]"));
      const boton = (texto) => [...document.body.querySelectorAll("button")].find((b) => b.textContent.trim().startsWith(texto));
      await pulsar(boton("Pistas por bloque"));
      expect([...document.body.querySelectorAll("[data-quitar-pista]")].map((b) => b.dataset.quitarPista)).toEqual(["0", "cortinilla"]);
      await pulsar(document.body.querySelector('[data-quitar-pista="0"]'));
      expect(document.body.textContent).toContain("¿Eliminar «jazz-suave.mp3» de este ordenador?");
      await pulsar([...document.body.querySelectorAll("button")].find((b) => b.textContent.trim() === "Sí, eliminar"));
      expect(almacen.borrados).toEqual([["pista", "0"]]);
      expect([...document.body.querySelectorAll("[data-quitar-pista]")].map((b) => b.dataset.quitarPista)).toEqual(["cortinilla"]);
      vista.desmontar();
    } finally {
      URL.createObjectURL = crearAntes;
    }
  });

  // v115.2 (él: «que se abriera en multimedia como todo lo demás»):
  // «Acreditación» la pide en Vídeo, donde está el «Marcador»; ya abierta en
  // Audio, cambia sola.
  it("abierta en Audio, al pedirla desde «Acreditación» pasa sola a Vídeo", async () => {
    conCerrojos(true);
    let vista;
    await act(async () => {
      vista = montar(<PaginaMusica data={data} />);
    });
    await soloMando();
    expect(document.body.textContent).not.toContain("Vídeos de este ordenador");
    await act(async () => pedirParte("video"));
    expect(document.body.textContent).toContain("Vídeos de este ordenador");
    expect(document.body.querySelector("[data-mando-tiempos]")).not.toBeNull();
    vista.desmontar();
  });

  // v102.2 (él: «dos MacBook a la vez con el multimedia… con el mando, ahí
  // se bloqueó»): los dos obedecían cada orden y sus estados se pisaban en
  // el mando. Solo puede sonar uno.
  it("si ya suena otro ordenador, este no puede ser el que suena: lo dice y sigue preguntando", async () => {
    conCerrojos(true);
    presencia.reproductoresOtros = 1;
    let vista;
    await act(async () => {
      vista = montar(<PaginaMusica data={data} />);
    });
    const de = (sel) => document.body.querySelector(sel);
    const pulsarEn = (sel) => act(async () => de(sel).dispatchEvent(new MouseEvent("click", { bubbles: true })));
    expect(de('[data-papel="audio"]').textContent).toContain("Ya suena otro ordenador");
    await pulsarEn('[data-papel="audio"]');
    await pulsarEn("[data-confirmar-papel]");
    expect(document.body.textContent).toContain("Ya hay otro ordenador que reproduce el audio, y solo puede haber uno");
    expect(document.body.textContent).toContain("¿Qué hace este ordenador?");
    // Como mando, con uno solo que suena, todo normal.
    await soloMando();
    expect(de("[data-pregunta-papel]")).toBeNull();
    expect(de("[data-dos-reproductores]")).toBeNull();
    vista.desmontar();
  });

  it("si aun así suenan dos (los dos a la vez), el mando lo dice en rojo", async () => {
    conCerrojos(true);
    presencia.reproductoresOtros = 2;
    let vista;
    await act(async () => {
      vista = montar(<PaginaMusica data={data} />);
    });
    await soloMando();
    expect(document.body.querySelector("[data-dos-reproductores]").textContent).toContain("Hay dos ordenadores reproduciendo el sonido a la vez");
    vista.desmontar();
  });

  it("si ya hay otra abierta, lo dice y no monta un segundo reproductor", async () => {
    conCerrojos(false);
    const texto = await dibujar();
    expect(texto).toContain("Multimedia ya está abierta");
    expect(texto).not.toContain("¿Qué hace este ordenador?");
  });

  // v125.5 (él, su boceto): un botón por tiempo del Cronograma; tocarlo pone
  // en cada pantalla lo programado, todas a la vez, y suena la principal.
  it("el mando por tiempos: qué enseña cada pantalla, qué suena, lo que falta en cada botón; un tiempo, en todas a la vez", async () => {
    conCerrojos(true);
    video.ordenes.length = 0;
    // El Cóctel: su vídeo en la principal, con su sonido.
    const bloques = [
      { texto: "Recepción", duracionMin: 15 },
      { texto: "Cóctel", duracionMin: 30, programa: { imagenes: { 1: "video", 2: "piloto", 3: "piloto", 4: "piloto" }, audio: "video" } },
      { texto: "Baile", duracionMin: 140 },
    ];
    const vista = await mandoPorTiempos({ cronogramaBloques: bloques });
    // La 1 no tiene el vídeo del Cóctel ni la pista del Baile; la 2, ni el
    // Logo.
    const version = VERSION_APP;
    const a = { aparato: "a", version, numero: 1, poniendo: "logo", hay: { logo: true, 1: false }, hayPista: { 0: true, 2: false, logo: true }, puedeSonar: true, sonido: true, muestra: "piloto" };
    const b = { aparato: "b", version, numero: 2, poniendo: "logo", hay: { logo: false }, puedeSonar: true, sonido: false, muestra: "piloto" };
    await act(async () => {
      video.estado(a);
      video.estado(b);
    });
    expect(de("[data-ahora]").textContent).toBe("Ahora: nada todavía");
    expect(cajas()).toEqual([
      ["1", "Piloto"],
      ["2", "Piloto"],
      ["3", "Sin abrir"],
      ["4", "Sin abrir"],
    ]);
    expect(de('[data-caja-pantalla="1"]').dataset.principal).toBe("true");
    expect(de("[data-suena]").textContent).toBe("Nada todavía: toca un tiempo.");
    const nota = (id) => de(`[data-pieza="${id}"] [data-nota-pieza]`)?.textContent ?? null;
    expect(nota("tiempo:0")).toBe("Falta en la 2");
    expect(nota("tiempo:1")).toBe("Falta en la 1 y 2");
    expect(nota("tiempo:2")).toBe("Falta en la 1 y 2");
    expect(nota("piloto:logo")).toBe("Falta en la 2");
    // Sin «Sonido del vídeo»: el volumen es el de la principal.
    expect(de("[data-sonido-pantalla]")).toBeNull();
    expect(de("[data-volumen-principal]").textContent).toContain("Volumen · suena la pantalla 1");
    // Tocar el Cóctel: lo programado, a todas, a la misma hora.
    const antes = Date.now();
    await pulsar(de('[data-pieza="tiempo:1"]'));
    const orden = video.ordenes.find(([accion]) => accion === "momento");
    expect(orden[1]).toMatchObject({ tipo: "tiempo", clave: "1", rotulo: "2 · Cóctel", principal: 1, audio: "video", imagenes: { 1: "video", 2: "piloto" } });
    expect(orden[2].a).toBeGreaterThanOrEqual(antes + 1000);
    // El mando lo enseña ya, sin esperar a las pantallas: partido.
    expect(de('[data-pieza-puesta="tiempo:1"]')).not.toBeNull();
    expect(de("[data-ahora]").textContent).toBe("Ahora: 2 · Cóctel");
    expect(de("[data-desde]").textContent).toMatch(/^desde las \d{2}:\d{2}$/);
    // Lo cuentan las pantallas.
    const momento = orden[1];
    const tiempo = { clave: "1", rotulo: "2 · Cóctel", indice: 1, desde: momento.desde };
    await act(async () => {
      video.estado({ ...a, poniendo: "1", hay: { logo: true, 1: true }, momento, tiempo, muestra: "video", suena: "video" });
      video.estado({ ...b, momento, tiempo });
    });
    expect(cajas().slice(0, 2)).toEqual([
      ["1", "Vídeo"],
      ["2", "Piloto"],
    ]);
    expect(de("[data-suena]").textContent).toBe("Suena la 1: el sonido de «Cóctel».");
    vista.desmontar();
  });

  // v125.5: tocar un tiempo lo apunta en Tiempo real (el día del evento o
  // en Modo Pruebas), como marcarlo en el Cronograma; los saltados, también.
  // Volver atrás quita las marcas de después (él).
  it("tocar un tiempo lo apunta en Tiempo real; volver atrás quita las de después", async () => {
    conCerrojos(true);
    const marcas = [];
    const marcarTiempoReal = vi.fn(async (paso, hora, anterior) => {
      marcas.push([paso, hora, anterior]);
      return { aviso: "" };
    });
    const pantalla = { aparato: "a", version: VERSION_APP, numero: 1, poniendo: "logo", hay: { logo: true }, puedeSonar: true };
    // Sin marcas: el Cóctel apunta la Recepción y el Cóctel, uno tras otro.
    let vista = await mandoPorTiempos({ modoPruebasActivo: true, cronogramaReales: {} }, { marcarTiempoReal });
    await act(async () => video.estado(pantalla));
    await pulsar(de('[data-pieza="tiempo:1"]'));
    const [recepcion, coctel, baile] = idsDePasos(data.evento.cronogramaBloques);
    expect(marcas.map(([paso, , anterior]) => [paso, anterior])).toEqual([
      [recepcion, null],
      [coctel, recepcion],
    ]);
    expect(Date.parse(marcas[1][1])).toBeGreaterThan(Date.parse(marcas[0][1]));
    vista.desmontar();
    // Hasta el Baile marcado, con su hora en cada botón: tocar la Recepción
    // quita el Baile y el Cóctel.
    marcas.length = 0;
    const reales = { [recepcion]: "2026-12-11T18:00:00Z", [coctel]: "2026-12-11T18:20:00Z", [baile]: "2026-12-11T18:55:00Z" };
    vista = await mandoPorTiempos({ modoPruebasActivo: true, cronogramaReales: reales }, { marcarTiempoReal });
    await act(async () => video.estado(pantalla));
    expect(de('[data-pieza="tiempo:1"] [data-nota-pieza]').textContent).toBe(" 18:20");
    await pulsar(de('[data-pieza="tiempo:0"]'));
    expect(marcas.map(([paso, hora]) => [paso, hora])).toEqual([
      [baile, null],
      [coctel, null],
    ]);
    // La Recepción no vuelve a empezar: desde su hora real, la de Tiempo real.
    expect(video.ordenes.filter(([accion]) => accion === "momento").at(-1)[1].desde).toBe(reales[recepcion]);
    expect(de("[data-desde]").textContent).toBe("desde las 18:00");
    vista.desmontar();
    // Fuera del día y sin Modo Pruebas, no apunta nada.
    marcas.length = 0;
    vista = await mandoPorTiempos({ cronogramaReales: {} }, { marcarTiempoReal });
    await act(async () => video.estado(pantalla));
    video.ordenes.length = 0;
    await pulsar(de('[data-pieza="tiempo:2"]'));
    expect(marcas).toEqual([]);
    expect(video.ordenes.map(([accion]) => accion)).toContain("momento");
    vista.desmontar();
  });

  // v113.2 (él): «no tiene para subir volumen y no puedo diferenciar si el
  // vídeo está parado o en marcha». v115.7 (él, boceto 3): el que se ve,
  // partido en ⏮ | ⏸ / ▶. v125.5: con el mando por tiempos, la barra es la
  // de una sorpresa; el tiempo de debajo, con «Ahora», vuelve a lo suyo.
  it("una sorpresa: partida, si va o está en pausa, por dónde va, pausar/reanudar en todas y el volumen de la principal; su tiempo, «Ahora»", async () => {
    conCerrojos(true);
    video.ordenes.length = 0;
    const vista = await mandoPorTiempos();
    const coctel = { tipo: "tiempo", clave: "1", rotulo: "2 · Cóctel", indice: 1 };
    const sorpresa = { tipo: "sorpresa", clave: "fotos1", rotulo: "Fotos 1", titulo: "Fotos 1" };
    const pantalla = (extra) => ({
      aparato: "a",
      version: VERSION_APP,
      numero: 1,
      poniendo: "fotos1",
      hay: { logo: true, fotos1: true, fotos2: true, 1: true },
      puedeSonar: true,
      sonido: true,
      pausado: false,
      posicion: 72,
      duracion: 220,
      volumen: 80,
      silenciado: false,
      momento: sorpresa,
      tiempo: coctel,
      muestra: "video",
      suena: "video",
      ...extra,
    });
    // Tocar la sorpresa: encima, y al acabar, el Piloto.
    await act(async () => video.estado(pantalla({ poniendo: "logo", momento: coctel, muestra: "piloto", suena: "pista" })));
    expect(de("[data-transporte-video]")).toBeNull();
    await pulsar(de('[data-pieza="sorpresa:fotos1"]'));
    const orden = video.ordenes.find(([accion]) => accion === "momento");
    expect(orden[1]).toMatchObject({ tipo: "sorpresa", clave: "fotos1", alAcabar: { tipo: "piloto", clave: "logo" } });
    await act(async () => video.estado(pantalla()));
    expect(de("[data-estado-video]").textContent).toBe("Fotos 1 · En marcha");
    expect(de("[data-tiempo-video]").textContent).toBe("1:12 / 3:40");
    expect(de('[data-pieza-puesta="sorpresa:fotos1"] [data-principio-video]')).not.toBeNull();
    const enMarcha = () => de('[data-alternar-pieza="sorpresa:fotos1"]').getAttribute("data-en-marcha");
    const resaltado = () => de('[data-alternar-pieza="sorpresa:fotos1"] svg[data-resaltado="true"]').getAttribute("class");
    expect(enMarcha()).toBe("true");
    expect(resaltado()).toContain("lucide-pause");
    // Su tiempo sigue debajo, con «Ahora».
    expect(de('[data-pieza="tiempo:1"]').getAttribute("aria-pressed")).toBe("true");
    expect(de('[data-pieza="tiempo:1"] [data-nota-pieza]').textContent).toBe("Ahora");
    expect(de("[data-suena]").textContent).toBe("Suena la 1: el sonido de «Fotos 1».");
    // Pausar, en todas.
    await pulsar(de('[data-alternar-pieza="sorpresa:fotos1"]'));
    expect(video.ordenes).toContainEqual(["pausa"]);
    await act(async () => video.estado(pantalla({ pausado: true })));
    expect(de("[data-estado-video]").textContent).toBe("Fotos 1 · En pausa");
    expect(enMarcha()).toBe("false");
    expect(resaltado()).toContain("lucide-play");
    // Reanudar: desde el mismo punto, a la misma hora, en las que enseñan
    // ese vídeo.
    await pulsar(de('[data-alternar-pieza="sorpresa:fotos1"]'));
    const reanudar = video.ordenes.find(([accion]) => accion === "reanudar");
    expect(reanudar[2]).toMatchObject({ desde: 72, clave: "fotos1" });
    expect(reanudar[2].a).toBeGreaterThan(Date.now());
    // ⏮: al principio, en todas a la vez.
    await pulsar(de("[data-principio-video]"));
    expect(video.ordenes.find(([accion]) => accion === "principio")[2].a).toBeGreaterThan(Date.now());
    // El volumen de la principal: + sube un paso, y silenciar.
    expect(de("[data-cifra-volumen-video]").textContent).toBe("80%");
    await act(async () => de('[data-paso-volumen-video="1"]').dispatchEvent(new MouseEvent("pointerdown", { bubbles: true })));
    await act(async () => de('[data-paso-volumen-video="1"]').dispatchEvent(new MouseEvent("pointerup", { bubbles: true })));
    expect(video.ordenes).toContainEqual(["volumen", 82]);
    expect(de("[data-cifra-volumen-video]").textContent).toBe("82%");
    await pulsar(de('[aria-label="Silenciar"]'));
    expect(video.ordenes).toContainEqual(["silencio", true]);
    // Tocar su tiempo («Ahora»): vuelve a lo programado.
    video.ordenes.length = 0;
    await pulsar(de('[data-pieza="tiempo:1"]'));
    expect(video.ordenes.find(([accion]) => accion === "momento")[1]).toMatchObject({ tipo: "tiempo", clave: "1" });
    // El Piloto: en todas.
    await pulsar(de('[data-pieza="piloto:logo"]'));
    expect(video.ordenes.filter(([accion]) => accion === "momento").at(-1)[1]).toMatchObject({ tipo: "piloto", clave: "logo" });
    vista.desmontar();
  });

  // v113.3 (él): «se ve el botón siempre en pausa aunque esté
  // reproduciendo»: su pantalla seguía con la versión de antes.
  it("si una pantalla sigue con una versión anterior, el mando lo dice el primero", async () => {
    conCerrojos(true);
    let vista;
    await act(async () => {
      vista = montar(<PaginaMusica data={data} />);
    });
    await soloMando();
    const boton = (texto) => [...document.body.querySelectorAll("button")].find((b) => b.textContent.trim() === texto);
    await act(async () => boton("Vídeo").dispatchEvent(new MouseEvent("click", { bubbles: true })));
    await act(async () => video.estado({ aparato: "a", numero: 1, poniendo: "logo", hay: { logo: true, fotos1: true, fotos2: true } }));
    expect(document.body.querySelector("[data-avisos-pantallas]").textContent).toContain("La pantalla 1 tiene una versión anterior: cuando no se esté viendo nada importante, haz clic en ella, recárgala");
    vista.desmontar();
  });

  // v114 (él): «llamar a los acomodadores según el listado de acomodadores
  // por la pantalla… una pantalla para cada mesa».
  it("la pantalla está pero no cuenta nada (el móvil vuelve de estar bloqueado): «aún no contesta», nunca lo de la cuenta del anfitrión (v121.2)", async () => {
    conCerrojos(true);
    presencia.pantalla = true;
    video.ordenes.length = 0;
    let vista;
    await act(async () => {
      vista = montar(<PaginaMusica data={data} />);
    });
    await soloMando();
    const boton = (texto) => [...document.body.querySelectorAll("button")].find((b) => b.textContent.trim() === texto);
    const pulsar = (el) => act(async () => el.dispatchEvent(new MouseEvent("click", { bubbles: true })));
    await pulsar(boton("Vídeo"));
    video.ordenes.length = 0;
    for (const sel of ['[data-pieza="tiempo:0"]', '[data-pieza="piloto:logo"]']) {
      await pulsar(document.body.querySelector(sel));
      expect(document.body.textContent).toContain("La pantalla aún no contesta");
      expect(document.body.textContent).not.toContain("cuenta del anfitrión");
      await pulsar(boton("Entendido"));
    }
    // Le pide que cuente, y no manda nada más.
    const acciones = video.ordenes.map(([accion]) => accion);
    expect(acciones).toContain("pedirEstado");
    expect(acciones.every((a) => a === "pedirEstado")).toBe(true);
    vista.desmontar();
  });

  // v125.5: el mando de solo «Mesas» (el del capitán) sigue como era.
  it("solo «Mesas»: la primera en todas a la vez, Anterior / Siguiente y Terminar", async () => {
    conCerrojos(true);
    video.ordenes.length = 0;
    let vista;
    await act(async () => {
      vista = montar(<PaginaMusica data={data} botones={{ todo: false, mesas: true, marcador: false }} />);
    });
    const titulos = ["Mesa 9", "Mesa 4", "Equipo"];
    const pantalla = (extra) => ({ aparato: "a", version: VERSION_APP, numero: 1, poniendo: "logo", hay: { logo: true, fotos1: true, fotos2: true }, sonido: false, puedeSonar: true, mesas: { titulos, indice: null }, ...extra });
    // Sin ninguna con los nombres: lo dice al pulsar y no manda nada.
    await act(async () => video.estado(pantalla({ mesas: null })));
    await pulsar(de("[data-empezar-mesas]"));
    expect(document.body.textContent).toContain("Las pantallas no tienen los nombres");
    expect(video.ordenes.some(([accion]) => accion === "mesas")).toBe(false);
    // La 1 con los nombres y la 2 sin ellos (abierta con otra cuenta).
    await act(async () => {
      video.estado(pantalla());
      video.estado(pantalla({ aparato: "b", numero: 2, mesas: null }));
    });
    const antes = Date.now();
    await pulsar(de("[data-empezar-mesas]"));
    const primera = video.ordenes.find(([accion]) => accion === "mesas");
    expect(primera.slice(0, 2)).toEqual(["mesas", 0]);
    expect(primera[2].a).toBeGreaterThanOrEqual(antes + 1000);
    // El mando lo enseña ya, sin esperar a la pantalla; el transporte, fuera.
    expect(de("[data-empezar-mesas]").getAttribute("aria-pressed")).toBe("true");
    expect(de("[data-mesa-en-pantalla]").textContent).toBe("Mesa 9");
    expect(de("[data-cuenta-mesas]").textContent).toBe("1 de 3");
    expect(de("[data-resumen-pantallas]").textContent).toBe("En pantalla: Mesa 9 · 2 pantallas");
    expect(de("[data-transporte-video]")).toBeNull();
    expect(de('[data-paso-mesa="-1"]').disabled).toBe(true);
    // Siguiente, dos veces seguidas: la 4 y el Equipo, la última.
    await pulsar(de('[data-paso-mesa="1"]'));
    await pulsar(de('[data-paso-mesa="1"]'));
    expect(video.ordenes.filter(([accion]) => accion === "mesas").map(([, valor]) => valor)).toEqual([0, 1, 2]);
    expect(de("[data-mesa-en-pantalla]").textContent).toBe("Equipo");
    expect(de('[data-paso-mesa="1"]').disabled).toBe(true);
    // Terminar: vuelve al Logo en todas.
    await pulsar(de("[data-terminar-mesas]"));
    expect(video.ordenes.filter(([accion]) => accion === "terminarMesas").map((o) => o.slice(0, 2))).toEqual([["terminarMesas", null]]);
    expect(de("[data-llamada-mesas]")).toBeNull();
    // v115.4: se llama «Acomodación»; ▶ la empieza y ■ la termina.
    expect(de("[data-empezar-mesas]").textContent).toBe("Acomodación");
    expect(de("[data-empezar-mesas] svg").getAttribute("class")).toContain("lucide-play");
    await pulsar(de("[data-empezar-mesas]"));
    expect(de("[data-empezar-mesas] svg").getAttribute("class")).toContain("lucide-square");
    await pulsar(de("[data-empezar-mesas]"));
    expect(video.ordenes.filter(([accion]) => accion === "terminarMesas")).toHaveLength(2);
    expect(de("[data-llamada-mesas]")).toBeNull();
    vista.desmontar();
  });

  it("lo que cuenta la pantalla manda: si ya está llamando, el mando lo enseña", async () => {
    conCerrojos(true);
    let vista;
    await act(async () => {
      vista = montar(<PaginaMusica data={data} />);
    });
    await soloMando();
    const boton = (texto) => [...document.body.querySelectorAll("button")].find((b) => b.textContent.trim() === texto);
    await act(async () => boton("Vídeo").dispatchEvent(new MouseEvent("click", { bubbles: true })));
    await act(async () =>
      video.estado({ aparato: "a", version: VERSION_APP, numero: 1, poniendo: "logo", hay: { logo: true, fotos1: true, fotos2: true }, mesas: { titulos: ["Mesa 9", "Mesa 4"], indice: 1 } })
    );
    expect(document.body.querySelector("[data-mesa-en-pantalla]").textContent).toBe("Mesa 4");
    expect(document.body.querySelector("[data-cuenta-mesas]").textContent).toBe("2 de 2");
    vista.desmontar();
  });

  // v125.5: con el mando por tiempos, las mesas salen al tocar el tiempo que
  // las tiene programadas (la Acomodación); Anterior / Siguiente, igual, y
  // sin Terminar: lo quita el siguiente tiempo. El marcador, igual: dónde
  // sale lo dice la Programación; aquí, solo su estilo.
  it("por tiempos: las mesas y el marcador, los del tiempo; Anterior / Siguiente sin Terminar, y el estilo del marcador", async () => {
    conCerrojos(true);
    video.ordenes.length = 0;
    const bloques = [
      { texto: "Acreditación", duracionMin: 15 },
      { texto: "Acomodación", duracionMin: 20 },
    ];
    const vista = await mandoPorTiempos({ cronogramaBloques: bloques });
    const titulos = ["Mesa 9", "Mesa 4", "Equipo"];
    const pantalla = (extra) => ({ aparato: "a", version: VERSION_APP, numero: 1, poniendo: "logo", hay: { logo: true }, puedeSonar: true, mesas: { titulos, indice: null }, marcador: { en: null, estilo: "relleno" }, ...extra });
    await act(async () => {
      video.estado(pantalla());
      video.estado(pantalla({ aparato: "b", numero: 2, mesas: null, marcador: null }));
    });
    expect(de("[data-avisos-pantallas]").textContent).toBe("La pantalla 2 no tiene los nombres para las mesas y el marcador: ábrela con la cuenta del anfitrión (los nombres solo los ve él).");
    // La Acreditación: el marcador en la 1 (lo programado por defecto).
    await pulsar(de('[data-pieza="tiempo:0"]'));
    expect(video.ordenes.find(([accion]) => accion === "momento")[1].imagenes).toMatchObject({ 1: "marcador", 2: "piloto" });
    const acreditacion = { tipo: "tiempo", clave: "0", rotulo: "1 · Acreditación", indice: 0 };
    await act(async () => video.estado(pantalla({ momento: acreditacion, tiempo: acreditacion, muestra: "marcador" })));
    expect(cajas()[0]).toEqual(["1", "Marcador"]);
    expect(de("[data-marcador-pantalla]")).toBeNull();
    await pulsar(de('[data-estilo-pantalla="borde"]'));
    expect(video.ordenes).toContainEqual(["estiloMarcador", "borde"]);
    // La Acomodación: las mesas en todas.
    await pulsar(de('[data-pieza="tiempo:1"]'));
    expect(video.ordenes.filter(([accion]) => accion === "momento").at(-1)[1].imagenes).toMatchObject({ 1: "mesas", 2: "mesas" });
    const acomodacion = { tipo: "tiempo", clave: "1", rotulo: "2 · Acomodación", indice: 1 };
    await act(async () => video.estado(pantalla({ momento: acomodacion, tiempo: acomodacion, muestra: "mesas", mesas: { titulos, indice: 0 } })));
    expect(de("[data-tarjeta-marcador]")).toBeNull();
    expect(cajas()[0]).toEqual(["1", "Mesas"]);
    expect(de("[data-mesa-en-pantalla]").textContent).toBe("Mesa 9");
    expect(de("[data-cuenta-mesas]").textContent).toBe("1 de 3");
    expect(de('[data-paso-mesa="-1"]').disabled).toBe(true);
    expect(de("[data-terminar-mesas]")).toBeNull();
    await pulsar(de('[data-paso-mesa="1"]'));
    expect(video.ordenes.filter(([accion]) => accion === "mesas").map((o) => o.slice(0, 2))).toEqual([["mesas", 1]]);
    expect(de("[data-mesa-en-pantalla]").textContent).toBe("Mesa 4");
    vista.desmontar();
  });

  // v114.1 (él): «permiso para el capitán de acomodadores en multimedia
  // pero solo botón 4… cuando se active "Acomodación"».
  it("el capitán (solo «Llamar a las mesas»): solo «Mesas», apagado hasta que se marca «Acomodación»", async () => {
    conCerrojos(true);
    video.ordenes.length = 0;
    const bloques = [{ texto: "Recepción", duracionMin: 15 }, { texto: "Acomodación", duracionMin: 20 }];
    const delCapitan = (reales) => ({ ...data, esAnfitrion: false, evento: { ...data.evento, cronogramaBloques: bloques, cronogramaReales: reales } });
    const DEL_CAPITAN = { todo: false, mesas: true, marcador: false };
    let vista;
    await act(async () => {
      vista = montar(<PaginaMusica data={delCapitan({})} botones={DEL_CAPITAN} />);
    });
    const de = (sel) => document.body.querySelector(sel);
    const pulsar = (el) => act(async () => el.dispatchEvent(new MouseEvent("click", { bubbles: true })));
    // Ni Audio ni los vídeos: directo al Vídeo con solo «Mesas».
    const botones = () => [...document.body.querySelectorAll("button")].map((b) => b.textContent.trim());
    expect(botones()).not.toContain("Audio");
    expect(botones()).not.toContain("Fotos 1");
    await act(async () => video.estado({ aparato: "a", version: VERSION_APP, numero: 1, poniendo: "logo", hay: { logo: true, fotos1: true, fotos2: true }, mesas: { titulos: ["Mesa 9", "Mesa 4"], indice: null } }));
    expect(de("[data-sonido-pantalla]")).toBeNull();
    expect(de("[data-empezar-mesas]").textContent).toContain("Acomodación");
    expect(de("[data-mesas-apagadas]").textContent).toBe("Se enciende en Tiempo real");
    await pulsar(de("[data-empezar-mesas]"));
    expect(document.body.textContent).toContain("Se enciende cuando se marque «Acomodación» en Tiempo real.");
    expect(video.ordenes.some(([accion]) => accion === "mesas")).toBe(false);
    vista.desmontar();
    // Marcada «Acomodación»: encendido.
    await act(async () => {
      vista = montar(<PaginaMusica data={delCapitan({ "paso:acomodacion": "2026-12-11T19:02:00Z" })} botones={DEL_CAPITAN} />);
    });
    await act(async () => video.estado({ aparato: "a", version: VERSION_APP, numero: 1, poniendo: "logo", hay: { logo: true, fotos1: true, fotos2: true }, mesas: { titulos: ["Mesa 9", "Mesa 4"], indice: null } }));
    expect(de("[data-mesas-apagadas]")).toBeNull();
    await pulsar(de("[data-empezar-mesas]"));
    expect(video.ordenes.find(([accion]) => accion === "mesas").slice(0, 2)).toEqual(["mesas", 0]);
    expect(de("[data-mesa-en-pantalla]").textContent).toBe("Mesa 9");
    vista.desmontar();
  });

  // v115 (él): «solo en una se pueda ver el marcador, las demás el logo…
  // solo lo podrá activar el que tenga permiso en permisos… se apaga con
  // Cóctel».
  const pantallaConMarcador = (extra) => ({
    aparato: "a",
    version: VERSION_APP,
    numero: 1,
    poniendo: "logo",
    hay: { logo: true, fotos1: true, fotos2: true },
    puedeSonar: true,
    mesas: { titulos: ["Mesa 9"], indice: null },
    marcador: { en: null, estilo: "relleno" },
    ...extra,
  });

  // v125.5: con el permiso del marcador (sin Multimedia entero), como era.
  it("solo «Marcador»: se elige la pantalla y el estilo, y «Ninguna» lo quita", async () => {
    conCerrojos(true);
    video.ordenes.length = 0;
    let vista;
    await act(async () => {
      vista = montar(<PaginaMusica data={data} botones={{ todo: false, mesas: false, marcador: true }} />);
    });
    await act(async () => {
      video.estado(pantallaConMarcador());
      video.estado(pantallaConMarcador({ aparato: "b", numero: 2 }));
    });
    expect(de("[data-tarjeta-marcador]")).toBeNull();
    await pulsar(de("[data-empezar-marcador]"));
    // Con dos pantallas, hay que elegir: aún no manda nada.
    expect(video.ordenes.some(([accion]) => accion === "marcador")).toBe(false);
    expect([...document.body.querySelectorAll("[data-marcador-pantalla]")].map((b) => b.dataset.marcadorPantalla)).toEqual(["ninguna", "1", "2"]);
    expect(de("[data-aviso-marcador]").textContent).toBe("Se quita solo al marcar «Cóctel» en Tiempo real.");
    await pulsar(de('[data-marcador-pantalla="2"]'));
    const orden = video.ordenes.find(([accion]) => accion === "marcador");
    expect(orden.slice(0, 2)).toEqual(["marcador", 2]);
    expect(orden[2].estilo).toBe("relleno");
    expect(de("[data-empezar-marcador]").getAttribute("aria-pressed")).toBe("true");
    expect(de("[data-resumen-pantallas]").textContent).toBe("En pantalla: Logo · marcador en la 2 · 2 pantallas");
    await pulsar(de('[data-estilo-pantalla="borde"]'));
    expect(video.ordenes.filter(([accion]) => accion === "marcador").at(-1).slice(0, 2)).toEqual(["marcador", 2]);
    expect(video.ordenes.filter(([accion]) => accion === "marcador").at(-1)[2].estilo).toBe("borde");
    await pulsar(de('[data-marcador-pantalla="ninguna"]'));
    expect(video.ordenes.filter(([accion]) => accion === "marcador").at(-1).slice(0, 2)).toEqual(["marcador", null]);
    expect(de("[data-tarjeta-marcador]")).toBeNull();
    // v115.4: puesto, su ■ lo quita sin abrir nada.
    await pulsar(de("[data-empezar-marcador]"));
    await pulsar(de('[data-marcador-pantalla="1"]'));
    expect(de("[data-empezar-marcador] svg").getAttribute("class")).toContain("lucide-square");
    await pulsar(de("[data-empezar-marcador]"));
    expect(video.ordenes.filter(([accion]) => accion === "marcador").at(-1).slice(0, 2)).toEqual(["marcador", null]);
    expect(de("[data-tarjeta-marcador]")).toBeNull();
    expect(de("[data-empezar-marcador] svg").getAttribute("class")).toContain("lucide-play");
    vista.desmontar();
  });

  it("solo «Marcador», con una sola pantalla va directo a ella; marcado «Cóctel», apagado", async () => {
    conCerrojos(true);
    video.ordenes.length = 0;
    const conCoctel = (reales) => ({ ...data, evento: { ...data.evento, cronogramaReales: reales } });
    let vista;
    await act(async () => {
      vista = montar(<PaginaMusica data={conCoctel({})} botones={{ todo: false, mesas: false, marcador: true }} />);
    });
    await act(async () => video.estado(pantallaConMarcador()));
    await pulsar(de("[data-empezar-marcador]"));
    expect(video.ordenes.find(([accion]) => accion === "marcador").slice(0, 2)).toEqual(["marcador", 1]);
    vista.desmontar();
    video.ordenes.length = 0;
    await act(async () => {
      vista = montar(<PaginaMusica data={conCoctel({ "paso:coctel": "2026-12-11T18:20:00Z" })} botones={{ todo: false, mesas: false, marcador: true }} />);
    });
    await act(async () => video.estado(pantallaConMarcador({ marcador: { en: 1, estilo: "relleno" } })));
    expect(de("[data-marcador-terminado]").textContent).toBe("Se quitó con «Cóctel»");
    expect(de("[data-empezar-marcador]").getAttribute("aria-pressed")).toBe("false");
    expect(de("[data-tarjeta-marcador]")).toBeNull();
    await pulsar(de("[data-empezar-marcador]"));
    expect(document.body.textContent).toContain("La acreditación ha terminado");
    expect(video.ordenes.some(([accion]) => accion === "marcador")).toBe(false);
    vista.desmontar();
  });

  it("solo con el permiso del marcador: solo «Marcador»; sin él, ni el anfitrión ve otro botón de más", async () => {
    conCerrojos(true);
    let vista;
    await act(async () => {
      vista = montar(<PaginaMusica data={{ ...data, esAnfitrion: false }} botones={{ todo: false, mesas: false, marcador: true }} />);
    });
    const botones = () => [...document.body.querySelectorAll("button")].map((b) => b.textContent.trim());
    expect(botones()).not.toContain("Audio");
    expect(botones()).not.toContain("Fotos 1");
    expect(document.body.querySelector("[data-empezar-mesas]")).toBeNull();
    expect(document.body.querySelector("[data-empezar-marcador]")).not.toBeNull();
    vista.desmontar();
    // Multimedia entera (el DJ): el mando por tiempos, sin los de antes.
    await act(async () => {
      vista = montar(<PaginaMusica data={{ ...data, esAnfitrion: false }} botones={{ todo: true, mesas: true, marcador: false }} />);
    });
    await soloMando();
    await act(async () => [...document.body.querySelectorAll("button")].find((b) => b.textContent.trim() === "Vídeo").dispatchEvent(new MouseEvent("click", { bubbles: true })));
    expect(document.body.querySelector("[data-mando-tiempos]")).not.toBeNull();
    expect(document.body.querySelector("[data-empezar-mesas]")).toBeNull();
    expect(document.body.querySelector("[data-empezar-marcador]")).toBeNull();
    vista.desmontar();
  });

  // v115.1 (él: «está el botón pero no lo abre»): una pantalla abierta antes
  // de publicar no conoce el marcador. Lo dice, en vez de no hacer nada o de
  // decir que le faltan los nombres.
  it("«Marcador» con la pantalla en una versión anterior: dice que la cierre y la vuelva a abrir", async () => {
    conCerrojos(true);
    video.ordenes.length = 0;
    let vista;
    await act(async () => {
      vista = montar(<PaginaMusica data={data} botones={{ todo: false, mesas: false, marcador: true }} />);
    });
    // La de antes no cuenta nada del marcador y lleva otro número de versión.
    await act(async () => video.estado({ aparato: "a", version: "114.1", numero: 1, poniendo: "logo", hay: { logo: true, fotos1: true, fotos2: true }, mesas: { titulos: ["Mesa 9"], indice: null } }));
    await pulsar(de("[data-empezar-marcador]"));
    expect(document.body.textContent).toContain("La pantalla tiene una versión anterior");
    expect(document.body.textContent).toContain("recárgala (Comando + R en el Mac)");
    expect(document.body.textContent).not.toContain("no tienen los nombres");
    expect(video.ordenes.some(([accion]) => accion === "marcador")).toBe(false);
    vista.desmontar();
  });
});

