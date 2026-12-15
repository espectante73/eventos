// «Tuyas» (v127): las miniaturas se piden al desplegar, y no todas otra vez
// al añadir una.
import { it, expect, vi } from "vitest";
import { act } from "react";
import { montar } from "../../pruebas/dibujar";

const pedidas = vi.hoisted(() => []);
vi.mock("../../supabaseClient", () => ({
  supabase: {
    storage: {
      from: () => ({
        createSignedUrls: async (rutas) => {
          pedidas.push(rutas);
          return { data: rutas.map((path) => (path.includes("rota") ? { path: null, signedUrl: null, error: "no" } : { path, signedUrl: `https://x/${path}` })) };
        },
      }),
    },
  },
}));
import { FotosTuyas } from "./FotosTuyas";

it("plegada no pide nada; al desplegar, sus miniaturas una sola vez", async () => {
  const vista = montar(<FotosTuyas fotos={[{ id: "a" }, { id: "rota" }]} onQuitar={() => {}} />);
  expect(pedidas).toEqual([]);
  vista.pulsar(document.body.querySelector("[data-franja-plegable]"));
  await act(async () => {});
  await act(async () => {});
  expect(pedidas).toEqual([["album/a-mini.jpg", "album/rota-mini.jpg"]]);
  expect([...document.body.querySelectorAll("img")].map((i) => i.getAttribute("src"))).toEqual(["https://x/album/a-mini.jpg"]);
  // La que no tiene enlace sale sin imagen, pero se puede eliminar igual.
  expect(document.body.querySelector('[data-foto-tuya="rota"] button')).toBeTruthy();
  vista.desmontar();
});
