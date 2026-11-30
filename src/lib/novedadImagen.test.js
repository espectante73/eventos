// Una entrada del tablón que es una imagen (v107).
import { describe, it, expect } from "vitest";
import { imagenGuardable, ponerImagenNovedad, quitarImagenNovedad, rutaImagenNovedad, nombreImagenNovedad, AVISO_SIN_SQL_IMAGEN } from "./novedadImagen";

const URL_IMAGEN = "https://x.supabase.co/storage/v1/object/public/imagenes-evento/novedad-n1.jpg?v=123";

describe("poner y quitar la imagen", () => {
  const conColumna = [
    { id: "n1", titulo: "Programa del evento", imagen: null },
    { id: "n2", titulo: "Cómo llegar", imagen: null },
  ];

  it("se pone en su entrada, y solo en ella", () => {
    const { novedades, aviso } = ponerImagenNovedad(conColumna, "n1", URL_IMAGEN);
    expect(aviso).toBe("");
    expect(novedades[0].imagen).toBe(URL_IMAGEN);
    expect(novedades[1].imagen).toBeNull();
  });

  it("quitarla la deja de texto", () => {
    const { novedades } = ponerImagenNovedad(conColumna, "n1", URL_IMAGEN);
    const quitada = quitarImagenNovedad(novedades, "n1");
    expect(quitada.aviso).toBe("");
    expect(quitada.novedades[0].imagen).toBeNull();
  });

  it("sin el SQL de la v107, no se toca y se dice", () => {
    const sinColumna = [{ id: "n1", titulo: "Programa del evento" }];
    expect(imagenGuardable(sinColumna)).toBe(false);
    expect(imagenGuardable([])).toBe(false);
    const { novedades, aviso } = ponerImagenNovedad(sinColumna, "n1", URL_IMAGEN);
    expect(aviso).toBe(AVISO_SIN_SQL_IMAGEN);
    expect(novedades).toBe(sinColumna);
  });

  it("una entrada que ya no está, se dice", () => {
    expect(ponerImagenNovedad(conColumna, "otra", URL_IMAGEN).aviso).not.toBe("");
  });
});

describe("el archivo en el cajón", () => {
  it("un nombre fijo por entrada, y su ruta sale de la dirección", () => {
    expect(nombreImagenNovedad("n1")).toBe("novedad-n1");
    expect(rutaImagenNovedad(URL_IMAGEN)).toBe("novedad-n1.jpg");
  });

  it("nunca la de la portada ni una de fuera", () => {
    expect(rutaImagenNovedad("https://x.supabase.co/storage/v1/object/public/imagenes-evento/portada.jpg")).toBe("");
    expect(rutaImagenNovedad("https://otra.web/novedad-n1.jpg")).toBe("");
    expect(rutaImagenNovedad(null)).toBe("");
  });
});
