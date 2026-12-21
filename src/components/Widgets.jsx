// Piezas pequeñas de presentación, reutilizadas en varias vistas: sello con
// número (Seal), etiqueta tipo "sello de cera" (Stamp), barra de progreso,
// cabecera de columna ordenable, y el input de grupo familiar (con
// confirmación al perder el foco). Movidas fuera de App.jsx en el reparto
// del 2026-08-08 (ver CLAUDE.md).
import { useState, useEffect } from "react";
import { User, X } from "lucide-react";
import { C, inputStyle, R, T, S, OP, PIEL, CIRCULO_ICONO, conAlfa } from "../theme";
import { useGuardarAlCerrar } from "../lib/useGuardarAlCerrar";

// El icono delante de un título o de una fila (menú, apartados plegables,
// Día del evento, Sesiones). En la piel 2D, dentro de su círculo (el estilo
// E de los bocetos, él: «los iconos redondos»): verde muy suave sobre lo
// claro; translúcido sobre lo oscuro (`sobreOscuro`). En la 3D, suelto, como
// lo dibuja cada sitio (`en3d`: su tamaño y su estilo). Una sola pieza: los
// círculos de toda la app salen iguales.
export function IconoRedondo({ icono: Icono, sobreOscuro = false, en3d = {} }) {
  if (PIEL !== "2d") return <Icono aria-hidden {...en3d} style={{ flexShrink: 0, ...en3d.style }} />;
  return (
    <span
      data-icono-fila
      aria-hidden
      className="flex items-center justify-center"
      style={{ width: CIRCULO_ICONO.lado, height: CIRCULO_ICONO.lado, flexShrink: 0, borderRadius: R.redondo, background: sobreOscuro ? conAlfa(C.blanco, 0.14) : C.suave }}
    >
      <Icono size={CIRCULO_ICONO.icono} />
    </span>
  );
}

// "Icono de usuario sólido" (relleno) para distinguir al Anfitrión de
// cada colaborador (icono de contorno normal, el mismo User sin
// relleno) en los menús de cambio de vista — a petición del usuario,
// 2026-08-12. Mismo glifo para los dos, solo cambia el relleno.
export function UserSolido(props) {
  return <User fill="currentColor" {...props} />;
}

// `late`: el sello da el mismo latido que una ficha incompleta
// (.sello-latiendo en index.css). Solo donde el número significa "esto
// falta por hacer" -- no en un recuento cualquiera.
export function Seal({ count, size = 22, late = false }) {
  if (!count) return null;
  return (
    <span
      className={`inline-flex items-center justify-center rounded-full font-semibold${late ? " sello-latiendo" : ""}`}
      style={{
        background: C.wax,
        color: C.paper,
        width: size,
        height: size,
        fontSize: T.pequeno,
        fontFamily: "'IBM Plex Mono', monospace",
        // Contorno blanco muy fino (usuario, 2026-09-20): el sello vive
        // sobre fotos y sobre filas doradas, y el rojo solo no siempre
        // se recorta bien del fondo. Va en TODOS los sellos, no solo en
        // el que late: el sello es una sola pieza.
        border: `1px solid ${conAlfa(C.blanco, 0.92)}`,
        // Con latido, la sombra la pone la animación: si se queda aquí,
        // gana esta y el halo no se ve.
        ...(late ? {} : { boxShadow: S.sutil }),
      }}
    >
      {count}
    </span>
  );
}

// `pequeno` + `dorado`: variante más compacta (menos padding/letra más
// chica, sin la rotación) y con los mismos colores que los botones de la
// app (fondo verde C.ink + letra dorada C.goldClaro, como
// .boton-verde-solido en index.css) en vez del sello de contorno de
// siempre -- solo para la lista de Invitados (Confirmado/Pagado), a
// petición del usuario, 2026-08-18: "el sello confirmado en esta lista es
// muy grande, mejor más pequeño y ponle los colores como los botones".
// Sin estos props, se comporta exactamente igual que antes (Versiones,
// VistaColaborador).
// Un circulito de color (él, v75.2: quién ha entrado al tablón, verde o
// rojo). Uno solo para la fila de la Lista y para su recuento de arriba.
// Con un aro blanco (él, v75.4: «que se distinga bien su color»): sobre el
// verde de la cabecera, el rojo casi no se veía. En las filas, claras, el
// aro apenas se nota y el círculo de color sigue midiendo lo mismo (8 px).
const ARO_CIRCULITO = 2;
export function Circulito({ color, titulo }) {
  return (
    <span
      role={titulo ? "img" : undefined}
      aria-label={titulo}
      aria-hidden={titulo ? undefined : true}
      title={titulo}
      className="inline-block flex-shrink-0 align-middle"
      style={{ width: 8 + 2 * ARO_CIRCULITO, height: 8 + 2 * ARO_CIRCULITO, borderRadius: R.redondo, background: color, border: `${ARO_CIRCULITO}px solid ${C.tarjeta}` }}
    />
  );
}

