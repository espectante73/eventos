// «Tu opinión del evento» (él, v104): una encuesta ANÓNIMA desde el tablón,
// que se abre y se cierra con las fotos de la fiesta (Día del evento), con
// su fecha de cierre (`fotosFiestaHasta`). Él: «no quiero de ninguna forma
// poder ver esos nombres». Por eso la base guarda cada opinión SIN su autor
// (tabla `opiniones`) y, aparte y sin unirlas, una marca de quién ya opinó
// (`opinaron`) para que nadie opine dos veces. El móvil se queda con una
// clave suya para poder cambiar su opinión mientras esté abierta.
//
// Arriba, los pasos del programa, que salen del Cronograma (v108). Las demás
// preguntas las edita él (Datos del evento → «Encuesta del evento»): cada
// una con estrellas (de 1 a 5) o con Sí / No. «El evento en general»
// (id "general") no se quita: es la del recuadro que él publica al cerrar.
import { fechaCorta } from "./formato";
import { PREFIJO_PASO, idDePaso } from "./horasCronograma";

export const MAX_COMENTARIO = 500;
export const ID_GENERAL = "general";
export const TIPOS_PREGUNTA = [
  { tipo: "estrellas", nombre: "Estrellas" },
  { tipo: "sino", nombre: "Sí / No" },
];

// Las de partida, las que él dijo (v104): las fotos de aniversario, sus dos
// preguntas de opinión y, al final, el evento. Los momentos de la noche ya no
// van aquí: son los pasos del Cronograma (pasosDelPrograma, v108).
export const PREGUNTAS_POR_DEFECTO = [
  { id: "aniversario", texto: "Fotos de aniversario", tipo: "estrellas" },
  { id: "invitacion", texto: "¿Te gustó recibir la invitación en persona, de manos del anfitrión?", tipo: "sino" },
  { id: "confidencia", texto: "¿Te pareció práctico que se pidiera guardarlo en confidencia?", tipo: "sino" },
  { id: ID_GENERAL, texto: "El evento en general", tipo: "estrellas" },
];

const tipoValido = (t) => TIPOS_PREGUNTA.some((x) => x.tipo === t);

// ---- El programa (v108, él: «usamos el orden del programa»; «lo imagino
// pulsando en la palabra del programa … y abriéndose la opción de las
// estrellas») ----
// Arriba de la encuesta, los pasos del Cronograma en su orden, cada uno con
// estrellas. Salen solos de él: cambiar el Cronograma cambia la encuesta.
// La respuesta cuelga del NOMBRE del paso (idDePaso, el mismo que los
// tiempos reales): renombrar un paso deja sin contar lo que se opinó del
// nombre viejo. Por eso, el Cronograma, cerrado antes de abrirla.
export { PREFIJO_PASO, idDePaso };
export const esPaso = (pregunta) => String(pregunta?.id || "").startsWith(PREFIJO_PASO);

export function pasosDelPrograma(evento) {
  const vistos = new Set();
  const pasos = [];
  for (const b of Array.isArray(evento?.cronogramaBloques) ? evento.cronogramaBloques : []) {
    const texto = String(b?.texto || "").trim();
    const id = idDePaso(texto);
    if (!texto || vistos.has(id)) continue;
    vistos.add(id);
    pasos.push({ id, texto, tipo: "estrellas" });
  }
  return pasos;
}

// Las que valen: primero los pasos del programa; luego las suyas, si las ha
// guardado (si no, las de partida). Sin texto no se pregunta. «El evento en
// general» está siempre, la última.
export function preguntasDe(evento) {
  const suyas = Array.isArray(evento?.encuestaPreguntas) ? evento.encuestaPreguntas : PREGUNTAS_POR_DEFECTO;
  const validas = suyas.filter((p) => p && p.id && !esPaso(p) && String(p.texto || "").trim() && tipoValido(p.tipo));
  const general = validas.find((p) => p.id === ID_GENERAL) || PREGUNTAS_POR_DEFECTO.find((p) => p.id === ID_GENERAL);
  return [...pasosDelPrograma(evento), ...validas.filter((p) => p.id !== ID_GENERAL), { ...general, tipo: "estrellas" }];
}

// Una pregunta nueva, vacía, con su id para siempre (las respuestas cuelgan
// del id: cambiarle el texto no las pierde).
export function nuevaPregunta(ahora = Date.now()) {
  return { id: `p${ahora.toString(36)}${Math.random().toString(36).slice(2, 6)}`, texto: "", tipo: "estrellas" };
}

