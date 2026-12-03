// ¿Llegó el email? (v110, él: «quiero una comprobación de que el email
// llegó»). La base le pregunta a Resend cómo acabó cada envío y apunta su
// último evento en `entrega` (anfitrion_actualizar_estado_avisos). Mientras
// no lo sabe, queda `exito`: si Resend lo aceptó. Una sola pieza para
// «Emails enviados» e Invitaciones (norma 7).
//
// «Llegó» es que el correo de esa persona lo aceptó: puede estar en spam, y
// si lo ha leído no se sabe.

// El último evento de Resend, tal como lo escribe (sin «email.»).
const POR_EVENTO = {
  delivered: "llego",
  opened: "llego",
  clicked: "llego",
  complained: "spam",
  bounced: "reboto",
  // Resend no lo manda: esa dirección ya rebotó antes.
  suppressed: "reboto",
  failed: "rechazado",
  delivery_delayed: "retrasado",
  sent: "enCamino",
  queued: "enCamino",
  scheduled: "enCamino",
};

export function estadoEntrega(aviso) {
  const porEvento = POR_EVENTO[aviso?.entrega];
  if (porEvento) return porEvento;
  if (aviso?.exito === false) return "rechazado";
  if (aviso?.exito === true) return "enCamino";
  return "sinConfirmar";
}

export const TEXTO_ENTREGA = {
  llego: "Llegó: lo aceptó su correo (puede estar en spam)",
  spam: "Llegó, pero lo marcó como spam",
  reboto: "Rebotó: la dirección está mal o no existe",
  rechazado: "No salió: Resend lo rechazó (por ejemplo, pasado el límite de 100 emails al día)",
  sinEnviar: "Aún no se le ha enviado: el email es nuevo o se corrigió después",
  retrasado: "Retrasado: su correo aún no lo acepta (buzón lleno, por ejemplo); Resend lo reintenta",
  enCamino: "Salió: aún sin saber si llegó",
  sinConfirmar: "Todavía sin confirmar (se comprueba solo cada minuto)",
};

// Los tres colores (v110.4, él): llegó, aún sin saber, no llegó. Cada estado
// a su grupo; el spam llegó (lo abrió y lo marcó). Lo que pinta cada grupo,
// en components/MarcaEntrega.jsx.
export const GRUPOS_ENTREGA = ["llego", "sinSaber", "noLlego"];
const GRUPO_DE_ESTADO = { llego: "llego", spam: "llego", reboto: "noLlego", rechazado: "noLlego", sinEnviar: "noLlego" };
export const grupoEntrega = (estado) => GRUPO_DE_ESTADO[estado] || "sinSaber";
// El de la invitación de una familia (entregaDeInvitacion): si falló a
// alguno, también rojo; hay que corregir ese email.
export const grupoDeFamilia = (estado) => (estado === "llego" ? "llego" : estado === "noLlego" || estado === "parcial" ? "noLlego" : "sinSaber");
export const TEXTO_GRUPO = {
  llego: "Llegaron",
  sinSaber: "Aún sin saber si llegaron",
  noLlego: "No llegaron",
};

// Si la llave de Resend solo deja enviar, no se puede saber si llegaron
// (la base lo devuelve como 'llave'). Lo dicen «Emails enviados» e
// Invitaciones (v110.3: allí no se veía y parecía que todo había llegado).
export const AVISO_LLAVE =
  "Para saber si llegaron, la llave de Resend tiene que ser «Full access»: crea otra en resend.com (API Keys) y cámbiala en la base.";

// Por qué no llegó y qué hacer, escrito (en el móvil, el texto de la marca
// no se ve al tocarla).
export const QUE_HACER = {
  rechazado: "no salió: Resend lo rechazó (por ejemplo, pasado el límite de 100 al día). Reenvíala otro día.",
  reboto: "rebotó: la dirección está mal o no existe. Corrígela y reenvíala.",
  sinEnviar: "aún no se le ha enviado (email corregido o nuevo). Reenvíala.",
};

// Lo que no llegó y no llegará: hay que corregir la dirección y reenviar.
// `sinEnviar` (v110.7, él: «al corregir el email se me pone verde, pero yo
// no lo he reenviado»): a ese email no ha salido ninguna invitación.
export const noLlego = (estado) => estado === "reboto" || estado === "rechazado" || estado === "sinEnviar";

const limpio = (email) => String(email || "").trim().toLowerCase();

// La invitación de una familia ya enviada: la ÚLTIMA a cada uno de sus
// emails de AHORA (al corregir uno y reenviar, cuenta la nueva). Un email
// suyo al que no ha salido ninguna es «sinEnviar» (v110.7: corregido y sin
// reenviar salía verde por los demás). `estado`: «noLlego» si no llegó a
// ninguno (la familia sigue sin invitación: él, v110, pasado el límite
// diario «no sé a quién no le llegó»), «parcial» si falló alguno, «llego»
// si llegó a todos, «enCamino» si aún no se sabe; null si no tiene ningún
// email. `fallidos`, los emails a los que no llegó; `porEmail`, el estado de
// cada uno.
export function entregaDeInvitacion(avisos, correos) {
  const suyos = new Set((correos || []).map(limpio).filter(Boolean));
  if (suyos.size === 0) return null;
  const ultima = new Map();
  for (const a of avisos || []) {
    const para = limpio(a.destinatario);
    if (a.tipo !== "invitacion" || !suyos.has(para)) continue;
    const antes = ultima.get(para);
    if (!antes || new Date(a.creadoEn) > new Date(antes.creadoEn)) ultima.set(para, a);
  }
  const porEmail = Object.fromEntries([...suyos].map((para) => [para, ultima.has(para) ? estadoEntrega(ultima.get(para)) : "sinEnviar"]));
  const estados = Object.values(porEmail);
  const fallidos = Object.keys(porEmail).filter((para) => noLlego(porEmail[para]));
  const estado =
    fallidos.length === estados.length ? "noLlego" : fallidos.length ? "parcial" : estados.every((e) => e === "llego" || e === "spam") ? "llego" : "enCamino";
  return { estado, fallidos, porEmail };
}

// Lo que dice la pastilla de la familia en Invitaciones (v110.5, él: «por
// qué no pasa»): el porqué en una palabra. Si no llegó a ninguno, por qué:
// rebotó (el email está mal), no salió (el límite de 100 al día) o, con el
// email ya corregido, sin reenviar; si a
// unos sí y a otros no, cuántos fallaron (a cuál y por qué, al abrirla).
export function textoFamilia(entrega) {
  if (!entrega) return "Enviada";
  if (entrega.estado === "noLlego") {
    const causas = new Set(entrega.fallidos.map((para) => entrega.porEmail[para]));
    return causas.size > 1 ? "No llegó" : causas.has("reboto") ? "Rebotó" : causas.has("sinEnviar") ? "Sin reenviar" : "No salió";
  }
  if (entrega.estado === "parcial") return `${entrega.fallidos.length} ${entrega.fallidos.length === 1 ? "falló" : "fallaron"}`;
  return entrega.estado === "llego" ? "Llegó" : "Enviada";
}

// El estado de la invitación a ese email, si no llegó; null si llegó o no
// se sabe. Para marcarlo junto a su campo.
export function fallidoDeEmail(entrega, email) {
  const estado = entrega?.porEmail[limpio(email)];
  return noLlego(estado) ? estado : null;
}
