// El relevo de una pantalla (v125.8, él: «si surge una emergencia, elegir
// que la pantalla 2 se comporte como la 1, porque ya lo tiene todo»). Todos
// los ordenadores llevan los mismos archivos; si uno falla, desde el mando
// se le dice a otro que haga de él.
//
// - Hacer de la 1 es SER la 1: el ordenador cambia su número (una sola
//   pieza, lib/pantallas.js) y recuerda el suyo (`propio`) para volver.
// - Nunca suenan dos: la que pierde el puesto, si lo oye, se queda
//   CALLADA (enseña lo suyo, sin sonido) hasta que se le devuelve. Gana el
//   relevo más reciente (`desde`, la hora del mando que lo ordenó).
// - Lo que no se puede evitar: una pantalla sin wifi no oye nada y sigue
//   sonando sola. El mando lo avisa antes de pedir el relevo.
import { NUMEROS_PANTALLA, OLVIDAR_PANTALLA, esAnterior, guardarNumeroPantalla, leerNumeroPantalla } from "./pantallas";

const CLAVE_RELEVO = "pantalla-evento-relevo";

// El puesto de una pantalla. `propio`: su número de siempre, si está
// haciendo de otra; `desde`: cuándo tomó el puesto (0: el de siempre).
export const puestoNormal = (numero = null) => ({ numero, propio: null, desde: 0, callada: false });

// Guardado en el ordenador, para que recargarla no deshaga el relevo. Solo
// vale si es el del número que tiene: si se cambió a mano, ya no.
export function leerPuesto(almacen = globalThis.localStorage) {
  const numero = leerNumeroPantalla(almacen);
  try {
    const r = JSON.parse(almacen?.getItem(CLAVE_RELEVO) || "null");
    if (r && r.numero === numero && NUMEROS_PANTALLA.includes(r.propio)) return { ...puestoNormal(numero), propio: r.propio, desde: Number(r.desde) || 0 };
  } catch {
    // Sin almacén o con algo ilegible: su número y ya está.
  }
  return puestoNormal(numero);
}

export function guardarPuesto(puesto, almacen = globalThis.localStorage) {
  if (puesto.numero != null) guardarNumeroPantalla(puesto.numero, almacen);
  try {
    if (puesto.propio == null) almacen?.removeItem(CLAVE_RELEVO);
    else almacen?.setItem(CLAVE_RELEVO, JSON.stringify({ numero: puesto.numero, propio: puesto.propio, desde: puesto.desde }));
  } catch {
    // Dura lo que la ventana.
  }
}

// ---------- Lo que hace una pantalla ----------

// «Que la de `aparato` haga de `numero`». A la elegida le toca el puesto; a
// la que lo tenía, callar ya.
export function alRelevar(puesto, { aparato, numero, desde } = {}, mio) {
  if (!NUMEROS_PANTALLA.includes(numero) || !aparato) return puesto;
  if (aparato !== mio) return puesto.numero === numero ? { ...puesto, callada: true } : puesto;
  if (puesto.numero === numero) return { ...puesto, desde, callada: false };
  return { numero, propio: puesto.propio ?? puesto.numero, desde, callada: false };
}

// «Se devuelve el puesto `numero`»: la que hacía de él vuelve al suyo y la
// de siempre lo recupera.
export function alDevolver(puesto, { numero, desde } = {}) {
  if (puesto.numero !== numero || numero == null) return puesto;
  return puesto.propio != null ? puestoNormal(puesto.propio) : { ...puesto, desde, callada: false };
}

// Lo que cuenta otra pantalla (cada 3 segundos): si tiene mi puesto desde
// más tarde, no oí la orden (estaba sin conexión o apagada).
export function alOir(puesto, otra) {
  if (!otra || puesto.numero == null || otra.numero !== puesto.numero || otra.callada) return puesto;
  if (!((Number(otra.puestoDesde) || 0) > puesto.desde)) return puesto;
  // Hacía de ella y la de siempre ya lo ha recuperado: a lo mío.
  if (puesto.propio != null && otra.propio == null) return puestoNormal(puesto.propio);
  return puesto.callada ? puesto : { ...puesto, callada: true };
}

