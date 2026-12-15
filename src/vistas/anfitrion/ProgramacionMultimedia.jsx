// Multimedia → «Programación» (v125, paso 1 de la reforma «el mando marca
// el tiempo real»; lib/programacion.js). Sustituye a «Ordenar botones»
// (v120) y, como él, solo la ve el anfitrión.
//
// Cuatro grupos (él: «1 · Acreditación», «2 · Cóctel»…; «Programación», lo
// programado frente al Piloto automático):
// - Pantalla principal: una para toda la noche, la que suena (v125.2, él).
// - Tiempos: los pasos del Cronograma, en su orden. Se nombran y se añaden
//   allí, no aquí: una sola lista (norma 1.2.7).
// - Sorpresas: los vídeos sueltos; se añaden, renombran, ordenan y quitan.
// - Piloto automático: el Logo, uno para todas las pantallas.
// - Cortinilla (v125.9): la que suena al pasar de un tiempo al siguiente, y
//   cuánto destaca sobre la música.
// Cada fila, plegada, dice en una línea qué se ve, dónde y qué suena.
// Abierta (una sola a la vez), PRIMERO LA PANTALLA (v125.2, él; boceto 3):
// sus números en fila y, pegado debajo del elegido, su recuadro en color
// invertido de la Apariencia (invertido(P), lib/temasMusica.js) con «Se ve»
// y, en la principal, «Se oye». En el ordenador, además, sus archivos: los
// carga y los quita PanelVideo, que los guarda en ESE ordenador
// (lib/almacenPistas.js), avisa a la pantalla y enseña la lista entera
// («Archivos de este ordenador», v125.8).
//
// Este paso solo programa: el mando sigue como estaba hasta el siguiente.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Upload, ChevronDown, ArrowUp, ArrowDown, GripVertical, Pencil, Plus, Check, X, Volume1, VolumeX, Play } from "lucide-react";
import { BotonQuitar, TAMANO_BOTON_QUITAR } from "../../components/PreguntaSeguridad";
import { MAX_TITULO_BOTON, botonesVideo, faltaSqlBotonesVideo, renombrarBoton, quitarBoton } from "../../lib/botonesVideo";
import { NUMEROS_PANTALLA } from "../../lib/pantallas";
import { invertido, CON_SONIDO, SIN_SONIDO, SIN_SONIDO_VIVO, ALTAVOZ_VIVO, LETRA_SOBRE_ROJO, LETRA_CLARA_SOBRE_OSCURO } from "../../lib/temasMusica";
import {
  IMAGEN_VIDEO,
  AUDIO_VIDEO,
  audiosPosibles,
  CLAVE_CORTINILLA,
  tiemposDe,
  sorpresasDe,
  pilotoDe,
  pantallaPrincipalDe,
  faltaSqlPrincipal,
  cambiarTiempo,
  cambiarBoton,
  cambiarPrincipal,
  moverSorpresa,
  ordenarSorpresas,
  anadirSorpresa,
  imagenesPosibles,
  textoImagen,
  suenaEn,
  pideMezcla,
  resumen,
} from "../../lib/programacion";
import { useOrdenArrastrable } from "../../lib/useOrdenArrastrable";
import { realceDe, cambiarRealce } from "../../lib/volumen";
import { useGuardarAlCerrar } from "../../lib/useGuardarAlCerrar";

export const TEXTO_SIN_SQL_BOTONES = "Falta subir el SQL de la versión 120: hasta entonces, los cambios de las sorpresas no se guardan.";
export const TEXTO_SIN_SQL_PRINCIPAL = "Falta subir el SQL de la versión 125.2: hasta entonces, la principal es la 1 y no se puede cambiar.";
// La columna de los rótulos («Nombre», «Se oye»…): la misma en todas las
// líneas, para que las opciones empiecen a la misma altura. Dentro del
// recuadro, más estrecha: ahí van cuatro opciones en una línea (norma 1.2.6).
const ANCHO_ROTULO = 76;
const ANCHO_ROTULO_RECUADRO = 58;
const RELLENO = 10;
const RELLENO_COMPACTO = 6;

