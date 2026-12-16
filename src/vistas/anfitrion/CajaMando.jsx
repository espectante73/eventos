// La caja de un grupo del mando (v129, él: «tener los botones aislados en
// grupos»): una franja con su color, su icono y su nombre, y debajo lo
// suyo. Los colores, en lib/temasMusica.js (acabadoGrupo). Sin nada dentro,
// solo la franja.
import { acabadoGrupo } from "../../lib/temasMusica";

const LADO_FRANJA = 12;

// `nombre` y `nota` (a la derecha, lo que conviene saber) pueden ser texto o
// algo ya dibujado. `franja`: otros colores para ella (en rojo, sin conexión).
export function CajaMando({ P, M, grupo, Icono, nombre, nota = null, franja = null, relleno = 8, children, ...datos }) {
  const g = acabadoGrupo(P, grupo);
  return (
    <section data-caja={grupo} {...datos} style={{ borderRadius: 18, overflow: "hidden", border: `1.5px solid ${g.franja}`, background: g.fondo, boxShadow: g.sombra }}>
      <FranjaGrupo M={M} Icono={Icono} nombre={nombre} nota={nota} colores={franja || { background: g.franja, color: g.letra }} />
      {children && <div style={{ padding: relleno }}>{children}</div>}
    </section>
  );
}

// La franja sola: la lleva también la barra de «Sonido», fija abajo.
export function FranjaGrupo({ M, Icono, nombre, nota = null, colores, style }) {
  return (
    <div className="flex items-center gap-2" style={{ minHeight: 30, padding: `3px ${LADO_FRANJA}px`, ...colores, ...style }}>
      <Icono size={15} strokeWidth={2.4} aria-hidden style={{ flexShrink: 0 }} />
      <span style={{ fontSize: M.texto, fontWeight: 700, lineHeight: 1.25 }}>
        {nombre}
      </span>
      {nota && (
        <span className="ml-auto min-w-0" style={{ fontSize: M.etiqueta + 1, textAlign: "right", lineHeight: 1.25 }}>
          {nota}
        </span>
      )}
    </div>
  );
}
