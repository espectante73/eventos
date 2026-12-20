// El álbum de la fiesta (v111, él: «la primera, dentro de la app»).
//
// Él elige las fotos FUERA de la app: descarga el ZIP de Día del evento,
// escoge y arrastra las elegidas. La app las reconoce por el NOMBRE que les
// dio el ZIP (una sola definición: nombresDescargaFotosFiesta) y no vuelve a
// subirlas: el almacén gratis no da para dos copias. Solo sube dos copias
// pequeñas de cada una, hechas en su Mac con el archivo que arrastró:
//   album/<id>-mini.jpg   la cuadrícula del álbum
//   album/<id>-medio.jpg  la foto en grande
// La original solo se baja al pulsar «Descargar». Las grandes, en la
// cuadrícula, gastarían unos 20 GB con 140 personas; el plan gratis da 5.
//
// Y desde la app, una a una (v127.4, él: «quiero tener en cuenta la
// sensibilidad de los demás invitados»): al revisar el álbum, «Sin elegir»
// enseña las que han subido y no están. Solo las ve el anfitrión; ninguna
// entra sola.
//
// En el tablón lo ve SOLO quien tiene email y entra con su enlace personal
// (él), con el álbum abierto: tablon_album le da un pase de 2 horas y, con
// él en la cabecera «x-album», el cajón deja pedir los enlaces de las
// elegidas (album_pase_vale). Ninguna foto dice de quién es (él: «que la
// foto no identifique a nadie por nombre»).
//
// Las TUYAS (v127, él: «fotos que añade el administrador»): las que arrastra
// y no son del ZIP. De estas no hay original en el cajón: la app sube las
// tres copias (album/<id>-original.jpg, reducida a 1,5 MB como las demás) y
// la base las apunta con `archivo`, el nombre y el peso del archivo de su
// ordenador, para no añadirlas dos veces. Elegir las del ZIP no las toca, y
// no salen en el ZIP: ya las tiene.
//
// Los VÍDEOS (v128, él: «dos vídeos de 30 segundos»), también suyos: su fila
// es como la de una foto tuya, con la ruta acabada en .mp4. Van a un cajón
// aparte (el de las fotos rechaza lo que pase de 1,5 MB, y así sigue para
// los invitados), con una portada hecha de un fotograma. En el álbum solo se
// bajan al darles a ▶: de 9 MB cada uno, los dos a 109 personas son 2 GB de
// los 5 del mes. Se encogen ANTES, fuera de la app, en MP4 (H.264): es lo
// que abre cualquier móvil.
import { CUBO_FOTOS_FIESTA, rutaMini, rutaMedio, nombresDescargaFotosFiesta, limpiarNombre, prepararFotoFiesta } from "./fotosFiesta";
import { reducirImagen } from "./fotosAlmacen";
import { fotogramaDeVideo } from "./fotogramaVideo";
import { nombreDelEvento } from "./mensajesWhatsapp";
import { descargarBlob } from "./descargas";
import { esAparatoTactil } from "./mano";
import { conSaltosDeLinea } from "./textoEnriquecido";
import {
  LIMITE_EMAILS_DIA,
  MAX_POR_DIA,
  cupoDeHoy,
  sinProgramar,
  repartirPorFamilias,
  filasCola,
  cuandoSale,
  textoProgramados,
  destinatariosConEnlace,
  pendientesDe,
  deHoy,
  enviarTanda,
  preguntaEnvio,
  textoEnviado,
} from "./emailsEnTandas";

export { rutaMini, rutaMedio };
// Solo las tuyas: la de un invitado está donde él la subió.
export const rutaOriginal = (id) => `album/${id}-original.jpg`;

