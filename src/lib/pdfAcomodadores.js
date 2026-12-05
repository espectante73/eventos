// La lista para acomodadores, en PDF (él, v54.1; un solo PDF por familia
// desde la v63.4). Se descarga directamente, sin el cuadro de imprimir.
//
// Una línea por familia (norma 6), para que el acomodador siga cada
// familia con el ojo. Dos órdenes, a elegir al descargar (él, v111.7):
// «Por mesas», en el turno que él marca en el Plano (lib/ordenSentar.js:
// el capitán llama por mesas, las más lejanas primero), y «Por apellido»,
// de la A a la Z. Al final, aparte, el EQUIPO: las familias de
// colaboradores y acomodadores, que se sientan las últimas.
// Columnas: la mesa, SIEMPRE la primera (él, v111.7: «SI o SI») y en color
// invertido (v111.9), cuántos y la familia; por mesas, la mesa una sola vez,
// en un recuadro del alto de todas sus familias y con una raya entre mesas
// (él, v112, boceto A: «ese bloque de 9, ese bloque de 8») y, dentro del
// recuadro, la mesa con todas sus sillas y «los de aquí / sitios» (v112.6,
// su boceto: la mesa 9 dice 7/9 y, en el EQUIPO, 2/9); arriba, los iconos de mesa y persona en vez de palabras (él,
// v54.3). Sin mesa, un «NO» en rojo. Filas alternas en champán (v112.3; por mesas,
// cada mesa en un tono, para ver sus familias juntas) y la columna del
// medio con un tono muy suave. Hoja blanca y tinta oscura: se imprime en
// papel normal, también en blanco y negro.
// Nada partido entre dos hojas (él, v111.8: «ahora mesa 11 está en dos
// hojas y el equipo en dos hojas»): una mesa (por mesas) o el EQUIPO entero
// que no cabe en lo que queda de hoja, pasa entero a la siguiente.
import { C, IMPRESION } from "../theme";
import { filasAcomodadores } from "./familiasInvitacion";
import { ordenarPorMesas } from "./ordenSentar";
import { iconosAcomodadores } from "./iconosPdf";
import { descargarBlob } from "./descargas";

// A4 vertical, en puntos (1pt = 1/72"), como el acuse (acuseImagen.js).
const PAGINA_ALTO = 841.89;
const MARGEN = 40;
const ANCHO_UTIL = 595.28 - 2 * MARGEN;
const ARRIBA_TABLA = 78; // la fila de las cabeceras
const ALTO_FILA = 22;
const LETRA = 11;
const ICONO = 13;
const RELLENO = 6; // del borde de la columna al texto de la familia
// La mesa, en color invertido (él, v111.9: «los números de mesa y de
// cantidad tienen la misma tipografía»): en negrita y en blanco, sobre un
// recuadro oscuro con aire arriba y abajo, para que cada fila siga suelta.
const MESA = { aire: 3, lado: 4, esquina: 3, minimo: 26 };
// Por mesas, el recuadro de cada mesa: casi del ancho de su columna, con el
// número grande, y la raya que separa una mesa de la siguiente. Con una sola
// fila (una familia repartida en dos mesas), la letra, algo menor.
const BLOQUE = { margen: 6, letra: 16, letraUnaFila: 13, raya: 0.6 };
// La mesa con sus sillas, dentro del recuadro, a la derecha del número
// (v112.6): una silla por sitio de la mesa (como en el Plano, hasta 16), y
// en medio «los de aquí / sitios». Para que quepa, toda mesa ocupa al menos
// dos filas: con una sola familia, la fila se agranda (él).
const DIBUJO = { numero: 21, centro: 58, diametro: 38, silla: 1.6, sillasMax: 16, letra: 8, filasMinimas: 2 };

// Los fondos (IMPRESION, en theme.js): fila sí, fila no, en champán; y la
// columna del medio, un tono más, muy suave, en todas las filas.

