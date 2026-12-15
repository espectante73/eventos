// La Programación de Multimedia (v125, la reforma «el mando marca el tiempo
// real»; CLAUDE.md 1.11, regla 8). Cada tiempo del Cronograma y cada
// sorpresa dice qué se ve en CADA pantalla y qué suena. El Piloto
// automático, aparte: uno para todas, y no es lo programado.
//
// Primero la pantalla (v125.2, él: «lo primero sería elegir la pantalla…
// ¿qué es lo que se ve? ¿qué es lo que se oye?»). Y la norma suya: la
// pantalla PRINCIPAL se elige una vez para toda la noche
// (evento."pantallaPrincipal"): el ordenador más potente, el ÚNICO que
// suena. Las demás, solo imagen.
//
// - Tiempos: los pasos del Cronograma, en su orden y con su nombre (él:
//   «1 · Acreditación», «2 · Cóctel»). Su programación va DENTRO de cada
//   paso (`programa`): renombrarlo o moverlo en el Cronograma no la pierde.
// - Sorpresas: los vídeos sueltos (Fotos 1, karaoke…), de evento.botonesVideo.
//   En cada pantalla, su vídeo o «Sigue igual» (lo del tiempo).
// - Piloto automático: el Logo de siempre (VIDEO_REPOSO), en todas.
//
// Los archivos siguen en cada ordenador (lib/almacenPistas.js), bajo la
// `clave` de cada uno: el vídeo en el cajón de vídeos y la pista en el de
// pistas. La clave de un tiempo, la primera vez, es su posición («0», «1»…):
// la misma con que Audio guardaba su pista, para no volver a subirla.
import { NUMEROS_PANTALLA } from "./pantallas";
import { VIDEO_REPOSO } from "./ventanaMusica";
import { BOTON_MESAS, BOTON_MARCADOR, botonesVideo, anadirBotonVideo, renombrarBoton } from "./botonesVideo";
import { idsDePasos } from "./horasCronograma";
import { pasoAcreditacion } from "./tiempoRealEnPantalla";
import { pasoAcomodacion } from "./llamadaMesas";

// Qué se ve en una pantalla durante un tiempo. «Piloto»: nada propio, se
// ve el Piloto automático. `corto`: si en la línea no caben todas iguales
// (norma 1.2.4, su boceto: «Marc.» en el móvil, entero en el ordenador).
export const IMAGEN_VIDEO = "video";
export const IMAGEN_MESAS = "mesas";
export const IMAGEN_MARCADOR = "marcador";
export const IMAGEN_PILOTO = "piloto";
export const IMAGENES = [
  { clave: IMAGEN_VIDEO, texto: "Vídeo" },
  { clave: IMAGEN_MESAS, texto: "Mesas" },
  { clave: IMAGEN_MARCADOR, texto: "Marcador", corto: "Marc." },
  { clave: IMAGEN_PILOTO, texto: "Piloto" },
];
// Durante una sorpresa: su vídeo o, en esa pantalla, lo que ya se veía.
export const IMAGEN_SIGUE = "sigue";
export const IMAGENES_SORPRESA = [
  { clave: IMAGEN_VIDEO, texto: "Vídeo" },
  { clave: IMAGEN_SIGUE, texto: "Sigue igual", corto: "Igual" },
];

// Qué suena, solo en la principal. «Pista» (él, boceto 3): un audio
// suelto, en bucle mientras dura el tiempo. «DJ» (v125.9; antes «Nada», que
// se entendía como un tiempo sin nada, y siempre hay imagen): la app calla (el DJ,
// por su canal de la mesa).
export const AUDIO_MEZCLA = "mezcla";
export const AUDIO_VIDEO = "video";
export const AUDIO_NINGUNO = "ninguno";
export const AUDIOS = [
  { clave: AUDIO_MEZCLA, texto: "Pista" },
  { clave: AUDIO_VIDEO, texto: "Del vídeo", corto: "Vídeo" },
  { clave: AUDIO_NINGUNO, texto: "DJ" },
];
// Una sorpresa puede además dejar sonando la música del tiempo (v125.9):
// unas fotos sin sonido no la cortan. Como «Sigue igual» en «Se ve».
export const AUDIO_SIGUE = "sigue";
export const AUDIOS_SORPRESA = [...AUDIOS.slice(0, 2), { clave: AUDIO_SIGUE, texto: "Sigue igual", corto: "Igual" }, AUDIOS[2]];
// El Piloto automático no tiene «Del vídeo»: el Logo nunca suena (v113).
export const AUDIOS_PILOTO = AUDIOS.filter((a) => a.clave !== AUDIO_VIDEO);

