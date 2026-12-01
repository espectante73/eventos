// La ventana «Día del evento» (v66-67): el estado en texto y el botón con
// lo que hace; cerrar pregunta antes. Llegadas y fotos, la misma fila.
import { it, expect } from "vitest";
import { act } from "react";
import { montar } from "../../pruebas/dibujar";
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

// v70.8 (él): llegadas y marcador, una sola fila «Acreditación».
it("«Abrir» la acreditación abre también el marcador; «Cerrar», tras el «Sí», cierra los dos", () => {
  const hechos = [];
  const marcador = { abierto: false, abrirAlAcreditar: () => hechos.push("abrir marcador"), cerrar: () => hechos.push("cerrar marcador"), abrir: () => {} };
  const guardados = [];
  const cerrada = montar(
    <VentanaDiaEvento data={{ evento: { asistenciaAbierta: false }, persistEvento: (e) => guardados.push(e), obtenerFotosFiesta: sinFotos }} onCerrar={() => {}} marcador={marcador} />
  );
  expect(document.body.textContent).not.toContain("Marcador");
  cerrada.pulsar(boton("Abrir"));
  expect(hechos).toEqual(["abrir marcador"]);
  expect(guardados).toEqual([{ asistenciaAbierta: true }]);
  cerrada.desmontar();

  const abierta = montar(
    <VentanaDiaEvento data={{ evento: { asistenciaAbierta: true }, persistEvento: (e) => guardados.push(e), obtenerFotosFiesta: sinFotos }} onCerrar={() => {}} marcador={{ ...marcador, abierto: true }} />
  );
  abierta.pulsar(boton("Cerrar"));
  abierta.pulsar(boton("Sí"));
  expect(hechos).toEqual(["abrir marcador", "cerrar marcador"]);
  expect(guardados.at(-1)).toEqual({ asistenciaAbierta: false });
  abierta.desmontar();
});

it("con la acreditación abierta y el marcador cerrado, «Ver marcador» lo abre sin tocar nada más", () => {
  let abierto = 0;
  const vista = montar(
    <VentanaDiaEvento
      data={{ evento: { asistenciaAbierta: true }, persistEvento: () => {}, obtenerFotosFiesta: sinFotos }}
      onCerrar={() => {}}
      marcador={{ abierto: false, abrir: () => (abierto += 1) }}
    />
  );
  vista.pulsar(boton("Ver marcador"));
  expect(abierto).toBe(1);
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
