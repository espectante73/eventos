// El PDF de acomodadores, con jsPDF simulado: se comprueba QUÉ se
// escribe y se descarga, no cómo se ve (para eso, su captura: norma 10).
import { describe, it, expect, vi, beforeEach } from "vitest";

const descargas = [];
const hojas = [];
// Una hoja nueva, marcada entre los textos para ver qué cae en cada una.
const HOJA = "<hoja nueva>";

vi.mock("jspdf", () => ({
  jsPDF: class {
    constructor() {
      this.textos = [];
      this.colores = [];
      this.imagenes = 0;
      this.colorTexto = null;
      hojas.push(this);
    }
    setFont() {}
    setFontSize() {}
    setTextColor(c) { this.colorTexto = c; }
    setFillColor() {}
    setLineWidth() {}
    setDrawColor() {}
    line() {}
    rect(x, y, w, h) { (this.fondos = this.fondos || []).push(h); }
    roundedRect() { this.recuadros = (this.recuadros || 0) + 1; }
    circle() { this.circulos = (this.circulos || 0) + 1; }
    addImage() { this.imagenes += 1; }
    addPage() { this.textos.push(HOJA); this.colores.push(null); }
    getTextWidth(t) { return t.length * 5; }
    text(t) { this.textos.push(t); this.colores.push(this.colorTexto); }
    output() { return "blob"; }
  },
}));
vi.mock("./iconosPdf", () => ({ iconosAcomodadores: async () => ({ mesa: "m", persona: "p" }) }));
vi.mock("./descargas", () => ({ descargarBlob: (nombre) => descargas.push(nombre) }));

const { descargarListaAcomodadores, TITULO_EQUIPO, SIN_MESA, ORDEN, tituloAcomodadores } = await import("./pdfAcomodadores");
const TITULO = tituloAcomodadores(ORDEN.APELLIDO);
const { C } = await import("../theme");

const inv = (id, nombre, apellido, mesa) => ({ id, nombre, apellido, grupoFamiliar: apellido, mesa, confirmado: true });

beforeEach(() => {
  descargas.length = 0;
  hojas.length = 0;
});

