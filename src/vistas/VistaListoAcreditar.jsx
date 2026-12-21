// Lo primero que ve un acomodador al leer el QR de su clave en el modo local
// (él, 2026-12-17: «una pantalla propia en el primer QR… más claro»). En
// grande, porque se lee de pie y con prisa: si este móvil ya puede acreditar
// y, debajo, el lector ya encendido (`children`), para no mandarle otra vez
// a la cámara: «me vuelve a pedir abrirla». Sigue preguntando al Mac: si se
// va la wifi, se pone en rojo.
import { useEffect, useState } from "react";
import { Check, Hourglass, WifiOff } from "lucide-react";
import { C, R, T } from "../theme";
import { EnlaceTexto } from "../components/Boton";
import { letreroLocal, vigilarMac } from "../lib/modoLocal";

export function VistaListoAcreditar({ children, vigilar = vigilarMac }) {
  const [visto, setVisto] = useState({ estado: null, fallos: 0 });
  useEffect(() => vigilar(setVisto), [vigilar]);
  const { mal, texto } = letreroLocal(visto);
  const listo = !mal && visto.estado?.modo === "activo";
  const Icono = mal ? WifiOff : listo ? Check : Hourglass;
  const lado = listo ? 52 : 104;
  return (
    <div
      className={`min-h-screen flex flex-col items-center p-4 text-center ${listo ? "gap-3" : "justify-center gap-4"}`}
      style={{ background: mal ? C.peligro : C.relleno, color: C.blanco, fontFamily: "'Inter', sans-serif" }}
    >
      <div role="status" className={`flex items-center justify-center ${listo ? "gap-3" : "flex-col gap-4"}`}>
        <span className="flex items-center justify-center" style={{ width: lado, height: lado, borderRadius: R.redondo, background: C.paper, color: mal ? C.peligro : C.ink, flexShrink: 0 }}>
          <Icono size={lado * 0.65} strokeWidth={3} aria-hidden />
        </span>
        <h1 style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: T.gigante, lineHeight: 1.1 }}>{listo ? "Todo listo" : mal ? "Para un momento" : "Todavía no"}</h1>
      </div>
      <p style={{ fontSize: listo ? T.destacado : T.titulo, lineHeight: 1.3, maxWidth: 340 }}>{listo ? "Este móvil ya puede acreditar." : texto}</p>
      {listo && (
        <div className="w-full p-3 space-y-3" style={{ maxWidth: 360, background: C.paper, color: C.ink, borderRadius: R.caja }}>
          {children}
        </div>
      )}
      {!mal && (
        // En la misma pestaña: con `href`, EnlaceTexto abriría otra.
        <EnlaceTexto onClick={() => window.location.assign("/")} color={C.blanco} style={{ fontSize: T.normal }}>
          Abrir la aplicación
        </EnlaceTexto>
      )}
    </div>
  );
}
