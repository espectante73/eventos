// Los botones de Multimedia → Vídeo (v120, él: «quiero cambiar el orden de
// los botones… ni cambiar de nombre a menos que los elimine y los vuelva a
// subir»; «los 5 que ya hay y los posibles futuros que incorpore»).
//
// Una sola lista, en su orden, en la base (evento."botonesVideo"):
// [{ clave, titulo }]. La misma en todos los dispositivos; vacía, la de
// fábrica. El archivo de cada vídeo sigue en cada ordenador
// (lib/almacenPistas.js), bajo su clave.
// - El Logo (VIDEO_REPOSO) no se quita: las pantallas vuelven a él al
//   acabar cada vídeo.
// - «Acomodación» y «Marcador» no se quitan: salen solos cuando tocan
//   (permisos). Se ordenan y se renombran: cambia el rótulo, no lo que hacen.
// - Un botón de la app que no esté en lo guardado (uno futuro) entra al
//   final. Fotos 1 y Fotos 2 no: son vídeos como los que él añade.
import { VIDEO_REPOSO } from "./ventanaMusica";

export const BOTON_MESAS = "mesas";
export const BOTON_MARCADOR = "marcador";
export const MAX_TITULO_BOTON = 24;

export const BOTONES_DE_FABRICA = [
  { clave: VIDEO_REPOSO, titulo: "Logo" },
  { clave: "fotos1", titulo: "Fotos 1" },
  { clave: "fotos2", titulo: "Fotos 2" },
  { clave: BOTON_MESAS, titulo: "Acomodación" },
  { clave: BOTON_MARCADOR, titulo: "Marcador" },
];
// Los de la app: siempre están y no se quitan.
const DE_LA_APP = new Set([VIDEO_REPOSO, BOTON_MESAS, BOTON_MARCADOR]);

export const esBotonDeVideo = (clave) => clave !== BOTON_MESAS && clave !== BOTON_MARCADOR;
export const sePuedeQuitarBoton = (clave) => !DE_LA_APP.has(clave);
// Sin la columna en la base (falta subir el SQL de la v120).
export const faltaSqlBotonesVideo = (evento) => !evento || !("botonesVideo" in evento);

const limpiar = (titulo) => String(titulo ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_TITULO_BOTON);
const comparable = (titulo) =>
  limpiar(titulo)
    .toLocaleLowerCase("es")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
const deFabrica = (clave) => BOTONES_DE_FABRICA.find((b) => b.clave === clave)?.titulo || "";

// La lista que se ve, en su orden.
export function botonesVideo(evento) {
  const guardados = Array.isArray(evento?.botonesVideo) && evento.botonesVideo.length > 0 ? evento.botonesVideo : BOTONES_DE_FABRICA;
  const vistos = new Set();
  const lista = [];
  for (const b of guardados) {
    const clave = String(b?.clave ?? "").trim();
    if (!clave || vistos.has(clave)) continue;
    vistos.add(clave);
    // Con su programación, si la tiene (v125, lib/programacion.js): sin
    // esto, reordenar o renombrar la borraría. `pantallas`, la de la v125;
    // `imagenes`, la de la v125.2.
    const programa = Object.fromEntries(["imagenes", "pantallas", "audio"].filter((k) => b?.[k] !== undefined).map((k) => [k, b[k]]));
    lista.push({ clave, titulo: limpiar(b?.titulo) || deFabrica(clave) || "Vídeo", ...programa });
  }
  for (const b of BOTONES_DE_FABRICA) if (DE_LA_APP.has(b.clave) && !vistos.has(b.clave)) lista.push({ ...b });
  return lista;
}

// Solo los vídeos (sin Acomodación ni Marcador), en su orden.
export const videosDe = (lista) => lista.filter((b) => esBotonDeVideo(b.clave));
export const tituloBoton = (lista, clave) => lista.find((b) => b.clave === clave)?.titulo || deFabrica(clave);

// Un nombre que sirva: con letras y sin repetir el de otro botón (dan
// igual las mayúsculas y las tildes).
function motivoNombre(lista, clave, titulo) {
  const limpio = limpiar(titulo);
  if (!limpio) return "Escribe un nombre: sin él, el botón no se distingue de los demás.";
  const otro = lista.find((b) => b.clave !== clave && comparable(b.titulo) === comparable(limpio));
  if (otro) return `Ya hay un botón «${otro.titulo}»: ponle otro nombre (dan igual las mayúsculas y las tildes).`;
  return "";
}

export function renombrarBoton(lista, clave, titulo) {
  const aviso = motivoNombre(lista, clave, titulo);
  if (aviso) return { lista, aviso };
  return { lista: lista.map((b) => (b.clave === clave ? { ...b, titulo: limpiar(titulo) } : b)), aviso: "" };
}

// Las flechas: un puesto antes (-1) o después (1).
export function moverBoton(lista, clave, direccion) {
  const desde = lista.findIndex((b) => b.clave === clave);
  const hasta = desde + direccion;
  if (desde < 0 || hasta < 0 || hasta >= lista.length) return { lista, aviso: "" };
  const nueva = [...lista];
  nueva.splice(hasta, 0, nueva.splice(desde, 1)[0]);
  return { lista: nueva, aviso: "" };
}

// El arrastre: las claves en su orden nuevo. Las que no vienen, al final,
// en el orden que tenían.
export function ordenarBotones(lista, claves) {
  const porClave = new Map(lista.map((b) => [b.clave, b]));
  const puestos = claves.filter((c) => porClave.has(c));
  const resto = lista.filter((b) => !puestos.includes(b.clave));
  return { lista: [...puestos.map((c) => porClave.get(c)), ...resto], aviso: "" };
}

const claveNueva = () => `v${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

// Un vídeo nuevo, al final, con el primer «Vídeo N» libre: se renombra
// escribiendo encima. Su archivo se carga después en cada ordenador.
export function anadirBotonVideo(lista, clave = claveNueva()) {
  let n = videosDe(lista).length + 1;
  while (motivoNombre(lista, clave, `Vídeo ${n}`)) n++;
  return { lista: [...lista, { clave, titulo: `Vídeo ${n}` }], aviso: "", clave };
}

export function quitarBoton(lista, clave) {
  if (!sePuedeQuitarBoton(clave)) {
    return { lista, aviso: `«${tituloBoton(lista, clave)}» no se quita: es de la app. Sí se puede cambiar su nombre y su sitio.` };
  }
  return { lista: lista.filter((b) => b.clave !== clave), aviso: "" };
}
