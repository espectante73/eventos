// «Apariencia» (v132.1), desde Mi cuenta: los colores y el fondo de ESTE
// dispositivo. Las casillas, como las del aspecto de Multimedia; cómo salen
// los colores, en lib/paletas.js. Elegir guarda y recarga la página, que
// vuelve con esta ventana abierta: así todo sale ya con lo nuevo (theme.js).
// El tablón de los invitados y lo impreso no cambian.
import { useEffect, useRef, useState } from "react";
import { Palette, SlidersHorizontal, Image as IconoImagen, ImagePlus, RotateCcw, Layers } from "lucide-react";
import { C, CLASICA, OP, T, R, S, DEDO, RADIOS, CIRCULO_ICONO, conAlfa } from "../theme";
import { ModalFlotante } from "./VentanaFlotante";
import { Boton } from "./Boton";
import { SeccionPlegable } from "./SeccionPlegable";
import { LineaAviso } from "./LineaAviso";
import { RENGLONES, fondoConImagen, useImagenFondo } from "./FondoApp";
import { PALETAS, PIELES, MENUS, APARIENCIA_DE_SIEMPRE, leerApariencia, guardarApariencia, coloresDe, esDeSiempre } from "../lib/paletas";
import { guardarImagenFondo, leerImagenFondo } from "../lib/fondoApariencia";

const REABRIR = "reabrirApariencia";

// Tras recargar, qué apartado volver a abrir (o null). Se lee sin borrarlo:
// React puede montar dos veces al arrancar; se borra con quitarReabrir.
export function leerReabrirApariencia(sesion = globalThis.sessionStorage) {
  try {
    return sesion?.getItem(REABRIR) || null;
  } catch (_) {
    return null;
  }
}

export function quitarReabrirApariencia(sesion = globalThis.sessionStorage) {
  try {
    sesion?.removeItem(REABRIR);
  } catch (_) {
    // Sin almacén: no había nada que borrar.
  }
}

export function aplicarYRecargar(apariencia, seccion, { almacen = globalThis.localStorage, sesion = globalThis.sessionStorage, recargar = () => globalThis.location.reload() } = {}) {
  if (!guardarApariencia(apariencia, almacen)) {
    return { aviso: "No se ha podido guardar en este dispositivo. Si navegas en modo privado, ábrela en una ventana normal." };
  }
  try {
    sesion?.setItem(REABRIR, seccion);
  } catch (_) {
    // Sin él, la ventana no se vuelve a abrir sola: los colores sí cambian.
  }
  recargar();
  return { aviso: "" };
}

const NOMBRE_FONDO = { papel: "Papel", liso: "Liso", imagen: "Tu imagen" };
const NOMBRE_PIEL = { "3d": "3D, con relieve", "2d": "2D, plana" };
const NOMBRE_MENU = { oscuro: "Menú oscuro", claro: "Menú claro" };

const casilla = (elegida) => ({
  width: "100%",
  flexDirection: "column",
  gap: 4,
  padding: "6px 4px",
  background: C.tarjeta,
  color: C.charcoal,
  border: elegida ? `2px solid ${C.ink}` : `1px solid ${C.line}`,
  fontWeight: elegida ? 700 : 400,
  fontSize: T.pequeno,
});
const muestra = { width: "100%", borderRadius: R.caja, border: `1px solid ${C.line}`, boxSizing: "border-box" };

// Las de noche enseñan su letra en vez del principal: es lo que las distingue.
function rayas(p) {
  const fondo = p.fondo || CLASICA.paper;
  const principal = p.principal || p.texto || CLASICA.ink;
  const acento = p.acento || CLASICA.gold;
  return `linear-gradient(90deg, ${fondo} 0 40%, ${principal} 40% 75%, ${acento} 75%)`;
}

const DE_DIA = PALETAS.filter((p) => !p.noche);
const DE_NOCHE = PALETAS.filter((p) => p.noche);

