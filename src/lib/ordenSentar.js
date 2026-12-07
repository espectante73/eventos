// «Orden para sentar» (él, v111.7: «el capitán llama a las familias no por
// apellido sino por mesas, pero en la distribución del local las más lejos
// quiero las primeras de sentar»). Él marca el turno de cada mesa en el
// Plano de mesas, tocándolas una a una; la app no mide distancias (el
// número solo dice el orden). La lista para acomodadores «Por mesas» sale
// en ese orden.
//
// Cada mesa guarda su `turnoSentar` (columna de la tabla mesas): viaja con
// ella al renumerar y en las memorias. Lo que se enseña es la POSICIÓN
// (1.º, 2.º…), no el valor guardado: al quitar una mesa o un turno no
// quedan huecos, sin tener que reescribir las demás.

// ¿Tiene turno? (null, vacío o algo raro: no).
function turnoDe(mesa) {
  const n = Number(mesa?.turnoSentar);
  return mesa?.turnoSentar != null && Number.isFinite(n) ? n : null;
}

// Mesa → su turno, 1, 2, 3…, solo las que lo tienen.
export function turnosSentar(mesas = []) {
  const con = mesas.filter((m) => turnoDe(m) != null).sort((a, b) => turnoDe(a) - turnoDe(b) || a.numero - b.numero);
  return new Map(con.map((m, i) => [m.numero, i + 1]));
}

// Tocar una mesa: sin turno, se lleva el siguiente; con turno, lo pierde
// (para corregir un toque de más). Devuelve las mesas nuevas.
export function alternarTurno(mesas, numero) {
  const mayor = Math.max(0, ...mesas.map((m) => turnoDe(m) ?? 0));
  return mesas.map((m) => (m.numero !== numero ? m : { ...m, turnoSentar: turnoDe(m) != null ? null : mayor + 1 }));
}

// «Borrar»: ninguna mesa con turno. Solo cambian las que lo tenían.
export function sinTurnos(mesas) {
  return mesas.map((m) => (turnoDe(m) != null ? { ...m, turnoSentar: null } : m));
}

// Sin la columna en la base (falta el SQL de la v111.7), no se guardaría.
export function faltaSqlTurnos(mesas = []) {
  return mesas.length > 0 && !mesas.some((m) => Object.hasOwn(m, "turnoSentar"));
}

// La lista «Por mesas»: primero las mesas con turno, en su orden; luego
// las demás, por número; dentro de una mesa, por apellido. Una familia
// repartida va con la mesa que antes se sienta, y sus mesas en ese orden.
// Sin mesa, al final. `filas`: las de filasAcomodadores (familiasInvitacion).
export function ordenarPorMesas(filas, mesas = []) {
  const turnos = turnosSentar(mesas);
  const sinTurno = turnos.size;
  const puesto = (numero) => (turnos.has(numero) ? turnos.get(numero) : sinTurno + numero);
  return filas
    .map((f) => ({ ...f, mesas: [...f.mesas].sort((a, b) => puesto(a) - puesto(b)) }))
    .sort((a, b) => {
      const pa = a.mesas.length ? puesto(a.mesas[0]) : Infinity;
      const pb = b.mesas.length ? puesto(b.mesas[0]) : Infinity;
      // A igual mesa, las que solo están en ella primero: una familia
      // repartida va detrás, en su propio bloque (lib/pdfAcomodadores.js).
      return pa - pb || a.mesas.length - b.mesas.length || a.apellido.localeCompare(b.apellido, "es");
    });
}

// Lo que dice la mesa con sus sillas (la lista para acomodadores y la
// llamada a las mesas en la pantalla): cuántos de estas `filas` se sientan
// en la mesa `numero` y cuántos sitios tiene. (Los «sin sitio propio» ni
// salen: filasAcomodadores.) Sin esa mesa en la lista de mesas, sus sitios
// son los de aquí.
export function cuentaDeMesa(filas, numero, mesas = []) {
  const aqui = filas.flatMap((f) => (f.asientos || []).filter((mesa) => mesa === numero)).length;
  const capacidad = Number(mesas.find((m) => m.numero === numero)?.capacidad);
  return { aqui, sitios: Number.isFinite(capacidad) && capacidad > 0 ? capacidad : aqui };
}
