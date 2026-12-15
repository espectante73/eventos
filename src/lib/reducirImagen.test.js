// Reducir una foto (v127.1): el lienzo se vacía siempre. El iPhone tiene un
// tope para todos los que hay a la vez; sin sitio, se avisa y no se espera.
import { it, expect, vi, beforeEach, afterEach } from "vitest";
import { reducirImagen } from "./fotosAlmacen";

const lienzos = [];
let contexto;
beforeEach(() => {
  lienzos.length = 0;
  contexto = { drawImage: () => {} };
  vi.stubGlobal("Image", class { width = 4000; height = 3000; set src(_) { queueMicrotask(() => this.onload()); } });
  vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:x");
  vi.spyOn(URL, "revokeObjectURL").mockReturnValue(undefined);
  vi.spyOn(document, "createElement").mockImplementation(() => {
    const l = { getContext: () => contexto, toBlob: (dar) => dar({ size: 1, ancho: l.width, alto: l.height }) };
    lienzos.push(l);
    return l;
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("reduce a la medida y deja el lienzo vacío", async () => {
  expect(await reducirImagen({}, 2000, 2000)).toEqual({ size: 1, ancho: 2000, alto: 1500 });
  expect([lienzos[0].width, lienzos[0].height]).toEqual([0, 0]);
});

it("si no queda sitio para dibujar, falla en vez de quedarse esperando", async () => {
  contexto = null;
  await expect(reducirImagen({}, 2000, 2000)).rejects.toThrow("No se pudo preparar");
  expect(lienzos[0].width).toBe(0);
});
