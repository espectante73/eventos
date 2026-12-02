// v109.5 (él): «lo cambié en el móvil, cerré y no cambió». Lo escrito sin
// salir del campo se guarda también al cerrar y al ocultarse la página.
import { it, expect, beforeAll } from "vitest";
import { act, useState } from "react";
import { montar } from "../pruebas/dibujar";
import { TextoEditableEvento } from "../components/PlantillasEmail";
import { GrupoFamiliarInput } from "../components/Widgets";

// El navegador de pruebas no lo trae; el campo que crece lo usa.
beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    disconnect() {}
  };
});

// Escribir como lo hace el teclado: React escucha «input».
function escribir(campo, texto) {
  const proto = campo.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  act(() => {
    Object.getOwnPropertyDescriptor(proto, "value").set.call(campo, texto);
    campo.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

// Como en la app: lo guardado vuelve como `valor`.
function ConGuardado({ inicial, guardados }) {
  const [valor, setValor] = useState(inicial);
  return (
    <TextoEditableEvento
      label="Invitación"
      valor={valor}
      campo="plantillaInvitacionFamilia"
      obtenerHistorialTexto={async () => []}
      onCambio={(v) => {
        guardados.push(v);
        setValor(v);
      }}
    />
  );
}

it("escrito y cerrado sin salir del campo: se guarda al cerrar", () => {
  const guardados = [];
  const vista = montar(<ConGuardado inicial="Hola" guardados={guardados} />);
  escribir(vista.contenedor.querySelector("textarea"), "Hola,\nAquí tienes tu invitación.");
  expect(guardados).toEqual([]);
  vista.desmontar();
  expect(guardados).toEqual(["Hola,\nAquí tienes tu invitación."]);
});

it("sin cambios, cerrar no guarda nada; guardado al salir, cerrar no lo repite", () => {
  const guardados = [];
  let vista = montar(<ConGuardado inicial="Hola" guardados={guardados} />);
  vista.desmontar();
  expect(guardados).toEqual([]);

  vista = montar(<ConGuardado inicial="Hola" guardados={guardados} />);
  const campo = vista.contenedor.querySelector("textarea");
  escribir(campo, "Hola, otra vez");
  act(() => campo.dispatchEvent(new FocusEvent("focusout", { bubbles: true })));
  expect(guardados).toEqual(["Hola, otra vez"]);
  vista.desmontar();
  expect(guardados).toEqual(["Hola, otra vez"]);
});

it("al irse a otra app (la página se oculta), también se guarda", () => {
  const guardados = [];
  const vista = montar(<ConGuardado inicial="Hola" guardados={guardados} />);
  escribir(vista.contenedor.querySelector("textarea"), "Hola, desde el móvil");
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
  act(() => document.dispatchEvent(new Event("visibilitychange")));
  delete document.visibilityState; // vuelve la del navegador
  expect(guardados).toEqual(["Hola, desde el móvil"]);
  vista.desmontar();
  expect(guardados).toEqual(["Hola, desde el móvil"]);
});

it("los campos de la Lista (nombre, email, teléfono…): igual al cerrar", () => {
  const guardados = [];
  const vista = montar(<GrupoFamiliarInput value="PEREZ" onCommit={(v) => guardados.push(v)} aria-label="Apellido" />);
  escribir(vista.contenedor.querySelector("input"), "PÉREZ");
  vista.desmontar();
  expect(guardados).toEqual(["PÉREZ"]);
});
