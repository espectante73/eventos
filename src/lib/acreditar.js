import { idsDePasos } from "./horasCronograma.js";
import { enLaLlegada, LLEGADA } from "./invitados.js";

// La acreditación por QR (él, v83.2): qué enseña la pantalla del acomodador
// al leer la invitación de una familia. Lo que manda está en la base
// (acreditar_marcar); esto solo decide por dónde empezar.

// Puede marcarse: en regla (pagado y con sus datos), ya dentro para poder
// corregirlo, o en Modo Pruebas, donde no se exige nada.
export const sePuedeMarcar = (m, datos) => !datos.exigir || m.enRegla || m.presente;

// Con todos dentro, ya está hecho. Con alguno dentro, o con alguien que no
// se puede marcar, se va a elegir quiénes. Si no, «¿Vienen todos?».
export function pantallaInicial(datos) {
  const { miembros } = datos;
  if (miembros.length > 0 && miembros.every((m) => m.presente)) return "hecho";
  if (miembros.some((m) => m.presente || !sePuedeMarcar(m, datos))) return "elegir";
  return "pregunta";
}

// Marcados al elegir: los que ya están dentro o, si no hay, todos los que se
// pueden marcar (lo normal es que falte alguno: se desmarca).
export function seleccionInicial(datos) {
  const dentro = datos.miembros.filter((m) => m.presente);
  return new Set((dentro.length ? dentro : datos.miembros.filter((m) => sePuedeMarcar(m, datos))).map((m) => m.id));
}

// «Mesa 5», o las que sean si la familia estuviera repartida.
export function textoMesas(miembros) {
  const mesas = [...new Set(miembros.map((m) => m.mesa).filter((n) => n != null))].sort((a, b) => a - b);
  if (mesas.length === 0) return "Sin mesa";
  return `${mesas.length === 1 ? "Mesa" : "Mesas"} ${mesas.join(", ")}`;
}

// Lo que se oye al leer un QR con la cámara de la página (v111.3): «vale»
// si hay alguien a quien acreditar; si no (llegadas cerradas, ya
// acreditados, nadie en regla), «noVale». Un QR ajeno o que la base no
// reconoce, también «noVale» (lo decide VistaAcreditar antes).
export function senalDeLectura(datos) {
  if (!datos?.miembros) return "noVale";
  if (datos.exigir && !datos.abierta) return "noVale";
  return datos.miembros.some((m) => !m.presente && sePuedeMarcar(m, datos)) ? "vale" : "noVale";
}

export const MOTIVOS_ACREDITAR = {
  permiso: "Tu cuenta no tiene permiso para acreditar en la entrada. Pídeselo al anfitrión.",
  codigo: "Este QR no es de ninguna familia del evento.",
  cerrada: "Las llegadas todavía no están abiertas: se abren en «Día del evento».",
  regla: "Alguno de ellos no tiene el pago o sus datos completos. Avisa a su colaborador.",
};

// Por qué no vale lo que ha respondido la base al leer un QR; vacío si vale.
export function motivoDeLectura(datos, error) {
  if (error || !datos) return "No se ha podido leer. Comprueba la conexión y vuelve a leer el QR.";
  return datos.error ? MOTIVOS_ACREDITAR[datos.error] || MOTIVOS_ACREDITAR.codigo : "";
}

// Por qué no se ha guardado. Con el evento en modo local, la nube no deja
// (trg_modo_local_cerrado): el móvil está con sus datos y no en la wifi de
// allí. Sin Internet, el Mac guarda igual.
export function motivoSinGuardar(error) {
  if (/modo local/i.test(error?.message || "")) return "Hoy se acredita en la wifi del evento: conéctate a ella y vuelve a leer el QR.";
  return "No se ha podido guardar. Comprueba la conexión y vuelve a intentarlo.";
}

// ---------- La alarma de «Tiempo real» (él, v111.5) ----------
// «Cuando marque después de acreditar el siguiente tiempo, por ejemplo
// cóctel, si hay invitados sin acreditar, tiene que saltarme una alarma»:
// cuántos faltan y quiénes, por familias, para acreditarlos él si los ve en
// el local (despiste del acomodador).

const sinAcentos = (texto) =>
  String(texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

// El id del paso que va justo después de la Recepción (el que la nombra o
// habla de acreditar; si ninguno, el primero). null si no hay.
export function pasoTrasRecepcion(bloques) {
  const lista = Array.isArray(bloques) ? bloques : [];
  const i = lista.findIndex((b) => /recepcion|acredit/.test(sinAcentos(b?.texto)));
  const siguiente = (i === -1 ? 0 : i) + 1;
  return siguiente < lista.length ? idsDePasos(lista)[siguiente] : null;
}

// La familia como la entiende su QR (qr_familias, acreditar_estado): su
// grupo familiar o, sin él, su apellido. Sin el número del final.
export const claveFamiliaQr = (g) => g.grupoFamiliar || g.apellido || g.id;
const nombreFamilia = (clave) => String(clave).replace(/\s*\d+\s*$/, "");

// Los que faltan por entrar (los mismos que «Faltan» del marcador), por
// familias, en orden alfabético.
export function faltanPorEntrar(invitados, evento) {
  const familias = new Map();
  for (const g of invitados || []) {
    if (!enLaLlegada(g, evento, LLEGADA.FALTAN)) continue;
    const clave = claveFamiliaQr(g);
    if (!familias.has(clave)) familias.set(clave, { clave, nombre: nombreFamilia(clave), miembros: [] });
    familias.get(clave).miembros.push(g);
  }
  return [...familias.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

// La alarma: con el paso de después de la Recepción ya marcado y alguien
// sin entrar, { faltan, familias }; si no, null.
export function alarmaLlegadas(evento, invitados) {
  const paso = pasoTrasRecepcion(evento?.cronogramaBloques);
  if (!paso || !evento?.cronogramaReales?.[paso]) return null;
  const familias = faltanPorEntrar(invitados, evento);
  const faltan = familias.reduce((n, f) => n + f.miembros.length, 0);
  return faltan ? { faltan, familias } : null;
}
