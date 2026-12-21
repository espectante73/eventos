// El guardia de la escala del acabado (theme.js, 2026-09-20).
//
// El repaso de acabados no sirve de nada si mañana alguien vuelve a
// escribir `fontSize: 13` a mano: en unos meses hay otra vez trece
// tamaños. Este test se pone en rojo en `npm test` en cuanto aparece un
// número suelto, que es cuando cuesta cero arreglarlo -- no meses
// después, mirando pantallazos.
//
// Mismo espíritu que scripts/dibujar-mapa.test.js: lo que se define en
// un sitio y se copia a mano en otros, deriva. Un test lo impide.
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { T, R, S, OP, C, CLASICA, RADIOS, PIEL, conAlfa, variablesCss, ponerColoresEnLaPagina } from "./theme";

// ⚠️ El mando de Música tiene lenguaje propio YA APROBADO (norma 4 del
// CLAUDE.md): paleta oscura suya, teclas con su relieve. No entra.
// PanelVideo (v58) es el mismo mando, en su parte de Vídeo: mismo lenguaje.
// Y su «Programación» (v125), que recibe de él la paleta y las teclas; y la
// caja de cada grupo (v129).
const FUERA = ["vistas/anfitrion/VentanaMusicaEvento.jsx", "vistas/anfitrion/PanelVideo.jsx", "vistas/anfitrion/ProgramacionMultimedia.jsx", "vistas/anfitrion/CajaMando.jsx"];

function archivosDeLaApp(dir = "src", encontrados = []) {
  for (const nombre of readdirSync(dir)) {
    const ruta = join(dir, nombre);
    if (statSync(ruta).isDirectory()) archivosDeLaApp(ruta, encontrados);
    else if (/\.jsx$/.test(nombre)) encontrados.push(ruta);
  }
  return encontrados;
}

const archivos = archivosDeLaApp().filter((r) => !FUERA.some((f) => r.endsWith(f)));

function numerosSueltos(propiedad) {
  const fallos = [];
  for (const ruta of archivos) {
    const texto = readFileSync(ruta, "utf-8");
    texto.split("\n").forEach((linea, i) => {
      // Salida de emergencia, a propósito estrecha: una línea marcada
      // con "escala-libre" y el motivo escrito al lado. Sirve para lo
      // que no es una caja ni un texto (un rombo de adorno, por
      // ejemplo). Si aparecen muchas, la escala está mal, no el sitio.
      if (linea.includes("escala-libre")) return;
      // Mira la expresión entera, no solo lo que viene justo detrás de
      // los dos puntos: el valor escondido en un "si pasa esto, tanto;
      // si no, cuanto" se coló en el primer repaso justo así
      // (`fontSize: grande ? 13 : 12`, en Seal).
      const expresion = linea.match(new RegExp(`${propiedad}:([^,}\\n]*)`));
      if (!expresion) return;
      // Fuera lo que YA sale de la escala (`${R.caja}px`), y fuera el 0
      // y el 1: no son un valor elegido a ojo, son "nada" y "del todo".
      const aOjo = [...expresion[1].replace(/\$\{[^}]*\}/g, "").matchAll(/(?<![\w.$])\d+(?:\.\d+)?/g)]
        .map((n) => n[0])
        .filter((n) => n !== "0" && n !== "1");
      if (aOjo.length) fallos.push(`${ruta}:${i + 1} -> ${propiedad}:${expresion[1]}`);
    });
  }
  return fallos;
}

describe("la escala del acabado no se escribe a mano", () => {
  it("hay archivos que mirar (si esto falla, el buscador está roto)", () => {
    expect(archivos.length).toBeGreaterThan(20);
  });

  it("ningún tamaño de letra suelto: se elige de T", () => {
    expect(numerosSueltos("fontSize")).toEqual([]);
  });

  it("ningún redondeo suelto: se elige de R", () => {
    expect(numerosSueltos("borderRadius")).toEqual([]);
  });

  // La cuarta, añadida el 2026-09-24 a petición suya: "¿el test debe
  // vigilar las 4 o solo las 3 que prometía?". Las cuatro -- una escala
  // con un agujero obliga a explicar el agujero.
  it("ninguna sombra suelta: se elige de S (o de DORADO)", () => {
    expect(numerosSueltos("boxShadow")).toEqual([]);
  });

  it("ninguna opacidad suelta: se elige de OP", () => {
    expect(numerosSueltos("opacity")).toEqual([]);
  });
});

