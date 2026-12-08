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
//
// v109.2 (él): «Tiempo real» abre el Cronograma ya marcando, en su propia
// ventana. Y lo de imprimir (tarjetas QR, de acomodación y sobres) se
// fue a Acomodación (ImprimirAcomodacion.jsx): se prepara antes del día.
import { useEffect, useRef, useState } from "react";
import { DoorOpen, DoorClosed, Camera, CameraOff, Download, MessageSquareText, Timer, Images, ImagePlus, Mail } from "lucide-react";
import { C, OP, T, conAlfa, inputStyle } from "../../theme";
import { VentanaFlotante } from "../../components/VentanaFlotante";
import { Boton, EnlaceTexto } from "../../components/Boton";
import { usePreguntaSeguridad } from "../../components/PreguntaSeguridad";
import { supabase } from "../../supabaseClient";
import { crearZip } from "../../lib/zip";
import { descargarBlob } from "../../lib/descargas";
import { bajarFotosFiesta, archivoFotosEvento, CUBO_FOTOS_FIESTA } from "../../lib/fotosFiesta";
import {
  reconocerArchivosAlbum,
  fueraDelAlbum,
  prepararAlbum,
  textoAlbumPreparado,
  CAMPO_PLANTILLA_ALBUM,
  destinatariosAlbum,
  pendientesAlbum,
  cupoDeHoy,
  albumDeHoy,
  sinProgramar,
  repartirPorFamilias,
  filasCola,
  textoProgramados,
  MAX_ALBUM_DIA,
  enviarEmailsAlbum,
  preguntaEmailAlbum,
  textoEmailAlbumEnviado,
  asuntoAlbum,
  htmlAlbum,
} from "../../lib/albumFiesta";
import { VentanaOpiniones } from "./VentanaOpiniones";
import { useSeccion } from "../../lib/useSeccion";
import { contarTablon } from "../../lib/entradasTablon";
import { cuentaMarcas } from "../../lib/tiemposReales";
import { fotosAbiertasAhora, fechaCierrePasada, participacion } from "../../lib/encuesta";

// «12 fotos» y «De 5 familias, en un ZIP.», contando cada familia una vez.
// En dos líneas, como las demás filas: en una no cabía junto al botón.
const cuantas = (n, una, varias) => `${n} ${n === 1 ? una : varias}`;
export function cuentaFotosFiesta(fotos) {
  const familias = new Set(fotos.map((f) => f.familia)).size;
  return { titulo: cuantas(fotos.length, "foto", "fotos"), detalle: `De ${cuantas(familias, "familia", "familias")}, en un ZIP.` };
}

// Las dos celdas de cada fila de la rejilla, con su espejo para zurdos.
const CELDA_TEXTO = "col-start-1 zurdo:col-start-2 min-w-0";
const CELDA_BOTON = "col-start-2 zurdo:col-start-1";

// Entre sección y sección, una línea dorada fina, a todo el ancho (él,
// v70.6): con el hueco de la rejilla por encima y por debajo, más aire.
function Separador({ fila }) {
  return <div aria-hidden style={{ gridRow: fila, gridColumn: "1 / -1", borderTop: `1px solid ${conAlfa(C.gold, 0.4)}` }} />;
}

