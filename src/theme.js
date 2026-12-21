import { coloresDe, leerApariencia, esPaginaPublica, esDeNoche } from "./lib/paletas.js"; // con «.js»: scripts/dibujar-mapa.mjs lo lee con Node a secas

// Paleta de colores y estilo base de los campos de texto — usado por
// prácticamente todos los componentes de la app. Vive en su propio módulo
// (en vez de en App.jsx) para que tanto App.jsx como los componentes bajo
// src/components/ puedan importarlo sin depender el uno del otro. Movido
// fuera de App.jsx en el reparto del 2026-08-08 (ver CLAUDE.md).

// La paleta de siempre: papel, verde y dorado. Lo impreso (invitación,
// tarjetas, sobres, listas en PDF, acuses) la usa SIEMPRE, aunque la
// pantalla se vea con otros colores: un papel no cambia según el
// dispositivo que lo genere. La pantalla pinta con C, aquí debajo.
export const CLASICA = Object.freeze({
  paper: "#EFE9DE",
  paperDark: "#E4DCC9",
  ink: "#1F3A2E",
  wax: "#8C2F39",
  gold: "#B08D57",
  // C.gold es demasiado apagado sobre fondos oscuros (los botones/paneles
  // de cristal del repaso visual de 2026-08-12, fondo verde tinta) --
  // este dorado más claro se lee mucho mejor ahí. C.gold se queda para
  // fondos claros (el uso original, mayoritario en la app).
  goldClaro: "#D9B778",
  // El champán de los marcos de foto (Aniversarios y el formulario del
  // colaborador). Vivía dentro de HuecoFoto.jsx, que es un componente:
  // ningún otro sitio podía usarlo sin copiarlo a mano. Subido a la
  // paleta el 2026-09-23, cuando el mapa lo necesitó.
  champan: "#E8D5AE",
  champanHondo: "#D6BE8F",
  // Dorado más claro que el de la ficha del colaborador, para que una
  // pastilla de dato (importe, zona) se despegue del fondo. Estaba
  // escrito a mano dentro del importe; al pedir el usuario una segunda
  // pastilla igual (la zona, 2026-09-24) habría que copiarlo, que es
  // justo como derivaron los rojos.
  champanClaro: "#F2DFAE",
  // El champán, muy pastel (él, v112.2: «un toque más cálido… el champán
  // muy suave de la paleta»): la fila alterna de la lista de alergias. Es
  // el champán al 35 % sobre blanco, en sólido: con transparencia dependería
  // del fondo de la ventana.
  champanPastel: "#F7F0E3",
  charcoal: "#2B2620",
  line: "#C9BFA9",
  // Rojo de aviso/peligro y su fondo suave a juego — centralizados el
  // 2026-08-24 (examen honesto del código, a petición del usuario):
  // antes cada sitio llevaba su propio "#B00020"/"#FBEAEC" copiado a
  // mano, y ya había una desviación real sin querer (VentanaMesas.jsx
  // usaba "#FBEAEA", un carácter distinto, visualmente idéntico) --
  // prueba de que copiar hexadecimales a mano deriva solo con el tiempo.
  peligro: "#B00020",
  avisoFondo: "#FBEAEC",
  // El reposo del latido de una ficha incompleta (.ficha-incompleta, en
  // index.css), un poco más rojo que avisoFondo.
  incompletaFondo: "#F9DADF",

  // ---- Subidos aquí en v62.7 (él: «aspecto más profesional»): estaban
  // escritos a mano en las pantallas, con el MISMO valor. ----
  blanco: "#FFFFFF",
  negro: "#000000",
  // El verde del final del degradado de los paneles oscuros (Portada,
  // Progreso, login, tablón) y el oliva del fondo de la Portada sin foto.
  verdeHondo: "#24402F",
  oliva: "#5C6B3F",
  // «Todo bien» y «cuidado», en suave: mesa con sitio o llena, balance
  // positivo o negativo, dinero recogido.
  okFondo: "#E3E9AE",
  cuidadoFondo: "#F0D3C8",
  // Un aviso que solo informa (el email cambiado de un colaborador).
  infoFondo: "#EAF2EC",
  // El fondo del total en el acuse de recibo.
  waxSuave: "#F0D9CE",
  // El icono de imagen sobre el champán de los marcos de foto.
  champanTinta: "#7A5C24",
  // El papel del plano de mesas.
  papelPlano: "#F7F4EA",
  // El control de llegadas abierto, en vivo.
  enVivo: "#7FC99A",
  // «Llegó» (v110.4, él: «necesito 3 colores»): verde llegó, dorado
  // (C.gold) aún sin saber, rojo (C.peligro) no llegó. Un verde que se lee
  // sobre el papel y con letra blanca encima; C.ink, de lejos, es negro.
  verdeBien: "#2E7D4F",
  // El verde de WhatsApp: es su marca, así se reconoce el botón.
  whatsapp: "#25D366",
  // El modo de calibrar la invitación: magenta, para que no se confunda
  // con nada de la plantilla.
  calibracion: "#C2006B",
  calibracionLinea: "#DC0078",
  calibracionFondo: "#FDECF3",

  // ---- Los que vivían escritos a mano en index.css (v132). ----
  // El verde más hondo del degradado de los botones y paneles oscuros
  // (.boton-verde-solido, .boton-flotante-imagen, .panel-flotante-cristal).
  verdeNoche: "#12201A",
  // El latido de una ficha incompleta: su punto más rojo, y el tono quieto
  // para quien pide menos movimiento.
  incompletaPico: "#F2B9C1",
  incompletaQuieta: "#F4C6CD",
  // El rojo más puro del borde de la onda del sello rojo: se lee donde el
  // de peligro se disolvería.
  peligroVivo: "#D60822",
  // El metal de las fichas (DORADO, abajo): sus cuatro tonos, del más
  // oscuro al de la luz. Aquí para que una paleta nueva los cambie.
  doradoBase: "#B8893F",
  doradoLuz: "#E6C77F",
  doradoMedio: "#D4AE5E",
  doradoHondo: "#A97D34",

  // ---- La piel 2D (v132.2): sus botones, que la 3D no usa. ----
  // El principal: el dorado, oscurecido hasta que la letra blanca se lea.
  accion: "#896F44",
  // El secundario: el verde, muy claro.
  suave: "#D7DCD9",
  // La letra del principal de la 2D: blanca de día, el fondo de noche.
  accionTexto: "#FFFFFF",

  // ---- Un color, un papel (v133, las paletas de noche): de día valen lo
  // mismo que el color del que salen; de noche, cada uno el suyo
  // (lib/paletas.js). ----
  // El fondo de las tarjetas, los campos y las filas (el blanco).
  tarjeta: "#FFFFFF",
  // El relleno de cabeceras, menús y botones llenos (el verde). C.ink queda
  // para las letras, los iconos y los contornos.
  relleno: "#1F3A2E",
  // La letra clara sobre el relleno (el papel). C.paper queda para el fondo.
  letraClara: "#EFE9DE",
  // La letra sobre el dorado y el champán (el verde).
  sobreDorado: "#1F3A2E",
});