export function valorValido(pregunta, v) {
  if (pregunta.tipo === "sino") return v === true || v === false;
  return Number.isInteger(v) && v >= 1 && v <= 5;
}

// Lo que se manda: solo respuestas válidas a preguntas que existen.
export function limpiarRespuestas(preguntas, respuestas) {
  const limpias = {};
  for (const p of preguntas) if (valorValido(p, respuestas?.[p.id])) limpias[p.id] = respuestas[p.id];
  return limpias;
}

export function opinionVacia(respuestas, comentario) {
  return Object.keys(respuestas || {}).length === 0 && !String(comentario || "").trim();
}

// «4,3»: una cifra decimal, con coma.
export function mediaTexto(media) {
  if (media === null || media === undefined) return "—";
  return media.toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

// Lo que ve él (Día del evento → Opiniones): por pregunta, la media y
// cuántos la valoraron (estrellas) o cuántos Sí y No; y los comentarios,
// sin nombres. `opiniones`: [{ respuestas, comentario }].
export function resumirOpiniones(preguntas, opiniones) {
  const filas = preguntas.map((p) => {
    const valores = opiniones.map((o) => o?.respuestas?.[p.id]).filter((v) => valorValido(p, v));
    if (p.tipo === "sino") {
      const si = valores.filter((v) => v === true).length;
      return { ...p, cuantos: valores.length, si, no: valores.length - si };
    }
    const suma = valores.reduce((a, b) => a + b, 0);
    return { ...p, cuantos: valores.length, media: valores.length ? suma / valores.length : null };
  });
  const comentarios = opiniones.map((o) => String(o?.comentario || "").trim()).filter(Boolean);
  return { filas, comentarios };
}

// Cuántos participan, sobre los que entraron al tablón (él: los que nunca
// entraron no cuentan, van aparte; los de circulito negro no pueden).
export function participacion(opinaron, entraron) {
  const de = Math.max(entraron || 0, opinaron || 0);
  return { cuantos: opinaron || 0, de, porcentaje: de ? Math.round((100 * (opinaron || 0)) / de) : 0 };
}

// De más a menos estrellas (él, v131.1): las de estrellas que alguien
// valoró, menos la general, que va aparte. A igual media, la de más votos;
// y si no, el orden del programa.
export function porEstrellas(filas) {
  return filas.filter((f) => f.tipo !== "sino" && f.id !== ID_GENERAL && f.cuantos > 0).sort((a, b) => b.media - a.media || b.cuantos - a.cuantos);
}

// Como las ve él: primero esas, y detrás las demás en su orden (las que nadie
// valoró, las de Sí / No y, la última, la general).
export function ordenParaVer(filas) {
  const arriba = porEstrellas(filas);
  return [...arriba, ...filas.filter((f) => !arriba.includes(f))];
}

// El recuadro que él publica en el tablón al cerrar (v104): participación,
// opinión general y, desde v131.1, cada parte de más a menos estrellas. Una
// foto de ese momento: cerrada, ya no cambia.
export function resultadoParaPublicar(preguntas, opiniones, entraron) {
  const { filas } = resumirOpiniones(preguntas, opiniones);
  const general = filas.find((f) => f.id === ID_GENERAL);
  const p = participacion(opiniones.length, entraron);
  return {
    participan: p.cuantos,
    de: p.de,
    porcentaje: p.porcentaje,
    media: general?.media ?? null,
    estrellas: porEstrellas(filas).map(({ id, texto, media, cuantos }) => ({ id, texto, media, cuantos })),
  };
}

// El día de hoy donde se celebra (Icod, Canarias), «2026-12-12». La base
// mira la misma hora (fotos_fiesta_abiertas).
export function hoyEnCanarias(ahora = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Atlantic/Canary", year: "numeric", month: "2-digit", day: "2-digit" }).format(ahora);
}

const esFecha = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ""));

// ¿Abiertas ahora? El botón de Día del evento Y, si tiene fecha, hasta el
// final de ese día. Igual que la base (fotos_fiesta_abiertas).
export function fotosAbiertasAhora(evento, ahora = new Date()) {
  if (!evento?.fotosFiestaAbierta) return false;
  return !esFecha(evento.fotosFiestaHasta) || hoyEnCanarias(ahora) <= evento.fotosFiestaHasta;
}

// La fecha ya pasada (para reabrir sin que se vuelvan a cerrar solas).
export function fechaCierrePasada(evento, ahora = new Date()) {
  return esFecha(evento?.fotosFiestaHasta) && hoyEnCanarias(ahora) > evento.fotosFiestaHasta;
}