// Un recuadro de cifras de cabecera (la Lista de invitados: Previstos,
// Confirmados…; Aniversarios: Matrimonios, Aniversario, Faltan). Una sola
// pieza para las dos (v71.4). `cifras`: [{ label, value, alerta, punto,
// relleno, titulo }]; con `alerta`, la cifra en rojo; con `punto`, un Circulito de
// ese color EN LUGAR del rótulo, arriba (el tablón, él, v75.3: «muy
// simplificado», y v75.4: «el puntito arriba, como si fuera las letras»,
// para que el recuadro mida lo mismo que los demás); `titulo`, lo que dice
// al pasar por encima.
//
// Una cifra que se TOCA (`onClick`, v90: «Edad media» abre el tramo de edad)
// es un botón con relieve, y `ref` le cuelga su panel (MenuFlotante). Con
// `resaltada`, en dorado: hay un filtro puesto; `onQuitar`, su X al lado.
export function RecuadroCifras({ cifras }) {
  return (
    // Del ancho de sus cifras, sin partir los rótulos: si en la cabecera no
    // cabe (un móvil), se desliza de lado, como todo `extra` (v68.6).
    <div className="flex items-center gap-3 rounded px-2 py-1 w-max flex-shrink-0" style={{ border: `1px solid ${C.gold}` }}>
      {cifras.map((s) => (s.onClick ? <CifraTocable key={s.label || s.titulo} s={s} /> : <Cifra key={s.label || s.titulo} s={s} />))}
    </div>
  );
}

// Exportada para el marcador de llegada de la Lista (v90.1), que no es un
// RecuadroCifras pero se toca igual: `grande` y `color`, sus cifras.
export function CifraTocable({ s }) {
  return (
    <div
      className="flex items-start rounded"
      style={s.resaltada ? { background: C.goldClaro } : undefined}
    >
      <button ref={s.ref} type="button" onClick={s.onClick} title={s.titulo} className="boton-3d rounded px-1 py-0.5">
        <Cifra s={s} />
      </button>
      {s.onQuitar && (
        <button
          type="button"
          onClick={s.onQuitar}
          title={s.tituloQuitar}
          aria-label={s.tituloQuitar}
          className="boton-3d rounded-full p-0.5 mt-0.5 mr-0.5"
          style={{ color: C.ink }}
        >
          <X size={14} strokeWidth={2.5} />
        </button>
      )}
    </div>
  );
}

function Cifra({ s }) {
  return (
    <div className="text-center" title={s.onClick ? undefined : s.titulo}>
      <div
        className="text-[10px] uppercase whitespace-nowrap"
        // El rótulo, tenue; el puntito, con su color pleno, como en las
        // filas; resaltado, en tinta sobre el dorado.
        style={{
          color: s.resaltada ? C.sobreDorado : C.goldClaro,
          opacity: s.punto || s.resaltada ? 1 : OP.secundario,
          fontWeight: s.resaltada ? 700 : undefined,
          fontFamily: "'IBM Plex Mono', monospace",
        }}
      >
        {/* El espacio de ancho cero da al puntito el alto de una línea
            de rótulo: así el recuadro mide lo mismo que los demás. */}
        {s.punto ? (
          <>
            <Circulito color={s.punto} titulo={s.titulo} />
            {"\u200b"}
          </>
        ) : (
          s.label
        )}
      </div>
      <div
        className={`font-bold rounded px-2 inline-block ${s.grande ? "" : "text-sm mt-0.5"}`}
        style={{
          // `relleno` (v110.6): la cifra sobre su color, en blanco, como la
          // pastilla que cuenta (Invitaciones: verde llegó, dorado sin
          // saber, rojo falló).
          background: s.relleno || (s.alerta ? C.avisoFondo : conAlfa(C.paper, s.grande ? 0.95 : 0.92)),
          color: s.relleno ? C.blanco : s.alerta ? C.peligro : s.color || C.ink,
          fontFamily: "'Fraunces', serif",
          ...(s.grande ? { fontSize: T.cifra, lineHeight: 1.1 } : {}),
        }}
      >
        {s.value}
      </div>
    </div>
  );
}

