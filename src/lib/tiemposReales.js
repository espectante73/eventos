// «Tiempo real» del Cronograma (v109, él: «un botón que se llame tiempo
// real y que tenga un check el cronograma en cada tiempo y que cuando
// active ese check tome la hora real del dispositivo»). Al lado de lo que
// él estima (los minutos de cada bloque), la hora a la que empieza DE
// VERDAD cada paso, y el fin. Para saber cuánto dura cada cosa y estimar
// mejor la próxima vez.
//
// Se guarda en `evento.cronogramaReales`: { "<id del paso>": hora en ISO },
// con el id de idsDePasos (el nombre del paso) y ID_FIN para el final.
// Marca el anfitrión o un colaborador con el permiso «Marcar tiempos
// reales»; cada marca toca SOLO su paso (marcar_tiempo_real, norma 12),
// así dos móviles marcando a la vez no se pisan.
import { ZONA_EVENTO } from "./calendario.js";
import { idsDePasos, ID_FIN } from "./horasCronograma.js";

const MINUTO = 60 * 1000;

// «19:04», a la hora del evento (Canarias), sea donde sea el móvil.
export function horaDeReal(iso, zona = ZONA_EVENTO) {
  const ms = Date.parse(String(iso || ""));
  if (Number.isNaN(ms)) return "";
  return new Intl.DateTimeFormat("es-ES", { timeZone: zona, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(ms));
}

const minutosDe = (hora) => {
  const [h, m] = String(hora || "").split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
};

// Cuántos minutos va por detrás (+) o por delante (−) lo real de lo
// estimado, los dos «HH:MM». Pasada la medianoche también: 00:10 frente a
// 23:50 son 20 de retraso, no 23 horas de adelanto.
export function diferenciaMin(real, estimada) {
  let d = (minutosDe(real) - minutosDe(estimada)) % 1440;
  if (d > 720) d -= 1440;
  if (d <= -720) d += 1440;
  return d;
}

// «+4 min», «−3 min», «en hora».
export function textoDiferencia(d) {
  if (!d) return "en hora";
  return `${d > 0 ? "+" : "−"}${Math.abs(d)} min`;
}

// Lo que duró de verdad un paso: de su marca a la del siguiente. null si
// falta alguna o van al revés (una marca corregida después).
export function duracionRealMin(desde, hasta) {
  const a = Date.parse(String(desde || ""));
  const b = Date.parse(String(hasta || ""));
  if (Number.isNaN(a) || Number.isNaN(b) || b < a) return null;
  return Math.round((b - a) / MINUTO);
}

// En orden (v109.1, él: «si marco un tiempo posterior se queda desmarcado
// el anterior … ¿no debería de tener límites establecidos para que el
// registro sea confiable?»). `ids`: los de los pasos y, al final, ID_FIN.
// Se puede marcar solo el que va justo detrás de la ÚLTIMA marca, y quitar
// solo esa última (un «deshacer» hacia atrás). Un paso que no se hizo se
// marca justo antes del siguiente: dura 0, que es lo que pasó.
export function turnoDeMarcas(ids, marcas) {
  let ultimo = -1;
  (ids || []).forEach((id, i) => {
    if (marcas?.[id]) ultimo = i;
  });
  return { ultimo, siguiente: ultimo + 1 < (ids || []).length ? ultimo + 1 : -1 };
}

// Una marca no puede ser anterior a la del paso de antes: pasaría con dos
// móviles, si el reloj de uno va atrasado.
export function horaAnteriorALaPrevia(hora, previa) {
  const a = Date.parse(String(previa || ""));
  const b = Date.parse(String(hora || ""));
  return !Number.isNaN(a) && !Number.isNaN(b) && b < a;
}

// «3 de 8 marcados» (v109.2, en «Día del evento»): los pasos del
// Cronograma y el fin; solo cuentan las marcas de pasos que existen.
export function cuentaMarcas(bloques, reales) {
  const ids = [...idsDePasos(Array.isArray(bloques) ? bloques : []), ID_FIN];
  const de = Array.isArray(bloques) && bloques.length ? ids.length : 0;
  return { marcados: de ? ids.filter((id) => reales?.[id]).length : 0, de };
}

// Solo el día del evento, hasta las 12 del día siguiente (hora de
// Canarias), o en Modo Pruebas (v109.1). Lo mismo que mira
// marcar_tiempo_real en la base: aquí, para apagar los círculos y decirlo.
const HORAS_DESPUES = 12;
const diaEnCanarias = (ms) => new Intl.DateTimeFormat("en-CA", { timeZone: ZONA_EVENTO, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(ms));
const horaEnCanarias = (ms) => Number(new Intl.DateTimeFormat("en-GB", { timeZone: ZONA_EVENTO, hour: "2-digit", hourCycle: "h23" }).format(new Date(ms)));

export function marcasAbiertas(evento, ahora = Date.now()) {
  if (evento?.modoPruebasActivo) return true;
  const fecha = String(evento?.fecha || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return false;
  const hoy = diaEnCanarias(ahora);
  if (hoy === fecha) return true;
  const manana = diaEnCanarias(Date.parse(`${fecha}T12:00:00Z`) + 24 * 60 * MINUTO);
  return hoy === manana && horaEnCanarias(ahora) < HORAS_DESPUES;
}

// La marca más reciente: { id, hora } (o nulls).
function ultimaMarca(reales) {
  let id = null;
  let hora = null;
  Object.entries(reales || {}).forEach(([k, v]) => {
    const ms = Date.parse(String(v || ""));
    if (!Number.isNaN(ms) && (hora === null || ms > Date.parse(hora))) {
      id = k;
      hora = v;
    }
  });
  return { id, hora };
}

export const AVISOS_TIEMPO_REAL = {
  sinSql: "Falta subir el SQL de la versión 109.1: hasta entonces, no se guarda.",
  sinPermiso: "No tienes permiso para marcar tiempos reales.",
  conexion: "No se ha podido guardar. Comprueba la conexión y vuelve a tocarlo.",
  fueraDeDia: "Los tiempos reales se marcan solo el día del evento (o en Modo Pruebas).",
  aLaVez: "Otra persona acaba de marcar o quitar un paso: ya lo tienes al día; vuelve a mirarlo. No se ha cambiado nada.",
  antes: (previa) => `La hora de este móvil es anterior a la del paso de antes (${previa}): revisa la hora del móvil. No se ha marcado.`,
};

// Marca (con la hora del móvil) o quita (hora null) la de un paso.
// `anterior`: la última marca que ve este móvil (null si no hay ninguna):
// la base solo marca si sigue siendo la última (v109.1).
// { reales, aviso }: con aviso, no se guardó; `reales` trae lo que hay de
// verdad (null si ni se llegó a la base).
export async function guardarTiempoReal(supabase, { paso, hora, anterior = null }) {
  const { data, error } = await supabase.rpc("marcar_tiempo_real", { p_paso: paso, p_hora: hora || null, p_anterior: anterior || null });
  if (error) {
    const codigo = String(error.code || "");
    const mensaje = String(error.message || "");
    const aviso =
      codigo === "PGRST202"
        ? AVISOS_TIEMPO_REAL.sinSql
        : /autorizado/i.test(mensaje) || codigo === "42501"
          ? AVISOS_TIEMPO_REAL.sinPermiso
          : /fuera del d[ií]a/i.test(mensaje)
            ? AVISOS_TIEMPO_REAL.fueraDeDia
            : AVISOS_TIEMPO_REAL.conexion;
    return { reales: null, aviso };
  }
  // Desde la v109.1 la base devuelve { reales, motivo }; antes, las marcas
  // a secas (ningún paso se llama «reales»).
  const objeto = data && typeof data === "object" ? data : {};
  const conMotivo = Object.prototype.hasOwnProperty.call(objeto, "reales");
  const reales = conMotivo ? (objeto.reales && typeof objeto.reales === "object" ? objeto.reales : {}) : objeto;
  const motivo = conMotivo ? String(objeto.motivo || "") : "";
  if (!motivo) return { reales, aviso: "" };
  if (motivo === "antes") return { reales, aviso: AVISOS_TIEMPO_REAL.antes(horaDeReal(ultimaMarca(reales).hora)) };
  return { reales, aviso: AVISOS_TIEMPO_REAL.aLaVez };
}