const esDe = (lista, v) => lista.some((x) => x.clave === v);
const textoDe = (lista, clave) => lista.find((x) => x.clave === clave)?.texto || "";
const todas = (valor) => Object.fromEntries(NUMEROS_PANTALLA.map((n) => [n, valor]));

const SIN_VIDEO_SORPRESA = "Al menos una pantalla tiene que enseñar el vídeo: si no, la sorpresa no se vería en ningún sitio.";
const avisoDelVideo = (principal) => `«Del vídeo» solo vale si la pantalla principal (la ${principal}) enseña un vídeo.`;

// ---------- La pantalla principal ----------

// Sin la columna en la base (falta subir el SQL de la v125.2): es la 1.
export const faltaSqlPrincipal = (evento) => !evento || !("pantallaPrincipal" in evento);
export function pantallaPrincipalDe(evento) {
  const n = Number(evento?.pantallaPrincipal);
  return NUMEROS_PANTALLA.includes(n) ? n : NUMEROS_PANTALLA[0];
}

// ---------- Qué se ve en cada pantalla ----------

// { 1: imagen, 2: …, 4: … }, completo. Lee también lo guardado en la v125
// ({ imagen, pantallas }): en sus pantallas, su imagen; en las demás, `resto`.
function imagenesDe(p, posibles, defecto, resto) {
  if (p?.imagenes && typeof p.imagenes === "object") {
    return Object.fromEntries(NUMEROS_PANTALLA.map((n) => [n, esDe(posibles, p.imagenes[n]) ? p.imagenes[n] : defecto[n]]));
  }
  const imagen = p?.imagen === undefined ? IMAGEN_VIDEO : p.imagen;
  if (Array.isArray(p?.pantallas) && esDe(posibles, imagen)) {
    const elegidas = NUMEROS_PANTALLA.filter((n) => p.pantallas.includes(n));
    if (elegidas.length) return Object.fromEntries(NUMEROS_PANTALLA.map((n) => [n, elegidas.includes(n) ? imagen : resto]));
  }
  if (p?.imagen !== undefined && esDe(posibles, p.imagen)) return todas(p.imagen);
  return defecto;
}

// Lo que suena cuando no puede sonar el vídeo: en un tiempo, su pista; en
// una sorpresa, la música que ya sonaba.
const sinSuVideo = (tipo) => (tipo === "sorpresa" ? AUDIO_SIGUE : AUDIO_MEZCLA);

// «Del vídeo» solo si la principal enseña un vídeo; si no (se cambió la
// principal), `resto`. Lo guardado no se toca: si la principal vuelve,
// vuelve «Del vídeo».
const audioQueVale = (audio, imagenes, principal, posibles, resto) =>
  !esDe(posibles, audio) ? null : audio === AUDIO_VIDEO && imagenes[principal] !== IMAGEN_VIDEO ? resto : audio;

// ---------- Tiempos ----------

// La clave de cada paso: la guardada o, si no tiene, su posición; si esa
// ya es de otro, «t» y la posición. Siempre la misma para la misma lista,
// para que lo que se ve y lo que se guarda coincidan.
function clavesDeTiempos(bloques) {
  const usadas = new Set(bloques.map((b) => b?.programa?.clave).filter(Boolean));
  return bloques.map((b, i) => {
    if (b?.programa?.clave) return b.programa.clave;
    let clave = String(i);
    while (usadas.has(clave)) clave = `t${clave}`;
    usadas.add(clave);
    return clave;
  });
}

// Los pasos, cada uno con su clave ya guardada: si no, uno nuevo podría
// llevarse la posición de otro y, con ella, su pista o su permiso
// (lib/permisoMultimedia.js). Si ya la tienen todos, la misma lista.
export function fijarClaves(bloques) {
  const lista = Array.isArray(bloques) ? bloques : [];
  if (lista.every((b) => b?.programa?.clave)) return lista;
  const claves = clavesDeTiempos(lista);
  return lista.map((b, i) => (b?.programa?.clave ? b : { ...b, programa: { ...(b?.programa || {}), clave: claves[i] } }));
}

// Lo que se ve si aún no se ha elegido: el marcador en la Acreditación (en
// la 1, como en el evento), las mesas en la Acomodación y, en los demás, el
// Piloto automático.
function porDefecto(bloques) {
  const ids = idsDePasos(bloques);
  const marcador = pasoAcreditacion(bloques);
  const mesas = pasoAcomodacion(bloques);
  return ids.map((id) =>
    id === marcador
      ? { ...todas(IMAGEN_PILOTO), [NUMEROS_PANTALLA[0]]: IMAGEN_MARCADOR }
      : todas(id === mesas ? IMAGEN_MESAS : IMAGEN_PILOTO)
  );
}

