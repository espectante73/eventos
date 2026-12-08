// El marcador de llegadas, «Acreditación» (él, v69.2; el nombre, v70.6):
// para el día del evento, los que YA ESTÁN en el local y los que FALTAN
// por entrar. Va cambiando solo, cada vez que un colaborador acredita a
// alguien.
//
// Desde v115, el de la tele (MarcadorEntrada.jsx, él: «el formato de
// Acomodación de 67 pastillas… al lado de los números grandes»): la misma
// pieza que la pantalla, para que digan siempre lo mismo. Arriba, «Con
// relleno / Sin relleno» para elegir entre los dos que él quiso tener (como
// la franja del Equipo), guardado en este aparato.
//
// Se abre desde «Día del evento». En el Mac, en una ventana propia del
// sistema (para llevarla a otra pantalla o a la tele): el marcador llena
// la ventana. En el móvil, en la barra de ventanas, a pantalla entera y en
// vertical: solo los dos números. Dentro de la app, del ancho de siempre y
// apaisado, como la tele.
import { Fragment, useState } from "react";
import { ArrowLeftRight } from "lucide-react";
import { OP } from "../../theme";
import { VentanaFlotante } from "../../components/VentanaFlotante";
import { Franja } from "../../components/SeccionPlegable";
import { useCapaBarra } from "../../lib/capaBarra";
import { MarcadorEntrada } from "../MarcadorEntrada";
import { ESTILOS_MARCADOR, TEXTO_ESTILO, leerEstiloMarcador, guardarEstiloMarcador, otroEstilo } from "../../lib/marcadorPantalla";

export function VentanaMarcador({ data, onCerrar, fijo }) {
  const enLaBarra = useCapaBarra() === "marcador";
  const lleno = fijo || enLaBarra;
  const [estilo, setEstilo] = useState(() => leerEstiloMarcador());
  const otro = otroEstilo(estilo);
  const cambiar = () => {
    guardarEstiloMarcador(otro);
    setEstilo(otro);
  };
  return (
    <VentanaFlotante clave="marcador" titulo="Acreditación" onCerrar={onCerrar} fijo={fijo} ancho="min(720px, calc(100vw - 48px))">
      <div className="flex flex-col gap-2" style={lleno ? { height: "100%" } : undefined}>
        <Franja
          clara
          rotulo={Object.values(ESTILOS_MARCADOR).map((clave, i) => (
            <Fragment key={clave}>
              {i > 0 && <span className="mx-1">/</span>}
              <span data-estilo-marcador={clave} style={{ letterSpacing: 0, ...(estilo === clave ? { fontWeight: 700 } : { opacity: OP.tenue }) }}>
                {TEXTO_ESTILO[clave]}
              </span>
            </Fragment>
          ))}
          accion={
            <>
              Cambiar
              <ArrowLeftRight size={20} strokeWidth={2.5} aria-hidden />
            </>
          }
          onClick={cambiar}
          aria-label={`Cambiar a ${TEXTO_ESTILO[otro].toLowerCase()}`}
          data-franja-marcador
        />
        <div className="relative w-full" style={lleno ? { flex: 1, minHeight: 0 } : { aspectRatio: "16 / 9" }}>
          <MarcadorEntrada invitados={data.invitados} evento={data.evento} estilo={estilo} />
        </div>
      </div>
    </VentanaFlotante>
  );
}