// Los colores con los que se pinta la pantalla: los de la paleta que este
// dispositivo eligió en Mi cuenta → Apariencia (lib/paletas.js), leídos al
// cargarse este archivo. Lo que ven los invitados y la tele, siempre los de
// siempre, y en 3D. Cambiar de paleta o de piel recarga la página
// (ModalApariencia).
function aparienciaDeEsteDispositivo() {
  try {
    if (esPaginaPublica(globalThis.location?.search)) return null;
    return leerApariencia();
  } catch (_) {
    return null;
  }
}
const APARIENCIA = aparienciaDeEsteDispositivo();
export const C = { ...(APARIENCIA ? coloresDe(APARIENCIA, CLASICA).colores : CLASICA) };

// «3d» o «2d»: la piel de este dispositivo (lib/paletas.js).
export const PIEL = APARIENCIA?.piel === "2d" ? "2d" : "3d";

// En la piel 2D, el menú con las filas blancas en vez de las del color
// principal (MenuFlotante).
export const MENU_CLARO = PIEL === "2d" && APARIENCIA?.menu === "claro";

// Una paleta de noche: fondo oscuro y letra clara (lib/paletas.js).
export const NOCHE = APARIENCIA ? esDeNoche(APARIENCIA) : false;

// Los redondeos de cada piel (R, abajo, toma los de la de este dispositivo).
// La caja: botones, campos, pastillas. La tarjeta: ventanas y tarjetas
// blancas (`rounded-lg`). La 2D, más redondas, como el boceto E.
export const RADIOS = Object.freeze({
  "3d": Object.freeze({ caja: 4, tarjeta: 8 }),
  "2d": Object.freeze({ caja: 10, tarjeta: 18 }),
});

// Un color de la paleta, transparente: conAlfa(C.ink, 0.07) es el verde de
// la app al 7 %. Así un tono translúcido sigue saliendo de la paleta.
export function conAlfa(hex, alfa) {
  return `rgba(${canales(hex)}, ${alfa})`;
}

// «#1F3A2E» → «31, 58, 46».
function canales(hex) {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
}

// index.css no puede leer este archivo: cada color de C le llega como
// variable de la página, con su nombre en minúsculas y guiones (C.goldClaro
// → var(--c-gold-claro)), y con «-rgb» los tres números, para los
// translúcidos: rgba(var(--c-ink-rgb), 0.14).
export function variablesCss(c = C) {
  const v = {};
  for (const [clave, hex] of Object.entries(c)) {
    const nombre = `--c-${clave.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`;
    v[nombre] = hex;
    v[`${nombre}-rgb`] = canales(hex);
  }
  return v;
}

