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
  expect(vista.contenedor.querySelector("[data-cuantos-equipo]").textContent).toBe("3 colaboradores");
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
// acomodador y que se muestre una cosa u otra». v106.1: con la franja
// «Cambiar ⇄»: un toque pasa a la otra.
const cambiar = (vista) => vista.pulsar(vista.contenedor.querySelector("[data-franja-equipo]"));
const marcada = (vista) => [...vista.contenedor.querySelectorAll("[data-lista-equipo]")].find((s) => s.style.fontWeight === "700").dataset.listaEquipo;

it("la franja dice las dos y «Cambiar» pasa a la otra: se ve una lista u otra, con el capitán marcado", async () => {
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
  expect(marcada(vista)).toBe("colaboradores");
  expect(vista.contenedor.querySelector("[data-franja-equipo]").textContent).toContain("Cambiar");
  cambiar(vista);
  expect(marcada(vista)).toBe("acomodadores");
  expect(filas(vista)).toEqual(["Bravo, Yeray", "Sierra, Raul"]);
  expect(vista.contenedor.querySelector("[data-cuantos-equipo]").textContent).toBe("2 acomodadores");
  expect(vista.contenedor.querySelector("[data-capitan]").closest("[data-equipo]").dataset.equipo).toBe("Sierra, Raul");
  // La frase de los colaboradores, solo en su lista.
  expect(vista.html).not.toContain("Este es el equipo al completo");
  cambiar(vista);
  expect(filas(vista)).toEqual(["Álvarez, Noelia"]);
  vista.desmontar();
});

it("si los acomodadores no llegan, se dice en su lista y se puede volver a la otra", async () => {
  respuestas.colaborador_acomodadores.push({ data: null, error: { code: "PGRST202" } });
  const vista = montar(<VentanaEquipo data={{ esAnfitrion: false }} colaboradorId="c1" onCerrar={() => {}} />);
  await act(async () => {});
  expect(vista.html).not.toContain("No se han podido cargar los acomodadores");
  cambiar(vista);
  expect(vista.html).toContain("No se han podido cargar los acomodadores");
  cambiar(vista);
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
  cambiar(vista);
  expect(filas(vista)).toEqual(["Pacheco, Scarly", "Sierra, Raul"]);
  expect(vista.html).toContain("(tú)");
  expect(vista.contenedor.querySelector("[data-capitan]").closest("[data-equipo]").dataset.equipo).toBe("Sierra, Raul");
  vista.desmontar();
});

