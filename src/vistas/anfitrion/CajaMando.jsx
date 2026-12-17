// La caja de un grupo del mando (v129, él: «tener los botones aislados en
// grupos»): una franja con su color, su icono y su nombre, y debajo lo
// suyo. Las cuatro secciones llevan la misma, también las dos fijas de abajo
// (v129.3, él: «semejanza de contenedor de los botones»). Los colores, en
// lib/temasMusica.js (acabadoGrupo).
import { acabadoGrupo } from "../../lib/temasMusica";

export const ALTO_FRANJA = 36;
export const BORDE_CAJA = 1.5;
const LADO_FRANJA = 12;

// `nota`, a la derecha, lo que conviene saber; `final`, lo último (la
// flecha de lo plegado, el ⇄ de las columnas); `asa`, por donde se coge una
// columna; `tocar`, lo que hace tocar toda la franja (plegar y desplegar);
// `color`, en vez del suyo, el de la franja y el borde. `estilo` y `dentro`,
// los de la caja y los de lo que lleva.
export function CajaMando({ P, M, grupo, Icono, nombre, nota = null, asa = null, final = null, tocar = null, color = null, estilo = null, dentro = null, children, ...datos }) {
  const g = acabadoGrupo(P, grupo);
  const fondoFranja = color || g.franja;
  const franja = (
    <div className="flex items-center gap-2" {...asa} style={{ minHeight: ALTO_FRANJA, padding: `3px ${LADO_FRANJA}px`, background: fondoFranja, color: g.letra, ...asa?.style }}>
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
  return (
    <section data-caja={grupo} {...datos} className="flex flex-col min-w-0" style={{ borderRadius: 16, overflow: "hidden", border: `${BORDE_CAJA}px solid ${fondoFranja}`, background: g.fondo, boxShadow: g.sombra, ...estilo }}>
      {tocar ? (
        <button {...tocar} className="w-full text-left">
          {franja}
        </button>
      ) : (
        franja
      )}
      {children && (
        <div className="flex-1 flex flex-col justify-end" style={{ padding: "10px 7px", ...dentro }}>
          {children}
        </div>
      )}
    </section>
  );
}