export function tiemposDe(evento) {
  const bloques = Array.isArray(evento?.cronogramaBloques) ? evento.cronogramaBloques : [];
  const principal = pantallaPrincipalDe(evento);
  const claves = clavesDeTiempos(bloques);
  const defecto = porDefecto(bloques);
  return bloques.map((b, i) => {
    const p = b?.programa || {};
    const titulo = String(b?.texto || "").trim() || `Tiempo ${i + 1}`;
    const imagenes = imagenesDe(p, IMAGENES, defecto[i], IMAGEN_PILOTO);
    return {
      tipo: "tiempo",
      indice: i,
      clave: claves[i],
      titulo,
      rotulo: `${i + 1} · ${titulo}`,
      principal,
      imagenes,
      audio: audioQueVale(p.audio, imagenes, principal, AUDIOS, AUDIO_MEZCLA) || AUDIO_MEZCLA,
    };
  });
}

// Lo que se cambia de una pieza, comprobado: { pantalla, imagen } o
// { audio }. Devuelve { programa, aviso }: con aviso y sin programa, no se
// cambia; con los dos, se cambió con una salvedad que hay que contar.
function aplicar(actual, cambios, { imagenes = IMAGENES, audios = AUDIOS } = {}) {
  const nuevo = { ...actual, imagenes: { ...actual.imagenes } };
  if ("imagen" in cambios) {
    if (!imagenes || !NUMEROS_PANTALLA.includes(cambios.pantalla) || !esDe(imagenes, cambios.imagen)) return { programa: null, aviso: "" };
    nuevo.imagenes[cambios.pantalla] = cambios.imagen;
  }
  if ("audio" in cambios) {
    if (!esDe(audios, cambios.audio)) return { programa: null, aviso: "" };
    nuevo.audio = cambios.audio;
  }
  if (actual.tipo === "sorpresa" && !NUMEROS_PANTALLA.some((n) => nuevo.imagenes[n] === IMAGEN_VIDEO)) {
    return { programa: null, aviso: SIN_VIDEO_SORPRESA };
  }
  // «Del vídeo» solo con un vídeo en la principal: las mesas, el marcador y
  // el Piloto no traen sonido, y las demás pantallas no suenan.
  if (nuevo.audio === AUDIO_VIDEO && nuevo.imagenes[actual.principal] !== IMAGEN_VIDEO) {
    if ("audio" in cambios) return { programa: null, aviso: avisoDelVideo(actual.principal) };
    nuevo.audio = sinSuVideo(actual.tipo);
    return { programa: nuevo, aviso: `El audio pasa a «${textoDe(AUDIOS_SORPRESA, nuevo.audio)}»: la pantalla principal (la ${actual.principal}) ya no enseña un vídeo.` };
  }
  return { programa: nuevo, aviso: "" };
}

// Cambia la programación de un tiempo. Devuelve { bloques, aviso }. Al
// guardar, todos los pasos se quedan con su clave (fijarClaves); lo demás de
// cada uno, como estaba.
export function cambiarTiempo(bloques, indice, cambios, principal = NUMEROS_PANTALLA[0]) {
  const lista = Array.isArray(bloques) ? bloques : [];
  const tiempos = tiemposDe({ cronogramaBloques: lista, pantallaPrincipal: principal });
  const tiempo = tiempos[indice];
  if (!tiempo) return { bloques: lista, aviso: "" };
  const { programa, aviso } = aplicar(tiempo, cambios);
  if (!programa) return { bloques: lista, aviso };
  return {
    bloques: fijarClaves(lista).map((b, i) => (i === indice ? { ...b, programa: { clave: programa.clave, imagenes: programa.imagenes, audio: programa.audio } } : b)),
    aviso,
  };
}

// ---------- Sorpresas y Piloto automático (evento.botonesVideo) ----------

const DE_LA_APP = new Set([VIDEO_REPOSO, BOTON_MESAS, BOTON_MARCADOR]);

export function sorpresasDe(evento) {
  const principal = pantallaPrincipalDe(evento);
  return botonesVideo(evento)
    .filter((b) => !DE_LA_APP.has(b.clave))
    .map((b) => {
      const imagenes = imagenesDe(b, IMAGENES_SORPRESA, todas(IMAGEN_VIDEO), IMAGEN_SIGUE);
      return {
        tipo: "sorpresa",
        clave: b.clave,
        titulo: b.titulo,
        rotulo: b.titulo,
        principal,
        imagenes,
        audio: audioQueVale(b.audio, imagenes, principal, AUDIOS_SORPRESA, AUDIO_SIGUE) || (imagenes[principal] === IMAGEN_VIDEO ? AUDIO_VIDEO : AUDIO_SIGUE),
      };
    });
}

