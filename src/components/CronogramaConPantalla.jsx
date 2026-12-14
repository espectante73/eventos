// El Cronograma que marca Tiempo real. El mando y Tiempo real son lo
// mismo (CLAUDE.md 1.11.8): marcar un paso pone en las pantallas lo que
// tiene programado, como tocarlo en el mando, y quitar la última marca
// vuelve atrás, como en el mando (v125.5-125.6, lib/mandoTiempos.js:
// ordenAlMarcar, ordenAlDesmarcar; antes, v122, solo Acreditación, Cóctel y
// Acomodación). Una sola pieza para el anfitrión (Día
// del evento → Tiempo real) y el colaborador que marca desde su panel.
//
// `conPantalla`: si este dispositivo puede hablar con la pantalla (el
// canal del vídeo; un colaborador sin ese permiso marca igual, pero la
// pantalla no cambia). Sin él no se abre ningún canal.
// `evento`: para saber lo programado (los pasos, la principal).
import { CronogramaVertical } from "./CronogramaVertical";
import { useMandoMusica, CANAL_VIDEO } from "../lib/useMandoMusica";
import { ordenAlMarcar, ordenAlDesmarcar } from "../lib/mandoTiempos";

export function CronogramaConPantalla({ conPantalla = false, evento = null, ...props }) {
  return conPantalla ? <ConPantalla evento={evento} {...props} /> : <CronogramaVertical {...props} />;
}

function ConPantalla({ onMarcar, evento, ...props }) {
  const { enviarOrden } = useMandoMusica({ canal: CANAL_VIDEO, rol: "tiempo-real" });
  const marcar = async (id, hora, anterior) => {
    const resultado = await onMarcar?.(id, hora, anterior);
    // Solo lo que se guardó de verdad. Si otro marcó a la vez (aviso), la
    // orden la manda su dispositivo.
    if (!resultado?.aviso) {
      const conMarcas = { ...evento, cronogramaBloques: props.bloques, cronogramaReales: props.reales };
      const orden = hora ? ordenAlMarcar(conMarcas, id) : ordenAlDesmarcar(conMarcas, id);
      if (orden) enviarOrden(...orden);
    }
    return resultado;
  };
  return <CronogramaVertical {...props} onMarcar={marcar} />;
}