export const CUBO_VIDEOS_FIESTA = "videos-fiesta";
export const LIMITE_VIDEO = 12 * 1024 * 1024;
export const rutaVideo = (id) => `album/${id}.mp4`;
const esRutaVideo = (ruta) => String(ruta || "").endsWith(".mp4");
export const esVideo = (foto) => esRutaVideo(foto?.ruta);
// Las rutas, cada una en su cajón: [[cubo, rutas]…].
const porCubo = (rutas) =>
  [
    [CUBO_FOTOS_FIESTA, rutas.filter((r) => !esRutaVideo(r))],
    [CUBO_VIDEOS_FIESTA, rutas.filter(esRutaVideo)],
  ].filter(([, suyas]) => suyas.length);

// «77 fotos y 2 vídeos».
export function cuentaAlbum(fotos, videos = 0) {
  const partes = [];
  if (fotos || !videos) partes.push(`${fotos} ${fotos === 1 ? "foto" : "fotos"}`);
  if (videos) partes.push(`${videos} ${videos === 1 ? "vídeo" : "vídeos"}`);
  return partes.join(" y ");
}

// Lado largo y calidad de cada copia: la mini, para tres por fila en un
// móvil con pantalla nítida; la mediana, para verla entera en una pantalla.
const MINI = [640, 0.75];
const MEDIO = [1600, 0.8];

// Lo que dura el pase y sus enlaces; pasado 1 h 30, el tablón lo renueva.
export const HORAS_PASE = 2;
export const RENOVAR_ALBUM_MS = 90 * 60 * 1000;

const normal = (nombre) => String(nombre || "").normalize("NFC");

// Las que añadió el anfitrión (v127) y las que subieron los invitados.
export const esTuya = (foto) => Boolean(foto?.archivo);
export const fotosTuyas = (fotos) => (fotos || []).filter(esTuya);
export const fotosDeInvitados = (fotos) => (fotos || []).filter((f) => !esTuya(f));

// Cuál es en su ordenador: el nombre y el peso. El nombre solo no basta:
// dos cámaras repiten «IMG_0001.jpg».
export const claveArchivo = (archivo) => `${normal(archivo?.name)}|${archivo?.size || 0}`;

// Safari y Chrome no siempre dicen el tipo de una HEIC: entonces, por su final.
export const esArchivoVideo = (archivo) => (archivo?.type ? archivo.type === "video/mp4" : /\.mp4$/i.test(archivo?.name || ""));
const esFoto = (archivo) => (archivo?.type ? archivo.type.startsWith("image/") : /\.(jpe?g|png|heic|heif|webp)$/i.test(archivo?.name || ""));

// Los dos cajones del álbum (fotos y vídeos) como uno, con la sesión del
// anfitrión: la ruta dice cuál. subir y bajar lanzan si falla.
export const cajonAlbum = (supabase) => {
  const cajon = (ruta) => supabase.storage.from(esRutaVideo(ruta) ? CUBO_VIDEOS_FIESTA : CUBO_FOTOS_FIESTA);
  return {
    subir: async (ruta, blob) => {
      const { error } = await cajon(ruta).upload(ruta, blob, { contentType: esRutaVideo(ruta) ? "video/mp4" : "image/jpeg", upsert: true });
      if (error) throw error;
    },
    bajar: async (ruta) => {
      const { data, error } = await cajon(ruta).download(ruta);
      if (error || !data) throw error || new Error("No se pudo bajar la foto");
      return data;
    },
    borrar: (rutas) => Promise.all(porCubo(rutas).map(([cubo, suyas]) => supabase.storage.from(cubo).remove(suyas))),
    // { ruta: enlace }, sin las que no están; null si las fotos no responden.
    enlaces: async (rutas, segundos) => {
      const respuestas = await Promise.all(porCubo(rutas).map(([cubo, suyas]) => supabase.storage.from(cubo).createSignedUrls(suyas, segundos)));
      if (rutas.length && !respuestas[0].data) return null;
      return Object.fromEntries(respuestas.flatMap((r) => r.data || []).filter((d) => d.path && d.signedUrl).map((d) => [d.path, d.signedUrl]));
    },
  };
};

// Las dos copias pequeñas de una foto, [ruta, blob]: la mini sale de la
// mediana, para no abrir la grande dos veces.
async function copiasPequenas(id, archivo, reducir) {
  const medio = await reducir(archivo, MEDIO[0], MEDIO[0], MEDIO[1]);
  return [
    [rutaMedio(id), medio],
    [rutaMini(id), await reducir(medio, MINI[0], MINI[0], MINI[1])],
  ];
}

