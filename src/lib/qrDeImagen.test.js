// Leer el QR de la imagen de la invitación (v111.4).
import { describe, it, expect } from "vitest";
import { leerQrDeImagen } from "./qrDeImagen";

const lienzoFalso = () => {
  const tamanos = [];
  const papel = {
    width: 0,
    height: 0,
    getContext: () => ({
      drawImage: () => {},
      getImageData: (_x, _y, w, h) => (tamanos.push(w), { data: new Uint8ClampedArray(4), width: w, height: h }),
    }),
  };
  return { papel, tamanos };
};

describe("el QR de una imagen", () => {
  it("prueba a varios tamaños hasta verlo", async () => {
    const { papel, tamanos } = lienzoFalso();
    let vez = 0;
    const texto = await leerQrDeImagen(
      {},
      { cargar: async () => ({ width: 3000, height: 4000 }), descodificar: () => (++vez === 2 ? { data: "https://x?acreditar=abc" } : null), lienzo: papel }
    );
    expect(texto).toBe("https://x?acreditar=abc");
    expect(tamanos).toEqual([1200, 750]);
  });

  it("una pequeña, a su tamaño y una vez; sin QR, vacío", async () => {
    const { papel, tamanos } = lienzoFalso();
    expect(await leerQrDeImagen({}, { cargar: async () => ({ width: 500, height: 400 }), descodificar: () => null, lienzo: papel })).toBe("");
    expect(tamanos).toEqual([500]);
  });

  it("si la imagen no se abre, vacío (sin romper)", async () => {
    expect(
      await leerQrDeImagen({}, { cargar: async () => { throw new Error("no"); }, descodificar: () => null, lienzo: lienzoFalso().papel })
    ).toBe("");
  });
});
