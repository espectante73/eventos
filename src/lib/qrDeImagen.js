// Leer el QR de una imagen (él, v111.4): la invitación guardada en el móvil,
// una captura del email o una foto de la impresa. Un móvil no puede
// escanear su propia pantalla, así que se elige la imagen. La librería,
// solo al usarlo (como en LectorQr).
// Se prueba a varios tamaños: con una foto muy grande o muy pequeña, el
// lector a veces no lo ve a la primera.
const LADOS = [1600, 1000, 700];

async function cargarImagen(archivo) {
  if (typeof createImageBitmap === "function") return createImageBitmap(archivo);
  const url = URL.createObjectURL(archivo);
  try {
    const imagen = new Image();
    imagen.src = url;
    await imagen.decode();
    return imagen;
  } finally {
    URL.revokeObjectURL(url);
  }
}

// El texto del QR, o "" si no hay ninguno (o la imagen no se puede abrir).
export async function leerQrDeImagen(archivo, { cargar = cargarImagen, descodificar, lienzo } = {}) {
  try {
    const jsQR = descodificar || (await import("jsqr")).default;
    const imagen = await cargar(archivo);
    const ancho = imagen?.width;
    const alto = imagen?.height;
    if (!ancho || !alto) return "";
    const papel = lienzo || document.createElement("canvas");
    const pincel = papel.getContext("2d", { willReadFrequently: true });
    const probados = new Set();
    for (const lado of LADOS) {
      const escala = Math.min(1, lado / Math.max(ancho, alto));
      const w = Math.round(ancho * escala);
      const h = Math.round(alto * escala);
      if (probados.has(w)) continue;
      probados.add(w);
      papel.width = w;
      papel.height = h;
      pincel.drawImage(imagen, 0, 0, w, h);
      const { data, width, height } = pincel.getImageData(0, 0, w, h);
      const texto = jsQR(data, width, height)?.data;
      if (texto) return texto;
    }
    return "";
  } catch {
    return "";
  }
}
