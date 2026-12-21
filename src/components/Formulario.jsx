// Bloques básicos de formulario reutilizados por toda la app: título de
// sección (plegable o no), etiqueta+contenido de un campo, y el input de
// texto con el estilo estándar. Movidos fuera de App.jsx en el reparto del
// 2026-08-08 (ver CLAUDE.md).
import { useId, useRef, useLayoutEffect, Children, isValidElement, cloneElement } from "react";
import { ChevronDown } from "lucide-react";
import { C, inputStyle, OP } from "../theme";

// `accion`: un botón al otro lado del título, en la misma línea y sobre la
// misma raya («Avisar», junto a «Incompletos»; él, v62.4).
export function SectionTitle({ icon: Icon, children, onToggle, compacto, accion }) {
  const plegable = typeof onToggle === "function";
  const contenido = (
    <>
      {Icon && <Icon size={18} strokeWidth={2} />}
      {children}
    </>
  );
  const estilo = {
    fontFamily: "'Fraunces', serif",
    color: C.ink,
    fontWeight: 600,
    ...(compacto ? {} : { borderBottom: `1.5px solid ${C.line}` }),
  };
  if (plegable) {
    return (
      <button
        onClick={onToggle}
        className={
          compacto
            ? "boton-3d rounded px-2 flex items-center gap-2 text-xl text-left"
            : "boton-3d rounded px-2 flex items-center gap-2 text-xl mb-4 pb-2 w-full text-left"
        }
        style={estilo}
      >
        {contenido}
      </button>
    );
  }
  if (accion) {
    return (
      <div
        className="flex items-center justify-between gap-2 mb-4 pb-2 zurdo:flex-row-reverse"
        style={{ borderBottom: estilo.borderBottom }}
      >
        <h2 className="flex items-center gap-2 text-xl min-w-0" style={{ ...estilo, borderBottom: undefined }}>
          {contenido}
        </h2>
        {accion}
      </div>
    );
  }
  return (
    <h2 className="flex items-center gap-2 text-xl mb-4 pb-2" style={estilo}>
      {contenido}
    </h2>
  );
}

// Un <div> con nombre, NO un <label>: dentro de un <label> el navegador
// reenvía el toque al primer botón o casilla que haya, así que pulsar
// "Quitar" pulsaba también "Subir" (Invitaciones, 47.3). El nombre sigue
// llegando al lector de pantalla por aria-labelledby.
export function Field({ label, children }) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className="flex flex-col gap-1 text-sm">
      <span
        id={id}
        className="uppercase tracking-wide text-xs"
        style={{
          // El color va por variable CSS para que una pantalla pueda
          // cambiarlo: el formulario del colaborador va sobre dorado y ahí
          // C.gold no se lee (.formulario-dorado en index.css). Un color
          // escrito aquí dentro gana siempre a cualquier regla de CSS, que
          // es justo lo que pasó al primer intento.
          color: `var(--etiqueta-campo, ${C.gold})`,
          fontFamily: "'IBM Plex Mono', monospace",
          letterSpacing: "0.06em",
        }}
      >
        {label}
      </span>
      {children}
    </div>
  );
}

// El ancho del año de nacimiento: «1988» y nada más. Uno solo para el
// formulario del colaborador y el «Nuevo invitado» de la Lista (norma 7).
export const ANCHO_ANIO = 56;

export function TextInput(props) {
  return <input {...props} style={{ ...inputStyle, ...props.style }} />;
}

// Un desplegable con la misma altura y el mismo marco que un campo de texto
// (él, v81.4: en «Nuevo invitado» quedaban más bajos que los campos y los
// «＋»). Safari no deja cambiar la altura del suyo: se quita su aspecto y la
// flecha se dibuja aparte. `style`, el del campo (alto, ancho, color).
// `vista` (v89.7): lo que se ve en el campo, dibujado por quien lo usa, para
// lo que el navegador no deja dentro de un desplegable (dos tamaños de
// letra: el número de la mesa grande y su ocupación pequeña, en la Lista).
// El desplegable sigue debajo, con su texto invisible: tocarlo lo abre igual.
export function Desplegable({ style, children, vista, ...props }) {
  const invisible = { color: "transparent", WebkitTextFillColor: "transparent" };
  // Las opciones, con su color: si no, en el ordenador heredarían el invisible.
  const opciones = vista
    ? Children.map(children, (h) => (isValidElement(h) ? cloneElement(h, { style: { color: C.charcoal, WebkitTextFillColor: C.charcoal, ...h.props.style } }) : h))
    : children;
  return (
    <div className="relative flex-1 min-w-0" style={{ width: style?.width }}>
      <select
        {...props}
        style={{ ...inputStyle, ...style, width: "100%", appearance: "none", WebkitAppearance: "none", MozAppearance: "none", paddingRight: 28, ...(vista ? invisible : {}) }}
      >
        {opciones}
      </select>
      {vista && (
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 flex items-center gap-1 pointer-events-none overflow-hidden whitespace-nowrap"
          style={{ right: 28, paddingLeft: 6, opacity: style?.opacity }}
        >
          {vista}
        </span>
      )}
      <ChevronDown size={16} aria-hidden className="absolute pointer-events-none" style={{ right: 8, top: "50%", transform: "translateY(-50%)", color: C.charcoal, opacity: OP.secundario }} />
    </div>
  );
}

// Sí o No, en una sola pieza partida en dos, del alto y el marco de un
// campo: la mitad elegida, rellena (como el selector de mano de Mi cuenta,
// el modelo que él aprobó). v81.4, «Confirmado» de «Nuevo invitado».
export function ElegirSiNo({ valor, onCambiar, etiqueta, alto }) {
  const mitad = (si, rotulo) => {
    const elegida = valor === si;
    return (
      <button
        type="button"
        role="radio"
        aria-checked={elegida}
        onClick={() => onCambiar(si)}
        className="flex-1 rounded"
        style={elegida ? { background: C.relleno, color: C.goldClaro, fontWeight: 600 } : { color: C.charcoal }}
      >
        {rotulo}
      </button>
    );
  };
  return (
    <div role="radiogroup" aria-label={etiqueta} className="flex gap-1 text-sm" style={{ ...inputStyle, padding: 3, minHeight: alto }}>
      {mitad(true, "Sí")}
      {mitad(false, "No")}
    </div>
  );
}

// Un campo de texto cuyo valor vive en la pestaña PRINCIPAL pero que se
// pinta en una ventana aparte (usePopupWindow: otro root de React, que se
// repinta un instante después). Controlado de la forma normal, en ese
// instante React lo devuelve al texto anterior, y una tilde -- que se
// escribe en dos pasos, "´" y luego la vocal -- se pierde a medias (él,
// v51.4: "no puedo poner una tilde" en el Buscar de la Lista).
// Aquí el campo es del navegador mientras se escribe; lo que cambie desde
// fuera (la Revisión rellena un nombre) se aplica solo si no tiene el
// cursor, así que no pisa nada de lo que se está escribiendo (trampa 2.4).
export function TextInputEnVentanaAparte({ value, onCambio, style, ...resto }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const campo = ref.current;
    if (campo && campo.ownerDocument.activeElement !== campo && campo.value !== (value || "")) campo.value = value || "";
  });
  return (
    <input
      ref={ref}
      defaultValue={value || ""}
      onChange={(e) => onCambio(e.target.value)}
      style={{ ...inputStyle, ...style }}
      {...resto}
    />
  );
}