export function Stamp({ children, color = C.ink, pequeno, dorado }) {
  if (dorado) {
    return (
      <span
        className={`inline-block rounded font-semibold uppercase ${
          pequeno ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-0.5 text-xs"
        }`}
        style={{
          background: C.relleno,
          color: C.goldClaro,
          fontFamily: "'IBM Plex Mono', monospace",
          letterSpacing: "0.04em",
          // Inclinación del sello original (-2deg) + 2deg más, a
          // petición del usuario, 2026-08-20.
          transform: "rotate(-4deg)",
        }}
      >
        {children}
      </span>
    );
  }
  return (
    <span
      className={`inline-block tracking-widest uppercase font-semibold ${
        pequeno ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-0.5 text-xs"
      }`}
      style={{
        color,
        border: `1.5px solid ${color}`,
        borderRadius: R.caja,
        transform: "rotate(-2deg)",
        fontFamily: "'IBM Plex Mono', monospace",
        letterSpacing: "0.08em",
      }}
    >
      {children}
    </span>
  );
}

// `icono` (opcional): sustituye el texto de `label` por un icono, para las
// barras que ya tienen su equivalente en icono en otro sitio de la app
// (p.ej. los recuadros de colaborador) — más intuitivo que repetir el
// mismo texto en dos formatos distintos. Si no se pasa, se comporta
// exactamente igual que antes (label en texto).
export function ProgresoBar({ label, icono: Icono, completado, total, color }) {
  const pct = total > 0 ? Math.round((completado / total) * 100) : 0;
  return (
    <div className="mb-3">
      <div
        className="flex justify-between items-center text-xs mb-1"
        style={{ fontFamily: "'IBM Plex Mono', monospace", color: C.charcoal }}
      >
        {Icono ? (
          <span title={label} style={{ display: "flex" }}>
            <Icono size={14} style={{ color: color || C.ink }} />
          </span>
        ) : (
          <span>{label}</span>
        )}
        <span>
          {completado}/{total} · {pct}%
        </span>
      </div>
      <div style={{ background: C.paperDark, borderRadius: R.caja, height: 10, overflow: "hidden" }}>
        <div
          style={{
            width: `${pct}%`,
            background: color || C.ink,
            height: "100%",
            transition: "width 0.3s ease",
          }}
        />
      </div>
    </div>
  );
}

// Icono + barra fina en una sola línea, sin etiqueta de texto (el icono
// hace de etiqueta, el color distingue de qué barra se trata) — pensada
// para caber varias seguidas con un margen mínimo. El detalle exacto
// (n/total y %) sigue disponible al pasar el ratón o tocar (title del
// navegador). Usada por VentanaProgreso (por colaborador y en el
// recuadro general) y VistaColaborador (su propio progreso) — movida
// aquí al pasar a usarla 2 sitios, 2026-08-12.
// `claro`: variante para fondos oscuros (mismo criterio que InfoItem en
// Portada.jsx) -- el porcentaje pasa a texto claro en vez de C.charcoal.
export function BarraCompacta({ icono: Icono, completado, total, color, claro }) {
  const pct = total > 0 ? Math.round((completado / total) * 100) : 0;
  return (
    <div
      className="flex items-center gap-1.5 mb-1"
      title={`${completado}/${total} · ${pct}%`}
    >
      <Icono size={14} style={{ color, flexShrink: 0 }} />
      <div style={{ flex: 1, background: C.paperDark, borderRadius: R.caja, height: 7, overflow: "hidden" }}>
        <div style={{ width: `${pct}%`, background: color, height: "100%", transition: "width 0.3s ease" }} />
      </div>
      <span
        style={{
          fontSize: T.micro,
          color: claro ? conAlfa(C.blanco, 0.9) : C.charcoal,
          opacity: claro ? 1 : OP.secundario,
          fontFamily: "'IBM Plex Mono', monospace",
          minWidth: 30,
          textAlign: "right",
        }}
      >
        {pct}%
      </span>
    </div>
  );
}

// `claro`: variante para usar sobre fondo oscuro (la barra verde de
// cabecera de una VentanaFlotante, vía `subtitulo`) -- mismo patrón que
// `claro` en BarraCompacta (VentanaProgreso.jsx). Sin él, se comporta
// exactamente igual que antes (fondos claros: la tabla de Invitados y
// Avisos). A petición del usuario, 2026-08-18.
// `sinDivisor`: quita la línea vertical entre columnas -- se usa cuando
// el propio llamador ya diferencia cada columna con su recuadro/sombra
// (ver `tintaColumnaCabecera` en SeccionInvitados.jsx), a petición del
// usuario, 2026-08-20. Sin este prop, se comporta igual que antes.
// `orden`: { columna, direccion }, o una lista de niveles (la Lista de
// invitados, lib/ordenNiveles.js, v72.5): entonces lleva su número de nivel.
// `invertido`: la columna tiene algo puesto (un filtro o un orden) y su
// recuadro va en dorado: la letra, en verde (Lista de invitados, v72.6).
// La columna con un filtro o un orden puesto, con los colores de la
// cabecera invertidos (él, v72.6: «el resaltado no se nota»): fondo dorado
// y letra verde (`invertido`). La misma en la Lista y en los Gastos.
export const TINTA_COLUMNA_ACTIVA = C.goldClaro;

