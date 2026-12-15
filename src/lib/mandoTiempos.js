// El mando de Multimedia por tiempos (v125.5, paso 2.1 de la reforma «el
// mando marca el tiempo real»; CLAUDE.md 1.11, regla 8). Un botón por cada
// tiempo del Cronograma, uno por sorpresa y el Piloto automático; al tocar
// uno, cada pantalla hace lo que tiene programado (lib/programacion.js) y
// solo la principal suena.
//
// - La orden lleva la pieza ENTERA (lo que se ve en cada pantalla y qué
//   suena), no su nombre: así obedece igual una pantalla que leyó el evento
//   hace un minuto.
// - Un tiempo va en bucle (su vídeo y su pista) y no se acaba solo. Una
//   sorpresa se pone encima y, al acabar, entra el Piloto automático (él:
//   «sale siempre que no haya nada mandado»): por eso lo lleva dentro.
// - Tocar un tiempo lo apunta también en Tiempo real (el día del evento o
//   en Modo Pruebas). Los saltados, a la vez: duran 0, que es lo que pasó.
//   Volver a uno anterior borra las marcas de después (él: «mejor que se
//   corrija si yo corrijo»).
import { NUMEROS_PANTALLA, horaDeArranque } from "./pantallas";
import { VIDEO_REPOSO } from "./ventanaMusica";
import { IMAGEN_VIDEO, IMAGEN_MESAS, IMAGEN_MARCADOR, IMAGEN_SIGUE, AUDIO_MEZCLA, AUDIO_VIDEO, tiemposDe, pilotoDe, sorpresasDe } from "./programacion";
import { idsDePasos, ID_FIN } from "./horasCronograma";
import { turnoDeMarcas, horaDeReal, marcasAbiertas } from "./tiemposReales";
import { laDelPuesto } from "./relevoPantallas";

// ---------- La orden ----------

const copiaDe = (pieza) => ({
  tipo: pieza.tipo,
  clave: pieza.clave,
  titulo: pieza.titulo,
  rotulo: pieza.rotulo,
  indice: pieza.indice ?? null,
  imagenes: { ...pieza.imagenes },
  audio: pieza.audio,
  principal: pieza.principal,
});

// Lo que se manda a las pantallas al tocar una pieza. La sorpresa lleva lo
// que viene al acabar: el Piloto automático.
export function momentoDe(pieza, evento = null) {
  if (!pieza) return null;
  const momento = copiaDe(pieza);
  if (pieza.tipo === "sorpresa") momento.alAcabar = copiaDe(pilotoDe(evento));
  return momento;
}

// Las piezas del mando, en su orden: los tiempos, las sorpresas y el Piloto.
export const piezasDelMando = (evento) => ({ tiempos: tiemposDe(evento), sorpresas: sorpresasDe(evento), piloto: pilotoDe(evento) });

// ---------- Lo que hace cada pantalla ----------

// Qué hace la pantalla `numero` con un momento: { sigue, video, bucle,
// mesas, marcador, sonido, pista }.
// - sigue: una sorpresa con «Sigue igual» aquí: no cambia lo que se ve.
// - video: la clave del vídeo (el de la pieza o, debajo de las mesas, del
//   marcador y del Piloto, el Piloto automático).
// - sonido: solo en la principal: "pista" (la de la pieza, en bucle),
//   "video" (el del vídeo que enseña) o null.
// `callada`: otra hace de ella (lib/relevoPantallas.js): lo suyo, sin sonido.
export function planDePantalla(momento, numero, { callada = false } = {}) {
  if (!momento) return null;
  const imagen = momento.imagenes?.[numero];
  let plan;
  if (momento.tipo === "sorpresa") plan = imagen === IMAGEN_SIGUE ? { sigue: true } : { video: momento.clave, bucle: false };
  else if (momento.tipo === "piloto") plan = { video: VIDEO_REPOSO };
  else if (imagen === IMAGEN_VIDEO) plan = { video: momento.clave };
  else plan = { video: VIDEO_REPOSO, mesas: imagen === IMAGEN_MESAS, marcador: imagen === IMAGEN_MARCADOR };
  const completo = { sigue: false, video: null, bucle: true, mesas: false, marcador: false, ...plan };
  const esPrincipal = numero === momento.principal && !callada;
  const sonido = !esPrincipal
    ? null
    : momento.audio === AUDIO_MEZCLA
      ? "pista"
      : momento.audio === AUDIO_VIDEO && completo.video === momento.clave
        ? "video"
        : null;
  return { ...completo, sonido, pista: sonido === "pista" ? momento.clave : null };
}