// Un botón principal y uno secundario como salen en esa piel, con los
// colores de este dispositivo.
function MuestraPiel({ piel, apariencia }) {
  const c = coloresDe({ ...apariencia, piel }, CLASICA).colores;
  const plana = piel === "2d";
  const boton = { fontSize: T.micro, padding: "2px 6px", borderRadius: RADIOS[piel].caja, boxShadow: plana ? "none" : S.sutil };
  return (
    <span aria-hidden className="flex items-center justify-center gap-1" style={{ ...muestra, height: 44, background: c.paper, borderRadius: RADIOS[piel].caja }}>
      <span style={{ ...boton, background: plana ? c.accion : c.relleno, color: plana ? c.accionTexto : c.goldClaro }}>Guardar</span>
      <span style={{ ...boton, background: plana ? c.suave : "transparent", color: c.ink, border: plana ? "none" : `1px solid ${c.ink}` }}>Cancelar</span>
    </span>
  );
}

// Una fila del menú como sale en la piel 2D, oscura o clara (MenuFlotante).
function MuestraMenu({ claro, apariencia }) {
  const c = coloresDe({ ...apariencia, piel: "2d" }, CLASICA).colores;
  const radios = RADIOS["2d"];
  return (
    <span aria-hidden className="flex items-center justify-center" style={{ ...muestra, height: 44, background: c.paper, borderRadius: radios.caja }}>
      <span
        className="flex items-center gap-1.5"
        style={{ padding: "3px 10px 3px 3px", borderRadius: R.redondo, background: claro ? c.tarjeta : c.relleno, color: claro ? c.ink : c.goldClaro, boxShadow: claro ? S.sutil : "none", fontSize: T.micro }}
      >
        <span style={{ width: CIRCULO_ICONO.icono, height: CIRCULO_ICONO.icono, borderRadius: R.redondo, background: claro ? c.suave : conAlfa(c.blanco, 0.14) }} />
        Inicio
      </span>
    </span>
  );
}

// El selector de color del sistema. Se aplica al cerrarlo («change»), no a
// cada paso mientras se arrastra: cada aplicación recarga la página.
function SelectorColor({ etiqueta, valor, alElegir, disabled }) {
  const ref = useRef(null);
  useEffect(() => {
    const campo = ref.current;
    if (!campo) return undefined;
    const alCambiar = () => alElegir(campo.value.toUpperCase());
    campo.addEventListener("change", alCambiar);
    return () => campo.removeEventListener("change", alCambiar);
  }, [alElegir]);
  return (
    <label className="flex items-center gap-2 justify-end zurdo:justify-start zurdo:flex-row-reverse text-sm" style={{ minHeight: DEDO, color: C.charcoal }}>
      {etiqueta}
      <input
        ref={ref}
        type="color"
        defaultValue={valor.toLowerCase()}
        disabled={disabled}
        aria-label={etiqueta}
        style={{ width: DEDO, height: DEDO, padding: 2, border: `1px solid ${C.line}`, borderRadius: R.caja, background: C.tarjeta, cursor: "pointer" }}
      />
    </label>
  );
}

