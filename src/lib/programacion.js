// La Programación de Multimedia (v125, la reforma «el mando marca el tiempo
// real»; CLAUDE.md 1.11, regla 8). Cada tiempo del Cronograma y cada
// sorpresa dice qué se ve, en qué pantallas y con qué audio. El Piloto
// automático, aparte: uno para todas, y no es lo programado.
//
// - Tiempos: los pasos del Cronograma, en su orden y con su nombre (él:
//   «1 · Acreditación», «2 · Cóctel»). Su programación va DENTRO de cada
//   paso (`programa`): renombrarlo o moverlo en el Cronograma no la pierde.
// - Sorpresas: los vídeos sueltos (Fotos 1, karaoke…), de evento.botonesVideo.
// - Piloto automático: el Logo de siempre (VIDEO_REPOSO), en todas.
//
// Los archivos siguen en cada ordenador (lib/almacenPistas.js), bajo la
// `clave` de cada uno: la imagen en el cajón de vídeos y la mezcla en el de
// pistas. La clave de un tiempo, la primera vez, es su posición («0», «1»…):
// la misma con que Audio guardaba su pista, para no volver a subirla.
import { NUMEROS_PANTALLA } from "./pantallas";
import { VIDEO_REPOSO } from "./ventanaMusica";
import { BOTON_MESAS, BOTON_MARCADOR, botonesVideo, anadirBotonVideo, renombrarBoton } from "./botonesVideo";
import { idsDePasos } from "./horasCronograma";
import { pasoAcreditacion } from "./tiempoRealEnPantalla";
import { pasoAcomodacion } from "./llamadaMesas";

// Qué se ve. «Piloto»: nada propio, se ve el Piloto automático.
export const IMAGEN_VIDEO = "video";
export const IMAGEN_MESAS = "mesas";
export const IMAGEN_MARCADOR = "marcador";
export const IMAGEN_PILOTO = "piloto";
export const IMAGENES = [
  { clave: IMAGEN_VIDEO, texto: "Vídeo" },
  { clave: IMAGEN_MESAS, texto: "Mesas" },
  { clave: IMAGEN_MARCADOR, texto: "Marcador" },
  { clave: IMAGEN_PILOTO, texto: "Piloto" },
];

// Qué suena. «Solo audio» (v125.1, él: «Mezcla» dentro de Audio sonaba a
// mezclar sonidos, y «Aparte» no le decía nada): un audio suelto, en bucle
// mientras dura el tiempo.
// «Ninguno»: la app calla (el DJ, por su canal de la mesa).
export const AUDIO_MEZCLA = "mezcla";
export const AUDIO_VIDEO = "video";
export const AUDIO_NINGUNO = "ninguno";
export const AUDIOS = [
  { clave: AUDIO_MEZCLA, texto: "Solo audio" },
  { clave: AUDIO_VIDEO, texto: "Del vídeo" },
  { clave: AUDIO_NINGUNO, texto: "Ninguno" },
];
// El Piloto automático no tiene «Del vídeo»: el Logo nunca suena (v113).
export const AUDIOS_PILOTO = AUDIOS.filter((a) => a.clave !== AUDIO_VIDEO);

const esImagen = (v) => IMAGENES.some((i) => i.clave === v);
const esAudio = (v) => AUDIOS.some((a) => a.clave === v);
const pantallasValidas = (v) =>
  Array.isArray(v) ? NUMEROS_PANTALLA.filter((n) => v.includes(n)) : null;

const SIN_PANTALLA = "Elige al menos una pantalla: sin ninguna, no se vería en ningún sitio.";
const textoDe = (lista, clave) => lista.find((x) => x.clave === clave)?.texto || "";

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

// Lo que se ve si aún no se ha elegido: el marcador en la Acreditación (en
// una pantalla, como en el evento), las mesas en la Acomodación y, en los
// demás, el Piloto automático.
function porDefecto(bloques) {
  const ids = idsDePasos(bloques);
  const marcador = pasoAcreditacion(bloques);
  const mesas = pasoAcomodacion(bloques);
  return ids.map((id) =>
    id === marcador
      ? { imagen: IMAGEN_MARCADOR, pantallas: [NUMEROS_PANTALLA[0]] }
      : { imagen: id === mesas ? IMAGEN_MESAS : IMAGEN_PILOTO, pantallas: [...NUMEROS_PANTALLA] }
  );
}

export function tiemposDe(evento) {
  const bloques = Array.isArray(evento?.cronogramaBloques) ? evento.cronogramaBloques : [];
  const claves = clavesDeTiempos(bloques);
  const defecto = porDefecto(bloques);
  return bloques.map((b, i) => {
    const p = b?.programa || {};
    const titulo = String(b?.texto || "").trim() || `Tiempo ${i + 1}`;
    return {
      tipo: "tiempo",
      indice: i,
      clave: claves[i],
      titulo,
      rotulo: `${i + 1} · ${titulo}`,
      imagen: esImagen(p.imagen) ? p.imagen : defecto[i].imagen,
      pantallas: pantallasValidas(p.pantallas)?.length ? pantallasValidas(p.pantallas) : defecto[i].pantallas,
      audio: esAudio(p.audio) ? p.audio : AUDIO_MEZCLA,
    };
  });
}

