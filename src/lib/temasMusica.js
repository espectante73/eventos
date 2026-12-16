// Acabados de "Música del evento" (2026-09-01, a petición del usuario:
// "que yo pueda tocar un botón y elegir tres o cuatro opciones").
//
// ⚠️ Cada tema es una PALETA COMPLETA, no solo un color de fondo. Es
// obligatorio que sea así: sobre un fondo champán claro, el texto crema
// y el latón del tema verde serían ilegibles. Cambiar solo el fondo
// habría roto la pantalla en cuanto se eligiera un acabado claro.
//
// Todos mantienen el espíritu de la fiesta (verde/dorado/marfil) y el
// mismo lenguaje metálico de la v20.15: superficie curva, bisel arriba
// y abajo, y zonas hundidas para los visores.
//
// - `claro: true` avisa a la ventana de que está sobre fondo claro, para
//   invertir los brillos del bisel (sobre metal claro, el filo de luz
//   casi no se ve y manda la sombra).
// Cada tema trae sus propios `panel`/`panelVivo`/`bordePanel` en vez de
// un velo genérico calculado sobre el fondo (como en la v20.16): con un
// velo blanco al 5%, un panel sobre champán y el propio champán eran
// casi el mismo color y no se veía dónde empezaba un mando -- el
// usuario lo pidió expresamente ("más contraste entre el fondo y los
// botones", 2026-09-01). Ahora el panel se aleja del fondo a propósito:
// en los temas oscuros aclara, en los claros blanquea, y siempre lleva
// un borde propio que dibuja el canto de la pieza.
export const TEMAS_MUSICA = {
  anodizado: {
    nombre: "Verde anodizado",
    fondo: "linear-gradient(178deg, #24402F 0%, #16291E 40%, #080F0B 100%)",
    panel: "rgba(255, 255, 255, 0.10)",
    panelVivo: "rgba(255, 255, 255, 0.19)",
    bordePanel: "rgba(217, 183, 120, 0.30)",
    texto: "#F2EDE3",
    tenue: "rgba(242, 237, 227, 0.58)",
    oro: "#D9B778",
    oroRelleno: "linear-gradient(180deg, #F0DDA9 0%, #D9B778 42%, #A87F4A 100%)",
    mando: "radial-gradient(circle at 34% 26%, #F7E9C4 0%, #E2C489 34%, #C29A5E 68%, #96703E 100%)",
    oscuro: "#12201A",
    linea: "rgba(217, 183, 120, 0.26)",
    claro: false,
  },
  champan: {
    nombre: "Champán",
    // El fondo baja un punto respecto a la v20.16 (llegaba casi a
    // blanco) justo para dejarle sitio a los paneles, que ahora son los
    // que van casi blancos.
    fondo: "linear-gradient(178deg, #E8D5AE 0%, #D6BE8F 45%, #B2986B 100%)",
    panel: "rgba(255, 253, 246, 0.80)",
    panelVivo: "rgba(255, 255, 255, 0.96)",
    bordePanel: "rgba(120, 92, 40, 0.34)",
    texto: "#2E2618",
    tenue: "rgba(46, 38, 24, 0.62)",
    oro: "#7A5C24",
    oroRelleno: "linear-gradient(180deg, #FFF6DF 0%, #E8CE94 45%, #B08D57 100%)",
    mando: "radial-gradient(circle at 34% 26%, #FFFBEE 0%, #F0DDA9 34%, #D9B778 68%, #A07C42 100%)",
    oscuro: "#3A2F1C",
    linea: "rgba(120, 92, 40, 0.34)",
    claro: true,
  },
  grafito: {
    nombre: "Grafito",
    fondo: "linear-gradient(178deg, #34383B 0%, #202325 42%, #0D0F10 100%)",
    panel: "rgba(255, 255, 255, 0.11)",
    panelVivo: "rgba(255, 255, 255, 0.20)",
    bordePanel: "rgba(217, 183, 120, 0.28)",
    texto: "#EDEDEA",
    tenue: "rgba(237, 237, 234, 0.56)",
    oro: "#D9B778",
    oroRelleno: "linear-gradient(180deg, #F0DDA9 0%, #D9B778 42%, #A87F4A 100%)",
    mando: "radial-gradient(circle at 34% 26%, #F7E9C4 0%, #E2C489 34%, #C29A5E 68%, #96703E 100%)",
    oscuro: "#131516",
    linea: "rgba(217, 183, 120, 0.24)",
    claro: false,
  },
  marfil: {
    nombre: "Marfil",
    fondo: "linear-gradient(178deg, #E6E0D2 0%, #D6CDB9 45%, #B9AE96 100%)",
    panel: "rgba(255, 255, 252, 0.82)",
    panelVivo: "rgba(255, 255, 255, 0.96)",
    bordePanel: "rgba(52, 62, 54, 0.30)",
    texto: "#232C26",
    tenue: "rgba(35, 44, 38, 0.62)",
    oro: "#6E5828",
    oroRelleno: "linear-gradient(180deg, #FFFDF7 0%, #E4D9C2 45%, #A8987A 100%)",
    mando: "radial-gradient(circle at 34% 26%, #FFFFFF 0%, #F0E7D4 34%, #CBB994 68%, #94825F 100%)",
    oscuro: "#232C26",
    linea: "rgba(52, 62, 54, 0.30)",
    claro: true,
  },
};

