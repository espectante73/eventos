// Multimedia → «Programación» (v125, paso 1 de la reforma «el mando marca
// el tiempo real»; lib/programacion.js). Sustituye a «Ordenar botones»
// (v120) y, como él, solo la ve el anfitrión.
//
// Tres grupos (él: «1 · Acreditación», «2 · Cóctel»…; «Programación», lo
// programado frente al Piloto automático):
// - Tiempos: los pasos del Cronograma, en su orden. Se nombran y se añaden
//   allí, no aquí: una sola lista (norma 1.2.7).
// - Sorpresas: los vídeos sueltos; se añaden, renombran, ordenan y quitan.
// - Piloto automático: el Logo, uno para todas las pantallas.
// Cada fila, plegada, dice en una línea qué se ve, dónde y qué suena; abierta
// (una sola a la vez), sus opciones, una línea cada una. En el ordenador,
// además, sus archivos: se guardan en ESE ordenador (lib/almacenPistas.js),
// el vídeo con PanelVideo (avisa a la pantalla) y el audio aquí.
//
// Este paso solo programa: el mando sigue como estaba hasta el siguiente.
import { useEffect, useState } from "react";
import { Upload, ChevronDown, ArrowUp, ArrowDown, GripVertical, Pencil, Plus } from "lucide-react";
import { BotonQuitar, TAMANO_BOTON_QUITAR } from "../../components/PreguntaSeguridad";
import { guardarPista, borrarPista, leerTodasLasPistas } from "../../lib/almacenPistas";
import { MAX_TITULO_BOTON, botonesVideo, faltaSqlBotonesVideo, renombrarBoton, quitarBoton } from "../../lib/botonesVideo";
import { NUMEROS_PANTALLA } from "../../lib/pantallas";
import {
  IMAGENES,
  AUDIOS,
  AUDIOS_PILOTO,
  tiemposDe,
  sorpresasDe,
  pilotoDe,
  cambiarTiempo,
  cambiarBoton,
  moverSorpresa,
  ordenarSorpresas,
  anadirSorpresa,
  pideVideo,
  pideMezcla,
  resumen,
} from "../../lib/programacion";
import { useOrdenArrastrable } from "../../lib/useOrdenArrastrable";
import { useGuardarAlCerrar } from "../../lib/useGuardarAlCerrar";