// La celda del texto: icono y rótulo en una línea; debajo, en pequeño, para
// qué es el botón.
// `resto`: lo que la fila necesite además (la del álbum, recibir fotos arrastradas).
function CeldaTexto({ fila, Icono, titulo, children, className = "", style, ...resto }) {
  return (
    <div className={`${CELDA_TEXTO} ${className}`.trim()} style={{ gridRow: fila, ...style }} {...resto}>
      <span className="flex items-center gap-2 text-sm min-w-0" style={{ color: C.ink }}>
        <Icono size={16} style={{ flexShrink: 0 }} />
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

// `marcador` (desde VistaAnfitrion): { abrir, abrirAlAcreditar }: lleva a
// Multimedia → Vídeo, donde está el «Marcador» de la tele (v115.2).
// `abrirTiempoReal`: abre la ventana «Tiempo real» (también de la barra).
export function VentanaDiaEvento({ data, onCerrar, marcador = {}, abrirTiempoReal }) {
  const { evento, invitados, persistEvento, obtenerFotosFiesta, obtenerOpiniones, elegirAlbum, enviarEmailAlbum, recargarAvisosEnviados, programarAlbum, verColaAlbum } = data;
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
    const lista = await obtenerFotosFiesta();
    const { archivos, fallidas } = await bajarFotosFiesta(supabase, lista);
    if (archivos.length) descargarBlob(archivoFotosEvento(evento), new Blob([crearZip(archivos)], { type: "application/zip" }));
    setFotos(lista);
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
  // El álbum (v111). Las fotos arrastradas (o elegidas con «Elegir»), por
  // el nombre del ZIP; si quedan fuera algunas de las que ya estaban, se
  // pregunta si salen. Al terminar, cuántas tiene y qué no se reconoció.
  const sinSqlAlbum = !("albumAbierto" in evento);
  const albumAbierto = evento.albumAbierto === true;
  const elegidas = (fotos || []).filter((f) => f.elegida).length;
  const [avance, setAvance] = useState(null);
  const [encima, setEncima] = useState(false);
  const campoArchivos = useRef(null);
  const llenarAlbum = async (archivos) => {
    if (sinSqlAlbum || avance || !archivos?.length) return;
    const lista = await obtenerFotosFiesta();
    const { reconocidas, desconocidos } = reconocerArchivosAlbum(lista, archivos);
    if (!reconocidas.length) {
      preguntar({ titulo: "No se reconoce ninguna", texto: textoAlbumPreparado({ total: lista.filter((f) => f.elegida).length, fallidas: 0, desconocidos }), soloAviso: true });
      return;
    }
    const hacer = async (quitarOtras) => {
      setAvance({ hechas: 0, de: reconocidas.filter((r) => !r.foto.elegida).length });
      const r = await prepararAlbum({
        fotos: lista,
        reconocidas,
        quitarOtras,
        subir: async (ruta, blob) => {
          const { error } = await supabase.storage.from(CUBO_FOTOS_FIESTA).upload(ruta, blob, { contentType: "image/jpeg", upsert: true });
          if (error) throw error;
        },
        elegir: elegirAlbum,
        borrar: (rutas) => supabase.storage.from(CUBO_FOTOS_FIESTA).remove(rutas),
        alAvanzar: (hechas, de) => setAvance({ hechas, de }),
      });
      setAvance(null);
      setFotos(await obtenerFotosFiesta());
      preguntar({ titulo: r.aviso ? "No se pudo" : "Álbum preparado", texto: r.aviso || textoAlbumPreparado({ ...r, desconocidos }), soloAviso: true });
    };
    const fuera = fueraDelAlbum(lista, reconocidas);
    if (!fuera.length) return hacer(true);
    preguntar({
      titulo: `¿Quitar ${fuera.length === 1 ? "la otra" : `las otras ${fuera.length}`}?`,
      texto: `${fuera.length === 1 ? "Una foto que ya estaba en el álbum no está" : `${fuera.length} fotos que ya estaban en el álbum no están`} entre estas. «Sí» las quita; «No» las deja y añade estas.`,
      peligro: false,
      alConfirmar: () => hacer(true),
      otra: { rotulo: "No", alConfirmar: () => hacer(false) },
    });
  };
  const soltarEnAlbum = (e) => {
    e.preventDefault();
    setEncima(false);
    llenarAlbum([...(e.dataTransfer?.files || [])]);
  };
  // El email del álbum (v111.1). Quién lo tiene ya sale de «Emails
  // enviados» (los avisos de tipo «album» que no fallaron); los recién
  // salidos cuentan ya, hasta que la lista se pone al día. Los que esperan
  // su tanda (v111.2) vienen de la lista de espera de la base: null = sin
  // el SQL de la v111.2.
  useSeccion(data, "avisos");
  const sinSqlEmail = !(CAMPO_PLANTILLA_ALBUM in evento);
  const modoPruebas = Boolean(evento.modoPruebasActivo);
  const [recien, setRecien] = useState(() => new Set());
  const [enviandoAlbum, setEnviandoAlbum] = useState(null);
  const [cola, setCola] = useState(undefined);
  const hayFotos = Boolean(fotos?.length);
  useEffect(() => {
    if (!hayFotos || sinSqlEmail || !verColaAlbum) return undefined;
    let vivo = true;
    verColaAlbum().then((c) => vivo && setCola(c));
    return () => {
      vivo = false;
    };
  }, [hayFotos, sinSqlEmail, verColaAlbum]);
  const sinSqlCola = cola === null;
  const destinatarios = destinatariosAlbum(invitados || [], data.colaboradores || [], evento, data.tokenTablon);
  const pendientes = pendientesAlbum(destinatarios, data.avisosEnviados, recien);
  const libres = sinProgramar(pendientes, cola);
  const cupo = cupoDeHoy(data.avisosEnviados);
  const cabenHoy = Math.min(cupo, Math.max(0, MAX_ALBUM_DIA - albumDeHoy(data.avisosEnviados)));
  const enviarAlbum = () => {
    // Se reparte otra vez a todos los que faltan (también a los que
    // esperaban): por familias enteras, lo que cabe hoy y el resto en tandas.
    const reparto = modoPruebas ? { hoy: pendientes.slice(0, 1), despues: [] } : repartirPorFamilias(pendientes, cabenHoy);
    preguntar({
      titulo: "¿Enviar el email del álbum?",
      texto: preguntaEmailAlbum({ hoy: reparto.hoy.length, despues: reparto.despues.map((t) => t.length), modoPruebas }),
      peligro: false,
      alConfirmar: async () => {
        const asunto = asuntoAlbum(evento);
        const html = htmlAlbum(evento);
        let programados = 0;
        if (!modoPruebas) {
          programados = await programarAlbum({ filas: filasCola(reparto.despues), asunto, html });
          if (programados === null) {
            preguntar({ titulo: "Email del álbum", texto: "No se pudo programar: no ha salido ninguno. Vuelve a intentarlo.", soloAviso: true });
            return;
          }
        }
        setEnviandoAlbum({ hechos: 0, de: reparto.hoy.length });
        const r = await enviarEmailsAlbum({
          tanda: reparto.hoy,
          modoPruebas,
          enviar: (d) => enviarEmailAlbum({ email: d.email, enlace: d.enlace, asunto, html }),
          alAvanzar: (hechos, de) => setEnviandoAlbum({ hechos, de }),
        });
        if (!modoPruebas) setRecien((antes) => new Set([...antes, ...r.enviados.map((e) => e.trim().toLowerCase())]));
        setEnviandoAlbum(null);
        recargarAvisosEnviados?.();
        verColaAlbum?.().then(setCola);
        preguntar({
          titulo: "Email del álbum",
          texto: textoEmailAlbumEnviado({ enviados: r.enviados.length, fallidos: r.fallidos, programados, modoPruebas }),
          soloAviso: true,
        });
      },
    });
  };
  const programadosTexto = textoProgramados(cola);
  const textoEmail =
    sinSqlEmail || sinSqlCola
      ? `Falta subir el SQL de la versión ${sinSqlEmail ? "111.1" : "111.2"}.`
      : !albumAbierto
        ? cola?.length
          ? `Programados ${cola.length}: salen cuando lo abras.`
          : "Se envía con el álbum abierto."
        : !pendientes.length
          ? "Ya lo tienen todos."
          : !libres.length
            ? programadosTexto
            : modoPruebas
              ? "Modo Pruebas: sale uno solo, a ti."
              : !cupo
                ? "Hoy no caben más (100 al día): «Enviar» los deja para mañana."
                : `Uno a cada persona con email; ${MAX_ALBUM_DIA} al día, sin partir familias.${programadosTexto ? ` ${programadosTexto}` : ""}`;

  // Abrirlo es enseñarlo a los invitados: pregunta antes. Cerrarlo, no.
  const alternarAlbum = () =>
    albumAbierto
      ? persistEvento({ ...evento, albumAbierto: false })
      : preguntar({
          titulo: "¿Abrir el álbum?",
          texto: `Quien tiene email lo verá en su tablón (${elegidas} ${elegidas === 1 ? "foto" : "fotos"}).`,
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
        {fotos?.length > 0 && (
          <>
            <Separador fila={8} />
            <CeldaTexto fila={9} Icono={Download} titulo={<b>{cuentaFotosFiesta(fotos).titulo}</b>}>
              {cuentaFotosFiesta(fotos).detalle}
            </CeldaTexto>
            <Boton onClick={descargarFotos} disabled={descargando} className={CELDA_BOTON} style={{ gridRow: 9 }}>
              {descargando ? "Preparando…" : "Descargar"}
            </Boton>
            <Separador fila={10} />
            {/* Se arrastran encima de la fila (o del botón); «Elegir», sin arrastrar. */}
            <CeldaTexto
              fila={11}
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
              {sinSqlAlbum ? "Falta subir el SQL de la versión 111." : "Arrastra aquí las del ZIP que quieras en el álbum."}
            </CeldaTexto>
            <Boton
              onClick={() => campoArchivos.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={soltarEnAlbum}
              disabled={sinSqlAlbum || Boolean(avance)}
              className={CELDA_BOTON}
              style={{ gridRow: 11 }}
            >
              {avance ? `${avance.hechas} de ${avance.de}` : "Elegir"}
            </Boton>
            <input
              ref={campoArchivos}
              type="file"
              accept="image/jpeg"
              multiple
              hidden
              data-campo-album
              onChange={(e) => {
                const elegidos = [...(e.target.files || [])];
                e.target.value = "";
                llenarAlbum(elegidos);
              }}
            />
            {!sinSqlAlbum && (
              <FilaAbrirCerrar fila={12} abierta={albumAbierto} Icono={Images} IconoCerrada={Images} rotulo="Álbum" estados={["abierto", "cerrado"]} onAlternar={alternarAlbum}>
                {albumAbierto ? "Dejar de permitir verlo en el tablón." : "Permitir verlo en el tablón a quien tiene email."}
              </FilaAbrirCerrar>
            )}
            {!sinSqlAlbum && (
              <>
                <CeldaTexto
                  fila={13}
                  Icono={Mail}
                  titulo={
                    <b data-email-album>
                      Email del álbum{sinSqlEmail ? "" : ` · ${destinatarios.length - pendientes.length} de ${destinatarios.length}`}
                    </b>
                  }
                >
                  {textoEmail}
                </CeldaTexto>
                <Boton
                  onClick={enviarAlbum}
                  disabled={sinSqlEmail || sinSqlCola || cola === undefined || !albumAbierto || !elegidas || !libres.length || Boolean(enviandoAlbum)}
                  className={CELDA_BOTON}
                  style={{ gridRow: 13 }}
                >
                  {enviandoAlbum ? `${enviandoAlbum.hechos} de ${enviandoAlbum.de}` : "Enviar"}
                </Boton>
              </>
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
      {ventanaPregunta}
    </VentanaFlotante>
  );
}
