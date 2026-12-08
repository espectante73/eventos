import { describe, it, expect, beforeEach } from "vitest";
import { leerAspecto, guardarAspecto, fusionarOrden, PANELES, PANELES_VIDEO, TEMA_POR_DEFECTO } from "./temasMusica";

describe("leerAspecto", () => {
  beforeEach(() => localStorage.clear());

  it("devuelve el aspecto de fábrica cuando no hay nada guardado", () => {
    expect(leerAspecto()).toEqual({ tema: TEMA_POR_DEFECTO, fondoPropioActivo: false, imagenClara: false, disposicion: "horizontal", orden: PANELES });
  });

  it("conserva lo guardado", () => {
    guardarAspecto({ tema: "champan", fondoPropioActivo: true, disposicion: "vertical", orden: ["volumen", "bloques", "reproductor", "pistas"] });
    expect(leerAspecto()).toEqual({
      tema: "champan",
      fondoPropioActivo: true,
      imagenClara: false,
      disposicion: "vertical",
      orden: ["volumen", "bloques", "reproductor", "pistas"],
    });
  });

  it("ignora un tema que ya no existe en vez de dejar la ventana sin paleta", () => {
    guardarAspecto({ tema: "inventado", disposicion: "vertical", orden: PANELES });
    expect(leerAspecto().tema).toBe(TEMA_POR_DEFECTO);
  });

  // Los dos casos que protegen de una preferencia vieja tras cambiar la
  // lista de paneles: ni se pinta uno que ya no existe, ni se pierde
  // uno nuevo (se añade al final).
  it("descarta paneles desconocidos y completa los que falten", () => {
    guardarAspecto({ tema: "grafito", disposicion: "horizontal", orden: ["volumen", "fantasma"] });
    expect(leerAspecto().orden).toEqual(["volumen", ...PANELES.filter((p) => p !== "volumen")]);
  });

  it("no da por puesta la imagen de fondo si el guardado no lo dice", () => {
    guardarAspecto({ tema: "marfil", disposicion: "vertical", orden: PANELES });
    expect(leerAspecto().fondoPropioActivo).toBe(false);
  });

  it("aguanta un valor corrupto en el almacén", () => {
    localStorage.setItem("musica-evento-aspecto", "{no es json");
    expect(leerAspecto().tema).toBe(TEMA_POR_DEFECTO);
  });
});

// v117 (él: «un botón que diga vídeo y configuro vídeo; audio y configuro
// audio»): cada parte, su aspecto.
describe("leerAspecto por parte", () => {
  beforeEach(() => localStorage.clear());

  it("Vídeo nace en columna, con sus paneles", () => {
    expect(leerAspecto("video")).toEqual({ tema: TEMA_POR_DEFECTO, fondoPropioActivo: false, imagenClara: false, disposicion: "vertical", orden: PANELES_VIDEO });
  });

  it("sin nada suyo, Vídeo arranca con el acabado que ya tenía (el de Audio)", () => {
    guardarAspecto({ tema: "champan", fondoPropioActivo: true, imagenClara: true, disposicion: "vertical", orden: PANELES });
    expect(leerAspecto("video")).toEqual({ tema: "champan", fondoPropioActivo: true, imagenClara: true, disposicion: "vertical", orden: PANELES_VIDEO });
  });

  it("cada parte guarda lo suyo sin tocar la otra", () => {
    guardarAspecto({ tema: "marfil", disposicion: "horizontal", orden: PANELES }, "audio");
    guardarAspecto({ tema: "grafito", disposicion: "horizontal", orden: ["videos", "pantalla"] }, "video");
    expect(leerAspecto("audio").tema).toBe("marfil");
    expect(leerAspecto("video")).toMatchObject({ tema: "grafito", disposicion: "horizontal", orden: ["videos", "pantalla", "botones", "sonido"] });
  });
});

describe("fusionarOrden", () => {
  it("cambia de sitio los que se ven y deja quietos los que no", () => {
    expect(fusionarOrden(["pantalla", "botones", "sonido", "videos"], ["botones", "pantalla", "videos"])).toEqual(["botones", "pantalla", "sonido", "videos"]);
    expect(fusionarOrden(["bloques", "reproductor", "volumen", "pistas"], ["volumen", "bloques", "reproductor"])).toEqual(["volumen", "bloques", "reproductor", "pistas"]);
  });
});
