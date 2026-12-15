// El mando nunca finge (v126, paso 4 de la reforma de Multimedia;
// CLAUDE.md 1.11, regla 8). La noche del evento, con el móvil sin conexión,
// el mando ponía todos los botones en ▶ y «Sin abrir» en cada pantalla,
// aunque las teles seguían bien: olvidaba a quien no oía y no sabía que el
// sordo era él.
//
// - CONECTADO: se oye a las pantallas (cada una cuenta lo suyo cada 3 s).
// - CONECTANDO: al abrir, al desbloquear el móvil o con todas calladas a
//   la vez, mientras se comprueba.
// - SIN conexión: se enseña lo último que se supo, apagado. Los toques
//   salen por la otra vía de Supabase (la web, useMandoMusica), que sí dice
//   si el mensaje ha salido.
// - Una pantalla callada mientras las demás hablan: es ella, «No contesta».
//   La que se cierra a propósito se despide, y es «Sin abrir».
// - SOLO AQUÍ (v126.1): sin conexión, pero en el ordenador de la principal:
//   se hablan por dentro (lib/enlaceLocal.js) y la noche sigue desde él. Se
//   manda y se ve como siempre, solo en esa pantalla.
import { vigentes } from "./pantallas";

export const CONECTADO = "si";
export const CONECTANDO = "conectando";
export const SIN_CONEXION = "sin";
export const SOLO_AQUI = "aqui";
// ¿Se manda y se ve lo que pasa, sea en todas o solo en la de aquí?
export const seManda = (conexion) => conexion === CONECTADO || conexion === SOLO_AQUI;

// Dos latidos perdidos y un poco más: todas calladas a la vez.
export const SILENCIO = 7000;
// Sin conexión según el propio móvil (modo avión): con un latido perdido
// basta. Uno reciente manda más que lo que diga el navegador, que a veces
// se equivoca.
export const SILENCIO_SIN_LINEA = 3500;
// Lo que se da para conectar antes de decir que no se puede: lo que tarda
// en comprobarse (lib/comprobarConexion.js) y en volver a unirse.
export const PLAZO_CONECTAR = 14000;
// Lo tocado, sin que ninguna pantalla lo cuente: no ha llegado.
export const PLAZO_CONFIRMAR = 5000;

// `conectado`: el canal está unido; `oido`: cuándo habló la última pantalla
// (0: ninguna, o se despidieron todas); `desde`: cuándo se abrió el mando o
// se volvió a él.
export function estadoConexion({ conectado, enLinea = true, oido = 0, desde = 0, ahora = Date.now() }) {
  const callado = ahora - oido;
  if (enLinea === false && callado >= SILENCIO_SIN_LINEA) return SIN_CONEXION;
  if (callado < SILENCIO) return CONECTADO;
  if (conectado && !oido) return CONECTADO;
  if (ahora - Math.max(oido, desde) < PLAZO_CONECTAR) return CONECTANDO;
  return conectado ? CONECTADO : SIN_CONEXION;
}

// La pantalla de este mismo ordenador, si es la principal: lo último que
// contó por dentro. Solo ella se lleva sin internet; las demás, sin él,
// están en el Piloto automático (lib/sinRed.js).
export const llevaLaPrincipal = (local, principal, ahora = Date.now()) =>
  Boolean(local) && !local.cerrada && !local.callada && local.numero === principal && ahora - local.visto < SILENCIO;

// ---------- Lo que se ha oído ----------

// Apunta lo que cuenta una pantalla, sin olvidar a las demás. La que se
// despide, fuera; y la que ocupa un número echa a la muda que lo tenía (el
// mismo ordenador, recargado, es otro «aparato»).
export function recordar(oidas, estado, ahora = Date.now()) {
  if (!estado) return oidas;
  const aparato = estado.aparato || "?";
  const resto = Object.entries(oidas).filter(
    ([id, p]) => id !== aparato && (estado.cerrada || estado.numero == null || p.numero !== estado.numero || ahora - p.visto < SILENCIO)
  );
  return Object.fromEntries(estado.cerrada ? resto : [...resto, [aparato, { ...estado, visto: ahora }]]);
}

