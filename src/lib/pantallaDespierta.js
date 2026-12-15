// Que la pantalla no se apague mientras se suben muchas fotos (v127.1, él:
// «las subiré desde el móvil»): al bloquearse, el iPhone para la app y la
// subida con ella. Al cambiar de app el permiso se pierde: se pide otra vez
// al volver. Devuelve la función que la deja dormir. Sin esa función en el
// navegador, no pasa nada.
export function pantallaDespierta(win = window) {
  const { navigator: nav, document: doc } = win;
  let cerrojo = null;
  let activa = true;
  const pedir = () => {
    if (doc.visibilityState !== "visible") return;
    nav.wakeLock
      ?.request("screen")
      .then((c) => {
        if (activa) cerrojo = c;
        else c.release?.();
      })
      .catch(() => {});
  };
  pedir();
  doc.addEventListener("visibilitychange", pedir);
  return () => {
    activa = false;
    doc.removeEventListener("visibilitychange", pedir);
    cerrojo?.release?.()?.catch?.(() => {});
  };
}
