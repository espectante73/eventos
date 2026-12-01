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

export const AVISOS_TIEMPO_REAL = {
  sinSql: "Falta subir el SQL de la versión 109: hasta entonces, no se guarda.",
  sinPermiso: "No tienes permiso para marcar tiempos reales.",
  conexion: "No se ha podido guardar. Comprueba la conexión y vuelve a tocarlo.",
};

// Marca (con la hora del móvil) o quita (hora null) la de un paso.
// { reales, aviso }: con aviso, no se guardó y `reales` es null.
export async function guardarTiempoReal(supabase, { paso, hora }) {
  const { data, error } = await supabase.rpc("marcar_tiempo_real", { p_paso: paso, p_hora: hora || null });
  if (error) {
    const codigo = String(error.code || "");
    const aviso = codigo === "PGRST202" ? AVISOS_TIEMPO_REAL.sinSql : /autorizado/i.test(error.message || "") || codigo === "42501" ? AVISOS_TIEMPO_REAL.sinPermiso : AVISOS_TIEMPO_REAL.conexion;
    return { reales: null, aviso };
  }
  return { reales: data && typeof data === "object" ? data : {}, aviso: "" };
}
