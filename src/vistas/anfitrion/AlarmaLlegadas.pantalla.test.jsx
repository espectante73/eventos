// La alarma de «Tiempo real» (v111.5, él): al marcar el paso de después de
// la Recepción, quién falta por entrar, y acreditarlo como en la entrada.
import { it, expect, vi, beforeEach } from "vitest";
import { act } from "react";
import { montar } from "../../pruebas/dibujar";

const llamadas = [];
let respuesta;
vi.mock("../../supabaseClient", () => ({
  supabase: {
    rpc: async (nombre, args) => {
      llamadas.push([nombre, args]);
      return respuesta(nombre, args);
    },
  },
}));
const { VentanaTiempoReal } = await import("./VentanaTiempoReal");
const { AlarmaLlegadas } = await import("./AlarmaLlegadas");

const g = (id, nombre, extra = {}) => ({ id, nombre, apellido: "García", grupoFamiliar: "García 2", confirmado: true, pagado: true, presente: false, ...extra });
const invitados = [g("1", "Luis"), g("2", "Ana"), g("3", "Eva", { apellido: "Abreu", grupoFamiliar: "", presente: true })];
const evento = (reales = {}) => ({
  cronogramaHoraInicio: "19:00",
  cronogramaBloques: [
    { texto: "Acreditación", duracionMin: 25 },
    { texto: "Cóctel", duracionMin: 20 },
  ],
  cronogramaReales: reales,
  asistenciaAbierta: true,
  fecha: "2026-12-11",
});
const COCTEL = { "paso:acreditacion": "2026-12-11T19:02:00Z", "paso:coctel": "2026-12-11T19:40:00Z" };
const boton = (t) => [...document.body.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const pulsar = (el) => act(async () => el.dispatchEvent(new MouseEvent("click", { bubbles: true })));
const miembro = (x, presente) => ({ id: x.id, nombre: x.nombre, apellido: "García", presente, mesa: 4, enRegla: true });

let llegadas;
const datos = (extra = {}) => ({
  evento: evento(COCTEL),
  invitados,
  marcarTiempoReal: async () => ({ aviso: "" }),
  codigoQrFamilia: async (clave) => (clave === "García 2" ? "abc123" : null),
  marcarLlegadaAqui: (id, presente) => llegadas.push([id, presente]),
  ...extra,
});

beforeEach(() => {
  llamadas.length = 0;
  llegadas = [];
  respuesta = (nombre) =>
    nombre === "acreditar_familia"
      ? { data: { familia: "García", abierta: true, exigir: true, miembros: invitados.slice(0, 2).map((x) => miembro(x, false)) }, error: null }
      : { data: { familia: "García", abierta: true, exigir: true, miembros: invitados.slice(0, 2).map((x) => miembro(x, true)) }, error: null };
});

it("sin marcar el paso de después de la Recepción, no salta", () => {
  const vista = montar(<AlarmaLlegadas data={datos({ evento: evento({ "paso:acreditacion": "2026-12-11T19:02:00Z" }) })} />);
  expect(document.body.querySelector("[data-alarma-llegadas]")).toBeNull();
  vista.desmontar();
});

it("marcado el Cóctel: cuántos faltan y quiénes, por familia; «Entendido» la quita", async () => {
  const vista = montar(<VentanaTiempoReal data={datos()} onCerrar={() => {}} />);
  const alarma = document.body.querySelector("[data-alarma-llegadas]");
  expect(alarma.textContent).toContain("Faltan por entrar · 2");
  expect(document.body.querySelector("[data-familia-falta='García']").textContent).toContain("García, Luis · García, Ana");
  expect(alarma.textContent).not.toContain("Eva");
  await pulsar(boton("Entendido"));
  expect(document.body.querySelector("[data-alarma-llegadas]")).toBeNull();
  vista.desmontar();
});

it("«Acreditar» abre lo mismo que en la entrada: «¿Vienen todos?» y, con «Sí», quedan acreditados", async () => {
  const vista = montar(<VentanaTiempoReal data={datos()} onCerrar={() => {}} />);
  await pulsar(boton("Acreditar"));
  expect(llamadas[0]).toEqual(["acreditar_familia", { p_codigo: "abc123" }]);
  expect(document.body.textContent).toContain("¿Vienen todos?");
  await pulsar(boton("Sí"));
  expect(llamadas.at(-1)).toEqual(["acreditar_marcar", { p_codigo: "abc123", p_ids: ["1", "2"] }]);
  expect(llegadas).toEqual([
    ["1", true],
    ["2", true],
  ]);
  expect(document.body.textContent).toContain("Ya acreditados");
  await pulsar(boton("Cerrar"));
  expect(document.body.textContent).not.toContain("Ya acreditados");
  vista.desmontar();
});

it("con «No», se elige a quién (sueltos), como en la entrada", async () => {
  const vista = montar(<VentanaTiempoReal data={datos()} onCerrar={() => {}} />);
  await pulsar(boton("Acreditar"));
  await pulsar(boton("No"));
  await pulsar([...document.body.querySelectorAll("button")].find((b) => b.textContent.includes("Luis")));
  respuesta = () => ({ data: { familia: "García", abierta: true, exigir: true, miembros: [miembro(invitados[0], false), miembro(invitados[1], true)] }, error: null });
  await pulsar(boton("Guardar"));
  expect(llamadas.at(-1)[1].p_ids).toEqual(["2"]);
  expect(llegadas).toEqual([
    ["1", false],
    ["2", true],
  ]);
  vista.desmontar();
});
