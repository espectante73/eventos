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
import { IMAGEN_VIDEO, IMAGEN_MESAS, IMAGEN_MARCADOR, IMAGEN_SIGUE, AUDIO_MEZCLA, AUDIO_VIDEO, AUDIO_NINGUNO, AUDIO_SIGUE, tiemposDe, pilotoDe, sorpresasDe } from "./programacion";
import { idsDePasos, ID_FIN } from "./horasCronograma";
import { turnoDeMarcas, horaDeReal, marcasAbiertas } from "./tiemposReales";
import { laDelPuesto } from "./relevoPantallas";
import { listaConY } from "./formato";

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

// Con el DJ en un tiempo, el Piloto automático tampoco suena (v125.9): tras
// el karaoke volvía el Logo con su pista, encima del DJ.
const pilotoEn = (evento, tiempo) => {
  const piloto = copiaDe(pilotoDe(evento));
  return tiempo?.audio === AUDIO_NINGUNO ? { ...piloto, audio: AUDIO_NINGUNO } : piloto;
};

// Lo que está sonando debajo de una sorpresa: lo de la pieza que se ve (un
// tiempo o el Piloto) o, si se ve otra sorpresa, lo que esa dejaba sonar; si
// traía su propio sonido, lo del tiempo.
function fondoDe(visto, tiempo) {
  if (visto?.audio && (visto.tipo !== "sorpresa" || visto.pistaDe)) return { audio: visto.audio, de: visto.pistaDe ?? visto.clave };
  return tiempo ? { audio: tiempo.audio, de: tiempo.clave } : null;
}

// Lo que se manda a las pantallas al tocar una pieza. La sorpresa lleva lo
// que viene al acabar: el Piloto automático. `visto`: el momento que se ve
// al tocarla; `tiempo`: la pieza del tiempo en que se está. Con ellos se
// resuelve aquí «Sigue igual» (v125.9): la orden dice ya QUÉ suena
// (`pistaDe`: la pista o el vídeo de otra pieza), y así obedece igual la
// pantalla que se abre después o la que releva a otra.
export function momentoDe(pieza, evento = null, { visto = null, tiempo = null } = {}) {
  if (!pieza) return null;
  if (pieza.tipo === "piloto") return pilotoEn(evento, tiempo);
  const momento = copiaDe(pieza);
  if (pieza.tipo !== "sorpresa") return momento;
  momento.alAcabar = pilotoEn(evento, tiempo);
  if (pieza.audio !== AUDIO_SIGUE) return momento;
  const fondo = fondoDe(visto, tiempo);
  momento.audio = AUDIO_NINGUNO;
  if (fondo?.audio === AUDIO_MEZCLA) {
    Object.assign(momento, { audio: AUDIO_MEZCLA, pistaDe: fondo.de });
    // Y al acabar, la misma música: el Piloto no la cambia.
    Object.assign(momento.alAcabar, { audio: AUDIO_MEZCLA, pistaDe: fondo.de });
  } else if (fondo?.audio === AUDIO_VIDEO && pieza.imagenes[pieza.principal] === IMAGEN_SIGUE) {
    // El sonido del vídeo del tiempo solo sigue si la principal lo sigue viendo.
    Object.assign(momento, { audio: AUDIO_VIDEO, pistaDe: fondo.de });
  }
  return momento;
}

// ¿Suena la cortinilla al recibir este momento? Al pasar a un tiempo de
// después (v125.9, hablado con él): ni al empezar la noche, ni al volver
// atrás (se está corrigiendo), ni al volver de una sorpresa al mismo tiempo,
// ni si el nuevo es del DJ. `antes`: el tiempo en que se estaba.
export const conCortinilla = (antes, momento) =>
  momento?.tipo === "tiempo" && momento.audio !== AUDIO_NINGUNO && antes?.indice != null && momento.indice != null && momento.indice > antes.indice;

// Las piezas del mando, en su orden: los tiempos, las sorpresas y el Piloto.
export const piezasDelMando = (evento) => ({ tiempos: tiemposDe(evento), sorpresas: sorpresasDe(evento), piloto: pilotoDe(evento) });

// ---------- Lo que hace cada pantalla ----------

