// La alarma de «Tiempo real» (él, v111.5): «cuando marque después de
// acreditar el siguiente tiempo, por ejemplo cóctel, si hay invitados sin
// acreditar, tiene que saltarme una alarma o un banner: tantos invitados
// faltan por entrar y sus nombres. Y la opción de que yo los acredite si veo
// que sí están en el local». Solo al anfitrión.
//
// Una línea por familia («Apellido, Nombre» de cada uno, norma 15) con
// «Acreditar», que abre lo MISMO que en la entrada
// (él: «por familia o sueltos igual que ya existe en origen»):
// «¿Vienen todos?» y, con «No», elegir quiénes (components/AcreditarFamilia).
// Se queda hasta que no falte nadie o hasta «Entendido».
import { useState } from "react";
import { BellRing } from "lucide-react";
import { supabase } from "../../supabaseClient";
import { C, DEDO, R } from "../../theme";
import { Boton } from "../../components/Boton";
import { LineaAviso } from "../../components/LineaAviso";
import { ModalFlotante } from "../../components/VentanaFlotante";
import { useAcreditarFamilia, PantallasFamilia } from "../../components/AcreditarFamilia";
import { alarmaLlegadas, motivoDeLectura } from "../../lib/acreditar";
import { nombreCompleto } from "../../lib/formato";

const MarcoVentana = ({ children }) => <div className="space-y-3 text-sm">{children}</div>;

export function AlarmaLlegadas({ data }) {
  const { evento, invitados, codigoQrFamilia, marcarLlegadaAqui } = data;
  const [vista, setVista] = useState(false);
  const [abriendo, setAbriendo] = useState("");
  const [aviso, setAviso] = useState("");
  const a = useAcreditarFamilia({ avisarLlegada: marcarLlegadaAqui });
  const [abierta, setAbierta] = useState(false);
  const alarma = alarmaLlegadas(evento, invitados);

  const acreditar = async (familia) => {
    setAviso("");
    setAbriendo(familia.clave);
    const codigo = await codigoQrFamilia?.(familia.clave);
    const { data: datos, error } = codigo ? await supabase.rpc("acreditar_familia", { p_codigo: codigo }) : { data: null, error: true };
    setAbriendo("");
    const fallo = motivoDeLectura(datos, error);
    if (fallo) return setAviso(fallo);
    a.abrirFamilia(codigo, datos);
    setAbierta(true);
  };

  return (
    <>
      {alarma && !vista && (
        <div
          role="alert"
          data-alarma-llegadas
          className="mb-3 px-3 py-2 space-y-1"
          style={{ background: C.avisoFondo, border: `1px solid ${C.peligro}`, borderRadius: R.caja, color: C.ink }}
        >
          <div className="flex items-center gap-2" style={{ color: C.peligro, fontWeight: 700 }}>
            <BellRing size={18} aria-hidden />
            <span className="flex-1">Faltan por entrar · {alarma.faltan}</span>
            <Boton variante="secundario" onClick={() => setVista(true)}>
              Entendido
            </Boton>
          </div>
          {alarma.familias.map((f) => (
            <div key={f.clave} data-familia-falta={f.nombre} className="flex items-center gap-2 text-sm" style={{ minHeight: DEDO }}>
              <span className="truncate flex-1 min-w-0">
                {f.miembros.map(nombreCompleto).join(" · ")}
              </span>
              <Boton variante="principal" disabled={Boolean(abriendo)} onClick={() => acreditar(f)} className="zurdo:order-first">
                {abriendo === f.clave ? "Abriendo…" : "Acreditar"}
              </Boton>
            </div>
          ))}
          {aviso && <LineaAviso className="text-xs">{aviso}</LineaAviso>}
        </div>
      )}
      {abierta && a.datos && (
        <ModalFlotante titulo={a.datos.familia} onCerrar={() => setAbierta(false)} ancho={380}>
          <PantallasFamilia
            a={a}
            Marco={MarcoVentana}
            siguiente={
              <Boton variante="principal" onClick={() => setAbierta(false)} style={{ minHeight: DEDO, width: "100%" }}>
                Cerrar
              </Boton>
            }
          />
        </ModalFlotante>
      )}
    </>
  );
}
