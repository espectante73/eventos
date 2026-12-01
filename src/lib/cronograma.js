// Cronograma del día del evento: quién puede atender cada bloque. Las
// horas (cada bloque solo guarda cuántos MINUTOS dura, y la hora de cada
// uno sale sola sumando los anteriores a la hora de inicio) viven en
// lib/horasCronograma.js; el dibujo, en components/CronogramaVertical.jsx
// (v108.1, en vertical: sustituye a la imagen horizontal en un lienzo).
import { mismaPersona, fichaDelColaborador } from "./edicionInvitados";

// Las horas, en su propio archivo: también las usa el calendario, en el
// servidor.
export { calcularHorasAbsolutas, horaFinCronograma, duracionCorta } from "./horasCronograma";

// ---------- Quién puede atender un bloque ----------
//
// Son DOS listas que se solapan: los colaboradores y los invitados con
// algún rol de trabajo (acomodador, etc.). Un colaborador casi siempre es
// también invitado, así que quien era las dos cosas salía dos veces. Lo
// cazó él el 2026-09-24: "tiene los nombres duplicados cuando son
// acomodadores".
//
// Aquí se juntan en una sola fila por persona. El id que manda es el del
// COLABORADOR, porque es el que los bloques ya venían guardando; el del
// invitado se queda de alias, para que lo guardado antes de juntarlos
// siga saliendo marcado.
export function personasAsignables(colaboradores, invitadosConRol, responsablesRol = {}) {
  const etiquetaRoles = (g) =>
    (g.rolesTrabajo || []).map((r) => (responsablesRol[r] === g.id ? `★ ${r}` : r));

  const yaListados = new Set();
  const personas = (colaboradores || []).map((c) => {
    // El enlace explícito manda, pero casi ningún colaborador lo tiene:
    // se crean escribiendo el nombre, no eligiendo una ficha de invitado.
    // Por eso hay segundo camino, por nombre y apellido (él, 2026-09-24:
    // los mismos cinco seguían duplicados después del primer arreglo).
    const conRol = invitadosConRol || [];
    const comoInvitado =
      (c.invitadoId ? conRol.find((g) => g.id === c.invitadoId) : null) ||
      conRol.find((g) => mismaPersona(fichaDelColaborador(c), g));
    if (comoInvitado) yaListados.add(comoInvitado.id);
    return {
      id: c.id,
      nombre: c.nombre,
      roles: comoInvitado ? etiquetaRoles(comoInvitado) : [],
      alias: comoInvitado ? [comoInvitado.id] : [],
    };
  });

  for (const g of invitadosConRol || []) {
    if (yaListados.has(g.id)) continue;
    // Con su apellido, como los colaboradores: el colaborador guarda el
    // nombre ya escrito "Apellido, Nombre" y el invitado lo tiene en dos
    // campos. Sin esto, quien solo es invitado salía con el nombre de
    // pila suelto (él, 2026-09-24: "¿por qué Omar no sale con su
    // apellido como los demás?").
    const apellido = String(g.apellido || "").trim();
    personas.push({
      id: g.id,
      nombre: apellido ? `${apellido}, ${g.nombre}` : g.nombre,
      roles: etiquetaRoles(g),
      alias: [],
    });
  }
  // Una sola lista ordenada, no los colaboradores primero y los demás
  // detrás: quien la lee busca un nombre, no de dónde sale.
  return personas.sort((a, b) => String(a.nombre).localeCompare(String(b.nombre), "es"));
}

export function estaAsignada(asignados, persona) {
  const actuales = Array.isArray(asignados) ? asignados : [];
  return actuales.some((id) => id === persona.id || (persona.alias || []).includes(id));
}

// Marcar o desmarcar a una persona. Al marcarla se queda SOLO su id
// principal: si ese bloque traía guardado el id de invitado de cuando
// eran dos filas, se sustituye en vez de dejar los dos dentro.
export function alternarPersonaAsignada(asignados, persona) {
  const actuales = Array.isArray(asignados) ? asignados : [];
  const suyos = [persona.id, ...(persona.alias || [])];
  const sinEsaPersona = actuales.filter((id) => !suyos.includes(id));
  return estaAsignada(actuales, persona) ? sinEsaPersona : [...sinEsaPersona, persona.id];
}
