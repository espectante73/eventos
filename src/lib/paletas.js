// Los colores que elige cada dispositivo en Mi cuenta → Apariencia (v132.1),
// y cómo salen de ellos todos los de la pantalla.
//
// Una paleta son cuatro colores: el fondo, el principal (títulos, botones y
// menús: el papel del verde de siempre), el acento (los detalles: el papel
// del dorado) y el texto. De esos cuatro se sacan los demás —el fondo más
// hondo, las líneas, el champán de los marcos, el verde del degradado—, así
// que una paleta nueva no se escribe color a color.
//
// Sin importar nada a propósito: theme.js lo lee al cargarse, antes que
// cualquier otro archivo, y de aquí sale C. Por eso cambiar de paleta es
// guardar y recargar la página: todo lo que copia un color al cargarse
// sale ya con el nuevo.
//
// Solo de día por ahora: en la app de hoy el verde es a la vez letra y
// relleno de botones; una paleta de noche necesita separar esos dos papeles.
//
// La piel (v132.2, él: «diferenciar pieles 2D y 3D»): la 3D, con relieve,
// la de siempre; la 2D, plana, con las esquinas más redondas y el acento
// solo en el botón principal. Una opción más, no una excepción a la norma.

export const CLAVE_APARIENCIA = "apariencia";

export const PALETAS = [
  // La de siempre: tal cual CLASICA, sin derivar nada.
  { id: "siempre", nombre: "Siempre" },
  { id: "salvia", nombre: "Salvia", fondo: "#EEF1EC", principal: "#2F4538", acento: "#A84A27", texto: "#1F2A24" },
  { id: "arena", nombre: "Arena", fondo: "#F3EFE6", principal: "#3D4A22", acento: "#9A6B2F", texto: "#2A261F" },
  { id: "niebla", nombre: "Niebla", fondo: "#ECF0F4", principal: "#2C3F55", acento: "#B84A35", texto: "#1D2733" },
  { id: "lavanda", nombre: "Lavanda", fondo: "#F1EFF5", principal: "#4A2F52", acento: "#8A5A9E", texto: "#241F2C" },
  { id: "rosa", nombre: "Rosa", fondo: "#F6EFEC", principal: "#244A3F", acento: "#B0574C", texto: "#2A2224" },
];

// «papel»: el de siempre, con sus renglones. «liso»: sin ellos. «imagen»:
// una foto del dispositivo, con un velo del fondo encima (lib/fondoApariencia.js).
export const TIPOS_FONDO = ["papel", "liso", "imagen"];

export const PIELES = ["3d", "2d"];

// El menú de la piel 2D (v132.3, él: «poder elegir en la configuración»):
// filas oscuras, del color principal, o claras, blancas como el boceto E.
// En la 3D no cuenta: su menú es siempre el de relieve.
export const MENUS = ["oscuro", "claro"];

export const APARIENCIA_DE_SIEMPRE = Object.freeze({ paleta: "siempre", principal: null, fondo: null, tipoFondo: "papel", piel: "3d", menu: "oscuro" });

const HEX = /^#[0-9A-Fa-f]{6}$/;

// Lo guardado, comprobado: un valor raro (de otra versión, a mano) vuelve
// a lo de siempre en vez de romper la pantalla.
export function leerApariencia(almacen = globalThis.localStorage) {
  let guardada = null;
  try {
    guardada = JSON.parse(almacen?.getItem(CLAVE_APARIENCIA) || "null");
  } catch (_) {
    guardada = null;
  }
  if (!guardada || typeof guardada !== "object") return { ...APARIENCIA_DE_SIEMPRE };
  return {
    paleta: PALETAS.some((p) => p.id === guardada.paleta) ? guardada.paleta : "siempre",
    principal: HEX.test(guardada.principal || "") ? guardada.principal.toUpperCase() : null,
    fondo: HEX.test(guardada.fondo || "") ? guardada.fondo.toUpperCase() : null,
    tipoFondo: TIPOS_FONDO.includes(guardada.tipoFondo) ? guardada.tipoFondo : "papel",
    piel: PIELES.includes(guardada.piel) ? guardada.piel : "3d",
    menu: MENUS.includes(guardada.menu) ? guardada.menu : "oscuro",
  };
}

export function guardarApariencia(apariencia, almacen = globalThis.localStorage) {
  try {
    almacen.setItem(CLAVE_APARIENCIA, JSON.stringify(apariencia));
    return true;
  } catch (_) {
    return false;
  }
}

export function esDeSiempre(a) {
  return a.paleta === "siempre" && !a.principal && !a.fondo && a.tipoFondo === "papel" && (a.piel || "3d") === "3d";
}

// Lo que ven los invitados y lo que sale en la tele va siempre con los
// colores de siempre: el tablón, la vista del DJ, la pantalla y la página de
// Multimedia (que además tiene sus propias paletas, lib/temasMusica.js).
export function esPaginaPublica(busqueda = "") {
  return /[?&](tablon|dj|pantalla|musica)=/.test(busqueda);
}

// ---------- Cuentas de color ----------

function rgb(hex) {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
}

