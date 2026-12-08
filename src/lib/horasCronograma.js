// Las horas del cronograma, sin nada más: las usan la app y la ruta del
// calendario (api/_calendario.js), que corre en el servidor y no puede
// cargar el resto de lib/cronograma.js. Por eso aquí no se importa nada.
//
// Cada bloque solo guarda cuántos MINUTOS dura: la hora de cada uno se
// calcula sola sumando las duraciones anteriores a la hora de inicio.

export function sumarMinutos(horaBase, minutos) {
  const [h, m] = String(horaBase || "0:00").split(":").map(Number);
  let total = ((h || 0) * 60 + (m || 0) + minutos) % (24 * 60);
  if (total < 0) total += 24 * 60;
  const hh = Math.floor(total / 60);
  const mm = total % 60;
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

// Hora absoluta de INICIO de cada bloque -- nunca se escribe a mano.
export function calcularHorasAbsolutas(horaInicio, bloques) {
  const horas = [];
  let acumulado = 0;
  (bloques || []).forEach((b) => {
    horas.push(sumarMinutos(horaInicio, acumulado));
    acumulado += Number(b.duracionMin) || 0;
  });
  return horas;
}

// El FIN ESTIMADO del evento (v107.4, él: «hora de fin unificada, es
// estimado»): el inicio más todos los minutos de los bloques. Es la única
// hora de fin: la usan el Cronograma, el calendario de los invitados y la
// encuesta. "" si no hay cronograma.
export function horaFinCronograma(horaInicio, bloques) {
  if (!/^\d{1,2}:\d{2}$/.test(String(horaInicio || "").trim()) || !(bloques || []).length) return "";
  const total = bloques.reduce((s, b) => s + (Number(b.duracionMin) || 0), 0);
  return sumarMinutos(String(horaInicio).trim(), total);
}

// «25 min», «1 h», «1 h 30»: cuánto dura un paso, corto para que quepa en
// la columna de las horas del Cronograma (y el mismo en su desplegable).
export function duracionCorta(minutos) {
  const m = Math.max(0, Math.round(Number(minutos) || 0));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  return m % 60 ? `${h} h ${m % 60}` : `${h} h`;
}

// ---- Cómo se nombra cada paso (para la encuesta y los tiempos reales) ----
// Los bloques no tienen id: un paso se reconoce por su NOMBRE, sin
// mayúsculas ni tildes («paso:picoteo cena»). Renombrar un paso deja sin
// contar lo guardado con el nombre viejo.
export const PREFIJO_PASO = "paso:";
export const ID_FIN = "fin";
const normalizarPaso = (texto) =>
  String(texto || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
export const idDePaso = (texto) => `${PREFIJO_PASO}${normalizarPaso(texto)}`;

// Los ids de todos los bloques, en orden. Dos con el mismo nombre no
// comparten su hora real: el segundo lleva «#2».
export function idsDePasos(bloques) {
  const vistos = {};
  return (bloques || []).map((b) => {
    const id = idDePaso(b?.texto);
    vistos[id] = (vistos[id] || 0) + 1;
    return vistos[id] > 1 ? `${id}#${vistos[id]}` : id;
  });
}

// El id (el de Tiempo real) del primer paso cuyo nombre lleva `palabra`,
// sin tildes ni mayúsculas, o null si no hay ninguno: «Acomodación» enciende
// «Mesas» (v114.1) y «Cóctel» apaga el marcador de la pantalla (v115).
export function pasoQueSeLlama(bloques, palabra) {
  const lista = Array.isArray(bloques) ? bloques : [];
  const buscada = normalizarPaso(palabra);
  const i = lista.findIndex((b) => normalizarPaso(b?.texto).includes(buscada));
  return i === -1 ? null : idsDePasos(lista)[i];
}