describe("descargarListaAcomodadores (v63.4: uno solo, por familia)", () => {
  // v111.7 (él: «SI o SI el número de mesa debería ser la primera columna»).
  it("descarga uno, por familia, sin preguntar; la mesa, la primera columna", async () => {
    const n = await descargarListaAcomodadores({ invitados: [inv("1", "Ana", "Ruiz", 3), inv("2", "Luis", "Ruiz", 3)] });
    expect(n).toBe(1);
    expect(descargas).toEqual(["acomodadores-por-apellido.pdf"]);
    expect(hojas).toHaveLength(1);
    expect(hojas[0].textos).toEqual([TITULO, "Familia", "3", "2", "Ruiz: Ana y Luis"]);
  });

  it("el equipo, al final y con su título", async () => {
    const invitados = [inv("1", "Ana", "Ruiz", 3), { ...inv("2", "Eva", "Abreu", 4), rolesTrabajo: ["acomodador"] }, inv("3", "Iván", "Toledo", 5)];
    const n = await descargarListaAcomodadores({ invitados, colaboradores: [{ id: "c", invitadoId: "3" }] });
    expect(n).toBe(3);
    const t = hojas[0].textos;
    expect(t.indexOf("Ruiz: Ana")).toBeLessThan(t.indexOf(TITULO_EQUIPO));
    expect(t.slice(t.indexOf(TITULO_EQUIPO))).toEqual([TITULO_EQUIPO, "4", "1", "Abreu: Eva", "5", "1", "Toledo: Iván"]);
  });

  it("los iconos, solo en la cabecera: en las filas, solo números", async () => {
    await descargarListaAcomodadores({ invitados: [inv("1", "Ana", "Ruiz", 3), inv("2", "Eva", "Sosa", 4), inv("3", "Iván", "Toledo", 5)] });
    expect(hojas[0].imagenes).toBe(2);
  });

  // v111.9 (él: «los números de mesa y de cantidad tienen la misma
  // tipografía, mejor diferenciarlos con color invertido»).
  it("la mesa, en color invertido: en blanco sobre su recuadro; la cantidad, en tinta", async () => {
    await descargarListaAcomodadores({ invitados: [inv("1", "Ana", "Ruiz", 3), inv("2", "Luis", "Ruiz", 3)] });
    const hoja = hojas[0];
    expect(hoja.textos.slice(2, 4)).toEqual(["3", "2"]);
    expect(hoja.colores[2]).toBe(C.blanco);
    expect(hoja.colores[3]).toBe(C.ink);
    expect(hoja.recuadros).toBe(1);
  });

  // v112.4 (él, con su captura): por mesas, el fondo de cada mesa de una
  // vez; fila a fila asomaba una raya fina entre familia y familia.
  it("por mesas, el fondo de una mesa se pinta de una vez, del alto de todas sus familias", async () => {
    const invitados = [inv("1", "Ana", "Ruiz", 9), inv("2", "Eva", "Sosa", 9), inv("3", "Iván", "Toledo", 9)];
    await descargarListaAcomodadores({ invitados, orden: ORDEN.MESAS });
    // La cabecera (columna del medio) y la mesa 9 entera: 3 filas de 22.
    expect(hojas[0].fondos).toEqual([22, 66]);
  });

  it("sin mesa: «NO» en rojo", async () => {
    await descargarListaAcomodadores({ invitados: [inv("1", "Sara", "Sosa", null)] });
    const hoja = hojas[0];
    expect(hoja.textos).toEqual([TITULO, "Familia", SIN_MESA, "1", "Sosa: Sara"]);
    expect(hoja.colores[2]).toBe(C.peligro);
    expect(hoja.colores[3]).toBe(C.ink);
  });

  it("si no cabe, se recorta con «…» en su línea", async () => {
    const largos = ["Francisco Javier", "María del Carmen", "Alejandro", "Lucía", "Guillermo", "Inmaculada"];
    await descargarListaAcomodadores({ invitados: largos.map((n, i) => inv(String(i), n, "Hernández-Rodríguez", 4)) });
    expect(hojas[0].textos[4].endsWith("…")).toBe(true);
  });

  // v111.7 (él): el capitán llama por mesas, en el turno del Plano.
  it("por mesas: en el turno del Plano, con su título y su archivo; el equipo, igual, al final", async () => {
    const invitados = [inv("1", "Ana", "Ruiz", 1), inv("2", "Eva", "Sosa", 2), inv("3", "Iván", "Toledo", 3), inv("4", "Luz", "Abreu", 2), inv("5", "Pía", "León", 1)];
    const mesas = [
      { numero: 1, turnoSentar: null },
      { numero: 2, turnoSentar: 1 },
      { numero: 3, turnoSentar: 2 },
    ];
    await descargarListaAcomodadores({ invitados, mesas, orden: ORDEN.MESAS, colaboradores: [{ id: "c", invitadoId: "5" }] });
    expect(descargas).toEqual(["acomodadores-por-mesas.pdf"]);
    const t = hojas[0].textos;
    expect(t[0]).toBe("ORDEN ACOMODACIÓN");
    const familias = t.filter((x) => x.includes(":"));
    expect(familias).toEqual(["Abreu: Luz", "Sosa: Eva", "Toledo: Iván", "Ruiz: Ana", "León: Pía"]);
    expect(t.indexOf(TITULO_EQUIPO)).toBe(t.indexOf("León: Pía") - 2);
  });

  // v112 (él, boceto A: «ese bloque de 9, ese bloque de 8, el número solo
  // una vez»): por mesas, cada mesa en un recuadro del alto de sus familias.
  it("por mesas, el número de cada mesa sale una sola vez, en blanco, tras sus familias; sin mesa, un «NO»", async () => {
    const invitados = [inv("1", "Ana", "Ruiz", 9), inv("2", "Eva", "Sosa", 9), inv("3", "Iván", "Toledo", 9), inv("4", "Luz", "Abreu", 8), inv("5", "Sara", "Zamora", null), inv("6", "Pía", "León", null)];
    const mesas = [{ numero: 8, capacidad: 8, turnoSentar: 2 }, { numero: 9, capacidad: 9, turnoSentar: 1 }];
    await descargarListaAcomodadores({ invitados, mesas, orden: ORDEN.MESAS });
    const hoja = hojas[0];
    const enBlanco = hoja.textos.filter((_, i) => hoja.colores[i] === C.blanco);
    expect(enBlanco).toEqual(["9", "8"]);
    expect(hoja.recuadros).toBe(2);
    // Cada número, después de las filas de su mesa, y su «aquí / sitios».
    expect(hoja.textos.slice(2)).toEqual(["1", "Ruiz: Ana", "1", "Sosa: Eva", "1", "Toledo: Iván", "9", "3/9", "1", "Abreu: Luz", "8", "1/8", "1", "León: Pía", "1", "Zamora: Sara", SIN_MESA]);
  });

  // v112.6 (él, su boceto: «sillas poner las que son en total… si la mesa
  // es de nueve aunque ahora sientes a dos quiero ver 2/9»): la mesa con
  // TODAS sus sillas. Con una sola familia, la fila se agranda.
  it("por mesas, la mesa con todas sus sillas y «los de aquí / sitios»; una sola familia ocupa dos filas", async () => {
    const invitados = [inv("1", "Ana", "Ruiz", 3), inv("2", "Luis", "Ruiz", 3), inv("3", "Eva", "Sosa", 3)];
    await descargarListaAcomodadores({ invitados, mesas: [{ numero: 3, capacidad: 9 }], orden: ORDEN.MESAS });
    const hoja = hojas[0];
    expect(hoja.textos).toContain("3/9");
    // 9 sillas y la mesa.
    expect(hoja.circulos).toBe(10);
    // Dos familias: su fondo, del alto de dos filas; con una sola, también dos.
    expect(hoja.fondos.at(-1)).toBe(44);
    hojas.length = 0;
    await descargarListaAcomodadores({ invitados: [inv("1", "Ana", "Ruiz", 3)], mesas: [{ numero: 3, capacidad: 9 }], orden: ORDEN.MESAS });
    expect(hojas[0].textos).toContain("1/9");
    expect(hojas[0].fondos.at(-1)).toBe(44);
  });

  // v111.8 (él: «ahora mesa 11 está en dos hojas y el equipo en dos hojas»).
  // En una hoja caben 31 filas.
  it("por mesas, una mesa que no cabe en lo que queda de hoja pasa entera a la siguiente", async () => {
    // 15 mesas de dos familias: 30 filas.
    const sueltas = Array.from({ length: 30 }, (_, i) => inv(`s${i}`, "Ana", `F${String(i).padStart(2, "0")}`, Math.floor(i / 2) + 1));
    const mesa31 = ["Xa", "Xb", "Xc"].map((a, i) => inv(`x${i}`, "Eva", a, 31));
    await descargarListaAcomodadores({ invitados: [...sueltas, ...mesa31], orden: ORDEN.MESAS });
    const t = hojas[0].textos;
    expect(t.filter((x) => x === HOJA)).toHaveLength(1);
    expect(t.indexOf(HOJA)).toBeLessThan(t.indexOf("Xa: Eva"));
    expect(t.indexOf(HOJA)).toBeGreaterThan(t.indexOf("F29: Ana"));
  });

  it("el equipo, entero en una hoja: si no cabe en lo que queda, a la siguiente", async () => {
    const principal = Array.from({ length: 25 }, (_, i) => inv(`p${i}`, "Ana", `P${String(i).padStart(2, "0")}`, 1));
    const equipo = Array.from({ length: 8 }, (_, i) => ({ ...inv(`e${i}`, "Eva", `E${i}`, 2), rolesTrabajo: ["acomodador"] }));
    await descargarListaAcomodadores({ invitados: [...principal, ...equipo] });
    const t = hojas[0].textos;
    expect(t.filter((x) => x === HOJA)).toHaveLength(1);
    // La hoja nueva, con su cabecera, y enseguida el equipo.
    expect(t.slice(t.indexOf(HOJA), t.indexOf(TITULO_EQUIPO) + 1)).toEqual([HOJA, TITULO, "Familia", TITULO_EQUIPO]);
  });

  it("sin familias confirmadas, no descarga nada", async () => {
    expect(await descargarListaAcomodadores({ invitados: [] })).toBe(0);
    expect(descargas).toEqual([]);
  });
});
