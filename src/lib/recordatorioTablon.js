// «Recordatorio del tablón» (él, v105): el ANFITRIÓN manda por WhatsApp, una
// última vez, su enlace personal a quien aún no ha entrado al tablón
// (circulito rojo). Sale en la Lista con el número rojo de la cabecera
// puesto como filtro: en cada fila, el icono de WhatsApp en lugar del
// circulito. Al tocarlo, el chat se abre con el mensaje ya escrito (enviar
// solo, sin pulsar, exige la plataforma de pago de WhatsApp: descartado).
//
// Es el de «Enlace tablón» del colaborador, con dos cambios: lo firma el
// anfitrión («Te escribe el ANFITRIÓN…», como el «Aviso de pago») y no dice
// que lo busque en el chat con su colaborador, porque sale desde su número.
// El texto se cambia en Datos del evento, con los otros de WhatsApp; el
// enlace va en su hueco y, si se borra, al final: nunca sale sin él.
//
// Al abrir el chat se apunta cuándo (`enlaceTablonEn`, de cada persona) y
// su fila dice «✓ 30 nov»: así se sabe a quién se le mandó ya.
import { fechaCorta } from "./formato";
import { enlacePersonalDeFicha } from "./url";
import { saludoWhatsapp, nombreDelEvento } from "./mensajesWhatsapp";

export const CAMPO_RECORDATORIO_TABLON = "plantillaWhatsappRecordatorioTablon";
export const HUECOS_RECORDATORIO_TABLON = ["{evento}", "{enlace}"];
export const RECORDATORIO_TABLON =
  "Te escribe el ANFITRIÓN de «{evento}». Todavía no has entrado a tu tablón, y ahí está todo lo del evento. " +
  "Este es tu enlace personal: es solo tuyo, no lo reenvíes.\n{enlace}\n\n" +
  "Por favor, después de abrirlo crea un acceso directo en el escritorio de tu móvil, para tenerlo siempre a mano. " +
  "Si no sabes hacerlo, pide ayuda a alguien que se maneje con los dispositivos electrónicos.";

const FALTA_SQL = "Falta subir el SQL de la versión 105: aún no se guarda a quién se le mandó.";

// El mensaje para esta persona, o "" si no tiene enlace personal (sin
// confirmar, «No asiste», fuera del tablón o sin la dirección de la app).
export function mensajeRecordatorio(g, evento, token) {
  const enlace = enlacePersonalDeFicha(evento?.urlPublica, token, g);
  if (!enlace) return "";
  const cuerpo = String(evento?.[CAMPO_RECORDATORIO_TABLON] || "").trim() || RECORDATORIO_TABLON;
  const relleno = cuerpo.replace(/\{(evento|enlace)\}/g, (_, h) => (h === "evento" ? nombreDelEvento(evento) : enlace));
  return `${saludoWhatsapp(g)}:\n${relleno}${cuerpo.includes("{enlace}") ? "" : `\n${enlace}`}`;
}

// «30 nov», el día (en la hora de quien mira) en que se le mandó, o "".
export function diaRecordatorio(g) {
  const d = g?.enlaceTablonEn ? new Date(g.enlaceTablonEn) : null;
  return d && !Number.isNaN(d.getTime()) ? fechaCorta(d.toLocaleDateString("sv-SE")) : "";
}

// ¿Está subido el SQL de la v105? La base trae la columna en cada ficha,
// aunque vacía.
export const recordatorioGuardable = (invitados = []) => invitados.some((g) => g && "enlaceTablonEn" in g);

// Apunta que se le acaba de abrir el chat (norma 14): la lista nueva y un
// `aviso` si no se pudo.
export function marcarRecordatorio(invitados, id, ahora = new Date()) {
  if (!recordatorioGuardable(invitados)) return { invitados, aviso: FALTA_SQL };
  if (!invitados.some((g) => g.id === id)) return { invitados, aviso: "Esa persona ya no está en la lista." };
  return { invitados: invitados.map((g) => (g.id === id ? { ...g, enlaceTablonEn: ahora.toISOString() } : g)), aviso: "" };
}
