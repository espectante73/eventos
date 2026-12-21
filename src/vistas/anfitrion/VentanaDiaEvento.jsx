// Ventana "Día del evento" (él, v66): lo que se abre o se usa ese día, una
// cosa por fila, solo para el anfitrión. Las llegadas vivían en Datos
// Colab.; se TRASLADAN aquí, no se copian: un interruptor en dos sitios
// acaba diciendo cosas distintas (norma 7). Las fotos de la fiesta (v67),
// con su propia fila igual.
//
// Cada fila separa el estado de la acción (él, v66.1: a todo lo ancho y
// diciendo «Llegadas: abiertas» parecía un cartel, no un botón): el estado
// en texto y, del lado del pulgar, el botón de la app con lo que hace.
// Debajo, una línea que dice para qué es el botón, nada más (él, v67.1).
// Las filas comparten UNA rejilla: la columna de los botones mide lo que
// el más largo, y así todos son iguales (norma 4) sin medir nada.
//
// Las fotos se eligen FUERA de la app (él, v67.6): aquí solo se descargan
// todas en un ZIP, en una sola carpeta (v85.5). Sin ventana para verlas.
//
// Las opiniones (v104) se abren y se cierran con las fotos, y las dos con
// su fecha de cierre (él: «un par de días después del evento»): pasado ese
// día, se cierran solas (fotosAbiertasAhora, igual que la base).
//
// El álbum (v111): él arrastra aquí las fotos del ZIP que quiere en el
// álbum (las elige fuera, como siempre; lib/albumFiesta.js las reconoce por
// el nombre) y lo abre cuando quiere: entonces lo ve en su tablón quien
// tiene email, con su enlace personal. Y «Email del álbum» (v111.1): uno a
// cada persona con email, con su enlace. v111.2 (él): como mucho 60 al
// día y sin partir familias; la primera tanda sale al pulsar y las demás,
// solas, una por día a las 10:00 (la lista de espera, en la base).
// v127 (él): las que arrastra y no son del ZIP son suyas: se preguntan y se
// añaden sin quitar ninguna; debajo, «Tuyas», para eliminar alguna. v127.3
// (él): «Ver» lo abre como lo verán los invitados, para revisarlo antes; y
// v127.4, con las de los invitados sin elegir, para aprobarlas una a una.
// v128 (él): también vídeos suyos, en MP4 y ya encogidos.
//
// «Email de opinión y fotos» (v124, él: «la encuesta y las fotos entren por
// un email»): la misma fila que el del álbum (FilaEmailEnTandas), con las
// fotos abiertas.
//
// v109.2 (él): «Tiempo real» abre el Cronograma ya marcando, en su propia
// ventana. Y lo de imprimir (tarjetas QR, de acomodación y sobres) se
// fue a Acomodación (ImprimirAcomodacion.jsx): se prepara antes del día.
import { useEffect, useRef, useState } from "react";
import { DoorOpen, DoorClosed, Camera, CameraOff, Download, MessageSquareText, Timer, Images, ImagePlus, Mail, Eye } from "lucide-react";
import { C, OP, T, conAlfa, inputStyle } from "../../theme";
import { VentanaFlotante, ModalFlotante } from "../../components/VentanaFlotante";
import { Boton, EnlaceTexto } from "../../components/Boton";
import { IconoRedondo } from "../../components/Widgets";
import { usePreguntaSeguridad } from "../../components/PreguntaSeguridad";
import { supabase } from "../../supabaseClient";
import { crearZip } from "../../lib/zip";
import { esAparatoTactil } from "../../lib/mano";
import { pantallaDespierta } from "../../lib/pantallaDespierta";
import { descargarBlob } from "../../lib/descargas";
import { bajarFotosFiesta, archivoFotosEvento } from "../../lib/fotosFiesta";
import {
  reconocerArchivosAlbum,
  fueraDelAlbum,
  prepararAlbum,
  textoAlbumPreparado,
  anadirTuyas,
  quitarDelAlbum,
  sinElegir,
  elegirUna,
  esVideo,
  esArchivoVideo,
  cuentaAlbum,
  cajonAlbum,
  fotosTuyas,
  fotosDeInvitados,
  CAMPO_PLANTILLA_ALBUM,
  TIPO_EMAIL_ALBUM,
  asuntoAlbum,
  htmlAlbum,
} from "../../lib/albumFiesta";
import {
  destinatariosConEnlace,
  pendientesDe,
  cupoDeHoy,
  deHoy,
  sinProgramar,
  repartirPorFamilias,
  filasCola,
  textoProgramados,
  MAX_POR_DIA,
  enviarTanda,
  preguntaEnvio,
  textoEnviado,
} from "../../lib/emailsEnTandas";
import { TIPO_EMAIL_OPINION, CAMPO_PLANTILLA_OPINION, asuntoOpinion, htmlOpinion } from "../../lib/emailOpinion";
import { enlaceDeMuestra } from "../../lib/emailsEnTandas";
import { TIPO_EMAIL_ANIVERSARIO, CAMPO_PLANTILLA_ANIVERSARIO, asuntoAniversario, htmlAniversario, conFotoDeAniversario } from "../../lib/emailAniversario";
import { VentanaOpiniones } from "./VentanaOpiniones";
import { FotosTuyas } from "./FotosTuyas";
import { VentanaRevisarAlbum } from "./VentanaRevisarAlbum";
import { useSeccion } from "../../lib/useSeccion";
import { contarTablon } from "../../lib/entradasTablon";
import { cuentaMarcas } from "../../lib/tiemposReales";
import { fotosAbiertasAhora, fechaCierrePasada, participacion } from "../../lib/encuesta";