// Las fotos arrastradas, por el nombre que les dio el ZIP. El Mac puede
// escribir las tildes de otra forma (NFD): se comparan igualadas. Una que
// viene dos veces cuenta una. Las demás fotos son `tuyas`, menos las que ya
// se añadieron (`repetidas`, cuántas); un vídeo MP4 es tuyo también, si no
// pesa demasiado (`grandes`); lo demás, a `desconocidos`.
export function reconocerArchivosAlbum(fotos, archivos) {
  const deInvitados = fotosDeInvitados(fotos);
  const nombres = nombresDescargaFotosFiesta(deInvitados);
  const porNombre = new Map(nombres.map((n, i) => [normal(n.nombre), deInvitados[i]]));
  const yaTuyas = new Set(fotosTuyas(fotos).map((f) => f.archivo));
  const reconocidas = [];
  const tuyas = [];
  const desconocidos = [];
  const grandes = [];
  const vistas = new Set();
  let repetidas = 0;
  for (const archivo of archivos || []) {
    const foto = porNombre.get(normal(archivo?.name));
    if (foto) {
      if (vistas.has(foto.id)) continue;
      vistas.add(foto.id);
      reconocidas.push({ foto, archivo });
    } else if (!esFoto(archivo) && !esArchivoVideo(archivo)) desconocidos.push(String(archivo?.name || ""));
    else if (yaTuyas.has(claveArchivo(archivo))) repetidas++;
    else if (esArchivoVideo(archivo) && archivo.size > LIMITE_VIDEO) grandes.push(archivo.name);
    else {
      yaTuyas.add(claveArchivo(archivo));
      tuyas.push(archivo);
    }
  }
  return { reconocidas, tuyas, repetidas, desconocidos, grandes };
}

// Las que ya estaban en el álbum y no vienen ahora: con ellas se pregunta
// si salen (el álbum = las que arrastró) o se quedan. Las tuyas, nunca:
// salen con su papelera.
export const fueraDelAlbum = (fotos, reconocidas) => {
  const vienen = new Set(reconocidas.map((r) => r.foto.id));
  return fotosDeInvitados(fotos).filter((f) => f.elegida && !vienen.has(f.id));
};

// Añade las tuyas, una a una y por su nombre (es el orden en que saldrán).
// De cada una, sus tres copias y, si están, su apunte en la base; si algo
// falla se borra lo subido y se sigue con la siguiente. Pensado también para
// el móvil (v127.1, él): la foto grande se abre una sola vez (cada copia sale
// de la anterior) y una subida que se corta se intenta otra vez.
//   subir(ruta, blob) lanza si falla; borrar(rutas);
//   anotar({ id, archivo, deFamilia }) → si quedó apuntada.
// Devuelve { anadidas, videos, fallidas, ilegibles, sinCajon }: `videos`,
// cuántas de las añadidas lo son; las ilegibles, por su nombre (un formato
// que este navegador no abre); sinCajon, que falta el de los vídeos.
export async function anadirTuyas({ archivos, deFamilia, subir, anotar, borrar, alAvanzar, reducir = reducirImagen, fotograma = fotogramaDeVideo, nuevoId = () => crypto.randomUUID(), esperar = () => new Promise((r) => setTimeout(r, 2000)) }) {
  const subirConOtroIntento = async (ruta, blob) => {
    try {
      await subir(ruta, blob);
    } catch (_) {
      await esperar();
      await subir(ruta, blob);
    }
  };
  const enOrden = [...archivos].sort((a, b) => a.name.localeCompare(b.name, "es", { numeric: true }));
  const ilegibles = [];
  let anadidas = 0;
  let videos = 0;
  let fallidas = 0;
  let sinCajon = false;
  let hechas = 0;
  for (const archivo of enOrden) {
    let copias = null;
    const id = nuevoId();
    const video = esArchivoVideo(archivo);
    try {
      const original = video ? archivo : await prepararFotoFiesta(archivo, reducir);
      copias = [[video ? rutaVideo(id) : rutaOriginal(id), original], ...(await copiasPequenas(id, video ? await fotograma(archivo) : original, reducir))];
    } catch (_) {
      ilegibles.push(archivo.name);
    }
    if (copias) {
      const subidas = await Promise.allSettled(copias.map(([ruta, blob]) => subirConOtroIntento(ruta, blob)));
      const bien = subidas.every((s) => s.status === "fulfilled") && (await anotar({ id, archivo: claveArchivo(archivo), deFamilia: Boolean(deFamilia) && !video }));
      if (bien) {
        anadidas++;
        if (video) videos++;
      } else {
        fallidas++;
        sinCajon ||= subidas.some((s) => /bucket/i.test(s.reason?.message || ""));
        await borrar(copias.map(([ruta]) => ruta));
      }
    }
    alAvanzar?.(++hechas, enOrden.length);
  }
  return { anadidas, videos, fallidas, ilegibles, sinCajon };
}