// Lo que se cambia de una pieza, comprobado. Devuelve { programa, aviso }:
// con aviso y sin programa, no se cambia; con los dos, se cambió con una
// salvedad que hay que contar.
function aplicar(actual, cambios, { audios = AUDIOS, conImagen = true } = {}) {
  const nuevo = { ...actual };
  if ("imagen" in cambios) {
    if (!conImagen || !esImagen(cambios.imagen)) return { programa: null, aviso: "" };
    nuevo.imagen = cambios.imagen;
  }
  if ("audio" in cambios) {
    if (!audios.some((a) => a.clave === cambios.audio)) return { programa: null, aviso: "" };
    nuevo.audio = cambios.audio;
  }
  if ("pantallas" in cambios) {
    const pantallas = pantallasValidas(cambios.pantallas) || [];
    if (pantallas.length === 0) return { programa: null, aviso: SIN_PANTALLA };
    nuevo.pantallas = pantallas;
  }
  // «Del vídeo» solo con un vídeo: las mesas, el marcador y el Piloto no
  // traen sonido. Si se elige otra imagen, el audio pasa a «Solo audio».
  if (nuevo.audio === AUDIO_VIDEO && nuevo.imagen && nuevo.imagen !== IMAGEN_VIDEO) {
    if ("audio" in cambios) {
      return { programa: null, aviso: `«${textoDe(AUDIOS, AUDIO_VIDEO)}» solo vale con un vídeo: «${textoDe(IMAGENES, nuevo.imagen)}» no trae sonido.` };
    }
    nuevo.audio = AUDIO_MEZCLA;
    return { programa: nuevo, aviso: `El audio pasa a «${textoDe(AUDIOS, AUDIO_MEZCLA)}»: «${textoDe(IMAGENES, nuevo.imagen)}» no trae sonido.` };
  }
  return { programa: nuevo, aviso: "" };
}

const soloPrograma = ({ clave, imagen, pantallas, audio }) => ({ clave, imagen, pantallas, audio });

// Cambia la programación de un tiempo. Devuelve { bloques, aviso }; al
// guardar, TODOS los pasos se quedan con su clave (si no, uno nuevo podría
// llevarse la posición de otro y, con ella, su mezcla).
export function cambiarTiempo(bloques, indice, cambios) {
  const lista = Array.isArray(bloques) ? bloques : [];
  const tiempos = tiemposDe({ cronogramaBloques: lista });
  const tiempo = tiempos[indice];
  if (!tiempo) return { bloques: lista, aviso: "" };
  const { programa, aviso } = aplicar(tiempo, cambios);
  if (!programa) return { bloques: lista, aviso };
  return {
    bloques: lista.map((b, i) => ({ ...b, programa: soloPrograma(i === indice ? programa : tiempos[i]) })),
    aviso,
  };
}

// ---------- Sorpresas y Piloto automático (evento.botonesVideo) ----------

const DE_LA_APP = new Set([VIDEO_REPOSO, BOTON_MESAS, BOTON_MARCADOR]);

export function sorpresasDe(evento) {
  return botonesVideo(evento)
    .filter((b) => !DE_LA_APP.has(b.clave))
    .map((b) => ({
      tipo: "sorpresa",
      clave: b.clave,
      titulo: b.titulo,
      rotulo: b.titulo,
      imagen: IMAGEN_VIDEO,
      pantallas: pantallasValidas(b.pantallas)?.length ? pantallasValidas(b.pantallas) : [...NUMEROS_PANTALLA],
      audio: esAudio(b.audio) ? b.audio : AUDIO_VIDEO,
    }));
}

export function pilotoDe(evento) {
  const b = botonesVideo(evento).find((x) => x.clave === VIDEO_REPOSO);
  return {
    tipo: "piloto",
    clave: VIDEO_REPOSO,
    titulo: b?.titulo || "Logo",
    rotulo: "Piloto automático",
    imagen: IMAGEN_VIDEO,
    // Uno y el mismo para todas las pantallas (él): no se elige.
    pantallas: [...NUMEROS_PANTALLA],
    audio: AUDIOS_PILOTO.some((a) => a.clave === b?.audio) ? b.audio : AUDIO_MEZCLA,
  };
}

// Cambia una sorpresa o el Piloto en la lista de botones (la de
// botonesVideo, que guarda también `pantallas` y `audio`). { lista, aviso }.
export function cambiarBoton(lista, clave, cambios) {
  const evento = { botonesVideo: lista };
  const esPiloto = clave === VIDEO_REPOSO;
  const actual = esPiloto ? pilotoDe(evento) : sorpresasDe(evento).find((s) => s.clave === clave);
  if (!actual || "imagen" in cambios || (esPiloto && "pantallas" in cambios)) return { lista, aviso: "" };
  const { programa, aviso } = aplicar(actual, cambios, { audios: esPiloto ? AUDIOS_PILOTO : AUDIOS, conImagen: false });
  if (!programa) return { lista, aviso };
  const extra = esPiloto ? { audio: programa.audio } : { pantallas: programa.pantallas, audio: programa.audio };
  return { lista: lista.map((b) => (b.clave === clave ? { ...b, ...extra } : b)), aviso };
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

// Qué archivos pide en un ordenador: la imagen (si es un vídeo propio) y
// la mezcla (si suena una). El Piloto y las sorpresas cargan su vídeo en
// «Vídeos de este ordenador»; aquí también, con la misma clave.
export const pideVideo = (pieza) => pieza.imagen === IMAGEN_VIDEO;
export const pideMezcla = (pieza) => pieza.audio === AUDIO_MEZCLA;

// El resumen de una fila plegada: «Vídeo · 1 2 · Mezcla».
export function resumen(pieza) {
  const pantallas = pieza.tipo === "piloto" ? "Todas" : pieza.pantallas.length === NUMEROS_PANTALLA.length ? "Todas" : pieza.pantallas.join(" ");
  return [pieza.tipo === "tiempo" ? textoDe(IMAGENES, pieza.imagen) : null, pantallas, textoDe(AUDIOS, pieza.audio)].filter(Boolean).join(" · ");
}
