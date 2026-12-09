// La ventana de Música es una PÁGINA PROPIA (?musica, v56): la app entera
// enseñando solo Música, con su sesión y su conexión. Antes era una
// ventana que movía la pestaña principal: al cerrar la app seguía
// sonando sin que nadie la manejara (ni el mando ni sus botones), y al
// volver a abrir Música se montaba un segundo reproductor encima -- dos
// canciones a destiempo (él, en una prueba). Ahora sigue sonando y
// obedeciendo aunque se cierre la app, y Música trae al frente la misma.
export const NOMBRE_VENTANA_MUSICA = "musica-evento";

export function esVistaMusica(busqueda = window.location.search) {
  try {
    return new URLSearchParams(busqueda).has("musica");
  } catch {
    return false;
  }
}

export function urlMusica(lugar = window.location) {
  return `${lugar.origin}${lugar.pathname}?musica=1`;
}

// Abre (o trae al frente) una página propia por su nombre. Si ya es la
// suya, no se toca: recargarla cortaría lo que suena o se ve. Si no
// (nueva, o una vieja de antes de v56), se carga. ⚠️ Dentro del propio
// clic, nunca tras un await (CLAUDE.md 2.2): si no, Safari la bloquea en
// silencio. Devuelve false si el navegador no deja.
function abrirPaginaPropia({ nombre, url, tamano, esLaSuya, abrir }) {
  const ventana = abrir("", nombre, tamano);
  if (!ventana) return false;
  let yaEs = false;
  try {
    yaEs = esLaSuya(ventana.location.search);
  } catch {
    // Sin poder leerla, se carga.
  }
  if (!yaEs) ventana.location.href = url;
  ventana.focus?.();
  return true;
}

// Solo en el ordenador: en el móvil, Música va dentro de la app, con la
// barra de ventanas (App.jsx).
export function abrirVentanaMusica({ abrir = (...a) => window.open(...a), url = urlMusica() } = {}) {
  return abrirPaginaPropia({ nombre: NOMBRE_VENTANA_MUSICA, url, tamano: "width=940,height=800", esLaSuya: esVistaMusica, abrir });
}

// ---------- La pantalla de la tele (v58) ----------
// Otra página propia (?pantalla): solo el vídeo, a pantalla completa en
// la tele. Se abre en el Mac conectado a ella, se arrastra allí y se pone
// a pantalla completa. Puede haber varias, cada una en su ordenador y con
// su número (v113, lib/pantallas.js); en silencio, salvo la que el mando
// elige para el sonido.
export const NOMBRE_VENTANA_PANTALLA = "pantalla-evento";

// La pantalla de la tele, una por ordenador, y la nueva RELEVA a la
// anterior (v120.2, él: tras «Actualizar» con la pantalla abierta, «la
// pantalla nueva aparece en negro y la anterior seguía reproduciendo; al
// apagarla, la nueva seguía en negro»). Antes, la segunda se rendía para
// siempre. Ahora le pide a la anterior que se vaya y espera su cerrojo; la
// anterior, al oírlo, lo suelta (y la página se cierra). Si la anterior es
// de una versión que no sabe irse, la nueva arranca sola en cuanto se
// cierra aquella.
// `alEstado`: "libre" (esta es la pantalla), "esperando" (a que se vaya la
// anterior) o "relevada" (otra la ha sustituido).
export function cogerCerrojoPantalla(alEstado, { cerrojos = globalThis.navigator?.locks, Canal = globalThis.BroadcastChannel, nombre = NOMBRE_VENTANA_PANTALLA } = {}) {
  if (!cerrojos?.request) {
    alEstado("libre");
    return () => {};
  }
  let vivo = true;
  let soltar = null;
  const yo = Math.random().toString(36).slice(2);
  let canal = null;
  try {
    canal = Canal ? new Canal(nombre) : null;
  } catch {
    canal = null;
  }
  const quedarse = (cerrojo) => {
    if (!vivo || !cerrojo) return undefined;
    alEstado("libre");
    if (canal) {
      canal.onmessage = (e) => {
        if (!e.data?.relevo || e.data.de === yo) return;
        alEstado("relevada");
        soltar?.();
      };
    }
    return new Promise((r) => (soltar = r));
  };
  cerrojos
    .request(nombre, { ifAvailable: true }, (cerrojo) => {
      if (!vivo) return undefined;
      if (cerrojo) return quedarse(cerrojo);
      alEstado("esperando");
      // En cola primero; luego, el aviso: así, cuando la anterior suelte,
      // esta ya está esperando.
      cerrojos.request(nombre, quedarse).catch(() => vivo && alEstado("libre"));
      canal?.postMessage({ relevo: true, de: yo });
      return undefined;
    })
    .catch(() => vivo && alEstado("libre"));
  return () => {
    vivo = false;
    soltar?.();
    canal?.close();
  };
}

