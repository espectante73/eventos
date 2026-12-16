// Los emails que salen en tandas, uno a cada persona con su enlace personal.
// Nació para el del álbum (v111.1-111.2) y desde la v124 lo comparte el de
// «opinión y fotos» (él: «la encuesta y las fotos entren por un email»): una
// sola pieza para los dos (norma 7), cada uno con su `tipo` («album»,
// «opinion»), que es también el tipo con el que se apunta en «Emails
// enviados».
//
// El límite gratis de Resend es de 100 al día; él (v111.2): como mucho 60 al
// día de cada uno, para dejar sitio a los demás, y sin partir familias. La
// primera tanda sale al pulsar; las demás, solas, una por día a las 10:00
// (la lista de espera de la base, emails_enviar_cola + pg_cron).
import { emailDeInvitado, claveFamilia } from "./invitados";
import { enlacePersonalDeFicha } from "./url";
import { nombreCompleto } from "./formato";
import { estadoEntrega, grupoEntrega } from "./entregaEmail";

export const LIMITE_EMAILS_DIA = 100;
export const MAX_POR_DIA = 60;

const emailLimpio = (email) => String(email || "").trim().toLowerCase();

// Quién lo recibe: con email (el suyo o el de su cuenta de colaborador) y
// con enlace personal (confirmado, sin «No asiste», en el tablón). Dos con
// el mismo email reciben uno: el primero.
export function destinatariosConEnlace(invitados, colaboradores, evento, tokenTablon) {
  const vistos = new Set();
  const lista = [];
  for (const g of invitados || []) {
    const email = emailDeInvitado(g, colaboradores);
    const enlace = enlacePersonalDeFicha(evento?.urlPublica, tokenTablon, g);
    if (!email || !enlace || vistos.has(emailLimpio(email))) continue;
    vistos.add(emailLimpio(email));
    lista.push({ id: g.id, nombre: nombreCompleto(g), email, enlace, familia: claveFamilia(g) || emailLimpio(email) });
  }
  return lista;
}

// Los que aún no lo tienen: a su email no ha salido ninguno de este tipo, o
// el que salió no llegó (rebotó o Resend lo rechazó, p. ej. por el límite).
// `recien`: los que acaban de salir y aún no están en la lista de avisos.
export function pendientesDe(tipo, destinatarios, avisos, recien = new Set()) {
  const tienen = new Set(
    (avisos || []).filter((a) => a.tipo === tipo && grupoEntrega(estadoEntrega(a)) !== "noLlego").map((a) => emailLimpio(a.destinatario))
  );
  return destinatarios.filter((d) => !tienen.has(emailLimpio(d.email)) && !recien.has(emailLimpio(d.email)));
}

const diaUtc = (fecha) => new Date(fecha).toISOString().slice(0, 10);

// Cuántos caben hoy: el límite, menos todo lo que ha salido hoy (de
// cualquier tipo). Se renueva a medianoche (UTC: en Canarias, en invierno,
// la misma hora).
export function cupoDeHoy(avisos, ahora = new Date()) {
  const hoy = diaUtc(ahora);
  const hoyEnviados = (avisos || []).filter((a) => a.creadoEn && diaUtc(a.creadoEn) === hoy).length;
  return Math.max(0, LIMITE_EMAILS_DIA - hoyEnviados);
}

// Cuántos de este tipo han salido hoy (para no pasar de 60 al día).
export function deHoy(tipo, avisos, ahora = new Date()) {
  const hoy = diaUtc(ahora);
  return (avisos || []).filter((a) => a.tipo === tipo && a.creadoEn && diaUtc(a.creadoEn) === hoy).length;
}

// Los que esperan su tanda en la lista de espera no cuentan como
// pendientes: no se les vuelve a mandar.
export function sinProgramar(pendientes, cola) {
  const esperan = new Set((cola || []).map((c) => emailLimpio(c.email)));
  return pendientes.filter((d) => !esperan.has(emailLimpio(d.email)));
}

// Reparte por familias enteras, en el orden de la lista: `hoy` hasta
// `caben` (lo que queda del día), y `despues`, tandas de hasta `porDia`,
// una por día. Si una familia no cabe entera, pasa entera a la tanda
// siguiente; una que sola pasa del máximo va sola en su tanda.
export function repartirPorFamilias(pendientes, caben, porDia = MAX_POR_DIA) {
  const familias = [];
  const indice = new Map();
  for (const d of pendientes) {
    const clave = d.familia || emailLimpio(d.email);
    if (!indice.has(clave)) {
      indice.set(clave, familias.length);
      familias.push([]);
    }
    familias[indice.get(clave)].push(d);
  }
  const tandas = [[]];
  let limite = Math.max(0, caben);
  for (const familia of familias) {
    let actual = tandas[tandas.length - 1];
    const cabe = actual.length + familia.length <= limite;
    const solaYGrande = !actual.length && familia.length > porDia && tandas.length > 1;
    if (!cabe && !solaYGrande) {
      tandas.push([]);
      limite = porDia;
      actual = tandas[tandas.length - 1];
    }
    actual.push(...familia);
  }
  const [hoy, ...despues] = tandas;
  return { hoy, despues: despues.filter((t) => t.length) };
}