// Quita una foto del álbum. Una tuya se borra para siempre: primero en la
// base (deja de verse) y después sus archivos. La de un invitado solo sale:
// vuelve a «Sin elegir», y ahí se ve con sus copias pequeñas (v127.4).
// Devuelve { aviso }.
export async function quitarDelAlbum({ foto, quitar, borrar }) {
  if (!(await quitar(foto.id))) return { aviso: "No se pudo quitar la foto. Vuelve a intentarlo." };
  if (esTuya(foto)) await borrar([foto.ruta, rutaMedio(foto.id), rutaMini(foto.id)]);
  return { aviso: "" };
}

// La pregunta antes de quitarla, la misma en «Tuyas» y al revisar el álbum.
export const preguntaQuitar = (foto) =>
  esVideo(foto)
    ? { titulo: "¿Eliminar este vídeo?", texto: "Sale del álbum y se borra para siempre de la app. El que tienes en tu móvil o en tu ordenador no se toca.", rotulo: "Sí, eliminar" }
    : esTuya(foto)
    ? { titulo: "¿Eliminar esta foto?", texto: "Sale del álbum y se borra para siempre de la app. La que tienes en tu móvil o en tu ordenador no se toca.", rotulo: "Sí, eliminar" }
    : { titulo: "¿Quitar esta foto del álbum?", texto: "Es de un invitado: no se borra. Vuelve a «Sin elegir», donde solo la ves tú." };

// Mete en el álbum UNA de un invitado (v127.4). La base marca la lista que
// recibe y desmarca las demás: se relee antes, para que entren también las
// que ya estaban (o las que eligió en otro dispositivo). Si no viene en la
// lista, no se toca nada: sin conexión, `leer` da una lista vacía y el
// álbum se quedaría solo con esta. Devuelve { aviso }.
export async function elegirUna({ id, leer, elegir }) {
  const deInvitados = fotosDeInvitados(await leer());
  if (!deInvitados.some((f) => f.id === id)) return { aviso: "No se pudo añadir. Comprueba la conexión; si la tienes, quien subió la foto la ha eliminado." };
  const total = await elegir([...deInvitados.filter((f) => f.elegida).map((f) => f.id), id]);
  return { aviso: typeof total === "number" ? "" : "No se pudo añadir la foto. Vuelve a intentarlo." };
}

// Las copias pequeñas de las que aún no las tienen (v127.4), la primera vez
// que se ven en «Sin elegir»: abrir a la vez 50 fotos enteras gastaría la
// memoria del móvil y, cada vez, la descarga del plan gratis. Van de tres en
// tres y quedan en el cajón para la próxima. alTener([[ruta, blob]…]) según
// salen; sigue() dice si continuar. Devuelve cuántas fallaron.
export async function prepararCopias({ fotos, bajar, subir, alTener, sigue = () => true, reducir = reducirImagen }) {
  const cola = [...fotos];
  let fallidas = 0;
  const hilera = async () => {
    while (cola.length && sigue()) {
      const foto = cola.shift();
      try {
        const copias = await copiasPequenas(foto.id, await bajar(foto.ruta), reducir);
        for (const [ruta, blob] of copias) await subir(ruta, blob);
        if (sigue()) alTener(copias);
      } catch (_) {
        fallidas++;
      }
    }
  };
  await Promise.all([hilera(), hilera(), hilera()]);
  return fallidas;
}

