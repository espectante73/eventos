// @vitest-environment jsdom
// Configuración → Modo local: la llave, quién manda y los choques.
import { it, expect } from "vitest";
import { createRoot } from "react-dom/client";
import { act } from "react";
import { VentanaConfigModoLocal } from "./VentanaConfigModoLocal";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const boton = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.includes(t));
const pulsar = (t) => act(async () => boton(t).click());

async function abrir({ estado = null, conflictos = [], cambiado = false, enElMac = false } = {}) {
  const llamadas = [];
  document.body.innerHTML = "";
  const div = document.body.appendChild(document.createElement("div"));
  let choques = conflictos;
  const data = {
    leerModoLocal: async () => (llamadas.push("leer"), { estado, conflictos: choques }),
    crearLlaveModoLocal: async () => (llamadas.push("llave"), { llave: "ab".repeat(32) }),
    abrirModoLocal: async () => (llamadas.push("abrir"), {}),
    decidirModoLocal: async (c, vale) => {
      llamadas.push([c.fila, vale]);
      if (!cambiado) choques = [];
      return { cambiado };
    },
  };
  await act(async () => createRoot(div).render(<VentanaConfigModoLocal data={data} enElMac={enElMac} onCerrar={() => {}} />));
  return llamadas;
}

const caduca = "2099-01-01T00:00:00Z";
const choque = { tabla: "invitados", fila: "7", esta: true, nombre: "Pérez, Ana", campos: [{ campo: "mesa", inicial: 3, mac: 5, nube: 8 }] };

it("sin preparar: crea la llave y la enseña una vez, lista para copiar", async () => {
  const llamadas = await abrir();
  expect(document.body.textContent).toContain("Sin preparar");
  await pulsar("Crear la llave");
  expect(llamadas).toContain("llave");
  expect(document.body.textContent).toMatch(/local1\.[A-Za-z0-9_-]+/);
});

it("con una llave ya creada, pregunta antes de cambiarla", async () => {
  const llamadas = await abrir({ estado: { caduca } });
  await pulsar("Crear otra llave");
  expect(llamadas).not.toContain("llave");
  expect(document.body.textContent).toContain("¿Crear una llave nueva?");
  await pulsar("Sí");
  expect(llamadas).toContain("llave");
});

it("activo: dice que manda el Mac, y abrir la nube sin él pregunta antes", async () => {
  const llamadas = await abrir({ estado: { caduca, activo: true, activadoEn: "2026-12-20T19:00:00Z" } });
  expect(document.body.textContent).toContain("manda el Mac");
  await pulsar("Si el Mac se rompe");
  await pulsar("Abrir la nube sin el Mac");
  expect(llamadas).not.toContain("abrir");
  await pulsar("Sí");
  expect(llamadas).toContain("abrir");
});

it("un choque enseña lo de antes y las dos versiones, y se elige", async () => {
  const llamadas = await abrir({ estado: { caduca }, conflictos: [choque] });
  for (const t of ["Pérez, Ana", "Mesa", "3", "5", "8"]) expect(document.body.textContent).toContain(t);
  await pulsar("Vale el Mac");
  expect(llamadas).toContainEqual(["7", "mac"]);
  expect(document.body.textContent).not.toContain("Pérez, Ana");
});

it("si la nube cambió mientras lo miraba, lo dice y lo deja abierto", async () => {
  await abrir({ estado: { caduca }, conflictos: [choque], cambiado: true });
  await pulsar("Vale la nube");
  expect(document.body.textContent).toContain("Ha cambiado mientras lo mirabas");
  expect(document.body.textContent).toContain("Pérez, Ana");
});

it("lo que en la nube ya no está solo puede quedarse como en la nube", async () => {
  await abrir({ estado: { caduca }, conflictos: [{ ...choque, esta: false }] });
  expect(boton("Vale el Mac")).toBeUndefined();
  expect(document.body.textContent).toContain("borrado");
});

it("en la web del Mac solo lleva a su panel", async () => {
  const llamadas = await abrir({ enElMac: true });
  expect(llamadas).toEqual([]);
  expect(document.querySelector('a[href="/local/panel"]')).toBeTruthy();
});
