// «Encuesta del evento» (v104): él edita las preguntas; «El evento en
// general» no se quita ni cambia de tipo; la nueva va antes de ella.
import { it, expect, beforeAll } from "vitest";
import { act } from "react";
import { montar } from "../pruebas/dibujar";
import { EditorEncuesta } from "./EditorEncuesta";
import { PREGUNTAS_POR_DEFECTO, ID_GENERAL } from "../lib/encuesta";

// El navegador de pruebas no lo trae; el campo que crece lo usa.
beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    disconnect() {}
  };
});

const abrir = (vista) => vista.pulsar([...document.body.querySelectorAll("button")].find((b) => b.textContent.includes("Encuesta del evento")));

it("sin el SQL de la v104, lo dice en vez de dejar editar", () => {
  const vista = montar(<EditorEncuesta data={{ evento: {}, persistEvento: () => {} }} />);
  abrir(vista);
  expect(vista.contenedor.textContent).toContain("Falta subir el SQL de la versión 104.");
  vista.desmontar();
});

it("las de partida; la general, sin quitar y con estrellas; añadir, antes de ella; el texto, al salir", async () => {
  const guardados = [];
  const vista = montar(<EditorEncuesta data={{ evento: { encuestaPreguntas: null }, persistEvento: (e) => guardados.push(e) }} />);
  abrir(vista);
  const filas = [...vista.contenedor.querySelectorAll("[data-editar-pregunta]")];
  expect(filas.map((f) => f.dataset.editarPregunta)).toEqual(PREGUNTAS_POR_DEFECTO.map((p) => p.id));
  const general = vista.contenedor.querySelector(`[data-editar-pregunta="${ID_GENERAL}"]`);
  expect(general.querySelector("select").disabled).toBe(true);
  expect(general.querySelector('[aria-label="Quitar esta pregunta"]')).toBeNull();

  vista.pulsar([...vista.contenedor.querySelectorAll("button")].find((b) => b.textContent.includes("Añadir pregunta")));
  const lista = guardados.at(-1).encuestaPreguntas;
  expect(lista).toHaveLength(PREGUNTAS_POR_DEFECTO.length + 1);
  expect(lista.at(-1).id).toBe(ID_GENERAL);
  expect(lista.at(-2)).toMatchObject({ texto: "", tipo: "estrellas" });

  const fotos = vista.contenedor.querySelector('[data-editar-pregunta="aniversario"] textarea');
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(fotos, "Las fotos de aniversario");
    fotos.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await act(async () => fotos.dispatchEvent(new FocusEvent("focusout", { bubbles: true })));
  expect(guardados.at(-1).encuestaPreguntas.find((p) => p.id === "aniversario").texto).toBe("Las fotos de aniversario");
  vista.desmontar();
});
