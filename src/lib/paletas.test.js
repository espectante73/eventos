// Las paletas de Mi cuenta → Apariencia (v132.1): que de cada una salgan
// colores que se leen, y que «Siempre» sea exactamente la de siempre.
import { describe, it, expect } from "vitest";
import { PALETAS, APARIENCIA_DE_SIEMPRE, CLAVE_APARIENCIA, TEXTO_SECUNDARIO, coloresDe, leerApariencia, guardarApariencia, esPaginaPublica, esDeSiempre, esDeNoche, contraste, mezcla } from "./paletas";
import { CLASICA, OP } from "../theme";

function almacen(inicial = {}) {
  const datos = { ...inicial };
  return { getItem: (k) => (k in datos ? datos[k] : null), setItem: (k, v) => (datos[k] = String(v)), datos };
}

const con = (cambios) => ({ ...APARIENCIA_DE_SIEMPRE, ...cambios });

// Cada color, un papel (v133): la letra se mide contra el fondo sobre el
// que va de verdad, de día y de noche.
function seLeePorPapeles(c) {
  expect(contraste(c.charcoal, c.paper)).toBeGreaterThanOrEqual(7); // el texto
  expect(contraste(c.charcoal, c.tarjeta)).toBeGreaterThanOrEqual(7); // el texto de las tarjetas
  expect(contraste(c.ink, c.paper)).toBeGreaterThanOrEqual(4.5); // títulos
  expect(contraste(c.ink, c.tarjeta)).toBeGreaterThanOrEqual(4.5); // títulos en las tarjetas
  expect(contraste(c.goldClaro, c.relleno)).toBeGreaterThanOrEqual(4.5); // la letra de botones y menús
  expect(contraste(c.goldClaro, c.verdeHondo)).toBeGreaterThanOrEqual(4.5);
  expect(contraste(c.letraClara, c.relleno)).toBeGreaterThanOrEqual(4.5); // la letra clara de las cabeceras
  expect(contraste(c.sobreDorado, c.goldClaro)).toBeGreaterThanOrEqual(4.5); // lo marcado en dorado
  expect(contraste(c.ink, c.champanClaro)).toBeGreaterThanOrEqual(4.5); // «Mi cuenta» del menú
  expect(contraste(c.champanTinta, c.champan)).toBeGreaterThanOrEqual(4.5);
  expect(contraste(c.gold, c.paper)).toBeGreaterThanOrEqual(3); // rótulos
  // Y tiene todos los colores, con su forma.
  expect(Object.keys(c).sort()).toEqual(Object.keys(CLASICA).sort());
  for (const v of Object.values(c)) expect(v).toMatch(/^#[0-9A-F]{6}$/i);
}

describe("cada paleta se lee bien", () => {
  for (const p of PALETAS.filter((x) => x.id !== "siempre")) {
    it(p.nombre, () => {
      const { colores: c } = coloresDe(con({ paleta: p.id }), CLASICA);
      seLeePorPapeles(c);
      if (p.noche) return;
      // De día, lo que no es de la paleta no se toca: avisos, marcas, el blanco.
      for (const k of ["peligro", "avisoFondo", "whatsapp", "verdeBien", "okFondo", "blanco", "negro", "wax", "calibracion"]) expect(c[k]).toBe(CLASICA[k]);
    });
  }

  // De día, los papeles nuevos valen lo que el color que hacía ese papel:
  // la pantalla se queda igual.
  it("de día, cada papel nuevo es el color de antes", () => {
    for (const c of [CLASICA, ...PALETAS.filter((p) => !p.noche).map((p) => coloresDe(con({ paleta: p.id }), CLASICA).colores)]) {
      expect(c.relleno).toBe(c.ink);
      expect(c.tarjeta).toBe(c.blanco);
      expect(c.letraClara).toBe(c.paper);
      expect(c.sobreDorado).toBe(c.ink);
      expect(c.accionTexto).toBe(c.blanco);
    }
  });
});

describe("las de noche", () => {
  const noche = PALETAS.filter((p) => p.noche);

  it("son cinco, y se reconocen", () => {
    expect(noche.map((p) => p.id)).toEqual(["dorada", "azul", "burdeos", "bosque", "grafito"]);
    for (const p of noche) expect(esDeNoche({ paleta: p.id })).toBe(true);
    expect(esDeNoche(APARIENCIA_DE_SIEMPRE)).toBe(false);
    expect(esDeNoche({ paleta: "salvia" })).toBe(false);
  });

  it.each(noche.map((p) => [p.nombre, p.id]))("%s: fondo oscuro, letra clara, avisos que se leen", (_, id) => {
    const p = PALETAS.find((x) => x.id === id);
    const { colores: c, ajustes } = coloresDe(con({ paleta: id }), CLASICA);
    expect(c.paper).toBe(p.fondo);
    expect(c.tarjeta).toBe(p.tarjeta);
    expect(c.charcoal).toBe(p.texto);
    expect(contraste(c.paper, CLASICA.negro)).toBeLessThan(contraste(c.paper, CLASICA.blanco));
    for (const k of ["peligro", "peligroVivo", "wax", "verdeBien"]) expect(contraste(c[k], c.paper)).toBeGreaterThanOrEqual(4.5);
    // El botón principal de la 2D: el acento, con la letra del fondo.
    expect(contraste(c.accionTexto, c.accion)).toBeGreaterThanOrEqual(4.5);
    // La letra sobre el metal de las fichas (de día, la de siempre).
    expect(contraste(c.sobreDorado, c.doradoMedio)).toBeGreaterThanOrEqual(4.5);
    // Los contornos se ven (él: «muy tenues»): contra las tarjetas y el fondo.
    expect(contraste(c.line, c.tarjeta)).toBeGreaterThanOrEqual(3);
    expect(contraste(c.line, c.paper)).toBeGreaterThanOrEqual(3);
    // Los números del sello (rojo) con la letra del fondo.
    expect(contraste(c.paper, c.wax)).toBeGreaterThanOrEqual(4.5);
    expect(ajustes).toEqual({ fondo: false, principal: false });
  });

  // Los colores propios, por ahora, solo de día: con una de noche no cuentan.
  it("con una de noche, un color propio guardado no cambia nada", () => {
    expect(coloresDe(con({ paleta: "azul", principal: "#F5E663", fondo: "#FFFFFF" }), CLASICA)).toEqual(coloresDe(con({ paleta: "azul" }), CLASICA));
  });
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

  it("un fondo oscuro elegido a mano se aclara (lo oscuro, con las de noche), y lo dice", () => {
    const { colores: c, ajustes } = coloresDe(con({ fondo: "#203040" }), CLASICA);
    expect(contraste(c.charcoal, c.paper)).toBeGreaterThanOrEqual(7);
    expect(contraste(c.ink, c.paper)).toBeGreaterThanOrEqual(4.5);
    expect(ajustes.fondo).toBe(true);
  });

  it("un fondo fuerte (un naranja) se aclara hasta que también se lea el texto secundario", () => {
    const { colores, ajustes } = coloresDe(con({ fondo: "#F08A3C" }), CLASICA);
    expect(ajustes.fondo).toBe(true);
    expect(contraste(mezcla(colores.paper, colores.charcoal, TEXTO_SECUNDARIO), colores.paper)).toBeGreaterThanOrEqual(4.5);
    // Y el de siempre ya cumplía: no cambia.
    expect(contraste(mezcla(CLASICA.paper, CLASICA.charcoal, TEXTO_SECUNDARIO), CLASICA.paper)).toBeGreaterThanOrEqual(4.5);
    expect(TEXTO_SECUNDARIO).toBe(OP.secundario);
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
    const elegida = { paleta: "niebla", principal: "#2C3F55", fondo: null, tipoFondo: "liso", piel: "2d", menu: "claro" };
    expect(guardarApariencia(elegida, a)).toBe(true);
    expect(leerApariencia(a)).toEqual(elegida);
  });

  it("un valor raro vuelve a lo de siempre en vez de romper la pantalla", () => {
    expect(leerApariencia(almacen({ [CLAVE_APARIENCIA]: "{roto" }))).toEqual(APARIENCIA_DE_SIEMPRE);
    const raro = leerApariencia(almacen({ [CLAVE_APARIENCIA]: JSON.stringify({ paleta: "noche", principal: "rojo", fondo: "#12", tipoFondo: "video", piel: "4d", menu: "gris" }) }));
    expect(raro).toEqual(APARIENCIA_DE_SIEMPRE);
  });

  it("sin almacén (modo privado estricto), no falla", () => {
    const roto = { getItem: () => { throw new Error("no"); }, setItem: () => { throw new Error("no"); } };
    expect(leerApariencia(roto)).toEqual(APARIENCIA_DE_SIEMPRE);
    expect(guardarApariencia(APARIENCIA_DE_SIEMPRE, roto)).toBe(false);
  });
});

// Lo guardado antes de la v132.2 no traía piel: sale en 3D, la de siempre.
describe("la piel", () => {
  it("lo guardado sin piel sale en 3D", () => {
    const a = almacen({ [CLAVE_APARIENCIA]: JSON.stringify({ paleta: "salvia", principal: null, fondo: null, tipoFondo: "papel" }) });
    expect(leerApariencia(a).piel).toBe("3d");
  });

  it("la 2D sola ya no es «la de siempre»", () => {
    expect(esDeSiempre(con({ piel: "2d" }))).toBe(false);
  });

  it("la 3D no toca ni un color", () => {
    for (const p of PALETAS) expect(coloresDe(con({ paleta: p.id, piel: "3d" }), CLASICA)).toEqual(coloresDe(con({ paleta: p.id }), CLASICA));
  });

  // El salmón de algunas paletas en las letras de los menús (v132.1): en la
  // 2D la letra sobre lo oscuro es casi blanca y se lee de sobra.
  it.each(PALETAS.map((p) => [p.nombre, p.id]))("%s en 2D: letra clara sobre lo oscuro y botón principal que se lee", (_, id) => {
    const { colores } = coloresDe(con({ paleta: id, piel: "2d" }), CLASICA);
    expect(contraste(colores.goldClaro, colores.verdeHondo)).toBeGreaterThanOrEqual(7);
    expect(contraste(colores.goldClaro, colores.relleno)).toBeGreaterThanOrEqual(7);
    expect(contraste(colores.accion, colores.accionTexto)).toBeGreaterThanOrEqual(4.5);
    expect(contraste(colores.ink, colores.suave)).toBeGreaterThanOrEqual(4.5);
  });

  it("los dos colores propios de la 2D en la de siempre salen de su dorado y su verde", () => {
    const { colores } = coloresDe(con({ paleta: "siempre", principal: CLASICA.ink }), CLASICA);
    expect(colores.suave).toBe(CLASICA.suave);
    // El principal: su dorado, oscurecido hasta que la letra blanca se lea.
    expect(contraste(CLASICA.accion, CLASICA.blanco)).toBeGreaterThanOrEqual(4.5);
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
