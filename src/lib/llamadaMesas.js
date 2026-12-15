// La llamada a las mesas en la pantalla (v114, él: «llamar a los
// acomodadores según el listado de acomodadores por la pantalla después de
// las imágenes de aniversario… una pantalla para cada mesa»).
//
// - Una diapositiva por mesa, en el orden de la lista para acomodadores
//   «Por mesas» (ORDEN ACOMODACIÓN: el turno que él marca en el Plano,
//   lib/ordenSentar.js) y, al final, el EQUIPO, que se sienta el último.
// - Se pasan a mano desde el mando (Anterior / Siguiente); todas las
//   pantallas enseñan la misma a la vez.
// - Una familia repartida en dos mesas va con la que antes se sienta, como
//   en el documento, y dice en qué otra mesa está.
// - Las familias sin mesa no salen: no hay mesa a la que llamarlas.
// - Solo con la cuenta del anfitrión: los nombres y las mesas son suyos.
// - En el mando las pasa quien lleva el tiempo que las tiene programadas
//   (lib/permisoMultimedia.js).
import { filasAcomodadores } from "./familiasInvitacion";
import { ordenarPorMesas, cuentaDeMesa } from "./ordenSentar";
import { listaConY } from "./formato";
import { pasoQueSeLlama } from "./horasCronograma";

// Lo que pinta la pantalla de cada familia: el apellido (en negrita, con
// sus dos puntos), los nombres, su mesa y las otras, si está repartida.
const familia = (f) => ({ clave: f.clave, apellido: f.partes.apellido, nombres: f.partes.nombres, mesa: f.mesas[0], otras: f.mesas.slice(1) });

export function diapositivasMesas({ invitados = [], ordenFamiliares, colaboradores = [], mesas = [] } = {}) {
  const { principal, equipo } = filasAcomodadores(invitados, ordenFamiliares, colaboradores);
  const grupos = [];
  for (const f of ordenarPorMesas(principal, mesas)) {
    if (!f.mesas.length) continue;
    const ultimo = grupos.at(-1);
    if (ultimo?.numero === f.mesas[0]) ultimo.filas.push(f);
    else grupos.push({ numero: f.mesas[0], filas: [f] });
  }
  // Los de aquí: todos los que se sientan en esa mesa (sin el EQUIPO, que
  // va aparte), también los de una familia repartida que se llama con otra.
  const diapositivas = grupos.map(({ numero, filas }) => ({ numero, familias: filas.map(familia), cuenta: cuentaDeMesa(principal, numero, mesas) }));
  const delEquipo = ordenarPorMesas(equipo, mesas).filter((f) => f.mesas.length);
  if (delEquipo.length) diapositivas.push({ equipo: true, familias: delEquipo.map(familia) });
  return diapositivas;
}

// Lo que dice el mando: «Mesa 9» o «Equipo».
export const tituloDiapositiva = (d) => (!d ? "" : d.equipo ? "Equipo" : `Mesa ${d.numero}`);

// «también mesa 10» / «también mesas 10 y 11».
export const textoOtras = (otras = []) => (otras.length === 0 ? "" : `también ${otras.length === 1 ? "mesa" : "mesas"} ${listaConY(otras.map(String))}`);

// La diapositiva pedida, dentro de las que hay (null: ninguna).
export function limitarIndice(indice, total) {
  const n = Number(indice);
  if (indice == null || !Number.isFinite(n) || !(total > 0)) return null;
  return Math.min(total - 1, Math.max(0, Math.trunc(n)));
}

// El paso «Acomodación» del Cronograma: su id (el de Tiempo real), o null
// si no hay ninguno que se llame así.
export const pasoAcomodacion = (bloques) => pasoQueSeLlama(bloques, "acomod");