// ---------- Tiempo real ----------

// Las marcas que hay que poner o quitar para que Tiempo real diga que se
// está en el tiempo `indice`: [{ paso, hora, anterior }] en el orden en que
// se mandan (marcar_tiempo_real, una a una). `ahora`: en milisegundos; la
// hora de cada marca, en ISO (null = quitarla). Las saltadas, un milisegundo
// detrás de otra: con la misma hora, la base no sabría cuál es la última al
// quitarlas.
export function marcasParaIr(bloques, reales, indice, ahora = Date.now()) {
  const lista = Array.isArray(bloques) ? bloques : [];
  if (!Number.isInteger(indice) || indice < 0 || indice >= lista.length) return [];
  const todos = [...idsDePasos(lista), ID_FIN];
  const marcas = reales && typeof reales === "object" ? reales : {};
  const { ultimo } = turnoDeMarcas(todos, marcas);
  const pasos = [];
  if (indice > ultimo) {
    for (let j = ultimo + 1; j <= indice; j++) {
      pasos.push({ paso: todos[j], hora: new Date(ahora + j - ultimo - 1).toISOString(), anterior: j > 0 ? todos[j - 1] : null });
    }
  } else {
    for (let j = ultimo; j > indice; j--) if (marcas[todos[j]]) pasos.push({ paso: todos[j], hora: null, anterior: null });
  }
  return pasos;
}

// «19:58»: la hora real de un tiempo, o "" si no tiene.
export function horaDeTiempo(bloques, reales, indice) {
  const id = idsDePasos(Array.isArray(bloques) ? bloques : [])[indice];
  return id && reales?.[id] ? horaDeReal(reales[id]) : "";
}

// Desde cuándo se está en un tiempo: su hora real si ya está marcado
// (volver a él no lo vuelve a empezar: la misma hora que dice Tiempo real)
// o, si no, ahora.
export function desdeDeTiempo(evento, indice, ahora = Date.now()) {
  const id = idsDePasos(evento?.cronogramaBloques || [])[indice];
  const real = id && marcasAbiertas(evento, ahora) ? evento?.cronogramaReales?.[id] : null;
  return real || new Date(ahora).toISOString();
}

// El mando y Tiempo real son lo mismo (CLAUDE.md 1.11.8): marcar un paso en
// el Cronograma manda la misma orden que tocarlo en el mando. El fin, nada.
export function ordenAlMarcar(evento, id, ahora = Date.now()) {
  const ids = idsDePasos(evento?.cronogramaBloques || []);
  const indice = ids.indexOf(id);
  if (indice < 0) return null;
  const tiempo = tiemposDe(evento)[indice];
  return ["momento", { ...momentoDe(tiempo, evento), desde: new Date(ahora).toISOString() }, { a: horaDeArranque(ahora) }];
}

// Y quitar la última marca es volver atrás, como en el mando: las pantallas,
// al tiempo que queda marcado (desde su hora real); sin ninguno, el Piloto.
// Quitar el fin, nada: siguen en el último tiempo. `evento`, con las marcas
// de ANTES de quitarla.
export function ordenAlDesmarcar(evento, id, ahora = Date.now()) {
  const ids = idsDePasos(evento?.cronogramaBloques || []);
  if (!ids.includes(id)) return null;
  const quedan = { ...(evento?.cronogramaReales || {}) };
  delete quedan[id];
  const { ultimo } = turnoDeMarcas(ids, quedan);
  if (ultimo < 0) return ["momento", { ...momentoDe(pilotoDe(evento), evento), desde: new Date(ahora).toISOString() }, { a: horaDeArranque(ahora) }];
  const desde = desdeDeTiempo({ ...evento, cronogramaReales: quedan }, ultimo, ahora);
  return ["momento", { ...momentoDe(tiemposDe(evento)[ultimo], evento), desde }, { a: horaDeArranque(ahora) }];
}

// ---------- Lo que enseña el mando ----------

// Lo que más cuentan las pantallas (si alguna se quedó atrás).
function masContado(lista, clave) {
  const cuenta = new Map();
  let mejor = null;
  for (const p of lista) {
    const v = clave(p);
    if (v == null) continue;
    cuenta.set(v, (cuenta.get(v) || 0) + 1);
    if (mejor === null || cuenta.get(v) > cuenta.get(mejor)) mejor = v;
  }
  return mejor;
}

