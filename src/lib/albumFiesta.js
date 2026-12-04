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
// En el tablón lo ve SOLO quien tiene email y entra con su enlace personal
// (él), con el álbum abierto: tablon_album le da un pase de 2 horas y, con
// él en la cabecera «x-album», el cajón deja pedir los enlaces de las
// elegidas (album_pase_vale). Ninguna foto dice de quién es (él: «que la
// foto no identifique a nadie por nombre»).
import { CUBO_FOTOS_FIESTA, nombresDescargaFotosFiesta, limpiarNombre } from "./fotosFiesta";
import { reducirImagen } from "./fotosAlmacen";
import { nombreDelEvento } from "./mensajesWhatsapp";
import { descargarBlob } from "./descargas";
import { esAparatoTactil } from "./mano";
import { emailDeInvitado } from "./invitados";
import { enlacePersonalDeFicha } from "./url";
import { nombreCompleto } from "./formato";
import { conSaltosDeLinea } from "./textoEnriquecido";
import { estadoEntrega, grupoEntrega } from "./entregaEmail";

export const rutaMini = (id) => `album/${id}-mini.jpg`;
export const rutaMedio = (id) => `album/${id}-medio.jpg`;

// Lado largo y calidad de cada copia: la mini, para tres por fila en un
// móvil con pantalla nítida; la mediana, para verla entera en una pantalla.
const MINI = [640, 0.75];
const MEDIO = [1600, 0.8];

// Lo que dura el pase y sus enlaces; pasado 1 h 30, el tablón lo renueva.
export const HORAS_PASE = 2;
export const RENOVAR_ALBUM_MS = 90 * 60 * 1000;

const normal = (nombre) => String(nombre || "").normalize("NFC");

// Las fotos arrastradas, por el nombre que les dio el ZIP. El Mac puede
// escribir las tildes de otra forma (NFD): se comparan igualadas. Una que
// viene dos veces cuenta una.
export function reconocerArchivosAlbum(fotos, archivos) {
  const nombres = nombresDescargaFotosFiesta(fotos);
  const porNombre = new Map(nombres.map((n, i) => [normal(n.nombre), fotos[i]]));
  const reconocidas = [];
  const desconocidos = [];
  const vistas = new Set();
  for (const archivo of archivos || []) {
    const foto = porNombre.get(normal(archivo?.name));
    if (!foto) desconocidos.push(String(archivo?.name || ""));
    else if (!vistas.has(foto.id)) {
      vistas.add(foto.id);
      reconocidas.push({ foto, archivo });
    }
  }
  return { reconocidas, desconocidos };
}

// Las que ya estaban en el álbum y no vienen ahora: con ellas se pregunta
// si salen (el álbum = las que arrastró) o se quedan.
export const fueraDelAlbum = (fotos, reconocidas) => {
  const vienen = new Set(reconocidas.map((r) => r.foto.id));
  return fotos.filter((f) => f.elegida && !vienen.has(f.id));
};

