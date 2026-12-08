// El marcador de llegadas, «Acreditación» (él, v69.2; el nombre, v70.6):
// para el día del evento, los que YA ESTÁN en el local y los que FALTAN
// por entrar. Va cambiando solo, cada vez que un colaborador acredita a
// alguien.
//
// Desde v115, el de la tele (MarcadorEntrada.jsx, él: «el formato de
// Acomodación de 67 pastillas… al lado de los números grandes»): la misma
// pieza que la pantalla, para que digan siempre lo mismo. Con relleno o
// sin él, lo que se eligió en el mando de Multimedia en este aparato: aquí
// no hay selector (él, v115.1: «esconde lo de cambiar… mejor el selector
// fuera de esa pantalla»). Si el mando está abierto en el mismo ordenador,
// cambia a la vez.
//
// Se abre desde «Día del evento». En el Mac, en una ventana propia del
// sistema (para llevarla a otra pantalla o a la tele): el marcador llena
// la ventana. En el móvil, en la barra de ventanas, a pantalla entera y en
// vertical: solo los dos números. Dentro de la app, del ancho de siempre y
// apaisado, como la tele.
import { useEffect, useRef, useState } from "react";
import { VentanaFlotante } from "../../components/VentanaFlotante";
import { useCapaBarra } from "../../lib/capaBarra";
import { MarcadorEntrada } from "../MarcadorEntrada";
import { leerEstiloMarcador, CLAVE_ESTILO_MARCADOR } from "../../lib/marcadorPantalla";

export function VentanaMarcador({ data, onCerrar, fijo }) {
  const enLaBarra = useCapaBarra() === "marcador";
  const lleno = fijo || enLaBarra;
  const [estilo, setEstilo] = useState(() => leerEstiloMarcador());
  // El mando, en otra ventana del mismo ordenador, lo guarda: se nota aquí.
  const caja = useRef(null);
  useEffect(() => {
    const win = caja.current?.ownerDocument?.defaultView || window;
    const alCambiar = (e) => {
      if (e.key === CLAVE_ESTILO_MARCADOR) setEstilo(leerEstiloMarcador());
    };
    win.addEventListener("storage", alCambiar);
    return () => win.removeEventListener("storage", alCambiar);
  }, []);
  return (
    <VentanaFlotante clave="marcador" titulo="Acreditación" onCerrar={onCerrar} fijo={fijo} ancho="min(720px, calc(100vw - 48px))">
      <div ref={caja} className="relative w-full" style={lleno ? { height: "100%" } : { aspectRatio: "16 / 9" }}>
        <MarcadorEntrada invitados={data.invitados} evento={data.evento} estilo={estilo} />
      </div>
    </VentanaFlotante>
  );
}
