// Subir o bajar el volumen manteniendo pulsado (2026-08-31, él: con pasos
// del 2 %, ir de 80 a 40 exigía 20 toques): un toque suelto da un paso;
// si se sigue pulsando, a los 400 ms arranca solo, un paso cada 120 ms.
// Lo comparten la música (los tiempos) y el vídeo (v113.2, entero).
import { useCallback, useEffect, useRef } from "react";

export const ESPERA_REPETIR = 400;
export const CICLO_REPETIR = 120;

// `alPaso(direccion)`: -1 baja, 1 sube. Devuelve, para cada dirección, lo
// que se le pone al botón.
export function useMantenerPulsado(alPaso) {
  const tiempos = useRef({ espera: null, ciclo: null });
  const pasoRef = useRef(alPaso);
  pasoRef.current = alPaso;
  const parar = useCallback(() => {
    clearTimeout(tiempos.current.espera);
    clearInterval(tiempos.current.ciclo);
    tiempos.current = { espera: null, ciclo: null };
  }, []);
  useEffect(() => parar, [parar]);
  return (direccion) => ({
    onPointerDown: (e) => {
      e.preventDefault();
      parar();
      pasoRef.current(direccion);
      tiempos.current.espera = setTimeout(() => {
        tiempos.current.ciclo = setInterval(() => pasoRef.current(direccion), CICLO_REPETIR);
      }, ESPERA_REPETIR);
    },
    onPointerUp: parar,
    onPointerLeave: parar,
    onPointerCancel: parar,
    onContextMenu: (e) => e.preventDefault(),
  });
}
