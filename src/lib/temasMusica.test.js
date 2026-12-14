import { describe, it, expect, beforeEach } from "vitest";
import { leerAspecto, guardarAspecto, fusionarOrden, PANELES, PANELES_VIDEO, TEMA_POR_DEFECTO, TEMAS_MUSICA, invertido, teclaDeChasis, letraSobreOro, LETRA_CLARA } from "./temasMusica";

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

// v125.2 (él: «color invertido de la apariencia seleccionada»; boceto 3).
describe("invertido: lo elegido, en color invertido de la Apariencia", () => {
  it("la letra pasa a fondo y el chasis a letra; dentro, las teclas de la familia contraria", () => {
    const oscuro = invertido(TEMAS_MUSICA.anodizado);
    expect([oscuro.fondo, oscuro.letra]).toEqual(["#F2EDE3", "#12201A"]);
    // Recuadro claro: la elegida, oscura como el chasis; las demás, claras.
    expect(oscuro.tecla(true).background).toBe("#12201A");
    expect(oscuro.tecla(false)).toEqual(teclaDeChasis(true, false));
    const claro = invertido(TEMAS_MUSICA.champan);
    expect([claro.fondo, claro.letra]).toEqual(["#2E2618", "#FFFDF6"]);
    // Recuadro oscuro: la elegida, clara; las demás, oscuras.
    expect(claro.tecla(true)).toEqual(teclaDeChasis(true, true, { oro: claro.oro }));
    expect(claro.tecla(false)).toEqual(teclaDeChasis(false, false));
    // La letra de la elegida, la del tema: se lee sobre su tecla.
    expect(claro.letraTecla(true)).toBe("#2E2618");
  });
});

// v125.4 (él: «aquí el fondo oscuro no pone la letra clara»).
describe("letraSobreOro: lo elegido, relleno del oro del tema", () => {
  it("sobre el oro oscuro de los temas claros, letra clara; sobre el oro claro, la oscura del chasis", () => {
    expect(letraSobreOro(TEMAS_MUSICA.champan)).toBe(LETRA_CLARA);
    expect(letraSobreOro(TEMAS_MUSICA.marfil)).toBe(LETRA_CLARA);
    expect(letraSobreOro(TEMAS_MUSICA.anodizado)).toBe("#12201A");
    expect(letraSobreOro(TEMAS_MUSICA.grafito)).toBe("#131516");
    // Con una foto clara sobre un tema oscuro manda el oro, no la foto.
    expect(letraSobreOro({ ...TEMAS_MUSICA.anodizado, claro: true })).toBe("#12201A");
  });
});
