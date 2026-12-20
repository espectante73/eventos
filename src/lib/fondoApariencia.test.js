// La imagen de fondo de Apariencia (v132.1): se guarda reducida en el propio
// dispositivo; si no se puede, lo dice; leerla nunca rompe la pantalla.
import { it, expect, vi } from "vitest";
import { guardarImagenFondo, leerImagenFondo, LADO_FONDO } from "./fondoApariencia";

// Lo justo de IndexedDB para estas dos funciones: un cajón en memoria.
function bdFalsa() {
  const cajones = new Map();
  const pedir = (hacer) => {
    const peticion = {};
    queueMicrotask(() => {
      peticion.result = hacer();
      peticion.onsuccess?.();
    });
    return peticion;
  };
  const bd = {
    objectStoreNames: { contains: (n) => cajones.has(n) },
    createObjectStore: (n) => cajones.set(n, new Map()),
    transaction: (n) => {
      const transaccion = {
        objectStore: () => ({
          put: (v, k) => pedir(() => (cajones.get(n).set(k, v), k)),
          get: (k) => pedir(() => cajones.get(n).get(k)),
        }),
      };
      queueMicrotask(() => queueMicrotask(() => transaccion.oncomplete?.()));
      return transaccion;
    },
    close: () => {},
  };
  return {
    open: () => {
      const peticion = { result: bd };
      queueMicrotask(() => {
        peticion.onupgradeneeded?.();
        peticion.onsuccess?.();
      });
      return peticion;
    },
  };
}

it("guarda la foto reducida al tamaño de una pantalla grande, y se vuelve a leer", async () => {
  const bdi = bdFalsa();
  const foto = new File(["x"], "playa.jpg", { type: "image/jpeg" });
  const reducida = new Blob(["y"], { type: "image/jpeg" });
  const reducir = vi.fn(async () => reducida);
  expect(await leerImagenFondo({ bdi })).toBe(null);
  expect(await guardarImagenFondo(foto, { reducir, bdi })).toEqual({ aviso: "" });
  expect(reducir).toHaveBeenCalledWith(foto, LADO_FONDO, LADO_FONDO);
  expect(await leerImagenFondo({ bdi })).toBe(reducida);
});

it("si la foto no se puede leer, lo dice con el motivo aparte", async () => {
  const r = await guardarImagenFondo(new File(["x"], "rara.heic"), { reducir: async () => { throw new Error("no es una imagen"); }, bdi: bdFalsa() });
  expect(r.aviso).toContain("Prueba con otra foto");
  expect(r.detalle).toBe("no es una imagen");
});

it("un navegador sin almacén de fotos: guardar avisa y leer da null, sin romper", async () => {
  const sin = { bdi: null };
  expect((await guardarImagenFondo(new File(["x"], "a.jpg"), { reducir: async (f) => f, ...sin })).aviso).not.toBe("");
  expect(await leerImagenFondo(sin)).toBe(null);
});
