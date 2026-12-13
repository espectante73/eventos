// «Baja de última hora» (él, v123: «5 no fueron en el último minuto… ese
// dinero no se va a devolver, como haría cualquier otra entidad… no pueden
// contar como que asistieron»). Lo marca el anfitrión en la Lista, en
// «Editar», junto a «Confirm.»: qué cuenta y qué no, en esBajaUltimaHora
// (lib/invitados.js).
//
// Marcar: deja de estar confirmado, pasa a «No asiste» con la marca de baja
// y pierde la mesa, como quien dice que no al cobrar (respuestaImpago). Y se
// pregunta si se queda su entrada pagada: «Sí», pagado (su dinero sigue en
// «Entra» y el local cuenta su cubierto); «No», sin pagar (se le devolvió).
// Así se registra también a quien se borró de la Lista y se vuelve a poner.
//
// Quitar: vuelve a estar confirmado, sin mesa (no se sabe cuál era).
//
// Va por familia (norma 11): si en su familia hay alguien más a quien le
// afecte, la pantalla pregunta antes con Sí/No si es para toda la familia.
import { claveFamilia, esBajaUltimaHora, loInvitaElEvento } from "./invitados";
import { listaConY, nombreCompleto } from "./formato";

// A quién toca: la persona o, con `familia`, también los de su familia que
// están confirmados (al marcar) o de baja (al quitar).
export function aQuienBaja(invitados = [], id, familia = false) {
  const g = invitados.find((x) => x.id === id);
  if (!g) return [];
  const marcar = !esBajaUltimaHora(g);
  const clave = claveFamilia(g);
  const leToca = (x) => (marcar ? x.confirmado : esBajaUltimaHora(x));
  return familia && clave ? invitados.filter((x) => x.id === id || (leToca(x) && claveFamilia(x) === clave)) : [g];
}

const NO_ESTA = "No se encuentra a esa persona en la Lista: vuelve a abrirla.";

// Marca la baja. `pagada`: si se queda su entrada pagada. Devuelve
// { invitados, aviso }.
export function marcarBaja(invitados = [], id, { familia = false, pagada = false } = {}) {
  if (!invitados.some((x) => x.id === id)) return { invitados, aviso: NO_ESTA };
  const ids = new Set(aQuienBaja(invitados, id, familia).map((x) => x.id));
  return {
    invitados: invitados.map((x) =>
      ids.has(x.id)
        ? {
            ...x,
            confirmado: false,
            noAsiste: true,
            bajaUltimaHora: true,
            mesa: null,
            // A quien invita el evento la base lo deja pagado siempre.
            pagado: loInvitaElEvento(x) || Boolean(pagada),
            pagoPendienteHasta: null,
            plazosPago: 0,
          }
        : x
    ),
    aviso: "",
  };
}

// Quita la baja: vuelve a estar confirmado, sin mesa.
export function quitarBaja(invitados = [], id, { familia = false } = {}) {
  if (!invitados.some((x) => x.id === id)) return { invitados, aviso: NO_ESTA };
  const cambian = aQuienBaja(invitados, id, familia);
  const ids = new Set(cambian.map((x) => x.id));
  const varios = cambian.length > 1;
  return {
    invitados: invitados.map((x) => (ids.has(x.id) ? { ...x, confirmado: true, noAsiste: false, bajaUltimaHora: false } : x)),
    aviso: varios ? "Vuelven a estar confirmados, sin mesa: ponles una en Acomodación." : "Vuelve a estar confirmado, sin mesa: ponle una en Acomodación.",
  };
}

// La primera pregunta (normas 9 y 11): si en su familia hay alguien más a
// quien le afecte, «¿… de toda la familia?», y «No» es solo a esa persona.
// Sin nadie más, `familia: false` y, al marcar, se pasa directamente a la del
// dinero (preguntaPagoBaja).
export function preguntaBaja(invitados = [], id) {
  const g = invitados.find((x) => x.id === id);
  if (!g) return null;
  const marcar = !esBajaUltimaHora(g);
  const otros = aQuienBaja(invitados, id, true).filter((x) => x.id !== id);
  const quien = nombreCompleto(g);
  const todos = listaConY([g, ...otros].map(nombreCompleto));
  if (marcar) {
    return otros.length === 0
      ? { marcar, familia: false }
      : {
          marcar,
          familia: true,
          titulo: "¿Baja de última hora de toda la familia?",
          texto: `${todos} no fueron a última hora.\nCon «No», solo ${quien}.`,
        };
  }
  return otros.length === 0
    ? { marcar, familia: false, titulo: "¿Quitar la baja de última hora?", texto: `${quien} vuelve a estar confirmado, sin mesa.` }
    : {
        marcar,
        familia: true,
        titulo: "¿Quitarla a toda la familia?",
        texto: `${todos} vuelven a estar confirmados, sin mesa.\nCon «No», solo ${quien}.`,
      };
}

// La pregunta del dinero, al marcar: «Sí», se queda pagada; «No», se le
// devolvió. `familia`: la respuesta de la pregunta anterior.
export function preguntaPagoBaja(invitados = [], id, familia = false) {
  const quienes = aQuienBaja(invitados, id, familia);
  if (quienes.length === 0) return null;
  const varios = quienes.length > 1;
  const todos = listaConY(quienes.map(nombreCompleto));
  return varios
    ? {
        titulo: "¿Se quedan sus entradas pagadas?",
        texto: `${todos} no fueron a última hora.\nCon «Sí», su dinero sigue en las cuentas y el local cuenta sus cubiertos. Con «No», se les devolvió.`,
      }
    : {
        titulo: "¿Se queda su entrada pagada?",
        texto: `${todos} no fue a última hora.\nCon «Sí», su dinero sigue en las cuentas y el local cuenta su cubierto. Con «No», se le devolvió.`,
      };
}

// Sin el SQL de la v123 la base no lo guarda: las filas no traen la columna.
export const faltaSqlBaja = (invitados = []) => invitados.length > 0 && !invitados.some((g) => "bajaUltimaHora" in g);