export function EncabezadoOrdenable({ columna, orden, onClick, children, claro, sinDivisor, invertido = false }) {
  const niveles = Array.isArray(orden) ? orden : [orden];
  const posicion = niveles.findIndex((n) => n.columna === columna);
  const activo = posicion !== -1;
  const direccion = activo ? niveles[posicion].direccion : "asc";
  const numeroNivel = Array.isArray(orden) && activo ? posicion + 1 : null;
  return (
    <button
      onClick={() => onClick(columna)}
      className="boton-3d rounded flex items-center justify-center gap-1 w-full"
      style={{
        borderRight: sinDivisor ? "none" : `1px solid ${claro ? conAlfa(C.blanco, 0.25) : C.line}`,
        // En la variante `claro` (barra verde de Invitados), TODAS las
        // columnas van del mismo dorado -- antes la columna activa
        // (Invitado, al ser el orden por defecto) se veía en un color
        // distinto (C.paper) al resto, a petición del usuario,
        // 2026-08-20. La flecha (▲/▼ vs ⇅) ya distingue cuál está
        // activa, no hace falta además un color distinto. La variante
        // normal (fondo claro, p.ej. Avisos) no cambia.
        color: invertido ? C.sobreDorado : claro ? C.goldClaro : activo ? C.ink : C.gold,
        // `minWidth: 0`: sin esto, un <button> dentro de una celda de
        // CSS grid NUNCA se encoge por debajo del ancho de su propio
        // contenido (min-width:auto es el valor por defecto en un
        // grid item) -- así que si el texto de una columna es más
        // ancho que la fracción `fr` que le toca, el navegador ensancha
        // la columna entera para hacerle sitio, y esa anchura real
        // ganada deja de coincidir con la de la MISMA columna en otra
        // fila con menos texto (p.ej. la cabecera vs. un filtro vs. una
        // fila de datos, cada una con contenido distinto). Forzarlo a 0
        // es el arreglo estándar de CSS Grid para que las columnas
        // respeten de verdad su `fr` en vez del contenido -- a
        // petición del usuario, 2026-08-19 (la pregunta del millón: el
        // ancho de cada columna tiene que salir del `fr`, no del texto
        // que le toque en cada fila).
        minWidth: 0,
      }}
    >
      {children}
      <span style={{ fontSize: T.micro }}>
        {/* En la variante `claro` (barra verde de Invitados), todas las
            columnas usan el mismo tipo de flecha que ya llevaba
            Invitado (▲/▼ de un solo sentido) en vez de mezclar con la
            ⇅ de doble sentido para las que no están activas -- a
            petición del usuario, 2026-08-20. La variante normal (fondo
            claro, Avisos) no cambia. */}
        {claro
          ? activo && direccion === "desc"
            ? "▼"
            : "▲"
          : activo
          ? direccion === "asc"
            ? "▲"
            : "▼"
          : "⇅"}
        {numeroNivel}
      </span>
    </button>
  );
}

// `resto`: lo propio de cada casilla (aria-label, inputMode, placeholder).
// `onCommit(texto, volver)`: si quien guarda pregunta antes y le dicen
// «No», `volver()` deja escrito lo de antes (v98.3).
export function GrupoFamiliarInput({ value, onCommit, ...resto }) {
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value]);
  // También al cerrar (v109.5), si quedó algo escrito sin guardar: en el
  // móvil, cerrar la ventana no saca al campo de la escritura.
  useGuardarAlCerrar(() => v !== value && onCommit(v, () => {}));
  return (
    <input
      {...resto}
      value={v}
      onChange={(e) => setV(e.target.value)}
      onBlur={() => onCommit(v, () => setV(value))}
      style={{ ...inputStyle, padding: "3px 5px", fontSize: T.pequeno, width: "100%", minWidth: 0 }}
    />
  );
}

// El número de la mesa en su círculo dorado (él, v98.5): el mismo de las
// tarjetas de acomodación y los sobres (relleno dorado claro, borde dorado
// y la cifra en verde oscuro), en pantalla. El borde, en proporción al
// círculo, como en el papel (un 6 % del ancho).
export function CirculoMesa({ numero, tamano = 40, letra = T.titulo }) {
  const borde = Math.max(2, Math.round(tamano * 0.06));
  return (
    <span
      data-circulo-mesa={numero}
      aria-label={`Mesa ${numero}`}
      title={`Mesa ${numero}`}
      className="inline-flex items-center justify-center flex-shrink-0 font-bold"
      style={{ width: tamano, height: tamano, borderRadius: R.redondo, background: C.goldClaro, border: `${borde}px solid ${C.gold}`, color: C.sobreDorado, fontSize: letra, lineHeight: 1 }}
    >
      {numero}
    </span>
  );
}
