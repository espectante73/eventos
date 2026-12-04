// Acreditar a una familia (v83.2): «¿Vienen todos?»; con «No», se elige
// quiénes; al guardar, «Acreditados». UNA sola pieza para la entrada
// (VistaAcreditar, al leer su QR) y para la alarma de «Tiempo real»
// (v111.5, él: «acreditar por familia o sueltos igual que ya existe en
// origen»). Quién puede y qué se comprueba, en acreditar_marcar; qué se
// enseña, en lib/acreditar.js.
//
// `Marco`: dónde se dibuja ({ titulo, children }): la página de la entrada
// o el cuerpo de una ventana. `otro`: lo de debajo de cada pantalla (en la
// entrada, «Leer otro QR»). `siguiente`: el botón principal de «Acreditados».
import { useState } from "react";
import { Check, X } from "lucide-react";
import { supabase } from "../supabaseClient";
import { C, DEDO, OP, R, T } from "../theme";
import { Boton } from "./Boton";
import { Stamp } from "./Widgets";
import { LineaAviso } from "./LineaAviso";
import { nombreCompleto } from "../lib/formato";
import { MOTIVOS_ACREDITAR, pantallaInicial, seleccionInicial, sePuedeMarcar, textoMesas } from "../lib/acreditar";

// `avisarLlegada(id, presente)`: el canal en vivo, para que el marcador y la
// Lista se enteren al momento (v83.5).
export function useAcreditarFamilia({ avisarLlegada } = {}) {
  const [codigo, setCodigo] = useState("");
  const [datos, setDatos] = useState(null);
  const [motivo, setMotivo] = useState("");
  const [modo, setModo] = useState("");
  const [marcados, setMarcados] = useState(new Set());
  const [guardando, setGuardando] = useState(false);

  const abrirFamilia = (nuevoCodigo, d) => {
    setCodigo(nuevoCodigo);
    setMotivo("");
    setDatos(d);
    setMarcados(seleccionInicial(d));
    setModo(pantallaInicial(d));
  };

  const guardar = async (ids) => {
    setGuardando(true);
    const { data, error } = await supabase.rpc("acreditar_marcar", { p_codigo: codigo, p_ids: ids });
    setGuardando(false);
    // Con un motivo (cerrada, sin pagar) se queda donde estaba, para verlo.
    if (data?.error) return setMotivo(MOTIVOS_ACREDITAR[data.error] || MOTIVOS_ACREDITAR.codigo);
    if (error || !data) return setMotivo("No se ha podido guardar. Comprueba la conexión y vuelve a intentarlo.");
    // El marcador grande y la Lista se enteran al momento, como con
    // cualquier otra forma de marcar una llegada; sin esto, solo al volver a
    // preguntar a la base (v83.5). Lo que dice la base, también al corregir.
    (data.miembros || []).forEach((x) => avisarLlegada?.(x.id, Boolean(x.presente)));
    setMotivo("");
    setDatos(data);
    setMarcados(seleccionInicial(data));
    setModo("hecho");
  };

  const alternar = (id) =>
    setMarcados((actual) => {
      const nuevo = new Set(actual);
      if (nuevo.has(id)) nuevo.delete(id);
      else nuevo.add(id);
      return nuevo;
    });

  return { codigo, datos, motivo, setMotivo, modo, setModo, marcados, guardando, abrirFamilia, guardar, alternar };
}

export function PantallasFamilia({ a, Marco, otro = null, siguiente = null }) {
  const { datos, motivo, modo, setModo, marcados, guardando, guardar, alternar } = a;
  const { familia, miembros, abierta, exigir } = datos;
  const total = miembros.length;
  const dentro = miembros.filter((m) => m.presente).length;
  const mesas = textoMesas(miembros);
  const dato = { color: C.ink, fontWeight: 600 };
  const aviso = motivo && <LineaAviso className="text-sm">{motivo}</LineaAviso>;

  if (modo === "hecho") {
    return (
      <Marco titulo={familia}>
        <div className="flex justify-center py-1">
          <Stamp color={C.ink}>{dentro === total ? "Ya acreditados" : "Acreditados"}</Stamp>
        </div>
        <p className="text-center" style={dato}>
          {dentro} de {total} · {mesas}
        </p>
        {aviso}
        {siguiente}
        <Boton variante="secundario" onClick={() => setModo("elegir")} style={{ minHeight: DEDO, width: "100%" }}>
          Corregir
        </Boton>
      </Marco>
    );
  }

  if (exigir && !abierta) {
    return (
      <Marco titulo={familia}>
        <p style={dato}>
          {total} {total === 1 ? "invitado" : "invitados"} · {mesas}
        </p>
        <LineaAviso className="text-sm">{MOTIVOS_ACREDITAR.cerrada}</LineaAviso>
        {otro}
      </Marco>
    );
  }

  if (modo === "pregunta") {
    return (
      <Marco titulo={familia}>
        <p style={dato}>
          {total} {total === 1 ? "invitado" : "invitados"} · {mesas}
        </p>
        <p style={{ ...dato, fontSize: T.destacado }}>{total === 1 ? "¿Viene?" : "¿Vienen todos?"}</p>
        {aviso}
        <div className="grid grid-cols-2 gap-2">
          <Boton variante="secundario" disabled={guardando} onClick={() => setModo("elegir")} style={{ minHeight: DEDO }}>
            No
          </Boton>
          <Boton variante="principal" disabled={guardando} onClick={() => guardar(miembros.map((m) => m.id))} className="zurdo:order-first" style={{ minHeight: DEDO }}>
            Sí
          </Boton>
        </div>
        {otro}
      </Marco>
    );
  }

  return (
    <Marco titulo={familia}>
      <p style={dato}>
        {marcados.size} de {total} · {mesas}
      </p>
      <div className="space-y-2">
        {miembros.map((m) => {
          const puede = sePuedeMarcar(m, datos);
          const viene = marcados.has(m.id);
          return (
            <button
              key={m.id}
              type="button"
              disabled={!puede}
              aria-pressed={viene}
              onClick={() => alternar(m.id)}
              className="boton-3d w-full flex items-center justify-between px-3"
              style={{ background: C.blanco, border: `1px solid ${C.line}`, borderRadius: R.caja, minHeight: DEDO, opacity: puede ? 1 : OP.tenue }}
            >
              <span style={{ fontFamily: "'Fraunces', serif", fontWeight: 600, color: C.ink }}>
                {nombreCompleto(m)}
                {!puede && <span style={{ fontFamily: "'Inter', sans-serif", fontWeight: 400, fontSize: T.pequeno }}> · falta el pago o sus datos</span>}
              </span>
              <span style={{ color: viene ? C.ink : C.wax }}>{viene ? <Check size={20} aria-label="Viene" /> : <X size={20} aria-label="No viene" />}</span>
            </button>
          );
        })}
      </div>
      {aviso}
      <div className="grid grid-cols-2 gap-2 pt-1">
        <Boton variante="secundario" disabled={guardando} onClick={() => setModo(pantallaInicial(datos) === "hecho" ? "hecho" : "pregunta")} style={{ minHeight: DEDO }}>
          Cancelar
        </Boton>
        <Boton variante="principal" disabled={guardando || (marcados.size === 0 && dentro === 0)} onClick={() => guardar([...marcados])} className="zurdo:order-first" style={{ minHeight: DEDO }}>
          Guardar
        </Boton>
      </div>
      {otro}
    </Marco>
  );
}
