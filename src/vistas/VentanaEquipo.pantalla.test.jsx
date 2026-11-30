// La ventana «Equipo» del colaborador (v73.1), DIBUJADA de verdad.
import { it, expect, vi } from "vitest";
import { act } from "react";
import { montar } from "../pruebas/dibujar";
import { ROL_FAMILIAR } from "../lib/rolFamiliar";

// Lo que contesta el servidor, por función; sin nada apuntado, una lista vacía.
const respuestas = { colaborador_equipo: [], colaborador_acomodadores: [] };
vi.mock("../supabaseClient", () => ({ supabase: { rpc: async (nombre) => respuestas[nombre].shift() || { data: [], error: null } } }));
const { VentanaEquipo } = await import("./VentanaEquipo");

const filas = (vista) => [...vista.contenedor.querySelectorAll("[data-equipo]")].map((f) => f.dataset.equipo);

it("el colaborador lo pide al servidor: alfabético, el esposo arriba, y el suyo con «(tú)»", async () => {
  respuestas.colaborador_equipo.push({
    data: [
      { id: "c3", apellido: "Sierra", nombre: "Raul", grupoFamiliar: "Sierra01", rolFamiliar: "", zona: "Puerto", esYo: false },
      { id: "c1", apellido: "Álvarez", nombre: "Noelia", grupoFamiliar: "Álvarez01", rolFamiliar: ROL_FAMILIAR.ESPOSA, zona: "Icod", esYo: true },
      { id: "c2", apellido: "Álvarez", nombre: "Rodrigo", grupoFamiliar: "Álvarez01", rolFamiliar: ROL_FAMILIAR.ESPOSO, zona: "Icod", esYo: false },
    ],
    error: null,
  });
  const vista = montar(<VentanaEquipo data={{ esAnfitrion: false }} colaboradorId="c1" onCerrar={() => {}} />);
  await act(async () => {});
  expect(filas(vista)).toEqual(["Álvarez, Rodrigo", "Álvarez, Noelia", "Sierra, Raul"]);
  expect(vista.html).toContain("(tú)");
  expect(vista.html).toContain("Colaboradores · 3");
  // Su frase, al pie de la lista (v73.2).
  expect(vista.html).toContain("Este es el equipo al completo: todos somos compañeros con las mismas tareas, para consultarles cuando lo necesites.");
  vista.desmontar();
});

it("si el servidor no contesta, lo dice en vez de quedarse cargando", async () => {
  respuestas.colaborador_equipo.push({ data: null, error: { message: "fallo" } });
  const vista = montar(<VentanaEquipo data={{ esAnfitrion: false }} colaboradorId="c1" onCerrar={() => {}} />);
  await act(async () => {});
  expect(vista.html).toContain("No se ha podido cargar el equipo");
  vista.desmontar();
});

it("el anfitrión, viendo el panel de un colaborador, lo saca de sus datos", () => {
  const data = {
    esAnfitrion: true,
    colaboradores: [{ id: "c1", nombre: "Pacheco, Scarly", invitadoId: "g1" }],
    invitados: [{ id: "g1", apellido: "Pacheco", nombre: "Scarly", zona: "Icod", grupoFamiliar: "Pacheco01" }],
  };
  const vista = montar(<VentanaEquipo data={data} colaboradorId="c1" onCerrar={() => {}} />);
  expect(filas(vista)).toEqual(["Pacheco, Scarly"]);
  expect(vista.html).toContain("Icod");
  vista.desmontar();
});

// v106 (él): «que esa tabla la pueda filtrar por colaborador o por
// acomodador y que se muestre una cosa u otra».
const boton = (vista, texto) => [...vista.contenedor.querySelectorAll("button")].find((b) => b.textContent.startsWith(texto));

