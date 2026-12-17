// Acreditar por QR en la entrada (él, v83.2): lo que se abre al leer con el
// móvil el QR de una invitación (?acreditar=<código>). «¿Vienen todos?»; con
// «No», se elige quiénes. Pensada para dos o más móviles a la vez: todo se
// guarda en la base, y si otro ya la ha leído sale «Ya acreditados». Quién
// puede y qué se comprueba, en acreditar_marcar; qué se enseña, en lib/acreditar.js.
import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import { C, DEDO, S } from "../theme";
import { Boton, EnlaceTexto } from "../components/Boton";
import { LetreroLocal } from "../components/LetreroLocal";
import { LineaAviso } from "../components/LineaAviso";
import { MOTIVOS_ACREDITAR, motivoDeLectura, senalDeLectura } from "../lib/acreditar";
import { SENAL, prepararSenal, senalLectura } from "../lib/senalLectura";
import { useCanalAsistencia } from "../lib/useCanalAsistencia";
import { codigoAcreditarDe, esQrDeClave } from "../lib/url";
import { LectorQr } from "../components/LectorQr";
import { useAcreditarFamilia, PantallasFamilia } from "../components/AcreditarFamilia";
import { VistaListoAcreditar } from "./VistaListoAcreditar";

// Lo que se ve el destello antes de pasar a la familia leída (v111.3).
export const ANTES_DE_ABRIR_MS = 350;

function Pagina({ titulo, children }) {
  return (
    <div className="min-h-screen" style={{ background: C.paper, fontFamily: "'Inter', sans-serif" }}>
      <LetreroLocal />
      <div className="flex items-start justify-center p-4">
        <div className="w-full rounded-lg overflow-hidden mt-6" style={{ maxWidth: 380, background: C.paper, boxShadow: S.flotante }}>
          <div className="panel-flotante-cristal rounded-t-lg px-4 py-3">
            <h1 className="text-lg" style={{ fontFamily: "'Fraunces', serif", color: C.goldClaro, fontWeight: 700 }}>
              {titulo}
            </h1>
          </div>
          <div className="p-4 space-y-3 text-sm" style={{ color: C.charcoal }}>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

// Sin sesión: quien lee su propio QR, o un acomodador que aún no ha entrado.
export function AcreditarSinSesion({ onEntrar }) {
  return (
    <Pagina titulo="Las Bodas de todos">
      <p style={{ color: C.ink }}>Esta invitación se enseña en la entrada: allí la leerán.</p>
      <EnlaceTexto className="py-2" onClick={onEntrar}>
        Soy del equipo: entrar
      </EnlaceTexto>
    </Pagina>
  );
}

// Sin `codigo`, en el modo local: el acomodador acaba de leer su clave y
// todavía no ha leído a ninguna familia.
export function VistaAcreditar({ codigo: codigoInicial }) {
  // La familia en pantalla: la del enlace que abrió esto o la última leída
  // con la cámara de la página (v83.8). Sus pantallas, en AcreditarFamilia.
  const { avisarLlegada } = useCanalAsistencia();
  const a = useAcreditarFamilia({ avisarLlegada });
  const { datos, motivo, setMotivo, modo, setModo, abrirFamilia } = a;
  const [modoAntes, setModoAntes] = useState("");
  const [avisoLector, setAvisoLector] = useState("");
  const [destello, setDestello] = useState(null);

  useEffect(() => {
    if (!codigoInicial) return;
    supabase.rpc("acreditar_familia", { p_codigo: codigoInicial }).then(({ data, error }) => {
      const fallo = motivoDeLectura(data, error);
      if (fallo) setMotivo(fallo);
      else abrirFamilia(codigoInicial, data);
    });
  }, [codigoInicial]);

  const abrirLector = () => {
    // Dentro del toque: el iPhone solo deja sonar el bip si se preparó aquí.
    prepararSenal();
    setModoAntes(modo);
    setAvisoLector("");
    setModo("leer");
  };

  // Lo leído con la cámara de la página. Lo que no vale se dice y se sigue
  // leyendo; lo que vale abre su familia, y al cambiar de pantalla la cámara
  // se apaga sola. Cada lectura suena y destella (v111.3): verde si hay a
  // quien acreditar; rojo si no (QR ajeno, cerrada, ya acreditados…).
  const senal = (tipo) => {
    senalLectura(tipo);
    setDestello((antes) => ({ tipo, vez: (antes?.vez || 0) + 1 }));
  };
  const leido = async (texto) => {
    // Ni aviso ni pitido: no es un QR equivocado.
    if (esQrDeClave(texto)) return;
    const nuevo = codigoAcreditarDe(texto);
    if (!nuevo) {
      senal(SENAL.NO_VALE);
      return setAvisoLector(MOTIVOS_ACREDITAR.codigo);
    }
    const { data, error } = await supabase.rpc("acreditar_familia", { p_codigo: nuevo });
    const fallo = motivoDeLectura(data, error);
    if (fallo) {
      senal(SENAL.NO_VALE);
      return setAvisoLector(fallo);
    }
    senal(senalDeLectura(data));
    await new Promise((listo) => setTimeout(listo, ANTES_DE_ABRIR_MS));
    abrirFamilia(nuevo, data);
  };

  if (modo === "leer") {
    return (
      <Pagina titulo="Leer QR">
        <Boton variante="secundario" onClick={() => setModo(modoAntes)} style={{ minHeight: DEDO, width: "100%" }}>
          Cancelar
        </Boton>
        <LectorQr onTexto={leido} destello={destello} />
        {avisoLector && <LineaAviso className="text-sm">{avisoLector}</LineaAviso>}
      </Pagina>
    );
  }

  // Desde cualquier pantalla se puede pasar a otro QR: un QR equivocado o una
  // familia que no puede entrar no dejan al acomodador sin seguir.
  const leerOtro = (
    <Boton variante="secundario" onClick={abrirLector} style={{ minHeight: DEDO, width: "100%" }}>
      Leer otro QR
    </Boton>
  );

  if (!datos && !codigoInicial) {
    return (
      <VistaListoAcreditar>
        <LectorQr grande onTexto={leido} destello={destello} />
        {avisoLector && <LineaAviso className="text-sm">{avisoLector}</LineaAviso>}
      </VistaListoAcreditar>
    );
  }

  if (!datos) {
    return (
      <Pagina titulo="Acreditación">
        {motivo ? (
          <>
            <LineaAviso className="text-sm">{motivo}</LineaAviso>
            {leerOtro}
          </>
        ) : (
          <p>Leyendo…</p>
        )}
      </Pagina>
    );
  }

  return (
    <PantallasFamilia
      a={a}
      Marco={Pagina}
      otro={leerOtro}
      siguiente={
        <Boton variante="principal" onClick={abrirLector} style={{ minHeight: DEDO, width: "100%" }}>
          Leer el siguiente QR
        </Boton>
      }
    />
  );
}
