// La puerta del tablón, DIBUJADA (v88.6, él): con «Solo con enlace
// personal», el enlace general solo dice que se pida el acceso al
// colaborador; el personal sigue pidiendo solo el año.
import { it, expect, vi, beforeEach, afterEach } from "vitest";
import { act } from "react";
import { montar } from "../pruebas/dibujar";
import { SOLO_PERSONAL, AVISO_ENLACE_PERSONAL, AVISO_ENLACE_GENERAL } from "../lib/tablonEntrada";

const CLAVE = "0123456789abcdef";
const llamadas = [];
let soloPersonal = false;
let valen = [];
let quien = null;
let cerradas = false;
let fechas = {};
let novedades = [];
const servidor = {
  tablon_verificar_token: () => true,
  evento_publico: () => ({ nombre: "Las Bodas de todos", tablonSoloPersonal: soloPersonal, cancionesCerradas: cerradas, ...fechas }),
  tablon_obtener_pregunta: () => "Apellido familiar y nombre",
  tablon_anios: () => ({ desde: 1950, hasta: 2000 }),
  tablon_por_clave: (a) => (a.p_clave === CLAVE ? { nombre: "Pacheco, Ana", respuesta: CLAVE } : null),
  tablon_verificar_respuesta: (a) => valen.includes(a.p_respuesta),
  tablon_falta_anio: () => false,
  tablon_quien_soy: () => quien,
  tablon_listar_novedades: () => novedades,
};
vi.mock("../supabaseClient", () => ({
  supabase: {
    rpc: async (nombre, args) => {
      llamadas.push({ nombre, args });
      return { data: servidor[nombre] ? servidor[nombre](args) : null, error: null };
    },
    // La música de fondo: ninguna.
    storage: { from: () => ({ list: async () => ({ data: [] }), getPublicUrl: () => ({ data: { publicUrl: "" } }) }) },
  },
}));
const { VistaTablon } = await import("./VistaTablon");

const enlace = (consulta) => window.history.replaceState(null, "", `/?tablon=t1${consulta}`);
const abrir = async () => {
  const vista = montar(<VistaTablon token="t1" />);
  for (let i = 0; i < 5; i++) await act(async () => {});
  return vista;
};
const texto = () => document.body.textContent;

beforeEach(() => {
  llamadas.length = 0;
  soloPersonal = false;
  valen = [];
  quien = null;
  cerradas = false;
  fechas = {};
  novedades = [];
  enlace("");
  try {
    localStorage.clear();
  } catch {
    /* sin memoria */
  }
});
afterEach(() => enlace(""));

it("con la casilla, el enlace general solo dice que se pida el acceso al colaborador", async () => {
  soloPersonal = true;
  const vista = await abrir();
  expect(texto()).toContain(SOLO_PERSONAL);
  expect(document.body.querySelector("form")).toBeNull();
  expect(document.body.querySelector("input")).toBeNull();
  vista.desmontar();
});

it("sin la casilla, la puerta de siempre: apellido, nombre y año", async () => {
  const vista = await abrir();
  expect(texto()).not.toContain(SOLO_PERSONAL);
  expect(document.body.querySelector('input[placeholder="Ej.: Apellido Nombre"]')).not.toBeNull();
  expect(texto()).toContain(AVISO_ENLACE_GENERAL);
  vista.desmontar();
});