it("dos botones, «Colaboradores» y «Acomodadores»: se ve una lista u otra, con el capitán marcado", async () => {
  respuestas.colaborador_equipo.push({
    data: [{ id: "c1", apellido: "Álvarez", nombre: "Noelia", grupoFamiliar: "Álvarez01", rolFamiliar: "", zona: "Icod", esYo: true }],
    error: null,
  });
  respuestas.colaborador_acomodadores.push({
    data: [
      { id: "g7", apellido: "Sierra", nombre: "Raul", grupoFamiliar: "Sierra01", rolFamiliar: "", zona: "Puerto", esCapitan: true, esYo: false },
      { id: "g8", apellido: "Bravo", nombre: "Yeray", grupoFamiliar: "Bravo01", rolFamiliar: "", zona: "Icod", esCapitan: false, esYo: false },
    ],
    error: null,
  });
  const vista = montar(<VentanaEquipo data={{ esAnfitrion: false }} colaboradorId="c1" onCerrar={() => {}} />);
  await act(async () => {});
  expect(filas(vista)).toEqual(["Álvarez, Noelia"]);
  expect(boton(vista, "Acomodadores").textContent).toBe("Acomodadores · 2");
  vista.pulsar(boton(vista, "Acomodadores"));
  expect(filas(vista)).toEqual(["Bravo, Yeray", "Sierra, Raul"]);
  expect(vista.contenedor.querySelector("[data-capitan]").closest("[data-equipo]").dataset.equipo).toBe("Sierra, Raul");
  expect(boton(vista, "Acomodadores").getAttribute("aria-pressed")).toBe("true");
  // La frase de los colaboradores, solo en su lista.
  expect(vista.html).not.toContain("Este es el equipo al completo");
  vista.pulsar(boton(vista, "Colaboradores"));
  expect(filas(vista)).toEqual(["Álvarez, Noelia"]);
  vista.desmontar();
});

it("si los acomodadores no llegan, se dice en su lista y se puede volver a la otra", async () => {
  respuestas.colaborador_acomodadores.push({ data: null, error: { code: "PGRST202" } });
  const vista = montar(<VentanaEquipo data={{ esAnfitrion: false }} colaboradorId="c1" onCerrar={() => {}} />);
  await act(async () => {});
  expect(vista.html).not.toContain("No se han podido cargar los acomodadores");
  vista.pulsar(boton(vista, "Acomodadores"));
  expect(vista.html).toContain("No se han podido cargar los acomodadores");
  vista.pulsar(boton(vista, "Colaboradores"));
  expect(vista.html).not.toContain("No se han podido cargar los acomodadores");
  vista.desmontar();
});

it("el anfitrión los saca de sus datos: los confirmados con la función «Acomodador», y el capitán, el responsable", () => {
  const data = {
    esAnfitrion: true,
    evento: { rolesTrabajoResponsables: { Acomodador: "g2" } },
    colaboradores: [{ id: "c1", nombre: "Pacheco, Scarly", invitadoId: "g1" }],
    invitados: [
      { id: "g1", apellido: "Pacheco", nombre: "Scarly", zona: "Icod", confirmado: true, rolesTrabajo: ["Acomodadora"] },
      { id: "g2", apellido: "Sierra", nombre: "Raul", zona: "Puerto", confirmado: true, rolesTrabajo: ["Acomodador"] },
      { id: "g3", apellido: "Luis", nombre: "Isabel", zona: "Icod", confirmado: false, rolesTrabajo: ["Acomodador"] },
      { id: "g4", apellido: "Martin", nombre: "Paul", zona: "Icod", confirmado: true, rolesTrabajo: ["Fotos"] },
    ],
  };
  const vista = montar(<VentanaEquipo data={data} colaboradorId="c1" onCerrar={() => {}} />);
  vista.pulsar(boton(vista, "Acomodadores"));
  expect(filas(vista)).toEqual(["Pacheco, Scarly", "Sierra, Raul"]);
  expect(vista.html).toContain("(tú)");
  expect(vista.contenedor.querySelector("[data-capitan]").closest("[data-equipo]").dataset.equipo).toBe("Sierra, Raul");
  vista.desmontar();
});

