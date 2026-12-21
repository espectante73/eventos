// El letrero del modo local (lib/modoLocal.js): solo en la web que sirve el
// Mac del evento. Dice en una línea que se trabaja sin Internet, si el Mac
// contesta y cuánto queda por subir; en rojo, cuando no se puede trabajar.
import { useEffect, useState } from "react";
import { HardDrive, WifiOff } from "lucide-react";
import { C, T } from "../theme";
import { EN_EL_MAC, letreroLocal, vigilarMac } from "../lib/modoLocal";

export const ALTO_LETRERO_LOCAL = 36;

export function LetreroLocal({ enElMac = EN_EL_MAC, vigilar = vigilarMac }) {
  const [visto, setVisto] = useState({ estado: null, fallos: 0 });
  useEffect(() => (enElMac ? vigilar(setVisto) : undefined), [enElMac, vigilar]);
  if (!enElMac) return null;
  const { texto, mal } = letreroLocal(visto);
  const Icono = mal ? WifiOff : HardDrive;
  return (
    <div
      role="status"
      data-letrero-local
      className="flex items-center justify-center gap-2 px-3 font-semibold"
      style={{ height: ALTO_LETRERO_LOCAL, fontSize: T.normal, background: mal ? C.peligro : C.relleno, color: C.blanco }}
    >
      <Icono size="1.25em" style={{ flexShrink: 0 }} aria-hidden />
      <span className="truncate">{texto}</span>
    </div>
  );
}
