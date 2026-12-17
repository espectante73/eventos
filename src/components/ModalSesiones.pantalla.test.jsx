// «Sesiones abiertas» (v130), DIBUJADA: la lista, la pregunta y lo que dice
// al cerrar las demás o si falla.
import { it, expect, vi } from "vitest";
import { act } from "react";
import { montar } from "../pruebas/dibujar";
import { ModalSesiones } from "./ModalSesiones";

const ESTA = { id: "1", nombre: "iPhone · app", tipo: "movil", esta: true, ultimoUso: "2026-12-17T15:00:00Z" };
const LOCAL = { id: "2", nombre: "Windows · Chrome", tipo: "ordenador", esta: false, ultimoUso: "2026-12-11T23:40:00Z" };

async function dibujar({ sesiones = [ESTA, LOCAL], error = null, cerrar = vi.fn(async () => ({ sesiones: [ESTA], error: null })), cerrarEsa = vi.fn(async () => ({ sesiones: [ESTA], error: null })) } = {}) {
  const leer = async () => ({ sesiones: error ? null : sesiones, error });
  let vista;
  await act(async () => {
    vista = montar(<ModalSesiones onCerrar={() => {}} leer={leer} cerrar={cerrar} cerrarEsa={cerrarEsa} />);
  });
  return { vista, cerrar, cerrarEsa };
}
const boton = (rotulo) => [...document.body.querySelectorAll("button")].find((b) => b.textContent.trim() === rotulo);
const tocar = (rotulo) => act(async () => boton(rotulo).dispatchEvent(new MouseEvent("click", { bubbles: true })));

it("una línea por sesión: la suya dice «Esta»; la otra, cuándo se usó", async () => {
  const { vista } = await dibujar();
  const filas = [...document.body.querySelectorAll("li")].map((f) => f.textContent);
  expect(filas[0]).toBe("iPhone · appEsta");
  expect(filas[1]).toMatch(/^Windows · Chrome\d+ dic a las \d\d:\d\d$/);
  vista.desmontar();
});

it("«Cerrar las demás» pregunta antes; con «Sí», las cierra y queda solo esta", async () => {
  const { vista, cerrar } = await dibujar();
  await tocar("Cerrar las demás");
  expect(cerrar).not.toHaveBeenCalled();
  await tocar("Sí");
  expect(cerrar).toHaveBeenCalledTimes(1);
  expect(document.body.querySelectorAll("li")).toHaveLength(1);
  expect(document.body.textContent).toContain("Hecho.");
  expect(boton("Cerrar las demás")).toBeUndefined();
  vista.desmontar();
});

it("la X cierra solo esa, tras preguntar; la suya no la lleva", async () => {
  const { vista, cerrar, cerrarEsa } = await dibujar();
  const equis = [...document.body.querySelectorAll("li button")];
  expect(equis.map((b) => b.title)).toEqual(["Cerrar Windows · Chrome"]);
  await act(async () => equis[0].dispatchEvent(new MouseEvent("click", { bubbles: true })));
  expect(document.body.textContent).toContain("¿Cerrar esta sesión?");
  expect(cerrarEsa).not.toHaveBeenCalled();
  await tocar("Sí");
  expect(cerrarEsa).toHaveBeenCalledWith("2");
  expect(cerrar).not.toHaveBeenCalled();
  expect(document.body.querySelectorAll("li")).toHaveLength(1);
  vista.desmontar();
});

it("si no se han cerrado, lo dice y siguen en la lista", async () => {
  const { vista } = await dibujar({ cerrar: async () => ({ sesiones: null, error: "sin red" }) });
  await tocar("Cerrar las demás");
  await tocar("Sí");
  expect(document.body.textContent).toContain("No se ha podido cerrar");
  expect(document.body.querySelectorAll("li")).toHaveLength(2);
  vista.desmontar();
});

it("solo esta: sin botón. Sin poder leerlas: lo dice, sin lista", async () => {
  const sola = await dibujar({ sesiones: [ESTA] });
  expect(document.body.textContent).toContain("No hay ninguna más abierta.");
  expect(boton("Cerrar las demás")).toBeUndefined();
  sola.vista.desmontar();
  const mal = await dibujar({ error: "sin red" });
  expect(document.body.textContent).toContain("No se han podido leer");
  expect(document.body.querySelectorAll("li")).toHaveLength(0);
  mal.vista.desmontar();
});