function aHex(c) {
  return `#${c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

// `t` de 0 (a) a 1 (b).
export function mezcla(a, b, t) {
  const x = rgb(a);
  const y = rgb(b);
  return aHex(x.map((v, i) => v * (1 - t) + y[i] * t));
}

function luz(hex) {
  const [r, g, b] = rgb(hex).map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// El contraste de las pautas de accesibilidad: 4,5 para leer letra normal.
export function contraste(a, b) {
  const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

// Acerca `color` a `hacia` hasta que se lea sobre `sobre`.
function hastaQueSeLea(color, sobre, hacia, minimo = 4.5) {
  let v = color;
  for (let n = 0; n < 40 && contraste(v, sobre) < minimo; n++) v = mezcla(v, hacia, 0.06);
  return v;
}

// ---------- De cuatro colores, todos ----------

const BLANCO = "#FFFFFF";
const NEGRO = "#000000";

// Lo que se apaga el texto secundario (OP.secundario de theme.js, que lo
// comprueba): también ese tiene que leerse sobre el fondo elegido.
export const TEXTO_SECUNDARIO = 0.7;

// Un fondo elegido a mano, aclarado hasta que se lea el texto y también el
// secundario (él, v132.2: con un naranja fuerte, lo gris casi no se leía).
function fondoQueSeLea(fondo, texto) {
  let v = fondo;
  for (let n = 0; n < 40 && (contraste(v, texto) < 7 || contraste(mezcla(v, texto, TEXTO_SECUNDARIO), v) < 4.5); n++) v = mezcla(v, BLANCO, 0.06);
  return v;
}

function delFondo(fondo, texto) {
  return {
    paper: fondo,
    paperDark: mezcla(fondo, texto, 0.065),
    papelPlano: mezcla(fondo, BLANCO, 0.45),
    line: mezcla(fondo, texto, 0.2),
    charcoal: texto,
  };
}

function delPrincipal(principal) {
  return {
    ink: principal,
    verdeHondo: mezcla(principal, BLANCO, 0.04),
    verdeNoche: mezcla(principal, NEGRO, 0.42),
    oliva: mezcla(principal, BLANCO, 0.22),
    // El relleno del botón secundario en la piel 2D.
    suave: mezcla(principal, BLANCO, 0.82),
  };
}

function delAcento(acento, principal) {
  return {
    gold: acento,
    // La letra dorada sobre los botones y menús: clara, y que se lea con
    // holgura sobre el tono más claro de su degradado (el de siempre, 5,9).
    goldClaro: hastaQueSeLea(mezcla(acento, BLANCO, 0.42), delPrincipal(principal).verdeHondo, BLANCO, 5),
    // El botón principal de la piel 2D, con letra blanca encima.
    accion: hastaQueSeLea(acento, BLANCO, NEGRO),
    champan: mezcla(acento, BLANCO, 0.62),
    champanHondo: mezcla(acento, BLANCO, 0.42),
    champanClaro: mezcla(acento, BLANCO, 0.7),
    champanPastel: mezcla(acento, BLANCO, 0.88),
    champanTinta: mezcla(acento, NEGRO, 0.32),
    // El metal de las fichas (DORADO, en theme.js).
    doradoBase: acento,
    doradoLuz: mezcla(acento, BLANCO, 0.5),
    doradoMedio: mezcla(acento, BLANCO, 0.25),
    doradoHondo: mezcla(acento, NEGRO, 0.1),
  };
}

// En la piel 2D, la letra sobre lo oscuro (menús, cabeceras) es casi blanca,
// con un punto del acento: el acento queda para el botón principal.
function conPiel(colores, piel) {
  if (piel !== "2d") return colores;
  return { ...colores, goldClaro: hastaQueSeLea(mezcla(colores.gold, BLANCO, 0.85), colores.verdeHondo, BLANCO, 7) };
}

// `base`: CLASICA. Devuelve los colores de la pantalla y qué se ha tenido que
// tocar de lo elegido a mano para que se lea («se ha oscurecido un poco»).
export function coloresDe(apariencia, base) {
  const paleta = PALETAS.find((p) => p.id === apariencia.paleta) || PALETAS[0];
  const deSiempre = paleta.id === "siempre";
  const pedido = {
    fondo: apariencia.fondo || (deSiempre ? base.paper : paleta.fondo),
    principal: apariencia.principal || (deSiempre ? base.ink : paleta.principal),
    acento: deSiempre ? base.gold : paleta.acento,
    texto: deSiempre ? base.charcoal : paleta.texto,
  };
  // El fondo, claro siempre (las de noche, más adelante): que el texto se
  // lea muy bien; luego el principal, que se lea sobre ese fondo.
  const fondo = fondoQueSeLea(pedido.fondo, pedido.texto);
  const principal = hastaQueSeLea(pedido.principal, fondo, NEGRO);
  const ajustes = {
    fondo: Boolean(apariencia.fondo) && fondo !== pedido.fondo,
    principal: Boolean(apariencia.principal) && principal !== pedido.principal,
  };

  if (deSiempre) {
    // Sin nada elegido a mano, la de siempre exacta. Con algo, solo cambia
    // lo que sale de eso; el dorado, únicamente si dejara de leerse.
    const colores = { ...base };
    if (apariencia.fondo) Object.assign(colores, delFondo(fondo, base.charcoal));
    if (apariencia.principal || principal !== base.ink) {
      Object.assign(colores, delPrincipal(principal));
      colores.goldClaro = hastaQueSeLea(base.goldClaro, principal, BLANCO);
    }
    return { colores: conPiel(colores, apariencia.piel), ajustes };
  }
  const acento = hastaQueSeLea(pedido.acento, fondo, NEGRO, 3);
  return {
    colores: conPiel({ ...base, ...delFondo(fondo, pedido.texto), ...delPrincipal(principal), ...delAcento(acento, principal) }, apariencia.piel),
    ajustes,
  };
}
