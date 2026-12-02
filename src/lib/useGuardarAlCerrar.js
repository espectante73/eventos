// Lo escrito y aún sin guardar se guarda también AL CERRAR (v109.5, él:
// «lo cambié en el móvil, cerré y no cambió»).
//
// Los textos largos se guardan al salir del campo (onBlur), para que el
// Deshacer y el historial recojan versiones de verdad. Pero en el móvil
// tocar la X de una ventana, plegar una sección o cambiar de app no saca
// al campo de la escritura: la ventana se cerraba con el campo aún dentro
// y lo escrito se perdía sin avisar. Aquí, lo mismo que hace el onBlur se
// hace también al desaparecer el campo (cerrar, plegar) y al ocultarse la
// página (cambiar de app, bloquear el móvil).
//
// `guardarSiCambio`: la misma función del onBlur, que ya mira si hay algo
// nuevo (si no lo hay, no hace nada). Llamarla de más no guarda dos veces.
import { useEffect, useRef } from "react";

export function useGuardarAlCerrar(guardarSiCambio) {
  const ultima = useRef(guardarSiCambio);
  useEffect(() => {
    ultima.current = guardarSiCambio;
  });
  useEffect(() => {
    const guardar = () => ultima.current?.();
    const alOcultar = () => {
      if (document.visibilityState === "hidden") guardar();
    };
    document.addEventListener("visibilitychange", alOcultar);
    window.addEventListener("pagehide", guardar);
    return () => {
      document.removeEventListener("visibilitychange", alOcultar);
      window.removeEventListener("pagehide", guardar);
      guardar();
    };
  }, []);
}