// `documento`: el de la pestaña o el de una ventana aparte (usePopupWindow),
// que copia la hoja de estilos pero no estas variables.
// También la piel: la clase «piel-2d» (las reglas planas de index.css) y los
// redondeos de las clases de Tailwind (`rounded`, `rounded-lg`), que
// tailwind.config.js lee de --r-caja y --r-tarjeta.
export function ponerColoresEnLaPagina(documento = globalThis.document, c = C, piel = PIEL, noche = NOCHE) {
  if (!documento) return;
  const raiz = documento.documentElement.style;
  // De noche, también lo que dibuja el sistema (listas desplegables,
  // calendarios, barras de desplazamiento); y la clase «noche», para que lo
  // impreso desde el navegador salga claro (index.css).
  raiz.setProperty("color-scheme", noche ? "dark" : "light only");
  documento.documentElement.classList.toggle("noche", noche);
  for (const [nombre, valor] of Object.entries(variablesCss(c))) raiz.setProperty(nombre, valor);
  const radios = RADIOS[piel] || RADIOS["3d"];
  raiz.setProperty("--r-caja", `${radios.caja}px`);
  raiz.setProperty("--r-tarjeta", `${radios.tarjeta}px`);
  documento.documentElement.classList.toggle("piel-2d", piel === "2d");
  // La barra del sistema del móvil, del color principal (index.html trae el de siempre).
  documento.querySelector('meta[name="theme-color"]')?.setAttribute("content", c.relleno);
}

// Al cargarse este archivo, antes de pintar nada: lo importa todo lo que
// pinta, así que la hoja de estilos nunca se queda sin sus colores.
ponerColoresEnLaPagina();

// El dedo: lo mínimo para acertarle con él (44, como piden Apple y Google).
export const DEDO = 44;

// El círculo de los iconos de los menús en la piel 2D (v132.3, el estilo E
// de los bocetos): cabe en una fila de menú sin hacerla más alta ni ancha.
export const CIRCULO_ICONO = { lado: 28, icono: 16 };

// Lo que un panel o una ventana flotante deja libre hasta el borde de la
// pantalla: al moverlo o agrandarlo nunca se sale (MenuFlotante, VentanaFlotante).
export const MARGEN_PANTALLA = 12;

// El velo detrás de lo que se abre encima (él, v63.5): una ventana que hay
// que atender o un menú desplegado. El marfil de la app, translúcido y
// esmerilado: aclara el fondo en vez de oscurecerlo. Un poco menos blanco
// desde v95.9 (él: «en todos los difuminados, un poquito más suave, no tan
// blanco»): era 0,55.
export const VELO = {
  background: conAlfa(C.paper, 0.42),
  backdropFilter: "blur(6px)",
  WebkitBackdropFilter: "blur(6px)",
};

// El degradado verde de los paneles oscuros, escrito igual en cuatro sitios.
// En la piel 2D, liso.
export const FONDO_VERDE = PIEL === "2d" ? C.relleno : `linear-gradient(180deg, ${C.relleno} 0%, ${C.verdeHondo} 100%)`;

// Los fondos de lo que se imprime en una hoja en blanco (la lista para
// acomodadores): filas y columnas alternas, flojos para no gastar tinta.
// En champán desde la v112.3 (él: el mismo toque cálido que la lista de
// alergias): la fila alterna es el mismo champán pastel; la columna del
// medio, un poco menos (18 %) y, en la fila alterna, un poco más (50 %).
// En blanco y negro salen como grises muy claros.
export const IMPRESION = {
  fila: CLASICA.champanPastel,
  columna: "#FBF7F0",
  columnaEnFila: "#F4EAD7",
};

// El número de una mesa en su círculo dorado (C.goldClaro con canto C.gold
// y la cifra en C.ink): el de la tarjeta QR de la mesa, en puntos (él,
// v99.4), y, a escala, el de la llamada a las mesas en la pantalla (v114,
// él: «ponle el círculo dorado número verde de la tarjeta QR de la mesa»).
export const CIRCULO_MESA = { radio: 56, canto: 3, letra: 72 };

