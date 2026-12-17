// La página de Música (?musica), DIBUJADA de verdad, con la ventana de
// Música dentro. Lo que sale de la pantalla (el canal del mando, el
// almacén de pistas del navegador, el fondo en Supabase) se simula: aquí
// se comprueba que la página y la ventana se pueden abrir.
import { describe, it, expect, vi, afterEach } from "vitest";
import { act, useState } from "react";
import { montar as montarDeVerdad } from "../pruebas/dibujar";
import { idsDePasos } from "../lib/horasCronograma";

// Cuántos OTROS aparatos del canal dicen que suenan (v102.2).
// `conectado` y `salida` (v126): si el canal oye, y lo que contesta la otra
// vía.
const presencia = vi.hoisted(() => ({ reproductoresOtros: 0, pantalla: false, conectado: true, salida: "ok" }));
// El canal del vídeo (v113): lo que cuentan las pantallas y las órdenes.
const video = vi.hoisted(() => ({ estado: null, ordenes: [] }));
// El de la música: las órdenes del mando (v119.2, los ajustes del micro).
const musica = vi.hoisted(() => ({ ordenes: [] }));
vi.mock("../lib/useMandoMusica", () => ({
  CANAL_VIDEO: "video-evento",
  useMandoMusica: ({ canal, onEstado } = {}) => {
    if (canal === "video-evento") video.estado = onEstado;
    return {
    conectado: presencia.conectado,
    estadoCanal: "SUBSCRIBED",
    detalleCanal: "",
    hayReproductor: presencia.reproductoresOtros > 0,
    hayMando: false,
    hayPantalla: presencia.pantalla,
    reproductoresOtros: presencia.reproductoresOtros,
    enviarOrden: (...orden) => {
      (canal === "video-evento" ? video : musica).ordenes.push(orden);
      return orden[3]?.porLaWeb ? Promise.resolve(presencia.salida) : undefined;
    },
    enviarEstado: () => {},
    };
  },
}));
// Lo guardado en el navegador; las papeleras (v117) apuntan lo que borran.
const almacen = vi.hoisted(() => ({ pistas: {}, videos: null, borrados: [] }));
vi.mock("../lib/almacenPistas", () => ({
  guardarPista: async () => {},
  borrarPista: async (clave) => {
    almacen.borrados.push(["pista", String(clave)]);
    almacen.pistas = {};
  },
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
const { multimediaDe } = await import("../lib/permisoMultimedia");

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
  presencia.conectado = true;
  presencia.salida = "ok";
  vi.useRealTimers();
  almacen.pistas = {};
  almacen.videos = null;
  almacen.borrados = [];
  musica.ordenes = [];
});

// Por si algo mide con ResizeObserver, que el navegador de pruebas no trae.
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

// El nombre de cada botón del mando por tiempos (v125.5), en su orden y
// grupo a grupo: cada uno va en su caja (CajaMando.jsx, v129).
const nombresDelMando = () =>
  ["tiempo", "sorpresa", "piloto"].flatMap((tipo) =>
    [...document.body.querySelectorAll(`[data-pieza^="${tipo}:"], [data-pieza-puesta^="${tipo}:"]`)].map((b) => b.querySelector("[data-nombre-pieza]").textContent.trim())
  );
const pulsar = (el) => act(async () => el.dispatchEvent(new MouseEvent("click", { bubbles: true })));
const de = (sel) => document.body.querySelector(sel);
// Lo que enseña cada pantalla en «Pantallas»: [número, lo que enseña].
const cajas = () => [...document.body.querySelectorAll("[data-caja-pantalla]")].map((c) => [c.dataset.cajaPantalla, c.querySelector("[data-que-ensena]").textContent]);

// El mando por tiempos, con el Cronograma de la prueba y la principal.
async function mandoPorTiempos(evento = {}, extra = {}) {
  let vista;
  await act(async () => {
    vista = montar(<PaginaMusica data={{ ...data, ...extra, evento: { ...data.evento, pantallaPrincipal: 1, ...evento } }} />);
  });
  await soloMando();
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
  // v125.7: suena la pantalla principal; sin ella, apagado.
  it("el móvil tiene «Micro», apagado sin la pantalla principal y encendido con ella", async () => {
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
      // En la barra de «Sonido», con la ruedita (v129).
      expect(boton().closest("[data-barra-sonido]")).not.toBeNull();
      expect(boton().parentElement.matches("[data-fila-micro]")).toBe(true);
      expect(boton().title).toContain("Falta la pantalla principal");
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
  // v125.7: van a la pantalla principal, que los aplica y los guarda
  // (PaginaPantalla).
  it("la ruedita del micro: el mando manda el ajuste a la pantalla principal", async () => {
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
  });

  // v125.7: el ordenador que ES la principal no tiene «Micro» (se oiría a sí
  // mismo); sí la ruedita.
  it("en el ordenador de la pantalla principal, sin «Micro», con su ruedita", async () => {
    conCerrojos(true);
    presencia.reproductoresOtros = 1;
    const abrirAntes = window.open;
    window.open = () => ({ location: { search: "", href: "" }, focus: () => {} });
    let vista;
    try {
      await act(async () => {
        vista = montar(<PaginaMusica data={{ ...data, evento: { ...data.evento, pantallaPrincipal: 2 } }} />);
      });
      await pulsar(de('[data-papel="pantalla-2"]'));
      await pulsar(de("[data-confirmar-papel]"));
      expect(de("[data-microfono]")).toBeNull();
      expect(de("[data-fila-micro]").textContent).toContain("El micro suena aquí");
      expect(de("[data-ruedita-micro]")).not.toBeNull();
      vista.desmontar();
    } finally {
      window.open = abrirAntes;
    }
  });

  // v125.7 (él): ya no hay «Audio». El ordenador es una de las pantallas
  // (con su número, el mismo que la propia pantalla) o «Solo mando».
  it("el ordenador: Pantalla 1 a 4 o Solo mando, una sola; sin nada marcado no sigue; lo elegido se recuerda", async () => {
    conCerrojos(true);
    let vista;
    await act(async () => {
      vista = montar(<PaginaMusica data={{ ...data, evento: { ...data.evento, pantallaPrincipal: 2 } }} />);
    });
    expect(document.body.textContent).not.toContain("AUDIO");
    expect(de("[data-confirmar-papel]").disabled).toBe(true);
    // La principal lleva su altavoz.
    expect(de('[data-papel="pantalla-2"] [aria-label="la principal: la que suena"]')).not.toBeNull();
    expect(de('[data-papel="pantalla-1"] [aria-label="la principal: la que suena"]')).toBeNull();
    await pulsar(de('[data-papel="pantalla-3"]'));
    expect(de('[data-papel="pantalla-3"]').getAttribute("aria-pressed")).toBe("true");
    await pulsar(de('[data-papel="mando"]'));
    expect(de('[data-papel="pantalla-3"]').getAttribute("aria-pressed")).toBe("false");
    expect(de('[data-papel="mando"]').getAttribute("aria-pressed")).toBe("true");
    await pulsar(de("[data-confirmar-papel]"));
    expect(de("[data-pregunta-papel]")).toBeNull();
    expect(de("[data-papel-cabecera]").textContent).toBe("Mando");
    expect(JSON.parse(localStorage.getItem("multimedia-papel"))).toEqual({ pantalla: false, mando: true });
    vista.desmontar();
    // La próxima vez sale ya marcado.
    await act(async () => {
      vista = montar(<PaginaMusica data={data} />);
    });
    expect(de('[data-papel="mando"]').getAttribute("aria-pressed")).toBe("true");
    expect(de("[data-confirmar-papel]").disabled).toBe(false);
    vista.desmontar();
  });

  it("con «Pantalla 3», el «Listo» abre la pantalla de la tele con ese número, el mismo de la pantalla", async () => {
    conCerrojos(true);
    const abiertasVentana = [];
    const abrirAntes = window.open;
    window.open = (...a) => {
      abiertasVentana.push(a[1]);
      return { location: { search: "", href: "" }, focus: () => {} };
    };
    let vista;
    try {
      await act(async () => {
        vista = montar(<PaginaMusica data={data} />);
      });
      await pulsar(de('[data-papel="pantalla-3"]'));
      await pulsar(de("[data-confirmar-papel]"));
      expect(abiertasVentana).toEqual(["pantalla-evento"]);
      expect(localStorage.getItem("pantalla-evento-numero")).toBe("3");
      expect(JSON.parse(localStorage.getItem("multimedia-papel"))).toEqual({ pantalla: true, mando: false });
      expect(document.body.textContent).toContain("Archivos de este ordenador");
      expect(de("[data-papel-cabecera]").textContent).toBe("Pantalla 3");
      // Con el ancho del ordenador, no el del móvil: cortaba los nombres.
      expect(de("[data-columnas-mando]").parentElement.style.maxWidth).toContain("1080px");
      // Cambiado en la propia pantalla, la cabecera lo sigue.
      localStorage.setItem("pantalla-evento-numero", "4");
      await act(async () => window.dispatchEvent(new StorageEvent("storage", { key: "pantalla-evento-numero", newValue: "4" })));
      expect(de("[data-papel-cabecera]").textContent).toBe("Pantalla 4");
      vista.desmontar();
      // La próxima vez, marcada la de su número.
      await act(async () => {
        vista = montar(<PaginaMusica data={data} />);
      });
      expect(de('[data-papel="pantalla-4"]').getAttribute("aria-pressed")).toBe("true");
      vista.desmontar();
    } finally {
      window.open = abrirAntes;
    }
  });

  // Multimedia → Vídeo (PanelVideo, v58): los tres botones y, en el
  // ordenador, los vídeos de este Mac y abrir la pantalla.
  it("el mando: Logo, Fotos 1 y Fotos 2, y los vídeos de este ordenador (PanelVideo)", async () => {
    conCerrojos(true);
    let vista;
    await act(async () => {
      vista = montar(<PaginaMusica data={data} />);
    });
    await soloMando();
    const boton = (texto) => [...document.body.querySelectorAll("button")].find((b) => b.textContent.trim() === texto);
    // Plegada (v117, él): solo el título y la cuenta, hasta abrirla; «Abrir
    // la pantalla», fuera de lo plegado (v117.1, él).
    expect(document.body.textContent).toContain("Archivos de este ordenador1/8");
    expect(document.body.textContent).not.toContain("logo.mp4");
    expect(document.body.querySelector("[data-abrir-pantalla]")).not.toBeNull();
    await act(async () => document.body.querySelector("[data-plegar-videos]").dispatchEvent(new MouseEvent("click", { bubbles: true })));
    const texto = document.body.textContent;
    for (const t of ["Logo", "Fotos 1", "Fotos 2", "Archivos de este ordenador", "logo.mp4", "Abrir la pantalla", "La pantalla no está abierta"]) {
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
  it("la Apariencia: los acabados en fila, guardados para el mando; el panel se viste con ellos", async () => {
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
    // v125.7: sin «Audio | Vídeo», una sola Multimedia.
    expect(panel().querySelector("[data-parte-aspecto]")).toBeNull();
    // Los cinco en fila, con el nombre corto; y la colocación.
    expect([...panel().querySelectorAll("[data-panel-aspecto] button[title]")].map((b) => b.textContent.trim()).slice(0, 4)).toEqual(["Verde", "Champán", "Grafito", "Marfil"]);
    expect(panel().textContent).toContain("Mi imagen");
    expect(panel().textContent).toContain("Programación");
    // v116.7 (él: «la propia ventana debería de cambiar con la selección»):
    // el panel se viste con el acabado, también su título.
    const colorTitulo = () => document.body.querySelector("[data-barra-panel] span").style.color;
    const antes = colorTitulo();
    await pulsar(panel().querySelector('button[title="Champán"]'));
    expect(colorTitulo()).not.toBe(antes);
    expect(JSON.parse(localStorage.getItem("multimedia-aspecto-video")).tema).toBe("champan");
    expect(panel().querySelector('button[title="Champán"]').getAttribute("aria-pressed")).toBe("true");
    // La X lo cierra.
    await pulsar(panel().querySelector("[data-cerrar-panel]"));
    expect(panel()).toBeNull();
    vista.desmontar();
  });

  // v129.1 (él): «cuatro colores, cuatro secciones»; «tiempos y sorpresas, en
  // dos columnas verticales intercambiables». Sustituye a «Mover paneles».
  const columnas = () => [...document.body.querySelectorAll("[data-columna]")].map((c) => c.dataset.columna);
  it("«Tiempos» y «Sorpresas» en dos columnas, que se cambian de lado y se recuerdan; el Piloto, con las sorpresas", async () => {
    conCerrojos(true);
    let vista = await mandoPorTiempos();
    expect(columnas()).toEqual(["tiempos", "sorpresas"]);
    expect(de('[data-columna="sorpresas"] [data-pieza^="piloto:"]')).not.toBeNull();
    expect(de('[data-columna="tiempos"] [data-pieza^="tiempo:"]')).not.toBeNull();
    // Con el ⇄ de cualquiera de las dos.
    await pulsar(de('[data-cambiar-columnas="tiempos"]'));
    expect(columnas()).toEqual(["sorpresas", "tiempos"]);
    vista.desmontar();
    vista = await mandoPorTiempos();
    expect(columnas()).toEqual(["sorpresas", "tiempos"]);
    // O arrastrando una por su franja hasta pasar la mitad de la otra.
    const puntero = (tipo, el, x) => act(async () => (el || window).dispatchEvent(new MouseEvent(tipo, { bubbles: true, clientX: x, clientY: 10, button: 0 })));
    for (const el of document.body.querySelectorAll("[data-columna]")) {
      el.getBoundingClientRect = () => {
        const left = [...el.parentNode.children].indexOf(el) * 200;
        return { left, top: 0, width: 190, height: 400, right: left + 190, bottom: 400 };
      };
    }
    await puntero("pointerdown", de('[data-asa-columna="tiempos"]'), 250);
    await puntero("pointermove", null, 200);
    expect(columnas()).toEqual(["sorpresas", "tiempos"]);
    await puntero("pointermove", null, 40);
    await puntero("pointerup", null, 40);
    expect(columnas()).toEqual(["tiempos", "sorpresas"]);
    await pulsar(de('[data-cambiar-columnas="sorpresas"]'));
    // La Programación, a todo el ancho, con las dos de abajo en su sitio.
    await pulsar(de('[aria-label="Apariencia"]'));
    await pulsar(de("[data-ordenar-botones]"));
    expect(columnas()).toEqual([]);
    expect(de("[data-fijas-abajo] [data-barra-sonido]")).not.toBeNull();
    vista.desmontar();
  });

  // v129.1 (él): «Pantallas» «será junto a la de sonido, las dos abajo del
  // todo». En el móvil, sin la barra deslizante y con la ruedita arriba.
  it("«Pantallas» y «Sonido», fijas abajo, fuera de lo que se desliza; en el móvil, sin barra deslizante", async () => {
    conCerrojos(true);
    const anchoAntes = window.innerWidth;
    const girar = (px) => act(async () => {
      window.innerWidth = px;
      window.dispatchEvent(new Event("resize"));
    });
    let vista;
    try {
      vista = await mandoPorTiempos();
      const barra = () => de("[data-barra-sonido]");
      expect([...de("[data-fijas-abajo]").children].map((c) => c.querySelector("span").textContent)).toEqual(["Pantallas", "Sonido"]);
      expect(de("[data-desplazable]").contains(de("[data-fijas-abajo]"))).toBe(false);
      expect(de("[data-desplazable] [data-columnas-mando]")).not.toBeNull();
      expect(barra().querySelector('input[type="range"]')).not.toBeNull();
      expect(barra().querySelector("[data-ruedita-micro]")).not.toBeNull();
      await girar(393);
      expect(columnas()).toEqual(["tiempos", "sorpresas"]);
      expect(barra().querySelector('input[type="range"]')).toBeNull();
      expect(barra().querySelectorAll("[data-paso-volumen-video]").length).toBe(2);
      expect(barra().querySelector("[data-microfono]")).not.toBeNull();
      // La ruedita, arriba, junto a la paleta: una sola.
      expect(barra().querySelector("[data-ruedita-micro]")).toBeNull();
      expect(document.body.querySelectorAll("[data-ruedita-micro]").length).toBe(1);
      // Sin ninguna pantalla, el volumen apagado y sin cifra inventada.
      expect(de("[data-cifra-volumen-video]").textContent).toBe("—");
    } finally {
      await girar(anchoAntes);
      vista?.desmontar();
    }
  });

  // v129.1 (él): «pantallas plegado». Los avisos y lo que se usa, no: el
  // mando nunca finge (CLAUDE.md 1.11.8).
  it("en el móvil, «Pantallas» nace plegada: su franja dice por dónde va; las mesas, siempre a mano", async () => {
    conCerrojos(true);
    const anchoAntes = window.innerWidth;
    window.innerWidth = 393;
    let vista;
    try {
      vista = await mandoPorTiempos({ cronogramaBloques: [{ texto: "Acomodación", duracionMin: 30 }, { texto: "Cena", duracionMin: 60 }] });
      const t = { tipo: "tiempo", clave: "0", rotulo: "1 · Acomodación", indice: 0, desde: "2026-12-11T19:58:00Z" };
      const una = { aparato: "a", version: VERSION_APP, numero: 1, poniendo: "logo", hay: {}, hayPista: {}, puedeSonar: true, principal: 1, momento: t, tiempo: t, muestra: "mesas", mesas: { titulos: ["Mesa 9", "Mesa 4"], indice: 0 } };
      await act(async () => video.estado(una));
      expect(de("[data-ahora]").textContent).toBe("Ahora: 1 · Acomodación");
      expect(cajas()).toEqual([]);
      expect(de('[data-paso-mesa="1"]')).not.toBeNull();
      await pulsar(de("[data-abrir-pantallas]"));
      expect(cajas().map(([n]) => n)).toEqual(["1", "2", "3", "4"]);
      await pulsar(de("[data-abrir-pantallas]"));
      expect(cajas()).toEqual([]);
    } finally {
      window.innerWidth = anchoAntes;
      vista?.desmontar();
    }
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
      vista = montar(<PaginaMusica data={{ ...data, esAnfitrion: false, evento }} multimedia={multimediaDe({ colaborador: { permisos: ["multimedia"] }, evento })} />);
    });
    await soloMando();
    const pulsar = (el) => act(async () => el.dispatchEvent(new MouseEvent("click", { bubbles: true })));
    await pulsar(document.body.querySelector('[aria-label="Apariencia"]'));
    const panel = document.body.querySelector("[data-menu-panel]");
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
    await pulsar(document.body.querySelector("[data-plegar-videos]"));
    // Solo el que está cargado lleva papelera.
    expect([...document.body.querySelectorAll("[data-quitar-video]")].map((b) => b.dataset.quitarVideo)).toEqual(["logo"]);
    video.ordenes = [];
    await pulsar(document.body.querySelector('[data-quitar-video="logo"]'));
    expect(document.body.textContent).toContain("¿Eliminar el vídeo de «Logo» de este ordenador?");
    expect(almacen.borrados).toEqual([]);
    await pulsar(boton("Sí, eliminar"));
    expect(almacen.borrados).toEqual([["video", "logo"]]);
    expect(video.ordenes).toContainEqual(["recargar"]);
    expect(document.body.querySelector("[data-quitar-video]")).toBeNull();
    expect(document.body.textContent).toContain("Sin cargar");
    vista.desmontar();
  });

  // v126.3: quitar el vídeo que se ve sacaba a TODAS las pantallas del
  // tiempo. Ahora, quien lo quita no les manda nada: la de este ordenador lo
  // nota al volver a leer sus archivos (PaginaPantalla).
  it("quitar el vídeo que se ve en la pantalla de este ordenador: lo avisa, y a las demás no les manda nada", async () => {
    Object.defineProperty(navigator, "locks", {
      configurable: true,
      value: { request: async (_n, _o, alObtener) => alObtener({}), query: async () => ({ held: [{ name: "pantalla-evento" }] }) },
    });
    localStorage.setItem("pantalla-evento-numero", "2");
    almacen.videos = { logo: { nombre: "logo.mp4" }, fotos1: { nombre: "fotos.mp4" }, fotos2: { nombre: "mas.mp4" } };
    const vista = await mandoPorTiempos();
    const ver = (aparato, numero, poniendo) => ({ aparato, version: VERSION_APP, numero, poniendo, hay: {}, hayPista: {}, puedeSonar: true, sonido: false, callada: false });
    await act(async () => {
      video.estado(ver("uno", 1, "fotos2"));
      video.estado(ver("dos", 2, "fotos1"));
    });
    await pulsar(de("[data-plegar-videos]"));
    // El que se ve en OTRA pantalla, no: aquí no cambia nada.
    await pulsar(de('[data-quitar-video="fotos2"]'));
    expect(document.body.textContent).not.toContain("Es el que se ve ahora");
    await pulsar([...document.body.querySelectorAll("button")].find((b) => b.textContent.trim() === "No"));
    video.ordenes = [];
    await pulsar(de('[data-quitar-video="fotos1"]'));
    expect(document.body.textContent).toContain("Es el que se ve ahora en la pantalla de este ordenador: en su lugar entra el Piloto automático.");
    await pulsar([...document.body.querySelectorAll("button")].find((b) => b.textContent.trim() === "Sí, eliminar"));
    expect(almacen.borrados).toEqual([["video", "fotos1"]]);
    expect(video.ordenes).toEqual([["recargar"]]);
    vista.desmontar();
  });

  it("quitar del mando la sorpresa que se ve: acaba en todas; otra, sin tocar las pantallas", async () => {
    conCerrojos(true);
    const botonesVideo = [{ clave: "logo", titulo: "Logo" }, { clave: "fotos1", titulo: "Fotos 1" }, { clave: "fotos2", titulo: "Fotos 2" }];
    const vista = await mandoPorTiempos({ botonesVideo });
    await act(async () => video.estado({ aparato: "uno", version: VERSION_APP, numero: 1, poniendo: "fotos1", momento: { tipo: "sorpresa", clave: "fotos1" }, hay: {}, hayPista: {}, puedeSonar: true, sonido: true, callada: false }));
    await pulsar(de('[aria-label="Apariencia"]'));
    await pulsar(de("[data-menu-panel] [data-ordenar-botones]"));
    const quitar = async (clave) => {
      video.ordenes = [];
      await pulsar(de(`[data-abrir-pieza="sorpresa:${clave}"]`));
      await pulsar(de(`[data-quitar-sorpresa="${clave}"]`));
      await pulsar([...document.body.querySelectorAll("button")].find((b) => b.textContent.trim() === "Sí, eliminar"));
      return video.ordenes.filter(([accion]) => accion !== "pedirEstado");
    };
    expect(await quitar("fotos2")).toEqual([]);
    expect(await quitar("fotos1")).toEqual([["finSorpresa", "fotos1"]]);
    vista.desmontar();
  });

  // v125.8 (él: «que estén todos los archivos en todos los lugares
  // disponibles, se muestren o no»).
  it("«Archivos de este ordenador»: la lista entera, vídeos y pistas, la misma sea cual sea su número; la pista también se quita", async () => {
    conCerrojos(true);
    almacen.pistas = { 1: { nombre: "mezcla-dj.mp3" } };
    const bloques = [
      { texto: "Recepción", duracionMin: 15, programa: { imagenes: { 1: "piloto", 2: "piloto", 3: "video", 4: "piloto" }, audio: "ninguno" } },
      { texto: "Cóctel", duracionMin: 30 },
    ];
    const vista = await mandoPorTiempos({ cronogramaBloques: bloques });
    expect(de("[data-cuenta-archivos]").textContent).toBe("2/7");
    await pulsar(de("[data-plegar-videos]"));
    // El vídeo de la Recepción solo lo enseña la 3; aquí, también.
    expect([...document.body.querySelectorAll("[data-fila-archivo]")].map((f) => f.dataset.filaArchivo)).toEqual(["video-0", "pista-1", "video-fotos1", "video-fotos2", "video-logo", "pista-logo", "pista-cortinilla"]);
    expect(de('[data-fila-archivo="pista-1"]').textContent).toContain("2 · Cóctel");
    expect(de('[data-fila-archivo="pista-1"]').textContent).toContain("mezcla-dj.mp3");
    expect(de('[data-fila-archivo="pista-1"] input').accept).toBe("audio/*");
    video.ordenes = [];
    await pulsar(de('[data-quitar-pista="1"]'));
    expect(document.body.textContent).toContain("¿Eliminar la pista de «2 · Cóctel» de este ordenador?");
    await pulsar([...document.body.querySelectorAll("button")].find((b) => b.textContent.trim() === "Sí, eliminar"));
    expect(almacen.borrados).toEqual([["pista", "1"]]);
    expect(video.ordenes).toContainEqual(["recargar"]);
    expect(de("[data-cuenta-archivos]").textContent).toBe("1/7");
    vista.desmontar();
  });

  // v125.8 (él: «si surge una emergencia, elegir que la pantalla 2 se
  // comporte como la 1, porque ya lo tiene todo»).
  it("el relevo: se toca la caja de la que falla, se elige cuál hace de ella y se devuelve el puesto", async () => {
    conCerrojos(true);
    const vista = await mandoPorTiempos();
    // Al aparecer una pantalla, el mando le pide además que cuente.
    const ordenes = () => video.ordenes.filter(([accion]) => accion !== "pedirEstado");
    const pantalla = (aparato, numero, extra = {}) => ({ aparato, version: VERSION_APP, numero, propio: null, puestoDesde: 0, callada: false, poniendo: "logo", hay: { logo: true, fotos1: true, fotos2: true }, hayPista: { 0: true, 1: true, 2: true, logo: true, cortinilla: true }, puedeSonar: true, sonido: false, muestra: "piloto", ...extra });
    await act(async () => {
      video.estado(pantalla("dos", 2));
      video.estado(pantalla("tres", 3, { puedeSonar: false, hayPista: { logo: true, cortinilla: true } }));
    });
    // La de reserva sin su toque, avisada antes de que haga falta.
    expect(de("[data-avisos-pantallas]").textContent).toContain("La 3 no podría sonar si hiciera de la 1: tócala una vez");
    expect(de("[data-tarjeta-relevo]")).toBeNull();
    await pulsar(de('[data-caja-pantalla="1"]'));
    expect([...document.body.querySelectorAll("[data-releva]")].map((b) => [...b.children].map((x) => x.textContent))).toEqual([["La 2", "Lista"], ["La 3", "Faltan 3 archivos", "Tócala una vez"]]);
    expect(de("[data-nota-relevo]").textContent).toContain("Solo si la 1 se ha parado");
    // La X cierra sin cambiar nada.
    video.ordenes = [];
    await pulsar(de("[data-cerrar-relevo]"));
    expect(de("[data-tarjeta-relevo]")).toBeNull();
    expect(ordenes()).toEqual([]);
    await pulsar(de('[data-caja-pantalla="1"]'));
    await pulsar(de('[data-releva="2"]'));
    expect(ordenes()).toEqual([["relevo", { aparato: "dos", numero: 1, desde: expect.any(Number) }]]);
    expect(de("[data-tarjeta-relevo]")).toBeNull();
    await act(async () => video.estado(pantalla("dos", 1, { propio: 2, puestoDesde: 5, sonido: true })));
    expect(cajas().slice(0, 2)).toEqual([["1", "Piloto"], ["2", "Hace de 1"]]);
    expect(de('[data-relevo="1"] span').textContent).toBe("La 2 hace de 1");
    // Sin la 1 de vuelta, devolver pregunta: el puesto quedaría vacío.
    video.ordenes = [];
    await pulsar(de('[data-devolver="1"]'));
    expect(document.body.textContent).toContain("La 1 todavía no ha vuelto");
    expect(ordenes()).toEqual([]);
    await pulsar([...document.body.querySelectorAll("button")].find((b) => b.textContent.trim() === "No"));
    // Ya está, callada: se devuelve al momento. Y no es «dos pantallas son la 1».
    await act(async () => video.estado(pantalla("uno", 1, { callada: true })));
    expect(de('[data-relevo="1"] span').textContent).toBe("La 2 hace de 1 · la 1 ha vuelto");
    expect(document.body.textContent).not.toContain("Dos pantallas son la 1");
    await pulsar(de('[data-devolver="1"]'));
    expect(ordenes()).toEqual([["devolver", { numero: 1, desde: expect.any(Number) }]]);
    vista.desmontar();
  });

  // v125.9: las reglas del sonido, desde el mando y la Programación.
  it("una sorpresa con «Sigue igual» manda la música que sigue; y con el DJ, el Piloto callado", async () => {
    conCerrojos(true);
    const bloques = [
      { texto: "Cóctel", duracionMin: 30 },
      { texto: "Baile", duracionMin: 140, programa: { clave: "1", imagenes: { 1: "piloto", 2: "piloto", 3: "piloto", 4: "piloto" }, audio: "ninguno" } },
    ];
    const botonesVideo = [{ clave: "logo", titulo: "Logo" }, { clave: "fotos1", titulo: "Fotos", audio: "sigue" }, { clave: "fotos2", titulo: "Karaoke" }];
    const vista = await mandoPorTiempos({ cronogramaBloques: bloques, botonesVideo });
    await act(async () => video.estado({ aparato: "a", version: VERSION_APP, numero: 1, poniendo: "logo", hay: { logo: true, fotos1: true, fotos2: true }, hayPista: { 0: true, logo: true }, puedeSonar: true, sonido: true, muestra: "piloto" }));
    const ultima = () => video.ordenes.filter(([accion]) => accion === "momento").at(-1)[1];
    await pulsar(de('[data-pieza="tiempo:0"]'));
    await pulsar(de('[data-pieza="sorpresa:fotos1"]'));
    expect(ultima()).toMatchObject({ clave: "fotos1", audio: "mezcla", pistaDe: "0", alAcabar: { pistaDe: "0" } });
    await pulsar(de('[data-pieza="tiempo:1"]'));
    await pulsar(de('[data-pieza="sorpresa:fotos2"]'));
    expect(ultima()).toMatchObject({ clave: "fotos2", audio: "video", alAcabar: { tipo: "piloto", audio: "ninguno" } });
    await pulsar(de('[data-pieza="piloto:logo"]'));
    expect(ultima()).toMatchObject({ tipo: "piloto", audio: "ninguno" });
    vista.desmontar();
  });

  it("Programación → Cortinilla: cuánto destaca se guarda y suena; «Probar» dice por qué no si no puede", async () => {
    conCerrojos(true);
    const guardados = [];
    let vista;
    const Pagina = () => {
      const [evento, setEvento] = useState({ ...data.evento, pantallaPrincipal: 1, botonesVideo: null, cortinillaRealce: 35 });
      return <PaginaMusica data={{ ...data, evento, persistEvento: (e) => { guardados.push(e); setEvento(e); } }} />;
    };
    await act(async () => {
      vista = montar(<Pagina />);
    });
    await soloMando();
    await pulsar(de("[data-abrir-apariencia]") || de("[data-papel-cabecera]").nextElementSibling);
    await pulsar(de("[data-ordenar-botones]"));
    const grupo = de('[data-grupo-programacion="cortinilla"]');
    expect(grupo.querySelector("[data-realce-puesto]").textContent).toBe("+35");
    video.ordenes = [];
    await pulsar(de("[data-probar-cortinilla]"));
    expect(document.body.textContent).toContain("Ábrela en el ordenador de la tele");
    await pulsar([...document.body.querySelectorAll("button")].find((b) => b.textContent.trim() === "Entendido"));
    await act(async () => video.estado({ aparato: "a", version: VERSION_APP, numero: 1, poniendo: "logo", hay: { logo: true }, hayPista: { cortinilla: true }, puedeSonar: true, sonido: true, muestra: "piloto" }));
    await pulsar(de('[data-realce="1"]'));
    expect(guardados.at(-1).cortinillaRealce).toBe(40);
    expect(video.ordenes).toContainEqual(["cortinilla", 40]);
    expect(de('[data-realce="1"]').disabled).toBe(true);
    await pulsar(de("[data-probar-cortinilla]"));
    expect(video.ordenes.filter(([a]) => a === "cortinilla")).toHaveLength(2);
    vista.desmontar();
  });

  // v126 (paso 4): el mando nunca finge. Aquella noche, sin conexión, puso
  // todo en ▶ y «Sin abrir» con las teles en marcha.
  describe("sin conexión", () => {
    const bloques = [{ texto: "Acreditación", duracionMin: 20 }, { texto: "Cóctel", duracionMin: 30 }, { texto: "Baile", duracionMin: 140 }];
    const hoy = new Date().toLocaleDateString("sv");
    const segundos = (n) => act(async () => vi.advanceTimersByTime(n * 1000));
    const enCoctel = (n) => ({
      aparato: `p${n}`,
      version: VERSION_APP,
      numero: n,
      poniendo: "logo",
      hay: { logo: true },
      hayPista: {},
      puedeSonar: true,
      sonido: n === 1,
      muestra: "piloto",
      momento: { tipo: "tiempo", clave: "1", rotulo: "2 · Cóctel" },
      tiempo: { clave: "1", rotulo: "2 · Cóctel", indice: 1, desde: "2026-12-11T19:14:00Z" },
    });
    const hablan = (...ns) => act(async () => ns.forEach((n) => video.estado(enCoctel(n))));
    const alReloj = () => vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "Date"] });
    async function conTres(extra = {}) {
      conCerrojos(true);
      alReloj();
      const vista = await mandoPorTiempos({ cronogramaBloques: bloques, fecha: hoy, cronogramaReales: {} }, extra);
      await hablan(1, 2, 3);
      video.ordenes = [];
      return vista;
    }
    // Todas las cajas con botones, a la vez.
    const opacidad = () => [...new Set([...document.body.querySelectorAll("[data-apagable]")].map((c) => c.style.opacity))].join(" ");

    it("lo dice en rojo, con lo último que supo y los botones como estaban, apagados", async () => {
      const vista = await conTres();
      expect(de("[data-conexion-mando]").dataset.conexionMando).toBe("si");
      expect(de("[data-conexion]")).toBeNull();
      await segundos(8);
      expect(de("[data-conexion]").textContent).toBe("Conectando…");
      presencia.conectado = false;
      await segundos(12);
      expect(de("[data-conexion]").textContent).toBe("No estoy conectado");
      expect(de("[data-conexion-mando]").dataset.conexionMando).toBe("sin");
      expect(de("[data-ultimo]").textContent).toBe("Lo último que supe: 2 · Cóctel, hace 20 s.");
      // Nada de «Sin abrir» ni de todo en ▶: el Cóctel sigue siendo el puesto.
      expect(cajas()).toEqual([["1", "Piloto"], ["2", "Piloto"], ["3", "Piloto"], ["4", "Sin abrir"]]);
      expect(de('[data-pieza-puesta="tiempo:1"]')).not.toBeNull();
      expect(opacidad()).toBe("0.45");
      expect(de("[data-suena]")).toBeNull();
      // Con el mando sordo no se ofrece que otra haga de la que «falla».
      expect(de('[data-caja-pantalla="1"]').disabled).toBe(true);
      // Vuelve: todo como estaba, también las que aún no han hablado.
      presencia.conectado = true;
      await hablan(2);
      expect(de("[data-conexion]")).toBeNull();
      expect(de("[data-ahora]").textContent).toBe("Ahora: 2 · Cóctel");
      expect(cajas().map(([, t]) => t)).toEqual(["Piloto", "Piloto", "Piloto", "Sin abrir"]);
      expect(opacidad()).toBe("1");
      vista.desmontar();
    });

    it("lo que se toca sale por la otra vía y lo dice; si no ha salido, ni se apunta en Tiempo real", async () => {
      const marcados = [];
      const vista = await conTres({ marcarTiempoReal: async (paso) => (marcados.push(paso), {}) });
      presencia.conectado = false;
      presencia.salida = "error";
      await segundos(20);
      await pulsar(de('[data-pieza="tiempo:2"]'));
      expect(video.ordenes.at(-1)).toEqual(["momento", expect.objectContaining({ clave: "2" }), { a: expect.any(Number) }, { porLaWeb: true }]);
      expect(de("[data-nota-orden]").textContent).toBe("No ha salido: vuelve a tocar.");
      expect(marcados).toEqual([]);
      presencia.salida = "ok";
      await pulsar(de('[data-pieza="tiempo:2"]'));
      expect(de("[data-nota-orden]").textContent).toContain("Enviado por otra vía.");
      expect(marcados.length).toBeGreaterThan(0);
      // No se pinta como hecho: el puesto sigue siendo lo último que supo.
      expect(de('[data-pieza-puesta="tiempo:1"]')).not.toBeNull();
      presencia.conectado = true;
      await hablan(1);
      expect(de("[data-nota-orden]")).toBeNull();
      vista.desmontar();
    });

    it("conectado, pero ninguna pantalla cuenta lo tocado: no ha llegado", async () => {
      const vista = await conTres();
      await pulsar(de('[data-pieza="tiempo:2"]'));
      await segundos(3);
      await hablan(1, 2, 3);
      expect(de("[data-nota-orden]")).toBeNull();
      await segundos(3);
      expect(de("[data-nota-orden]").textContent).toBe("«3 · Baile» no ha llegado a las pantallas: vuelve a tocar.");
      // La cuenta: fuera el aviso al volver a tocar.
      await pulsar(de('[data-pieza="tiempo:2"]'));
      expect(de("[data-nota-orden]")).toBeNull();
      await act(async () => video.estado({ ...enCoctel(1), momento: { tipo: "tiempo", clave: "2" }, tiempo: { clave: "2", rotulo: "3 · Baile", indice: 2 } }));
      await hablan(2, 3);
      await segundos(6);
      expect(de("[data-nota-orden]")).toBeNull();
      vista.desmontar();
    });

    it("una sola que calla: «No contesta», y se le pregunta; la que se cierra se despide: «Sin abrir»", async () => {
      const vista = await conTres();
      for (let i = 0; i < 4; i++) {
        await segundos(3);
        await hablan(1, 3);
      }
      expect(video.ordenes).toContainEqual(["pedirEstado"]);
      expect(cajas()).toEqual([["1", "Piloto"], ["2", "No contesta"], ["3", "Piloto"], ["4", "Sin abrir"]]);
      expect(de("[data-avisos-pantallas]").textContent).toContain("La 2 no contesta.");
      await act(async () => video.estado({ aparato: "p3", cerrada: true }));
      expect(cajas().map(([, t]) => t)).toEqual(["Piloto", "No contesta", "Sin abrir", "Sin abrir"]);
      // Se toca su número: otra hace de ella, como siempre.
      await pulsar(de('[data-caja-pantalla="2"]'));
      expect(de('[data-tarjeta-relevo="2"]')).not.toBeNull();
      await hablan(2);
      expect(cajas()[1]).toEqual(["2", "Piloto"]);
      vista.desmontar();
    });

    it("callan todas y el móvil va bien (la wifi del local): lo dice, con lo último que supo", async () => {
      const vista = await conTres();
      await segundos(15);
      expect(de("[data-conexion-mando]").dataset.conexionMando).toBe("si");
      expect(de("[data-conexion]").textContent).toBe("Ninguna pantalla contesta");
      expect(de("[data-ultimo]").textContent).toBe("Lo último que supe: 2 · Cóctel, hace 15 s. Este mando sí tiene conexión: mira que sigan abiertas y con internet.");
      expect(cajas().map(([, t]) => t)).toEqual(["No contesta", "No contesta", "No contesta", "Sin abrir"]);
      expect(de('[data-pieza-puesta="tiempo:1"]')).not.toBeNull();
      expect(opacidad()).toBe("0.45");
      video.ordenes = [];
      await pulsar(de('[data-pieza="tiempo:2"]'));
      expect(video.ordenes.filter(([a]) => a === "momento")).toEqual([]);
      expect(document.body.textContent).toContain("mira que sigan abiertas y con internet.");
      await pulsar([...document.body.querySelectorAll("button")].find((b) => b.textContent.trim() === "Entendido"));
      // La primera que vuelve a hablar, y las demás tienen su margen.
      await hablan(1);
      expect(de("[data-conexion]")).toBeNull();
      expect(cajas()[0]).toEqual(["1", "Piloto"]);
      vista.desmontar();
    });

    // v126.1: «que la noche pueda seguir desde el ordenador principal».
    it("en el ordenador de la principal, sin internet: se sigue llevando esa pantalla, y Tiempo real se apunta al volver", async () => {
      const marcados = [];
      const vista = await conTres({ marcarTiempoReal: async (paso, hora) => (marcados.push([paso, hora]), {}) });
      const local = (n, extra = {}) => act(async () => video.estado({ ...enCoctel(n), ...extra }, { local: true }));
      presencia.conectado = false;
      for (let i = 0; i < 3; i++) {
        await segundos(3);
        await local(1);
      }
      expect(de("[data-solo-aqui]").textContent).toContain("La de este ordenador sí obedece.");
      for (let i = 0; i < 4; i++) {
        await segundos(3);
        await local(1);
      }
      expect(de("[data-solo-aqui]").textContent).toContain("Sin internet: este mando lleva solo la pantalla de este ordenador.");
      expect(de("[data-conexion-mando]").dataset.conexionMando).toBe("aqui");
      expect(de("[data-conexion]")).toBeNull();
      expect(de("[data-ahora]").textContent).toBe("Ahora: 2 · Cóctel");
      expect(opacidad()).toBe("1");
      expect(cajas().map(([, t]) => t)).toEqual(["Piloto", "No contesta", "No contesta", "Sin abrir"]);
      // Nada de pedir que otra haga de ellas: no se las oye.
      expect(de("[data-avisos-pantallas]")?.textContent || "").not.toContain("no contesta");
      expect(de('[data-caja-pantalla="2"]').disabled).toBe(true);
      video.ordenes = [];
      await pulsar(de('[data-pieza="tiempo:2"]'));
      const tocado = Date.now();
      expect(video.ordenes).toEqual([["momento", expect.objectContaining({ clave: "2" }), { a: expect.any(Number) }]]);
      await local(1, { momento: { tipo: "tiempo", clave: "2", rotulo: "3 · Baile" }, tiempo: { clave: "2", rotulo: "3 · Baile", indice: 2 } });
      await segundos(6);
      expect(de("[data-nota-orden]")).toBeNull();
      expect(marcados).toEqual([]);
      // Vuelve: lo tocado, con su hora.
      presencia.conectado = true;
      await hablan(1, 2, 3);
      expect(de("[data-solo-aqui]")).toBeNull();
      expect(marcados.length).toBe(3);
      expect(Math.abs(Date.parse(marcados.at(-1)[1]) - tocado)).toBeLessThan(100);
      vista.desmontar();
    });

    it("en el de otra pantalla, sin internet, no: solo se lleva la principal", async () => {
      const vista = await conTres();
      presencia.conectado = false;
      for (let i = 0; i < 6; i++) {
        await segundos(3);
        await act(async () => video.estado(enCoctel(2), { local: true }));
      }
      expect(de("[data-solo-aqui]")).toBeNull();
      expect(de("[data-conexion]").textContent).toBe("No estoy conectado");
      expect(de("[data-ultimo]").textContent).toBe("Lo último que supe: 2 · Cóctel, hace 18 s.");
      vista.desmontar();
    });

    it("un vídeo que falla en una pantalla: lo avisa", async () => {
      const vista = await conTres();
      await act(async () => video.estado({ ...enCoctel(3), rotos: ["1"] }));
      expect(de("[data-avisos-pantallas]").textContent).toContain("El vídeo de «2 · Cóctel» falla en la 3: sale el Piloto automático.");
      vista.desmontar();
    });

    it("al desbloquear el móvil: «Conectando…», nunca todo en ▶", async () => {
      const vista = await conTres();
      vi.setSystemTime(Date.now() + 600000);
      await act(async () => document.dispatchEvent(new Event("visibilitychange")));
      expect(de("[data-conexion]").textContent).toBe("Conectando…");
      expect(de("[data-ultimo]").textContent).toBe("Lo último que supe: 2 · Cóctel, hace 10 min.");
      expect(de('[data-pieza-puesta="tiempo:1"]')).not.toBeNull();
      expect(opacidad()).toBe("1");
      await hablan(1, 2, 3);
      expect(de("[data-conexion]")).toBeNull();
      vista.desmontar();
    });
  });

  it("si ya hay otra abierta, lo dice y no monta un segundo reproductor", async () => {
    conCerrojos(false);
    const texto = await dibujar();
    expect(texto).toContain("Multimedia ya está abierta");
    expect(texto).not.toContain("¿Qué hace este ordenador?");
  });

  // v125.7 (él: «son pistas de unos 20 minutos… la música del DJ ya
  // pregrabada»): la pista que suena en la principal se adelanta o atrasa.
  it("la pista que suena en la principal: su nombre y por dónde va; « y » la mueven 10 s, 30 s o 1 min", async () => {
    conCerrojos(true);
    const vista = await mandoPorTiempos();
    expect(de("[data-tarjeta-pista]")).toBeNull();
    const principal = { aparato: "a", version: VERSION_APP, numero: 1, poniendo: "logo", hay: { logo: true }, puedeSonar: true, sonido: true, muestra: "piloto" };
    await act(async () => video.estado({ ...principal, pista: { clave: "1", nombre: "mezcla-dj.mp3", posicion: 252, duracion: 1200, pausado: true } }));
    // Sus botones, plegados en la franja de «Sonido» (v129.1).
    expect(de("[data-tarjeta-pista]")).toBeNull();
    await pulsar(de("[data-abrir-pista]"));
    expect(de("[data-nombre-pista]").textContent).toBe("mezcla-dj.mp3");
    expect(de("[data-tiempo-pista]").textContent).toBe("4:12 / 20:00");
    video.ordenes.length = 0;
    await pulsar(de('[data-saltar-pista="1"]'));
    expect(video.ordenes).toEqual([["saltarPista", 30]]);
    // Cuánto, los tres a la vista.
    expect([...document.body.querySelectorAll("[data-salto]")].map((b) => b.textContent)).toEqual(["10s", "30s", "1min"]);
    expect(de('[data-salto="30"]').getAttribute("aria-pressed")).toBe("true");
    await pulsar(de('[data-salto="60"]'));
    await pulsar(de('[data-saltar-pista="-1"]'));
    expect(video.ordenes.at(-1)).toEqual(["saltarPista", -60]);
    // Sin pista (una sorpresa con su sonido encima), sin tarjeta.
    await act(async () => video.estado({ ...principal, pista: null }));
    expect(de("[data-tarjeta-pista]")).toBeNull();
    vista.desmontar();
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
    expect(de("[data-cifra-volumen-video]").textContent).toBe("80%");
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

  it("lo que cuenta la pantalla manda: si ya está llamando, el mando lo enseña", async () => {
    conCerrojos(true);
    let vista;
    await act(async () => {
      vista = montar(<PaginaMusica data={data} />);
    });
    await soloMando();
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

  // v126.2: quien lleva solo algunos tiempos o sorpresas (él: «permiso para
  // el capitán de acomodadores… pero solo botón 4»).
  const NOCHE = [
    { texto: "Acreditación", duracionMin: 15 },
    { texto: "Cóctel", duracionMin: 30 },
    { texto: "Acomodación", duracionMin: 10 },
    { texto: "Baile", duracionMin: 140 },
  ];
  const tiempo = (indice) => ({ tipo: "tiempo", clave: String(indice), rotulo: `${indice + 1} · ${NOCHE[indice].texto}`, indice });
  const laUno = (extra) => ({ aparato: "a", version: VERSION_APP, numero: 1, poniendo: "logo", hay: { logo: true }, puedeSonar: true, suena: "pista", pista: { clave: "0", nombre: "mezcla.mp3", posicion: 5, duracion: 60 }, mesas: { titulos: ["Mesa 9", "Mesa 4"], indice: null }, marcador: { en: null, estilo: "relleno" }, ...extra });
  async function mandoDe(permisos, extra = {}) {
    conCerrojos(true);
    video.ordenes.length = 0;
    const evento = { ...data.evento, pantallaPrincipal: 1, cronogramaBloques: NOCHE, ...extra.evento };
    let vista;
    await act(async () => {
      vista = montar(<PaginaMusica data={{ ...data, ...extra, esAnfitrion: false, evento }} multimedia={multimediaDe({ colaborador: { permisos }, evento })} />);
    });
    return vista;
  }
  const momentos = () => video.ordenes.filter(([accion]) => accion === "momento").map(([, m]) => `${m.tipo}:${m.clave}`);
  const boton = (texto) => [...document.body.querySelectorAll("button")].find((b) => b.textContent.trim() === texto);

  it("el capitán: directo a su botón y nada más; al tocarlo, se marca y pasa las mesas", async () => {
    const marcas = [];
    const vista = await mandoDe(["multimedia:tiempo:2"], {
      evento: { modoPruebasActivo: true, cronogramaReales: { "paso:acreditacion": "2026-12-11T19:00:00Z", "paso:coctel": "2026-12-11T19:20:00Z" } },
      marcarTiempoReal: async (paso) => (marcas.push(paso), { aviso: "" }),
    });
    await act(async () => video.estado(laUno({ momento: tiempo(1), tiempo: tiempo(1) })));
    // Sin la pregunta del ordenador: su mando, con dónde va la noche.
    expect(nombresDelMando()).toEqual(["3 · Acomodación"]);
    expect(de("[data-ahora]").textContent).toBe("Ahora: 2 · Cóctel");
    for (const sobra of ["[data-caja-pantalla]", "[data-barra-sonido]", "[data-suena]", "[data-avisos-pantallas]", "[data-tarjeta-pista]", "[data-volumen-principal]", "[data-plegar-videos]", "[data-microfono]", '[aria-label="Apariencia"]', "[data-llamada-mesas]"])
      expect(de(sobra), sobra).toBeNull();
    // Es el siguiente: sin preguntar, como siempre.
    await pulsar(de('[data-pieza="tiempo:2"]'));
    expect(momentos()).toEqual(["tiempo:2"]);
    expect(marcas).toEqual(["paso:acomodacion"]);
    await act(async () => video.estado(laUno({ momento: tiempo(2), tiempo: tiempo(2), muestra: "mesas", mesas: { titulos: ["Mesa 9", "Mesa 4"], indice: 0 } })));
    expect(de("[data-mesa-en-pantalla]").textContent).toBe("Mesa 9");
    await pulsar(de('[data-paso-mesa="1"]'));
    expect(video.ordenes.filter(([accion]) => accion === "mesas").map((o) => o.slice(0, 2))).toEqual([["mesas", 1]]);
    vista.desmontar();
  });

  it("un toque sin querer no mueve la noche: volver atrás o saltarse tiempos, pregunta", async () => {
    const vista = await mandoDe(["multimedia:tiempo:2"]);
    await act(async () => video.estado(laUno({ momento: tiempo(3), tiempo: tiempo(3) })));
    await pulsar(de('[data-pieza="tiempo:2"]'));
    expect(document.body.textContent).toContain("¿Volver a «3 · Acomodación»?");
    expect(document.body.textContent).toContain("Ahora va «4 · Baile».");
    await pulsar(boton("No"));
    expect(momentos()).toEqual([]);
    await act(async () => video.estado(laUno({ momento: tiempo(0), tiempo: tiempo(0) })));
    await pulsar(de('[data-pieza="tiempo:2"]'));
    expect(document.body.textContent).toContain("¿Pasar ya a «3 · Acomodación»?");
    expect(document.body.textContent).toContain("Se salta «2 · Cóctel».");
    await pulsar(boton("Sí"));
    expect(momentos()).toEqual(["tiempo:2"]);
    vista.desmontar();
  });

  it("las mesas y el marcador, solo en su tiempo; una sorpresa, con su pausa y su barra", async () => {
    const mesas = { muestra: "mesas", mesas: { titulos: ["Mesa 9", "Mesa 4"], indice: 0 } };
    let vista = await mandoDe(["multimedia:tiempo:0", "multimedia:sorpresa:fotos1"]);
    expect(nombresDelMando()).toEqual(["1 · Acreditación", "Fotos 1"]);
    // Las mesas las pasa otro: está en un tiempo que no es suyo.
    await act(async () => video.estado(laUno({ momento: tiempo(2), tiempo: tiempo(2), ...mesas })));
    expect(de("[data-llamada-mesas]")).toBeNull();
    await act(async () => video.estado(laUno({ momento: tiempo(0), tiempo: tiempo(0), muestra: "marcador" })));
    await pulsar(de('[data-estilo-pantalla="borde"]'));
    expect(video.ordenes).toContainEqual(["estiloMarcador", "borde"]);
    const sorpresa = (clave) => laUno({ momento: { tipo: "sorpresa", clave }, tiempo: tiempo(0), poniendo: clave, posicion: 3, duracion: 30, hay: { logo: true, fotos1: true, fotos2: true } });
    await act(async () => video.estado(sorpresa("fotos1")));
    expect(de("[data-transporte-video]")).not.toBeNull();
    await act(async () => video.estado(sorpresa("fotos2")));
    expect(de("[data-transporte-video]")).toBeNull();
    vista.desmontar();
    // Con todo el mando, sin preguntar y con el Piloto.
    vista = await mandoDe(["multimedia"]);
    await soloMando();
    await act(async () => video.estado(laUno({ momento: tiempo(3), tiempo: tiempo(3) })));
    expect(nombresDelMando()).toEqual(["1 · Acreditación", "2 · Cóctel", "3 · Acomodación", "4 · Baile", "Fotos 1", "Fotos 2", "Logo"]);
    await pulsar(de('[data-pieza="tiempo:2"]'));
    expect(momentos()).toEqual(["tiempo:2"]);
    vista.desmontar();
  });
});

