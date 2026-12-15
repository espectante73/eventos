// Varias pantallas con un solo mando (v113, él: «con un solo mando,
// controlar varios Mac o PC conectados con login y wifi… un vídeo en
// varias pantallas»).
//
// - Cada pantalla lleva un NÚMERO, elegido en su ordenador y guardado en
//   él: así se reconoce desde el mando. La primera vez se propone el
//   primero libre.
// - El mando las cuenta, dice lo que le falta a cada una y elige cuál
//   suena. Por defecto, NINGUNA (él: «sonido desactivado y la que quiera
//   con sonido, que haya que elegirla expresamente»). El Logo, nunca: es
//   el bucle de toda la noche.
// - Todas arrancan A LA VEZ: el mando dice cuándo (su reloj + un segundo)
//   y cada pantalla espera hasta ese momento.
// - Pausa, volumen y avance (v113.2, él: «no tiene para subir volumen y no
//   puedo diferenciar si el vídeo está parado o en marcha»): como en Audio.
//   Pausan todas; al reanudar, todas desde el mismo punto y a la vez.
// - La llamada a las mesas (v114, lib/llamadaMesas.js): cada pantalla
//   cuenta sus diapositivas y la que se ve; la que no tiene los nombres
//   (abierta sin la cuenta del anfitrión) lo dice, y el mando avisa.
// - El marcador de la entrada (v115, lib/marcadorPantalla.js): en UNA
//   pantalla, la que elige el mando; cada una cuenta cuál es y con qué
//   estilo, y la que se abre después lo aprende de las demás.
import { VIDEO_REPOSO } from "./ventanaMusica";

export const NUMEROS_PANTALLA = [1, 2, 3, 4];
// El volumen al abrir una pantalla: con margen para subir (el tope es el
// del propio ordenador).
export const VOLUMEN_PANTALLA = 80;
const CLAVE_NUMERO = "pantalla-evento-numero";

// El número de ESTE ordenador (o null si aún no tiene).
export function leerNumeroPantalla(almacen = globalThis.localStorage) {
  try {
    const n = Number(almacen?.getItem(CLAVE_NUMERO));
    return NUMEROS_PANTALLA.includes(n) ? n : null;
  } catch {
    return null;
  }
}

export function guardarNumeroPantalla(numero, almacen = globalThis.localStorage) {
  try {
    almacen?.setItem(CLAVE_NUMERO, String(numero));
  } catch {
    // Sin almacén (modo privado), el número dura lo que la ventana.
  }
}

// El número cambiado en otra página de este ordenador (v125.7): la
// pregunta de Multimedia («Pantalla 1 · 2 · 3 · 4») y la propia pantalla
// comparten el mismo número; cambiarlo en una lo cambia en la otra.
export function alCambiarNumeroPantalla(alCambiar, win = globalThis.window) {
  const oir = (e) => {
    if (e.key === CLAVE_NUMERO) alCambiar(leerNumeroPantalla(win.localStorage));
  };
  win.addEventListener("storage", oir);
  return () => win.removeEventListener("storage", oir);
}

// Adelantar o atrasar la pista que suena (v125.7, él: mezclas del DJ de
// unos 20 minutos, ya grabadas). Sin pasarse del principio ni del final:
// el último segundo, para que no salte sola al principio del bucle.
export function puntoDeSalto(actual, segundos, duracion) {
  const destino = (Number(actual) || 0) + (Number(segundos) || 0);
  const tope = Number.isFinite(duracion) && duracion > 1 ? duracion - 1 : Infinity;
  return Math.max(0, Math.min(tope, destino));
}

// El primero libre (1, 2, 3…): el que se propone la primera vez.
export function siguienteLibre(ocupados = []) {
  return NUMEROS_PANTALLA.find((n) => !ocupados.includes(n)) ?? null;
}

// Lo que se sabe de cada pantalla: su último estado, por aparato. La que
// lleva un rato sin contar nada (la cerraron) se olvida: cada una lo
// cuenta cada 3 segundos.
export const OLVIDAR_PANTALLA = 10000;

export function vigentes(pantallas = {}, ahora = Date.now()) {
  return Object.fromEntries(Object.entries(pantallas).filter(([, p]) => ahora - p.visto < OLVIDAR_PANTALLA));
}

// Apunta un estado recién llegado. Una pantalla de antes de la v113 no
// dice qué aparato es: cuenta como una. La que se cierra se despide
// (v126): fuera ya.
export function apuntarEstado(pantallas, estado, ahora = Date.now()) {
  if (!estado) return pantallas;
  if (estado.cerrada) return Object.fromEntries(Object.entries(vigentes(pantallas, ahora)).filter(([id]) => id !== estado.aparato));
  return { ...vigentes(pantallas, ahora), [estado.aparato || "?"]: { ...estado, visto: ahora } };
}