// Qué hace la pantalla `numero` con un momento: { sigue, video, bucle,
// mesas, marcador, sonido, pista }.
// - sigue: una sorpresa con «Sigue igual» aquí: no cambia lo que se ve.
// - video: la clave del vídeo (el de la pieza o, debajo de las mesas, del
//   marcador y del Piloto, el Piloto automático).
// - sonido: solo en la principal: "pista" (la de la pieza o la de
//   `pistaDe`, en bucle), "video" (el del vídeo que enseña) o null.
// - suenaDe: de qué pieza es el sonido.
// `callada`: otra hace de ella (lib/relevoPantallas.js): lo suyo, sin sonido.
// `sinRed` (v126.1, lib/sinRed.js): sin internet, la principal sigue, menos
// el marcador; las demás, el Piloto automático.
// `falta`: ¿falta o falla ese vídeo aquí? El Piloto en su lugar y, si tenía
// que sonar él, la pista del Piloto (`piloto`: la pieza), para que la fiesta
// no se quede muda.
export function planDePantalla(momento, numero, { callada = false, sinRed = false, falta = null, piloto = null } = {}) {
  if (!momento) return null;
  const imagen = momento.imagenes?.[numero];
  const esPrincipal = numero === momento.principal && !callada;
  let plan;
  if (sinRed && !esPrincipal) plan = { video: VIDEO_REPOSO };
  else if (momento.tipo === "sorpresa") plan = imagen === IMAGEN_SIGUE ? { sigue: true } : { video: momento.clave, bucle: false };
  else if (momento.tipo === "piloto") plan = { video: VIDEO_REPOSO };
  else if (imagen === IMAGEN_VIDEO) plan = { video: momento.clave };
  else plan = { video: VIDEO_REPOSO, mesas: imagen === IMAGEN_MESAS, marcador: imagen === IMAGEN_MARCADOR && !sinRed };
  const completo = { sigue: false, video: null, bucle: true, mesas: false, marcador: false, ...plan };
  const sonido = !esPrincipal
    ? null
    : momento.audio === AUDIO_MEZCLA
      ? "pista"
      : momento.audio === AUDIO_VIDEO && (completo.sigue ? Boolean(momento.pistaDe) : completo.video === momento.clave)
        ? "video"
        : null;
  const suenaDe = momento.pistaDe ?? momento.clave;
  if (!completo.sigue && completo.video !== VIDEO_REPOSO && falta?.(completo.video)) {
    const enSuLugar = { ...completo, video: VIDEO_REPOSO, bucle: true };
    if (sonido !== "video") return { ...enSuLugar, sonido, suenaDe, pista: sonido === "pista" ? suenaDe : null };
    // Tras una sorpresa, el Piloto que ella misma trae (con el DJ, callado).
    const deReserva = momento.alAcabar ?? piloto;
    const pista = deReserva?.audio === AUDIO_MEZCLA ? (deReserva.pistaDe ?? deReserva.clave) : null;
    return { ...enSuLugar, sonido: pista == null ? null : "pista", suenaDe: pista ?? suenaDe, pista };
  }
  return { ...completo, sonido, suenaDe, pista: sonido === "pista" ? suenaDe : null };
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

// Lo tocado sin internet (v126.1), con su hora de verdad, en las marcas que
// hay que mandar al volver. `toques`: [{ indice, hora }] en milisegundos, en
// el orden en que se tocaron.
export function marcasDeToques(bloques, reales, toques) {
  let van = reales && typeof reales === "object" ? reales : {};
  return toques.flatMap(({ indice, hora }) => {
    const marcas = marcasParaIr(bloques, van, indice, hora);
    van = { ...van };
    for (const { paso, hora: h } of marcas) {
      if (h) van[paso] = h;
      else delete van[paso];
    }
    return marcas;
  });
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

// En qué tiempo va la noche: el que dicen las pantallas o, si ninguna lo
// dice (recién abiertas), el último marcado en Tiempo real. -1: ninguno.
export function indiceDeAhora(evento, tiempo, ahora = Date.now()) {
  if (Number.isInteger(tiempo?.indice)) return tiempo.indice;
  return marcasAbiertas(evento, ahora) ? turnoDeMarcas(idsDePasos(evento?.cronogramaBloques || []), evento?.cronogramaReales).ultimo : -1;
}

// Quien lleva solo algunos botones (v126.2, lib/permisoMultimedia.js), antes
// de mover la noche más de un paso: un toque sin querer del capitán a media
// cena pondría las mesas en todas las pantallas y borraría las horas de
// después, y no tiene los botones para arreglarlo. `va`: indiceDeAhora. Lo
// que hay que preguntar { titulo, texto }, o null si es en el que se está,
// el siguiente o una sorpresa.
export function preguntaAlTocar(pieza, tiempos, va) {
  if (pieza?.tipo !== "tiempo" || pieza.indice === va || pieza.indice === va + 1) return null;
  const ahora = tiempos[va] ? `Ahora va «${tiempos[va].rotulo}».` : "Todavía no ha empezado ninguno.";
  if (pieza.indice < va) return { titulo: `¿Volver a «${pieza.rotulo}»?`, texto: `${ahora} Todas las pantallas vuelven atrás, y se quitan las horas reales de después.` };
  const saltados = tiempos.slice(va + 1, pieza.indice).map((t) => `«${t.rotulo}»`);
  return { titulo: `¿Pasar ya a «${pieza.rotulo}»?`, texto: `${ahora} Se ${saltados.length === 1 ? "salta" : "saltan"} ${listaConY(saltados)}.` };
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
// `mudas`: los números de las que han dejado de contestar sin despedirse
// (v126, lib/conexionMando.js).
export function resumenMando(pantallas = {}, piezas = { tiempos: [], sorpresas: [], piloto: null }, principal = NUMEROS_PANTALLA[0], mudas = []) {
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
    const muda = mudas.includes(n);
    return { numero: n, abierta: Boolean(p) && !muda, muda, texto: muda ? "No contesta" : p ? texto(p) : fuera ? `Hace de ${fuera.numero}` : "Sin abrir", principal: n === principal };
  });
  return { tiempo, momento, cajas, principal: deLaPrincipal || null, principalMuda: mudas.includes(principal) };
}

// Qué suena, en una línea: «Suena la 1: la pista de «2 · Cóctel», en bucle.»
export function textoSuena(resumen, piezas, principal) {
  const p = resumen.principal;
  if (resumen.principalMuda) return `La ${principal} no contesta: no puedo saber si está sonando.`;
  if (!p) return `La pantalla principal (la ${principal}) no está abierta: no suena nada.`;
  if (p.callada) return `La ${principal} está callada: devuélvele el puesto para que suene.`;
  if (!p.puedeSonar) return `La ${principal} aún no puede sonar: toca esa pantalla una vez (por ejemplo, «Pantalla completa»).`;
  const m = resumen.momento;
  if (!m) return "Nada todavía: toca un tiempo.";
  const todas = [...piezas.tiempos, ...piezas.sorpresas, piezas.piloto].filter(Boolean);
  // De quién es el sonido: la pista que dice la pantalla (la del Piloto, si
  // falló el vídeo que sonaba); si no, lo suyo o, con «Sigue igual», lo que
  // ya sonaba.
  const suena = p.suena === "pista" ? p.pista?.clave : null;
  const de = suena ?? m.pistaDe ?? m.clave;
  const pieza = (suena ?? m.pistaDe) ? todas.find((x) => x.clave === de) : todas.find((x) => x.tipo === m.tipo && x.clave === de);
  const nombre = pieza ? pieza.rotulo : m.rotulo || "";
  if (p.suena === "pista") return p.hayPista?.[de] ? `Suena la ${principal}: la pista de «${nombre}», en bucle.` : `A la ${principal} le falta la pista de «${nombre}»: no suena nada.`;
  if (p.suena === "video") return `Suena la ${principal}: el sonido de «${pieza?.titulo || nombre}».`;
  const delDj = pieza?.audio === AUDIO_NINGUNO || piezas.tiempos.find((t) => t.clave === resumen.tiempo?.clave)?.audio === AUDIO_NINGUNO;
  return delDj ? "Suena el DJ: la app calla." : `No suena nada con «${nombre}».`;
}

// Los vídeos que han fallado (v126.1: dañados o congelados), para los avisos
// del mando: una línea por vídeo.
export function textosRotos(pantallas = {}, piezas = { tiempos: [], sorpresas: [] }) {
  const en = new Map();
  for (const p of Object.values(pantallas)) for (const clave of p.rotos || []) en.set(clave, [...(en.get(clave) || []), p.numero]);
  const todas = [...piezas.tiempos, ...piezas.sorpresas];
  return [...en].map(([clave, ns]) => {
    const pieza = todas.find((x) => x.clave === clave);
    const donde = [...ns].sort((a, b) => a - b);
    const lugar = donde.length === 1 ? `la ${donde[0]}` : `la ${donde.slice(0, -1).join(", la ")} y la ${donde.at(-1)}`;
    return `El vídeo de «${pieza?.rotulo || "antes"}» falla en ${lugar}: sale el Piloto automático.`;
  });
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
