// Un fotograma de un vídeo, en JPEG (v128): la portada de los vídeos del
// álbum. Del primer tercio, que el principio suele salir movido o en negro.
// Rechaza si este navegador no lo abre (o tarda más de `espera`).
export function fotogramaDeVideo(archivo, { espera = 20000 } = {}) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(archivo);
    const video = document.createElement("video");
    let acabado = false;
    const acabar = (blob) => {
      if (acabado) return;
      acabado = true;
      clearTimeout(reloj);
      video.removeAttribute("src");
      video.load();
      URL.revokeObjectURL(url);
      if (blob) resolve(blob);
      else reject(new Error("No se pudo abrir el vídeo"));
    };
    const reloj = setTimeout(() => acabar(null), espera);
    const pintar = () => {
      try {
        const lienzo = document.createElement("canvas");
        lienzo.width = video.videoWidth;
        lienzo.height = video.videoHeight;
        lienzo.getContext("2d").drawImage(video, 0, 0);
        lienzo.toBlob(
          (blob) => {
            lienzo.width = 0;
            lienzo.height = 0;
            acabar(blob);
          },
          "image/jpeg",
          0.9
        );
      } catch (_) {
        acabar(null);
      }
    };
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.onloadeddata = () => {
      video.currentTime = video.duration / 3;
    };
    video.onseeked = pintar;
    video.onerror = () => acabar(null);
    video.src = url;
  });
}