// Lo que más se repite (lo que ven casi todas, si alguna se quedó atrás).
function masRepetido(valores) {
  const cuenta = new Map();
  for (const v of valores) cuenta.set(v, (cuenta.get(v) || 0) + 1);
  let mejor = null;
  for (const [v, n] of cuenta) if (mejor === null || n > cuenta.get(mejor)) mejor = v;
  return mejor;
}

// ¿Esta pantalla lleva una versión anterior a la del mando? La página de
// la pantalla no enseña el aviso de versión nueva: abierta antes de
// publicar, sigue con la vieja sin decir nada (v113.3, él: «se ve el botón
// siempre en pausa aunque esté reproduciendo»: la suya no conocía la
// pausa). Una de antes de la v113.3 no dice su versión: es anterior.
export const esAnterior = (p, version) => !(Number(p?.version) >= Number(version));

// El resumen para el mando. `videos`: los botones de vídeo
// (lib/botonesVideo.js); `version`: la del mando.
// Le falta un vídeo a una pantalla si no dice tenerlo (v120: cuenta los
// que tiene; así vale también para los que se añadan después).
const leFalta = (p, clave) => Boolean(p.hay) && p.hay[clave] !== true;
export function resumenPantallas(pantallas = {}, videos = [], version = null) {
  const lista = Object.values(pantallas).sort((a, b) => (a.numero ?? 99) - (b.numero ?? 99));
  // La callada no cuenta como repetida: otra hace de ella (v125.8,
  // lib/relevoPantallas.js).
  const numeros = lista.filter((p) => !p.callada).map((p) => p.numero).filter((n) => n != null);
  return {
    cuantas: lista.length,
    // La que manda en el transporte y el volumen: la que suena; si no, la
    // de número más bajo.
    referencia: lista.find((p) => p.sonido) || lista.find((p) => !p.callada) || lista[0] || null,
    poniendo: masRepetido(lista.map((p) => p.poniendo).filter(Boolean)),
    // Las que se pueden elegir para el sonido: con número, una vez cada uno.
    numeradas: [...new Set(numeros)].map((n) => ({ numero: n, puedeSonar: lista.some((p) => p.numero === n && p.puedeSonar) })),
    repetidos: [...new Set(numeros.filter((n, i) => numeros.indexOf(n) !== i))],
    sinNumero: lista.filter((p) => p.numero == null).length,
    suena: lista.filter((p) => p.sonido).map((p) => p.numero),
    faltas: videos
      .map(({ clave, titulo }) => ({ clave, titulo, en: lista.filter((p) => leFalta(p, clave)).map((p) => p.numero) }))
      .filter((f) => f.en.length > 0),
    faltaEnTodas: (clave) => lista.length > 0 && lista.every((p) => leFalta(p, clave)),
    anteriores: version == null ? [] : lista.filter((p) => esAnterior(p, version)).map((p) => p.numero ?? null),
    // La llamada a las mesas: la de la que suena o, si no, la primera que
    // tiene los nombres. Y las que no los tienen (las de antes no lo dicen:
    // ya avisa la versión).
    // Con el mando por tiempos no todas enseñan las mesas (v125.5): primero,
    // una que las está enseñando.
    mesas: (lista.find((p) => p.mesas?.indice != null) || lista.find((p) => p.sonido && p.mesas) || lista.find((p) => p.mesas))?.mesas || null,
    sinNombres: lista.filter((p) => p.mesas === null).map((p) => p.numero ?? null),
    // El marcador: en qué pantalla y con qué estilo, según la que suena o
    // la primera que lo cuenta (null: ninguna tiene los nombres).
    marcador: (lista.find((p) => p.sonido && p.marcador) || lista.find((p) => p.marcador))?.marcador || null,
  };
}

// Lo que se hace con una pantalla atrasada (v122.1): recargarla donde está,
// sin cerrarla. Lo dicen el mando y la ventana principal del Mac
// (lib/versionTele.js), con las mismas palabras.
export const COMO_PONERLA_AL_DIA = "cuando no se esté viendo nada importante, haz clic en ella, recárgala (Comando + R en el Mac) y pulsa «Pantalla completa».";

// «La pantalla 1 tiene una versión anterior…» / «Las pantallas 1 y 2…».
export function textoAnteriores(numeros) {
  const nombres = numeros.map((n) => (n == null ? "sin número" : String(n)));
  const que = COMO_PONERLA_AL_DIA;
  if (nombres.length === 1) return `La pantalla ${nombres[0]} tiene una versión anterior: ${que}`;
  return `Las pantallas ${nombres.slice(0, -1).join(", ")} y ${nombres.at(-1)} tienen una versión anterior: ${que.replace("haz clic en ella, recárgala", "haz clic en cada una, recárgalas")}`;
}