it("con la casilla, el enlace personal pide solo el año, y «¿No eres tú?» lleva al mensaje", async () => {
  soloPersonal = true;
  enlace(`&yo=${CLAVE}`);
  const vista = await abrir();
  expect(texto()).toContain("Hola, Pacheco, Ana");
  // El aviso rojo: lo manda su colaborador, no el grupo de WhatsApp (v91.6).
  expect(texto()).toContain(AVISO_ENLACE_PERSONAL);
  expect(texto()).not.toContain("WhatsApp");
  expect(document.body.querySelector('input[placeholder="Ej.: Apellido Nombre"]')).toBeNull();
  const noSoyYo = [...document.body.querySelectorAll("button")].find((b) => b.textContent === "¿No eres tú?");
  expect(noSoyYo).toBeTruthy();
  await act(async () => noSoyYo.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  expect(texto()).toContain(SOLO_PERSONAL);
  vista.desmontar();
});

it("lo guardado de antes con su nombre entra con su enlace, ya con su clave, y se recuerda así", async () => {
  soloPersonal = true;
  valen = [`${CLAVE} 1975`];
  enlace(`&yo=${CLAVE}`);
  localStorage.setItem("tablon-respuesta-t1", "Pacheco Ana 1975");
  const vista = await abrir();
  expect(llamadas.find((l) => l.nombre === "tablon_verificar_respuesta").args.p_respuesta).toBe(`${CLAVE} 1975`);
  expect(localStorage.getItem("tablon-respuesta-t1")).toBe(`${CLAVE} 1975`);
  vista.desmontar();
});

it("con la casilla, lo guardado con el nombre por el enlace general ya no entra: el mensaje", async () => {
  soloPersonal = true;
  localStorage.setItem("tablon-respuesta-t1", "Pacheco Ana 1975");
  const vista = await abrir();
  expect(texto()).toContain(SOLO_PERSONAL);
  expect(localStorage.getItem("tablon-respuesta-t1")).toBeNull();
  vista.desmontar();
});

// v92.1 (él): sus canciones, desde el tablón, solo con su enlace personal;
// v92.3: dentro de «Comprueba tus datos», con «Cambiar».
const ANA = { nombre: "Pacheco, Ana", cancion: "Titanium — David Guetta", alergias: "", datosCompletos: true };
const abrirDatos = async () => {
  const titulo = [...document.body.querySelectorAll("button")].find((b) => b.textContent.includes("Comprueba tus datos"));
  await act(async () => titulo.dispatchEvent(new MouseEvent("click", { bubbles: true })));
};

it("dentro con su enlace personal, «Cambiar» junto a sus canciones; por la puerta general, solo se ven", async () => {
  valen = [`${CLAVE} 1975`, "Pacheco Ana 1975"];
  quien = ANA;
  enlace(`&yo=${CLAVE}`);
  localStorage.setItem("tablon-respuesta-t1", `${CLAVE} 1975`);
  let vista = await abrir();
  expect(texto()).toContain("Has entrado como Pacheco, Ana");
  await abrirDatos();
  expect(texto()).toContain("Titanium — David Guetta");
  expect(document.body.querySelector('button[title="Cambiar tus canciones"]')).toBeTruthy();
  // La tarjeta aparte de la v92.1 ya no está.
  expect(texto()).not.toContain("Tus canciones para bailar");
  vista.desmontar();

  enlace("");
  localStorage.setItem("tablon-respuesta-t1", "Pacheco Ana 1975");
  vista = await abrir();
  expect(texto()).toContain("Has entrado como Pacheco, Ana");
  await abrirDatos();
  expect(texto()).toContain("Titanium — David Guetta");
  expect(document.body.querySelector('button[title="Cambiar tus canciones"]')).toBeNull();
  vista.desmontar();
});

// v92.2 (él: «no veo dónde editar las canciones»): abrió el tablón sin su
// clave en la dirección (enlace general, icono, marcador), pero este móvil
// recuerda que entró con su enlace personal.
it("sin la clave en la dirección, pero recordando su enlace personal: puede cambiarlas, y su email se pide con su clave", async () => {
  valen = [`${CLAVE} 1975`];
  quien = ANA;
  localStorage.setItem("tablon-respuesta-t1", `${CLAVE} 1975`);
  const vista = await abrir();
  await abrirDatos();
  expect(document.body.querySelector('button[title="Cambiar tus canciones"]')).toBeTruthy();
  expect(texto()).toContain(AVISO_ENLACE_PERSONAL);
  const email = llamadas.find((l) => l.nombre === "tablon_mi_email");
  expect(email.args.p_clave).toBe(CLAVE);
  vista.desmontar();
});

// v92.4 (él): con el tablón ya abierto, el anfitrión abrió las canciones y
// «Cambiar» no salía hasta el minuto. Ahora se vuelve a leer al abrir
// «Comprueba tus datos» y al volver a su ventana.
it("si el anfitrión abre las canciones con el tablón abierto, «Cambiar» sale al abrir «Comprueba tus datos»", async () => {
  valen = [`${CLAVE} 1975`];
  quien = ANA;
  cerradas = true;
  localStorage.setItem("tablon-respuesta-t1", `${CLAVE} 1975`);
  const vista = await abrir();
  const cambiar = () => document.body.querySelector('button[title="Cambiar tus canciones"]');
  await abrirDatos();
  expect(cambiar()).toBeNull();
  await abrirDatos(); // plegarlo
  cerradas = false;
  await abrirDatos();
  for (let i = 0; i < 3; i++) await act(async () => {});
  expect(cambiar()).toBeTruthy();
  vista.desmontar();
});

it("al volver a la ventana del tablón, lo vuelve a leer", async () => {
  valen = [`${CLAVE} 1975`];
  quien = ANA;
  localStorage.setItem("tablon-respuesta-t1", `${CLAVE} 1975`);
  const vista = await abrir();
  const lecturas = () => llamadas.filter((l) => l.nombre === "evento_publico").length;
  const antes = lecturas();
  await act(async () => window.dispatchEvent(new Event("focus")));
  expect(lecturas()).toBe(antes + 1);
  vista.desmontar();
});

// v92.6 (él): «Añadir a mi calendario», solo con la fecha confirmada.
it("con la fecha confirmada, «Añadir a mi calendario»; sin confirmar, no", async () => {
  valen = [`${CLAVE} 1975`];
  quien = ANA;
  localStorage.setItem("tablon-respuesta-t1", `${CLAVE} 1975`);
  fechas = { fecha: "2026-12-11", hora: "19:00", fechaSinConfirmar: false, tablonOcultarFecha: false };
  let vista = await abrir();
  expect(texto()).toContain("Añadir a mi calendario");
  vista.desmontar();
  fechas = { fecha: "2026-12-11", hora: "19:00", fechaSinConfirmar: true, tablonOcultarFecha: false };
  vista = await abrir();
  expect(texto()).toContain("Has entrado como Pacheco, Ana");
  expect(texto()).not.toContain("Añadir a mi calendario");
  vista.desmontar();
});

// v103.1 (él: «los que son invitados por el evento deberían poder ver ese
// regalo dorado en pago»).
it("a quien invita el evento, «Recaudación» con el regalo en vez del visto", async () => {
  valen = [`${CLAVE} 1975`];
  localStorage.setItem("tablon-respuesta-t1", `${CLAVE} 1975`);
  quien = { ...ANA, alergias: "No", pagado: true, presente: false, invitaEvento: true };
  let vista = await abrir();
  const ronda = () => document.body.querySelector('[data-ronda="recaudacion"]');
  expect(ronda().getAttribute("data-estado")).toBe("hecha");
  expect(ronda().querySelector("[data-regalo]")).toBeTruthy();
  expect(ronda().textContent).toContain("Pagado");
  vista.desmontar();
  quien = { ...ANA, alergias: "No", pagado: true, presente: false, invitaEvento: false };
  vista = await abrir();
  expect(ronda().querySelector("[data-regalo]")).toBeNull();
  vista.desmontar();
});

// v107 (él: «al tocar … programa del evento, que se abra directamente la
// imagen completa en la pantalla … Luego con su X para cerrar y que se quede
// otra vez en el tablón»).
it("una entrada con imagen se abre a pantalla entera al tocarla, y la X la cierra; las de texto, como siempre", async () => {
  valen = [`${CLAVE} 1975`];
  quien = ANA;
  localStorage.setItem("tablon-respuesta-t1", `${CLAVE} 1975`);
  novedades = [
    { id: "n1", titulo: "Programa del evento", cuerpo: "", publicada: true, esNovedad: false, creadaEn: "2026-11-30T10:00:00Z", imagen: "https://x.test/novedad-n1.jpg" },
    { id: "n2", titulo: "Cómo llegar", cuerpo: "En coche, por la TF-5.", publicada: true, esNovedad: false, creadaEn: "2026-11-29T10:00:00Z", imagen: null },
  ];
  const vista = await abrir();
  const entrada = (titulo) => [...document.body.querySelectorAll("button")].find((b) => b.textContent.includes(titulo));
  expect(entrada("Programa del evento").querySelector("[data-icono-imagen]")).toBeTruthy();
  expect(entrada("Cómo llegar").querySelector("[data-icono-imagen]")).toBeNull();

  await act(async () => entrada("Programa del evento").click());
  const imagen = document.body.querySelector("[data-imagen-noticia]");
  expect(imagen.getAttribute("src")).toBe("https://x.test/novedad-n1.jpg");
  await act(async () => document.body.querySelector('button[aria-label="Cerrar"]').click());
  expect(document.body.querySelector("[data-imagen-noticia]")).toBeNull();
  expect(texto()).toContain("Programa del evento");

  await act(async () => entrada("Cómo llegar").click());
  expect(texto()).toContain("En coche, por la TF-5.");
  expect(document.body.querySelector("[data-imagen-noticia]")).toBeNull();
  vista.desmontar();
});

// v124 (él: «la encuesta y las fotos entren por un email»): el enlace del
// email abre la encuesta con la nota que tocó, una sola vez, y la dirección
// queda limpia; con la opinión dada desde otro móvil, no la abre.
it("el enlace del email de opinión abre la encuesta con su nota y se quita de la dirección", async () => {
  valen = [`${CLAVE} 1975`];
  localStorage.setItem("tablon-respuesta-t1", `${CLAVE} 1975`);
  servidor.tablon_fotos = () => ({ abierta: true, maximo: 2, fotos: [], verificado: true });
  servidor.tablon_mi_opinion = () => ({ abierta: true, yaOpino: false, mia: null });
  try {
    enlace(`&yo=${CLAVE}&abrir=opinion&nota=4`);
    const vista = await abrir();
    expect(texto()).toContain("ES ANÓNIMA");
    expect(document.body.querySelector('[data-pregunta="general"] [aria-label^="4 estrella"]').getAttribute("aria-checked")).toBe("true");
    expect(window.location.search).toBe(`?tablon=t1&yo=${CLAVE}`);
    vista.desmontar();
    servidor.tablon_mi_opinion = () => ({ abierta: true, yaOpino: true, mia: null });
    enlace(`&yo=${CLAVE}&abrir=opinion&nota=4`);
    const otro = await abrir();
    expect(texto()).not.toContain("ES ANÓNIMA");
    expect(texto()).toContain("Ya se envió desde otro móvil.");
    otro.desmontar();
  } finally {
    delete servidor.tablon_fotos;
    delete servidor.tablon_mi_opinion;
  }
});

// v131.1 (él): con el resultado de la encuesta publicado, cada parte de más
// a menos estrellas, y el resto plegado (el verde, la FAQ con las Novedades);
// al quitarlo, todo como siempre.
it("con el resultado publicado: las estrellas de más a menos y el verde y la FAQ plegados", async () => {
  valen = [`${CLAVE} 1975`];
  quien = ANA;
  localStorage.setItem("tablon-respuesta-t1", `${CLAVE} 1975`);
  novedades = [{ id: "n2", titulo: "Cómo llegar", cuerpo: "En coche, por la TF-5.", publicada: true, esNovedad: false, creadaEn: "2026-11-29T10:00:00Z", imagen: null }];
  fechas = {
    lugar: "La finca",
    encuestaResultado: {
      participan: 63, de: 114, porcentaje: 55, media: 4.7,
      estrellas: [
        { id: "paso:acreditacion", texto: "Acreditación", media: 4.9, cuantos: 56 },
        { id: "paso:coctel", texto: "Cóctel", media: 4.0, cuantos: 55 },
      ],
    },
  };
  let vista = await abrir();
  const filas = [...document.body.querySelectorAll("[data-por-estrellas] [data-resumen]")].map((f) => f.textContent);
  expect(filas[0]).toContain("Acreditación");
  expect(filas[1]).toContain("Cóctel");
  expect(document.body.querySelector('[aria-label="Ver los datos del evento"]')).toBeTruthy();
  expect(texto()).not.toContain("Cómo llegar");
  expect(texto()).not.toContain("Información relativa al evento dividida por secciones");
  // Abierto a mano, se vuelve a plegar con su flecha aunque ya no haya cuenta atrás.
  await act(async () => document.body.querySelector('[aria-label="Ver los datos del evento"]').click());
  await act(async () => document.body.querySelector('[aria-label="Plegar los datos del evento"]').click());
  expect(document.body.querySelector('[aria-label="Ver los datos del evento"]')).toBeTruthy();
  vista.desmontar();

  fechas = { lugar: "La finca" };
  vista = await abrir();
  expect(document.body.querySelector('[aria-label="Ver los datos del evento"]')).toBeNull();
  expect(texto()).toContain("Cómo llegar");
  vista.desmontar();
});

// v131.2 (él): el botón del email de aniversario abre su tablón con sus dos
// fotos, la de boda y la de aniversario, cada una con «Descargar».
it("el enlace del email de aniversario: sus dos fotos con «Descargar», y se quita de la dirección", async () => {
  valen = [`${CLAVE} 1975`];
  localStorage.setItem("tablon-respuesta-t1", `${CLAVE} 1975`);
  fechas = { albumAbierto: true };
  servidor.tablon_fotos_aniversario = (a) => (a.p_clave === CLAVE ? { pase: "p1", boda: "boda/perez01.jpg", aniversario: "aniversario/perez01.jpg" } : null);
  const fetchDeVerdad = globalThis.fetch;
  globalThis.fetch = vi.fn(async (_url, opciones) => ({
    ok: true,
    json: async () => JSON.parse(opciones.body).paths.map((p) => ({ path: p, signedURL: `/object/sign/fotos-matrimonios/${p}?token=x` })),
  }));
  try {
    enlace(`&yo=${CLAVE}&abrir=aniversario`);
    const vista = await abrir();
    const tarjeta = document.body.querySelector("[data-tarjeta-aniversario]");
    expect(tarjeta.textContent).toContain("Sus fotos de aniversario");
    expect([...tarjeta.querySelectorAll("[data-foto-aniversario]")].map((f) => f.getAttribute("data-foto-aniversario"))).toEqual(["boda", "aniversario"]);
    expect(tarjeta.querySelector('[data-foto-aniversario="aniversario"] img').getAttribute("src")).toContain("miniaturas/aniversario/perez01.jpg");
    expect([...tarjeta.querySelectorAll("button")].map((b) => b.textContent)).toEqual(["Descargar", "Descargar"]);
    expect(globalThis.fetch.mock.calls[0][1].headers["x-album"]).toBe("p1");
    expect(window.location.search).toBe(`?tablon=t1&yo=${CLAVE}`);
    vista.desmontar();
    // Con el álbum cerrado ni se pregunta.
    fechas = { albumAbierto: false };
    llamadas.length = 0;
    const cerrado = await abrir();
    expect(document.body.querySelector("[data-tarjeta-aniversario]")).toBeNull();
    expect(llamadas.some((l) => l.nombre === "tablon_fotos_aniversario")).toBe(false);
    cerrado.desmontar();
  } finally {
    globalThis.fetch = fetchDeVerdad;
    delete servidor.tablon_fotos_aniversario;
  }
});