export const TEMA_POR_DEFECTO = "anodizado";

// Lo encendido del mando, en rojo, con cualquier acabado (v119): el
// silencio, el micrófono abierto, la parte que se ve y, desde la v120.1,
// «PANTALLA ABIERTA». Una sola pieza: VentanaMusicaEvento y PanelVideo.
export const ENCENDIDO_ROJO = { background: "linear-gradient(180deg, #A63B45, #7E2630)", border: "1px solid rgba(255,255,255,0.22)" };
export const LETRA_SOBRE_ROJO = "#F2EDE3";
// La letra de lo NO elegido sobre una tecla oscura: clara, no apagada (él,
// v125.3). Lo elegido se distingue por la tecla y su filo dorado.
export const LETRA_CLARA_SOBRE_OSCURO = "rgba(246, 238, 220, 0.9)";
// Sobre fondo oscuro, letra clara; SIEMPRE (él, v125.4: «aquí el fondo
// oscuro no pone la letra clara»). Lo elegido se rellena del oro del tema:
// en los claros (Champán, Marfil) ese oro es oscuro y pide letra clara; en
// los oscuros es claro y pide la del chasis. Se mira el propio oro, no si
// el tema es claro: con una foto de fondo, eso lo decide la foto.
export const LETRA_CLARA = "#FFFDF6";
const luzDe = (hex) => {
  const n = parseInt(String(hex).replace("#", ""), 16);
  return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
};
export const letraSobreOro = (P) => (luzDe(P.oro) < 0.5 ? LETRA_CLARA : P.oscuro);

// La TECLA del mando, la que sobresale (v20.15): sobre chasis claro se ve
// porque es MÁS blanca que el fondo y lleva su canto marcado; sobre metal
// oscuro, porque es más clara. Una sola pieza: el mando
// (VentanaMusicaEvento) y el recuadro invertido de Programación.
export function teclaDeChasis(claro, activa, { oro, borde } = {}) {
  return claro
    ? {
        background: activa
          ? "linear-gradient(180deg, #FFFFFF 0%, #F6F1E6 48%, #D8CDB6 100%)"
          : "linear-gradient(180deg, #FDFBF6 0%, #EDE7DA 48%, #CFC5AE 100%)",
        boxShadow: activa
          ? "inset 0 1px 0 rgba(255,255,255,1), inset 0 -2px 4px rgba(90,74,44,0.28), 0 6px 14px rgba(70,58,36,0.30)"
          : "inset 0 1px 0 rgba(255,255,255,0.95), inset 0 -2px 3px rgba(90,74,44,0.2), 0 4px 10px rgba(70,58,36,0.22)",
        border: `1px solid ${activa ? oro : borde || "rgba(120, 92, 40, 0.34)"}`,
      }
    : {
        background: activa
          ? "linear-gradient(180deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.17) 45%, rgba(0,0,0,0.14) 100%)"
          : "linear-gradient(180deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.09) 45%, rgba(0,0,0,0.18) 100%)",
        boxShadow: activa
          ? "inset 0 1px 0 rgba(255,255,255,0.55), inset 0 -2px 3px rgba(0,0,0,0.42), 0 6px 16px rgba(0,0,0,0.5)"
          : "inset 0 1px 0 rgba(255,255,255,0.34), inset 0 -2px 3px rgba(0,0,0,0.36), 0 4px 12px rgba(0,0,0,0.4)",
        border: `1px solid ${activa ? oro : borde || "rgba(255,255,255,0.14)"}`,
      };
}

