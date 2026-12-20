// Las paletas de Mi cuenta → Apariencia (v132.1): que de cada una salgan
// colores que se leen, y que «Siempre» sea exactamente la de siempre.
import { describe, it, expect } from "vitest";
import { PALETAS, APARIENCIA_DE_SIEMPRE, CLAVE_APARIENCIA, coloresDe, leerApariencia, guardarApariencia, esPaginaPublica, esDeSiempre, contraste } from "./paletas";
import { CLASICA } from "../theme";

function almacen(inicial = {}) {
  const datos = { ...inicial };
  return { getItem: (k) => (k in datos ? datos[k] : null), setItem: (k, v) => (datos[k] = String(v)), datos };
}

const con = (cambios) => ({ ...APARIENCIA_DE_SIEMPRE, ...cambios });

describe("cada paleta se lee bien", () => {
  for (const p of PALETAS.filter((x) => x.id !== "siempre")) {
    it(p.nombre, () => {
      const { colores: c } = coloresDe(con({ paleta: p.id }), CLASICA);
      expect(contraste(c.charcoal, c.paper)).toBeGreaterThanOrEqual(7); // el texto
      expect(contraste(c.ink, c.paper)).toBeGreaterThanOrEqual(4.5); // títulos
      expect(contraste(c.ink, c.blanco)).toBeGreaterThanOrEqual(4.5); // sobre las tarjetas blancas
      expect(contraste(c.goldClaro, c.ink)).toBeGreaterThanOrEqual(4.5); // la letra de botones y menús
      expect(contraste(c.goldClaro, c.verdeHondo)).toBeGreaterThanOrEqual(4.5);
      expect(contraste(c.ink, c.champanClaro)).toBeGreaterThanOrEqual(4.5); // «Mi cuenta» del menú
      expect(contraste(c.champanTinta, c.champan)).toBeGreaterThanOrEqual(4.5);
      expect(contraste(c.gold, c.paper)).toBeGreaterThanOrEqual(3); // rótulos
      // Lo que no es de la paleta no se toca: avisos, marcas, el blanco.
      for (const k of ["peligro", "avisoFondo", "whatsapp", "verdeBien", "okFondo", "blanco", "negro", "wax", "calibracion"]) expect(c[k]).toBe(CLASICA[k]);
      // Y tiene todos los colores, con su forma.
      expect(Object.keys(c).sort()).toEqual(Object.keys(CLASICA).sort());
      for (const v of Object.values(c)) expect(v).toMatch(/^#[0-9A-F]{6}$/i);
    });
  }
});

describe("«Siempre»", () => {
  it("sin nada a mano, es la de siempre exacta", () => {
    expect(coloresDe(con({}), CLASICA)).toEqual({ colores: { ...CLASICA }, ajustes: { fondo: false, principal: false } });
  });

  it("con un color principal propio cambia el verde y lo que sale de él, nada más", () => {
    const { colores: c, ajustes } = coloresDe(con({ principal: "#2C3F55" }), CLASICA);
    expect(c.ink).toBe("#2C3F55");
    expect(c.verdeNoche).not.toBe(CLASICA.verdeNoche);
    expect(c.paper).toBe(CLASICA.paper);
    expect(c.champan).toBe(CLASICA.champan);
    expect(ajustes.principal).toBe(false);
  });
});

describe("lo elegido a mano se corrige si no se leería", () => {
  it("un color principal claro se oscurece, y lo dice", () => {
    const { colores: c, ajustes } = coloresDe(con({ paleta: "arena", principal: "#F5E663" }), CLASICA);
    expect(contraste(c.ink, c.paper)).toBeGreaterThanOrEqual(4.5);
    expect(contraste(c.goldClaro, c.ink)).toBeGreaterThanOrEqual(4.5);
    expect(ajustes.principal).toBe(true);
  });

  it("un fondo oscuro se aclara (las de noche llegan en el paso 3), y lo dice", () => {
    const { colores: c, ajustes } = coloresDe(con({ fondo: "#203040" }), CLASICA);
    expect(contraste(c.charcoal, c.paper)).toBeGreaterThanOrEqual(7);
    expect(contraste(c.ink, c.paper)).toBeGreaterThanOrEqual(4.5);
    expect(ajustes.fondo).toBe(true);
  });

  it("un fondo claro que ya se lee se queda tal cual", () => {
    const { colores: c, ajustes } = coloresDe(con({ paleta: "salvia", fondo: "#FFFDF5" }), CLASICA);
    expect(c.paper).toBe("#FFFDF5");
    expect(ajustes.fondo).toBe(false);
  });
});

describe("lo guardado en el dispositivo", () => {
  it("sin nada guardado, la de siempre", () => {
    expect(leerApariencia(almacen())).toEqual(APARIENCIA_DE_SIEMPRE);
    expect(esDeSiempre(leerApariencia(almacen()))).toBe(true);
  });

  it("se guarda y se lee igual", () => {
    const a = almacen();
    const elegida = { paleta: "niebla", principal: "#2C3F55", fondo: null, tipoFondo: "liso" };
    expect(guardarApariencia(elegida, a)).toBe(true);
    expect(leerApariencia(a)).toEqual(elegida);
  });

  it("un valor raro vuelve a lo de siempre en vez de romper la pantalla", () => {
    expect(leerApariencia(almacen({ [CLAVE_APARIENCIA]: "{roto" }))).toEqual(APARIENCIA_DE_SIEMPRE);
    const raro = leerApariencia(almacen({ [CLAVE_APARIENCIA]: JSON.stringify({ paleta: "noche", principal: "rojo", fondo: "#12", tipoFondo: "video" }) }));
    expect(raro).toEqual(APARIENCIA_DE_SIEMPRE);
  });

  it("sin almacén (modo privado estricto), no falla", () => {
    const roto = { getItem: () => { throw new Error("no"); }, setItem: () => { throw new Error("no"); } };
    expect(leerApariencia(roto)).toEqual(APARIENCIA_DE_SIEMPRE);
    expect(guardarApariencia(APARIENCIA_DE_SIEMPRE, roto)).toBe(false);
  });
});

describe("lo que ven los invitados y la tele, con los de siempre", () => {
  it.each(["?tablon=abc", "?dj=x", "?pantalla=1", "?musica=1", "?a=1&tablon=abc"])("%s", (q) => {
    expect(esPaginaPublica(q)).toBe(true);
  });
  it.each(["", "?acreditar=123", "?vista=lista"])("%s no", (q) => {
    expect(esPaginaPublica(q)).toBe(false);
  });
});