describe("la escala es corta a propósito", () => {
  // `gigante` (v69.1): lo que se lee de un vistazo, como los días que
  // faltan en el tablón. Uno más, no uno por pantalla.
  it("cinco tamaños de texto, uno para las cifras grandes y uno gigante", () => {
    expect(Object.keys(T)).toEqual(["micro", "pequeno", "normal", "destacado", "titulo", "cifra", "gigante"]);
  });

  it("los tamaños van de menor a mayor, sin repetirse", () => {
    const valores = Object.values(T);
    expect(valores).toEqual([...new Set(valores)].sort((a, b) => a - b));
  });

  it("tres redondeos: caja, tarjeta y redondo del todo; los dos primeros, según la piel", () => {
    expect(Object.keys(R)).toEqual(["caja", "tarjeta", "redondo"]);
    expect(Object.keys(RADIOS)).toEqual(["3d", "2d"]);
    // Sin piel elegida, los de siempre: los mismos 4 y 8 px de Tailwind.
    expect(R).toMatchObject(RADIOS["3d"]);
    expect(RADIOS["3d"]).toEqual({ caja: 4, tarjeta: 8 });
  });

  it("tres sombras", () => {
    expect(Object.keys(S)).toHaveLength(3);
  });

  it("los tonos van de más visible a menos, sin repetirse", () => {
    const valores = Object.values(OP);
    expect(valores).toEqual([...new Set(valores)].sort((a, b) => b - a));
  });
});

