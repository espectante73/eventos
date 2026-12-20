// La ventana «Día del evento» (v66-67): el estado en texto y el botón con
// lo que hace; cerrar pregunta antes. Llegadas y fotos, la misma fila.
import { it, expect, vi } from "vitest";
import { act } from "react";
import { montar } from "../../pruebas/dibujar";
import { supabase } from "../../supabaseClient";
import { VentanaDiaEvento, cuentaFotosFiesta } from "./VentanaDiaEvento";

const botones = (texto) => [...document.body.querySelectorAll("button")].filter((b) => b.textContent.trim() === texto);
const boton = (texto) => botones(texto)[0];
const sinFotos = () => Promise.resolve([]);

it("cerradas: dice «cerradas» y «Abrir» las abre sin preguntar", () => {
  const guardados = [];
  const vista = montar(
    <VentanaDiaEvento data={{ evento: { asistenciaAbierta: false }, persistEvento: (e) => guardados.push(e), obtenerFotosFiesta: sinFotos }} onCerrar={() => {}} />
  );
  expect(document.body.textContent).toContain("Acreditación · cerrada");
  vista.pulsar(boton("Abrir"));
  expect(guardados).toEqual([{ asistenciaAbierta: true }]);
  vista.desmontar();
});

it("abiertas: «Cerrar» pregunta antes, y con «Sí» las cierra", () => {
  const guardados = [];
  const vista = montar(
    <VentanaDiaEvento data={{ evento: { asistenciaAbierta: true }, persistEvento: (e) => guardados.push(e), obtenerFotosFiesta: sinFotos }} onCerrar={() => {}} />
  );
  vista.pulsar(boton("Cerrar"));
  expect(document.body.textContent).toContain("¿Cerrar la acreditación?");
  expect(guardados).toEqual([]);
  vista.pulsar(boton("Sí"));
  expect(guardados).toEqual([{ asistenciaAbierta: false }]);
  vista.desmontar();
});

it("las fotos: «Abrir» las abre; «Cerrar» pregunta antes", () => {
  const guardados = [];
  const evento = { asistenciaAbierta: true, fotosFiestaAbierta: false };
  const vista = montar(
    <VentanaDiaEvento data={{ evento, persistEvento: (e) => guardados.push(e), obtenerFotosFiesta: sinFotos }} onCerrar={() => {}} />
  );
  expect(document.body.textContent).toContain("Fotos · cerradas");
  // El último «Abrir»: antes van el de las llegadas (aquí abiertas) y el del marcador.
  vista.pulsar(botones("Abrir").at(-1));
  expect(guardados).toEqual([{ asistenciaAbierta: true, fotosFiestaAbierta: true }]);
  vista.desmontar();

  // v104: con la fecha de cierre ya pasada, reabrir la quita (si no, se cerrarían en el acto).
  const pasada = montar(
    <VentanaDiaEvento
      data={{ evento: { asistenciaAbierta: true, fotosFiestaAbierta: true, fotosFiestaHasta: "2020-01-01" }, persistEvento: (e) => guardados.push(e), obtenerFotosFiesta: sinFotos }}
      onCerrar={() => {}}
    />
  );
  expect(document.body.textContent).toContain("Fotos · cerradas");
  pasada.pulsar(botones("Abrir").at(-1));
  expect(guardados.at(-1)).toEqual({ asistenciaAbierta: true, fotosFiestaAbierta: true, fotosFiestaHasta: "" });
  pasada.desmontar();

  const abiertas = montar(
    <VentanaDiaEvento
      data={{ evento: { fotosFiestaAbierta: true, asistenciaAbierta: false }, persistEvento: (e) => guardados.push(e), obtenerFotosFiesta: sinFotos }}
      onCerrar={() => {}}
    />
  );
  abiertas.pulsar(boton("Cerrar"));
  expect(document.body.textContent).toContain("¿Cerrar las fotos?");
  abiertas.pulsar(boton("Sí"));
  expect(guardados.at(-1)).toEqual({ fotosFiestaAbierta: false, asistenciaAbierta: false });
  abiertas.desmontar();
});

it("la cuenta: fotos y familias, cada familia una vez", () => {
  expect(cuentaFotosFiesta([{ familia: "medina" }])).toEqual({ titulo: "1 foto", detalle: "De 1 familia, en un ZIP." });
  expect(cuentaFotosFiesta([{ familia: "medina" }, { familia: "medina" }, { familia: "abreu01" }])).toEqual({
    titulo: "3 fotos",
    detalle: "De 2 familias, en un ZIP.",
  });
});

// v99.3: las tarjetas QR ya no se descargan aquí, sino tras verlas («Ver»).
it("«Descargar» las fotos solo sale con alguna", async () => {
  const conFotos = () => Promise.resolve([{ id: "1", familia: "medina", quien: "Medina, Ana", ruta: "fiesta/1.jpg", creadaEn: "2026-11-13T22:47:00" }]);
  const sin = montar(<VentanaDiaEvento data={{ evento: {}, persistEvento: () => {}, obtenerFotosFiesta: sinFotos }} onCerrar={() => {}} />);
  await act(async () => {});
  expect(botones("Descargar")).toHaveLength(0);
  sin.desmontar();

  const con = montar(<VentanaDiaEvento data={{ evento: {}, persistEvento: () => {}, obtenerFotosFiesta: conFotos }} onCerrar={() => {}} />);
  await act(async () => {});
  expect(document.body.textContent).toContain("1 foto");
  expect(botones("Descargar")).toHaveLength(1);
  con.desmontar();
});

