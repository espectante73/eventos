// El Cronograma que marca Tiempo real y, al marcar un paso, pone en las
// pantallas lo que tiene programado: lo mismo que tocarlo en el mando
// (v125.5, lib/mandoTiempos.js, ordenAlMarcar; antes, v122, solo
// Acreditación, Cóctel y Acomodación). Una sola pieza para el anfitrión (Día
// del evento → Tiempo real) y el colaborador que marca desde su panel.
//
// `conPantalla`: si este dispositivo puede hablar con la pantalla (el
// canal del vídeo; un colaborador sin ese permiso marca igual, pero la
// pantalla no cambia). Sin él no se abre ningún canal.
// `evento`: para saber lo programado (los pasos, la principal).
import { CronogramaVertical } from "./CronogramaVertical";
import { useMandoMusica, CANAL_VIDEO } from "../lib/useMandoMusica";
import { ordenAlMarcar } from "../lib/mandoTiempos";

export function CronogramaConPantalla({ conPantalla = false, evento = null, ...props }) {
  return conPantalla ? <ConPantalla evento={evento} {...props} /> : <CronogramaVertical {...props} />;
}

function ConPantalla({ onMarcar, evento, ...props }) {
  const { enviarOrden } = useMandoMusica({ canal: CANAL_VIDEO, rol: "tiempo-real" });
  const marcar = async (id, hora, anterior) => {
    const resultado = await onMarcar?.(id, hora, anterior);
    // Solo lo que se guardó de verdad, y solo al marcar. Si otro marcó a
    // la vez (aviso), la orden la manda su dispositivo.
    if (hora && !resultado?.aviso) {
      const orden = ordenAlMarcar({ ...evento, cronogramaBloques: props.bloques }, id);
      if (orden) enviarOrden(...orden);
    }
    return resultado;
  };
  return <CronogramaVertical {...props} onMarcar={marcar} />;
}