// En qué apartado sale (v127.3): donde la puso el anfitrión al revisarlo o,
// si no la movió, donde la marcó quien la subió. Va aparte de `deFamilia`
// porque esa marca da nombre a la foto en el ZIP y sale en su tablón.
export const vaConLasDeFamilia = (foto) => Boolean(foto?.albumFamilia ?? foto?.deFamilia);

// Escribe el álbum: las copias pequeñas de las que entran, la marca en la
// base y, al final, borra las copias de las que salen. `quitarOtras`: las de
// antes que no vienen salen (true) o se quedan (false).
// subir(ruta, blob) lanza si falla; elegir(ids) devuelve cuántas quedan
// (null si no se pudo); borrar(rutas).
// Devuelve { total, fallidas, aviso }: con `aviso`, no se tocó el álbum.
export async function prepararAlbum({ fotos, reconocidas, quitarOtras, subir, elegir, borrar, reducir = reducirImagen, alAvanzar }) {
  const antes = fotosDeInvitados(fotos).filter((f) => f.elegida);
  const porSubir = reconocidas.filter((r) => !r.foto.elegida);
  const fallaron = new Set();
  let hechas = 0;
  for (const { foto, archivo } of porSubir) {
    try {
      for (const [ruta, blob] of await copiasPequenas(foto.id, archivo, reducir)) await subir(ruta, blob);
    } catch (_) {
      fallaron.add(foto.id);
    }
    alAvanzar?.(++hechas, porSubir.length);
  }
  const entran = reconocidas.map((r) => r.foto.id).filter((id) => !fallaron.has(id));
  const quedan = quitarOtras ? entran : [...new Set([...antes.map((f) => f.id), ...entran])];
  const total = await elegir(quedan);
  if (total === null || total === undefined) return { total: antes.length, fallidas: fallaron.size, aviso: "No se pudo guardar el álbum. Vuelve a intentarlo." };
  const siguen = new Set(quedan);
  const salen = antes.filter((f) => !siguen.has(f.id));
  if (salen.length) await borrar(salen.flatMap((f) => [rutaMini(f.id), rutaMedio(f.id)]));
  return { total, fallidas: fallaron.size, aviso: "" };
}

// Lo que se le cuenta al terminar (norma 13: en qué se ha podido equivocar).
const algunas = (nombres) => `${nombres.slice(0, 3).join(", ")}${nombres.length > 3 ? "…" : ""}`;
export function textoAlbumPreparado({ total, videos = 0, fallidas = 0, desconocidos = [], repetidas = 0, ilegibles = [], grandes = [], sinCajon = false }) {
  const lineas = [`El álbum tiene ${cuentaAlbum(total - videos, videos)}.`];
  if (repetidas) lineas.push(repetidas === 1 ? "1 ya estaba: no se repite." : `${repetidas} ya estaban: no se repiten.`);
  if (desconocidos.length) {
    const n = desconocidos.length;
    lineas.push(`${n} no ${n === 1 ? "es una foto ni un vídeo MP4 y no se ha añadido" : "son fotos ni vídeos MP4 y no se han añadido"}: ${algunas(desconocidos)}`);
  }
  if (grandes.length) {
    const n = grandes.length;
    lineas.push(`${n} ${n === 1 ? "vídeo pesa" : "vídeos pesan"} más de 12 MB: ${algunas(grandes)}. Hay que ${n === 1 ? "encogerlo" : "encogerlos"} antes.`);
  }
  if (ilegibles.length) {
    const n = ilegibles.length;
    lineas.push(`${n} no se ${n === 1 ? "pudo" : "pudieron"} abrir: ${algunas(ilegibles)}. Si son del iPhone (HEIC), añádelas con la app abierta en Safari.`);
  }
  if (sinCajon) lineas.push("Falta subir el SQL de la versión 128 para añadir vídeos.");
  else if (fallidas) lineas.push(`${fallidas} no se ${fallidas === 1 ? "pudo" : "pudieron"} subir: vuelve a elegir${fallidas === 1 ? "la" : "las"}; las que ya están no se repiten.`);
  return lineas.join("\n");
}