// Los anchos de las columnas, definidos una sola vez (norma 6). Por mesas,
// la de la mesa más ancha: lleva también la mesa con sus sillas.
const ANCHO_MESA = { apellido: 50, mesas: 96 };
const ANCHO_CANTIDAD = 50;

// El orden de las columnas: la mesa, primero (él, v111.7).
const ORDEN_COLUMNAS = ["mesa", "cantidad", "familia"];

function columnas(porMesas) {
  const mesa = porMesas ? ANCHO_MESA.mesas : ANCHO_MESA.apellido;
  const ANCHO = { mesa, cantidad: ANCHO_CANTIDAD, familia: ANCHO_UTIL - mesa - ANCHO_CANTIDAD };
  let x = MARGEN;
  return ORDEN_COLUMNAS.map((nombre, i) => {
    const c = { nombre, x, ancho: ANCHO[nombre], centro: x + ANCHO[nombre] / 2, medio: i === 1 };
    x += ANCHO[nombre];
    return c;
  });
}

export const SIN_MESA = "NO";
export const TITULO = "Lista para acomodadores";
export const TITULO_EQUIPO = "EQUIPO · se sientan al final";
export const ORDEN = { MESAS: "mesas", APELLIDO: "apellido" };
const DE_ORDEN = {
  // Por mesas, su encabezado (él, v112.5): «ORDEN ACOMODACIÓN».
  [ORDEN.MESAS]: { titulo: "ORDEN ACOMODACIÓN", archivo: "acomodadores-por-mesas.pdf" },
  [ORDEN.APELLIDO]: { titulo: `${TITULO} · por apellido`, archivo: "acomodadores-por-apellido.pdf" },
};
export const archivoAcomodadores = (orden) => DE_ORDEN[orden].archivo;
export const tituloAcomodadores = (orden) => DE_ORDEN[orden].titulo;

// Si una familia no cabe en su línea, se recorta con "…" (norma 6).
function recortar(pdf, texto, ancho) {
  if (pdf.getTextWidth(texto) <= ancho) return texto;
  let corto = texto;
  while (corto.length > 1 && pdf.getTextWidth(`${corto}…`) > ancho) corto = corto.slice(0, -1);
  return `${corto.trimEnd()}…`;
}

// `alto`: por mesas, el de todas las familias de la mesa de una vez (él,
// v112.4, con su captura): pintado fila a fila, entre una y otra asomaba
// una raya fina.
function fondos(pdf, cols, y, gris, alto = ALTO_FILA) {
  for (const c of cols) {
    const color = c.medio ? (gris ? IMPRESION.columnaEnFila : IMPRESION.columna) : gris ? IMPRESION.fila : null;
    if (!color) continue;
    pdf.setFillColor(color);
    pdf.rect(c.x, y, c.ancho, alto, "F");
  }
}

// El título de la hoja y la fila de cabeceras, en cada página.
function cabecera(pdf, cols, iconos, titulo) {
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(14);
  pdf.setTextColor(C.ink);
  pdf.text(titulo, MARGEN, 52);
  pdf.setFontSize(LETRA);
  fondos(pdf, cols, ARRIBA_TABLA, false);
  const base = ARRIBA_TABLA + ALTO_FILA / 2 + LETRA * 0.35;
  const arribaIcono = ARRIBA_TABLA + (ALTO_FILA - ICONO) / 2;
  for (const c of cols) {
    if (c.nombre === "familia") pdf.text("Familia", c.x + RELLENO, base);
    else pdf.addImage(c.nombre === "mesa" ? iconos.mesa : iconos.persona, "PNG", c.centro - ICONO / 2, arribaIcono, ICONO, ICONO, undefined, "FAST");
  }
  pdf.setDrawColor(C.ink);
  pdf.setLineWidth(0.8);
  pdf.line(MARGEN, ARRIBA_TABLA + ALTO_FILA, MARGEN + ANCHO_UTIL, ARRIBA_TABLA + ALTO_FILA);
  pdf.setFont("helvetica", "normal");
}

