// Una entrada del tablón que es una imagen (v107, él: «al tocar … programa
// del evento, que se abra directamente la imagen completa en la pantalla.
// Sin necesidad de que el usuario tenga que hacer nada más … Luego con su X
// para cerrar»).
//
// La imagen vive en el cajón `imagenes-evento`, como la portada (norma «Las
// imágenes viven FUERA de la base»): en la fila solo va su dirección. El
// cajón es público, así que quien tenga la dirección la ve: es para lo que
// se publica en el tablón, no para nada privado.
import { CUBO_IMAGENES_EVENTO } from "./imagenesEvento";

// El nombre en el cajón: uno por entrada, fijo, para que «Cambiar» pise la
// anterior en vez de ir dejando archivos.
export function nombreImagenNovedad(id) {
  return `novedad-${id}`;
}

// Sin el SQL de la v107 la base no tiene la columna y tiraría la imagen sin
// decir nada. Las filas que vienen de la base la traen (aunque vacía); una
// recién creada aquí no, hasta que la base la devuelve.
export function imagenGuardable(novedades) {
  return (novedades || []).some((n) => n && Object.prototype.hasOwnProperty.call(n, "imagen"));
}

export const AVISO_SIN_SQL_IMAGEN = "Falta subir el SQL de la versión 107: hasta entonces, la imagen no se guarda.";

function cambiarImagen(novedades, id, imagen) {
  if (!imagenGuardable(novedades)) return { novedades, aviso: AVISO_SIN_SQL_IMAGEN };
  if (!novedades.some((n) => n.id === id)) return { novedades, aviso: "Esa entrada ya no está: vuelve a abrir Novedades." };
  return { novedades: novedades.map((n) => (n.id === id ? { ...n, imagen } : n)), aviso: "" };
}

export function ponerImagenNovedad(novedades, id, url) {
  return cambiarImagen(novedades, id, url || null);
}

export function quitarImagenNovedad(novedades, id) {
  return cambiarImagen(novedades, id, null);
}

// La ruta dentro del cajón, sacada de su dirección pública (para borrar el
// archivo al quitarla). "" si no es de este cajón.
export function rutaImagenNovedad(url) {
  const marca = `/${CUBO_IMAGENES_EVENTO}/`;
  const texto = String(url || "");
  const desde = texto.indexOf(marca);
  if (desde < 0) return "";
  const ruta = texto.slice(desde + marca.length).split(/[?#]/)[0];
  return /^novedad-/.test(ruta) ? decodeURIComponent(ruta) : "";
}