// v70.8 (él): llegadas y marcador, una sola fila «Acreditación». Desde
// v115.2 el marcador vive en Multimedia → Vídeo (él: «que se abriera en
// multimedia como todo lo demás»).
it("«Abrir» la acreditación lleva al marcador de Multimedia; «Cerrar», tras el «Sí», solo deja de acreditar", () => {
  const hechos = [];
  const marcador = { abrirAlAcreditar: () => hechos.push("multimedia"), abrir: () => hechos.push("enlace") };
  const guardados = [];
  const cerrada = montar(
    <VentanaDiaEvento data={{ evento: { asistenciaAbierta: false }, persistEvento: (e) => guardados.push(e), obtenerFotosFiesta: sinFotos }} onCerrar={() => {}} marcador={marcador} />
  );
  expect(document.body.textContent).not.toContain("Marcador");
  cerrada.pulsar(boton("Abrir"));
  expect(hechos).toEqual(["multimedia"]);
  expect(guardados).toEqual([{ asistenciaAbierta: true }]);
  cerrada.desmontar();

  const abierta = montar(
    <VentanaDiaEvento data={{ evento: { asistenciaAbierta: true }, persistEvento: (e) => guardados.push(e), obtenerFotosFiesta: sinFotos }} onCerrar={() => {}} marcador={marcador} />
  );
  abierta.pulsar(boton("Cerrar"));
  expect(document.body.textContent).not.toContain("se cierra el marcador");
  abierta.pulsar(boton("Sí"));
  expect(hechos).toEqual(["multimedia"]);
  expect(guardados.at(-1)).toEqual({ asistenciaAbierta: false });
  abierta.desmontar();
});

it("con la acreditación abierta, «Marcador en Multimedia» siempre a mano, sin tocar nada más", () => {
  let abierto = 0;
  const guardados = [];
  const vista = montar(
    <VentanaDiaEvento
      data={{ evento: { asistenciaAbierta: true }, persistEvento: (e) => guardados.push(e), obtenerFotosFiesta: sinFotos }}
      onCerrar={() => {}}
      marcador={{ abrir: () => (abierto += 1) }}
    />
  );
  vista.pulsar(document.body.querySelector("[data-marcador-multimedia]"));
  expect(document.body.querySelector("[data-marcador-multimedia]").textContent).toBe("Marcador en Multimedia");
  expect(abierto).toBe(1);
  expect(guardados).toEqual([]);
  vista.desmontar();
});

it("los «Abrir», iguales: rellenos", () => {
  const evento = { cronogramaBloques: [{ texto: "Baile", duracionMin: 60 }] };
  const vista = montar(<VentanaDiaEvento data={{ evento, persistEvento: () => {}, obtenerFotosFiesta: sinFotos }} onCerrar={() => {}} />);
  const fondos = botones("Abrir").map((b) => b.style.background);
  // Acreditación, Tiempo real (v109.2) y Fotos.
  expect(fondos).toHaveLength(3);
  expect(new Set(fondos).size).toBe(1);
  vista.desmontar();
});

// v109.2 (él): «Tiempo real», un acceso directo; abre su ventana.
it("«Tiempo real»: cuántos pasos llevan su hora y «Abrir» abre su ventana", () => {
  const abiertas = [];
  const evento = {
    cronogramaBloques: [{ texto: "Acreditación", duracionMin: 25 }, { texto: "Cóctel", duracionMin: 20 }],
    cronogramaReales: { "paso:acreditacion": "2026-12-11T19:04:00Z", "paso:otro": "2026-12-11T19:10:00Z" },
  };
  const vista = montar(<VentanaDiaEvento data={{ evento, persistEvento: () => {}, obtenerFotosFiesta: sinFotos }} onCerrar={() => {}} abrirTiempoReal={() => abiertas.push(1)} />);
  // Dos pasos y el fin; la marca de un paso que ya no está no cuenta.
  expect(document.body.querySelector("[data-cuenta-tiempo-real]").textContent).toBe(" · 1 de 3");
  vista.pulsar(botones("Abrir")[1]);
  expect(abiertas).toEqual([1]);
  vista.desmontar();
});

it("«Tiempo real» sin Cronograma: apagado y dice dónde se crea", () => {
  const vista = montar(<VentanaDiaEvento data={{ evento: {}, persistEvento: () => {}, obtenerFotosFiesta: sinFotos }} onCerrar={() => {}} abrirTiempoReal={() => {}} />);
  expect(botones("Abrir")[1].disabled).toBe(true);
  expect(document.body.textContent).toContain("Falta el Cronograma (en Configuración).");
  vista.desmontar();
});

