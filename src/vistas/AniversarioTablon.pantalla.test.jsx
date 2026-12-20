// «Sus fotos de aniversario» (v131.2), dibujada: las dos fotos o solo la de
// aniversario, y «Descargar» baja la original y dice dónde queda.
import { it, expect, vi, beforeEach } from "vitest";
import { act } from "react";
import { montar } from "../pruebas/dibujar";

const bajadas = [];
vi.mock("../lib/albumFiesta", async (original) => ({
  ...(await original()),
  guardarFotoAlbum: async (enlace, nombre) => (bajadas.push([enlace, nombre]), { aviso: "", enDescargas: true }),
}));
const { TarjetaAniversario } = await import("./AniversarioTablon");

const EVENTO = { nombre: "Las Bodas de todos" };
const ANIVERSARIO = { ver: "https://f/miniaturas/aniversario/a.jpg", original: "https://f/aniversario/a.jpg" };
const BODA = { ver: "https://f/boda/a.jpg", original: "https://f/boda/a.jpg" };
const fotos = () => [...document.body.querySelectorAll("[data-foto-aniversario]")].map((f) => f.getAttribute("data-foto-aniversario"));

beforeEach(() => {
  bajadas.length = 0;
});

it("las dos, la de boda primero; «Descargar» baja la original de la que se toca y dice dónde queda", async () => {
  const vista = montar(<TarjetaAniversario fotos={{ boda: BODA, aniversario: ANIVERSARIO }} evento={EVENTO} />);
  expect(document.body.textContent).toContain("Sus fotos de aniversario");
  expect(fotos()).toEqual(["boda", "aniversario"]);
  expect(document.body.querySelector('[data-foto-aniversario="aniversario"] img').getAttribute("src")).toBe(ANIVERSARIO.ver);
  const descargar = document.body.querySelector('[data-foto-aniversario="aniversario"] button');
  await act(async () => descargar.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  expect(bajadas).toEqual([[ANIVERSARIO.original, "Las Bodas de todos - Foto de aniversario.jpg"]]);
  expect(document.body.textContent).toContain("Foto descargada");
  expect(document.body.textContent).toContain("La tienes en tu carpeta de Descargas.");
  vista.desmontar();
});

it("sin la de boda, solo la de aniversario", () => {
  const vista = montar(<TarjetaAniversario fotos={{ boda: null, aniversario: ANIVERSARIO }} evento={EVENTO} />);
  expect(fotos()).toEqual(["aniversario"]);
  vista.desmontar();
});