export const TEXTO_SIN_SQL_BOTONES = "Falta subir el SQL de la versión 120: hasta entonces, los cambios de las sorpresas no se guardan.";
// La columna de los rótulos («Imagen», «Pantallas», «Audio»): la misma en
// todas las líneas, para que las opciones empiecen a la misma altura.
const ANCHO_ROTULO = 76;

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
  preguntar,
  // Los vídeos guardados en este ordenador ({ clave: nombre }) y cómo se
  // cargan y se quitan: los de PanelVideo, que avisan a la pantalla.
  videos = {},
  cargarVideo = async () => {},
  quitarVideo = async () => {},
  // Al quitar una sorpresa: su vídeo fuera de este ordenador y, si es la que
  // se ve, las pantallas al Logo (PanelVideo).
  alQuitarSorpresa = async () => {},
  desplazable = null,
}) {
  const lista = botonesVideo(evento);
  const bloques = Array.isArray(evento?.cronogramaBloques) ? evento.cronogramaBloques : [];
  const tiempos = tiemposDe(evento);
  const piloto = pilotoDe(evento);
  const sinSql = faltaSqlBotonesVideo(evento);
  const [abierta, setAbierta] = useState(null);
  const [aviso, setAviso] = useState("");
  const alternar = (id) => setAbierta((a) => (a === id ? null : id));

  // Los audios sueltos («Solo audio») guardados en ESTE ordenador.
  const [mezclas, setMezclas] = useState({});
  const leerMezclas = () =>
    leerTodasLasPistas()
      .then((t) => setMezclas(Object.fromEntries(Object.entries(t).map(([c, v]) => [c, v.nombre]))))
      .catch(() => setMezclas({}));
  useEffect(() => {
    if (!esTactil) leerMezclas();
  }, [esTactil]);

  const guardarTiempo = (indice, cambios) => {
    const r = cambiarTiempo(bloques, indice, cambios);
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
  const guardarBoton = (clave, cambios) => guardarLista(cambiarBoton(lista, clave, cambios));
  const quitarSorpresa = async (clave) => {
    if (!guardarLista(quitarBoton(lista, clave))) return;
    setAbierta(null);
    await alQuitarSorpresa(clave);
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

  const cargarMezcla = async (clave, archivo) => {
    if (!archivo) return;
    try {
      await guardarPista(clave, archivo);
      await leerMezclas();
    } catch (error) {
      preguntar({ titulo: "No se pudo guardar el audio", texto: "Puede que el navegador no tenga sitio para un archivo tan grande.", detalle: error?.message, soloAviso: true });
    }
  };
  const quitarMezcla = async (clave) => {
    try {
      await borrarPista(clave);
      await leerMezclas();
    } catch (error) {
      preguntar({ titulo: "No se pudo eliminar el audio", texto: "Vuelve a probar.", detalle: error?.message, soloAviso: true });
    }
  };

  // ---------- Las piezas de cada línea ----------

  const linea = (rotulo, contenido) => (
    <div className="flex items-center gap-2">
      <span style={{ ...etiqueta, width: ANCHO_ROTULO, flexShrink: 0 }}>{rotulo}</span>
      {contenido}
    </div>
  );

  const opcion = (dato, texto, activa, onClick) => (
    <button
      key={dato}
      data-opcion={dato}
      onClick={onClick}
      aria-pressed={activa}
      className="flex items-center justify-center"
      style={{
        minHeight: 38,
        minWidth: 38,
        padding: "0 10px",
        borderRadius: 10,
        transition: SUAVE,
        ...tecla(activa),
        color: activa ? P.texto : P.tenue,
        fontWeight: 600,
        fontSize: M.texto,
        whiteSpace: "nowrap",
      }}
    >
      {texto}
    </button>
  );
  const opciones = (grupo, posibles, actual, alElegir) => (
    <div className="flex gap-1.5 min-w-0">
      {posibles.map((o) => opcion(`${grupo}-${o.clave}`, o.texto, actual === o.clave, () => alElegir(o.clave)))}
    </div>
  );
  // Las pantallas: se marcan y desmarcan; al menos una.
  const casillasPantallas = (pieza, alCambiar) => (
    <div className="flex gap-1.5 min-w-0">
      {NUMEROS_PANTALLA.map((n) => {
        const activa = pieza.pantallas.includes(n);
        return opcion(`pantalla-${pieza.clave}-${n}`, n, activa, () =>
          alCambiar({ pantallas: activa ? pieza.pantallas.filter((x) => x !== n) : [...pieza.pantallas, n] })
        );
      })}
    </div>
  );

  // Un archivo de este ordenador: la papelera delante, lejos del pulgar
  // (v117, su boceto 2), y fuera de la etiqueta: tocarla no abre el selector.
  const archivo = ({ tipo, rotulo, pieza, nombre, accept, onElegir, onQuitar }) =>
    linea(
      rotulo,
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
          <span data-archivo={`${tipo}-${pieza.clave}`} className="truncate flex-1" style={{ color: nombre ? P.texto : P.tenue }}>
            {nombre || "Sin cargar"}
          </span>
          <span className="flex items-center gap-1 px-3 py-1.5" style={{ borderRadius: 10, ...tecla(false), color: P.texto, flexShrink: 0 }}>
            <Upload size={14} /> Elegir
          </span>
          <input type="file" accept={accept} className="hidden" onChange={(e) => onElegir(e.target.files?.[0])} />
        </label>
      </div>
    );

  // Cada archivo, justo debajo de lo que lo pide (v125.1, él): «Archivo»
  // bajo la Imagen (o el Nombre) y bajo el Audio. En el móvil no se cargan:
  // una nota al pie lo dice.
  const archivoVideo = (pieza) =>
    !esTactil &&
    pideVideo(pieza) &&
    archivo({
      tipo: "video",
      rotulo: "Archivo",
      pieza,
      nombre: videos[pieza.clave],
      accept: "video/*",
      onElegir: (a) => cargarVideo(pieza.clave, a),
      onQuitar: () => quitarVideo(pieza.clave),
    });
  const archivoAudio = (pieza) =>
    !esTactil &&
    pideMezcla(pieza) &&
    archivo({
      tipo: "audio",
      rotulo: "Archivo",
      pieza,
      nombre: mezclas[pieza.clave],
      accept: "audio/*",
      onElegir: (a) => cargarMezcla(pieza.clave, a),
      onQuitar: () => quitarMezcla(pieza.clave),
    });
  const notaArchivos = (pieza) =>
    esTactil &&
    (pideVideo(pieza) || pideMezcla(pieza)) && (
      <p className="px-1" style={{ fontSize: M.texto - 1, color: P.tenue }}>
        Los archivos se cargan en el ordenador, en Multimedia.
      </p>
    );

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
            <span className="truncate" style={{ fontWeight: 600, fontSize: M.texto, maxWidth: "58%" }}>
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
        "tiempos",
        "Tiempos",
        tiempos.length === 0 ? (
          <p className="px-1" style={{ fontSize: M.texto, color: P.tenue }}>
            El Cronograma aún no tiene pasos: cada uno será un tiempo.
          </p>
        ) : (
          tiempos.map((t) =>
            fila(
              t,
              <>
                {linea("Imagen", opciones(`imagen-${t.clave}`, IMAGENES, t.imagen, (v) => guardarTiempo(t.indice, { imagen: v })))}
                {archivoVideo(t)}
                {linea("Pantallas", casillasPantallas(t, (c) => guardarTiempo(t.indice, c)))}
                {linea("Audio", opciones(`audio-${t.clave}`, AUDIOS, t.audio, (v) => guardarTiempo(t.indice, { audio: v })))}
                {archivoAudio(t)}
                {notaArchivos(t)}
              </>
            )
          )
        )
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
                {archivoVideo(s)}
                {linea("Pantallas", casillasPantallas(s, (c) => guardarBoton(s.clave, c)))}
                {linea("Audio", opciones(`audio-${s.clave}`, AUDIOS, s.audio, (v) => guardarBoton(s.clave, { audio: v })))}
                {archivoAudio(s)}
                {notaArchivos(s)}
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
              if (guardarLista(r)) setAbierta(`sorpresa:${r.clave}`);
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
              {linea("Audio", opciones("audio-piloto", AUDIOS_PILOTO, piloto.audio, (v) => guardarBoton(piloto.clave, { audio: v })))}
              {archivoAudio(piloto)}
              {notaArchivos(piloto)}
            </>
          )}
          <p className="px-1 pt-1" style={{ fontSize: M.texto - 1, color: P.tenue }}>
            Uno para todas las pantallas: toma el control si lo programado no sale o nadie da una orden.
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