// Lo de imprimir se fue a Acomodación (v109.2): aquí ya no está.
it("las tarjetas y los sobres ya no están aquí", () => {
  const vista = montar(<VentanaDiaEvento data={{ evento: {}, persistEvento: () => {}, obtenerFotosFiesta: sinFotos }} onCerrar={() => {}} />);
  for (const t of ["Tarjetas QR", "Tarjetas de acomodación", "Sobres de matrimonios"]) expect(document.body.textContent).not.toContain(t);
  vista.desmontar();
});

// v104.1 (él): las opiniones de prueba, con el Modo Pruebas, se borran al salir; se le dice.
it("Opiniones: cuántas y, con el Modo Pruebas, que las de ahora se borran al salir", async () => {
  const data = (evento) => ({
    evento: { fotosFiestaHasta: "", ...evento },
    persistEvento: () => {},
    obtenerFotosFiesta: sinFotos,
    obtenerOpiniones: async () => [{ respuestas: { general: 5 }, comentario: "" }],
  });
  const normal = montar(<VentanaDiaEvento data={data({})} onCerrar={() => {}} />);
  await act(async () => {});
  expect(document.body.textContent).toContain("Opiniones · 1");
  expect(document.body.querySelector("[data-opiniones-prueba]")).toBeNull();
  normal.desmontar();
  const prueba = montar(<VentanaDiaEvento data={data({ modoPruebasActivo: true })} onCerrar={() => {}} />);
  await act(async () => {});
  expect(document.body.querySelector("[data-opiniones-prueba]").textContent).toContain("se borran al salir");
  prueba.desmontar();
});

// v111 (él): el álbum. Él elige fuera, arrastra aquí las del ZIP y lo abre
// cuando quiere (abrirlo pregunta: es enseñarlo a los invitados).
const FOTO_ZIP = { id: "1", familia: "medina", quien: "Medina, Ana", ruta: "fiesta/1.jpg", creadaEn: "2026-12-11T22:47:00", elegida: true };
const conFotoElegida = () => Promise.resolve([FOTO_ZIP]);
const soltar = (el, nombres) =>
  act(() => {
    const e = new Event("drop", { bubbles: true, cancelable: true });
    Object.defineProperty(e, "dataTransfer", { value: { files: nombres.map((name) => ({ name })) } });
    el.dispatchEvent(e);
  });

it("el álbum sin el SQL de la v111: lo dice y «Elegir» no se puede pulsar", async () => {
  const vista = montar(<VentanaDiaEvento data={{ evento: {}, persistEvento: () => {}, obtenerFotosFiesta: conFotoElegida }} onCerrar={() => {}} />);
  await act(async () => {});
  expect(document.body.textContent).toContain("Falta subir el SQL de la versión 111.");
  expect(boton("Elegir").disabled).toBe(true);
  expect(document.body.textContent).not.toContain("Álbum ·");
  vista.desmontar();
});

it("el álbum: cuántas elegidas; «Abrir» pregunta antes y «Cerrar» cierra sin preguntar", async () => {
  const guardados = [];
  const cerrado = montar(<VentanaDiaEvento data={{ evento: { albumAbierto: null }, persistEvento: (e) => guardados.push(e), obtenerFotosFiesta: conFotoElegida }} onCerrar={() => {}} />);
  await act(async () => {});
  expect(document.body.querySelector("[data-elegidas]").textContent).toBe("Elegidas · 1");
  expect(document.body.textContent).toContain("Álbum · cerrado");
  cerrado.pulsar(botones("Abrir").at(-1));
  expect(document.body.textContent).toContain("¿Abrir el álbum?");
  expect(document.body.textContent).toContain("Quien tiene email lo verá en su tablón (1 foto).");
  expect(guardados).toEqual([]);
  cerrado.pulsar(boton("Sí"));
  expect(guardados).toEqual([{ albumAbierto: true }]);
  cerrado.desmontar();

  const abierto = montar(<VentanaDiaEvento data={{ evento: { albumAbierto: true }, persistEvento: (e) => guardados.push(e), obtenerFotosFiesta: conFotoElegida }} onCerrar={() => {}} />);
  await act(async () => {});
  expect(document.body.textContent).toContain("Álbum · abierto");
  abierto.pulsar(boton("Cerrar"));
  expect(guardados.at(-1)).toEqual({ albumAbierto: false });
  abierto.desmontar();
});

it("arrastrar: un vídeo que no es MP4 no entra; si dejan fuera alguna de antes, pregunta", async () => {
  const elegidas = [];
  const data = { evento: { albumAbierto: false }, persistEvento: () => {}, obtenerFotosFiesta: () => Promise.resolve([FOTO_ZIP, { ...FOTO_ZIP, id: "2", quien: "Abreu, Luis", ruta: "fiesta/2.jpg", elegida: false }]), elegirAlbum: async (ids) => elegidas.push(ids) };
  const vista = montar(<VentanaDiaEvento data={data} onCerrar={() => {}} />);
  await act(async () => {});
  const zona = document.body.querySelector("[data-soltar-album]");
  await soltar(zona, ["baile.mov"]);
  await act(async () => {});
  expect(document.body.textContent).toContain("No hay nada que añadir");
  expect(document.body.textContent).toContain("1 no es una foto ni un vídeo MP4 y no se ha añadido: baile.mov");
  vista.pulsar(boton("Entendido"));

  // Sin el SQL de la v127 (la lista no trae «archivo»), una tuya lo dice.
  await soltar(zona, ["IMG_0001.jpg"]);
  await act(async () => {});
  expect(document.body.textContent).toContain("Falta subir el SQL de la versión 127");
  vista.pulsar(boton("Entendido"));

  await soltar(zona, ["Abreu, Luis · 22.47.jpg"]);
  await act(async () => {});
  expect(document.body.textContent).toContain("¿Quitar la otra?");
  expect(boton("No")).toBeTruthy();
  expect(elegidas).toEqual([]);
  vista.desmontar();
});