export function pilotoDe(evento) {
  const b = botonesVideo(evento).find((x) => x.clave === VIDEO_REPOSO);
  return {
    tipo: "piloto",
    clave: VIDEO_REPOSO,
    titulo: b?.titulo || "Logo",
    rotulo: "Piloto automático",
    principal: pantallaPrincipalDe(evento),
    // Uno y el mismo para todas las pantallas (él): no se elige.
    imagenes: todas(IMAGEN_VIDEO),
    audio: esDe(AUDIOS_PILOTO, b?.audio) ? b.audio : AUDIO_MEZCLA,
  };
}

// Cambia una sorpresa o el Piloto en la lista de botones (la de
// botonesVideo, que guarda también `imagenes` y `audio`). { lista, aviso }.
export function cambiarBoton(lista, clave, cambios, principal = NUMEROS_PANTALLA[0]) {
  const evento = { botonesVideo: lista, pantallaPrincipal: principal };
  const esPiloto = clave === VIDEO_REPOSO;
  const actual = esPiloto ? pilotoDe(evento) : sorpresasDe(evento).find((s) => s.clave === clave);
  if (!actual) return { lista, aviso: "" };
  const { programa, aviso } = aplicar(actual, cambios, esPiloto ? { imagenes: null, audios: AUDIOS_PILOTO } : { imagenes: IMAGENES_SORPRESA, audios: AUDIOS_SORPRESA });
  if (!programa) return { lista, aviso };
  return {
    lista: lista.map((b) => {
      if (b.clave !== clave) return b;
      // Lo de la v125 (`pantallas`) ya no hace falta: lo dice `imagenes`.
      const resto = Object.fromEntries(Object.entries(b).filter(([k]) => k !== "pantallas"));
      return esPiloto ? { ...resto, audio: programa.audio } : { ...resto, imagenes: programa.imagenes, audio: programa.audio };
    }),
    aviso,
  };
}

// Cambiar la principal. { cambios, aviso }: el aviso cuenta dónde deja de
// sonar «Del vídeo» (la nueva no lo enseña).
export function cambiarPrincipal(evento, n) {
  if (!NUMEROS_PANTALLA.includes(n) || n === pantallaPrincipalDe(evento)) return { cambios: null, aviso: "" };
  const con = { ...evento, pantallaPrincipal: n };
  const antes = [...tiemposDe(evento), ...sorpresasDe(evento)];
  const despues = [...tiemposDe(con), ...sorpresasDe(con)];
  const pierden = despues.filter((p, i) => antes[i].audio === AUDIO_VIDEO && p.audio !== AUDIO_VIDEO).map((p) => `«${p.rotulo}»`);
  const aviso = pierden.length
    ? `En ${pierden.length === 1 ? pierden[0] : `${pierden.slice(0, -1).join(", ")} y ${pierden.at(-1)}`} deja de sonar el vídeo: la pantalla ${n} no lo enseña.`
    : "";
  return { cambios: { pantallaPrincipal: n }, aviso };
}

// Una sorpresa nueva, al final, con el primer «Sorpresa N» libre: se
// renombra escribiendo encima. Su vídeo se carga después en cada ordenador.
export function anadirSorpresa(lista) {
  const r = anadirBotonVideo(lista);
  for (let n = sorpresasDe({ botonesVideo: lista }).length + 1; ; n++) {
    const conNombre = renombrarBoton(r.lista, r.clave, `Sorpresa ${n}`);
    if (!conNombre.aviso) return { lista: conNombre.lista, aviso: "", clave: r.clave };
  }
}

// Las flechas de una sorpresa: se cambia de sitio con la sorpresa de antes
// (-1) o de después (1); los botones de la app no se mueven.
export function moverSorpresa(lista, clave, direccion) {
  const posiciones = lista.map((b, i) => (DE_LA_APP.has(b.clave) ? -1 : i)).filter((i) => i >= 0);
  const k = posiciones.findIndex((i) => lista[i].clave === clave);
  const otra = posiciones[k + direccion];
  if (k < 0 || otra === undefined) return { lista, aviso: "" };
  const nueva = [...lista];
  [nueva[posiciones[k]], nueva[otra]] = [nueva[otra], nueva[posiciones[k]]];
  return { lista: nueva, aviso: "" };
}

