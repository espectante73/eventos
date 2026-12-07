// Las familias tal como las dice la invitación: quiénes son, en qué orden
// se nombran y en qué mesa están. Una sola pieza para la invitación
// (useMotorInvitaciones) y la lista impresa de acomodadores (él, v54.1),
// para que digan siempre lo mismo (norma 7).
import { listaConY } from "./formato";
import { familiaListaParaInvitacion, comoColaborador, esAcomodador } from "./invitados";
import { requisitosActivos } from "./modoPruebas";
import { sinSitioPropio } from "./mesas";

// Si el anfitrión reordenó los nombres a mano (p.ej. esposo primero),
// se respeta ese orden; los que falten en él (recién confirmados) van
// al final, en su orden normal.
function ordenarConfirmados(confirmados, ordenIds) {
  if (!ordenIds || ordenIds.length === 0) return confirmados;
  const porId = Object.fromEntries(confirmados.map((m) => [m.id, m]));
  const ordenados = ordenIds.map((id) => porId[id]).filter(Boolean);
  const idsOrdenados = new Set(ordenIds);
  const resto = confirmados.filter((m) => !idsOrdenados.has(m.id));
  return [...ordenados, ...resto];
}

// Por qué una familia aún no tiene invitación (él, v90.8: «no me cuadran los
// números»): nadie confirmado, o confirmados sin pagar o sin mesa. Vacío si
// está lista. Mismos requisitos que familiaListaParaInvitacion. Cada motivo
// con su `tipo`, que decide su color en la pantalla (él, v90.9: «sin pagar y
// sin mesa en distinto color»).
export function motivosNoLista(miembros, confirmados, evento) {
  if (confirmados.length === 0) {
    if (!miembros.every((m) => m.noAsiste)) return [{ tipo: "confirmar", texto: "Sin confirmar" }];
    return [{ tipo: "noAsiste", texto: miembros.length === 1 ? "No asiste" : "No asisten" }];
  }
  if (!requisitosActivos(evento)) return [];
  const sinPagar = confirmados.filter((m) => !m.pagado).length;
  const sinMesa = confirmados.filter((m) => !m.mesa).length;
  return [
    sinPagar > 0 && { tipo: "pago", texto: `Sin pagar ${sinPagar}` },
    sinMesa > 0 && { tipo: "mesa", texto: `Sin mesa ${sinMesa}` },
  ].filter(Boolean);
}

// Todas las familias, con sus confirmados ya en el orden de la invitación.
export function familiasDelEvento(invitados, ordenFamiliares = {}, evento) {
  const grupos = {};
  invitados.forEach((g) => {
    const clave = g.grupoFamiliar || g.apellido || g.id;
    (grupos[clave] = grupos[clave] || []).push(g);
  });
  return Object.entries(grupos).map(([clave, miembros]) => {
    const confirmados = ordenarConfirmados(
      miembros.filter((m) => m.confirmado),
      ordenFamiliares?.[clave]?.orden
    );
    // El apellido de la familia, el de la PRIMERA persona que nombra la
    // invitación (las flechas de Invitaciones lo cambian). Antes, el del
    // primero de la Lista, que va por orden alfabético: en la familia
    // Gatell, una Fernández iba delante y la invitación decía «Fernández»
    // (él, v109.6). No el grupo familiar: puede ser un código («Luis03»).
    const nombrado = confirmados.find((m) => String(m.apellido || "").trim()) || miembros.find((m) => String(m.apellido || "").trim());
    return {
      clave,
      apellido: nombrado?.apellido || clave,
      confirmados,
      invitacionEnviada: Boolean(ordenFamiliares?.[clave]?.invitacionEnviada),
      invitacionEnviadaEn: ordenFamiliares?.[clave]?.invitacionEnviadaEn || null,
      listaParaInvitacion: familiaListaParaInvitacion(confirmados, evento),
      miembros: miembros.length,
      motivos: motivosNoLista(miembros, confirmados, evento),
    };
  });
}

// "Fariña: Benito, Meritxell y Pablo": la primera línea de la etiqueta.
// En dos partes para quien pinta el apellido en negrita (la llamada a las
// mesas en la pantalla, v114): los dos puntos, con el apellido (él: «:, OK»).
export function partesFamilia(apellido, nombres) {
  return { apellido: `${apellido}:`, nombres: listaConY(nombres) };
}

export function lineaFamilia(apellido, nombres) {
  const p = partesFamilia(apellido, nombres);
  return `${p.apellido} ${p.nombres}`;
}

// La mesa (o mesas, si la familia está repartida) y cuántos son. La
// invitación lo escribe con palabras; la lista de acomodadores, con iconos.
export function mesasYCantidad(familia) {
  return {
    mesas: [...new Set(familia.confirmados.map((m) => m.mesa).filter(Boolean))],
    cantidad: familia.confirmados.length,
  };
}

// ¿Trabaja de acomodador? `esAcomodador`, en lib/invitados.js.

// La lista para acomodadores (él, v63.4): una fila por familia con algún
// confirmado, haya pagado o no, de la A a la Z. Aparte, el EQUIPO: las
// familias de los colaboradores y de los acomodadores, que se sientan los
// últimos. Colaborador = su cuenta enlazada a su ficha (`invitadoId`); los
// que no lo están los encuentra la Revisión.
// Los «sin sitio propio» (v110.9) no salen (él, v112.6: «no aparecen en la
// acomodación porque no estarán en ese momento, solo vienen a bailar»).
export function filasAcomodadores(invitados, ordenFamiliares, colaboradores = []) {
  const filas = familiasDelEvento(invitados, ordenFamiliares)
    .map((f) => ({ ...f, confirmados: f.confirmados.filter((m) => !sinSitioPropio(m)) }))
    .filter((f) => f.confirmados.length > 0)
    .map((f) => ({
      clave: f.clave,
      apellido: f.apellido,
      linea: lineaFamilia(f.apellido, f.confirmados.map((m) => m.nombre)),
      partes: partesFamilia(f.apellido, f.confirmados.map((m) => m.nombre)),
      ...mesasYCantidad(f),
      // La mesa de cada uno, para la mesa con sus sillas de la lista por
      // mesas (v112.6).
      asientos: f.confirmados.map((m) => m.mesa ?? null),
      equipo: f.confirmados.some((m) => comoColaborador(m, colaboradores) || esAcomodador(m)),
    }))
    .sort((a, b) => a.apellido.localeCompare(b.apellido, "es"));
  return { principal: filas.filter((f) => !f.equipo), equipo: filas.filter((f) => f.equipo) };
}