// ¿Está abierta la pantalla en ESTE ordenador? (v120.1, él: el botón
// «Abrir la pantalla», «resaltado y parpadeando con el nombre PANTALLA
// ABIERTA»). Mientras vive, la pantalla tiene su cerrojo del navegador
// (PaginaPantalla, NOMBRE_VENTANA_PANTALLA): se pregunta por él, y se
// suelta solo al cerrarla. Sin cerrojos (navegador antiguo), no se sabe.
export async function pantallaAbiertaAqui(cerrojos = globalThis.navigator?.locks) {
  if (!cerrojos?.query) return false;
  const { held = [] } = await cerrojos.query();
  return held.some((c) => c.name === NOMBRE_VENTANA_PANTALLA);
}

export function esVistaPantalla(busqueda = window.location.search) {
  try {
    return new URLSearchParams(busqueda).has("pantalla");
  } catch {
    return false;
  }
}

export function urlPantalla(lugar = window.location) {
  // Sin «=1» (v113.1): arriba, en la dirección, parecía el número de la
  // pantalla («pantalla=1» con «PANTALLA 2» en ella).
  return `${lugar.origin}${lugar.pathname}?pantalla`;
}

export function abrirVentanaPantalla({ abrir = (...a) => window.open(...a), url = urlPantalla() } = {}) {
  return abrirPaginaPropia({ nombre: NOMBRE_VENTANA_PANTALLA, url, tamano: "width=960,height=540", esLaSuya: esVistaPantalla, abrir });
}

// El logo manda: los demás vídeos se ven una vez y, al terminar, la
// pantalla vuelve sola al logo. Los botones, en lib/botonesVideo.js (v120:
// ya sin el tope de tres).
export const VIDEO_REPOSO = "logo";

// Qué se pone cuando un vídeo termina: el logo no termina nunca (bucle).
export function despuesDe(clave) {
  return clave === VIDEO_REPOSO ? null : VIDEO_REPOSO;
}

// El botón Música, para el anfitrión y para el colaborador con permiso:
// en el ordenador, su página propia; en el móvil (o si el navegador
// bloquea la ventana), dentro de la app con la barra de ventanas. La
// pregunta es qué APARATO es, no cuánto mide la ventana: con el navegador
// a media pantalla, el Mac también mide poco (2026-09-01).
export function abrirMusica(abrirDentro) {
  const esTactil = Boolean(window.matchMedia?.("(pointer: coarse) and (hover: none)")?.matches);
  if (esTactil || !abrirVentanaMusica()) abrirDentro?.();
}

// Una sola página de Música por aparato: la segunda no monta reproductor
// (dos sonarían a destiempo). El cerrojo del navegador se suelta solo al
// cerrar la página. Sin cerrojos (navegador antiguo), se deja pasar.
export function cogerCerrojoMusica(alResultado, cerrojos = globalThis.navigator?.locks, nombre = NOMBRE_VENTANA_MUSICA) {
  if (!cerrojos?.request) {
    alResultado(true);
    return () => {};
  }
  let vivo = true;
  let soltar = null;
  cerrojos
    .request(nombre, { ifAvailable: true }, (cerrojo) => {
      if (!vivo) return undefined;
      alResultado(Boolean(cerrojo));
      return cerrojo ? new Promise((r) => (soltar = r)) : undefined;
    })
    .catch(() => alResultado(true));
  return () => {
    vivo = false;
    soltar?.();
  };
}