// El texto de una fila (su fondo, aparte). `conMesa` falso: la mesa la
// pinta su bloque (por mesas), una sola vez.
function dibujarFila(pdf, cols, f, y, conMesa = true) {
  const base = y + ALTO_FILA / 2 + LETRA * 0.35;
  for (const c of cols) {
    if (c.nombre === "mesa" && !conMesa) continue;
    if (c.nombre === "mesa" && !f.mesas.length) {
      pdf.setFont("helvetica", "bold");
      pdf.setTextColor(C.peligro);
      pdf.text(SIN_MESA, c.centro, base, { align: "center" });
      pdf.setFont("helvetica", "normal");
      pdf.setTextColor(C.ink);
    } else if (c.nombre === "mesa") {
      pdf.setFont("helvetica", "bold");
      const texto = recortar(pdf, f.mesas.join(", "), c.ancho - 2 * (MESA.lado + MESA.esquina));
      const ancho = Math.min(c.ancho - 2 * MESA.esquina, Math.max(MESA.minimo, pdf.getTextWidth(texto) + 2 * MESA.lado));
      pdf.setFillColor(C.ink);
      pdf.roundedRect(c.centro - ancho / 2, y + MESA.aire, ancho, ALTO_FILA - 2 * MESA.aire, MESA.esquina, MESA.esquina, "F");
      pdf.setTextColor(C.blanco);
      pdf.text(texto, c.centro, base, { align: "center" });
      pdf.setFont("helvetica", "normal");
      pdf.setTextColor(C.ink);
    } else if (c.nombre === "cantidad") {
      pdf.text(String(f.cantidad), c.centro, base, { align: "center" });
    } else {
      pdf.text(recortar(pdf, f.linea, c.ancho - 2 * RELLENO), c.x + RELLENO, base);
    }
  }
}

// El título del equipo, en negrita y subrayado, en una fila propia.
function dibujarTituloEquipo(pdf, y) {
  pdf.setFont("helvetica", "bold");
  pdf.text(TITULO_EQUIPO, MARGEN + RELLENO, y + ALTO_FILA / 2 + LETRA * 0.35);
  pdf.setLineWidth(0.8);
  pdf.line(MARGEN, y + ALTO_FILA, MARGEN + ANCHO_UTIL, y + ALTO_FILA);
  pdf.setFont("helvetica", "normal");
}

// Qué filas llevan el fondo alterno: una sí y otra no; por mesas, cada mesa entera.
function grises(filas, porMesas) {
  if (!porMesas) return filas.map((_, i) => i % 2 === 1);
  const gris = [];
  enBloques(filas, porMesas).forEach((bloque, k) => bloque.forEach((i) => (gris[i] = k % 2 === 1)));
  return gris;
}

// El número de la mesa de un bloque, en su recuadro oscuro del alto de sus
// `n` filas; sin mesa, el «NO» en rojo, también una sola vez. Y la raya.
// Lo que dice la mesa con sus sillas de un bloque de UNA mesa: cuántos se
// sientan aquí y cuántos sitios tiene. (Los «sin sitio propio» ni salen:
// filasAcomodadores.) Sin esa mesa en la lista de mesas, sus sitios son los
// de aquí.
function cuentaDeMesa(filas, numero, mesas) {
  const aqui = filas.flatMap((f) => (f.asientos || []).filter((mesa) => mesa === numero)).length;
  const capacidad = Number(mesas.find((m) => m.numero === numero)?.capacidad);
  return { aqui, sitios: Number.isFinite(capacidad) && capacidad > 0 ? capacidad : aqui };
}

