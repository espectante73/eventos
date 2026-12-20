// La imagen de fondo de Mi cuenta → Apariencia (v132.1), en el propio
// dispositivo: como los colores, cada uno la suya, y no ocupa sitio en el
// almacén de la app (que es de pago al llenarse). IndexedDB, porque es el
// único almacén del navegador que guarda una foto; a secas y no el de una
// ventana: es del sitio entero (ver lib/almacenPistas.js).
import { reducirImagen } from "./fotosAlmacen";

const NOMBRE_BD = "eventos-apariencia";
const CAJON = "fondo";
const CLAVE = "imagen";

// De fondo de pantalla basta: el lado mayor del ordenador más grande.
export const LADO_FONDO = 2400;

function abrirBD(bdi = globalThis.indexedDB) {
  return new Promise((resolve, reject) => {
    if (!bdi) return reject(new Error("Este navegador no guarda imágenes"));
    const peticion = bdi.open(NOMBRE_BD, 1);
    peticion.onupgradeneeded = () => {
      if (!peticion.result.objectStoreNames.contains(CAJON)) peticion.result.createObjectStore(CAJON);
    };
    peticion.onsuccess = () => resolve(peticion.result);
    peticion.onerror = () => reject(peticion.error);
  });
}

function conCajon(modo, trabajo, bdi) {
  return abrirBD(bdi).then(
    (bd) =>
      new Promise((resolve, reject) => {
        const transaccion = bd.transaction(CAJON, modo);
        const peticion = trabajo(transaccion.objectStore(CAJON));
        peticion.onsuccess = () => resolve(peticion.result);
        peticion.onerror = () => reject(peticion.error);
        transaccion.oncomplete = () => bd.close();
      })
  );
}

// La foto elegida, reducida antes de guardarla (una del carrete puede pesar
// 15 MB). Devuelve { aviso } con texto si no se pudo.
export async function guardarImagenFondo(archivo, { reducir = reducirImagen, bdi } = {}) {
  try {
    const reducida = await reducir(archivo, LADO_FONDO, LADO_FONDO);
    await conCajon("readwrite", (cajon) => cajon.put(reducida, CLAVE), bdi);
    return { aviso: "" };
  } catch (e) {
    return { aviso: "No se ha podido guardar la imagen. Prueba con otra foto (JPG o PNG).", detalle: String(e?.message || e) };
  }
}

// La foto guardada (un Blob), o null si no hay o no se puede leer: el fondo
// es un adorno y nunca debe romper la pantalla.
export async function leerImagenFondo({ bdi } = {}) {
  try {
    return (await conCajon("readonly", (cajon) => cajon.get(CLAVE), bdi)) || null;
  } catch (_) {
    return null;
  }
}