export function ModalApariencia({
  onCerrar,
  seccionInicial = "colores",
  aplicar = aplicarYRecargar,
  leerImagen = leerImagenFondo,
  guardarImagen = guardarImagenFondo,
}) {
  const [apariencia] = useState(() => leerApariencia());
  const [abierta, setAbierta] = useState(seccionInicial);
  const [aplicando, setAplicando] = useState(false);
  const [aviso, setAviso] = useState(null); // { aviso, detalle } | null
  const entradaImagen = useRef(null);
  const urlImagen = useImagenFondo(true, leerImagen);
  const { colores, ajustes } = coloresDe(apariencia, CLASICA);
  const paleta = PALETAS.find((p) => p.id === apariencia.paleta) || PALETAS[0];
  const alternar = (id) => setAbierta((a) => (a === id ? null : id));

  const cambiar = (cambios, seccion) => {
    setAplicando(true);
    setAviso(null);
    const r = aplicar({ ...apariencia, ...cambios }, seccion);
    if (r?.aviso) {
      setAviso(r);
      setAplicando(false);
    }
  };

  const elegirImagen = async (e) => {
    const archivo = e.target.files?.[0];
    e.target.value = "";
    if (!archivo) return;
    setAplicando(true);
    setAviso(null);
    const r = await guardarImagen(archivo);
    if (r.aviso) {
      setAviso(r);
      setAplicando(false);
      return;
    }
    cambiar({ tipoFondo: "imagen" }, "fondo");
  };
  const abrirSelectorImagen = () => entradaImagen.current?.click();

  return (
    <ModalFlotante
      titulo="Apariencia"
      onCerrar={onCerrar}
      ancho={340}
      acciones={
        <details className="text-xs w-full" style={{ color: C.charcoal }}>
          <summary className="cursor-pointer select-none" style={{ opacity: OP.secundario }}>
            Cómo funciona
          </summary>
          <div className="mt-2 flex flex-col gap-1.5" style={{ opacity: OP.secundario }}>
            <p>Cada dispositivo guarda su piel, sus colores y su fondo: los de este no cambian los de otro.</p>
            <p>La piel 3D es la de siempre, con relieve; la 2D, plana y más redondeada, con el menú oscuro o claro.</p>
            <p>Al elegir, la app se vuelve a cargar un momento, ya con lo nuevo.</p>
            <p>Para dejar un color propio y volver a los de su paleta, toca la paleta otra vez.</p>
            <p>Las de noche llevan el fondo oscuro y la letra clara; los colores propios, por ahora, solo de día.</p>
            <p>El tablón de los invitados y lo impreso (invitación, tarjetas, sobres, listas) siguen siempre con los colores de siempre.</p>
          </div>
        </details>
      }
    >
      <input ref={entradaImagen} type="file" accept="image/*" className="sr-only" onChange={elegirImagen} aria-label="Elegir una imagen de fondo" />
      <div className="flex flex-col gap-2.5" data-apariencia>
        <SeccionPlegable
          icono={Layers}
          titulo="Piel"
          resumen={apariencia.piel === "2d" ? (apariencia.menu === "claro" ? "2D, menú claro" : "2D") : "3D"}
          abierta={abierta === "piel"}
          onAlternar={() => alternar("piel")}
        >
          <div className="grid grid-cols-2 gap-2 pt-1">
            {PIELES.map((p) => {
              const elegida = apariencia.piel === p;
              return (
                <Boton key={p} aria-pressed={elegida} disabled={aplicando} onClick={() => !elegida && cambiar({ piel: p }, "piel")} style={casilla(elegida)}>
                  <MuestraPiel piel={p} apariencia={apariencia} />
                  {NOMBRE_PIEL[p]}
                </Boton>
              );
            })}
            {/* El menú, solo en la 2D: en la 3D es siempre el de relieve. */}
            {apariencia.piel === "2d" &&
              MENUS.map((m) => {
                const elegido = apariencia.menu === m;
                return (
                  <Boton key={m} aria-pressed={elegido} disabled={aplicando} onClick={() => !elegido && cambiar({ menu: m }, "piel")} style={casilla(elegido)}>
                    <MuestraMenu claro={m === "claro"} apariencia={apariencia} />
                    {NOMBRE_MENU[m]}
                  </Boton>
                );
              })}
          </div>
        </SeccionPlegable>

        <SeccionPlegable
          icono={Palette}
          titulo="Colores"
          resumen={paleta.noche ? `${paleta.nombre}, de noche` : paleta.nombre}
          abierta={abierta === "colores"}
          onAlternar={() => alternar("colores")}
        >
          {[
            ["De día", DE_DIA],
            ["De noche", DE_NOCHE],
          ].map(([rotulo, grupo]) => (
            <div key={rotulo} data-grupo-paletas={rotulo}>
              <p className="text-xs pt-1 pb-1" style={{ color: C.charcoal, opacity: OP.secundario }}>
                {rotulo}
              </p>
              <div className="grid grid-cols-3 gap-2">
                {grupo.map((p) => {
                  const elegida = p.id === apariencia.paleta && !apariencia.principal && !apariencia.fondo;
                  return (
                    <Boton key={p.id} aria-pressed={elegida} disabled={aplicando} onClick={() => cambiar({ paleta: p.id, principal: null, fondo: null }, "colores")} style={casilla(elegida)}>
                      <span aria-hidden style={{ ...muestra, height: 24, background: rayas(p) }} />
                      {p.nombre}
                    </Boton>
                  );
                })}
              </div>
            </div>
          ))}
        </SeccionPlegable>

        <SeccionPlegable
          icono={SlidersHorizontal}
          titulo="Personalizar"
          resumen={paleta.noche ? "Solo de día" : apariencia.principal || apariencia.fondo ? "Color propio" : "Sin cambios"}
          abierta={abierta === "personalizar"}
          onAlternar={() => alternar("personalizar")}
        >
          {paleta.noche ? (
            <p className="text-xs pt-1" data-aviso-legible style={{ color: C.charcoal, opacity: OP.secundario }}>
              Con una paleta de noche, los colores propios llegan más adelante: por ahora, solo con las de día.
            </p>
          ) : (
          <div className="flex flex-col pt-1">
            <SelectorColor etiqueta="Color principal" valor={colores.ink} disabled={aplicando} alElegir={(v) => cambiar({ principal: v }, "personalizar")} />
            <SelectorColor etiqueta="Color del fondo" valor={colores.paper} disabled={aplicando} alElegir={(v) => cambiar({ fondo: v }, "personalizar")} />
            <p className="text-xs pt-1" data-aviso-legible style={{ color: C.charcoal, opacity: ajustes.principal || ajustes.fondo ? 1 : OP.secundario }}>
              {ajustes.principal
                ? "El color principal se ha oscurecido un poco para que se lea bien."
                : ajustes.fondo
                  ? "El fondo se ha aclarado un poco para que se lea bien. Para un fondo oscuro, elige una paleta de noche."
                  : "El principal es el de títulos, botones y menús. La app cuida sola que todo se siga leyendo."}
            </p>
          </div>
          )}
        </SeccionPlegable>

        <SeccionPlegable icono={IconoImagen} titulo="Fondo" resumen={NOMBRE_FONDO[apariencia.tipoFondo]} abierta={abierta === "fondo"} onAlternar={() => alternar("fondo")}>
          <div className="grid grid-cols-3 gap-2 pt-1">
            {["papel", "liso"].map((tipo) => {
              const elegida = apariencia.tipoFondo === tipo;
              return (
                <Boton key={tipo} aria-pressed={elegida} disabled={aplicando} onClick={() => cambiar({ tipoFondo: tipo }, "fondo")} style={casilla(elegida)}>
                  <span aria-hidden style={{ ...muestra, height: 44, background: colores.paper, backgroundImage: tipo === "papel" ? RENGLONES : "none" }} />
                  {NOMBRE_FONDO[tipo]}
                </Boton>
              );
            })}
            {urlImagen ? (
              <Boton aria-pressed={apariencia.tipoFondo === "imagen"} disabled={aplicando} onClick={() => cambiar({ tipoFondo: "imagen" }, "fondo")} style={casilla(apariencia.tipoFondo === "imagen")}>
                <span aria-hidden style={{ ...muestra, height: 44, background: fondoConImagen(urlImagen) }} />
                Tu imagen
              </Boton>
            ) : (
              <Boton disabled={aplicando} onClick={abrirSelectorImagen} style={casilla(false)} titulo="Elegir una foto de este dispositivo">
                <span aria-hidden className="flex items-center justify-center" style={{ ...muestra, height: 44, border: `1px dashed ${C.gold}`, color: C.gold }}>
                  <ImagePlus size={18} />
                </span>
                Tu imagen
              </Boton>
            )}
          </div>
          {urlImagen && (
            <div className="flex justify-end zurdo:justify-start pt-2">
              <Boton tamano="pequeno" icono={ImagePlus} disabled={aplicando} onClick={abrirSelectorImagen}>
                Elegir otra imagen
              </Boton>
            </div>
          )}
        </SeccionPlegable>

        {aviso?.aviso && (
          <LineaAviso tipo="error" className="text-xs">
            {aviso.aviso}
          </LineaAviso>
        )}

        {!esDeSiempre(apariencia) && (
          <div className="flex justify-end zurdo:justify-start">
            <Boton icono={RotateCcw} disabled={aplicando} onClick={() => cambiar({ ...APARIENCIA_DE_SIEMPRE }, "colores")}>
              Volver a la de siempre
            </Boton>
          </div>
        )}
      </div>
    </ModalFlotante>
  );
}