// ---------- La escala del acabado (2026-09-20) ----------
//
// El usuario, después de la v37.13: "la app debe tener un aspecto más
// refinado en sus acabados, mismo aspecto general y estandarizado".
//
// Al medirlo salió que el estilo estaba bien elegido, pero los VALORES
// se habían escrito uno a uno y habían derivado: 13 tamaños de letra
// distintos (8, 10, 11, 12, 13, 14, 15, 17, 18, 20, 22, 26), 5
// redondeos de esquina, 9 opacidades para el texto secundario y 8
// sombras a mano. Ninguno se ve mal por separado; sumados son lo que
// hace que algo parezca "casi terminado" en vez de terminado. Es el
// mismo problema que ya había pasado con los rojos copiados a mano
// (ver C.peligro, arriba).
//
// Desde aquí NO se escribe un número suelto: se elige de estas tablas.
// Si hace falta un valor que no está, la pregunta correcta es si de
// verdad hace falta -- y si lo hace, se añade AQUÍ, no en el sitio.

// Tamaños de letra. Cinco de texto y uno aparte para las cifras
// grandes de los paneles de resumen.
export const T = {
  micro: 10, // marcas dentro de miniaturas y fichas de mesa
  pequeno: 12, // texto secundario, etiquetas
  normal: 14, // el cuerpo de la app
  destacado: 18, // el dato que manda en una tarjeta
  titulo: 22, // títulos de ventana, números de mesa
  cifra: 26, // solo los totales grandes del resumen
  gigante: 44, // los días que faltan, en el tablón: lo primero que se ve
};

// Redondeos. Tres: la caja, la tarjeta (los dos, según la piel: RADIOS,
// arriba) y redondo del todo.
export const R = {
  caja: RADIOS[PIEL].caja,
  tarjeta: RADIOS[PIEL].tarjeta,
  redondo: 9999,
};

// Sombras. Tres, y el relieve de lo que se pulsa vive aparte, en
// .boton-3d de index.css.
export const S = {
  sutil: "0 1px 2px rgba(31, 25, 15, 0.18)",
  flotante: "0 8px 30px rgba(0, 0, 0, 0.12)",
  // La misma, para paneles de fondo oscuro (Música, Portada).
  flotanteOscura: "0 8px 30px rgba(0, 0, 0, 0.35)",
};

// Cuánto se apaga lo que no es el protagonista. Dos tonos para el
// texto secundario, uno para lo que está desactivado o no aplica, y uno
// para líneas y separadores (que no son texto).
export const OP = {
  secundario: 0.7,
  tenue: 0.5,
  apagado: 0.35, // botón deshabilitado, icono que no aplica
  linea: 0.3,
};

// El dorado metálico de las fichas: el formulario del colaborador y las
// miniaturas de Aniversarios. El fondo, el relieve y la versión con
// sombra estaban escritos a mano en los DOS sitios, idénticos.
// En la piel 2D, el metal liso, sin relieve; y el brillo, sin el relieve de
// dentro y del dorado claro del acento (la letra clara de la 2D es casi blanca).
const PLANA = PIEL === "2d";
export const DORADO = {
  fondo: PLANA ? C.doradoMedio : `linear-gradient(135deg, ${C.doradoBase} 0%, ${C.doradoLuz} 38%, ${C.doradoMedio} 62%, ${C.doradoHondo} 100%)`,
  relieve: PLANA ? "none" : "inset 0 1px 0 rgba(255,244,214,0.55), inset 0 -1px 0 rgba(90,62,20,0.35)",
  relieveFlotante: PLANA
    ? "none"
    : "inset 0 1px 0 rgba(255,244,214,0.55), inset 0 -1px 0 rgba(90,62,20,0.35), 0 2px 6px rgba(0,0,0,0.35)",
  // Lo que tiene que destacar siempre en el menú (él, v97.1: «Día del
  // evento», opción B del boceto): un brillo dorado alrededor, con el
  // mismo relieve de dentro que las demás filas (.boton-flotante-imagen).
  brillo: PLANA
    ? `0 0 12px 3px ${conAlfa(C.doradoLuz, 0.75)}`
    : `0 0 12px 3px ${conAlfa(C.goldClaro, 0.75)}, inset 0 1px 0 rgba(255,255,255,0.3), inset 0 -2px 3px rgba(0,0,0,0.35)`,
  // Su marco: más grueso que el contorno tenue de las demás filas.
  marcoRealce: `3px solid ${PLANA ? C.doradoLuz : C.goldClaro}`,
};

export const inputStyle = {
  background: C.tarjeta,
  border: `1px solid ${C.line}`,
  borderRadius: R.caja,
  padding: "6px 9px",
  color: C.charcoal,
  fontFamily: "'Inter', sans-serif",
  fontSize: T.normal,
};

// El desplegable de filtro debajo del título de cada columna, sobre el verde
// de la cabecera (Lista de invitados, Aniversarios): una sola definición.
export const filtroColumnaStyle = {
  ...inputStyle,
  border: "none",
  background: "transparent",
  color: C.goldClaro,
  fontFamily: "'IBM Plex Mono', monospace",
  padding: "2px 4px",
  fontSize: T.pequeno,
  width: "100%",
  minWidth: 0,
  boxSizing: "border-box",
};
