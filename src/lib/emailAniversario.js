// El email de aniversario (v131.2, él: «solo a los que tengan el rol O o A,
// y que les devuelva la foto original y la de aniversario, asociadas a esa
// familia»). Uno a cada esposo y cada esposa con email cuya familia tiene
// foto de aniversario, con su enlace personal; si la pareja comparte email,
// les llega uno. Sale en tandas, como los demás (lib/emailsEnTandas.js).
//
// Su botón «Ver las fotos» (aniversario_email_html) abre su tablón en la
// tarjeta «Sus fotos de aniversario»: la foto de boda que dio la familia y
// la de aniversario que se hizo para el evento, cada una con «Descargar».
// Solo con el álbum abierto: con él salen el email y la tarjeta
// (email_tanda_abierto, tablon_fotos_aniversario).
import { conSaltosDeLinea } from "./textoEnriquecido";
import { nombreDelEvento } from "./mensajesWhatsapp";
import { ROL_FAMILIAR } from "./rolFamiliar";
import { claveInvitacion } from "./mesas";
import { CUBO_FOTOS, esRutaAlmacen, rutaMiniatura } from "./fotosAlmacen";
import { limpiarNombre } from "./fotosFiesta";
import { firmarEnCubo } from "./albumFiesta";

export const TIPO_EMAIL_ANIVERSARIO = "aniversario";
export const CAMPO_PLANTILLA_ANIVERSARIO = "plantillaAniversario";
export const PLANTILLA_ANIVERSARIO =
  "Hola,\n\nYa pueden descargar su foto de boda original y la de aniversario que se hizo para el evento.\n\nEl enlace es solo para ti: no lo compartas.";
export const asuntoAniversario = (evento) => `Sus fotos de aniversario — ${nombreDelEvento(evento) || "evento"}`;
export const htmlAniversario = (evento) => conSaltosDeLinea(evento?.[CAMPO_PLANTILLA_ANIVERSARIO] || PLANTILLA_ANIVERSARIO);

const esConyuge = (g) => g?.rolFamiliar === ROL_FAMILIAR.ESPOSO || g?.rolFamiliar === ROL_FAMILIAR.ESPOSA;

// Quiénes pueden recibirlo: esposo o esposa de una familia con foto de
// aniversario (las fotos van por el código de familia, como en la base).
// El email y el enlace los mira después destinatariosConEnlace.
export const conFotoDeAniversario = (invitados, fotosAniversario) =>
  (invitados || []).filter((g) => esConyuge(g) && Boolean(fotosAniversario?.[claveInvitacion(g)]));

// Para el tablón: null si no le toca (sin enlace personal, no es esposo ni
// esposa, sin foto de aniversario o con el álbum cerrado). Si no,
// { aniversario, boda }: cada una { ver (la de la tarjeta), original (la de
// «Descargar») }; boda, null si la familia no la dio. Los enlaces, con el
// pase en la cabecera: el cajón está cerrado.
export async function leerFotosAniversario(supabase, { token, clave, respuesta }, firmar = firmarEnCubo) {
  if (!clave) return null;
  const { data, error } = await supabase.rpc("tablon_fotos_aniversario", { p_token: token, p_clave: clave, p_respuesta: respuesta });
  if (error || !data?.pase || !data.aniversario) return null;
  const rutas = [data.boda, data.aniversario, rutaMiniatura(data.aniversario)].filter(esRutaAlmacen);
  const enlaces = await firmar(CUBO_FOTOS, data.pase, rutas);
  const enlace = (ruta) => (esRutaAlmacen(ruta) ? enlaces[ruta] || "" : ruta || "");
  const original = enlace(data.aniversario);
  if (!original) return null;
  // Las de antes de la v64.7 no tienen miniatura: se ve la grande.
  const aniversario = { ver: enlace(rutaMiniatura(data.aniversario)) || original, original };
  const boda = enlace(data.boda);
  return { aniversario, boda: boda ? { ver: boda, original: boda } : null, leidoEn: Date.now() };
}

// «Las Bodas de todos - Foto de boda.jpg»: con el nombre del evento, para
// encontrarla entre sus fotos.
export const archivoFotoAniversario = (evento, cual) =>
  `${limpiarNombre(nombreDelEvento(evento)) || "Evento"} - ${cual === "boda" ? "Foto de boda" : "Foto de aniversario"}.jpg`;