// Los enlaces de las fotos, con el pase en la cabecera (el cajón está
// cerrado). Devuelve { ruta: enlace }; la que falle, no sale.
export async function firmarRutasAlbum(pase, rutas, opciones) {
  const partes = await Promise.all(porCubo(rutas).map(([cubo, suyas]) => firmarEnCubo(cubo, pase, suyas, opciones)));
  return Object.assign({}, ...partes);
}
export async function firmarEnCubo(cubo, pase, rutas, { url = import.meta.env.VITE_SUPABASE_URL, clave = import.meta.env.VITE_SUPABASE_ANON_KEY, pedir = fetch } = {}) {
  try {
    const r = await pedir(`${url}/storage/v1/object/sign/${cubo}`, {
      method: "POST",
      headers: { apikey: clave, Authorization: `Bearer ${clave}`, "Content-Type": "application/json", "x-album": pase },
      body: JSON.stringify({ expiresIn: HORAS_PASE * 3600, paths: rutas }),
    });
    if (!r.ok) return {};
    const filas = await r.json();
    return Object.fromEntries((filas || []).filter((f) => f?.path && f?.signedURL && !f.error).map((f) => [f.path, encodeURI(`${url}/storage/v1${f.signedURL}`)]));
  } catch (_) {
    return {};
  }
}

// Cada foto con sus enlaces; la que no los tiene, no sale.
const conEnlaces = (fotos, enlaces) =>
  fotos
    .map((f) => ({ id: f.id, deFamilia: vaConLasDeFamilia(f), mini: enlaces[rutaMini(f.id)], medio: enlaces[rutaMedio(f.id)], original: enlaces[f.ruta], ...(esVideo(f) ? { video: true } : {}) }))
    // Un vídeo sin su enlace sería una portada que no se puede ver.
    .filter((f) => f.mini && f.medio && (!f.video || f.original));

// El mismo álbum para revisarlo antes de abrirlo (v127.3, él: «editar el
// álbum antes de mostrarlo»): las elegidas, en el orden en que las da
// tablon_album, con los enlaces que pide el anfitrión.
export const elegidasEnOrden = (fotos) => (fotos || []).filter((f) => f.elegida).sort((a, b) => new Date(a.creadaEn) - new Date(b.creadaEn));
// `sinElegir` (v127.4): las de los invitados que no están, la más nueva
// primero. Sin `mini`, aún se está preparando.
export const sinElegir = (fotos) => fotosDeInvitados(fotos).filter((f) => !f.elegida).sort((a, b) => new Date(b.creadaEn) - new Date(a.creadaEn));
export const albumDeRevision = (fotos, enlaces) => ({
  fotos: conEnlaces(elegidasEnOrden(fotos), enlaces),
  sinElegir: sinElegir(fotos).map((f) => {
    const [mini, medio] = [enlaces[rutaMini(f.id)], enlaces[rutaMedio(f.id)]];
    return { id: f.id, ...(mini && medio ? { mini, medio } : {}) };
  }),
});

// El álbum para el tablón: null si no lo puede ver (sin enlace personal,
// sin email, cerrado o vacío). Cada foto: { id, deFamilia, mini, medio, original }.
export async function leerAlbum(supabase, { token, clave, respuesta }, firmar = firmarRutasAlbum) {
  if (!clave) return null;
  const { data, error } = await supabase.rpc("tablon_album", { p_token: token, p_clave: clave, p_respuesta: respuesta });
  if (error || !data?.pase || !data.fotos?.length) return null;
  const enlaces = await firmar(data.pase, data.fotos.flatMap((f) => [rutaMini(f.id), rutaMedio(f.id), f.ruta]));
  const fotos = conEnlaces(data.fotos, enlaces);
  return fotos.length ? { fotos, leidoEn: Date.now() } : null;
}