// «12 fotos» y «De 5 familias, en un ZIP.», contando cada familia una vez.
const cajon = cajonAlbum(supabase);

// En dos líneas, como las demás filas: en una no cabía junto al botón.
const cuantas = (n, una, varias) => `${n} ${n === 1 ? una : varias}`;
export function cuentaFotosFiesta(fotos) {
  const familias = new Set(fotos.map((f) => f.familia)).size;
  return { titulo: cuantas(fotos.length, "foto", "fotos"), detalle: `De ${cuantas(familias, "familia", "familias")}, en un ZIP.` };
}

// Las dos celdas de cada fila de la rejilla, con su espejo para zurdos.
const CELDA_TEXTO = "col-start-1 zurdo:col-start-2 min-w-0";
const CELDA_BOTON = "col-start-2 zurdo:col-start-1";
// Los rótulos de una vista previa, los de la de la invitación (VistaAnfitrion).
const ESTILO_ROTULO_PREVIA = { color: C.gold, fontFamily: "'IBM Plex Mono', monospace" };

// Entre sección y sección, una línea dorada fina, a todo el ancho (él,
// v70.6): con el hueco de la rejilla por encima y por debajo, más aire.
function Separador({ fila }) {
  return <div aria-hidden style={{ gridRow: fila, gridColumn: "1 / -1", borderTop: `1px solid ${conAlfa(C.gold, 0.4)}` }} />;
}

// La celda del texto: icono y rótulo en una línea; debajo, en pequeño, para
// qué es el botón. En la piel 2D, el icono en su círculo (IconoRedondo),
// solo en la línea del rótulo: la ayuda sigue debajo a todo lo ancho; al
// lado del círculo no cabría en una línea.
// `resto`: lo que la fila necesite además (la del álbum, recibir fotos arrastradas).
function CeldaTexto({ fila, Icono, titulo, children, className = "", style, ...resto }) {
  return (
    <div className={`${CELDA_TEXTO} ${className}`.trim()} style={{ gridRow: fila, ...style }} {...resto}>
      <span className="flex items-center gap-2 text-sm min-w-0" style={{ color: C.ink }}>
        <IconoRedondo icono={Icono} en3d={{ size: 16 }} />
        <span className="truncate">{titulo}</span>
      </span>
      <div className="text-xs" style={{ color: C.charcoal, opacity: OP.secundario }}>
        {children}
      </div>
    </div>
  );
}

// `estados`: cómo se dice abierta y cerrada (Fotos, en plural; Acreditación, en singular).
function FilaAbrirCerrar({ fila, abierta, Icono, IconoCerrada, rotulo, estados = ["abiertas", "cerradas"], onAlternar, children }) {
  return (
    <>
      <CeldaTexto
        fila={fila}
        Icono={abierta ? Icono : IconoCerrada}
        titulo={
          <>
            <b>{rotulo}</b>
            <span style={{ color: abierta ? C.ink : C.peligro, fontWeight: 600 }}>
              {" · "}
              {abierta ? estados[0] : estados[1]}
            </span>
          </>
        }
      >
        {children}
      </CeldaTexto>
      <Boton
        variante={abierta ? "secundario" : "principal"}
        onClick={onAlternar}
        className={CELDA_BOTON}
        style={{ gridRow: fila }}
      >
        {abierta ? "Cerrar" : "Abrir"}
      </Boton>
    </>
  );
}