// v127 (él): «fotos que añade el administrador».
const DE_INVITADO = { ...FOTO_ZIP, archivo: null };
const TUYA = { id: "t1", familia: "(anfitrión)", quien: "Anfitrión", ruta: "album/t1-original.jpg", creadaEn: "2026-12-15T10:00:00", elegida: true, archivo: "IMG_1.jpg|0" };

it("arrastrar las tuyas: pregunta si se añaden y si son de familia; las de antes no salen", async () => {
  const vista = montar(<VentanaDiaEvento data={{ evento: { albumAbierto: true }, persistEvento: () => {}, obtenerFotosFiesta: async () => [DE_INVITADO, TUYA], elegirAlbum: async () => 1 }} onCerrar={() => {}} />);
  await act(async () => {});
  const zona = document.body.querySelector("[data-soltar-album]");
  await soltar(zona, ["IMG_1.jpg", "IMG_2.jpg", "IMG_3.jpg"]);
  await act(async () => {});
  expect(document.body.textContent).toContain("¿Añadir 2 fotos tuyas?");
  expect(document.body.textContent).toContain("El álbum está abierto: se verán según suban.");
  vista.pulsar(boton("Sí"));
  expect(document.body.textContent).toContain("¿Son fotos de familia?");
  expect(document.body.textContent).not.toContain("¿Quitar");
  vista.desmontar();
});

it("arrastrar vídeos tuyos: solo una pregunta, y con fotos, la de familia es por ellas", async () => {
  const vista = montar(<VentanaDiaEvento data={{ evento: { albumAbierto: false }, persistEvento: () => {}, obtenerFotosFiesta: async () => [DE_INVITADO, { ...TUYA, id: "v", ruta: "album/v.mp4", archivo: "Cena.mp4|0" }], elegirAlbum: async () => 1 }} onCerrar={() => {}} />);
  await act(async () => {});
  const zona = document.body.querySelector("[data-soltar-album]");
  await soltar(zona, ["Baile.mp4"]);
  await act(async () => {});
  expect(document.body.textContent).toContain("¿Añadir 1 vídeo tuyo?");
  expect(document.body.textContent).toContain("El vídeo va arriba del todo, en «Vídeos».");
  vista.pulsar(boton("No"));
  await soltar(zona, ["Baile.mp4", "IMG_2.jpg"]);
  await act(async () => {});
  expect(document.body.textContent).toContain("¿Añadir 1 foto y 1 vídeo tuyos?");
  vista.pulsar(boton("Sí"));
  expect(document.body.textContent).toContain("¿Es una foto de familia?");
  vista.pulsar(boton("Cancelar") || document.body.querySelectorAll('[aria-label="Cerrar"]')[1]);
  // El que ya está, no se repite; y al abrir el álbum se cuenta aparte.
  await soltar(zona, ["Cena.mp4"]);
  await act(async () => {});
  expect(document.body.textContent).toContain("El álbum tiene 1 foto y 1 vídeo.");
  vista.desmontar();
});

it("las tuyas: cuentan en «Elegidas», no en las de los invitados, y su papelera pregunta y la quita", async () => {
  const quitadas = [];
  const borradas = [];
  const cajon = vi.spyOn(supabase.storage, "from").mockReturnValue({ createSignedUrls: async () => ({ data: [] }), remove: async (rutas) => borradas.push(...rutas) });
  const data = { evento: { albumAbierto: false }, persistEvento: () => {}, obtenerFotosFiesta: async () => [DE_INVITADO, TUYA, { ...TUYA, id: "t2", archivo: "IMG_2.jpg|0" }], quitarFotoAlbum: async (id) => Boolean(quitadas.push(id)) };
  const vista = montar(<VentanaDiaEvento data={data} onCerrar={() => {}} />);
  await act(async () => {});
  expect(document.body.querySelector("[data-elegidas]").textContent).toBe("Elegidas · 3");
  expect(document.body.textContent).toContain("1 foto");
  expect(document.body.textContent).toContain("De 1 familia, en un ZIP.");
  const franja = document.body.querySelector("[data-franja-plegable]");
  expect(franja.textContent).toBe("Tuyas · 2Mostrar");
  expect(document.body.querySelectorAll("[data-foto-tuya]").length).toBe(0);
  vista.pulsar(franja);
  expect(document.body.querySelectorAll("[data-foto-tuya]").length).toBe(2);
  vista.pulsar(document.body.querySelector('[data-foto-tuya="t1"] button'));
  expect(document.body.textContent).toContain("¿Eliminar esta foto?");
  expect(quitadas).toEqual([]);
  vista.pulsar(boton("Sí, eliminar"));
  await act(async () => {});
  await act(async () => {});
  expect(quitadas).toEqual(["t1"]);
  expect(borradas).toEqual(["album/t1-original.jpg", "album/t1-medio.jpg", "album/t1-mini.jpg"]);
  expect(franja.textContent).toBe("Tuyas · 1Ocultar");
  vista.desmontar();
  cajon.mockRestore();
});

