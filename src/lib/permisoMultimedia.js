// El permiso «Multimedia», uno solo (v126.2, paso 5 de la reforma «el mando
// marca el tiempo real», hablado con él). Antes eran cuatro que se pisaban
// —Multimedia, Marcar tiempos reales, Llamar a las mesas y Poner el
// marcador—: se podía marcar un tiempo y que las pantallas no se movieran.
//
// Ahora se da de dos maneras:
// - TODO el mando, como el anfitrión (la Programación sigue siendo suya).
// - SOLO los tiempos o las sorpresas que él marque: el capitán de
//   acomodadores, «3 · Acomodación» y nada más (con su paso de las mesas).
// No se elige pantalla: un tiempo las mueve todas a la vez.
//
// Quien lleva un tiempo lo marca también en Tiempo real: es lo mismo
// (CLAUDE.md 1.11.8). El fin de la noche lo marca quien lleva el último.
//
// Se guarda en la lista de siempre, colaboradores.permisos: «multimedia», o
// una clave por botón («multimedia:tiempo:2», «multimedia:sorpresa:fotos1»),
// con la `clave` de cada pieza (lib/programacion.js), que no cambia al
// renombrarla ni al moverla. La base mira lo mismo: puede_usar_canal y
// marcar_tiempo_real.
import { PERMISOS, ETIQUETAS_PERMISOS, PREFIJO_MULTIMEDIA, PERMISOS_MULTIMEDIA_DE_ANTES as DE_ANTES, esDeMultimedia, ordenarPermisos } from "./permisos";
import { tiemposDe, sorpresasDe } from "./programacion";
import { idsDePasos, ID_FIN } from "./horasCronograma";
import { pasoAcomodacion } from "./llamadaMesas";
import { pasoAcreditacion } from "./tiempoRealEnPantalla";
import { listaConY } from "./formato";

export const clavePieza = (pieza) => `${PREFIJO_MULTIMEDIA}${pieza.tipo}:${pieza.clave}`;

const listaDe = (permisos) => (Array.isArray(permisos) ? permisos : []);

// Los tres permisos de antes, dichos con los de ahora: «Marcar tiempos
// reales», todos los tiempos; «Llamar a las mesas», la Acomodación; «Poner
// el marcador», la Acreditación. Lo mismo que hace el SQL de la v126.2 con
// quien ya los tenía: aquí, para que nadie se quede fuera hasta que se suba.
function piezasDeAntes(permisos, evento, tiempos) {
  const ids = idsDePasos(evento?.cronogramaBloques || []);
  const enElPaso = (id) => tiempos.filter((t) => id && ids[t.indice] === id);
  return [
    ...(permisos.includes(DE_ANTES.TIEMPOS_REALES) ? tiempos : []),
    ...(permisos.includes(DE_ANTES.LLAMAR_MESAS) ? enElPaso(pasoAcomodacion(evento?.cronogramaBloques)) : []),
    ...(permisos.includes(DE_ANTES.MARCADOR_PANTALLA) ? enElPaso(pasoAcreditacion(evento?.cronogramaBloques)) : []),
  ];
}

// Lo que lleva alguien en Multimedia:
// - todo: el mando entero.
// - lleva(pieza): si ese tiempo, esa sorpresa o el Piloto es suyo.
// - tiempos, sorpresas: los suyos, en el orden del mando.
// - alguno: si tiene algo que tocar (si no, ni ve «Multimedia»).
// - pasos: los ids de Tiempo real que puede marcar.
export function multimediaDe({ esAnfitrion = false, colaborador = null, evento = null } = {}) {
  const permisos = listaDe(colaborador?.permisos);
  const todo = Boolean(esAnfitrion) || permisos.includes(PERMISOS.MULTIMEDIA);
  const todosLosTiempos = tiemposDe(evento);
  const suyas = new Set([...permisos, ...piezasDeAntes(permisos, evento, todosLosTiempos).map(clavePieza)]);
  const lleva = (pieza) => Boolean(pieza) && (todo || suyas.has(clavePieza(pieza)));
  const tiempos = todosLosTiempos.filter(lleva);
  const sorpresas = sorpresasDe(evento).filter(lleva);
  const ids = idsDePasos(evento?.cronogramaBloques || []);
  return {
    todo,
    lleva,
    tiempos,
    sorpresas,
    alguno: todo || tiempos.length + sorpresas.length > 0,
    pasos: [...tiempos.map((t) => ids[t.indice]), ...(lleva(todosLosTiempos.at(-1)) ? [ID_FIN] : [])],
  };
}

// ---------- Darlo y quitarlo (la ventana Permisos) ----------

// Todo el mando, o nada. Con todo, los botones sueltos sobran: al quitarlo
// no puede quedar alguno por debajo sin que se vea.
export function ponerTodo(permisos, si) {
  const resto = listaDe(permisos).filter((p) => !esDeMultimedia(p));
  return si ? [...resto, PERMISOS.MULTIMEDIA] : resto;
}

// Da o quita un botón. Lo que hubiera de antes pasa a escribirse con las
// claves de ahora, y los botones que ya no existen se van.
export function alternarPieza(permisos, evento, pieza) {
  const { todo, tiempos, sorpresas } = multimediaDe({ colaborador: { permisos }, evento });
  const clave = clavePieza(pieza);
  const suyas = todo ? [] : [...tiempos, ...sorpresas].map(clavePieza);
  const quedan = suyas.includes(clave) ? suyas.filter((c) => c !== clave) : [...suyas, clave];
  return [...listaDe(permisos).filter((p) => !esDeMultimedia(p)), ...quedan];
}

// ---------- Cómo se dice ----------

// Los permisos de alguien, para leerlos: en el orden de Permisos, y los
// botones de Multimedia en uno solo, «Multimedia (solo «3 · Acomodación»)».
export function etiquetasDePermisos(permisos, evento) {
  const lista = listaDe(permisos);
  const { todo, alguno, tiempos, sorpresas } = multimediaDe({ colaborador: { permisos: lista }, evento });
  const otros = lista.filter((p) => !esDeMultimedia(p));
  const solo = [...tiempos, ...sorpresas].map((x) => `«${x.rotulo}»`);
  const deMultimedia = todo
    ? ETIQUETAS_PERMISOS[PERMISOS.MULTIMEDIA]
    : `Multimedia (solo ${listaConY(solo)})`;
  return ordenarPermisos(alguno ? [...otros, PERMISOS.MULTIMEDIA] : otros).map((p) => (p === PERMISOS.MULTIMEDIA ? deMultimedia : ETIQUETAS_PERMISOS[p] || p));
}