// Una fila de email en tandas (v111.1-111.2, el del álbum; v124, también el
// de opinión y fotos: una sola pieza, norma 7). Quién lo tiene ya sale de
// «Emails enviados» (los avisos de su tipo que no fallaron); los recién
// salidos cuentan ya, hasta que la lista se pone al día. Los que esperan su
// tanda vienen de la lista de espera de la base: null = sin el SQL.
// `cfg`: { tipo, titulo, marca (data-*), campo (de la plantilla), sqlCampo
// (versión que lo trae), abierto, cerrado(nCola) (el texto si no está
// abierto), listo (algo que enseñar), asunto, html; y, si no va a todos,
// quienes(invitados) (los que pueden recibirlo) y aQuien (cómo se dice) }.
function FilaEmailEnTandas({ fila, data, cfg, modoPruebas, preguntar, activo = true }) {
  const { evento, invitados, enviarEmailTanda, recargarAvisosEnviados, programarEmails, verColaEmails, verEmailTanda } = data;
  const [recien, setRecien] = useState(() => new Set());
  const [enviando, setEnviando] = useState(null);
  // La vista previa (v124.1, él: «en la app todo tiene vista previa»): el
  // reparto y el email tal cual sale, con «Aceptar y enviar» arriba.
  const [previa, setPrevia] = useState(null);
  const [cola, setCola] = useState(undefined);
  const sinSqlCampo = !(cfg.campo in evento);
  useEffect(() => {
    if (!activo || sinSqlCampo || !verColaEmails) return undefined;
    let vivo = true;
    verColaEmails(cfg.tipo).then((c) => vivo && setCola(c));
    return () => {
      vivo = false;
    };
  }, [activo, sinSqlCampo, verColaEmails, cfg.tipo]);
  const sinSqlCola = cola === null;
  const deQuienes = cfg.quienes ? cfg.quienes(invitados || []) : invitados || [];
  const destinatarios = destinatariosConEnlace(deQuienes, data.colaboradores || [], evento, data.tokenTablon);
  const pendientes = pendientesDe(cfg.tipo, destinatarios, data.avisosEnviados, recien);
  const libres = sinProgramar(pendientes, cola);
  const cupo = cupoDeHoy(data.avisosEnviados);
  const cabenHoy = Math.min(cupo, Math.max(0, MAX_POR_DIA - deHoy(cfg.tipo, data.avisosEnviados)));
  const enviar = async (reparto) => {
    setPrevia(null);
    const asunto = cfg.asunto;
    const html = cfg.html;
    let programados = 0;
    if (!modoPruebas) {
      programados = await programarEmails(cfg.tipo, { filas: filasCola(reparto.despues), asunto, html });
      if (programados === null) {
        preguntar({ titulo: cfg.titulo, texto: "No se pudo programar: no ha salido ninguno. Vuelve a intentarlo.", soloAviso: true });
        return;
      }
    }
    setEnviando({ hechos: 0, de: reparto.hoy.length });
    const r = await enviarTanda({
      tanda: reparto.hoy,
      modoPruebas,
      enviar: (d) => enviarEmailTanda(cfg.tipo, { email: d.email, enlace: d.enlace, asunto, html }),
      alAvanzar: (hechos, de) => setEnviando({ hechos, de }),
    });
    if (!modoPruebas) setRecien((antes) => new Set([...antes, ...r.enviados.map((e) => e.trim().toLowerCase())]));
    setEnviando(null);
    recargarAvisosEnviados?.();
    verColaEmails?.(cfg.tipo).then(setCola);
    preguntar({
      titulo: cfg.titulo,
      texto: textoEnviado({ enviados: r.enviados.length, fallidos: r.fallidos, programados, modoPruebas }),
      soloAviso: true,
    });
  };
  // Se reparte otra vez a todos los que faltan (también a los que
  // esperaban): por familias enteras, lo que cabe hoy y el resto en tandas.
  // El cuerpo lo pone la base, con un enlace de muestra (no el de nadie).
  const abrirPrevia = async () => {
    const reparto = modoPruebas ? { hoy: pendientes.slice(0, 1), despues: [] } : repartirPorFamilias(pendientes, cabenHoy);
    setPrevia({ reparto, cuerpo: undefined });
    const cuerpo = await verEmailTanda?.(cfg.tipo, { html: cfg.html, enlace: enlaceDeMuestra(evento) });
    setPrevia((p) => (p ? { ...p, cuerpo: cuerpo || null } : p));
  };
  const programadosTexto = textoProgramados(cola);
  const texto =
    sinSqlCampo || sinSqlCola
      ? `Falta subir el SQL de la versión ${sinSqlCampo ? cfg.sqlCampo : "124"}.`
      : !cfg.abierto
        ? cfg.cerrado(cola?.length || 0)
        : !pendientes.length
          ? "Ya lo tienen todos."
          : !libres.length
            ? programadosTexto
            : modoPruebas
              ? "Modo Pruebas: sale uno solo, a ti."
              : !cupo
                ? "Hoy no caben más (100 al día): «Enviar» los deja para mañana."
                : `${cfg.aQuien || "Uno a cada persona con email"}; ${MAX_POR_DIA} al día, sin partir familias.${programadosTexto ? ` ${programadosTexto}` : ""}`;
  return (
    <>
      <CeldaTexto
        fila={fila}
        Icono={Mail}
        titulo={
          <b {...{ [cfg.marca]: true }}>
            {cfg.titulo}
            {sinSqlCampo ? "" : ` · ${destinatarios.length - pendientes.length} de ${destinatarios.length}`}
          </b>
        }
      >
        {texto}
      </CeldaTexto>
      <Boton
        data-enviar={cfg.tipo}
        onClick={abrirPrevia}
        disabled={sinSqlCampo || sinSqlCola || cola === undefined || !cfg.abierto || cfg.listo === false || !libres.length || Boolean(enviando)}
        className={CELDA_BOTON}
        style={{ gridRow: fila }}
      >
        {enviando ? `${enviando.hechos} de ${enviando.de}` : "Enviar"}
      </Boton>
      {previa && (
        <ModalFlotante titulo={`Enviar el ${cfg.titulo.toLowerCase()}`} onCerrar={() => setPrevia(null)}>
          <p className="text-xs uppercase mb-1" style={ESTILO_ROTULO_PREVIA}>
            Destinatarios
          </p>
          <p className="text-sm mb-3 whitespace-pre-line" style={{ color: C.ink }} data-previa-reparto>
            {preguntaEnvio({ hoy: previa.reparto.hoy.length, despues: previa.reparto.despues.map((t) => t.length), modoPruebas })}
          </p>
          {/* Arriba, del lado del pulgar, como la de la invitación (norma 5). */}
          <div className="flex flex-wrap gap-2 justify-end zurdo:flex-row-reverse mb-4">
            <Boton variante="secundario" onClick={() => setPrevia(null)}>
              Cancelar
            </Boton>
            <Boton variante="principal" onClick={() => enviar(previa.reparto)}>
              Aceptar y enviar
            </Boton>
          </div>
          <p className="text-xs uppercase mb-1" style={ESTILO_ROTULO_PREVIA}>
            Asunto
          </p>
          <p className="text-sm mb-3" style={{ color: C.ink }}>
            {cfg.asunto}
          </p>
          <p className="text-xs uppercase mb-1" style={ESTILO_ROTULO_PREVIA}>
            Mensaje del email
          </p>
          {previa.cuerpo === undefined ? (
            <p className="text-sm" style={{ color: C.charcoal, opacity: OP.secundario }}>
              Preparando…
            </p>
          ) : (
            <>
              {/* Sus enlaces no se pulsan: llevarían al tablón de muestra. */}
              <div
                className="p-4 rounded text-sm"
                data-previa-email
                style={{ background: C.paperDark, border: `1px solid ${C.line}`, color: C.ink }}
                onClickCapture={(e) => e.target.closest?.("a") && e.preventDefault()}
                dangerouslySetInnerHTML={{ __html: previa.cuerpo || cfg.html }}
              />
              {previa.cuerpo === null && (
                <p className="text-xs mt-1" style={{ color: C.charcoal, opacity: OP.secundario }}>
                  Falta subir el SQL de la versión 124.1 para ver también los botones.
                </p>
              )}
            </>
          )}
        </ModalFlotante>
      )}
    </>
  );
}