export const ultimaVez = (oidas) => Math.max(0, ...Object.values(oidas).map((p) => p.visto));

// Las que se enseñan: conectado, las que siguen hablando; sin conexión, las
// que hablaban en el último momento. `enGracia`: al volver la conexión,
// las de antes, mientras les toca hablar.
export function pantallasVistas(oidas, { conexion, oido, enGracia = null, ahora = Date.now() }) {
  if (!seManda(conexion)) return vigentes(oidas, oido);
  const ahoraMismo = vigentes(oidas, ahora);
  if (!enGracia) return ahoraMismo;
  return Object.fromEntries(Object.entries(oidas).filter(([id]) => ahoraMismo[id] || enGracia.includes(id)));
}

// Los números de las que no contestan: hablaban, no se han despedido y
// nadie ocupa su sitio.
export function mudasDe(oidas, vistas) {
  const ocupados = new Set(Object.values(vistas).flatMap((p) => [p.numero, p.propio ?? null]));
  const numeros = Object.entries(oidas)
    .filter(([id, p]) => !vistas[id] && p.numero != null && !p.callada && !ocupados.has(p.numero))
    .map(([, p]) => p.numero);
  return [...new Set(numeros)].sort((a, b) => a - b);
}

// ¿Toca preguntar? Una que lleva más de un latido callada: puede ser solo
// que su navegador la tiene detrás de otra ventana y la deja contar una vez
// por minuto; preguntada, contesta al momento. `ultima`: la última pregunta.
export const PREGUNTAR_TRAS = 4500;
export function tocaPreguntar(oidas, ultima, ahora = Date.now()) {
  const callados = Object.values(oidas).map((p) => ahora - p.visto).filter((ms) => ms > PREGUNTAR_TRAS);
  if (callados.length === 0) return false;
  // A la que lleva mucho sin contestar, de vez en cuando.
  return ahora - ultima >= (Math.min(...callados) < 30000 ? 3000 : 15000);
}

// ---------- Lo que se lee ----------

export function textoHace(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `hace ${s} s`;
  const min = Math.floor(s / 60);
  return min < 60 ? `hace ${min} min` : "hace más de una hora";
}

export const tituloConexion = (conexion) => (conexion === CONECTANDO ? "Conectando…" : conexion === SOLO_AQUI ? "Sin internet" : "No estoy conectado");
// En el ordenador de la principal, mientras se comprueba (`conectando`) y
// cuando ya se sabe que no hay internet.
export const textoSoloAqui = (conectando) =>
  conectando
    ? "Conectando con las demás pantallas… La de este ordenador sí obedece."
    : "Sin internet: este mando lleva solo la pantalla de este ordenador. Las demás pasan al Piloto automático y se ponen al día al volver.";

// `que`: el tiempo en que se estaba (o lo que se veía).
export const textoUltimo = (que, oido, ahora = Date.now()) =>
  oido ? `Lo último que supe: ${que || "nada puesto"}, ${textoHace(ahora - oido)}.` : "Todavía no he podido hablar con las pantallas.";

// Lo que pasó con lo último que se tocó: sin conexión (`salio`) o con ella,
// si ninguna pantalla lo cuenta.
export const textoSalida = (salio) => (salio ? "Enviado por otra vía. Hasta que vuelva la conexión no puedo ver si ha llegado." : "No ha salido: vuelve a tocar.");
export const textoNoLlego = (nombre) => `«${nombre}» no ha llegado a las pantallas: vuelve a tocar.`;

// Todas a la vez, y la conexión de aquí bien.
export const tituloMudas = (ns) => (ns.length === 1 ? `La ${ns[0]} no contesta` : "Ninguna pantalla contesta");
export const TEXTO_TODAS_MUDAS = "Este mando sí tiene conexión: mira que sigan abiertas y con internet.";

export const textoMudas = (ns) =>
  ns.length === 1
    ? `La ${ns[0]} no contesta. Si se ha parado, toca su número y elige cuál hace de ella.`
    : `La ${ns.slice(0, -1).join(", la ")} y la ${ns.at(-1)} no contestan. Si se han parado, toca su número y elige cuál hace de ella.`;