// Lo elegido, en COLOR INVERTIDO de la Apariencia puesta (v125.2, él: «color
// invertido de la apariencia seleccionada»; boceto 3): el color de la letra
// pasa a fondo y el del chasis a letra. Dentro, las teclas de la familia
// contraria: sobre un tema claro, el recuadro es oscuro, y al revés.
export function invertido(P) {
  const claro = !!P.claro;
  const oro = claro ? "#D9B778" : "#7A5C24";
  // Sobre lo oscuro, la letra clara de verdad (él: «no se aclaran las letras
  // si el fondo es oscuro»): los rótulos y lo no elegido se tienen que leer.
  const tenue = claro ? "rgba(246, 238, 220, 0.8)" : "rgba(20, 22, 20, 0.68)";
  const apagada = claro ? LETRA_CLARA_SOBRE_OSCURO : "rgba(20, 22, 20, 0.8)";
  return {
    fondo: P.texto,
    letra: claro ? LETRA_CLARA : P.oscuro,
    oro,
    tenue,
    // La opción elegida, del color del tema (clara sobre lo oscuro, oscura
    // sobre lo claro); las demás, teclas de la familia contraria.
    tecla: (activa) =>
      claro
        ? teclaDeChasis(activa, activa, { oro })
        : activa
          ? { background: P.oscuro, border: `1px solid ${P.oscuro}`, boxShadow: "0 4px 10px rgba(0,0,0,0.35)" }
          : teclaDeChasis(true, false),
    letraTecla: (activa) => (activa ? P.texto : apagada),
  };
}

// Si una pantalla suena o no (v125.2, él: «si tiene audio o no, mejor con
// icono rojo verde con check»), con cualquier acabado. El altavoz sobre lo
// invertido, un verde más vivo: el de la pastilla se apaga sobre lo oscuro.
export const CON_SONIDO = "#2F8A4C";
export const SIN_SONIDO = "#B3261E";
export const ALTAVOZ_VIVO = "#3FB560";
// El altavoz tachado sobre tecla oscura: un rojo más vivo, por lo mismo.
export const SIN_SONIDO_VIVO = "#F0625A";
// Sin conexión (v126): el icono de la cabecera y la tarjeta «Ahora».
export const rojoConexion = (P) => (P.claro ? "#B3303E" : "#E88C97");