// El arrastre: las sorpresas en su orden nuevo, en los huecos que ya
// ocupaban; los botones de la app se quedan donde estaban.
export function ordenarSorpresas(lista, claves) {
  const sorpresas = lista.filter((b) => !DE_LA_APP.has(b.clave));
  const porClave = new Map(sorpresas.map((b) => [b.clave, b]));
  const puestas = claves.filter((c) => porClave.has(c));
  const orden = [...puestas.map((c) => porClave.get(c)), ...sorpresas.filter((b) => !puestas.includes(b.clave))];
  let k = 0;
  return { lista: lista.map((b) => (DE_LA_APP.has(b.clave) ? b : orden[k++])), aviso: "" };
}

// ---------- Para pintarlo ----------

// Lo que pone cada opción de «Se ve», según la pieza.
export const imagenesPosibles = (pieza) => (pieza.tipo === "sorpresa" ? IMAGENES_SORPRESA : IMAGENES);
export const textoImagen = (pieza, n) => textoDe(imagenesPosibles(pieza), pieza.imagenes[n]);
// Suena en esa pantalla: solo la principal, y si no se eligió «DJ».
export const suenaEn = (pieza, n) => n === pieza.principal && pieza.audio !== AUDIO_NINGUNO;

// Lo que se puede elegir en «Se oye», según la pieza.
export const audiosPosibles = (pieza) => (pieza.tipo === "sorpresa" ? AUDIOS_SORPRESA : pieza.tipo === "piloto" ? AUDIOS_PILOTO : AUDIOS);

// Qué archivos pide en un ordenador: el vídeo (si alguna pantalla lo
// enseña) y la pista (si suena una). El Piloto y las sorpresas cargan su
// vídeo con la misma clave que en el mando.
export const pideVideo = (pieza) => NUMEROS_PANTALLA.some((n) => pieza.imagenes[n] === IMAGEN_VIDEO);
export const pideMezcla = (pieza) => pieza.audio === AUDIO_MEZCLA;

// Todos los archivos de la noche: [{ tipo: "video" | "pista", clave,
// nombre }], en el orden del mando. Los mismos en TODOS los ordenadores
// (v125.8, él: «que estén todos los archivos en todos los lugares
// disponibles, se muestren o no»): así cualquiera puede hacer de otro
// (lib/relevoPantallas.js) sin cargar nada con prisas.
export function archivosDe(evento) {
  const dePiezas = [...tiemposDe(evento), ...sorpresasDe(evento), pilotoDe(evento)].flatMap((pieza) => {
    const nombre = pieza.tipo === "tiempo" ? pieza.rotulo : pieza.titulo;
    return [pideVideo(pieza) && { tipo: "video", clave: pieza.clave, nombre }, pideMezcla(pieza) && { tipo: "pista", clave: pieza.clave, nombre }].filter(Boolean);
  });
  return [...dePiezas, { tipo: "pista", clave: CLAVE_CORTINILLA, nombre: "Cortinilla" }];
}

// La cortinilla (recuperada en la v125.9): una para todos los cambios de
// tiempo, en el cajón de las pistas, con el nombre que ya tenía en «Audio».
export const CLAVE_CORTINILLA = "cortinilla";

// «la 1», «las 1 y 2», «las 1, 2 y 3».
const cuales = (ns) => (ns.length === 1 ? `la ${ns[0]}` : `las ${ns.slice(0, -1).join(", ")} y ${ns.at(-1)}`);

// El resumen de una fila plegada (boceto 3): «Marcador en la 1 · Pista»,
// «Piloto en todas · Pista». Lo que se da por hecho (el Piloto, «Sigue
// igual») no se nombra si hay algo más.
export function resumen(pieza) {
  const sonido = textoDe(AUDIOS_SORPRESA, pieza.audio);
  if (pieza.tipo === "piloto") return `En todas · ${sonido}`;
  const posibles = imagenesPosibles(pieza);
  const callado = pieza.tipo === "sorpresa" ? IMAGEN_SIGUE : IMAGEN_PILOTO;
  const valores = NUMEROS_PANTALLA.map((n) => pieza.imagenes[n]);
  const partes = valores.every((v) => v === valores[0])
    ? [`${textoDe(posibles, valores[0])} en todas`]
    : posibles
        .filter((o) => o.clave !== callado)
        .map((o) => [o, NUMEROS_PANTALLA.filter((n) => pieza.imagenes[n] === o.clave)])
        .filter(([, ns]) => ns.length)
        .map(([o, ns]) => `${o.texto} en ${cuales(ns)}`);
  return [...partes, sonido].join(" · ");
}