// Las filas de la lista de espera: tanda 1 = mañana, 2 = pasado…
export const filasCola = (despues) => despues.flatMap((tanda, i) => tanda.map((d) => ({ email: d.email, enlace: d.enlace, tanda: i + 1 })));

// Cuándo sale: «mañana a las 10:00», «el sábado a las 10:00»; si ya pasó la
// hora, en la vuelta siguiente del reloj (cada hora).
const ZONA = "Atlantic/Canary";
const diaCanarias = (fecha) => new Date(fecha).toLocaleDateString("en-CA", { timeZone: ZONA });
export function cuandoSale(enviarDesde, ahora = new Date()) {
  const fecha = new Date(enviarDesde);
  if (fecha <= ahora) return "en la próxima hora";
  const hora = fecha.toLocaleTimeString("es-ES", { timeZone: ZONA, hour: "2-digit", minute: "2-digit" });
  const dias = Math.round((Date.parse(diaCanarias(fecha)) - Date.parse(diaCanarias(ahora))) / 86400000);
  if (dias === 0) return `hoy a las ${hora}`;
  if (dias === 1) return `mañana a las ${hora}`;
  return `el ${fecha.toLocaleDateString("es-ES", { timeZone: ZONA, weekday: "long" })} a las ${hora}`;
}

// Lo que espera: «Programados 56: mañana a las 10:00.»
export function textoProgramados(cola, ahora = new Date()) {
  if (!cola?.length) return "";
  return `Programados ${cola.length}: el siguiente, ${cuandoSale(cola[0].enviarDesde, ahora)}.`;
}

// Envía la tanda de hoy; en Modo Pruebas, uno solo (va a él).
// enviar(destinatario) devuelve si salió. Devuelve { enviados: [emails],
// fallidos }.
//
// Van de uno en uno y con una pausa (v128.1, él: «¿si envía más de 10 se
// bloquea?»): el servicio de correo admite 10 por segundo, y sin ella el
// ritmo lo ponía la conexión. Con esta, como mucho 4 por segundo.
export const PAUSA_ENTRE_EMAILS = 250;
const pausaReal = (ms) => new Promise((r) => setTimeout(r, ms));
export async function enviarTanda({ tanda, enviar, modoPruebas = false, alAvanzar, pausar = pausaReal }) {
  const estos = modoPruebas ? tanda.slice(0, 1) : tanda;
  const enviados = [];
  let fallidos = 0;
  for (const [i, d] of estos.entries()) {
    if (i) await pausar(PAUSA_ENTRE_EMAILS);
    if (await enviar(d)) enviados.push(d.email);
    else fallidos++;
    alAvanzar?.(enviados.length + fallidos, estos.length);
  }
  return { enviados, fallidos };
}

const personas = (n) => `${n} ${n === 1 ? "persona" : "personas"}`;
// Cuándo sale cada tanda de las de después: 1 = mañana, 2 = pasado…
const diaTanda = (i) => (i === 0 ? "mañana" : i === 1 ? "pasado mañana" : `dentro de ${i + 1} días`);

// Lo que se le pregunta antes y lo que se le cuenta después.
export function preguntaEnvio({ hoy, despues, modoPruebas }) {
  if (modoPruebas) return "Modo Pruebas: sale uno solo, a tu email, para verlo.";
  const partes = [];
  if (hoy) partes.push(`Ahora, a ${personas(hoy)}, cada una con su enlace.`);
  if (despues.length)
    partes.push(
      `${hoy ? "El resto sale solo" : "Salen solos"}, a las 10:00: ${despues.map((n, i) => `${n} ${diaTanda(i)}`).join(", ")}. Como mucho ${MAX_POR_DIA} al día, sin partir familias.`
    );
  return partes.join("\n");
}
export function textoEnviado({ enviados, fallidos, programados, modoPruebas }) {
  if (modoPruebas) return enviados ? "Modo Pruebas: te ha llegado a tu email." : "No salió: vuelve a intentarlo.";
  return [
    enviados && `Enviado a ${personas(enviados)}.`,
    fallidos && `No salió a ${fallidos}: vuelve a pulsar «Enviar».`,
    programados && `Programados ${programados}: salen solos, a las 10:00, en los días siguientes.`,
  ]
    .filter(Boolean)
    .join("\n");
}

// El enlace de la vista previa (v124.1): el del tablón sin la llave de
// nadie, para que el email se vea tal cual sin enseñar el de un invitado.
export function enlaceDeMuestra(evento) {
  const base = String(evento?.urlPublica || "").trim().replace(/\/+$/, "");
  return `${/^https:\/\//.test(base) ? base : "https://nexuspoint.rsvp"}?tablon=muestra`;
}