// Los botones de una línea (norma 1.2.4, su captura: «hay una norma que
// impide botones desiguales»): todos iguales, llenando la línea. Si el
// rótulo más largo no cabe en su hueco, TODOS pasan a su forma corta
// (`corto`: «Marc.»); en el ordenador, enteros. Se mide con lo que de
// verdad ocupa cada rótulo, no con el tipo de dispositivo.
const HUECO_OPCIONES = 4;
function OpcionesIguales({ posibles, tamano, relleno, pintar }) {
  const caja = useRef(null);
  const medidas = useRef(null);
  const [cortos, setCortos] = useState(false);
  useLayoutEffect(() => {
    const el = caja.current;
    const Vigia = el?.ownerDocument?.defaultView?.ResizeObserver;
    if (!el || !Vigia) return undefined;
    const medir = () => {
      const columna = (el.clientWidth - HUECO_OPCIONES * (posibles.length - 1)) / posibles.length;
      const mas = Math.max(0, ...[...medidas.current.children].map((n) => n.offsetWidth));
      setCortos(columna > 0 && mas + relleno * 2 + 2 > columna);
    };
    const vigia = new Vigia(medir);
    vigia.observe(el);
    medir();
    return () => vigia.disconnect();
  }, [posibles, relleno]);
  return (
    <div ref={caja} className="flex-1 min-w-0 relative" style={{ display: "grid", gridTemplateColumns: `repeat(${posibles.length}, minmax(0, 1fr))`, gap: HUECO_OPCIONES }}>
      {posibles.map((o) => pintar(o, cortos && o.corto ? o.corto : o.texto))}
      <div ref={medidas} aria-hidden className="absolute" style={{ visibility: "hidden", height: 0, overflow: "hidden", whiteSpace: "nowrap", pointerEvents: "none" }}>
        {posibles.map((o) => (
          <span key={o.clave} style={{ display: "inline-block", fontSize: tamano, fontWeight: 600 }}>
            {o.texto}
          </span>
        ))}
      </div>
    </div>
  );
}

// El nombre de una sorpresa o del Logo: se guarda al salir del campo o con
// Intro, y también al cerrar (trampa 2.4); Esc lo deja como estaba.
// `onRenombrar` dice si se guardó (si no, vuelve el de antes).
function CampoNombre({ pieza, onRenombrar, P, hueco, M }) {
  const [texto, setTexto] = useState(pieza.titulo);
  const guardarSiCambio = () => {
    if (texto.trim() === pieza.titulo) return;
    if (!onRenombrar(texto)) setTexto(pieza.titulo);
  };
  useGuardarAlCerrar(guardarSiCambio);
  return (
    <label className="flex-1 min-w-0 flex items-center gap-2 px-3" style={{ ...hueco, minHeight: 40, borderRadius: 10, cursor: "text" }}>
      <Pencil size={14} aria-hidden style={{ color: P.tenue, flexShrink: 0 }} />
      <input
        data-nombre-boton={pieza.clave}
        value={texto}
        maxLength={MAX_TITULO_BOTON}
        onChange={(e) => setTexto(e.target.value)}
        onBlur={guardarSiCambio}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") setTexto(pieza.titulo);
        }}
        aria-label={`Nombre de «${pieza.titulo}»`}
        className="flex-1 min-w-0 bg-transparent outline-none"
        // 16 como mínimo: con menos, el iPhone amplía la página al escribir.
        style={{ color: P.texto, fontSize: Math.max(16, M.texto), fontWeight: 600 }}
      />
    </label>
  );
}