// Escribe el álbum: las copias pequeñas de las que entran, la marca en la
// base y, al final, borra las copias de las que salen. `quitarOtras`: las de
// antes que no vienen salen (true) o se quedan (false).
// subir(ruta, blob) lanza si falla; elegir(ids) devuelve cuántas quedan
// (null si no se pudo); borrar(rutas).
// Devuelve { total, fallidas, aviso }: con `aviso`, no se tocó el álbum.
export async function prepararAlbum({ fotos, reconocidas, quitarOtras, subir, elegir, borrar, reducir = reducirImagen, alAvanzar }) {
  const antes = fotos.filter((f) => f.elegida);
  const porSubir = reconocidas.filter((r) => !r.foto.elegida);
  const fallaron = new Set();
  let hechas = 0;
  for (const { foto, archivo } of porSubir) {
    try {
      await subir(rutaMini(foto.id), await reducir(archivo, MINI[0], MINI[0], MINI[1]));
      await subir(rutaMedio(foto.id), await reducir(archivo, MEDIO[0], MEDIO[0], MEDIO[1]));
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
export function textoAlbumPreparado({ total, fallidas, desconocidos }) {
  const lineas = [`El álbum tiene ${total} ${total === 1 ? "foto" : "fotos"}.`];
  if (desconocidos.length) {
    const n = desconocidos.length;
    lineas.push(
      `${n} no ${n === 1 ? "se reconoce" : "se reconocen"}: tienen que llevar el nombre que les dio el ZIP (da igual la carpeta). ${desconocidos.slice(0, 3).join(", ")}${n > 3 ? "…" : ""}`
    );
  }
  if (fallidas) lineas.push(`${fallidas} no se ${fallidas === 1 ? "pudo" : "pudieron"} subir: vuelve a arrastrar${fallidas === 1 ? "la" : "las"}.`);
  return lineas.join("\n");
}

// Los enlaces de las fotos, con el pase en la cabecera (el cajón está
// cerrado). Devuelve { ruta: enlace }; la que falle, no sale.
export async function firmarRutasAlbum(pase, rutas, { url = import.meta.env.VITE_SUPABASE_URL, clave = import.meta.env.VITE_SUPABASE_ANON_KEY, pedir = fetch } = {}) {
  try {
    const r = await pedir(`${url}/storage/v1/object/sign/${CUBO_FOTOS_FIESTA}`, {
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

// El álbum para el tablón: null si no lo puede ver (sin enlace personal,
// sin email, cerrado o vacío). Cada foto: { id, deFamilia, mini, medio, original }.
export async function leerAlbum(supabase, { token, clave, respuesta }, firmar = firmarRutasAlbum) {
  if (!clave) return null;
  const { data, error } = await supabase.rpc("tablon_album", { p_token: token, p_clave: clave, p_respuesta: respuesta });
  if (error || !data?.pase || !data.fotos?.length) return null;
  const enlaces = await firmar(data.pase, data.fotos.flatMap((f) => [rutaMini(f.id), rutaMedio(f.id), f.ruta]));
  const fotos = data.fotos
    .map((f) => ({ id: f.id, deFamilia: Boolean(f.deFamilia), mini: enlaces[rutaMini(f.id)], medio: enlaces[rutaMedio(f.id)], original: enlaces[f.ruta] }))
    .filter((f) => f.mini && f.medio);
  return fotos.length ? { fotos, leidoEn: Date.now() } : null;
}

// «Las Bodas de todos - 12.jpg»: sin el nombre de nadie.
export const archivoFotoAlbum = (evento, numero) => `${limpiarNombre(nombreDelEvento(evento)) || "Álbum"} - ${numero}.jpg`;

// «Descargar»: la original. En el móvil, con su menú de compartir (ahí está
// «Guardar imagen», que la deja en sus fotos); si no se puede, a Descargas.
// Devuelve { aviso, enDescargas }.
export async function guardarFotoAlbum(enlace, nombreArchivo, { pedir = fetch, nav = navigator, tactil = esAparatoTactil(), descargar = descargarBlob } = {}) {
  try {
    const r = await pedir(enlace);
    if (!r.ok) return { aviso: "No se pudo descargar la foto. Vuelve a intentarlo." };
    const blob = await r.blob();
    const archivo = new File([blob], nombreArchivo, { type: "image/jpeg" });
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
    return { aviso: "No se pudo descargar la foto. Vuelve a intentarlo." };
  }
}

// ---------- El email del álbum (v111.1, paso 2) ----------
//
// Uno a CADA PERSONA con email (no uno por familia): el álbum solo se ve
// con su propio enlace personal, y cada email lleva el suyo. El texto, el
// suyo (Plantillas de email); el asunto y el botón «Ver el álbum», la app
// (anfitrion_enviar_album). El límite gratis de Resend es de 100 al día:
// sale hasta donde quepa y el resto, otro día con el mismo botón.

export const CAMPO_PLANTILLA_ALBUM = "plantillaAlbum";
export const PLANTILLA_ALBUM =
  "Hola,\n\nYa está listo el álbum del evento: las fotos de familia y los momentos que compartieron los invitados.\n\nPuedes descargar las que quieras, una a una.\n\nEl enlace es solo para ti: no lo compartas.";
export const asuntoAlbum = (evento) => `Álbum del evento — ${nombreDelEvento(evento) || "evento"}`;
export const htmlAlbum = (evento) => conSaltosDeLinea(evento?.[CAMPO_PLANTILLA_ALBUM] || PLANTILLA_ALBUM);
export const LIMITE_EMAILS_DIA = 100;

const emailLimpio = (email) => String(email || "").trim().toLowerCase();

// Quién lo recibe: los mismos que pueden verlo (tablon_album): con email
// (el suyo o el de su cuenta de colaborador) y con enlace personal. Dos con
// el mismo email reciben uno: el primero.
export function destinatariosAlbum(invitados, colaboradores, evento, tokenTablon) {
  const vistos = new Set();
  const lista = [];
  for (const g of invitados || []) {
    const email = emailDeInvitado(g, colaboradores);
    const enlace = enlacePersonalDeFicha(evento?.urlPublica, tokenTablon, g);
    if (!email || !enlace || vistos.has(emailLimpio(email))) continue;
    vistos.add(emailLimpio(email));
    lista.push({ id: g.id, nombre: nombreCompleto(g), email, enlace });
  }
  return lista;
}

// Los que aún no lo tienen: a su email no ha salido ninguno del álbum, o
// el que salió no llegó (rebotó o Resend lo rechazó, p. ej. por el límite).
// `recien`: los que acaban de salir y aún no están en la lista de avisos.
export function pendientesAlbum(destinatarios, avisos, recien = new Set()) {
  const tienen = new Set(
    (avisos || []).filter((a) => a.tipo === "album" && grupoEntrega(estadoEntrega(a)) !== "noLlego").map((a) => emailLimpio(a.destinatario))
  );
  return destinatarios.filter((d) => !tienen.has(emailLimpio(d.email)) && !recien.has(emailLimpio(d.email)));
}

// Cuántos caben hoy: el límite, menos todo lo que ha salido hoy (de
// cualquier tipo). Se renueva a medianoche (UTC: en Canarias, en invierno,
// la misma hora).
export function cupoDeHoy(avisos, ahora = new Date()) {
  const hoy = ahora.toISOString().slice(0, 10);
  const hoyEnviados = (avisos || []).filter((a) => a.creadoEn && new Date(a.creadoEn).toISOString().slice(0, 10) === hoy).length;
  return Math.max(0, LIMITE_EMAILS_DIA - hoyEnviados);
}

// Envía la tanda: hasta el cupo; en Modo Pruebas, uno solo (va a él).
// enviar(destinatario) devuelve si salió. Devuelve { enviados: [emails],
// fallidos, quedan }.
export async function enviarEmailsAlbum({ pendientes, cupo, enviar, modoPruebas = false, alAvanzar }) {
  const tanda = pendientes.slice(0, modoPruebas ? Math.min(1, cupo) : cupo);
  const enviados = [];
  let fallidos = 0;
  for (const d of tanda) {
    if (await enviar(d)) enviados.push(d.email);
    else fallidos++;
    alAvanzar?.(enviados.length + fallidos, tanda.length);
  }
  return { enviados, fallidos, quedan: modoPruebas ? pendientes.length : pendientes.length - enviados.length };
}

// Lo que se le pregunta antes y lo que se le cuenta después.
export function preguntaEmailAlbum({ pendientes, cupo, modoPruebas }) {
  if (modoPruebas) return "Modo Pruebas: sale uno solo, a tu email, para verlo.";
  const n = pendientes;
  if (cupo >= n) return `A ${n} ${n === 1 ? "persona" : "personas"}, cada una con su enlace.`;
  return `Hoy a ${cupo} de ${n}: el límite gratis es de ${LIMITE_EMAILS_DIA} emails al día. A los ${n - cupo} restantes, pulsando «Enviar» otro día.`;
}
export function textoEmailAlbumEnviado({ enviados, fallidos, quedan, modoPruebas }) {
  if (modoPruebas) return enviados ? "Modo Pruebas: te ha llegado a tu email." : "No salió: vuelve a intentarlo.";
  return [
    `Enviado a ${enviados} ${enviados === 1 ? "persona" : "personas"}.`,
    fallidos && `No salió a ${fallidos}: vuelve a pulsar «Enviar».`,
    quedan > fallidos && `Faltan ${quedan - fallidos}: pulsa «Enviar» otro día (${LIMITE_EMAILS_DIA} al día).`,
  ]
    .filter(Boolean)
    .join("\n");
}