// «La pantalla 2 no tiene los nombres…» / «Las pantallas 2 y 3…». Sin
// ellos no hay ni mesas ni marcador.
export function textoSinNombres(numeros) {
  const nombres = numeros.map((n) => (n == null ? "sin número" : String(n)));
  const que = "con la cuenta del anfitrión (los nombres solo los ve él).";
  if (nombres.length === 1) return `La pantalla ${nombres[0]} no tiene los nombres para las mesas y el marcador: ábrela ${que}`;
  return `Las pantallas ${nombres.slice(0, -1).join(", ")} y ${nombres.at(-1)} no tienen los nombres para las mesas y el marcador: ábrelas ${que}`;
}

// «Falta «Fotos 1» en la pantalla 3» / «en las pantallas 2 y 3».
export function textoFalta({ titulo, en }) {
  const nombres = en.map((n) => (n == null ? "sin número" : String(n)));
  if (nombres.length === 1) return `Falta «${titulo}» en la pantalla ${nombres[0]}.`;
  return `Falta «${titulo}» en las pantallas ${nombres.slice(0, -1).join(", ")} y ${nombres.at(-1)}.`;
}

// Por dónde va el vídeo de una pantalla: lo último que contó más lo que
// ha corrido desde entonces (cuenta cada 3 segundos).
export function posicionAhora(p, ahora = Date.now()) {
  if (p?.posicion == null) return null;
  const corrido = p.pausado ? 0 : Math.max(0, (ahora - p.visto) / 1000);
  const posicion = p.posicion + corrido;
  return p.duracion ? Math.min(p.duracion, posicion) : posicion;
}

export const textoPantallas = (n) => (n === 1 ? "1 pantalla" : `${n} pantallas`);

// Todas a la vez. Los relojes de los ordenadores van en hora por
// internet; si el de alguno va muy desfasado, esa empieza ya en vez de
// quedarse esperando.
export const MARGEN_ARRANQUE = 1000;
export const horaDeArranque = (ahora = Date.now()) => ahora + MARGEN_ARRANQUE;

export function esperaHasta(a, ahora = Date.now()) {
  const espera = Number(a) - ahora;
  return Number.isFinite(espera) && espera > 0 && espera <= 3 * MARGEN_ARRANQUE ? espera : 0;
}

// Ponerse al día (v122.4, él: la principal «se quedó colgada con el vídeo
// karaoke… al quitarlo las demás respondieron y la principal no»). Una
// orden perdida no se repite: cada pantalla CUENTA las que ha visto
// (`turno`) y la que oye a otra que va por delante copia lo que ve esa
// (vídeo en su punto, pausa, mesas, marcador y sonido). Se cuentan, no se
// miran relojes: los de los ordenadores no tienen por qué coincidir. La
// recién abierta (turno 0) también se pone con las demás.
// «momento» y «estiloMarcador», las del mando por tiempos (v125.5).
const ORDENES_QUE_CUENTAN = ["poner", "mesas", "terminarMesas", "marcador", "sonido", "pausa", "reanudar", "principio", "volumen", "silencio", "momento", "estiloMarcador"];
export const cuentaLaOrden = (accion) => ORDENES_QUE_CUENTAN.includes(accion);
// Cuánto después de verse una orden se apunta: así, quien la cuenta ya la
// enseña, y la que la copie no copia lo de antes.
export const APUNTAR_TRAS = 100;
// Lo que se tolera entre dos pantallas con el mismo vídeo (segundos).
export const DESFASE_MAXIMO = 2;

// ¿Copiar a esta otra? Solo si va por delante y esta no tiene una orden a
// punto de verse: con ella se pondría igual sola, y copiar antes la haría
// saltar dos veces.
export function hayQueCopiar(otra, { turno = 0, pendientes = 0 } = {}) {
  return pendientes === 0 && Number.isFinite(otra?.turno) && otra.turno > turno;
}

// ¿Por dónde tiene que ir el mismo vídeo, si se ha desviado? null: va bien.
export function puntoAlQueIr(actual, objetivo) {
  if (!Number.isFinite(actual) || !Number.isFinite(objetivo)) return null;
  return Math.abs(actual - objetivo) > DESFASE_MAXIMO ? objetivo : null;
}

// ¿Suena este vídeo en esta pantalla? Solo en la elegida desde el mando,
// si ha tenido su toque (sin él, el navegador no deja), y nunca el Logo.
export function suenaEsta({ elegida, numero, puedeSonar, clave }) {
  return Boolean(puedeSonar) && numero != null && elegida === numero && clave !== VIDEO_REPOSO;
}