// Qué hace cada dispositivo en Multimedia (v115.3, él: «si el dispositivo
// es móvil siempre sea mando, y que solo pregunte si es Mac o PC»). El
// móvil y el iPad son siempre mando, sin preguntar: no pueden reproducir
// (las canciones y los vídeos se cargan en el ordenador). El ordenador
// elige al entrar: «Audio» (la música, por los altavoces), «Vídeo» (abre
// la pantalla de la tele), los dos, o «Solo mando». Pregunta siempre: el
// clic de «Listo» es el que deja sonar al navegador; lo de la última vez
// sale ya marcado.
const CLAVE_PAPEL = "multimedia-papel";
export const PAPEL_VACIO = { audio: false, video: false, mando: false };
export const papelElegido = (p) => Boolean(p?.audio || p?.video || p?.mando);
// «Solo mando» no va con los otros dos; Audio y Vídeo, sí.
export function alternarPapel(papel, clave) {
  const marcada = !papel[clave];
  if (clave === "mando") return { audio: false, video: false, mando: marcada };
  return { ...papel, [clave]: marcada, mando: false };
}
export function papelRecordado(almacen = globalThis.localStorage) {
  try {
    const p = JSON.parse(almacen?.getItem(CLAVE_PAPEL) || "null");
    return p && papelElegido(p) ? { audio: Boolean(p.audio), video: Boolean(p.video), mando: Boolean(p.mando) } : PAPEL_VACIO;
  } catch {
    return PAPEL_VACIO;
  }
}
export function recordarPapel(papel, almacen = globalThis.localStorage) {
  try {
    almacen?.setItem(CLAVE_PAPEL, JSON.stringify(papel));
  } catch {
    // Sin almacenamiento (modo privado): la próxima vez sale sin marcar.
  }
}
// Lo que dice la cabecera: «Audio · Vídeo», «Audio», «Vídeo» o «Mando».
export function textoPapel(papel) {
  const partes = [papel?.audio && "Audio", papel?.video && "Vídeo"].filter(Boolean);
  return partes.length ? partes.join(" · ") : "Mando";
}

// Cada aparato recuerda su pestaña de Multimedia (Audio o Vídeo): el móvil
// del colaborador del vídeo abre directamente en Vídeo (v58).
const CLAVE_PARTE = "multimedia-parte";
export function parteRecordada() {
  try {
    return localStorage.getItem(CLAVE_PARTE) === "video" ? "video" : "audio";
  } catch {
    return "audio";
  }
}
export function recordarParte(parte) {
  try {
    localStorage.setItem(CLAVE_PARTE, parte);
  } catch {
    // Sin almacenamiento: abrirá en Audio, nada más.
  }
}

// Abrir Multimedia en una parte desde fuera (v115.2: «Acreditación» lleva
// al «Marcador», en Vídeo; él: «que se abriera en multimedia como todo lo
// demás»). Si ya estaba abierta —su página en el Mac, o montada dentro de
// la app en el móvil—, cambia de parte sola; si no, abre en ella. La marca
// lleva la hora para que la otra página se entere aunque repita la parte.
const CLAVE_PEDIDA = "multimedia-parte-pedida";
const parteValida = (p) => (p === "video" ? "video" : "audio");
export function pedirParte(parte, win = globalThis.window) {
  recordarParte(parte);
  try {
    win.localStorage.setItem(CLAVE_PEDIDA, `${parte}:${Date.now()}`);
  } catch {
    // Sin almacenamiento: la otra página no se entera; esta, sí.
  }
  win.dispatchEvent(new win.CustomEvent(CLAVE_PEDIDA, { detail: parte }));
}
export function alPedirParte(alPedir, win = globalThis.window) {
  const deOtraPagina = (e) => {
    if (e.key === CLAVE_PEDIDA && e.newValue) alPedir(parteValida(e.newValue.split(":")[0]));
  };
  const deEstaPagina = (e) => alPedir(parteValida(e.detail));
  win.addEventListener("storage", deOtraPagina);
  win.addEventListener(CLAVE_PEDIDA, deEstaPagina);
  return () => {
    win.removeEventListener("storage", deOtraPagina);
    win.removeEventListener(CLAVE_PEDIDA, deEstaPagina);
  };
}
