// El email de «opinión y fotos» (v124, él: «que la encuesta y las fotos
// entren por un email»). Uno a cada persona con email, con su enlace
// personal; sale en tandas como el del álbum (lib/emailsEnTandas.js).
//
// Lleva su texto (Plantillas de email), la pregunta «El evento en general»
// con cinco estrellas y dos botones, «Danos tu opinión» y «Sube tu foto».
// Las estrellas y los botones los pone la base (opinion_email_html), con el
// enlace de cada uno y lo que tiene que abrir el tablón:
//   &abrir=opinion&nota=4   la encuesta, con esa nota ya puesta
//   &abrir=opinion          la encuesta
//   &abrir=fotos            las fotos de la fiesta
//   &abrir=aniversario      sus fotos de aniversario (v131.2, el email de
//                           aniversario: aniversario_email_html)
// Con el enlace personal se suben fotos sin escanear ningún QR (él, v124:
// «A, sin escanear nada»; foto_fiesta_puede_subir).
import { conSaltosDeLinea } from "./textoEnriquecido";
import { nombreDelEvento } from "./mensajesWhatsapp";
import { preguntasDe, ID_GENERAL } from "./encuesta";

export const TIPO_EMAIL_OPINION = "opinion";
export const CAMPO_PLANTILLA_OPINION = "plantillaOpinion";
export const PLANTILLA_OPINION =
  "Hola,\n\nGracias por formar parte del evento. ¿Qué te pareció? Tu opinión es anónima: nadie, tampoco el anfitrión, sabrá lo que contestas.\n\nY si tienes fotos de la fiesta, puedes subir hasta dos.\n\nEl enlace es solo para ti: no lo compartas.";
export const asuntoOpinion = (evento) => `Tu opinión y tus fotos — ${nombreDelEvento(evento) || "evento"}`;

const escapar = (texto) => String(texto || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Su texto y, debajo, la pregunta de las estrellas (la suya, si la cambió en
// la encuesta). Las estrellas y los botones van detrás, en la base.
export function htmlOpinion(evento) {
  const general = preguntasDe(evento).find((p) => p.id === ID_GENERAL);
  return `${conSaltosDeLinea(evento?.[CAMPO_PLANTILLA_OPINION] || PLANTILLA_OPINION)}<p style="margin-top:18px;font-weight:600;">${escapar(general?.texto)}</p>`;
}

// Lo que pide abrir el enlace. ⚠️ Los mismos nombres que en
// opinion_email_html (schema.sql): lo vigila su test.
export const PARAM_ABRIR = "abrir";
export const PARAM_NOTA = "nota";
export const ABRIR_OPINION = "opinion";
export const ABRIR_FOTOS = "fotos";
export const ABRIR_ANIVERSARIO = "aniversario";

// { abrir: "opinion" | "fotos" | "aniversario" | null, nota: 1-5 | null }
export function queAbrir(busqueda) {
  let p;
  try {
    p = new URLSearchParams(busqueda || "");
  } catch (_) {
    return { abrir: null, nota: null };
  }
  const abrir = [ABRIR_OPINION, ABRIR_FOTOS, ABRIR_ANIVERSARIO].includes(p.get(PARAM_ABRIR)) ? p.get(PARAM_ABRIR) : null;
  const nota = Number(p.get(PARAM_NOTA));
  return { abrir, nota: abrir === ABRIR_OPINION && Number.isInteger(nota) && nota >= 1 && nota <= 5 ? nota : null };
}

// La dirección sin lo que pedía abrir: una vez abierto, recargar la página
// no lo vuelve a abrir.
export function sinQueAbrir(busqueda) {
  const p = new URLSearchParams(busqueda || "");
  p.delete(PARAM_ABRIR);
  p.delete(PARAM_NOTA);
  const resto = p.toString();
  return resto ? `?${resto}` : "";
}