// «Las Bodas de todos - 12.jpg»: sin el nombre de nadie.
export const archivoFotoAlbum = (evento, numero, video = false) => `${limpiarNombre(nombreDelEvento(evento)) || "Álbum"} - ${numero}.${video ? "mp4" : "jpg"}`;

// «Descargar»: la original (o el vídeo). En el móvil, con su menú de compartir (ahí está
// «Guardar imagen», que la deja en sus fotos); si no se puede, a Descargas.
// Devuelve { aviso, enDescargas }.
export async function guardarFotoAlbum(enlace, nombreArchivo, { pedir = fetch, nav = navigator, tactil = esAparatoTactil(), descargar = descargarBlob } = {}) {
  try {
    const r = await pedir(enlace);
    if (!r.ok) return { aviso: "No se pudo descargar. Vuelve a intentarlo." };
    const blob = await r.blob();
    const archivo = new File([blob], nombreArchivo, { type: esRutaVideo(nombreArchivo) ? "video/mp4" : "image/jpeg" });
    if (tactil && nav?.canShare?.({ files: [archivo] })) {
      try {
        await nav.share({ files: [archivo] });
        return { aviso: "", enDescargas: false };
      } catch (e) {
        if (e?.name === "AbortError") return { aviso: "", enDescargas: false };
      }
    }
    descargar(nombreArchivo, blob);
    return { aviso: "", enDescargas: true };
  } catch (_) {
    return { aviso: "No se pudo descargar. Vuelve a intentarlo." };
  }
}

// ---------- El email del álbum (v111.1, paso 2) ----------
//
// Uno a CADA PERSONA con email (no uno por familia): el álbum solo se ve
// con su propio enlace personal, y cada email lleva el suyo. El texto, el
// suyo (Plantillas de email); el asunto y el botón «Ver el álbum», la app
// (album_email_html). Sale en tandas, como el de opinión y fotos
// (lib/emailsEnTandas.js): como mucho 60 al día y sin partir familias.

export const CAMPO_PLANTILLA_ALBUM = "plantillaAlbum";
export const PLANTILLA_ALBUM =
  "Hola,\n\nYa está listo el álbum del evento: las fotos de familia y los momentos que compartieron los invitados.\n\nPuedes descargar las que quieras, una a una.\n\nEl enlace es solo para ti: no lo compartas.";
export const asuntoAlbum = (evento) => `Álbum del evento — ${nombreDelEvento(evento) || "evento"}`;
export const htmlAlbum = (evento) => conSaltosDeLinea(evento?.[CAMPO_PLANTILLA_ALBUM] || PLANTILLA_ALBUM);
// Las tandas, la cuenta del día y los textos: la pieza común de los emails
// en tandas (lib/emailsEnTandas.js, v124), con los nombres de aquí.
export const TIPO_EMAIL_ALBUM = "album";
export { LIMITE_EMAILS_DIA, cupoDeHoy, sinProgramar, repartirPorFamilias, filasCola, cuandoSale, textoProgramados };
export const MAX_ALBUM_DIA = MAX_POR_DIA;
// Quién lo recibe: los mismos que pueden verlo (tablon_album), con email y
// con enlace personal.
export const destinatariosAlbum = destinatariosConEnlace;
export const pendientesAlbum = (destinatarios, avisos, recien) => pendientesDe(TIPO_EMAIL_ALBUM, destinatarios, avisos, recien);
export const albumDeHoy = (avisos, ahora) => deHoy(TIPO_EMAIL_ALBUM, avisos, ahora);
export const enviarEmailsAlbum = enviarTanda;
export const preguntaEmailAlbum = preguntaEnvio;
export const textoEmailAlbumEnviado = textoEnviado;
