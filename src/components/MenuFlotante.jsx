// Menú desplegable propio (no un <select> nativo): fondo verde oscuro /
// letra papel, ancho ajustado al contenido, con icono opcional por
// opción y submenús anidados opcionales. Construido para
// DesplegableSecciones.jsx (el motivo original: en Safari, un <select>
// nativo lo pinta el propio sistema operativo y CSS no puede tocar el
// color de sus opciones) y reutilizado luego por el selector de rol
// (App.jsx) para que ambos se vean igual — ver CLAUDE.md: "si [la
// lógica] la usan dos o más, se queda en el cascarón / se comparte",
// mismo patrón aplicado aquí a un componente en vez de una función.
//
// Se renderiza con un portal a document.body para no quedar recortado
// por un overflow:hidden de algún ancestro (p.ej. la Portada, que lo
// tiene por la imagen de cabecera).
import { useState, useRef, useEffect, useLayoutEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { C, R, OP, S, T, DORADO, VELO, DEDO, MARGEN_PANTALLA, PIEL, MENU_CLARO, CIRCULO_ICONO, conAlfa } from "../theme";
import { esZurdo } from "../lib/mano";
import { realmDe } from "../lib/realm";
import { Seal } from "./Widgets";

// Altura mínima aunque haya poco hueco (por debajo de esto, mejor dejar
// que se salga un poco que quedarse ilegible). El margen con el borde,
// MARGEN_PANTALLA, lo comparte con VentanaFlotante.
const ALTO_MINIMO = 120;
// Ancho fijo del panel (antes "max-content": cada panel se ajustaba solo
// a su propio contenido, así que el desplegable de "Abrir sección…" y
// cada submenú salían con un ancho distinto entre sí) -- a petición del
// usuario, ceñido a la etiqueta más larga de todo el menú con un margen
// pequeño, en vez de a cada panel por separado. Medido de verdad (no a
// ojo: un primer intento a 210px salió más ancho que antes, corregido
// aquí) con canvas.measureText a 14px -- "Colaboradores" es la más
// ancha en píxeles reales (91.8px, más ancha que "Email anfitrión" a
// pesar de tener menos letras), y encima lleva el icono de flecha del
// submenú de más -- icono(19) + gap(8) + texto(~92) + gap(12) +
// flecha(13) + padding horizontal del botón(24) + compensación del
// margen del botón(12) ≈ 180px, más un margen pequeño. -15px (seguía
// saliendo más ancho que antes de este repaso): 173px. -15px otra vez
// (a petición del usuario): 158px.
const ANCHO_PANEL = 158;
// Cuánto hay que mover el dedo para que un toque pase a ser un arrastre
// (panel persistente): por debajo, es un toque y la opción se usa.
const UMBRAL_ARRASTRE = 6;
// La capa de los menús: el velo del primero, su panel encima, y cada
// submenú dos más arriba (su velo y su panel). Por encima de la barra de
// ventanas del móvil (Z_BARRA, 10000), para que también quede difuminada.
const Z_MENU = 10010;

// Dónde dejó cada uno el panel persistente, en este aparato.
function posicionGuardada(clave) {
  try {
    const p = JSON.parse(localStorage.getItem(`panel-${clave}`) || "null");
    return Number.isFinite(p?.top) && Number.isFinite(p?.left) ? p : null;
  } catch {
    return null;
  }
}
function guardarPosicion(clave, p) {
  try {
    localStorage.setItem(`panel-${clave}`, JSON.stringify(p));
  } catch {
    // Sin almacenamiento: la próxima vez sale junto al botón, nada más.
  }
}
// Ancho real de cada fila (el panel menos 6px de margen a cada lado).
// Exportado para que Mi cuenta use EXACTAMENTE la misma medida que el menú
// "Abrir sección…", en vez de una copia del número (2026-09-18).
export const ANCHO_FILA_MENU = ANCHO_PANEL - 12;

// Altura máxima real según el hueco disponible en pantalla, no un 60vh
// fijo: si el botón está cerca del borde, un límite fijo deja que el
// panel se salga igualmente por ese lado y las primeras opciones
// queden inalcanzables (detectado el 2026-08-09: con "Abrir sección…"
// cerca del borde superior, "Avisos" y "Colaboradores" — las primeras
// de la lista — quedaban fuera de la ventana sin forma de llegar a
// ellas). `ancladoY` es el borde fijo del panel (de dónde "cuelga");
// `creceHaciaArriba` indica hacia qué lado se extiende el resto.
// ⚠️ De qué VENTANA es este menú: realmDe (lib/realm.js).

// El panel persistente (Acciones): todo el alto de la ventana, menos los
// márgenes. Si aun así no caben sus botones, se desplazan con el dedo.
const altoPersistente = (win) => win.innerHeight - 2 * MARGEN_PANTALLA;

function alturaMaximaDisponible(ancladoY, creceHaciaArriba, win = window) {
  const disponible = creceHaciaArriba
    ? ancladoY - MARGEN_PANTALLA
    : win.innerHeight - ancladoY - MARGEN_PANTALLA;
  return Math.max(ALTO_MINIMO, Math.min(disponible, win.innerHeight * 0.6));
}

// Corrección de última hora: la posición de apertura (arriba en
// alturaMaximaDisponible y en abrir()/abrirSubmenu()) se calcula ANTES de
// saber cuánto va a medir el panel de verdad (su ancho es "max-content",
// depende del texto). En pantallas estrechas eso podía dejar un submenú
// anidado abriéndose mayormente fuera de la pantalla por la izquierda
// (detectado el 2026-08-09 con "Formularios", en móvil) — aquí se mide
// el panel ya montado en el DOM y, si se sale por algún borde, se
// empuja de vuelta dentro sin más.
// `subirSiNoCabe` (submenús, v89.4): si cuelga desde una fila baja y sus
// botones no caben debajo, sube lo justo en vez de quedarse en una caja
// pequeña con desplazamiento («Columnas», la última de Acciones).
function useMantenerDentroDePantalla(activo, ref, pos, setPos, subirSiNoCabe = false) {
  useLayoutEffect(() => {
    if (!activo || !pos || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const { win } = realmDe(ref.current);
    if (pos.right !== undefined && rect.left < MARGEN_PANTALLA) {
      const ajuste = MARGEN_PANTALLA - rect.left;
      setPos((p) => (p ? { ...p, right: p.right - ajuste } : p));
    } else if (pos.left !== undefined && rect.right > win.innerWidth - MARGEN_PANTALLA) {
      const ajuste = rect.right - (win.innerWidth - MARGEN_PANTALLA);
      setPos((p) => (p ? { ...p, left: p.left - ajuste } : p));
    }
    if (subirSiNoCabe && pos.top !== undefined) {
      const alto = ref.current.scrollHeight;
      const top = Math.max(MARGEN_PANTALLA, Math.min(pos.top, win.innerHeight - MARGEN_PANTALLA - alto));
      if (top < pos.top) setPos((p) => (p ? { ...p, top, maxHeight: win.innerHeight - MARGEN_PANTALLA - top } : p));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activo, pos?.top, pos?.bottom, pos?.left, pos?.right]);
}

// El sello de una fila (`opcion.sello`: fichas incompletas, v51): a la
// derecha, como en "Abrir sección…", pero MONTADO sobre el final del texto
// (él, v51.2, excepción a propósito). Pegado detrás del texto, el borde del
// menú lo cortaba.
function SelloFila({ count }) {
  if (!count) return null;
  return (
    <span className="absolute right-2 top-1/2 -translate-y-1/2 flex">
      <Seal count={count} late />
    </span>
  );
}

// El icono de una fila. En la piel 2D, dentro de un círculo (el estilo E de
// los bocetos, él: «los iconos redondos del menú»): claro sobre una fila
// oscura, verde muy suave sobre una blanca. En la 3D, suelto, como siempre.
function IconoFila({ Icono, clara = false }) {
  if (PIEL !== "2d") return <Icono size={19} style={{ flexShrink: 0, opacity: OP.secundario }} />;
  return (
    <span
      data-icono-fila
      aria-hidden
      className="flex items-center justify-center"
      style={{ width: CIRCULO_ICONO.lado, height: CIRCULO_ICONO.lado, flexShrink: 0, borderRadius: R.redondo, background: clara ? C.suave : conAlfa(C.blanco, 0.14) }}
    >
      <Icono size={CIRCULO_ICONO.icono} />
    </span>
  );
}

// Con el círculo, la fila pierde aire arriba, abajo y a la izquierda: el
// círculo queda en la punta redonda de la fila y la fila no crece.
function rellenoFila(opcion) {
  return PIEL === "2d" && opcion.icono ? { paddingTop: 4, paddingBottom: 4, paddingLeft: 4 } : {};
}

// Con el menú claro (Apariencia, piel 2D), la fila es blanca con la letra
// del color principal. Las que llevan su propio color (las de peligro) o ya
// están abiertas (dorado) se quedan como siempre.
function filaClara(opcion) {
  return MENU_CLARO && !opcion.fondo && !opcion.marcado;
}
const FONDO_FILA_CLARA = { background: C.tarjeta, boxShadow: S.sutil };

// Una fila del panel: rótulo de grupo (no clicable), acción directa, o
// disparador de un submenú anidado (se abre hacia la izquierda de la
// propia fila, sin cerrar el panel padre — igual patrón que un menú de
// sistema operativo con flechas ">"/"‹").
// `abierto`/`onAbrir`/`onCerrarPropio`: el "cuál está abierto" ya NO es
// estado propio de cada fila (antes cada FilaMenu tenía su propio
// useState, así que dos filas HERMANAS con submenú -- p.ej. Colaboradores
// y Configuración -- podían quedar abiertas las dos a la vez y sus
// paneles se solapaban, tapándose una a otra sin forma de llegar a la de
// detrás; bug real reportado por el usuario, 2026-08-18). Ahora lo
// controla el padre (MenuFlotante o la propia FilaMenu con submenú, ver
// más abajo), que solo permite un id abierto por nivel -- abrir uno
// cierra automáticamente cualquier hermano que estuviera abierto.
// `conFondo` (v89.4): el submenú de un panel fijo (las Acciones de la
// Lista) lleva el mismo fondo y borde que el panel, y se lee como una sola
// pieza pegada a él; sin fondo, la Lista de detrás se transparentaba.
// `nivel` (v95.8): en qué panel está esta fila (1, el primero). Su submenú
// es el nivel siguiente, y va por encima de todo lo anterior, con el velo
// detrás (VELO_SUBMENU, más abajo).
function FilaMenu({ opcion, cerrarTodo, abierto, onAbrir, onCerrarPropio, conFondo = false, nivel = 1 }) {
  const [pos, setPos] = useState(null);
  // Mismo mecanismo que arriba, pero para las hermanas DENTRO del propio
  // submenú de esta fila (p.ej. "Anfitrión"/cada colaborador, dentro de
  // "Formularios") -- se declara aquí incondicional (reglas de los Hooks)
  // aunque solo se use si opcion.submenu existe, más abajo.
  const [abiertoIdHijo, setAbiertoIdHijo] = useState(null);
  const filaRef = useRef(null);
  const panelRef = useRef(null);

  const abrirSubmenu = () => {
    const r = filaRef.current.getBoundingClientRect();
    const { doc, win } = realmDe(filaRef.current);
    // Móvil manejado con la izquierda (lib/mano.js): el submenú sale hacia
    // la DERECHA de la fila, en espejo, porque el menú entero está pegado
    // al borde izquierdo.
    // Si por ese lado no cabe, por el que tenga más sitio (v89.4):
    // empujarlo dentro de la pantalla lo montaba encima del propio panel
    // (Acciones, pegado a un borde).
    const sitioIzquierda = r.left - 4 - MARGEN_PANTALLA;
    const sitioDerecha = win.innerWidth - MARGEN_PANTALLA - r.right - 4;
    const haciaDerecha = esZurdo(doc)
      ? sitioDerecha >= ANCHO_PANEL || sitioDerecha >= sitioIzquierda
      : !(sitioIzquierda >= ANCHO_PANEL || sitioIzquierda >= sitioDerecha);
    const lado = haciaDerecha ? { left: r.right + 4 } : { right: win.innerWidth - r.left + 4 };
    setPos({
      top: r.top,
      ...lado,
      maxHeight: alturaMaximaDisponible(r.top, false, win), // crece hacia abajo desde r.top
    });
    onAbrir();
  };

  // Mismo criterio que en MenuFlotante: al cerrarse ESTE submenú, se
  // olvida cuál de sus propios hijos tenía a su vez un sub-submenú
  // abierto (p.ej. dentro de "Formularios").
  useEffect(() => {
    if (!abierto) setAbiertoIdHijo(null);
  }, [abierto]);

  useEffect(() => {
    if (!abierto) return;
    // Ojo: un submenú anidado vive en SU PROPIO portal (otro hijo directo
    // de document.body), no dentro del DOM del panel padre -- por eso no
    // basta con comprobar filaRef/panelRef (ver el mismo comentario, más
    // detallado, en MenuFlotante más abajo).
    const cerrarSiFuera = (e) => {
      if (filaRef.current?.contains(e.target) || e.target.closest?.("[data-menu-panel]") || e.target.closest?.("[data-velo-submenu]")) return;
      onCerrarPropio();
    };
    const { doc } = realmDe(filaRef.current);
    doc.addEventListener("mousedown", cerrarSiFuera);
    doc.addEventListener("touchstart", cerrarSiFuera);
    return () => {
      doc.removeEventListener("mousedown", cerrarSiFuera);
      doc.removeEventListener("touchstart", cerrarSiFuera);
    };
  }, [abierto, onCerrarPropio]);

  useMantenerDentroDePantalla(abierto, panelRef, pos, setPos, true);

  if (opcion.encabezado) {
    return (
      <div
        className="px-3 pt-1 pb-0.5 text-xs uppercase"
        // Sin panel detrás, sobre el velo claro: en la 2D, su letra clara no
        // se leería ahí.
        style={{ color: PIEL === "2d" && !conFondo ? C.ink : C.goldClaro, opacity: OP.secundario, letterSpacing: "0.06em" }}
      >
        {opcion.encabezado}
      </div>
    );
  }

  if (opcion.submenu) {
    return (
      <div ref={filaRef}>
        <button
          onClick={abrirSubmenu}
          // Mismo contorno + relieve 3D que "Cerrar sesión" (boton-3d +
          // boton-flotante-imagen: borde, degradado propio, sombra que
          // crece al pasar el ratón) -- a petición del usuario, en vez
          // del simple resaltado plano que llevaba antes cada fila.
          // Redondeado como un botón de la portada (a petición del
          // usuario anterior): margen a los lados + radio grande, en vez
          // de una fila rectangular a todo lo ancho del panel.
          // Sin flecha (a petición del usuario, 2026-08-18: "a ver cómo
          // queda") -- ya no hace falta justify-between al no haber un
          // segundo elemento que empujar al extremo opuesto.
          className="boton-3d boton-flotante-imagen relative flex items-center gap-2 text-left px-3 py-2 text-sm whitespace-nowrap"
          style={{
            color: MENU_CLARO ? C.ink : C.goldClaro,
            ...(MENU_CLARO ? FONDO_FILA_CLARA : {}),
            ...(abierto ? { background: MENU_CLARO ? C.suave : conAlfa(C.paper, 0.12) } : {}),
            margin: "5px 6px",
            width: "calc(100% - 12px)",
            borderRadius: R.redondo,
            ...rellenoFila(opcion),
          }}
        >
          {opcion.icono && <IconoFila Icono={opcion.icono} clara={MENU_CLARO} />}
          {opcion.etiqueta}
          <SelloFila count={opcion.sello} />
        </button>
        {abierto &&
          pos &&
          createPortal(
            <>
            {/* El velo del submenú (v95.8, él: «el que quede protagonista,
                en primer plano, deje todo lo demás difuminado; que no se
                confundan los botones»). En el móvil no caben tres paneles
                en fila y el tercero caía encima del primero. A pantalla
                entera, por encima de los paneles de atrás: cuanto más
                atrás, más velos y más borroso. Tocarlo vuelve un paso
                atrás (cierra solo este submenú), en el clic y no al
                apoyar el dedo, para que ese toque no use lo de debajo. El
                panel fijo (Acciones) no lo lleva: es para trabajar con la
                Lista a la vista. */}
            {!conFondo && (
              <div
                data-velo-submenu
                className="fixed inset-0"
                style={{ ...VELO, zIndex: Z_MENU + 2 * nivel }}
                onClick={onCerrarPropio}
              />
            )}
            <div
              ref={panelRef}
              data-menu-panel
              // Sin panel-flotante-cristal/cristal-difuminado (a petición
              // del usuario): cada fila ya lleva su propio fondo/contorno
              // (boton-flotante-imagen), así que el contenedor no necesita
              // uno propio -- se ve el fondo real (la imagen de la
              // Portada) entre una fila y otra, en vez de un panel sólido.
              className="fixed rounded-xl overflow-y-auto"
              style={{
                top: pos.top,
                left: pos.left,
                right: pos.right,
                width: ANCHO_PANEL,
                maxWidth: "calc(100vw - 2rem)",
                maxHeight: pos.maxHeight,
                padding: "4px 0",
                zIndex: Z_MENU + 1 + 2 * nivel,
                ...(conFondo ? { background: C.relleno, border: `1px solid ${C.gold}`, boxShadow: S.flotanteOscura } : {}),
              }}
            >
              {opcion.submenu.map((hijo) => (
                <FilaMenu
                  key={hijo.id}
                  opcion={hijo}
                  cerrarTodo={cerrarTodo}
                  conFondo={conFondo}
                  nivel={nivel + 1}
                  abierto={abiertoIdHijo === hijo.id}
                  onAbrir={() => setAbiertoIdHijo(hijo.id)}
                  onCerrarPropio={() => setAbiertoIdHijo(null)}
                />
              ))}
            </div>
            </>,
            realmDe(filaRef.current).doc.body
          )}
      </div>
    );
  }

  // `opcion.fondo`: opciones "de peligro" (Modo pruebas, Borrado total)
  // llevan su propio chip de color de fondo (letra clara) en vez del
  // degradado normal de boton-flotante-imagen — ver DesplegableSecciones.jsx.
  // Se sigue aplicando por encima (inline gana a la clase), así que
  // conservan su color propio pero ganan el mismo contorno + relieve 3D.
  return (
    <button
      onClick={() => {
        opcion.onClick();
        cerrarTodo();
      }}
      // Mismo contorno + relieve 3D que "Cerrar sesión" (boton-3d +
      // boton-flotante-imagen) -- a petición del usuario. Redondeado
      // como un botón de la portada (a petición del usuario anterior):
      // margen a los lados + radio grande para TODAS las filas.
      className="boton-3d boton-flotante-imagen relative flex items-center gap-2 text-left px-3 py-2 text-sm whitespace-nowrap"
      // `marcado`: lo que ya está abierto se pinta en dorado, con la letra
      // verde (él, v62.1: un icono más empujaba el texto fuera del botón).
      aria-pressed={opcion.marcado === undefined ? undefined : Boolean(opcion.marcado)}
      // `titulo`: lo que dice al pasar el ratón, si dos filas comparten
      // rótulo y solo el icono las distingue (él, v93.7: «Contactos»).
      title={opcion.titulo}
      style={{
        color: opcion.marcado ? C.sobreDorado : opcion.color || (filaClara(opcion) ? C.ink : C.goldClaro),
        ...(filaClara(opcion) ? FONDO_FILA_CLARA : {}),
        ...(opcion.fondo ? { background: opcion.fondo } : {}),
        // Solo el color: en negrita el texto se ensancha y llega al borde.
        ...(opcion.marcado ? { background: DORADO.fondo } : {}),
        // `realce`: lo que tiene que destacar siempre (Día del evento, él
        // v97.1): marco dorado grueso y un brillo alrededor. Abierta, se
        // rellena de dorado como las demás (el relleno dice «abierta»).
        ...(opcion.realce && !opcion.marcado ? { border: DORADO.marcoRealce, boxShadow: DORADO.brillo } : {}),
        margin: "5px 6px",
        width: "calc(100% - 12px)",
        borderRadius: R.redondo,
        ...rellenoFila(opcion),
      }}
      onMouseEnter={(e) => {
        if (opcion.fondo) e.currentTarget.style.filter = "brightness(1.2)";
      }}
      onMouseLeave={(e) => {
        if (opcion.fondo) e.currentTarget.style.filter = "none";
      }}
    >
      {opcion.icono && <IconoFila Icono={opcion.icono} clara={filaClara(opcion)} />}
      <span>{opcion.etiqueta}</span>
      <SelloFila count={opcion.sello} />
    </button>
  );
}

// `render` recibe { ref, open, toggle } para que cada sitio dibuje su
// propio botón disparador (varían mucho: botón flotante, barra ancha de
// rol, botón pequeño en una cabecera) sin duplicar la lógica de
// abrir/cerrar/posicionar.
// `anchor`: "right" ancla el panel a la esquina inferior derecha del
// botón (cae hacia arriba), "bottom-left" lo abre justo debajo del
// botón pegado a su izquierda, "left" lo abre hacia el lado izquierdo
// del botón (mismo borde superior, sin caer arriba ni abajo).
// `persistente` ({ titulo, clave }): el panel SE QUEDA ABIERTO mientras se
// trabaja (él, v58.5, las Acciones de Invitados). Tocar fuera o elegir una
// opción no lo cierra: solo su X o el mismo botón. Un toque en una opción
// la usa; mantener pulsado y mover lo arrastra, y recuerda dónde se dejó
// (`clave`). Vive DENTRO de la ventana que lo abre, no en <body>: así
// cerrarla lo cierra, y queda por debajo de sus preguntas y modales.
// Con `contenido` en vez de `opciones` (v116.5, la Apariencia de Multimedia:
// él, «copiar la ventana auxiliar flotante de la lista de invitados… pero
// en horizontal»), el panel lleva lo suyo dentro; `persistente.ancho`, su
// ancho, y `persistente.barra`, algo más en su barra de título, antes de
// la X. `persistente.colores` ({ fondo, borde, titulo }), los suyos en vez
// del verde tinta: la Apariencia se viste con el acabado que se elige en
// ella (v116.7, él: «la propia ventana debería de cambiar con la
// selección»).
// El borde del velo, desvaneciéndose (v63.7): opaco donde están los
// botones y transparente al final de cada margen (en px). UNA receta para
// el velo del menú abierto y el halo de «Abrir sección…» cerrado (v88.3).
export function mascaraFundida({ izquierda, derecha, arriba, abajo }) {
  const fundido = (dir, inicio, fin) => `linear-gradient(${dir}, transparent, black ${inicio}px, black calc(100% - ${fin}px), transparent)`;
  const mascara = `${fundido("to right", izquierda, derecha)}, ${fundido("to bottom", arriba, abajo)}`;
  return { maskImage: mascara, WebkitMaskImage: mascara, maskComposite: "intersect", WebkitMaskComposite: "source-in" };
}

// El halo claro detrás de un botón que flota encima de algo (la foto, una
// ventana): el velo, claro del todo hasta medio dedo alrededor y
// desvaneciéndose a lo largo del dedo siguiente. «Abrir sección…» sobre la
// foto (él, v88.3) y la barra de ventanas del móvil (él, v90.4: «el halo
// blanco difuminado que llevan los botones, para que se lean bien»).
// Se pone en un <span> absoluto detrás de lo que aclara.
export const HALO = { inset: -DEDO * 1.5, ...VELO, ...mascaraFundida({ izquierda: DEDO, derecha: DEDO, arriba: DEDO, abajo: DEDO }) };

// `contenido` (v90), en vez de `opciones`: un panel con lo suyo dentro (el
// tramo de edad de la Lista: «De [ ] a [ ] años»), con el mismo fondo y
// borde que un submenú y el mismo colgar, cerrar y velo que el menú. Es una
// función: recibe `cerrar`, para que Intro cierre el panel.
// `veloEntero` (v95.9, él: «esta idea también cuando apriete el botón de
// inicio»): el velo del primer menú a pantalla entera, como el de los
// submenús, en vez de solo alrededor de sus botones. Lo lleva «Abrir
// sección…»; los demás menús, solo alrededor (él, v63.6).
export function MenuFlotante({ render, opciones = [], contenido = null, anchor = "right", persistente = null, veloEntero = false }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  // Cuál de las filas de nivel superior tiene su submenú abierto (ver el
  // mismo mecanismo, más detallado, en el comentario de FilaMenu) --
  // p.ej. Colaboradores/Configuración, hermanas directas aquí.
  const [abiertoId, setAbiertoId] = useState(null);
  const botonRef = useRef(null);
  const listaRef = useRef(null);
  // El velo, solo detrás de los botones y un dedo alrededor (él, v63.6: a
  // pantalla entera era excesivo), desvaneciéndose a lo largo de ese dedo
  // (v63.7: con el borde marcado parecía una caja pegada). Se mide el panel
  // ya dibujado; junto al borde de la pantalla, el margen que quepa.
  const [marcoVelo, setMarcoVelo] = useState(null);
  useLayoutEffect(() => {
    if (!open || persistente || !pos || !listaRef.current) {
      setMarcoVelo(null);
      return;
    }
    if (veloEntero) {
      setMarcoVelo({ inset: 0 });
      return;
    }
    const r = listaRef.current.getBoundingClientRect();
    const { win } = realmDe(botonRef.current);
    const top = Math.max(0, r.top - DEDO);
    const left = Math.max(0, r.left - DEDO);
    const derecha = Math.min(win.innerWidth, r.right + DEDO);
    const abajo = Math.min(win.innerHeight, r.bottom + DEDO);
    setMarcoVelo({
      top,
      left,
      width: derecha - left,
      height: abajo - top,
      ...mascaraFundida({ izquierda: r.left - left, derecha: derecha - r.right, arriba: r.top - top, abajo: abajo - r.bottom }),
    });
  }, [open, pos, persistente, veloEntero]);

  const abrir = () => {
    const r = botonRef.current.getBoundingClientRect();
    const { doc, win } = realmDe(botonRef.current);
    // Móvil manejado con la izquierda (lib/mano.js): todo en espejo. Los
    // botones que abren estos menús se han ido al borde izquierdo, así que
    // el panel tiene que crecer hacia la derecha en vez de hacia la izquierda.
    const zurdo = esZurdo(doc);
    if (anchor === "right") {
      // Cuelga del borde superior del botón y crece hacia arriba.
      setPos({
        bottom: win.innerHeight - r.top + 4,
        ...(zurdo ? { left: r.left } : { right: win.innerWidth - r.right }),
        maxHeight: alturaMaximaDisponible(r.top, true, win),
      });
    } else if (anchor === "left") {
      // Cuelga del borde superior del botón y crece hacia abajo.
      setPos({
        top: r.top,
        ...(zurdo ? { left: r.right + 4 } : { right: win.innerWidth - r.left + 4 }),
        maxHeight: alturaMaximaDisponible(r.top, false, win),
      });
    } else {
      // "bottom-left": cuelga del borde inferior del botón y crece hacia abajo.
      setPos({
        top: r.bottom + 4,
        ...(zurdo ? { right: win.innerWidth - r.right } : { left: r.left }),
        maxHeight: alturaMaximaDisponible(r.bottom, false, win),
      });
    }
    const guardada = persistente && posicionGuardada(persistente.clave);
    if (guardada) setPos((p) => ({ top: guardada.top, left: guardada.left, maxHeight: p?.maxHeight }));
    // El persistente puede ocupar todo el alto: con el móvil en horizontal,
    // el 60 % dejaba fuera sus últimos botones (él, v68.5).
    if (persistente) setPos((p) => ({ ...p, maxHeight: altoPersistente(win) }));
    setOpen(true);
  };

  // ---------- El panel que se queda (persistente) ----------
  const arrastre = useRef(null);
  const acabaDeArrastrar = useRef(false);
  const dentroDeLaVentana = (top, left) => {
    const el = listaRef.current;
    const { win } = realmDe(el);
    const r = el.getBoundingClientRect();
    return {
      top: Math.min(Math.max(MARGEN_PANTALLA, top), Math.max(MARGEN_PANTALLA, win.innerHeight - r.height - MARGEN_PANTALLA)),
      left: Math.min(Math.max(MARGEN_PANTALLA, left), Math.max(MARGEN_PANTALLA, win.innerWidth - r.width - MARGEN_PANTALLA)),
    };
  };
  // Al girar el móvil, el alto cambia: el panel se vuelve a ajustar.
  useEffect(() => {
    if (!persistente || !open || !listaRef.current) return undefined;
    const { win } = realmDe(listaRef.current);
    const alGirar = () => setPos((p) => (p ? { ...p, maxHeight: altoPersistente(win) } : p));
    win.addEventListener("resize", alGirar);
    return () => win.removeEventListener("resize", alGirar);
  }, [open, persistente]);
  // Una posición guardada en otra pantalla más grande podría quedar fuera.
  useLayoutEffect(() => {
    if (!persistente || !open || !listaRef.current || pos?.top === undefined || pos?.left === undefined) return;
    const d = dentroDeLaVentana(pos.top, pos.left);
    if (d.top !== pos.top || d.left !== pos.left) setPos((p) => ({ ...p, ...d }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, pos?.top, pos?.left]);
  const manejadoresArrastre = persistente
    ? {
        onPointerDown: (e) => {
          if (e.button > 0 || e.target.closest?.("[data-cerrar-panel]")) return;
          const r = listaRef.current.getBoundingClientRect();
          arrastre.current = { x: e.clientX, y: e.clientY, top: r.top, left: r.left, movido: false };
        },
        onPointerMove: (e) => {
          const a = arrastre.current;
          if (!a) return;
          const dx = e.clientX - a.x;
          const dy = e.clientY - a.y;
          if (!a.movido) {
            if (Math.hypot(dx, dy) < UMBRAL_ARRASTRE) return;
            a.movido = true;
            e.currentTarget.setPointerCapture?.(e.pointerId);
          }
          setPos((p) => ({ ...dentroDeLaVentana(a.top + dy, a.left + dx), maxHeight: p?.maxHeight }));
        },
        onPointerUp: () => {
          const a = arrastre.current;
          arrastre.current = null;
          if (!a?.movido) return;
          acabaDeArrastrar.current = true;
          const r = listaRef.current.getBoundingClientRect();
          guardarPosicion(persistente.clave, { top: r.top, left: r.left });
        },
        onPointerCancel: () => (arrastre.current = null),
        // Soltar tras arrastrar no es elegir la opción que quedó debajo.
        onClickCapture: (e) => {
          if (!acabaDeArrastrar.current) return;
          acabaDeArrastrar.current = false;
          e.stopPropagation();
          e.preventDefault();
        },
      }
    : {};

  // Al cerrar el menú entero, se olvida cuál de las filas tenía su
  // submenú abierto -- si no, al reabrir esa fila quedaría con el estilo
  // de "abierto" puesto sin que su panel llegara a mostrarse (su propio
  // `pos` interno sí se reinicia solo, al ser una FilaMenu nueva).
  useEffect(() => {
    if (!open) setAbiertoId(null);
  }, [open]);

  useEffect(() => {
    // El persistente no se cierra al tocar fuera: solo su X o el botón.
    if (!open || persistente) return;
    // Un submenú anidado (ver FilaMenu arriba) vive en SU PROPIO portal --
    // otro hijo directo de document.body, no un descendiente DOM de
    // listaRef -- así que un clic dentro de él no pasa el .contains() de
    // abajo aunque visualmente esté "dentro" de este menú. Sin el
    // data-menu-panel de refuerzo, ese clic se interpretaba como "fuera"
    // y cerraba TODO el árbol de menús antes de que el propio onClick del
    // hijo llegara a disparar -- por eso los submenús no abrían nada.
    // El velo de un submenú tampoco es «fuera»: tocarlo vuelve un paso
    // atrás, no cierra el menú entero (v95.8).
    const cerrarSiFuera = (e) => {
      if (botonRef.current?.contains(e.target) || e.target.closest?.("[data-menu-panel]") || e.target.closest?.("[data-velo-submenu]")) return;
      setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    const { doc, win } = realmDe(botonRef.current);
    doc.addEventListener("mousedown", cerrarSiFuera);
    doc.addEventListener("touchstart", cerrarSiFuera);
    win.addEventListener("keydown", onKey);
    return () => {
      doc.removeEventListener("mousedown", cerrarSiFuera);
      doc.removeEventListener("touchstart", cerrarSiFuera);
      win.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useMantenerDentroDePantalla(open, listaRef, pos, setPos);

  // «bottom-left» con el botón al pie (v123.1: el «Exportar CSV» de las
  // Canciones, abajo en la ventana, abría sus opciones fuera de la
  // pantalla): si debajo no caben y arriba hay más sitio, se abre hacia
  // arriba, colgando del borde superior del botón.
  useLayoutEffect(() => {
    if (!open || persistente || anchor !== "bottom-left" || pos?.top === undefined) return;
    if (!listaRef.current || !botonRef.current) return;
    const { win } = realmDe(botonRef.current);
    const r = botonRef.current.getBoundingClientRect();
    const alto = listaRef.current.scrollHeight;
    const sitioAbajo = win.innerHeight - MARGEN_PANTALLA - (r.bottom + 4);
    const sitioArriba = r.top - 4 - MARGEN_PANTALLA;
    if (alto <= sitioAbajo || sitioArriba <= sitioAbajo) return;
    setPos((p) => {
      if (!p) return p;
      const lado = p.left !== undefined ? { left: p.left } : { right: p.right };
      return { ...lado, bottom: win.innerHeight - r.top + 4, maxHeight: alturaMaximaDisponible(r.top, true, win) };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, pos?.top]);

  return (
    <>
      {render({ ref: botonRef, open, toggle: () => (open ? setOpen(false) : abrir()) })}
      {open && pos && persistente && (
        // Se arrastra por su barra de título, como las ventanas de la app, y
        // sus botones se desplazan con el dedo si no caben (él, v68.5: en
        // horizontal no se veían todos). Antes se arrastraba desde
        // cualquier punto, y por eso no se podía desplazar.
        <div
          ref={listaRef}
          data-menu-panel
          className="fixed rounded-xl select-none flex flex-col"
          style={{
            ...pos,
            width: persistente.ancho || ANCHO_PANEL,
            maxWidth: "calc(100vw - 2rem)",
            // Por encima de la lista, por debajo de sus preguntas y modales.
            zIndex: 30,
            background: persistente.colores?.fondo || C.relleno,
            border: `1px solid ${persistente.colores?.borde || C.gold}`,
            boxShadow: S.flotanteOscura,
          }}
        >
          <div
            data-barra-panel
            className="flex items-center justify-between pl-3 pr-1 pt-1 flex-shrink-0"
            style={{ touchAction: "none", cursor: "grab" }}
            {...manejadoresArrastre}
          >
            <span style={{ fontFamily: "'Fraunces', serif", color: persistente.colores?.titulo || C.goldClaro, fontWeight: 700, fontSize: T.normal }}>
              {persistente.titulo}
            </span>
            {/* La misma X que las ventanas de la app. Cierra el panel, nunca
                la ventana de detrás. */}
            <span className="flex items-center">
            {persistente.barra}
            <button
              data-cerrar-panel
              onClick={() => setOpen(false)}
              title="Cerrar"
              aria-label={`Cerrar ${persistente.titulo}`}
              className="boton-3d rounded-full p-1.5"
              style={{ color: persistente.colores?.titulo || C.goldClaro }}
            >
              <X size={18} />
            </button>
            </span>
          </div>
          <div data-lista-panel className="overflow-y-auto min-h-0" style={{ touchAction: "pan-y" }}>
            {contenido ? contenido({ cerrar: () => setOpen(false) }) : opciones.map((o) => (
              <FilaMenu
                key={o.id}
                opcion={o}
                cerrarTodo={() => {}}
                conFondo
                abierto={abiertoId === o.id}
                onAbrir={() => setAbiertoId(o.id)}
                onCerrarPropio={() => setAbiertoId(null)}
              />
            ))}
          </div>
        </div>
      )}
      {open &&
        pos &&
        !persistente &&
        createPortal(
          <>
          {/* El velo claro esmerilado detrás de los botones (él, v63.5-63.6).
              Tocarlo es tocar fuera: cierra. */}
          {marcoVelo && <div data-velo-menu className="fixed" style={{ ...marcoVelo, ...VELO, zIndex: Z_MENU }} />}
          <div
            ref={listaRef}
            data-menu-panel
            // Sin panel-flotante-cristal/cristal-difuminado (a petición
            // del usuario): cada fila ya lleva su propio fondo/contorno
            // (boton-flotante-imagen), así que el contenedor no necesita
            // uno propio -- se ve el fondo real (la imagen de la
            // Portada) entre una fila y otra, en vez de un panel sólido.
            className="fixed rounded-xl overflow-y-auto"
            style={{
              ...pos,
              width: contenido ? "max-content" : ANCHO_PANEL,
              maxWidth: "calc(100vw - 2rem)",
              padding: contenido ? "10px 12px" : "4px 0",
              zIndex: Z_MENU + 1,
              ...(contenido ? { background: C.relleno, border: `1px solid ${C.gold}`, boxShadow: S.flotanteOscura } : {}),
            }}
          >
            {contenido
              ? contenido({ cerrar: () => setOpen(false) })
              : opciones.map((o) => (
                  <FilaMenu
                    key={o.id}
                    opcion={o}
                    cerrarTodo={() => setOpen(false)}
                    abierto={abiertoId === o.id}
                    onAbrir={() => setAbiertoId(o.id)}
                    onCerrarPropio={() => setAbiertoId(null)}
                  />
                ))}
          </div>
          </>,
          realmDe(botonRef.current).doc.body
        )}
    </>
  );
}
