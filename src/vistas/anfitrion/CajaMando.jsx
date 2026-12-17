// La caja de un grupo del mando (v129, él: «tener los botones aislados en
// grupos»): una franja con su color, su icono y su nombre, y debajo lo
// suyo. Los colores, en lib/temasMusica.js (acabadoGrupo).
import { acabadoGrupo } from "../../lib/temasMusica";

const LADO_FRANJA = 12;

// `asa` y `final`: las de una columna que se cambia de lado (PanelVideo).
export function CajaMando({ P, M, grupo, Icono, nombre, nota = null, asa = null, final = null, children, ...datos }) {
  const g = acabadoGrupo(P, grupo);
  return (
    <section data-caja={grupo} {...datos} style={{ borderRadius: 16, overflow: "hidden", border: `1.5px solid ${g.franja}`, background: g.fondo, boxShadow: g.sombra }}>
      <FranjaGrupo M={M} Icono={Icono} nombre={nombre} nota={nota} final={final} asa={asa} colores={{ background: g.franja, color: g.letra }} />
      <div style={{ padding: "10px 7px" }}>{children}</div>
    </section>
  );
}

// La franja sola: la llevan también las dos secciones fijas abajo. `nota`, a
// la derecha, lo que conviene saber; `final`, lo último (la flecha de lo
// plegado).
export function FranjaGrupo({ M, Icono, nombre, nota = null, final = null, asa = null, colores }) {
  return (
    <div className="flex items-center gap-2" {...asa} style={{ minHeight: 30, padding: `3px ${LADO_FRANJA}px`, ...colores, ...asa?.style }}>
      <Icono size={15} strokeWidth={2.4} aria-hidden style={{ flexShrink: 0 }} />
      <span style={{ fontSize: M.texto, fontWeight: 700, lineHeight: 1.25 }}>
        {nombre}
      </span>
      {nota && (
        <span className="ml-auto min-w-0" style={{ fontSize: M.etiqueta + 1, textAlign: "right", lineHeight: 1.25 }}>
          {nota}
        </span>
      )}
      {final}
    </div>
  );
}