// Por dónde seguir la pista al tomar el puesto: lo último que contó la que
// lo tenía y, si aún responde, lo que ha corrido desde entonces. En bucle.
// null: no se sabe (o sonaba otra): donde se dejó aquí, o el principio.
export function puntoDePista(anterior, clave, ahora = Date.now()) {
  const p = anterior?.pista;
  if (!p || p.clave !== clave || !Number.isFinite(p.posicion)) return null;
  const hace = ahora - (anterior.visto || 0);
  const corre = !p.pausado && hace < OLVIDAR_PANTALLA ? Math.max(0, hace / 1000) : 0;
  const punto = p.posicion + corre;
  return p.duracion > 0 ? punto % p.duracion : punto;
}

// ---------- Lo que ve el mando ----------

// La que tiene el puesto `n`: la que no está callada; si no hay otra, la
// callada.
export const laDelPuesto = (lista, n) => lista.find((p) => p.numero === n && !p.callada) || lista.find((p) => p.numero === n) || null;

// Los relevos en marcha: [{ numero, propio, haVuelto }]. `propio`: la que
// hace de ella (null: solo queda la callada); `haVuelto`: la de siempre ya
// responde, callada.
export function relevosDe(pantallas = {}) {
  const lista = Object.values(pantallas);
  return NUMEROS_PANTALLA.map((numero) => {
    const enElPuesto = lista.filter((p) => p.numero === numero);
    const releva = enElPuesto.find((p) => p.propio != null && !p.callada);
    const haVuelto = enElPuesto.some((p) => p.propio == null && p.callada);
    return releva || haVuelto ? { numero, propio: releva?.propio ?? null, haVuelto } : null;
  }).filter(Boolean);
}

// Quién puede hacer de `n`: las abiertas con su propio número, menos la
// principal (dejaría la noche sin sonido) y las de una versión anterior (no
// conocen la orden). `archivos`: los que tiene que tener (archivosDe).
export function suplentesDe(pantallas = {}, n, { principal, version = null, archivos = [] } = {}) {
  return Object.values(pantallas)
    .filter((p) => p.numero != null && p.numero !== n && p.numero !== principal && p.propio == null && !p.callada && (version == null || !esAnterior(p, version)))
    .sort((a, b) => a.numero - b.numero)
    .map((p) => ({ aparato: p.aparato, numero: p.numero, puedeSonar: Boolean(p.puedeSonar), faltan: cuantosFaltan(p, archivos) }));
}

// Cuántos archivos le faltan a una pantalla, según lo que cuenta.
export const cuantosFaltan = (p, archivos = []) => archivos.filter((a) => (a.tipo === "pista" ? p.hayPista : p.hay)?.[a.clave] !== true).length;

// Las de reserva que aún no pueden sonar: sin un toque, el navegador no las
// dejaría cuando hagan de la principal.
export const sinToque = (pantallas = {}, principal) =>
  [...new Set(Object.values(pantallas).filter((p) => p.numero != null && p.numero !== principal && !p.callada && p.puedeSonar === false).map((p) => p.numero))].sort((a, b) => a - b);

const juntos = (ns, articulo = "la ") => (ns.length === 1 ? `${articulo}${ns[0]}` : `${ns.slice(0, -1).map((n) => `${articulo}${n}`).join(", ")} y ${articulo}${ns.at(-1)}`);
const mayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);

export const textoSinToque = (ns, principal) =>
  ns.length === 1
    ? `${mayuscula(juntos(ns))} no podría sonar si hiciera de la ${principal}: tócala una vez («Pantalla completa»).`
    : `${mayuscula(juntos(ns))} no podrían sonar si hicieran de la ${principal}: tócalas una vez («Pantalla completa»).`;

// Lo que conviene saber de una suplente, dentro de su botón: cada cosa en
// su línea (ninguna si está lista). «Tócala»: sin un toque en esa pantalla,
// el navegador no la deja sonar.
export function notasSuplente({ puedeSonar, faltan }, seraPrincipal) {
  return [faltan > 0 && (faltan === 1 ? "Falta 1 archivo" : `Faltan ${faltan} archivos`), seraPrincipal && !puedeSonar && "Tócala una vez"].filter(Boolean);
}

// La línea del relevo, en el mando.
export function textoRelevo({ numero, propio, haVuelto }) {
  if (propio == null) return `La ${numero} está callada`;
  return haVuelto ? `La ${propio} hace de ${numero} · la ${numero} ha vuelto` : `La ${propio} hace de ${numero}`;
}