it("«Ver» el álbum: relee las fotos, y «Al álbum» mete una sin perder las que ya estaban", async () => {
  const cajon = vi.spyOn(supabase.storage, "from").mockReturnValue({ createSignedUrls: async (rutas) => ({ data: rutas.map((path) => ({ path, signedUrl: `u:${path}` })) }) });
  const elegidas = [];
  let lista = [DE_INVITADO];
  const data = { evento: { albumAbierto: false }, persistEvento: () => {}, obtenerFotosFiesta: async () => lista, elegirAlbum: async (ids) => elegidas.push(ids) };
  const vista = montar(<VentanaDiaEvento data={data} onCerrar={() => {}} />);
  await act(async () => {});
  expect(document.body.textContent).toContain("Como lo verán los invitados: quita fotos o cámbialas de sitio.");
  // Otra persona sube una con la ventana ya abierta.
  lista = [DE_INVITADO, { ...DE_INVITADO, id: "9", ruta: "fiesta/9.jpg", elegida: false }];
  vista.pulsar(document.body.querySelector("[data-revisar-album]"));
  await act(async () => {});
  await act(async () => {});
  expect(document.body.textContent).toContain("1 de invitados sin elegir: decide una a una.");
  vista.pulsar(document.body.querySelector('[data-foto-album="9"]'));
  vista.pulsar(document.body.querySelector("[data-al-album]"));
  await act(async () => {});
  expect(elegidas).toEqual([["1", "9"]]);
  expect(document.body.querySelector("[data-elegidas]").textContent).toBe("Elegidas · 2");
  vista.desmontar();
  cajon.mockRestore();
});

it("«Ver» el álbum: sin el SQL de la v127.3, mover lo dice", async () => {
  const cajon = vi.spyOn(supabase.storage, "from").mockReturnValue({ createSignedUrls: async (rutas) => ({ data: rutas.map((path) => ({ path, signedUrl: `u:${path}` })) }), remove: async () => ({}) });
  const ver = () => document.body.querySelector("[data-revisar-album]");
  const movidas = [];
  let lista = [DE_INVITADO];
  const data = { evento: { albumAbierto: false }, persistEvento: () => {}, obtenerFotosFiesta: async () => lista, moverFotoAlbum: async (id, f) => Boolean(movidas.push([id, f])) };
  for (const conSql of [false, true]) {
    lista = [conSql ? { ...DE_INVITADO, albumFamilia: null } : DE_INVITADO];
    const vista = montar(<VentanaDiaEvento data={{ ...data }} onCerrar={() => {}} />);
    await act(async () => {});
    vista.pulsar(ver());
    await act(async () => {});
    await act(async () => {});
    vista.pulsar(document.body.querySelector("[data-foto-album]"));
    vista.pulsar(boton("A Familia"));
    await act(async () => {});
    if (conSql) {
      expect(movidas).toEqual([["1", true]]);
      expect(boton("A Momentos")).toBeTruthy();
    } else {
      expect(movidas).toEqual([]);
      expect(document.body.textContent).toContain("Falta subir el SQL de la versión 127.3.");
    }
    vista.desmontar();
  }
  cajon.mockRestore();
});

// v111.1: el email del álbum, uno a cada persona con email y su enlace.
// Desde la v124 hay dos «Enviar» (el de opinión y fotos, arriba).
const enviarAlbum = () => document.body.querySelector('[data-enviar="album"]');
const conEmail = (id) => ({ id, nombre: "Ana", apellido: `Ap${id}`, confirmado: true, claveTablon: `k${id}`, email: `${id}@x.es` });
const dataEmail = (evento, extra = {}) => ({
  evento: { albumAbierto: true, plantillaAlbum: null, urlPublica: "https://nexuspoint.rsvp", ...evento },
  invitados: [conEmail("a"), conEmail("b")],
  colaboradores: [],
  tokenTablon: "T",
  avisosEnviados: [{ tipo: "album", destinatario: "a@x.es", exito: true, creadoEn: "2020-01-01T00:00:00Z" }],
  persistEvento: () => {},
  obtenerFotosFiesta: conFotoElegida,
  verColaEmails: async () => [],
  programarEmails: async (_tipo, { filas }) => filas.length,
  verEmailTanda: async (tipo, { html, enlace }) => `${html}<a href="${enlace}&abrir=${tipo}">Botón de ${tipo}</a>`,
  ...extra,
});

