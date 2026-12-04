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