// La mesa con sus sillas: una silla dorada por sitio alrededor de la mesa,
// clara, con «los de aquí / sitios» en medio.
function dibujarSillas(pdf, cx, cy, d, { aqui, sitios }) {
  const sillas = Math.max(0, Math.min(sitios, DIBUJO.sillasMax));
  const radioSillas = d / 2 - DIBUJO.silla;
  pdf.setFillColor(C.goldClaro);
  for (let i = 0; i < sillas; i++) {
    const angulo = (2 * Math.PI * i) / sillas - Math.PI / 2;
    pdf.circle(cx + radioSillas * Math.cos(angulo), cy + radioSillas * Math.sin(angulo), DIBUJO.silla, "F");
  }
  pdf.setFillColor(C.champanPastel);
  pdf.circle(cx, cy, d / 2 - 5, "F");
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(DIBUJO.letra);
  pdf.setTextColor(C.ink);
  pdf.text(`${aqui}/${sitios}`, cx, cy + DIBUJO.letra * 0.35, { align: "center" });
}

// El número de la mesa de un bloque, en su recuadro oscuro del alto de sus
// `n` filas, con la mesa y sus sillas al lado si hay `cuenta`; sin mesa, el
// «NO» en rojo, también una sola vez. Y la raya.
function dibujarMesaDeBloque(pdf, c, f, y, n, cuenta) {
  const alto = n * ALTO_FILA;
  const letra = n > 1 ? BLOQUE.letra : BLOQUE.letraUnaFila;
  const base = y + alto / 2 + letra * 0.35;
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(letra);
  if (!f.mesas.length) {
    pdf.setTextColor(C.peligro);
    pdf.text(SIN_MESA, c.centro, base, { align: "center" });
  } else {
    const x0 = c.x + BLOQUE.margen;
    pdf.setFillColor(C.ink);
    pdf.roundedRect(x0, y + MESA.aire, c.ancho - 2 * BLOQUE.margen, alto - 2 * MESA.aire, MESA.esquina, MESA.esquina, "F");
    pdf.setTextColor(C.blanco);
    if (cuenta) {
      pdf.text(String(f.mesas[0]), x0 + DIBUJO.numero, base, { align: "center" });
      dibujarSillas(pdf, x0 + DIBUJO.centro, y + alto / 2, Math.min(DIBUJO.diametro, alto - 8), cuenta);
    } else {
      pdf.text(recortar(pdf, f.mesas.join(", "), c.ancho - 2 * (BLOQUE.margen + MESA.lado)), c.centro, base, { align: "center" });
    }
  }
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(LETRA);
  pdf.setTextColor(C.ink);
  pdf.setDrawColor(C.ink);
  pdf.setLineWidth(BLOQUE.raya);
  pdf.line(MARGEN, y + alto, MARGEN + ANCHO_UTIL, y + alto);
}

// Lo que va junto en una hoja: por mesas, las familias de cada mesa (las
// filas seguidas con la misma primera mesa); por apellido, cada fila suelta.
// (Una familia repartida en dos mesas, aparte: su bloque dice las dos.)
function enBloques(filas, porMesas) {
  const bloques = [];
  const clave = (f) => f.mesas.join(", ");
  filas.forEach((f, i) => {
    const sigue = porMesas && i > 0 && clave(f) === clave(filas[i - 1]);
    if (sigue) bloques[bloques.length - 1].push(i);
    else bloques.push([i]);
  });
  return bloques;
}

// Cuántas filas ocupa un bloque: por mesas, una mesa lleva su dibujo y
// ocupa al menos dos (con una sola familia, la fila se agranda).
function conSillas(lista, bloque, porMesas) {
  return porMesas && lista[bloque[0]].mesas.length === 1;
}
function huecosDe(lista, bloque, porMesas) {
  return conSillas(lista, bloque, porMesas) ? Math.max(bloque.length, DIBUJO.filasMinimas) : bloque.length;
}