// «hasta el 13 dic», o vacío sin fecha.
export function textoHasta(evento) {
  return esFecha(evento?.fotosFiestaHasta) ? `hasta el ${fechaCorta(evento.fotosFiestaHasta)}` : "";
}

// La clave de ESTE móvil para la opinión de esta persona: con ella (y solo
// con ella) se cambia. Una por persona, para el móvil que comparte una
// pareja. Sin almacenamiento, vale mientras la página siga abierta.
const clavesSinAlmacen = new Map();
const nuevaClave = () => {
  const c = globalThis.crypto;
  const trozo = () => (c?.randomUUID ? c.randomUUID().replace(/-/g, "") : Math.random().toString(16).slice(2).padEnd(32, "0"));
  return `${trozo()}${trozo()}`;
};
export function claveOpinionMovil(token, nombre) {
  const sitio = `opinion-${token}-${String(nombre || "").trim().toLowerCase()}`;
  try {
    const guardada = window.localStorage.getItem(sitio);
    if (guardada && guardada.length >= 32) return guardada;
    const clave = nuevaClave();
    window.localStorage.setItem(sitio, clave);
    return clave;
  } catch (_) {
    if (!clavesSinAlmacen.has(sitio)) clavesSinAlmacen.set(sitio, nuevaClave());
    return clavesSinAlmacen.get(sitio);
  }
}

// Lo que dice la base de su opinión: { abierta, yaOpino, mia: { respuestas,
// comentario } | null }. null si no se le reconoce o sin el SQL de la v104.
export async function leerMiOpinion(supabase, { token, respuesta, clave }) {
  const { data, error } = await supabase.rpc("tablon_mi_opinion", { p_token: token, p_respuesta: respuesta, p_clave: clave });
  return error || !data ? null : data;
}

export const AVISOS_OPINION = {
  cerrada: "Las opiniones ya están cerradas.",
  otro: "Tu opinión ya se envió desde otro móvil: desde aquí no se puede cambiar.",
  nombre: "No se te ha reconocido: vuelve a entrar en el tablón.",
  no: "No se ha podido guardar. Prueba otra vez.",
};

// Guarda su opinión entera. { aviso }: vacío si salió bien.
export async function guardarOpinion(supabase, { token, respuesta, clave, respuestas, comentario }) {
  const { data, error } = await supabase.rpc("tablon_guardar_opinion", {
    p_token: token,
    p_respuesta: respuesta,
    p_clave: clave,
    p_respuestas: respuestas,
    p_comentario: String(comentario || "").slice(0, MAX_COMENTARIO),
  });
  if (error) return { aviso: "No se ha podido guardar. Comprueba la conexión." };
  return { aviso: data === "ok" ? "" : AVISOS_OPINION[data] || AVISOS_OPINION.no };
}

// ---- Editar las preguntas (Datos del evento → «Encuesta del evento») ----
// Devuelven { lista, aviso } (norma 14): con aviso, la lista no cambia.

// La lista que se edita: la suya tal cual (también las que aún no tienen
// texto) o las de partida.
export function preguntasParaEditar(evento) {
  return Array.isArray(evento?.encuestaPreguntas) ? evento.encuestaPreguntas : PREGUNTAS_POR_DEFECTO;
}

export function cambiarPregunta(lista, id, cambios) {
  if (id === ID_GENERAL && cambios.tipo && cambios.tipo !== "estrellas") {
    return { lista, aviso: "«El evento en general» va siempre con estrellas: es la del recuadro que se publica." };
  }
  if (cambios.tipo && !tipoValido(cambios.tipo)) return { lista, aviso: "Ese tipo de respuesta no existe." };
  return { lista: lista.map((p) => (p.id === id ? { ...p, ...cambios } : p)), aviso: "" };
}

export function quitarPregunta(lista, id) {
  if (id === ID_GENERAL) return { lista, aviso: "«El evento en general» no se quita: es la del recuadro que se publica." };
  return { lista: lista.filter((p) => p.id !== id), aviso: "" };
}

// La nueva, justo antes de «El evento en general», que va la última.
export function anadirPregunta(lista, nueva = nuevaPregunta()) {
  const i = lista.findIndex((p) => p.id === ID_GENERAL);
  const nuevaLista = i === -1 ? [...lista, nueva] : [...lista.slice(0, i), nueva, ...lista.slice(i)];
  return { lista: nuevaLista, aviso: "" };
}