// Los grupos del mando (v129, él: «tener los botones aislados en grupos»;
// su boceto B, «cajas y sonido a mano»): cada uno, una caja con su color, su
// icono y su nombre. El dorado queda solo para lo encendido; el rojo, para
// lo abierto y los errores; el verde vivo, para lo que suena.
export const COLOR_GRUPO = { tiempos: "#5C6B3F", sorpresas: "#96552B", piloto: "#5A6064", sonido: "#2C6079" };
const conVelo = (hex, opacidad) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${opacidad})`;
};
// `franja` y `letra`: las de su rótulo; `fondo`, el de dentro, teñido. Sin
// color propio («Ahora»), lo invertido de la Apariencia puesta. Con una foto
// de fondo, el tinte va sobre el material del panel: solo, no se leería.
export function acabadoGrupo(P, grupo) {
  const color = COLOR_GRUPO[grupo];
  const sombra = P.claro ? "0 6px 16px rgba(70,58,36,0.2)" : "0 8px 20px rgba(0,0,0,0.35)";
  if (!color) {
    const { fondo: franja, letra } = invertido(P);
    return { franja, letra, fondo: P.panel, sombra };
  }
  const tinte = conVelo(color, P.claro ? 0.2 : 0.3);
  return { franja: color, letra: LETRA_CLARA, fondo: P.conFoto ? `linear-gradient(${tinte}, ${tinte}), ${P.panel}` : tinte, sombra };
}
// El fondo de la barra de «Sonido», fija abajo: opaco, con cualquier acabado.
export const fondoBarraSonido = (P) => (P.claro ? "#CBD3D0" : "#16303A");

// Se probó un quinto acabado, "Acero pulido", dibujado con CSS
// (microlíneas verticales + degradado). Retirado el 2026-09-01: de
// cerca no parecía acero, solo rayas verticales. Un metal convincente
// necesita una FOTO de metal, no un degradado -- y para eso ya está la
// imagen de fondo propia. No volver a intentarlo con CSS.

// Distribución de los paneles en la ventana. "vertical" = todo en una
// columna; "horizontal" = en dos, cuando caben (el iPad y el ordenador; el
// móvil, siempre en una).
//
// Los que se pueden mover (v117, él: «que yo pueda mover los paneles,
// ponerlo en vertical, ponerlo en horizontal»); desde la v129, caja a caja.
// Las tarjetas que salen solo al usarse (Marcador, Acomodación, la barra de
// avance) van dentro de «Ahora»: si fueran paneles sueltos, no se podrían
// colocar hasta verlas. El «Sonido» no se mueve: va fijo abajo.
export const PANELES = ["ahora", "tiempos", "sorpresas", "piloto", "pista", "archivos"];
export const ASPECTO_POR_DEFECTO = {
  tema: TEMA_POR_DEFECTO,
  // ¿Está puesta la imagen de fondo propia? Es una opción MÁS del
  // catálogo de acabados, no un ajuste aparte: el usuario subió una
  // imagen y esperaba verla ahí para poder elegirla (2026-09-01). El
  // acabado sigue mandando en los colores del texto y los paneles --
  // una foto no puede decidir si el texto va claro u oscuro.
  fondoPropioActivo: false,
  // ¿La imagen es clara (metal pulido, mármol...) u oscura? Decide si
  // el texto y los mandos van oscuros o claros ENCIMA de ella. Una foto
  // no puede decidirlo sola, y el acabado tampoco vale para esto: si
  // pones tu imagen, el acabado deja de pintarse.
  imagenClara: false,
  disposicion: "horizontal",
  orden: PANELES,
  // En dos columnas, los que van en la del pulgar; los demás, en la otra.
  pulgar: ["tiempos", "pista"],
};
// La primera clave es la de cuando Multimedia tenía también «Audio» (hasta
// la v125.7), cada parte con su acabado: de ella se toma el de quien no ha
// vuelto a elegir, para que no se le cambie solo.
const CLAVE_DE_ANTES = "musica-evento-aspecto";
const CLAVE_ASPECTO = "multimedia-aspecto-video";

const leerGuardado = (clave) => JSON.parse(localStorage.getItem(clave) || "null");

// ⚠️ `localStorage` a secas es correcto aquí, igual que `indexedDB` en
// almacenPistas.js: pertenece al ORIGEN, no a una ventana concreta, así
// que la pestaña y la ventana emergente ven lo mismo. No cambiarlo a
// `ventana.localStorage` pensando que es un olvido.
export function leerAspecto() {
  try {
    let guardado = leerGuardado(CLAVE_ASPECTO);
    if (!guardado) {
      const { tema, fondoPropioActivo, imagenClara } = leerGuardado(CLAVE_DE_ANTES) || {};
      guardado = { tema, fondoPropioActivo, imagenClara };
    }
    // Lo colocado antes de la v129 eran otros paneles («Botones», «Sonido»):
    // se queda el acabado, y la colocación empieza de nuevo.
    const colocado = Array.isArray(guardado.orden) && guardado.orden.some((p) => PANELES.includes(p));
    const orden = colocado
      ? // Se filtra y se completa contra la lista de paneles: si algún día
        // se añade o se quita uno, una preferencia vieja no puede dejar la
        // ventana a medias ni pintar un panel que ya no existe.
        [...guardado.orden.filter((p) => PANELES.includes(p)), ...PANELES.filter((p) => !guardado.orden.includes(p))]
      : PANELES;
    return {
      tema: TEMAS_MUSICA[guardado.tema] ? guardado.tema : TEMA_POR_DEFECTO,
      fondoPropioActivo: guardado.fondoPropioActivo === true,
      imagenClara: guardado.imagenClara === true,
      disposicion: colocado && ["vertical", "horizontal"].includes(guardado.disposicion) ? guardado.disposicion : ASPECTO_POR_DEFECTO.disposicion,
      orden,
      pulgar: colocado && Array.isArray(guardado.pulgar) ? guardado.pulgar.filter((p) => PANELES.includes(p)) : ASPECTO_POR_DEFECTO.pulgar,
    };
  } catch {
    return ASPECTO_POR_DEFECTO;
  }
}

export function guardarAspecto(aspecto) {
  try {
    localStorage.setItem(CLAVE_ASPECTO, JSON.stringify(aspecto));
  } catch {
    // Sin almacenamiento (navegación privada) la ventana sigue
    // funcionando: solo se olvida el aspecto al cerrarla.
  }
}

// El orden nuevo de los paneles QUE SE VEN, metido en el orden completo:
// los que no se ven ahora (la pista si no suena ninguna, los archivos en el
// móvil) o van en la otra columna se quedan en su sitio.
export function fusionarOrden(completo, visibles) {
  const cola = [...visibles];
  const vistos = new Set(visibles);
  return completo.map((p) => (vistos.has(p) ? cola.shift() : p));
}