it("el email del álbum: sin su SQL lo dice; cerrado, no se puede enviar", async () => {
  const sinSql = dataEmail({});
  delete sinSql.evento.plantillaAlbum;
  const sin = montar(<VentanaDiaEvento data={sinSql} onCerrar={() => {}} />);
  await act(async () => {});
  expect(document.body.textContent).toContain("Falta subir el SQL de la versión 111.1.");
  sin.desmontar();
  const cerrado = montar(<VentanaDiaEvento data={dataEmail({ albumAbierto: false })} onCerrar={() => {}} />);
  await act(async () => {});
  expect(document.body.textContent).toContain("Se envía con el álbum abierto.");
  expect(enviarAlbum().disabled).toBe(true);
  cerrado.desmontar();
});

it("el email del álbum: cuántos lo tienen, pregunta antes y sale solo a los que faltan", async () => {
  const enviados = [];
  let recargado = 0;
  const data = dataEmail({}, { enviarEmailTanda: async (_tipo, d) => (enviados.push(d), true), recargarAvisosEnviados: () => (recargado += 1) });
  const vista = montar(<VentanaDiaEvento data={data} onCerrar={() => {}} />);
  await act(async () => {});
  expect(document.body.querySelector("[data-email-album]").textContent).toBe("Email del álbum · 1 de 2");
  vista.pulsar(enviarAlbum());
  expect(document.body.textContent).toContain("Enviar el email del álbum");
  expect(document.body.textContent).toContain("Ahora, a 1 persona, cada una con su enlace.");
  expect(enviados).toEqual([]);
  await act(async () => boton("Aceptar y enviar").dispatchEvent(new MouseEvent("click", { bubbles: true })));
  await act(async () => {});
  expect(enviados.map((d) => d.email)).toEqual(["b@x.es"]);
  expect(enviados[0].enlace).toBe("https://nexuspoint.rsvp?tablon=T&yo=kb");
  expect(enviados[0].asunto).toMatch(/^Álbum del evento — /);
  expect(recargado).toBe(1);
  expect(document.body.textContent).toContain("Enviado a 1 persona.");
  vista.pulsar(boton("Entendido"));
  // El recién salido ya cuenta, antes de que la lista se ponga al día.
  expect(document.body.querySelector("[data-email-album]").textContent).toBe("Email del álbum · 2 de 2");
  expect(document.body.textContent).toContain("Ya lo tienen todos.");
  vista.desmontar();
});

// v111.2 (él): como mucho 60 al día y sin partir familias; el resto, a la
// lista de espera, que sale sola.
it("el email del álbum: sin el SQL de la 124 (su lista de espera) lo dice y no deja enviar", async () => {
  const vista = montar(<VentanaDiaEvento data={dataEmail({}, { verColaEmails: async () => null })} onCerrar={() => {}} />);
  await act(async () => {});
  expect(document.body.textContent).toContain("Falta subir el SQL de la versión 124.");
  expect(enviarAlbum().disabled).toBe(true);
  vista.desmontar();
});

it("el email del álbum: la familia que no cabe hoy pasa entera a mañana", async () => {
  const hoy = new Date().toISOString();
  const yaHoy = [...Array(58)].map((_, i) => ({ tipo: "album", destinatario: `otro${i}@x.es`, exito: true, creadoEn: hoy }));
  const enviados = [];
  let cola = [];
  const programados = [];
  const data = dataEmail(
    {},
    {
      invitados: [conEmail("a"), conEmail("d"), { ...conEmail("b"), grupoFamiliar: "Fam" }, { ...conEmail("c"), grupoFamiliar: "Fam" }],
      avisosEnviados: [{ tipo: "album", destinatario: "a@x.es", exito: true, creadoEn: "2020-01-01T00:00:00Z" }, ...yaHoy],
      enviarEmailTanda: async (_tipo, d) => (enviados.push(d.email), true),
      recargarAvisosEnviados: () => {},
      verColaEmails: async () => cola,
      programarEmails: async (_tipo, { filas }) => {
        programados.push(...filas);
        cola = filas.map((f) => ({ email: f.email, enviarDesde: new Date(Date.now() + 86400000).toISOString() }));
        return filas.length;
      },
    }
  );
  const vista = montar(<VentanaDiaEvento data={data} onCerrar={() => {}} />);
  await act(async () => {});
  vista.pulsar(enviarAlbum());
  expect(document.body.textContent).toContain("Ahora, a 1 persona");
  expect(document.body.textContent).toContain("2 mañana");
  await act(async () => boton("Aceptar y enviar").dispatchEvent(new MouseEvent("click", { bubbles: true })));
  await act(async () => {});
  expect(enviados).toEqual(["d@x.es"]);
  expect(programados).toEqual([
    { email: "b@x.es", enlace: "https://nexuspoint.rsvp?tablon=T&yo=kb", tanda: 1 },
    { email: "c@x.es", enlace: "https://nexuspoint.rsvp?tablon=T&yo=kc", tanda: 1 },
  ]);
  expect(document.body.textContent).toContain("Programados 2: salen solos");
  vista.pulsar(boton("Entendido"));
  // Los que esperan no se vuelven a mandar: «Enviar» queda apagado.
  expect(document.body.textContent).toContain("Programados 2: el siguiente,");
  expect(enviarAlbum().disabled).toBe(true);
  vista.desmontar();
});