// `marcador` (desde VistaAnfitrion): { abrir, abrirAlAcreditar }: lleva a
// Multimedia → Vídeo, donde está el «Marcador» de la tele (v115.2).
// `abrirTiempoReal`: abre la ventana «Tiempo real» (también de la barra).
export function VentanaDiaEvento({ data, onCerrar, marcador = {}, abrirTiempoReal }) {
  const { evento, invitados, persistEvento, obtenerFotosFiesta, obtenerOpiniones, elegirAlbum, anotarFotoAlbum, quitarFotoAlbum, moverFotoAlbum } = data;
  const { preguntar, ventanaPregunta } = usePreguntaSeguridad();

  // La acreditación (él, v70.8): las llegadas y el marcador grande, que
  // siempre van juntos, en UNA fila. Abrir deja acreditar y, en el Mac,
  // abre Multimedia en Vídeo, donde se pone el marcador en la tele (dentro
  // del propio clic, o Safari lo bloquea). Cerrar pregunta antes (en pleno
  // evento, los acomodadores dejarían de poder acreditar con el QR); el
  // marcador de la tele se quita con «Cóctel» o desde el mando.
  const llegadasAbiertas = Boolean(evento.asistenciaAbierta);
  const fijarLlegadas = (abiertas) => persistEvento({ ...evento, asistenciaAbierta: abiertas });
  const alternarLlegadas = () => {
    if (llegadasAbiertas) {
      preguntar({
        titulo: "¿Cerrar la acreditación?",
        texto: "Los acomodadores de la entrada dejarán de poder acreditar con el QR.",
        peligro: false,
        alConfirmar: () => fijarLlegadas(false),
      });
      return;
    }
    marcador.abrirAlAcreditar?.();
    fijarLlegadas(true);
  };

  // Abiertas: el botón y, si tiene fecha, hasta ese día. Reabrir con la
  // fecha ya pasada la quita: si no, se volverían a cerrar en el acto.
  const fotosAbiertas = fotosAbiertasAhora(evento);
  const fijarFotos = (abiertas) =>
    persistEvento({ ...evento, fotosFiestaAbierta: abiertas, ...(abiertas && fechaCierrePasada(evento) ? { fotosFiestaHasta: "" } : {}) });
  const alternarFotos = () =>
    fotosAbiertas
      ? preguntar({
          titulo: "¿Cerrar las fotos?",
          texto: "Los invitados dejarán de poder subir fotos y opinar desde su tablón.",
          peligro: false,
          alConfirmar: () => fijarFotos(false),
        })
      : fijarFotos(true);

  // La cuenta se lee al abrir la ventana y al abrir o cerrar las fotos.
  const [fotos, setFotos] = useState(null);
  useEffect(() => {
    let vigente = true;
    obtenerFotosFiesta().then((lista) => vigente && setFotos(lista));
    return () => {
      vigente = false;
    };
  }, [obtenerFotosFiesta, fotosAbiertas]);

  // Las opiniones (v104): solo cuántas y, en su ventana, sin nombres. null
  // sin el SQL de la v104. El recuento, el de los circulitos de la Lista.
  useSeccion(data, "entradasTablon");
  const recuento = contarTablon(invitados || [], data.entradasTablon, evento);
  const [opiniones, setOpiniones] = useState(undefined);
  const [verOpiniones, setVerOpiniones] = useState(false);
  useEffect(() => {
    let vigente = true;
    obtenerOpiniones?.().then((lista) => vigente && setOpiniones(lista));
    return () => {
      vigente = false;
    };
  }, [obtenerOpiniones, fotosAbiertas, verOpiniones]);
  const sinSql = opiniones === null || !("fotosFiestaHasta" in evento);
  // Cuántos pasos llevan su hora real (v109.2).
  const marcas = cuentaMarcas(evento.cronogramaBloques, evento.cronogramaReales);
  const cuentaOpiniones = participacion(opiniones?.length || 0, recuento?.entraron || 0);

  // Todas en un ZIP, y avisa al terminar (norma 9: pasa fuera de la pantalla).
  const [descargando, setDescargando] = useState(false);
  const descargarFotos = async () => {
    setDescargando(true);
    const todas = await obtenerFotosFiesta();
    const lista = fotosDeInvitados(todas);
    const { archivos, fallidas } = await bajarFotosFiesta(supabase, lista);
    if (archivos.length) descargarBlob(archivoFotosEvento(evento), new Blob([crearZip(archivos)], { type: "application/zip" }));
    setFotos(todas);
    setDescargando(false);
    preguntar({
      titulo: archivos.length ? "Fotos descargadas" : "No se pudo",
      texto: [
        archivos.length && `${archivoFotosEvento(evento)}\nLo tienes en tu carpeta de Descargas.`,
        fallidas && `No se pudieron bajar ${fallidas} de ${lista.length}: vuelve a intentarlo.`,
        !lista.length && "Todavía no hay fotos.",
      ]
        .filter(Boolean)
        .join("\n"),
      soloAviso: true,
    });
  };
  // El álbum (v111). Las fotos arrastradas (o elegidas con «Elegir»): las
  // del ZIP, por su nombre; las demás son tuyas (v127) y se pregunta antes
  // si se añaden y dónde van. Si quedan fuera algunas del ZIP que ya
  // estaban, se pregunta si salen. Al terminar, cuántas tiene y qué no entró.
  const sinSqlAlbum = !("albumAbierto" in evento);
  const albumAbierto = evento.albumAbierto === true;
  const elegidas = (fotos || []).filter((f) => f.elegida).length;
  const videosEn = (lista) => lista.filter((f) => f.elegida && esVideo(f)).length;
  const tuyas = fotosTuyas(fotos);
  const [avance, setAvance] = useState(null);
  const [encima, setEncima] = useState(false);
  const campoArchivos = useRef(null);
  const llenarAlbum = async (archivos) => {
    if (sinSqlAlbum || avance || !archivos?.length) return;
    const lista = await obtenerFotosFiesta();
    const { reconocidas, tuyas: nuevas, repetidas, desconocidos, grandes } = reconocerArchivosAlbum(lista, archivos);
    const videos = nuevas.filter(esArchivoVideo).length;
    const soloFotos = nuevas.length - videos;
    const enAlbum = lista.filter((f) => f.elegida).length;
    const contar = (titulo, r) => preguntar({ titulo, texto: textoAlbumPreparado({ desconocidos, repetidas, grandes, videos: videosEn(lista), ...r }), soloAviso: true });
    if (!reconocidas.length && !nuevas.length) {
      contar("No hay nada que añadir", { total: enAlbum });
      return;
    }
    if (nuevas.length && lista.length && !("archivo" in lista[0])) {
      preguntar({ titulo: "Todavía no", texto: "Falta subir el SQL de la versión 127 para añadir fotos tuyas.", soloAviso: true });
      return;
    }
    // `deFamilia`: dónde van las tuyas; null, no se añaden. `quitarOtras`:
    // si salen las del ZIP que no vienen.
    const hacer = async (deFamilia, quitarOtras) => {
      const dormir = pantallaDespierta();
      let r = { total: enAlbum };
      if (deFamilia !== null) {
        setAvance({ hechas: 0, de: nuevas.length });
        const t = await anadirTuyas({ archivos: nuevas, deFamilia, subir: cajon.subir, anotar: anotarFotoAlbum, borrar: cajon.borrar, alAvanzar: (hechas, de) => setAvance({ hechas, de }) });
        r = { total: enAlbum + t.anadidas, videos: videosEn(lista) + t.videos, fallidas: t.fallidas, ilegibles: t.ilegibles, sinCajon: t.sinCajon };
      }
      if (reconocidas.length) {
        setAvance({ hechas: 0, de: reconocidas.filter((x) => !x.foto.elegida).length });
        const z = await prepararAlbum({ fotos: lista, reconocidas, quitarOtras, subir: cajon.subir, elegir: elegirAlbum, borrar: cajon.borrar, alAvanzar: (hechas, de) => setAvance({ hechas, de }) });
        r = { ...r, aviso: z.aviso, total: z.aviso ? r.total : z.total, fallidas: (r.fallidas || 0) + z.fallidas };
      }
      setAvance(null);
      dormir();
      setFotos(await obtenerFotosFiesta());
      if (r.aviso) preguntar({ titulo: "No se pudo", texto: r.aviso, soloAviso: true });
      else contar(r.total === enAlbum && (r.fallidas || r.ilegibles?.length) ? soloFotos || !videos ? "No se ha añadido ninguna" : "No se ha añadido" : "Álbum preparado", r);
    };
    const seguir = (deFamilia) => {
      if (deFamilia === null && !reconocidas.length) return;
      const fuera = reconocidas.length ? fueraDelAlbum(lista, reconocidas) : [];
      if (!fuera.length) {
        hacer(deFamilia, true);
        return;
      }
      preguntar({
        titulo: `¿Quitar ${fuera.length === 1 ? "la otra" : `las otras ${fuera.length}`}?`,
        texto: `${fuera.length === 1 ? "Una foto que ya estaba en el álbum no está" : `${fuera.length} fotos que ya estaban en el álbum no están`} entre estas. «Sí» las quita; «No» las deja y añade estas.`,
        peligro: false,
        alConfirmar: () => hacer(deFamilia, true),
        otra: { rotulo: "No", alConfirmar: () => hacer(deFamilia, false) },
      });
    };
    if (!nuevas.length) {
      seguir(null);
      return;
    }
    const suyas = videos ? (videos === 1 && !soloFotos ? "tuyo" : "tuyos") : soloFotos === 1 ? "tuya" : "tuyas";
    const fotosSuyas = soloFotos ? `${soloFotos === 1 ? "No viene" : "No vienen"} en el ZIP de los invitados. Se ${soloFotos === 1 ? "añade" : "añaden"} al álbum sin quitar ninguna.${videos ? "\n" : ""}` : "";
    preguntar({
      titulo: `¿Añadir ${cuentaAlbum(soloFotos, videos)} ${suyas}?`,
      texto: `${fotosSuyas}${videos ? `${videos === 1 ? "El vídeo va" : "Los vídeos van"} arriba del todo, en «Vídeos».` : ""}${albumAbierto ? "\nEl álbum está abierto: se verán según suban." : ""}${nuevas.length > 5 ? "\nDeja la app a la vista hasta que termine." : ""}`,
      peligro: false,
      alCancelar: () => seguir(null),
      alConfirmar: () =>
        !soloFotos ? seguir(false) :
        preguntar({
          titulo: soloFotos === 1 ? "¿Es una foto de familia?" : "¿Son fotos de familia?",
          texto: `«Sí»: arriba, con las de familia. «No»: en «Momentos».${soloFotos === 1 ? "" : "\nSi tienes de las dos, añádelas en dos veces."}`,
          peligro: false,
          alConfirmar: () => seguir(true),
          otra: { rotulo: "No", alConfirmar: () => seguir(false) },
        }),
    });
  };
  // Quitar una (en «Tuyas» o al revisar el álbum): la tuya desaparece; la de
  // un invitado deja de estar elegida. Y cambiarla de apartado. Las dos
  // últimas necesitan el SQL de la v127.3. Elegir una (v127.4), no.
  const [revisando, setRevisando] = useState(false);
  const pendientes = sinElegir(fotos).length;
  // Al abrir se releen: pueden haber subido más con esta ventana abierta.
  const revisar = async () => {
    const lista = await obtenerFotosFiesta();
    if (lista.length) setFotos(lista);
    setRevisando(true);
  };
  const elegir = async (foto) => {
    const r = await elegirUna({ id: foto.id, leer: obtenerFotosFiesta, elegir: elegirAlbum });
    if (!r.aviso) setFotos((antes) => (antes || []).map((f) => (f.id === foto.id ? { ...f, elegida: true } : f)));
    return r;
  };
  const FALTA_SQL_REVISAR = { aviso: "Falta subir el SQL de la versión 127.3." };
  const quitar = async (foto) => {
    if (!foto.archivo && !("albumFamilia" in foto)) return FALTA_SQL_REVISAR;
    const r = await quitarDelAlbum({ foto, quitar: quitarFotoAlbum, borrar: cajon.borrar });
    if (!r.aviso) setFotos((antes) => (antes || []).flatMap((f) => (f.id !== foto.id ? [f] : f.archivo ? [] : [{ ...f, elegida: false, albumFamilia: null }])));
    return r;
  };
  const mover = async (foto, deFamilia) => {
    if (!("albumFamilia" in foto)) return FALTA_SQL_REVISAR;
    if (!(await moverFotoAlbum(foto.id, deFamilia))) return { aviso: "No se pudo cambiar de sitio. Vuelve a intentarlo." };
    setFotos((antes) => (antes || []).map((f) => (f.id === foto.id ? { ...f, albumFamilia: deFamilia } : f)));
    return { aviso: "" };
  };
  const eliminarTuya = async (foto) => {
    const { aviso } = await quitar(foto);
    if (aviso) preguntar({ titulo: "No se pudo", texto: aviso, soloAviso: true });
  };
  // Las filas de debajo de «Elegidas»: una más abajo si está «Tuyas».
  const filaVer = tuyas.length ? 15 : 14;
  const soltarEnAlbum = (e) => {
    e.preventDefault();
    setEncima(false);
    llenarAlbum([...(e.dataTransfer?.files || [])]);
  };
  // Los emails en tandas (v111.1 el del álbum; v124 el de opinión y
  // fotos): quién lo tiene ya sale de «Emails enviados».
  useSeccion(data, "avisos");
  const modoPruebas = Boolean(evento.modoPruebasActivo);

  // Abrirlo es enseñarlo a los invitados: pregunta antes. Cerrarlo, no.
  const alternarAlbum = () =>
    albumAbierto
      ? persistEvento({ ...evento, albumAbierto: false })
      : preguntar({
          titulo: "¿Abrir el álbum?",
          texto: `Quien tiene email lo verá en su tablón (${cuentaAlbum(elegidas - videosEn(fotos || []), videosEn(fotos || []))}).`,
          peligro: false,
          alConfirmar: () => persistEvento({ ...evento, albumAbierto: true }),
        });


  return (
    <VentanaFlotante clave="diaEvento" titulo="Día del evento" onCerrar={onCerrar} ancho="min(340px, calc(100vw - 48px))">
      <div className="grid grid-cols-[1fr_auto] zurdo:grid-cols-[auto_1fr] items-center gap-x-2 gap-y-3">
        <FilaAbrirCerrar
          fila={1}
          abierta={llegadasAbiertas}
          Icono={DoorOpen}
          IconoCerrada={DoorClosed}
          rotulo="Acreditación"
          estados={["abierta", "cerrada"]}
          onAlternar={alternarLlegadas}
        >
          {llegadasAbiertas ? "Dejar de permitir acreditar invitados." : "Permitir acreditar invitados."}
          {/* Para volver al mando del marcador sin tocar la acreditación
              (en el móvil, que no lo abre solo, o si se cerró). */}
          {llegadasAbiertas && (
            <div>
              <EnlaceTexto onClick={() => marcador.abrir?.()} data-marcador-multimedia>
                Marcador en Multimedia
              </EnlaceTexto>
            </div>
          )}
        </FilaAbrirCerrar>
        <Separador fila={2} />
        <CeldaTexto
          fila={3}
          Icono={Timer}
          titulo={
            <>
              <b>Tiempo real</b>
              {marcas.de > 0 && (
                <span data-cuenta-tiempo-real>
                  {" · "}
                  {marcas.marcados} de {marcas.de}
                </span>
              )}
            </>
          }
        >
          {marcas.de > 0 ? "Marcar cuándo empieza de verdad cada paso." : "Falta el Cronograma (en Configuración)."}
        </CeldaTexto>
        <Boton variante="principal" onClick={() => abrirTiempoReal?.()} disabled={!marcas.de} className={CELDA_BOTON} style={{ gridRow: 3 }}>
          Abrir
        </Boton>
        <Separador fila={4} />
        <FilaAbrirCerrar
          fila={5}
          abierta={fotosAbiertas}
          Icono={Camera}
          IconoCerrada={CameraOff}
          rotulo="Fotos"
          onAlternar={alternarFotos}
        >
          {fotosAbiertas ? "Dejar de permitir subir fotos y opinar." : "Permitir subir fotos y opinar."}
          {/* Su fecha de cierre (v104): vacía, hasta cerrarlas a mano. */}
          {!sinSql && (
            <label className="flex items-center gap-1.5 mt-1">
              <span className="whitespace-nowrap">Se cierran solas el</span>
              <input
                type="date"
                data-fotos-hasta
                value={evento.fotosFiestaHasta || ""}
                onChange={(e) => persistEvento({ ...evento, fotosFiestaHasta: e.target.value })}
                className="min-w-0"
                style={{ ...inputStyle, fontSize: T.pequeno }}
              />
            </label>
          )}
        </FilaAbrirCerrar>
        <Separador fila={6} />
        <CeldaTexto fila={7} Icono={MessageSquareText} titulo={<b>Opiniones{sinSql ? "" : ` · ${cuentaOpiniones.cuantos}`}</b>}>
          {sinSql
            ? "Falta subir el SQL de la versión 104."
            : recuento
              ? `De ${cuentaOpiniones.de} que entraron al tablón (${cuentaOpiniones.porcentaje} %). Sin nombres.`
              : "Sin nombres."}
          {/* v104.1 (él): para probar, con el Modo Pruebas; al salir, se borran. */}
          {!sinSql && evento.modoPruebasActivo && <div data-opiniones-prueba>Modo Pruebas: las de ahora se borran al salir de él.</div>}
        </CeldaTexto>
        <Boton onClick={() => setVerOpiniones(true)} disabled={sinSql || !opiniones} className={CELDA_BOTON} style={{ gridRow: 7 }}>
          Ver
        </Boton>
        {/* El email de opinión y fotos (v124, él): la encuesta y las fotos
            entran por email, cada uno con su enlace personal. */}
        <Separador fila={8} />
        <FilaEmailEnTandas
          fila={9}
          data={data}
          modoPruebas={modoPruebas}
          preguntar={preguntar}
          cfg={{
            tipo: TIPO_EMAIL_OPINION,
            titulo: "Email de opinión y fotos",
            marca: "data-email-opinion",
            campo: CAMPO_PLANTILLA_OPINION,
            sqlCampo: "124",
            abierto: fotosAbiertas,
            cerrado: (enCola) => (enCola ? `Programados ${enCola}: salen cuando las abras.` : "Se envía con las fotos abiertas."),
            asunto: asuntoOpinion(evento),
            html: htmlOpinion(evento),
          }}
        />
        {fotos?.length > 0 && (
          <>
            <Separador fila={10} />
            <CeldaTexto fila={11} Icono={Download} titulo={<b>{cuentaFotosFiesta(fotosDeInvitados(fotos)).titulo}</b>}>
              {cuentaFotosFiesta(fotosDeInvitados(fotos)).detalle}
            </CeldaTexto>
            <Boton onClick={descargarFotos} disabled={descargando} className={CELDA_BOTON} style={{ gridRow: 11 }}>
              {descargando ? "Preparando…" : "Descargar"}
            </Boton>
            <Separador fila={12} />
            {/* Se arrastran encima de la fila (o del botón); «Elegir», sin arrastrar. */}
            <CeldaTexto
              fila={13}
              Icono={ImagePlus}
              titulo={<b data-elegidas>Elegidas · {elegidas}</b>}
              data-soltar-album
              className="rounded"
              style={{ outline: encima ? `2px dashed ${C.gold}` : "none", outlineOffset: 4 }}
              onDragOver={(e) => {
                e.preventDefault();
                setEncima(true);
              }}
              onDragLeave={() => setEncima(false)}
              onDrop={soltarEnAlbum}
            >
              {sinSqlAlbum ? "Falta subir el SQL de la versión 111." : esAparatoTactil()
                  ? "Con «Elegir», fotos y vídeos tuyos, o las del ZIP que quieras."
                  : "Arrastra aquí las del ZIP que quieras, o fotos y vídeos tuyos."}
            </CeldaTexto>
            <Boton
              onClick={() => campoArchivos.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={soltarEnAlbum}
              disabled={sinSqlAlbum || Boolean(avance)}
              className={CELDA_BOTON}
              style={{ gridRow: 13 }}
            >
              {avance ? `${avance.hechas} de ${avance.de}` : "Elegir"}
            </Boton>
            <input
              ref={campoArchivos}
              type="file"
              accept="image/*,video/mp4"
              multiple
              hidden
              data-campo-album
              onChange={(e) => {
                const elegidos = [...(e.target.files || [])];
                e.target.value = "";
                llenarAlbum(elegidos);
              }}
            />
            {tuyas.length > 0 && (
              <div style={{ gridRow: 14, gridColumn: "1 / -1" }}>
                <FotosTuyas fotos={tuyas} onQuitar={eliminarTuya} />
              </div>
            )}
            {!sinSqlAlbum && (
              <>
                <CeldaTexto fila={filaVer} Icono={Eye} titulo={<b>Revisar el álbum</b>}>
                  {pendientes ? `Como lo verán. ${pendientes} de invitados sin elegir: decide una a una.` : "Como lo verán los invitados: quita fotos o cámbialas de sitio."}
                </CeldaTexto>
                <Boton onClick={revisar} disabled={Boolean(avance)} className={CELDA_BOTON} style={{ gridRow: filaVer }} data-revisar-album>
                  Ver
                </Boton>
              </>
            )}
            {!sinSqlAlbum && (
              <FilaAbrirCerrar fila={filaVer + 1} abierta={albumAbierto} Icono={Images} IconoCerrada={Images} rotulo="Álbum" estados={["abierto", "cerrado"]} onAlternar={alternarAlbum}>
                {albumAbierto ? "Dejar de permitir verlo en el tablón." : "Permitir verlo en el tablón a quien tiene email."}
              </FilaAbrirCerrar>
            )}
            {!sinSqlAlbum && (
              <FilaEmailEnTandas
                fila={filaVer + 2}
                data={data}
                modoPruebas={modoPruebas}
                preguntar={preguntar}
                activo={Boolean(fotos?.length)}
                cfg={{
                  tipo: TIPO_EMAIL_ALBUM,
                  titulo: "Email del álbum",
                  marca: "data-email-album",
                  campo: CAMPO_PLANTILLA_ALBUM,
                  sqlCampo: "111.1",
                  abierto: albumAbierto,
                  cerrado: (enCola) => (enCola ? `Programados ${enCola}: salen cuando lo abras.` : "Se envía con el álbum abierto."),
                  listo: elegidas > 0,
                  asunto: asuntoAlbum(evento),
                  html: htmlAlbum(evento),
                }}
              />
            )}
            {/* El de aniversario (v131.2, él): a cada esposo y esposa con su
                foto de aniversario; salen con el álbum, como el suyo. */}
            {!sinSqlAlbum && (
              <FilaEmailEnTandas
                fila={filaVer + 3}
                data={data}
                modoPruebas={modoPruebas}
                preguntar={preguntar}
                activo={Boolean(fotos?.length)}
                cfg={{
                  tipo: TIPO_EMAIL_ANIVERSARIO,
                  titulo: "Email de aniversario",
                  marca: "data-email-aniversario",
                  campo: CAMPO_PLANTILLA_ANIVERSARIO,
                  sqlCampo: "131.2",
                  abierto: albumAbierto,
                  cerrado: (enCola) => (enCola ? `Programados ${enCola}: salen cuando abras el álbum.` : "Se envía con el álbum abierto."),
                  quienes: (lista) => conFotoDeAniversario(lista, data.fotosAniversario),
                  aQuien: "A cada esposo y esposa con su foto de aniversario",
                  asunto: asuntoAniversario(evento),
                  html: htmlAniversario(evento),
                }}
              />
            )}
          </>
        )}
      </div>
      {verOpiniones && opiniones && (
        <VentanaOpiniones
          evento={evento}
          persistEvento={persistEvento}
          opiniones={opiniones}
          recuento={recuento}
          abiertas={fotosAbiertas}
          onCerrar={() => setVerOpiniones(false)}
        />
      )}
      {revisando && fotos && <VentanaRevisarAlbum fotos={fotos} evento={evento} onQuitar={quitar} onMover={mover} onElegir={elegir} onCerrar={() => setRevisando(false)} />}
      {ventanaPregunta}
    </VentanaFlotante>
  );
}
