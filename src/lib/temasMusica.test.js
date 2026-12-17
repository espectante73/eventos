import { describe, it, expect, beforeEach } from "vitest";
import { leerAspecto, guardarAspecto, TEMA_POR_DEFECTO, TEMAS_MUSICA, invertido, teclaDeChasis, letraSobreOro, LETRA_CLARA, ASPECTO_POR_DEFECTO, COLOR_GRUPO, acabadoGrupo, fondoPlaca, rojoConexion, FRANJA_SIN_CONEXION } from "./temasMusica";

describe("leerAspecto", () => {
  beforeEach(() => localStorage.clear());

  it("de fábrica: los tiempos a la izquierda y las sorpresas a la derecha", () => {
    expect(leerAspecto()).toEqual(ASPECTO_POR_DEFECTO);
    expect(ASPECTO_POR_DEFECTO).toEqual({ tema: TEMA_POR_DEFECTO, fondoPropioActivo: false, imagenClara: false, cambiadas: false });
  });

  it("conserva lo guardado", () => {
    const mio = { tema: "champan", fondoPropioActivo: true, imagenClara: false, cambiadas: true };
    guardarAspecto(mio);
    expect(leerAspecto()).toEqual(mio);
  });

  it("ignora un tema que ya no existe en vez de dejar la ventana sin paleta", () => {
    guardarAspecto({ tema: "inventado" });
    expect(leerAspecto().tema).toBe(TEMA_POR_DEFECTO);
  });

  // v129.1: ya no se colocan los paneles (son cuatro secciones, cada una en
  // su sitio). Quien los había colocado conserva su acabado.
  it("lo colocado antes: se queda el acabado, no la colocación", () => {
    guardarAspecto({ tema: "champan", fondoPropioActivo: true, imagenClara: true, disposicion: "vertical", orden: ["videos", "pantalla"], pulgar: ["pista"] });
    expect(leerAspecto()).toEqual({ tema: "champan", fondoPropioActivo: true, imagenClara: true, cambiadas: false });
  });

  it("no da por puesta la imagen de fondo si el guardado no lo dice", () => {
    guardarAspecto({ tema: "marfil" });
    expect(leerAspecto().fondoPropioActivo).toBe(false);
  });

  it("aguanta un valor corrupto en el almacén", () => {
    localStorage.setItem("multimedia-aspecto-video", "{no es json");
    expect(leerAspecto().tema).toBe(TEMA_POR_DEFECTO);
  });

  // v126.3: «Audio» ya no existe, pero quien solo eligió acabado entonces
  // lo conserva; su colocación, no (eran otros paneles). Lo elegido después
  // manda y no toca lo de antes.
  it("sin nada guardado de ahora, el acabado que se eligió cuando había «Audio»", () => {
    const antes = JSON.stringify({ tema: "champan", fondoPropioActivo: true, imagenClara: true, disposicion: "horizontal", orden: ["volumen", "bloques"] });
    localStorage.setItem("musica-evento-aspecto", antes);
    expect(leerAspecto()).toEqual({ tema: "champan", fondoPropioActivo: true, imagenClara: true, cambiadas: false });
    guardarAspecto({ ...leerAspecto(), tema: "grafito" });
    expect(leerAspecto()).toMatchObject({ tema: "grafito", fondoPropioActivo: true });
    expect(localStorage.getItem("musica-evento-aspecto")).toBe(antes);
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

// v129 (él: «tener los botones aislados en grupos»): cada grupo, su color.
describe("acabadoGrupo: la franja de cada sección se lee con cualquier acabado", () => {
  const luz = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((c) => (c / 255 <= 0.03928 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contraste = (a, b) => {
    const [x, y] = [luz(a), luz(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  };
  it("la letra sobre su franja, 4,5 como mínimo", () => {
    for (const [tema, P] of Object.entries(TEMAS_MUSICA))
      for (const grupo of Object.keys(COLOR_GRUPO)) {
        const { franja, letra } = acabadoGrupo(P, grupo);
        expect(contraste(franja, letra), `${tema} · ${grupo}`).toBeGreaterThanOrEqual(4.5);
      }
    expect(contraste(FRANJA_SIN_CONEXION, LETRA_CLARA)).toBeGreaterThanOrEqual(4.5);
  });

  // Encima del fondo de su caja, que deja ver el chasis: en sus tres tonos.
  it("sobre la placa de los avisos, la letra, el oro y el rojo de cada acabado, también", () => {
    const rgba = (c) => (c[0] === "#" ? [...[1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), 1] : c.match(/[\d.]+/g).map(Number));
    const encima = (c, fondo) => {
      const [r, g, b, a = 1] = rgba(c);
      return `#${rgba(fondo).slice(0, 3).map((f, i) => Math.round([r, g, b][i] * a + f * (1 - a)).toString(16).padStart(2, "0")).join("")}`;
    };
    for (const [tema, P] of Object.entries(TEMAS_MUSICA))
      for (const grupo of ["pantallas", "sonido"])
        for (const chasis of P.fondo.match(/#[0-9A-F]{6}/gi)) {
          const placa = encima(fondoPlaca(P), encima(acabadoGrupo(P, grupo).fondo, chasis));
          for (const letra of [P.texto, P.oro, rojoConexion(P)]) expect(contraste(placa, letra), `${tema} · ${grupo} · ${chasis} · ${letra}`).toBeGreaterThanOrEqual(4);
        }
  });

  it("con una foto de fondo, el tinte va sobre el material del panel", () => {
    const P = { ...TEMAS_MUSICA.grafito, conFoto: true, panel: "linear-gradient(0deg, rgba(1,2,3,0.5), rgba(1,2,3,0.6))" };
    expect(acabadoGrupo(P, "tiempos").fondo).toContain(P.panel);
    expect(acabadoGrupo({ ...P, conFoto: false }, "tiempos").fondo).toMatch(/^rgba\(92, 107, 63, /);
  });
});
