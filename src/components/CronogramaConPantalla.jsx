// El Cronograma que marca Tiempo real y, al marcar Acreditación, Cóctel o
// Acomodación, mueve la pantalla de la tele al momento (v122,
// lib/tiempoRealEnPantalla.js). Una sola pieza para el anfitrión (Día del
// evento → Tiempo real) y el colaborador que marca desde su panel.
//
// `conPantalla`: si este dispositivo puede hablar con la pantalla (el
// canal del vídeo; un colaborador sin ese permiso marca igual, pero la
// pantalla no cambia). Sin él no se abre ningún canal.
import { useRef } from "react";
import { CronogramaVertical } from "./CronogramaVertical";
import { useMandoMusica, CANAL_VIDEO } from "../lib/useMandoMusica";
import { apuntarEstado, vigentes } from "../lib/pantallas";
import { ordenesAlMarcar } from "../lib/tiempoRealEnPantalla";

export function CronogramaConPantalla({ conPantalla = false, ...props }) {
  return conPantalla ? <ConPantalla {...props} /> : <CronogramaVertical {...props} />;
}

function ConPantalla({ onMarcar, ...props }) {
  // Lo que cuentan las pantallas (en cuál está el marcador, qué se ve):
  // solo se consulta al marcar, así que no repinta nada.
  const pantallasRef = useRef({});
  const { enviarOrden } = useMandoMusica({
    canal: CANAL_VIDEO,
    rol: "tiempo-real",
    onEstado: (e) => {
      if (e) pantallasRef.current = apuntarEstado(pantallasRef.current, e);
    },
  });
  const marcar = async (id, hora, anterior) => {
    const resultado = await onMarcar?.(id, hora, anterior);
    // Solo lo que se guardó de verdad, y solo al marcar. Si otro marcó a
    // la vez (aviso), las órdenes las manda su dispositivo.
    if (hora && !resultado?.aviso) {
      for (const [accion, valor, extra] of ordenesAlMarcar(props.bloques, id, vigentes(pantallasRef.current))) enviarOrden(accion, valor, extra);
    }
    return resultado;
  };
  return <CronogramaVertical {...props} onMarcar={marcar} />;
}