// Lo que cuenta cada pantalla, resumido para el mando. `pantallas`: las
// vigentes (lib/pantallas.js); `piezas`: piezasDelMando; `principal`: la
// de la Programación.
// - tiempo: el tiempo en que se está { clave, rotulo, indice, desde }.
// - momento: lo que se ve ahora { tipo, clave } (un tiempo, una sorpresa
//   encima o el Piloto).
// - cajas: por cada número, lo que enseña ("Sin abrir" si no está).
export function resumenMando(pantallas = {}, piezas = { tiempos: [], sorpresas: [], piloto: null }, principal = NUMEROS_PANTALLA[0]) {
  const lista = Object.values(pantallas);
  const claveTiempo = masContado(lista, (p) => p.tiempo?.clave);
  const tiempo = claveTiempo == null ? null : lista.find((p) => p.tiempo?.clave === claveTiempo).tiempo;
  const deLaPrincipal = laDelPuesto(lista, principal);
  const claveMomento = (p) => (p.momento ? `${p.momento.tipo}:${p.momento.clave}` : null);
  const elegido = (deLaPrincipal && claveMomento(deLaPrincipal)) || masContado(lista, claveMomento);
  const momento = elegido ? lista.find((p) => claveMomento(p) === elegido).momento : null;
  const titulos = new Map(piezas.sorpresas.map((s) => [s.clave, s.titulo]));
  const texto = (p) => {
    if (p.muestra === "mesas") return "Mesas";
    if (p.muestra === "marcador") return "Marcador";
    if (!p.poniendo || p.poniendo === VIDEO_REPOSO) return "Piloto";
    return titulos.get(p.poniendo) || "Vídeo";
  };
  const cajas = NUMEROS_PANTALLA.map((n) => {
    const p = laDelPuesto(lista, n);
    // La que se fue a hacer de otra, lo dice en su sitio.
    const fuera = p ? null : lista.find((x) => x.propio === n);
    return { numero: n, abierta: Boolean(p), texto: p ? texto(p) : fuera ? `Hace de ${fuera.numero}` : "Sin abrir", principal: n === principal };
  });
  return { tiempo, momento, cajas, principal: deLaPrincipal || null };
}

// Qué suena, en una línea: «Suena la 1: la pista de «2 · Cóctel», en bucle.»
export function textoSuena(resumen, piezas, principal) {
  const p = resumen.principal;
  if (!p) return `La pantalla principal (la ${principal}) no está abierta: no suena nada.`;
  if (p.callada) return `La ${principal} está callada: devuélvele el puesto para que suene.`;
  if (!p.puedeSonar) return `La ${principal} aún no puede sonar: toca esa pantalla una vez (por ejemplo, «Pantalla completa»).`;
  const m = resumen.momento;
  if (!m) return "Nada todavía: toca un tiempo.";
  const pieza = [...piezas.tiempos, ...piezas.sorpresas, piezas.piloto].find((x) => x && x.tipo === m.tipo && x.clave === m.clave);
  const nombre = pieza ? pieza.rotulo : m.rotulo || "";
  if (p.suena === "pista") return p.hayPista?.[m.clave] ? `Suena la ${principal}: la pista de «${nombre}», en bucle.` : `A la ${principal} le falta la pista de «${nombre}»: no suena nada.`;
  if (p.suena === "video") return `Suena la ${principal}: el sonido de «${pieza?.titulo || nombre}».`;
  return `No suena nada: en «${nombre}» se eligió «Nada».`;
}

// En qué pantallas abiertas falta lo que pide una pieza: el vídeo donde se
// enseña y la pista en la principal. [números], de menor a mayor.
export function faltasDePieza(pieza, pantallas = {}) {
  const lista = Object.values(pantallas);
  const faltan = new Set();
  for (const n of NUMEROS_PANTALLA) {
    const p = laDelPuesto(lista, n);
    if (!p) continue;
    const plan = planDePantalla(momentoDe(pieza), n);
    // Debajo de las mesas y del marcador no se ve: ahí no hace falta.
    const seVe = plan.video && !plan.mesas && !plan.marcador;
    if (seVe && p.hay && p.hay[plan.video] !== true) faltan.add(n);
    if (plan.pista && p.hayPista && p.hayPista[plan.pista] !== true) faltan.add(n);
  }
  return [...faltan].sort((a, b) => a - b);
}

// «Falta en la 1» / «Falta en la 1 y 3».
export const textoFaltaEn = (ns) => (ns.length === 1 ? `Falta en la ${ns[0]}` : `Falta en la ${ns.slice(0, -1).join(", ")} y ${ns.at(-1)}`);