it("el email del álbum: si no se puede programar, no sale ninguno", async () => {
  const enviados = [];
  const data = dataEmail({}, { enviarEmailTanda: async (_tipo, d) => (enviados.push(d), true), programarEmails: async () => null });
  const vista = montar(<VentanaDiaEvento data={data} onCerrar={() => {}} />);
  await act(async () => {});
  vista.pulsar(enviarAlbum());
  await act(async () => boton("Aceptar y enviar").dispatchEvent(new MouseEvent("click", { bubbles: true })));
  await act(async () => {});
  expect(enviados).toEqual([]);
  expect(document.body.textContent).toContain("No se pudo programar");
  vista.desmontar();
});

// v124 (él: «la encuesta y las fotos entren por un email»): la misma fila
// que el del álbum, con las fotos abiertas y su propio tipo.
const enviarOpinion = () => document.body.querySelector('[data-enviar="opinion"]');
const dataOpinion = (evento, extra = {}) =>
  dataEmail(
    { fotosFiestaAbierta: true, fotosFiestaHasta: "", plantillaOpinion: null, ...evento },
    { obtenerFotosFiesta: () => Promise.resolve([]), avisosEnviados: [{ tipo: "opinion", destinatario: "a@x.es", exito: true, creadoEn: "2020-01-01T00:00:00Z" }], ...extra }
  );

it("el email de opinión y fotos: sin su SQL lo dice; con las fotos cerradas, no se envía", async () => {
  const sinSql = dataOpinion({});
  delete sinSql.evento.plantillaOpinion;
  const sin = montar(<VentanaDiaEvento data={sinSql} onCerrar={() => {}} />);
  await act(async () => {});
  expect(document.body.querySelector("[data-email-opinion]").textContent).toBe("Email de opinión y fotos");
  expect(document.body.textContent).toContain("Falta subir el SQL de la versión 124.");
  expect(enviarOpinion().disabled).toBe(true);
  sin.desmontar();
  const cerrado = montar(<VentanaDiaEvento data={dataOpinion({ fotosFiestaAbierta: false })} onCerrar={() => {}} />);
  await act(async () => {});
  expect(document.body.textContent).toContain("Se envía con las fotos abiertas.");
  expect(enviarOpinion().disabled).toBe(true);
  cerrado.desmontar();
});

it("el email de opinión y fotos: cuenta los suyos (no los del álbum), pregunta y sale con su tipo", async () => {
  const enviados = [];
  const data = dataOpinion(
    {},
    {
      // Uno del álbum a «b»: no cuenta como si tuviera el de opinión.
      avisosEnviados: [
        { tipo: "opinion", destinatario: "a@x.es", exito: true, creadoEn: "2020-01-01T00:00:00Z" },
        { tipo: "album", destinatario: "b@x.es", exito: true, creadoEn: "2020-01-01T00:00:00Z" },
      ],
      enviarEmailTanda: async (tipo, d) => (enviados.push({ tipo, ...d }), true),
      recargarAvisosEnviados: () => {},
    }
  );
  const vista = montar(<VentanaDiaEvento data={data} onCerrar={() => {}} />);
  await act(async () => {});
  expect(document.body.querySelector("[data-email-opinion]").textContent).toBe("Email de opinión y fotos · 1 de 2");
  vista.pulsar(enviarOpinion());
  expect(document.body.textContent).toContain("Enviar el email de opinión y fotos");
  await act(async () => boton("Aceptar y enviar").dispatchEvent(new MouseEvent("click", { bubbles: true })));
  await act(async () => {});
  expect(enviados.map((d) => [d.tipo, d.email])).toEqual([["opinion", "b@x.es"]]);
  expect(enviados[0].enlace).toBe("https://nexuspoint.rsvp?tablon=T&yo=kb");
  expect(enviados[0].asunto).toMatch(/^Tu opinión y tus fotos — /);
  expect(enviados[0].html).toContain("El evento en general");
  expect(document.body.textContent).toContain("Enviado a 1 persona.");
  vista.desmontar();
});