export function ProgramacionMultimedia({
  evento,
  persistEvento,
  P,
  tecla,
  tarjeta,
  hueco,
  etiqueta,
  M,
  SUAVE,
  esTactil,
  // Los vídeos y las pistas guardados en este ordenador ({ clave: nombre })
  // y cómo se cargan y se quitan: los de PanelVideo, que avisan a la
  // pantalla.
  videos = {},
  cargarVideo = async () => {},
  quitarVideo = async () => {},
  pistas = {},
  cargarPista = async () => {},
  quitarPista = async () => {},
  // Hacer sonar la cortinilla en la principal (PanelVideo, v125.9).
  probarCortinilla = () => {},
  // Al quitar una sorpresa: su vídeo fuera de este ordenador y, si es la que
  // se ve, se acaba ya en todas las pantallas (PanelVideo).
  alQuitarSorpresa = async () => {},
  desplazable = null,
}) {
  const lista = botonesVideo(evento);
  const bloques = Array.isArray(evento?.cronogramaBloques) ? evento.cronogramaBloques : [];
  const principal = pantallaPrincipalDe(evento);
  const tiempos = tiemposDe(evento);
  const piloto = pilotoDe(evento);
  const sinSql = faltaSqlBotonesVideo(evento);
  const sinSqlPrincipal = faltaSqlPrincipal(evento);
  const inv = invertido(P);
  // El altavoz sobre las teclas del chasis: sobre las oscuras, el verde vivo.
  const altavoz = P.claro ? CON_SONIDO : ALTAVOZ_VIVO;
  const [abierta, setAbierta] = useState(null);
  // La pantalla cuyo recuadro se ve en la fila abierta; al abrir, la
  // principal (la que suena).
  const [pantallaVista, setPantallaVista] = useState(null);
  const [aviso, setAviso] = useState("");
  const abrir = (id) => {
    setAbierta(id);
    setPantallaVista(null);
  };
  const alternar = (id) => abrir(abierta === id ? null : id);

  const guardarTiempo = (indice, cambios) => {
    const r = cambiarTiempo(bloques, indice, cambios, principal);
    setAviso(r.aviso);
    if (r.bloques !== bloques) persistEvento({ ...evento, cronogramaBloques: r.bloques });
  };
  // Las sorpresas y el Logo van en evento.botonesVideo. Devuelve si se
  // guardó (el nombre vuelve al de antes si no).
  const guardarLista = (r) => {
    if (sinSql) {
      setAviso(TEXTO_SIN_SQL_BOTONES);
      return false;
    }
    setAviso(r.aviso || "");
    if (r.lista === lista) return !r.aviso;
    persistEvento({ ...evento, botonesVideo: r.lista });
    return true;
  };
  const guardarBoton = (clave, cambios) => guardarLista(cambiarBoton(lista, clave, cambios, principal));
  const quitarSorpresa = async (clave) => {
    if (!guardarLista(quitarBoton(lista, clave))) return;
    abrir(null);
    await alQuitarSorpresa(clave);
  };
  const elegirPrincipal = (n) => {
    if (sinSqlPrincipal) {
      setAviso(TEXTO_SIN_SQL_PRINCIPAL);
      return;
    }
    const r = cambiarPrincipal(evento, n);
    setAviso(r.aviso);
    if (r.cambios) persistEvento({ ...evento, ...r.cambios });
  };

  // Cuánto destaca la cortinilla: se guarda en el evento y suena al momento,
  // que esto se ajusta de oído.
  const realce = realceDe(evento);
  const moverRealce = (pasos) => {
    const nuevo = cambiarRealce(realce, pasos);
    if (nuevo === realce) return;
    persistEvento({ ...evento, cortinillaRealce: nuevo });
    probarCortinilla(nuevo, { avisar: false });
  };

  // El arrastre de las sorpresas (lib/useOrdenArrastrable.js, el de «Mover
  // paneles»): mientras dura, el orden nuevo solo se ve; al soltar, se
  // guarda una vez.
  const [ordenArrastre, setOrdenArrastre] = useState(null);
  const mover = useOrdenArrastrable({ alCambiar: setOrdenArrastre, desplazable });
  const listaVista = ordenArrastre ? ordenarSorpresas(lista, ordenArrastre).lista : lista;
  const sorpresas = sorpresasDe({ ...evento, botonesVideo: listaVista });
  useEffect(() => {
    if (mover.arrastrando || !ordenArrastre) return;
    setOrdenArrastre(null);
    guardarLista(ordenarSorpresas(lista, ordenArrastre));
  });

  // ---------- Las piezas de cada línea ----------

  // Sobre el chasis (NORMAL) o dentro del recuadro invertido (INVERTIDA):
  // los mismos pasos, sus colores y su medida.
  // Lo no elegido, sobre tecla oscura, en letra clara (él: «no se aclaran
  // las letras si el fondo es oscuro»).
  const NORMAL = { texto: P.texto, tenue: P.tenue, tecla, letraTecla: (a) => (a ? P.texto : P.claro ? P.tenue : LETRA_CLARA_SOBRE_OSCURO), ancho: ANCHO_ROTULO, compacta: false };
  const INVERTIDA = { texto: inv.letra, tenue: inv.tenue, tecla: inv.tecla, letraTecla: inv.letraTecla, ancho: ANCHO_ROTULO_RECUADRO, compacta: true };

  const linea = (rotulo, contenido, pal = NORMAL) => (
    <div className="flex items-center gap-2">
      <span style={{ ...etiqueta, color: pal.tenue, width: pal.ancho, flexShrink: 0 }}>{rotulo}</span>
      {contenido}
    </div>
  );

  const opcion = (dato, texto, activa, onClick, pal = NORMAL, apagada = false) => (
    <button
      key={dato}
      data-opcion={dato}
      onClick={onClick}
      aria-pressed={activa}
      className="w-full min-w-0 flex items-center justify-center"
      style={{
        minHeight: 38,
        padding: `0 ${pal.compacta ? RELLENO_COMPACTO : RELLENO}px`,
        borderRadius: 10,
        transition: SUAVE,
        ...pal.tecla(activa),
        color: pal.letraTecla(activa),
        opacity: apagada ? 0.35 : 1,
        fontWeight: 600,
        fontSize: pal.compacta ? M.texto - 1 : M.texto,
        whiteSpace: "nowrap",
      }}
    >
      <span className="truncate">{texto}</span>
    </button>
  );
  const opciones = (grupo, posibles, actual, alElegir, pal = NORMAL, apagada = () => false) => (
    <OpcionesIguales
      posibles={posibles}
      tamano={pal.compacta ? M.texto - 1 : M.texto}
      relleno={pal.compacta ? RELLENO_COMPACTO : RELLENO}
      pintar={(o, texto) => opcion(`${grupo}-${o.clave}`, texto, actual === o.clave, () => alElegir(o.clave), pal, apagada(o.clave))}
    />
  );

  // Un archivo de este ordenador: la papelera delante, lejos del pulgar
  // (v117, su boceto 2), y fuera de la etiqueta: tocarla no abre el selector.
  const archivo = ({ tipo, pieza, nombre, accept, onElegir, onQuitar, pal }) =>
    linea(
      "Archivo",
      <div className="flex-1 min-w-0 flex items-center gap-2">
        <span className="flex items-center justify-center" style={{ width: TAMANO_BOTON_QUITAR, flexShrink: 0 }}>
          {nombre && (
            <BotonQuitar
              borrar
              data-quitar-archivo={`${tipo}-${pieza.clave}`}
              titulo={`Eliminar ${tipo === "video" ? "el vídeo" : "el audio"} de «${pieza.rotulo}» de este ordenador`}
              pregunta={{
                titulo: `¿Eliminar ${tipo === "video" ? "el vídeo" : "el audio"} de «${pieza.rotulo}» de este ordenador?`,
                texto: "Se borra la copia guardada en Multimedia. El archivo de tu Mac no se toca: se puede volver a elegir.",
                rotulo: "Sí, eliminar",
              }}
              onClick={onQuitar}
            />
          )}
        </span>
        <label className="flex-1 min-w-0 flex items-center gap-2" style={{ fontSize: M.texto, cursor: "pointer" }}>
          <span data-archivo={`${tipo}-${pieza.clave}`} className="truncate flex-1" style={{ color: nombre ? pal.texto : pal.tenue }}>
            {nombre || "Sin cargar"}
          </span>
          <span className="flex items-center gap-1 px-3 py-1.5" style={{ borderRadius: 10, ...pal.tecla(false), color: pal.texto, flexShrink: 0 }}>
            <Upload size={14} /> Elegir
          </span>
          <input type="file" accept={accept} className="hidden" onChange={(e) => onElegir(e.target.files?.[0])} />
        </label>
      </div>,
      pal
    );

  // Cada archivo, justo debajo de lo que lo pide (v125.1, él): el vídeo bajo
  // «Se ve» y la pista bajo «Se oye». En el móvil no se cargan: una nota al
  // pie lo dice.
  const archivoVideo = (pieza, pal = NORMAL) =>
    !esTactil &&
    archivo({
      tipo: "video",
      pieza,
      nombre: videos[pieza.clave],
      accept: "video/*",
      onElegir: (a) => cargarVideo(pieza.clave, a),
      onQuitar: () => quitarVideo(pieza.clave),
      pal,
    });
  const archivoAudio = (pieza, pal = NORMAL) => !esTactil && pideMezcla(pieza) && archivoPista(pieza, pal);
  const archivoPista = (pieza, pal = NORMAL) =>
    archivo({
      tipo: "audio",
      pieza,
      nombre: pistas[pieza.clave],
      accept: "audio/*",
      onElegir: (a) => cargarPista(pieza.clave, a),
      onQuitar: () => quitarPista(pieza.clave),
      pal,
    });
  const notaArchivos = (pide, pal = NORMAL) =>
    esTactil &&
    pide && (
      <p className="px-1" style={{ fontSize: M.texto - 1, color: pal.tenue }}>
        Los archivos se cargan en el ordenador, en Multimedia.
      </p>
    );

  // ---------- Primero la pantalla (v125.2, boceto 3) ----------

  // Las pestañas, en fila (su boceto): «Pantalla 1… 4» y, tras una raya, lo
  // que se ve en ella (en el ordenador, el nombre del vídeo si está
  // cargado); el altavoz, en la que suena. La elegida, invertida y pegada a
  // su recuadro.
  const teclasPantalla = (pieza, vista) => (
    <div className="flex items-end gap-1.5">
      {NUMEROS_PANTALLA.map((n) => {
        const elegida = n === vista;
        const suena = suenaEn(pieza, n);
        const archivoVisto = pieza.imagenes[n] === IMAGEN_VIDEO ? videos[pieza.clave] : "";
        const debajo = archivoVisto || textoImagen(pieza, n);
        return (
          <button
            key={n}
            data-pantalla-pieza={`${pieza.clave}-${n}`}
            onClick={() => setPantallaVista(n)}
            aria-pressed={elegida}
            aria-label={`Pantalla ${n}: ${debajo}${suena ? ", con sonido" : ""}`}
            className="flex-1 min-w-0 flex flex-col items-center justify-center px-1.5"
            style={
              elegida
                ? { height: 68, borderRadius: "12px 12px 0 0", background: inv.fondo, color: inv.letra, border: `1px solid ${inv.fondo}`, transition: SUAVE }
                : { height: 58, borderRadius: 10, ...tecla(false), color: P.texto, transition: SUAVE }
            }
          >
            <span className="flex items-baseline gap-[3px] whitespace-nowrap" style={{ lineHeight: 1 }}>
              <span style={{ fontSize: M.etiqueta + 0.5, fontWeight: 600 }}>Pantalla</span>{" "}
              <span style={{ fontSize: M.texto + 3, fontWeight: 700 }}>{n}</span>
              {suena && <Volume1 size={11} strokeWidth={2.8} aria-hidden style={{ alignSelf: "center", color: elegida ? (P.claro ? ALTAVOZ_VIVO : CON_SONIDO) : altavoz }} />}
            </span>
            <span aria-hidden className="block" style={{ width: "78%", height: 1, margin: "5px 0 4px", background: elegida ? inv.oro : P.linea || P.tenue, opacity: elegida ? 0.55 : 1 }} />
            <span data-se-ve-pantalla className="truncate max-w-full" style={{ fontSize: M.etiqueta, fontWeight: 600, color: elegida ? inv.oro : NORMAL.letraTecla(false) }}>
              {debajo}
            </span>
          </button>
        );
      })}
    </div>
  );

  // El recuadro de la pantalla elegida: su nombre, si suena (verde con ✓ o
  // rojo con ✕, él), «Se ve» y, solo en la principal, «Se oye»: las demás no
  // suenan.
  const recuadro = (pieza, n, guardar) => {
    const esPrincipal = n === pieza.principal;
    const suena = suenaEn(pieza, n);
    const primera = n === NUMEROS_PANTALLA[0];
    const ultima = n === NUMEROS_PANTALLA.at(-1);
    return (
      <div
        data-recuadro-pantalla={n}
        className="flex flex-col gap-2.5 px-2.5 py-3"
        style={{ background: inv.fondo, color: inv.letra, borderRadius: `${primera ? 0 : 14}px ${ultima ? 0 : 14}px 14px 14px`, boxShadow: "0 8px 18px rgba(20,15,5,0.3)" }}
      >
        <div className="flex items-center justify-between gap-2 px-0.5">
          <span className="flex items-baseline gap-1.5 min-w-0" style={{ fontSize: M.titulo, fontWeight: 700 }}>
            Pantalla {n}
            {esPrincipal && <span style={{ fontSize: M.texto - 1, fontWeight: 600, color: inv.oro }}>Principal</span>}
          </span>
          <span
            data-sonido-pantalla={suena ? "si" : "no"}
            className="flex items-center gap-1.5"
            style={{ height: 28, padding: "0 10px 0 4px", borderRadius: 999, background: suena ? CON_SONIDO : SIN_SONIDO, color: LETRA_SOBRE_ROJO, fontSize: M.texto - 1, fontWeight: 700, flexShrink: 0 }}
          >
            <span className="flex items-center justify-center" style={{ width: 20, height: 20, borderRadius: "50%", background: "rgba(255,255,255,0.22)" }}>
              {suena ? <Check size={12} strokeWidth={3.2} aria-hidden /> : <X size={12} strokeWidth={3.2} aria-hidden />}
            </span>
            {suena ? "Con sonido" : "Sin sonido"}
          </span>
        </div>
        {linea("Se ve", opciones(`imagen-${pieza.clave}-${n}`, imagenesPosibles(pieza), pieza.imagenes[n], (v) => guardar({ pantalla: n, imagen: v }), INVERTIDA), INVERTIDA)}
        {pieza.imagenes[n] === IMAGEN_VIDEO && archivoVideo(pieza, INVERTIDA)}
        {esPrincipal ? (
          <>
            {linea(
              "Se oye",
              opciones(`audio-${pieza.clave}`, audiosPosibles(pieza), pieza.audio, (v) => guardar({ audio: v }), INVERTIDA, (c) => c === AUDIO_VIDEO && pieza.imagenes[n] !== IMAGEN_VIDEO),
              INVERTIDA
            )}
            {archivoAudio(pieza, INVERTIDA)}
          </>
        ) : (
          <p data-suena-principal className="px-0.5" style={{ fontSize: M.texto - 1, color: inv.tenue }}>
            Suena la principal (la {pieza.principal}).
          </p>
        )}
        {notaArchivos(pieza.imagenes[n] === IMAGEN_VIDEO || (esPrincipal && pideMezcla(pieza)), INVERTIDA)}
      </div>
    );
  };

  const porPantalla = (pieza, guardar) => {
    const vista = pantallaVista ?? pieza.principal;
    return (
      <div data-por-pantalla className="flex flex-col pt-1">
        {teclasPantalla(pieza, vista)}
        {recuadro(pieza, vista, guardar)}
      </div>
    );
  };

  // ---------- Una fila: plegada, una línea; abierta, sus opciones ----------

  const fila = (pieza, contenido, { nodo, asa } = {}) => {
    const id = `${pieza.tipo}:${pieza.clave}`;
    const abiertaEsta = abierta === id;
    const cogida = mover.arrastrando === pieza.clave;
    return (
      <div
        key={id}
        ref={nodo}
        data-pieza={id}
        className="flex flex-col"
        style={{ borderRadius: 14, ...(cogida ? { background: P.panel, boxShadow: "0 18px 44px rgba(0,0,0,0.38)" } : {}) }}
      >
        <div className="flex items-center gap-1">
          {asa && (
            <span
              {...asa}
              data-asa-pieza={pieza.clave}
              className="flex items-center justify-center"
              style={{ width: 26, alignSelf: "stretch", flexShrink: 0, color: P.oro, cursor: cogida ? "grabbing" : "grab", touchAction: "none", userSelect: "none", WebkitUserSelect: "none" }}
              title="Arrastra para moverla"
            >
              <GripVertical size={18} />
            </span>
          )}
          <button
            data-abrir-pieza={id}
            onClick={() => alternar(id)}
            aria-expanded={abiertaEsta}
            className="flex-1 min-w-0 flex items-center gap-2 px-3"
            style={{ minHeight: 44, borderRadius: 12, ...tecla(abiertaEsta), color: P.texto, transition: SUAVE }}
          >
            <span className="truncate" style={{ fontWeight: 600, fontSize: M.texto, maxWidth: "52%" }}>
              {pieza.rotulo}
            </span>
            <span data-resumen-pieza className="flex-1 min-w-0 truncate text-right" style={{ color: P.tenue, fontSize: M.texto - 1 }}>
              {resumen(pieza)}
            </span>
            <ChevronDown size={16} aria-hidden style={{ color: P.tenue, flexShrink: 0, transform: abiertaEsta ? "rotate(180deg)" : "none", transition: SUAVE }} />
          </button>
        </div>
        {abiertaEsta && (
          <div data-pieza-abierta={id} className="flex flex-col gap-2 pt-2.5 pb-3" style={{ paddingLeft: asa ? 27 : 0 }}>
            {contenido}
          </div>
        )}
      </div>
    );
  };

  const flecha = (pieza, direccion, Icono, rotulo, tope) => (
    <button
      data-mover-sorpresa={`${pieza.clave}${direccion < 0 ? "-antes" : "-despues"}`}
      onClick={() => guardarLista(moverSorpresa(lista, pieza.clave, direccion))}
      disabled={tope}
      className="flex items-center justify-center"
      style={{ width: 38, height: 38, borderRadius: 10, ...tecla(false), color: P.texto, opacity: tope ? 0.35 : 1, flexShrink: 0 }}
      title={rotulo}
      aria-label={`${pieza.rotulo}: ${rotulo.toLowerCase()}`}
    >
      <Icono size={15} />
    </button>
  );

  const grupo = (clave, titulo, contenido) => (
    <div data-grupo-programacion={clave} className="flex flex-col gap-1.5 px-3 py-3" style={tarjeta}>
      <span className="px-1 pb-1" style={etiqueta}>
        {titulo}
      </span>
      {contenido}
    </div>
  );

  return (
    <div data-programacion className="flex flex-col gap-3">
      {grupo(
        "principal",
        "Pantalla principal",
        <>
          <div className="flex gap-1.5">
            {NUMEROS_PANTALLA.map((n) => (
              <button
                key={n}
                data-principal={n}
                onClick={() => elegirPrincipal(n)}
                aria-pressed={n === principal}
                aria-label={`Pantalla ${n}${n === principal ? ", la principal, con sonido" : ", sin sonido"}`}
                className="flex-1 flex items-center justify-center gap-1.5"
                // La principal, distinta del resto (él): invertida como la
                // pestaña elegida, con el altavoz verde; las demás, tachado
                // en rojo.
                style={
                  n === principal
                    ? { height: 44, borderRadius: 12, background: inv.fondo, color: inv.letra, border: `1px solid ${inv.fondo}`, boxShadow: "0 6px 14px rgba(20,15,5,0.3)", fontSize: M.texto + 3, fontWeight: 700, transition: SUAVE }
                    : { height: 44, borderRadius: 12, ...tecla(false), color: NORMAL.letraTecla(false), fontSize: M.texto + 3, fontWeight: 700, transition: SUAVE }
                }
              >
                {n}
                {n === principal ? (
                  <Volume1 data-icono-sonido="si" size={16} strokeWidth={2.6} aria-hidden style={{ color: P.claro ? ALTAVOZ_VIVO : CON_SONIDO }} />
                ) : (
                  <VolumeX data-icono-sonido="no" size={16} strokeWidth={2.6} aria-hidden style={{ color: P.claro ? SIN_SONIDO : SIN_SONIDO_VIVO }} />
                )}
              </button>
            ))}
          </div>
          <p className="px-1 pt-1" style={{ fontSize: M.texto - 1, color: P.tenue }}>
            Una para toda la noche: el ordenador más potente, el único que suena.
          </p>
          {sinSqlPrincipal && (
            <p data-falta-sql-principal className="px-1" style={{ fontSize: M.texto - 1, color: P.oro }}>
              {TEXTO_SIN_SQL_PRINCIPAL}
            </p>
          )}
        </>
      )}
      {grupo(
        "tiempos",
        "Tiempos",
        tiempos.length === 0 ? (
          <p className="px-1" style={{ fontSize: M.texto, color: P.tenue }}>
            El Cronograma aún no tiene pasos: cada uno será un tiempo.
          </p>
        ) : (
          <>
            {tiempos.map((t) => fila(t, porPantalla(t, (c) => guardarTiempo(t.indice, c))))}
            <p className="px-1 pt-1" style={{ fontSize: M.texto - 1, color: P.tenue }}>
              «DJ»: la imagen sigue y la app no suena; la música la pone él.
            </p>
          </>
        )
      )}
      {grupo(
        "cortinilla",
        "Cortinilla",
        <>
          {!esTactil && archivoPista({ clave: CLAVE_CORTINILLA, rotulo: "Cortinilla" })}
          {linea(
            "Destaca",
            <div className="flex items-center gap-1.5">
              {[-1, 1].map((paso) => (
                <button
                  key={paso}
                  data-realce={paso}
                  onClick={() => moverRealce(paso)}
                  disabled={cambiarRealce(realce, paso) === realce}
                  aria-label={paso < 0 ? "Que destaque menos" : "Que destaque más"}
                  className="flex items-center justify-center"
                  style={{ width: 44, height: 38, borderRadius: 10, ...tecla(false), color: P.texto, fontSize: M.texto + 5, fontWeight: 600, lineHeight: 1, order: paso < 0 ? 0 : 2, opacity: cambiarRealce(realce, paso) === realce ? 0.35 : 1 }}
                >
                  {paso < 0 ? "−" : "+"}
                </button>
              ))}
              <span data-realce-puesto className="flex items-center justify-center" style={{ ...hueco, width: 52, height: 38, borderRadius: 10, color: P.texto, fontSize: M.texto, fontWeight: 600, order: 1 }}>
                {realce > 0 ? `+${realce}` : realce}
              </span>
              <button
                data-probar-cortinilla
                onClick={() => probarCortinilla(realce)}
                className="flex items-center justify-center gap-1.5 px-3"
                style={{ height: 38, borderRadius: 10, ...tecla(false), color: P.texto, fontSize: M.texto, fontWeight: 600, order: 3 }}
              >
                <Play size={13} fill="currentColor" aria-hidden /> Probar
              </button>
            </div>
          )}
          <p className="px-1 pt-1" style={{ fontSize: M.texto - 1, color: P.tenue }}>
            Suena en la principal al pasar al tiempo siguiente. Si el tiempo es del DJ, no.{esTactil ? " El archivo se carga en el ordenador." : ""}
          </p>
        </>
      )}
      {grupo(
        "sorpresas",
        "Sorpresas",
        <>
          {sorpresas.map((s, i) =>
            fila(
              s,
              <>
                {linea("Nombre", <CampoNombre key={s.titulo} pieza={s} onRenombrar={(titulo) => guardarLista(renombrarBoton(lista, s.clave, titulo))} P={P} hueco={hueco} M={M} />)}
                {porPantalla(s, (c) => guardarBoton(s.clave, c))}
                {/* Quitarla, lejos del pulgar; moverla, de su lado. */}
                <div className="flex items-center justify-between gap-2 zurdo:flex-row-reverse pt-1">
                  <BotonQuitar
                    borrar
                    data-quitar-sorpresa={s.clave}
                    titulo={`Eliminar la sorpresa «${s.titulo}»`}
                    pregunta={{
                      titulo: `¿Eliminar la sorpresa «${s.titulo}»?`,
                      texto: esTactil
                        ? "Desaparece del mando en todos los dispositivos. El archivo del vídeo no se toca."
                        : "Desaparece del mando en todos los dispositivos y su vídeo se borra de este ordenador. El archivo de tu Mac no se toca.",
                      rotulo: "Sí, eliminar",
                    }}
                    onClick={() => quitarSorpresa(s.clave)}
                  />
                  <div className="flex items-center gap-2 zurdo:flex-row-reverse">
                    {flecha(s, -1, ArrowUp, "Moverla antes", i === 0)}
                    {flecha(s, 1, ArrowDown, "Moverla después", i === sorpresas.length - 1)}
                  </div>
                </div>
              </>,
              { nodo: mover.nodo(s.clave), asa: mover.asa(s.clave) }
            )
          )}
          <button
            data-anadir-sorpresa
            onClick={() => {
              const r = anadirSorpresa(lista);
              if (guardarLista(r)) abrir(`sorpresa:${r.clave}`);
            }}
            className="w-full flex items-center justify-center gap-2 mt-1"
            style={{ minHeight: 44, borderRadius: 12, ...tecla(false), color: P.texto, fontWeight: 600, fontSize: M.texto }}
          >
            <Plus size={16} /> Añadir sorpresa
          </button>
        </>
      )}
      {grupo(
        "piloto",
        "Piloto automático",
        <>
          {fila(
            piloto,
            <>
              {linea("Nombre", <CampoNombre key={piloto.titulo} pieza={piloto} onRenombrar={(titulo) => guardarLista(renombrarBoton(lista, piloto.clave, titulo))} P={P} hueco={hueco} M={M} />)}
              {archivoVideo(piloto)}
              {linea("Se oye", opciones("audio-piloto", audiosPosibles(piloto), piloto.audio, (v) => guardarBoton(piloto.clave, { audio: v })))}
              {archivoAudio(piloto)}
              {notaArchivos(true)}
            </>
          )}
          <p className="px-1 pt-1" style={{ fontSize: M.texto - 1, color: P.tenue }}>
            Uno para todas las pantallas: toma el control si lo programado no sale o nadie da una orden. Suena en la principal.
          </p>
        </>
      )}
      {(aviso || sinSql) && (
        <p data-aviso-programacion className="px-1" style={{ fontSize: M.texto, color: P.oro }}>
          {aviso || TEXTO_SIN_SQL_BOTONES}
        </p>
      )}
    </div>
  );
}