function dibujarLista(pdf, { principal, equipo }, iconos, { titulo, porMesas, mesas = [] }) {
  const cols = columnas(porMesas);
  const arriba = ARRIBA_TABLA + ALTO_FILA;
  const porPagina = Math.floor((PAGINA_ALTO - arriba - MARGEN) / ALTO_FILA);
  // La fila de la página en la que toca escribir.
  let hueco = 0;
  const nuevaPagina = () => {
    pdf.addPage();
    cabecera(pdf, cols, iconos, titulo);
    hueco = 0;
  };
  const colMesa = cols.find((c) => c.nombre === "mesa");
  const filas = (lista) => {
    const gris = grises(lista, porMesas);
    for (const bloque of enBloques(lista, porMesas)) {
      const huecos = huecosDe(lista, bloque, porMesas);
      if (hueco > 0 && hueco + huecos > porPagina) nuevaPagina();
      if (conSillas(lista, bloque, porMesas) && huecos <= porPagina - hueco) {
        // Una mesa: su fondo, sus familias centradas en su alto, y el
        // recuadro con el número y la mesa con sus sillas.
        const y = arriba + hueco * ALTO_FILA;
        const aire = ((huecos - bloque.length) * ALTO_FILA) / 2;
        const primera = lista[bloque[0]];
        fondos(pdf, cols, y, gris[bloque[0]], huecos * ALTO_FILA);
        bloque.forEach((i, j) => dibujarFila(pdf, cols, lista[i], y + aire + j * ALTO_FILA, false));
        dibujarMesaDeBloque(pdf, colMesa, primera, y, huecos, cuentaDeMesa(bloque.map((i) => lista[i]), primera.mesas[0], mesas));
        hueco += huecos;
        continue;
      }
      // Por tramos: el bloque entero, salvo uno más largo que una hoja
      // entera, que sigue en la otra. Primero el fondo del tramo, luego
      // sus filas y, por mesas, su número.
      let hechas = 0;
      while (hechas < bloque.length) {
        if (hueco === porPagina) nuevaPagina();
        const n = porMesas ? Math.min(bloque.length - hechas, porPagina - hueco) : 1;
        const y = arriba + hueco * ALTO_FILA;
        fondos(pdf, cols, y, gris[bloque[hechas]], n * ALTO_FILA);
        for (let j = 0; j < n; j++) dibujarFila(pdf, cols, lista[bloque[hechas + j]], y + j * ALTO_FILA, !porMesas);
        if (porMesas) dibujarMesaDeBloque(pdf, colMesa, lista[bloque[0]], y, n);
        hueco += n;
        hechas += n;
      }
    }
  };
  cabecera(pdf, cols, iconos, titulo);
  filas(principal);
  if (equipo.length) {
    // Una fila de aire antes, y el título con todas sus familias: si no cabe
    // entero, a la hoja siguiente (si ni así cabe, empieza en una nueva).
    const alto = Math.min(1 + enBloques(equipo, porMesas).reduce((t, b) => t + huecosDe(equipo, b, porMesas), 0), porPagina);
    if (hueco > 0 && hueco + 1 + alto > porPagina) nuevaPagina();
    else if (hueco > 0) hueco += 1;
    dibujarTituloEquipo(pdf, arriba + hueco * ALTO_FILA);
    hueco += 1;
    filas(equipo);
  }
}

// Devuelve cuántas familias salen: con 0 no se descarga nada.
// `orden`: ORDEN.MESAS (con las `mesas`, por su turno) u ORDEN.APELLIDO.
export async function descargarListaAcomodadores({ invitados, ordenFamiliares, colaboradores, mesas = [], orden = ORDEN.APELLIDO }) {
  const porMesas = orden === ORDEN.MESAS;
  const porApellido = filasAcomodadores(invitados, ordenFamiliares, colaboradores);
  const listas = porMesas
    ? { principal: ordenarPorMesas(porApellido.principal, mesas), equipo: ordenarPorMesas(porApellido.equipo, mesas) }
    : porApellido;
  const total = listas.principal.length + listas.equipo.length;
  if (total === 0) return 0;
  // jsPDF pesa: se carga solo al usarlo, como en el acuse.
  const { jsPDF } = await import("jspdf");
  const iconos = await iconosAcomodadores(C.ink);
  const pdf = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
  dibujarLista(pdf, listas, iconos, { titulo: tituloAcomodadores(orden), porMesas, mesas });
  descargarBlob(archivoAcomodadores(orden), pdf.output("blob"));
  return total;
}