// Los colores, de C (v62.7, él: «aspecto más profesional»). Había 205
// escritos a mano en 21 pantallas, casi todos copias exactas de la paleta:
// así es como derivan los tonos «casi iguales» (ya pasó con los rojos).
// Un translúcido también sale de la paleta: conAlfa(C.ink, 0.07).
// Fuera: theme.js y lib/paletas.js (donde se definen), las paletas del mando de Música
// (temasMusica.js, estilo aprobado) y lo de FUERA.
describe("los colores no se escriben a mano", () => {
  function codigo(dir = "src", acc = []) {
    for (const n of readdirSync(dir)) {
      const r = join(dir, n);
      if (statSync(r).isDirectory()) codigo(r, acc);
      else if (/\.jsx?$/.test(n) && !/\.test\./.test(n) && !["theme.js", "paletas.js", "temasMusica.js"].includes(n)) acc.push(r);
    }
    return acc.filter((r) => !FUERA.some((f) => r.endsWith(f)));
  }

  it("ningún color suelto en el código: se elige de C (o conAlfa)", () => {
    const color = /#[0-9A-Fa-f]{6}\b|#[0-9A-Fa-f]{3}\b|rgba?\(/;
    const fallos = codigo().flatMap((r) =>
      readFileSync(r, "utf-8")
        .split("\n")
        .map((l, i) => [l, i])
        .filter(([l]) => !/^\s*(\/\/|\*|\/\*)/.test(l) && color.test(l))
        .map(([l, i]) => `${r}:${i + 1} -> ${l.trim()}`)
    );
    expect(fallos).toEqual([]);
  });

  // Las de noche (v133): cada color, un papel. Una tarjeta pintada con el
  // blanco, o una cabecera con el verde de las letras, de noche sale blanca
  // o clara con la letra clara encima: no se lee. Para eso están C.tarjeta y
  // C.relleno (cabecera de paletas.js). También un blanco casi opaco: la
  // etiqueta de la versión en la portada salía en blanco y sin letra (v133.2).
  it("las tarjetas, de C.tarjeta; las cabeceras y lo relleno, de C.relleno", () => {
    const mal = /background: C\.(blanco|ink)\b|background: conAlfa\(C\.blanco, 0\.[3-9]/;
    const fallos = codigo().flatMap((r) =>
      readFileSync(r, "utf-8")
        .split("\n")
        .map((l, i) => [l, i])
        .filter(([l]) => mal.test(l))
        .map(([l, i]) => `${r}:${i + 1} -> ${l.trim()}`)
    );
    expect(fallos).toEqual([]);
  });

  it("conAlfa da el color de la paleta, transparente", () => {
    expect(conAlfa(C.ink, 0.07)).toBe("rgba(31, 58, 46, 0.07)");
  });

  // index.css no puede leer theme.js: sus colores le llegan como variables
  // (var(--c-ink), y rgba(var(--c-ink-rgb), 0.14) para un translúcido),
  // que theme.js pone en la página al cargarse (v132). Así, cambiar C
  // cambia también lo que pinta la hoja. Quedan escritos a mano solo la luz
  // y la sombra (negro, blanco y la sombra cálida de S), que sirven igual
  // con cualquier color, y el rojo de lo encendido del mando de Multimedia
  // (temasMusica.js, ENCENDIDO_ROJO), que tiene lenguaje propio.
  const hoja = readFileSync("src/index.css", "utf-8").replace(/\/\*[\s\S]*?\*\//g, "");

  it("index.css: ningún color de la paleta escrito a mano", () => {
    const luzYSombra = /^rgba\((0, 0, 0|255, 255, 255|31, 25, 15|166, 59, 69), [\d.]+\)$/;
    const sueltos = [...hoja.matchAll(/#[0-9A-Fa-f]{3,8}\b|rgba?\(\d[^)]*\)/g)].map((m) => m[0]).filter((c) => !luzYSombra.test(c));
    expect(sueltos).toEqual([]);
  });

  it("index.css: cada variable de color que usa la pone theme.js", () => {
    const usadas = [...new Set([...hoja.matchAll(/var\((--c-[a-z-]+)\)/g)].map((m) => m[1]))];
    expect(usadas.length).toBeGreaterThan(8);
    const puestas = variablesCss();
    expect(usadas.filter((v) => !(v in puestas))).toEqual([]);
  });

  it("las variables salen de C: el color y sus tres números", () => {
    const v = variablesCss();
    expect(v["--c-gold-claro"]).toBe(C.goldClaro);
    expect(v["--c-ink-rgb"]).toBe("31, 58, 46");
  });

  it("se ponen en el documento que se le da (también el de una ventana aparte)", () => {
    const otro = document.implementation.createHTMLDocument("ventana aparte");
    ponerColoresEnLaPagina(otro);
    expect(otro.documentElement.style.getPropertyValue("--c-ink")).toBe(C.ink);
    // Y la pestaña ya los tiene desde que se cargó theme.js.
    expect(document.documentElement.style.getPropertyValue("--c-verde-noche")).toBe(C.verdeNoche);
  });

  // La piel (v132.2): la clase de las reglas planas de index.css y los
  // redondeos que tailwind.config.js lee para `rounded` y `rounded-lg`.
  it("también la piel: sin elegir, la 3D; con la 2D, su clase y sus redondeos", () => {
    expect(PIEL).toBe("3d");
    expect(document.documentElement.classList.contains("piel-2d")).toBe(false);
    expect(document.documentElement.style.getPropertyValue("--r-caja")).toBe("4px");
    const otro = document.implementation.createHTMLDocument("ventana aparte");
    ponerColoresEnLaPagina(otro, C, "2d");
    expect(otro.documentElement.classList.contains("piel-2d")).toBe(true);
    expect(otro.documentElement.style.getPropertyValue("--r-caja")).toBe(`${RADIOS["2d"].caja}px`);
    expect(otro.documentElement.style.getPropertyValue("--r-tarjeta")).toBe(`${RADIOS["2d"].tarjeta}px`);
    const tailwind = readFileSync("tailwind.config.js", "utf-8");
    expect(tailwind).toContain('DEFAULT: "var(--r-caja, 0.25rem)"');
    expect(tailwind).toContain('lg: "var(--r-tarjeta, 0.5rem)"');
  });

  // Las de noche (v133): el sistema dibuja oscuro lo suyo (listas, calendarios)
  // y lo impreso desde el navegador sale claro, con letra oscura.
  it("de noche: «color-scheme» oscuro y la clase «noche»; de día, nada de eso", () => {
    expect(document.documentElement.classList.contains("noche")).toBe(false);
    expect(document.documentElement.style.getPropertyValue("color-scheme")).toBe("light only");
    const otro = document.implementation.createHTMLDocument("ventana aparte");
    ponerColoresEnLaPagina(otro, C, "3d", true);
    expect(otro.documentElement.classList.contains("noche")).toBe(true);
    expect(otro.documentElement.style.getPropertyValue("color-scheme")).toBe("dark");
    expect(otro.querySelector('meta[name="theme-color"]')).toBe(null);
  });

  it("index.css: de noche, toda zona que se imprime sale invertida (clara)", () => {
    const css = readFileSync("src/index.css", "utf-8");
    const regla = css.slice(css.indexOf("html.noche :is("));
    const zonas = new Set();
    for (const f of archivosDeLaApp()) {
      for (const m of readFileSync(f, "utf-8").matchAll(/id="(zona-imprimible[a-z-]*)"/g)) zonas.add(m[1]);
    }
    expect(zonas.size).toBeGreaterThanOrEqual(4);
    for (const z of zonas) expect(regla.split("{")[0]).toContain(`#${z}`);
  });

  it("index.css: la piel 2D va después de las reglas con relieve, para ganarles", () => {
    const css = readFileSync("src/index.css", "utf-8");
    const ultima3d = Math.max(css.lastIndexOf("\n.boton-3d.boton-flotante-imagen:active"), css.lastIndexOf("\n.panel-flotante-cristal {"));
    expect(css.indexOf(".piel-2d .boton-3d,")).toBeGreaterThan(ultima3d);
  });
});

// La pantalla pinta con C; lo impreso (invitación, tarjetas, sobres, listas
// en PDF, acuses), con CLASICA, la paleta de siempre, que no cambia: un
// papel no debe salir distinto según el dispositivo que lo genere (v132).
describe("lo impreso, siempre con la paleta de siempre", () => {
  it("C empieza siendo la paleta de siempre, y esa no se puede cambiar", () => {
    expect(C).toEqual(CLASICA);
    expect(C).not.toBe(CLASICA);
    expect(Object.isFrozen(CLASICA)).toBe(true);
  });

  it("lo que dibuja un PDF o una imagen toma CLASICA, nunca C", () => {
    const dibuja = /jspdf|jsPDF|getContext\(|toDataURL|toBlob\(/;
    const dibujantes = readdirSync("src/lib")
      .filter((n) => /\.js$/.test(n) && !/\.test\./.test(n))
      .map((n) => [n, readFileSync(join("src/lib", n), "utf-8")])
      .filter(([, t]) => dibuja.test(t) && /from "\.\.\/theme"/.test(t));
    expect(dibujantes.length).toBeGreaterThan(5);
    const conC = dibujantes.filter(([, t]) => /import \{ C\b/.test(t)).map(([n]) => n);
    expect(conC).toEqual([]);
  });
});