// v124.1 (él: «en la app todo tiene vista previa»): antes de enviar, el
// reparto y el email tal cual sale (el cuerpo, de la base, con un enlace de
// muestra), con «Aceptar y enviar» arriba; «Cancelar» no manda nada.
it("la vista previa: el reparto, el asunto y el email de la base con un enlace de muestra; «Cancelar» no envía", async () => {
  const enviados = [];
  const pedidos = [];
  const data = dataOpinion(
    {},
    {
      enviarEmailTanda: async (tipo, d) => (enviados.push(d), true),
      verEmailTanda: async (tipo, d) => (pedidos.push({ tipo, ...d }), `${d.html}<a href="${d.enlace}&abrir=fotos">Sube tu foto</a>`),
    }
  );
  const vista = montar(<VentanaDiaEvento data={data} onCerrar={() => {}} />);
  await act(async () => {});
  await act(async () => enviarOpinion().dispatchEvent(new MouseEvent("click", { bubbles: true })));
  await act(async () => {});
  expect(document.body.querySelector("[data-previa-reparto]").textContent).toBe("Ahora, a 1 persona, cada una con su enlace.");
  expect(document.body.textContent).toMatch(/Tu opinión y tus fotos — /);
  expect(pedidos).toEqual([{ tipo: "opinion", html: expect.stringContaining("El evento en general"), enlace: "https://nexuspoint.rsvp?tablon=muestra" }]);
  const email = document.body.querySelector("[data-previa-email]");
  expect(email.querySelector("a").getAttribute("href")).toBe("https://nexuspoint.rsvp?tablon=muestra&abrir=fotos");
  // Los botones, arriba: antes que el email.
  const aceptar = boton("Aceptar y enviar");
  expect(aceptar.compareDocumentPosition(email) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  await act(async () => boton("Cancelar").dispatchEvent(new MouseEvent("click", { bubbles: true })));
  expect(document.body.querySelector("[data-previa-email]")).toBeNull();
  expect(enviados).toEqual([]);
  vista.desmontar();
});

it("la vista previa sin el SQL de la 124.1: su texto, y dice que faltan los botones", async () => {
  const vista = montar(<VentanaDiaEvento data={dataOpinion({}, { verEmailTanda: async () => null })} onCerrar={() => {}} />);
  await act(async () => {});
  await act(async () => enviarOpinion().dispatchEvent(new MouseEvent("click", { bubbles: true })));
  await act(async () => {});
  expect(document.body.querySelector("[data-previa-email]").textContent).toContain("El evento en general");
  expect(document.body.textContent).toContain("Falta subir el SQL de la versión 124.1 para ver también los botones.");
  vista.desmontar();
});

// v131.2 (él): el email de aniversario, solo a esposos y esposas cuya
// familia tiene foto de aniversario; si la pareja comparte email, uno.
const enviarAniversario = () => document.body.querySelector('[data-enviar="aniversario"]');
const dataAniversario = (evento, extra = {}) =>
  dataEmail(
    { plantillaAniversario: null, ...evento },
    {
      invitados: [
        { ...conEmail("o"), grupoFamiliar: "Perez01", rolFamiliar: "esposo", email: "casa@x.es" },
        { ...conEmail("a"), grupoFamiliar: "Perez01", rolFamiliar: "esposa", email: "casa@x.es" },
        { ...conEmail("h"), grupoFamiliar: "Perez01", rolFamiliar: "hijo" },
        { ...conEmail("s"), grupoFamiliar: "Diaz01", rolFamiliar: "esposa" },
        { ...conEmail("x"), grupoFamiliar: "Ruiz01", rolFamiliar: "esposo" },
      ],
      fotosAniversario: { Perez01: "aniversario/perez01.jpg", Diaz01: "aniversario/diaz01.jpg", Ruiz01: "" },
      avisosEnviados: [{ tipo: "album", destinatario: "casa@x.es", exito: true, creadoEn: "2020-01-01T00:00:00Z" }],
      ...extra,
    }
  );

it("el email de aniversario: sin su SQL lo dice; con el álbum cerrado, no se envía", async () => {
  const sinSql = dataAniversario({});
  delete sinSql.evento.plantillaAniversario;
  const sin = montar(<VentanaDiaEvento data={sinSql} onCerrar={() => {}} />);
  await act(async () => {});
  expect(document.body.querySelector("[data-email-aniversario]").textContent).toBe("Email de aniversario");
  expect(document.body.textContent).toContain("Falta subir el SQL de la versión 131.2.");
  expect(enviarAniversario().disabled).toBe(true);
  sin.desmontar();
  const cerrado = montar(<VentanaDiaEvento data={dataAniversario({ albumAbierto: false })} onCerrar={() => {}} />);
  await act(async () => {});
  expect(enviarAniversario().disabled).toBe(true);
  cerrado.desmontar();
});

it("el email de aniversario: solo a esposos y esposas con su foto, uno por email, con su tipo", async () => {
  const enviados = [];
  const data = dataAniversario({}, { enviarEmailTanda: async (tipo, d) => (enviados.push({ tipo, ...d }), true), recargarAvisosEnviados: () => {} });
  const vista = montar(<VentanaDiaEvento data={data} onCerrar={() => {}} />);
  await act(async () => {});
  // El del álbum a casa@ no cuenta: 0 de 2 (la casa de los Perez y la de los Diaz).
  expect(document.body.querySelector("[data-email-aniversario]").textContent).toBe("Email de aniversario · 0 de 2");
  expect(document.body.textContent).toContain("A cada esposo y esposa con su foto de aniversario; 60 al día, sin partir familias.");
  vista.pulsar(enviarAniversario());
  expect(document.body.textContent).toContain("Enviar el email de aniversario");
  await act(async () => boton("Aceptar y enviar").dispatchEvent(new MouseEvent("click", { bubbles: true })));
  // Entre uno y otro, su pausa (PAUSA_ENTRE_EMAILS).
  await act(async () => new Promise((r) => setTimeout(r, 400)));
  expect(enviados.map((d) => [d.tipo, d.email])).toEqual([
    ["aniversario", "casa@x.es"],
    ["aniversario", "s@x.es"],
  ]);
  expect(enviados[0].enlace).toBe("https://nexuspoint.rsvp?tablon=T&yo=ko");
  expect(enviados[0].asunto).toMatch(/^Sus fotos de aniversario — /);
  expect(enviados[0].html).toContain("Ya pueden descargar su foto de boda original");
  vista.desmontar();
});
