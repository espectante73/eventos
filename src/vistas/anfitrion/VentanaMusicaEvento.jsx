// Ventana "Música del evento" (2026-08-31) -- PASO 1 de los 4
// acordados: lo imprescindible para validar el mando a distancia.
//
// Qué es: una pista larga por cada bloque del cronograma, que suena
// desde el MacBook conectado a los altavoces, y que se controla desde
// el móvil sin acercarse al Mac. Sigue el mismo ciclo de 9 bloques que
// Configuración → Cronograma, pero es una función APARTE: lee de ahí
// los nombres y las horas (nunca datos propios), y añade lo suyo.
//
// ⚠️ Vive en una ventana emergente de verdad (usePopupWindow.js), así
// que NUNCA usar `window`/`navigator`/`document`/`alert` a secas aquí
// dentro -- siempre el objeto `ventana` que llega por props. Ver la
// lección larga en CLAUDE.md ("usar siempre el objeto window de ESA
// ventana"): ya nos costó tres rondas de bugs reales en Novedades.
//
// EL PRIMER CLIC HACE DOS COSAS A LA VEZ, y es a propósito: al pulsar
// "Este dispositivo reproduce el sonido" en el Mac, (1) se declara qué
// aparato suena y (2) se desbloquea el audio del navegador, que exige
// un gesto humano real antes de dejar sonar nada. Convertimos esa
// restricción en el propio mecanismo de configuración, en vez de
// pelearnos con ella. Se desbloquean de golpe TODOS los elementos de
// audio de la noche (pista + cortinilla), no solo el primero, para
// dejar el permiso "en el banco" desde el minuto uno.
//
// Hay DOS elementos <audio> de pista, fijos toda la noche, que se van
// turnando -- nunca se crea ninguno sobre la marcha, porque el permiso
// concedido en ese primer clic se queda pegado al elemento (por eso el
// clic los "toca" a los dos, y también a la cortinilla).
//
// Son dos y no uno porque un mismo <audio> no puede solaparse consigo
// mismo: al cambiarle la fuente, lo que sonaba se corta en seco. Eso
// dejaba un silencio en cada cambio de bloque que la cortinilla no
// llegaba a tapar (reportado el 2026-09-01). Con dos, el que sale se va
// apagando mientras el que entra sube, y la cortinilla suena por encima
// de los dos.
import { Fragment, useState, useRef, useEffect, useCallback, useMemo } from "react";
import {
  Music,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Upload,
  Smartphone,
  Speaker,
  Radio,
  ChevronsLeft,
  ChevronsRight,
  ChevronDown,
  Wifi,
  WifiOff,
  Palette,
  GripVertical,
  ListOrdered,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Rows3,
  Columns3,
  ImagePlus,
  Trash2,
  Check,
  RotateCcw,
  MonitorPlay,
  Mic,
  Settings,
  Minus,
  Plus,
} from "lucide-react";
import { calcularHorasAbsolutas } from "../../lib/cronograma";
import { useMandoMusica } from "../../lib/useMandoMusica";
import { useMicroEmisor, useMicroReceptor } from "../../lib/useMicrofonoEvento";
import {
  AJUSTES_MICRO_DE_FABRICA,
  leerAjustesMicro,
  guardarAjustesMicro,
  normalizarAjustesMicro,
  pasoAjusteMicro,
  textoAjusteMicro,
  factorBajada,
} from "../../lib/ajustesMicro";
import {
  parteRecordada,
  recordarParte,
  alPedirParte,
  abrirVentanaPantalla,
  alternarPapel,
  papelElegido,
  papelRecordado,
  recordarPapel,
  textoPapel,
} from "../../lib/ventanaMusica";
import { PanelVideo } from "./PanelVideo";
import { mesasApagadas } from "../../lib/llamadaMesas";
import { marcadorTerminado, pasoCoctel } from "../../lib/marcadorPantalla";
import { formatearTiempo } from "../../lib/formato";
import { ESPERA_REPETIR, CICLO_REPETIR } from "../../lib/useMantenerPulsado";
import {
  porcentajeAVolumen,
  ajustarPorcentaje,
  duracionCruce,
  volumenesDeCruce,
  porcentajeCortinilla,
  REALCE_CORTINILLA_MINIMO,
  REALCE_CORTINILLA_MAXIMO,
  PASO_VOLUMEN,
} from "../../lib/volumen";
import { guardarPista, borrarPista, leerTodasLasPistas } from "../../lib/almacenPistas";
import { leerFondo, subirFondo, borrarFondo, nombreParaMostrar, PESO_EXCESIVO } from "../../lib/fondoMusica";
import { usePreguntaSeguridad, BotonQuitar } from "../../components/PreguntaSeguridad";
import { useOrdenArrastrable } from "../../lib/useOrdenArrastrable";
import { MenuFlotante } from "../../components/MenuFlotante";
// TIPO: la escala de letra de la app (aquí T es el acabado de Multimedia).
import { T as TIPO, R } from "../../theme";
import {
  TEMAS_MUSICA,
  PANELES,
  aspectoDeFabrica,
  leerAspecto,
  guardarAspecto,
  fusionarOrden,
} from "../../lib/temasMusica";

// Qué decir de cada estado del canal de Realtime. El icono de wifi
// tachado a secas confundía: el usuario lo vio tachado con la música
// sonando y pensó que mentía (2026-09-01). No mentía -- la música se
// reproduce desde el archivo guardado en el propio ordenador, sin
// pasar por internet, así que puede ir perfecta con el canal caído.
// Son dos cosas independientes y ahora la ventana lo explica.
const ESTADOS_CANAL = {
  CONECTANDO: { texto: "Conectando el mando…", grave: false },
  REINTENTANDO: { texto: "Reintentando conectar el mando…", grave: false },
  SUBSCRIBED: { texto: "Mando conectado", grave: false },
  CHANNEL_ERROR: { texto: "El canal del mando no conecta", grave: true },
  TIMED_OUT: { texto: "El canal del mando no responde", grave: true },
  CLOSED: { texto: "Canal del mando cerrado", grave: true },
};

// Cómo se llama cada panel en el modo "mover paneles" (los de Vídeo,
// v117: PanelVideo.jsx).
// Lo encendido en rojo del mando: el silencio y el micrófono abierto (v119).
const ENCENDIDO_ROJO = { background: "linear-gradient(180deg, #A63B45, #7E2630)", border: "1px solid rgba(255,255,255,0.22)" };
const LETRA_SOBRE_ROJO = "#F2EDE3";

const NOMBRES_PANEL = {
  bloques: "Bloques del cronograma",
  reproductor: "Reproducción",
  volumen: "Volumen",
  pistas: "Pistas por bloque",
  pantalla: "En pantalla",
  botones: "Botones",
  sonido: "Sonido del vídeo",
  videos: "Vídeos de este ordenador",
};

// Ancho mínimo de cada panel al colocarlos en horizontal. Debajo de
// eso el contenido se apelotona, así que la fila se parte sola en vez
// de encogerlos: en el MacBook abierto del todo caben los cuatro, y en
// una ventana estrecha bajan a dos filas por su cuenta.
const ANCHO_MINIMO_PANEL = { bloques: 300, reproductor: 300, volumen: 250, pistas: 280, pantalla: 280, botones: 440, sonido: 300, videos: 340 };

// Opciones del desplegable de salto, en segundos -- a petición del
// usuario: al menos tres, no un salto fijo.
const SALTOS = [10, 30, 60];
// Lo que deja abajo lo que se desliza: en el móvil, la barra de ventanas
// flota encima (v115.6) y deja su hueco (--hueco-barra-ventanas); en el
// ordenador, solo el aire de siempre (py-3).
const HUECO_ABAJO = "calc(12px + var(--hueco-barra-ventanas, 0px))";

function minutosDesdeMedianoche(hhmm) {
  const [h, m] = String(hhmm || "0:0").split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

// `botones` (botonesDelVideo, lib/permisos.js): sin `todo`, quien solo
// llama a las mesas (v114.1, el capitán de acomodadores) o solo pone el
// marcador (v115) ve el Vídeo con solo esos botones: sin Audio, sin los
// vídeos y sin el sonido.
export function VentanaMusicaEvento({ data, ventana, botones = { todo: true, mesas: true, marcador: false } }) {
  const { evento, persistEvento } = data;
  const soloPantalla = !botones.todo;
  // «Mesas», para un colaborador, se enciende al marcar «Acomodación» en
  // Tiempo real (lib/llamadaMesas.js); el anfitrión, siempre.
  const apagadoMesas = data.esAnfitrion ? null : mesasApagadas(evento);
  // El marcador de la entrada se quita solo al marcar «Cóctel» (v115).
  const estadoMarcador = { terminado: marcadorTerminado(evento), sinPaso: !pasoCoctel(evento.cronogramaBloques) };
  const { preguntar, ventanaPregunta } = usePreguntaSeguridad();
  // Cuántos puntos suena la cortinilla POR ENCIMA de la música. Vive en
  // `evento` (no en el navegador) a propósito: así se puede consultar
  // desde fuera para afinarlo entre los dos sin que el usuario tenga
  // que leerme el número de la pantalla.
  const realceCortinilla = Number.isFinite(Number(evento.cortinillaRealce))
    ? Number(evento.cortinillaRealce)
    : 15;
  const realceRef = useRef(realceCortinilla);
  // ---------- Armonía visual entre los paneles de la derecha ----------
  // Los bloques son una rejilla de 3 columnas con alto proporcional al
  // ancho (aspectRatio), así que la altura de una fila NO se puede
  // escribir en CSS: depende de lo ancha que esté la ventana. Se mide en
  // vivo, y con eso el panel de Reproducción acaba justo donde acaba la
  // SEGUNDA fila de bloques y el de Volumen donde acaba la última --
  // petición del usuario (2026-09-16, con captura y dos rayas rojas
  // marcando que no cuadraban). Sin medir no hay forma de acertar.
  const rejillaRef = useRef(null);
  const panelesRef = useRef({});
  const [alturasPanel, setAlturasPanel] = useState({});
  useEffect(() => {
    realceRef.current = realceCortinilla;
  }, [realceCortinilla]);
  const bloques = useMemo(
    () => (Array.isArray(evento.cronogramaBloques) ? evento.cronogramaBloques : []),
    [evento.cronogramaBloques]
  );
  const horas = useMemo(
    () => calcularHorasAbsolutas(evento.cronogramaHoraInicio, bloques),
    [evento.cronogramaHoraInicio, bloques]
  );

  // El móvil y el iPad son siempre mando, sin preguntar (v115.3, él:
  // «si el dispositivo es móvil siempre sea mando»): no pueden reproducir.
  // El ordenador, "sin-definir" hasta que dice qué hace (Audio, Vídeo o
  // Solo mando, lib/ventanaMusica.js): pregunta siempre, porque ese clic
  // es el que desbloquea el audio.
  const esTactil = Boolean(ventana?.matchMedia?.("(pointer: coarse) and (hover: none)")?.matches);
  const [rol, setRol] = useState(() => (esTactil ? "mando" : "sin-definir"));
  // Lo marcado en la pregunta (sale lo de la última vez) y lo confirmado.
  const [papel, setPapel] = useState(papelRecordado);
  const [papelConfirmado, setPapelConfirmado] = useState(null);
  // DOS conceptos distintos, y confundirlos fue un bug real (2026-08-31):
  // `seleccionado` es el bloque que estás MIRANDO (para comprobar que
  // tiene pista, ver su hora...), y `bloqueSonando` es el que de verdad
  // está cargado en el reproductor. Antes eran el mismo, así que tocar
  // otro bloque para echarle un vistazo cortaba la música, y volver al
  // que sonaba lo hacía empezar desde cero. Ahora mirar no toca el
  // sonido: solo el botón de play cambia lo que suena.
  // Multimedia tiene dos partes (v58): Audio (todo lo de abajo) y Vídeo
  // (PanelVideo.jsx). Cada aparato recuerda la suya. Al pasar a Vídeo, lo
  // de Audio se oculta pero sigue montado: la música no se corta.
  const [parteElegida, setParteEstado] = useState(parteRecordada);
  const parte = soloPantalla ? "video" : parteElegida;
  // El ordenador aún no ha dicho qué hace: antes de nada, la pregunta.
  const eligiendoPapel = rol === "sin-definir" && !soloPantalla;
  const setParte = (nueva) => {
    setParteEstado(nueva);
    recordarParte(nueva);
  };
  // «Acreditación» (Día del evento) la pide en Vídeo, donde está el
  // «Marcador» (v115.2): ya abierta, cambia sola.
  useEffect(() => alPedirParte(setParteEstado, ventana || window), [ventana]);
  const [seleccionado, setSeleccionado] = useState(0);
  const [bloqueSonando, setBloqueSonando] = useState(null);
  const [sonando, setSonando] = useState(false);
  const [volumen, setVolumen] = useState(70);
  // Los de la ruedita del micro (v119.2, lib/ajustesMicro.js): el ordenador
  // que suena los guarda y los aplica; el mando los ve en su estado.
  const [ajustesMicro, setAjustesMicro] = useState(() => leerAjustesMicro());
  const ajustesMicroRef = useRef(ajustesMicro);
  ajustesMicroRef.current = ajustesMicro;
  // Tras tocar − o +, el mando no hace caso un rato al latido del ordenador
  // (traería el valor de antes): como con el volumen.
  const ajustandoMicroHastaRef = useRef(0);
  // Las órdenes del mando llegan antes de que exista fijarAjustesMicro.
  const fijarAjustesMicroRef = useRef(null);
  const [silenciado, setSilenciado] = useState(false);
  const [volumenPrevio, setVolumenPrevio] = useState(70);
  const [posicion, setPosicion] = useState(0);
  // Dónde se quedó cada bloque, en segundos: { [indiceBloque]: 128 }.
  // Petición del usuario (2026-09-01): si estoy en Recepción y salto a
  // Cóctel, Recepción NO vuelve a empezar cuando la retome -- sigue
  // donde la dejé. Sin esto, cambiar de bloque y volver era empezar la
  // pista de cero, que en una boda es justo lo que no quieres.
  const [posiciones, setPosiciones] = useState({});
  const [duracion, setDuracion] = useState(0);
  const [salto, setSalto] = useState(30);
  // Las tres opciones de salto (10/30/60) están escondidas tras un chip
  // -- a petición del usuario, 2026-08-31: "menos es más", pero de fácil
  // acceso. Un toque las abre, otro toque elige y se vuelven a cerrar.
  const [saltoAbierto, setSaltoAbierto] = useState(false);
  // La lista de pistas del Mac nace plegada: se usa una vez, la semana
  // antes de la boda, no en directo -- así no roba altura el resto del
  // tiempo (compactación del 2026-09-01).
  const [pistasAbierto, setPistasAbierto] = useState(false);
  // { [indiceBloque]: { nombre, url } }. Las URLs son temporales (se
  // crean al abrir la ventana), pero los archivos en sí viven guardados
  // dentro del navegador -- ver lib/almacenPistas.js.
  const [pistas, setPistas] = useState({});
  const [cargandoPistas, setCargandoPistas] = useState(true);
  const [cortinilla, setCortinilla] = useState(null);
  const [ahora, setAhora] = useState(() => new Date());
  const [aviso, setAviso] = useState("");
  // ---------- Aspecto (2026-09-01) ----------
  // Acabado, disposición y orden de los paneles. Se lee UNA vez al
  // montar y se guarda en cada cambio: son preferencias de este
  // ordenador, no datos del evento, así que no tocan Supabase.
  // Uno por parte (v117, él: «un botón que diga vídeo y configuro vídeo;
  // audio y configuro audio»): manda el de la parte que se ve.
  const [aspectos, setAspectos] = useState(() => ({ audio: leerAspecto("audio"), video: leerAspecto("video") }));
  const aspecto = aspectos[parte] || aspectos.audio;
  // Modo "mover paneles": mientras está activo, cada panel enseña su
  // asa. Fuera de él la pantalla queda limpia -- el usuario reordena
  // una vez y no vuelve a verlo.
  const [organizando, setOrganizando] = useState(false);
  // «Ordenar botones» de Vídeo (v120, solo el anfitrión): uno de los dos
  // modos a la vez, como mucho.
  const [ordenandoBotones, setOrdenandoBotones] = useState(false);
  // En el ordenador, cada parte en fila o en columna; el móvil y el iPad,
  // siempre en columna.
  const enFilaDe = (cual) => !esTactil && aspectos[cual]?.disposicion === "horizontal";
  // Arrastrar un panel (lib/useOrdenArrastrable.js, v117): uno por parte,
  // cada una con su orden y su caja que se desplaza.
  const desplazableAudioRef = useRef(null);
  const desplazableVideoRef = useRef(null);
  const ordenarPaneles = (cual) => (visibles) =>
    setAspectos((previos) => {
      const nuevo = { ...previos[cual], orden: fusionarOrden(previos[cual].orden, visibles) };
      guardarAspecto(nuevo, cual);
      return { ...previos, [cual]: nuevo };
    });
  const moverAudio = useOrdenArrastrable({ alCambiar: ordenarPaneles("audio"), desplazable: desplazableAudioRef, enFila: enFilaDe("audio") });
  const moverVideo = useOrdenArrastrable({ alCambiar: ordenarPaneles("video"), desplazable: desplazableVideoRef, enFila: enFilaDe("video") });
  // Imagen de fondo propia: { nombre, url }. Vive en Supabase Storage,
  // no en el navegador: si no, solo existiría en el aparato donde se
  // subió -- ver lib/fondoMusica.js.
  const [fondoPropio, setFondoPropio] = useState(null);
  const [subiendoFondo, setSubiendoFondo] = useState(false);
  // La foto NO se pinta hasta que el navegador la tiene descargada y
  // decodificada. Bug real (2026-09-01): al volver a abrir la ventana
  // con un PNG pesado de fondo, se quedaba en blanco -- el navegador se
  // atragantaba pintando esa imagen antes de mostrar nada. Ahora la
  // ventana aparece con su acabado normal y la foto entra cuando está
  // lista; si no llega a cargar, no entra nunca y la ventana funciona
  // igual.
  const [fondoListo, setFondoListo] = useState(false);

  // DOS elementos de pista, no uno. Un mismo <audio> no puede solaparse
  // consigo mismo: al cambiarle la fuente, lo que sonaba se corta en
  // seco -- justo el silencio incómodo que la cortinilla venía a tapar y
  // no tapaba (2026-09-01). Con dos, el que sale se va bajando mientras
  // el que entra sube, y la cortinilla suena por encima de los dos.
  const audioUnoRef = useRef(null);
  const audioDosRef = useRef(null);
  // Apunta SIEMPRE al elemento que manda ahora mismo. El resto del
  // código (reproducir, pausar, saltar, la barra de progreso...) sigue
  // usando `audioRef.current` sin enterarse de que hay dos.
  const audioRef = useRef(null);
  const cortinillaRef = useRef(null);
  // La voz del micrófono de emergencia (v119): un <audio> fijo más, que se
  // desbloquea en el primer clic con los otros tres.
  const microAudioRef = useRef(null);
  // Y el sonido del navegador (Web Audio) que la sube (v119.1): también
  // nace en el primer clic, que es cuando el navegador lo deja sonar.
  const microContextoRef = useRef(null);
  // Fundido en curso: { temporizador, saliente }. Se guarda para poder
  // cortarlo en seco si llega otro cambio de bloque encima.
  const fundidoRef = useRef(null);
  // `pausar` está definida más arriba que el motor del fundido y
  // necesita poder cortarlo: misma solución que publicarEstadoRef.
  const cortarFundidoRef = useRef(null);
  const wakeLockRef = useRef(null);
  // publicarEstado se define más abajo (necesita el canal, que a su vez
  // necesita este manejador) -- esta ref rompe ese círculo.
  const publicarEstadoRef = useRef(null);
  // Volumen en curso, para la repetición al mantener pulsado: el
  // temporizador no puede leer el `volumen` del estado (se quedaría
  // congelado en el valor de cuando empezó la pulsación).
  const volumenRef = useRef(70);
  // Mismo motivo que volumenRef: el fundido cruzado corre en un
  // temporizador y necesita leer el silencio actual, no el de cuando
  // empezó el cruce.
  const silenciadoRef = useRef(false);
  // Mientras se mantiene pulsado, el mando ignora el volumen que le
  // anuncia el Mac -- si no, el latido de cada 3s le daría un tirón
  // hacia atrás justo mientras estás ajustando.
  const ajustandoVolumenRef = useRef(false);
  const repeticionRef = useRef({ espera: null, ciclo: null });
  // Copia viva de `posiciones` para poder leerla dentro de callbacks sin
  // arrastrarla como dependencia (y sin leer un valor congelado).
  const posicionesRef = useRef({});
  posicionesRef.current = posiciones;
  // Segundo al que hay que saltar en cuanto la pista nueva tenga sus
  // metadatos. No se puede fijar `currentTime` antes: el navegador
  // todavía no sabe cuánto dura y lo descarta sin avisar.
  const reanudarEnRef = useRef(0);
  // Igual que publicarEstadoRef: el canal se crea más abajo, pero la
  // repetición de volumen (definida antes) necesita poder mandar.
  const enviarOrdenRef = useRef(null);

  const esReproductor = rol === "reproductor";
  const pistaActual = pistas[seleccionado];
  // ¿Estoy mirando justo el bloque que está sonando? De eso depende que
  // la barra de progreso muestre algo real y que el botón grande pause
  // en vez de arrancar otra pista.
  const mirandoElQueSuena = bloqueSonando != null && seleccionado === bloqueSonando;

  // ---------- Recuperar las pistas ya guardadas ----------
  // Al abrir la ventana se leen del almacén del navegador y se les crea
  // una URL reproducible. Las URLs se liberan al cerrar, pero los
  // archivos siguen guardados: la próxima vez vuelven a aparecer solas,
  // sin tener que elegirlas de nuevo.
  useEffect(() => {
    let cancelado = false;
    const urlsCreadas = [];
    // La ventana emergente tiene su propio URL/createObjectURL; usarlo
    // ata la vida del enlace a ESA ventana, que es justo lo que
    // queremos. Si todavía no está lista, sirve el de la pestaña.
    const fabricaUrl = ventana?.URL || URL;

    leerTodasLasPistas()
      .then((guardadas) => {
        if (cancelado) return;
        const recuperadas = {};
        let cortinillaGuardada = null;
        for (const [clave, valor] of Object.entries(guardadas)) {
          if (!valor?.datos) continue;
          const url = fabricaUrl.createObjectURL(valor.datos);
          urlsCreadas.push(url);
          // "cortinilla" tiene nombre propio; el resto son bloques. Se
          // descarta "fondo-propio", que es basura de la v20.16-20.20,
          // cuando el fondo se guardaba aquí: sin esta línea contaría
          // como un bloque más en el "3/9" de la lista de pistas.
          if (clave === "cortinilla") cortinillaGuardada = { nombre: valor.nombre, url };
          else if (clave === "fondo-propio") continue;
          else recuperadas[clave] = { nombre: valor.nombre, url };
        }
        setPistas(recuperadas);
        if (cortinillaGuardada) setCortinilla(cortinillaGuardada);
        setCargandoPistas(false);
      })
      .catch(() => {
        if (cancelado) return;
        setCargandoPistas(false);
        setAviso("No se han podido recuperar las pistas guardadas en este navegador.");
      });

    return () => {
      cancelado = true;
      for (const url of urlsCreadas) fabricaUrl.revokeObjectURL(url);
    };
  }, [ventana]);

  // El fondo se pide a Storage al abrir la ventana, en los DOS aparatos:
  // es lo que hace que la imagen subida en el Mac aparezca también en el
  // móvil (antes vivía en IndexedDB y por eso no aparecía).
  useEffect(() => {
    let cancelado = false;
    leerFondo()
      .then((fondo) => {
        if (!cancelado) setFondoPropio(fondo);
      })
      .catch(() => {
        // Un fondo que no carga no es motivo para dar la lata en plena
        // boda: la ventana se queda con el acabado elegido y ya está.
      });
    return () => {
      cancelado = true;
    };
  }, []);

  useEffect(() => {
    setFondoListo(false);
    if (!fondoPropio?.url) return undefined;
    let cancelado = false;
    const imagen = new (ventana?.Image || Image)();
    imagen.onload = () => {
      if (!cancelado) setFondoListo(true);
    };
    imagen.onerror = () => {
      if (!cancelado) setAviso("La imagen de fondo no se ha podido cargar. La ventana sigue con el acabado elegido.");
    };
    imagen.src = fondoPropio.url;
    return () => {
      cancelado = true;
      imagen.onload = null;
      imagen.onerror = null;
    };
  }, [fondoPropio, ventana]);

  // Reloj en vivo: refresca cada 15s (suficiente para un indicador que
  // se mide en minutos, y no repinta la ventana sin parar).
  useEffect(() => {
    const id = setInterval(() => setAhora(new Date()), 15000);
    return () => clearInterval(id);
  }, []);

  // ---------- Estado respecto al horario previsto ----------
  // UN SOLO indicador que cambia de aspecto según el momento (el
  // usuario lo dejó claro: no son tres cosas distintas, es uno que
  // cambia). Compara la hora real con la ventana del bloque elegido.
  const estadoReloj = useMemo(() => {
    const inicio = minutosDesdeMedianoche(horas[seleccionado]);
    const dura = Number(bloques[seleccionado]?.duracionMin) || 0;
    const fin = inicio + dura;
    const real = ahora.getHours() * 60 + ahora.getMinutes();
    if (real < inicio) {
      return { tipo: "antes", texto: `Empieza en ${inicio - real} min`, detalle: `Previsto a las ${horas[seleccionado]}` };
    }
    if (real <= fin) {
      return { tipo: "enHora", texto: "En hora", detalle: `Este bloque termina a las ${horas[seleccionado + 1] || "—"}` };
    }
    return {
      tipo: "retraso",
      texto: `${real - fin} min de retraso`,
      detalle: `El bloque "${bloques[seleccionado]?.texto || ""}" debía terminar a las ${horas[seleccionado + 1] || "—"}`,
    };
  }, [ahora, seleccionado, horas, bloques]);

  // ---------- Acciones reales (solo las ejecuta el reproductor) ----------
  const aplicarVolumen = useCallback((porcentaje) => {
    setVolumen(porcentaje);
    setSilenciado(false);
    // Durante un cruce no se toca el volumen a mano: el propio fundido
    // lee el valor nuevo en su siguiente paso y lo respeta.
    if (!fundidoRef.current && audioRef.current) audioRef.current.volume = porcentajeAVolumen(porcentaje);
  }, []);

  // ---------- Subir/bajar volumen manteniendo pulsado ----------
  // A petición del usuario (2026-08-31): con pasos del 2%, ir de 80 a 40
  // exigía 20 toques. Ahora un toque suelto da un paso, y si se mantiene
  // pulsado sigue avanzando solo, paso a paso.
  useEffect(() => {
    volumenRef.current = volumen;
  }, [volumen]);
  useEffect(() => {
    silenciadoRef.current = silenciado;
  }, [silenciado]);

  const darPasoVolumen = useCallback(
    (direccion) => {
      const siguiente = ajustarPorcentaje(volumenRef.current, direccion);
      if (siguiente === volumenRef.current) return; // ya está en el tope
      volumenRef.current = siguiente;
      if (esReproductor) {
        aplicarVolumen(siguiente);
      } else {
        setVolumen(siguiente);
        setSilenciado(false);
        enviarOrdenRef.current?.("volumen", siguiente);
      }
    },
    [esReproductor, aplicarVolumen]
  );

  const pararRepeticion = useCallback(() => {
    clearTimeout(repeticionRef.current.espera);
    clearInterval(repeticionRef.current.ciclo);
    repeticionRef.current = { espera: null, ciclo: null };
    ajustandoVolumenRef.current = false;
  }, []);

  // Primer paso al instante, y si se sigue pulsando (400ms), arranca la
  // repetición cada 120ms -- lo bastante rápido para recorrer la escala
  // sin que se escape de las manos.
  const empezarRepeticion = useCallback(
    (direccion) => {
      pararRepeticion();
      ajustandoVolumenRef.current = true;
      darPasoVolumen(direccion);
      repeticionRef.current.espera = setTimeout(() => {
        repeticionRef.current.ciclo = setInterval(() => darPasoVolumen(direccion), CICLO_REPETIR);
      }, ESPERA_REPETIR);
    },
    [darPasoVolumen, pararRepeticion]
  );

  useEffect(() => pararRepeticion, [pararRepeticion]);

  const alternarSilencio = useCallback(() => {
    setSilenciado((estabaSilenciado) => {
      if (estabaSilenciado) {
        if (audioRef.current) audioRef.current.volume = porcentajeAVolumen(volumenPrevio);
        setVolumen(volumenPrevio);
        return false;
      }
      setVolumenPrevio(volumen);
      if (audioRef.current) audioRef.current.volume = 0;
      return true;
    });
  }, [volumen, volumenPrevio]);

  const sonarCortinilla = useCallback(() => {
    if (!cortinillaRef.current || !cortinilla) return;
    // La cortinilla sigue al volumen general. Antes se quedaba con el
    // que hubiera en el primer clic de la noche y no se movía de ahí:
    // bajar la música al 30% dejaba la cortinilla atronando al 70, y
    // silenciar no la callaba.
    //
    // ⚠️ Iba a `volumenRef.current * 0.85`, con la intención de dejarla
    // "un punto por debajo" de la música. Pero ese 0,85 se aplicaba al
    // PORCENTAJE, antes de la curva perceptual, y al elevarse al cubo se
    // convertía en un 61% de amplitud: un tercio menos, no un punto.
    // Mismo error que tenía el fundido cruzado (ver volumenesDeCruce en
    // lib/volumen.js) -- un factor sobre el porcentaje no es un factor
    // sobre lo que se oye.
    //
    // Ahora va al mismo volumen que la música. El usuario la reportaba
    // "muy bajita" el 2026-09-16, y además desde el cruce de igual
    // potencia la cama de música suena a plena energía durante toda la
    // transición: la cortinilla tiene que competir con eso.
    cortinillaRef.current.volume = porcentajeAVolumen(
      silenciadoRef.current ? 0 : porcentajeCortinilla(volumenRef.current, realceRef.current)
    );
    cortinillaRef.current.currentTime = 0;
    cortinillaRef.current.play().catch(() => {});
  }, [cortinilla]);

  // Sube o baja el realce de la cortinilla y la hace sonar al momento:
  // esto se afina de oído, y tener que provocar un cambio de bloque
  // para escuchar cada ajuste haría el afinado insufrible.
  const cambiarRealce = useCallback(
    (pasos) => {
      const siguiente = Math.min(
        REALCE_CORTINILLA_MAXIMO,
        Math.max(REALCE_CORTINILLA_MINIMO, realceRef.current + pasos)
      );
      if (siguiente === realceRef.current) return;
      realceRef.current = siguiente;
      persistEvento({ ...evento, cortinillaRealce: siguiente });
      sonarCortinilla();
    },
    [evento, persistEvento, sonarCortinilla]
  );

  const reproducir = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !audio.src) return;
    audio
      .play()
      .then(() => setSonando(true))
      .catch(() => setAviso("El navegador no ha dejado sonar. Pulsa play aquí en el Mac una vez."));
  }, []);

  // Guarda dónde va el bloque que suena ahora mismo. Se llama siempre
  // ANTES de cambiar de pista o de pausar.
  const anotarPosicion = useCallback((indice) => {
    const audio = audioRef.current;
    if (audio == null || indice == null) return;
    const segundos = audio.currentTime || 0;
    setPosiciones((previas) => ({ ...previas, [indice]: segundos }));
  }, []);

  const pausar = useCallback(() => {
    anotarPosicion(bloqueSonando);
    // Si se pausa en mitad de un cruce, el que salía se calla ya: dejar
    // dos pistas apagándose solas después de pulsar pausa sería raro.
    cortarFundidoRef.current?.();
    audioRef.current?.pause();
    setSonando(false);
  }, [anotarPosicion, bloqueSonando]);

  const saltarSegundos = useCallback((segundos) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = Math.max(0, Math.min(audio.duration || 0, audio.currentTime + segundos));
    setPosicion(audio.currentTime);
  }, []);

  // Solo MIRAR otro bloque: no toca el sonido en absoluto. Lo que esté
  // sonando sigue sonando, en su mismo minuto.
  const verBloque = useCallback((indice) => {
    setSeleccionado(indice);
    setAviso("");
  }, []);

  // ---------- Fundido cruzado ----------
  // Cuánto dura el solape: lo que dure la cortinilla, con topes (ver
  // duracionCruce en lib/volumen.js).
  const duracionFundido = useCallback(() => duracionCruce(cortinillaRef.current?.duration), []);

  // Termina de golpe el fundido que hubiera: el que salía se calla y el
  // que entra se queda a su volumen. Se llama antes de empezar otro y
  // antes de cualquier gesto que mande sobre el sonido (pausa, volumen).
  const cortarFundido = useCallback(() => {
    const fundido = fundidoRef.current;
    if (!fundido) return;
    clearInterval(fundido.temporizador);
    fundido.saliente.pause();
    fundidoRef.current = null;
    const entrante = audioRef.current;
    if (entrante) entrante.volume = porcentajeAVolumen(silenciadoRef.current ? 0 : volumenRef.current);
  }, []);

  cortarFundidoRef.current = cortarFundido;

  const empezarFundido = useCallback(
    (saliente, entrante) => {
      cortarFundido();
      const total = duracionFundido();
      // Con cortinilla las dos pistas se apartan del centro para dejarle
      // su momento; sin ella se cruzan a igual potencia, que no deja
      // hueco. Ver volumenesDeCruce en lib/volumen.js.
      const hayCortinilla = Boolean(cortinillaRef.current && cortinilla);
      const paso = 60;
      const empezado = Date.now();
      // El volumen objetivo se lee en CADA paso, no se calcula una vez:
      // así, si alguien toca el volumen (o silencia) en mitad del cruce,
      // el fundido lo respeta en vez de pelearse con él.
      const temporizador = setInterval(() => {
        const avance = Math.min(1, (Date.now() - empezado) / total);
        const objetivo = silenciadoRef.current ? 0 : volumenRef.current;
        // La conversión perceptual se hace UNA vez, sobre el volumen al
        // que tienen que llegar; el reparto entre las dos pistas lo hace
        // la curva de igual potencia. Hacerlo al revés (convertir la
        // rampa) era el fallo que dejaba un agujero en mitad del cruce
        // -- ver volumenesDeCruce en lib/volumen.js.
        const { saliente: vSale, entrante: vEntra } = volumenesDeCruce(
          porcentajeAVolumen(objetivo),
          avance,
          hayCortinilla
        );
        saliente.volume = vSale;
        entrante.volume = vEntra;
        if (avance >= 1) cortarFundido();
      }, paso);
      fundidoRef.current = { temporizador, saliente };
    },
    [cortarFundido, duracionFundido, cortinilla]
  );

  // Poner a sonar un bloque: suena la cortinilla y entra su pista. Es el
  // gesto con más riesgo de todo el invento (cambiar la fuente de un
  // <audio> ya desbloqueado) -- por eso el paso 1 existe: para probarlo
  // de verdad, no para suponerlo. Si ese bloque YA es el que suena, no
  // se recarga nada (eso lo reiniciaría desde cero, que era justo el
  // fallo que reportó el usuario).
  const reproducirBloque = useCallback(
    (indice) => {
      setAviso("");
      const actual = audioRef.current;
      const siguiente = pistas[indice];
      if (!siguiente) return;

      // Ese bloque YA es el que suena: solo reanudar, sin recargar nada
      // (recargar lo devolvería al principio, que fue un fallo real).
      if (bloqueSonando === indice && actual?.src) {
        actual
          .play()
          .then(() => setSonando(true))
          .catch(() => setAviso("El navegador no ha dejado reanudar. Pulsa play aquí en el Mac."));
        return;
      }

      // El bloque que estaba sonando se queda anotado donde iba, para
      // poder retomarlo más tarde sin volver a empezar. Se anota AHORA,
      // en el momento del gesto, no al acabar el fundido: el cruce es
      // decoración, lo que el usuario dejó a medias es este segundo.
      anotarPosicion(bloqueSonando);
      cortarFundido();

      // El elemento que entra es el que NO está sonando.
      const entrante = actual === audioUnoRef.current ? audioDosRef.current : audioUnoRef.current;
      if (!entrante) return;

      sonarCortinilla();
      entrante.src = siguiente.url;
      // Empieza mudo si hay algo con lo que cruzarse; si no hay nada
      // sonando, entra directamente a su volumen (nadie quiere esperar
      // dos segundos a que suba la primera pista de la noche).
      const hayQueCruzar = Boolean(actual && !actual.paused);
      entrante.volume = hayQueCruzar ? 0 : porcentajeAVolumen(silenciado ? 0 : volumen);

      // Si este bloque ya se había escuchado a medias, se retoma ahí. El
      // salto real se hace al cargar los metadatos (más abajo, en
      // onLoadedMetadata): antes de eso el navegador ignora currentTime.
      const guardada = posicionesRef.current[indice] || 0;
      reanudarEnRef.current = guardada;
      audioRef.current = entrante;
      setPosicion(guardada);
      setBloqueSonando(indice);
      entrante
        .play()
        .then(() => {
          setSonando(true);
          // El anterior NO se para aquí: se va apagando mientras este
          // sube, y la cortinilla suena por encima de los dos.
          if (hayQueCruzar) empezarFundido(actual, entrante);
        })
        .catch(() => {
          setSonando(false);
          setAviso("El navegador ha bloqueado el cambio de pista. Pulsa play aquí en el Mac.");
        });
    },
    [pistas, silenciado, volumen, sonarCortinilla, bloqueSonando, anotarPosicion, cortarFundido, empezarFundido]
  );

  // ---------- Canal de mando ----------
  // Ojo: este componente se repinta con cada refresco de datos, y
  // useMandoMusica guarda estos callbacks en refs que actualiza en cada
  // render -- así que aquí NO hay closures obsoletas: siempre se ejecuta
  // la versión más reciente, con el estado actual.
  const alRecibirOrden = useCallback(
    (payload) => {
      if (!esReproductor) return; // un mando ignora las órdenes de otro mando
      const { accion, valor } = payload || {};
      if (accion === "play") reproducir();
      else if (accion === "pausa") pausar();
      else if (accion === "alternar") {
        // El botón grande hace lo que toca según lo que estés mirando:
        // si miras el bloque que ya suena, pausa/reanuda sin reiniciar;
        // si miras otro, lo pone a sonar (con su cortinilla).
        if (valor != null && valor !== bloqueSonando) reproducirBloque(valor);
        else if (sonando) pausar();
        else reproducirBloque(valor ?? bloqueSonando ?? 0);
      } else if (accion === "pedirEstado") {
        // Un mando acaba de conectarse y no sabe nada: estos mensajes no
        // se guardan en ningún sitio, así que quien llega tarde no
        // recibe lo ya anunciado. Se le contesta con la foto completa.
        publicarEstadoRef.current?.();
      } else if (accion === "bloque") verBloque(valor);
      else if (accion === "reproducirBloque") reproducirBloque(valor);
      else if (accion === "saltar") saltarSegundos(valor);
      else if (accion === "volumen") aplicarVolumen(valor);
      else if (accion === "silencio") alternarSilencio();
      else if (accion === "cortinilla") sonarCortinilla();
      else if (accion === "ajustesMicro") fijarAjustesMicroRef.current?.(valor);
    },
    [esReproductor, sonando, bloqueSonando, reproducir, pausar, verBloque, reproducirBloque, saltarSegundos, aplicarVolumen, alternarSilencio, sonarCortinilla]
  );

  // El mando pinta lo que de verdad está haciendo el Mac, no lo que
  // supone -- si alguien toca el Mac a mano, el móvil se entera igual.
  const alRecibirEstado = useCallback(
    (estado) => {
      if (esReproductor) return; // el reproductor es la fuente, no escucha
      if (!estado) return;
      setSeleccionado(estado.bloque ?? 0);
      setBloqueSonando(estado.bloqueSonando ?? null);
      setSonando(Boolean(estado.sonando));
      // Mientras se mantiene pulsado −/+, el volumen que manda el Mac se
      // ignora: si no, el latido de cada 3s daría un tirón hacia atrás
      // justo mientras estás ajustando.
      if (!ajustandoVolumenRef.current) {
        setVolumen(estado.volumen ?? 70);
        setSilenciado(Boolean(estado.silenciado));
      }
      setPosicion(estado.posicion ?? 0);
      setDuracion(estado.duracion ?? 0);
      setPistas(estado.pistas || {});
      setPosiciones(estado.posiciones || {});
      if (estado.micro && Date.now() > ajustandoMicroHastaRef.current) {
        const llegados = normalizarAjustesMicro(estado.micro);
        setAjustesMicro((previos) => (JSON.stringify(previos) === JSON.stringify(llegados) ? previos : llegados));
      }
    },
    [esReproductor]
  );

  // ---------- Micrófono de emergencia (v119) ----------
  // El móvil manda la voz y el ordenador que suena la pone por los
  // altavoces (lib/useMicrofonoEvento.js). Mientras suena, la música baja a
  // un tercio y, al cerrar, vuelve a donde estaba si nadie la ha tocado.
  const bajadaMicroRef = useRef(null);
  const alEmpezarMicro = useCallback(() => {
    if (silenciadoRef.current) return;
    const antes = volumenRef.current;
    const bajo = Math.round(antes * factorBajada(ajustesMicroRef.current.bajada));
    bajadaMicroRef.current = { antes, bajo };
    aplicarVolumen(bajo);
  }, [aplicarVolumen]);
  const alTerminarMicro = useCallback(() => {
    const bajada = bajadaMicroRef.current;
    bajadaMicroRef.current = null;
    if (bajada && volumenRef.current === bajada.bajo && !silenciadoRef.current) aplicarVolumen(bajada.antes);
  }, [aplicarVolumen]);
  // La «Bajada de la música» cambiada con el micro abierto: se nota ya.
  useEffect(() => {
    const bajada = bajadaMicroRef.current;
    if (!bajada || volumenRef.current !== bajada.bajo) return;
    const bajo = Math.round(bajada.antes * factorBajada(ajustesMicro.bajada));
    if (bajo === bajada.bajo) return;
    bajadaMicroRef.current = { antes: bajada.antes, bajo };
    aplicarVolumen(bajo);
  }, [ajustesMicro.bajada, aplicarVolumen]);
  // En el ordenador que suena: se guardan y se aplican.
  const fijarAjustesMicro = useCallback((nuevos) => {
    const limpios = normalizarAjustesMicro(nuevos);
    setAjustesMicro(limpios);
    guardarAjustesMicro(limpios);
  }, []);
  fijarAjustesMicroRef.current = fijarAjustesMicro;
  // El canal se abre más abajo: las señales salen por esta ref.
  const enviarSenalRef = useRef(null);
  const enviarSenalMicro = useCallback((senal) => enviarSenalRef.current?.(senal), []);
  const microEmisor = useMicroEmisor({ enviarSenal: enviarSenalMicro, ventana });
  const microReceptor = useMicroReceptor({
    enviarSenal: enviarSenalMicro,
    ventana,
    activo: esReproductor,
    audio: microAudioRef,
    contexto: microContextoRef,
    ajustes: ajustesMicro,
    alEmpezar: alEmpezarMicro,
    alTerminar: alTerminarMicro,
  });
  const alRecibirSenal = (senal) => {
    microEmisor.alSenal(senal);
    microReceptor.alSenal(senal);
  };

  const { conectado, estadoCanal, detalleCanal, hayReproductor, hayMando, reproductoresOtros, enviarOrden, enviarEstado, enviarSenal } = useMandoMusica({
    onOrden: alRecibirOrden,
    onEstado: alRecibirEstado,
    onSenal: alRecibirSenal,
    rol,
    apagado: soloPantalla,
  });
  enviarSenalRef.current = enviarSenal;
  // El aparato que le falta a este para poder trabajar: el mando espera
  // al ordenador y el ordenador espera al mando.
  const estaElOtro = esReproductor ? hayMando : hayReproductor;
  // Dos ordenadores que suenan a la vez (v102.2, él: «dos MacBook a la vez
  // con el multimedia… con el mando, ahí se bloqueó»): los dos obedecen cada
  // orden y los dos mandan su estado, que en el mando se pisan cada 2 s. Solo
  // puede sonar uno: el segundo ya no puede elegirlo, y si aun así coinciden
  // (los dos a la vez), se avisa en todos.
  const hayDosReproductores = reproductoresOtros + (esReproductor ? 1 : 0) >= 2;
  const TEXTO_YA_SUENA_OTRO = "Ya hay otro ordenador que reproduce el audio, y solo puede haber uno: con dos, el mando no sabe a cuál hacer caso. En este, quita «Audio»: deja «Vídeo» o «Solo mando».";

  // El reproductor informa de su estado: al cambiar algo relevante, y
  // además cada 2s mientras suena (para que la barra de progreso del
  // móvil avance sola).
  const publicarEstado = useCallback(() => {
    if (!esReproductor) return;
    enviarEstado({
      bloque: seleccionado,
      bloqueSonando,
      sonando,
      volumen,
      silenciado,
      posicion,
      duracion,
      // Redondeadas: al mando le sobra el segundo exacto, y así el
      // mensaje del latido se queda en unos pocos bytes.
      posiciones: Object.fromEntries(Object.entries(posiciones).map(([i, seg]) => [i, Math.round(seg)])),
      // Solo los nombres, nunca las URLs: son direcciones de memoria
      // locales del Mac, no significan nada en otro aparato.
      pistas: Object.fromEntries(Object.entries(pistas).map(([i, p]) => [i, { nombre: p.nombre }])),
      // Los de la ruedita del micro (v119.2), para que el mando los vea.
      micro: ajustesMicro,
    });
  }, [esReproductor, seleccionado, bloqueSonando, sonando, volumen, silenciado, posicion, duracion, posiciones, pistas, ajustesMicro, enviarEstado]);

  useEffect(() => {
    enviarOrdenRef.current = enviarOrden;
  }, [enviarOrden]);

  useEffect(() => {
    publicarEstadoRef.current = publicarEstado;
    publicarEstado();
  }, [publicarEstado]);

  // Latido: el reproductor repite su estado cada 3 segundos, suene o no.
  // Es la red de seguridad del problema de fondo -- estos mensajes no se
  // guardan, así que un mando que se conecte tarde (o que se quede sin
  // cobertura un rato y vuelva) no recibiría nada nunca. Con esto, como
  // mucho tarda 3 segundos en enterarse de todo, sin depender de que
  // alguien toque algo en el Mac.
  useEffect(() => {
    if (!esReproductor) return;
    const id = setInterval(() => publicarEstadoRef.current?.(), 3000);
    return () => clearInterval(id);
  }, [esReproductor]);

  // Y el mando, en cuanto se conecta, pide la foto completa en vez de
  // esperar al siguiente latido -- así aparece todo al instante.
  useEffect(() => {
    if (esReproductor || !conectado) return;
    enviarOrden("pedirEstado");
  }, [esReproductor, conectado, enviarOrden]);

  useEffect(() => {
    if (!esReproductor || !sonando) return;
    const id = setInterval(() => {
      const audio = audioRef.current;
      if (audio) setPosicion(audio.currentTime);
    }, 2000);
    return () => clearInterval(id);
  }, [esReproductor, sonando]);

  // ---------- Mantener el Mac despierto mientras suena ----------
  // ⚠️ `ventana.navigator`, nunca `navigator` a secas (ver cabecera).
  useEffect(() => {
    if (!esReproductor || !sonando || !ventana?.navigator?.wakeLock) return;
    let cancelado = false;
    ventana.navigator.wakeLock
      .request("screen")
      .then((lock) => {
        if (cancelado) lock.release().catch(() => {});
        else wakeLockRef.current = lock;
      })
      .catch(() => {
        // Sin permiso o no soportado: no es crítico, solo significa que
        // el Mac podría dormirse si nadie lo toca.
      });
    return () => {
      cancelado = true;
      wakeLockRef.current?.release().catch(() => {});
      wakeLockRef.current = null;
    };
  }, [esReproductor, sonando, ventana]);

  // ---------- Aviso al cerrar la ventana ----------
  // Antes había una X propia en la cabecera con su aviso, pero eso
  // dejaba DOS botones de cerrar (el del sistema operativo va aparte, y
  // no se puede quitar desde una página web). A petición del usuario
  // (2026-08-31) se quitó el nuestro y el aviso pasa aquí: el navegador
  // pregunta antes de cerrar de verdad.
  //
  // Solo cuando hay algo que perder -- es decir, cuando este aparato es
  // el que suena y hay música puesta. Un mando se cierra sin preguntar
  // nada: la música sigue en el ordenador igualmente.
  //
  // Ojo: el texto lo pone el navegador, no nosotros (hace años que no
  // dejan personalizarlo, para que nadie escriba mensajes engañosos).
  // Lo único que podemos decidir es SI pregunta o no.
  useEffect(() => {
    if (!ventana || !esReproductor || bloqueSonando == null) return;
    const avisarAntesDeCerrar = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    ventana.addEventListener("beforeunload", avisarAntesDeCerrar);
    return () => ventana.removeEventListener("beforeunload", avisarAntesDeCerrar);
  }, [ventana, esReproductor, bloqueSonando]);

  // ---------- El primer clic: declara el ordenador Y desbloquea el audio ----------
  // Devuelve si ha podido (con otro ordenador sonando, no).
  const declararReproductor = () => {
    if (reproductoresOtros > 0) {
      setAviso(TEXTO_YA_SUENA_OTRO);
      return false;
    }
    setRol("reproductor");
    setAviso("");
    // Se "tocan" los dos elementos dentro del propio gesto real, para
    // que el navegador les conceda permiso a los dos de una vez.
    // Los CUATRO: las dos pistas que se turnan, la cortinilla y la voz
    // del micrófono de emergencia (v119).
    for (const ref of [audioUnoRef, audioDosRef, cortinillaRef, microAudioRef]) {
      const el = ref.current;
      if (!el) continue;
      el.volume = porcentajeAVolumen(volumen);
      const intento = el.play();
      if (intento?.then) intento.then(() => el.pause()).catch(() => {});
    }
    try {
      const Contexto = (ventana || window).AudioContext || (ventana || window).webkitAudioContext;
      if (Contexto && !microContextoRef.current) microContextoRef.current = new Contexto();
      microContextoRef.current?.resume?.().catch(() => {});
    } catch {
      // Sin él, la voz suena igual, sin subirla.
    }
    return true;
  };

  // «Listo» en la pregunta del ordenador, dentro del propio clic: el audio
  // se desbloquea y la pantalla de la tele se abre (fuera del clic, Safari
  // las bloquea, CLAUDE.md 2.2).
  const confirmarPapel = () => {
    if (!papelElegido(papel)) return;
    if (papel.audio) {
      if (!declararReproductor()) return;
    } else {
      setRol("mando");
      setAviso("");
    }
    recordarPapel(papel);
    setPapelConfirmado(papel);
    if (papel.video) {
      // Solo Vídeo: a su parte, la que va a manejar.
      if (!papel.audio) setParte("video");
      if (!abrirVentanaPantalla()) {
        preguntar({
          titulo: "El navegador no deja abrir la pantalla",
          texto: "Permite las ventanas emergentes para esta web y pulsa Vídeo → «Abrir la pantalla».",
          soloAviso: true,
        });
      }
    }
  };

  // Elegir un archivo lo guarda TAMBIÉN en el navegador, no solo en
  // memoria -- así sigue ahí la próxima vez que se abra la ventana, sin
  // tener que buscarlo otra vez en el disco.
  const elegirArchivo = (indice) => (e) => {
    const archivo = e.target.files?.[0];
    if (!archivo) return;
    const url = (ventana?.URL || URL).createObjectURL(archivo);
    if (indice === "cortinilla") setCortinilla({ nombre: archivo.name, url });
    else setPistas((previas) => ({ ...previas, [indice]: { nombre: archivo.name, url } }));
    setAviso("");
    guardarPista(indice, archivo).catch(() =>
      setAviso(`"${archivo.name}" suena ahora, pero no se ha podido guardar para la próxima vez (¿espacio del navegador?).`)
    );
  };

  // La papelera de cada pista y de la cortinilla (v117, su boceto 2): se
  // borra la copia que guarda el navegador; el archivo del Mac, no. Si es
  // la que suena, antes se para: sin archivo no puede seguir.
  const quitarArchivo = (indice) => {
    if (indice === "cortinilla") setCortinilla(null);
    else {
      if (bloqueSonando === indice && sonando) pausar();
      setPistas((previas) => {
        const quedan = { ...previas };
        delete quedan[indice];
        return quedan;
      });
    }
    borrarPista(indice).catch(() => setAviso("No se ha podido borrar del navegador: vuelve a probar."));
  };
  const papeleraArchivo = (indice, nombre) => (
    <BotonQuitar
      borrar
      data-quitar-pista={indice}
      titulo={`Eliminar «${nombre}» de este ordenador`}
      pregunta={{
        titulo: `¿Eliminar «${nombre}» de este ordenador?`,
        texto: "Se borra la copia guardada en Multimedia. El archivo de tu Mac no se toca: se puede volver a elegir.",
        rotulo: "Sí, eliminar",
      }}
      onClick={() => quitarArchivo(indice)}
    />
  );

  // ---------- Aspecto ----------
  // Lo de la parte que se ve, salvo que se diga otra.
  const cambiarAspecto = (cambios, cual = parte) => {
    setAspectos((previos) => {
      const nuevo = { ...previos[cual], ...cambios };
      guardarAspecto(nuevo, cual);
      return { ...previos, [cual]: nuevo };
    });
  };

  // Mover un panel un puesto antes o después entre los que se ven: las
  // flechas del asa, para quien no quiera arrastrar.
  const moverPanel = (cual, visibles, clave, direccion) => {
    const orden = [...visibles];
    const desde = orden.indexOf(clave);
    const hasta = desde + direccion;
    if (desde < 0 || hasta < 0 || hasta >= orden.length) return;
    orden.splice(hasta, 0, orden.splice(desde, 1)[0]);
    ordenarPaneles(cual)(orden);
  };

  // Cada intento de subida lleva su propia ficha. Si se abandona (botón
  // "Dejarlo"), la ficha cambia y la respuesta que llegue tarde se
  // descarta: sin esto, una subida abandonada podía volver a los diez
  // minutos y cambiar el fondo sola.
  const intentoFondoRef = useRef(0);

  const elegirFondo = (e) => {
    const archivo = e.target.files?.[0];
    // El <input file> conserva el archivo elegido: sin vaciarlo, elegir
    // dos veces el mismo no dispara ningún cambio y parece que se ha
    // colgado otra vez.
    e.target.value = "";
    if (!archivo) return;
    const intento = ++intentoFondoRef.current;
    setSubiendoFondo(true);
    setAviso("");
    subirFondo(archivo, ventana || undefined)
      .then((fondo) => {
        if (intento !== intentoFondoRef.current) return;
        setFondoPropio(fondo);
        // Se pone de fondo en el acto: quien elige una imagen quiere
        // verla, no tener que ir a activarla en otro sitio.
        cambiarAspecto({ fondoPropioActivo: true });
      })
      .catch((error) => {
        if (intento !== intentoFondoRef.current) return;
        setAviso(
          `No se ha podido poner la imagen: ${error?.message || error}` +
            (String(error?.message || "").toLowerCase().includes("bucket")
              ? " — falta ejecutar en Supabase el bloque de SQL del almacén 'musica-fondo'."
              : "")
        );
      })
      .finally(() => {
        if (intento === intentoFondoRef.current) setSubiendoFondo(false);
      });
  };

  // Para una imagen subida ANTES de que la app las redujera al subir
  // (o subida desde otro sitio): se descarga, se reduce y se vuelve a
  // subir, sin tener que buscar el archivo original.
  const optimizarFondo = () => {
    if (!fondoPropio) return;
    const intento = ++intentoFondoRef.current;
    setSubiendoFondo(true);
    setAviso("");
    fetch(fondoPropio.url)
      .then((r) => r.blob())
      .then((blob) => new (ventana?.File || File)([blob], fondoPropio.nombre, { type: blob.type }))
      .then((archivo) => subirFondo(archivo, ventana || undefined))
      .then((fondo) => {
        if (intento !== intentoFondoRef.current) return;
        setFondoPropio(fondo);
      })
      .catch((error) => {
        if (intento !== intentoFondoRef.current) return;
        setAviso(`No se ha podido optimizar la imagen: ${error?.message || error}`);
      })
      .finally(() => {
        if (intento === intentoFondoRef.current) setSubiendoFondo(false);
      });
  };

  // No cancela la petición (Supabase no lo permite), pero devuelve la
  // ventana a un estado usable en vez de dejarla colgada en "subiendo".
  const dejarDeSubirFondo = () => {
    intentoFondoRef.current += 1;
    setSubiendoFondo(false);
    setAviso("Subida abandonada. Puedes volver a intentarlo o seguir con un acabado normal.");
  };

  const quitarFondoPropio = () => {
    setFondoPropio(null);
    cambiarAspecto({ fondoPropioActivo: false });
    borrarFondo().catch(() => {});
  };

  // Un gesto en la interfaz: si este aparato es el que suena, lo hace;
  // si es un mando, lo manda por el canal. Así los botones son los
  // mismos en los dos sitios, sin duplicar la pantalla.
  const hacer = (accion, valor) => () => {
    if (esReproductor) {
      alRecibirOrden({ accion, valor });
      return;
    }
    // Adelanto local: el mando cambia su vista al instante, sin esperar
    // a que el Mac conteste. Sin esto, tocar un bloque tardaba en
    // responder lo que durase la ida y vuelta.
    if (accion === "bloque") setSeleccionado(valor);
    enviarOrden(accion, valor);
  };


  // ---------- Paleta y sistema visual de esta ventana ----------
  // Repaso de pulido (2026-08-31) + COMPACTACIÓN (2026-09-01).
  //
  // El problema que resuelve la compactación: en el móvil había que
  // hacer SCROLL para llegar al volumen o al play. En una fiesta, de
  // pie y con una mano, eso no vale -- lo esencial tiene que caber en
  // una pantalla. Tres fusiones lo consiguen sin quitar nada:
  //   1. El reloj y su estado se meten en la cabecera (era una tarjeta
  //      entera de ~85px solo para decir la hora).
  //   2. El volumen pasa de tres filas (rótulo / barra / botones) a UNA
  //      sola: silencio + barra + % + menos + más.
  //   3. En el reproductor, el nombre del bloque y los tiempos comparten
  //      línea con la barra de progreso, y el chip de salto se sube a la
  //      fila de los botones en vez de ocupar una fila propia.
  //
  // Reglas de estilo que se mantienen del repaso anterior:
  // - UN solo dorado macizo: el botón de play.
  // - Tres niveles de peso: acción > navegación > información.
  // - Radios y sombras constantes; nada que se toque baja de 44px.
  // El acabado sale del tema elegido (lib/temasMusica.js): cada uno es
  // una PALETA COMPLETA, no solo un color de fondo -- sobre el champán
  // claro, el texto crema del verde anodizado no se leería. El chasis
  // sigue siendo el mismo objeto de metal en los cuatro: banda más
  // clara arriba (donde da la luz) y oscurecido hacia abajo.
  const T = TEMAS_MUSICA[aspecto.tema] || TEMAS_MUSICA.anodizado;
  // La foto solo se pinta si está ELEGIDA en el catálogo de acabados.
  // Antes bastaba con haberla subido, y eso era medio problema; el otro
  // medio era el velo, tan opaco (0.72-0.86) que tapaba la foto casi
  // por completo -- de ahí que subirla pareciera no hacer nada
  // (2026-09-01). Ahora el velo es mucho más liviano y se abre en el
  // centro: carga arriba y abajo, donde están la cabecera y los mandos,
  // y deja ver la foto en medio.
  const conFoto = !!fondoPropio && fondoListo && aspecto.fondoPropioActivo;
  // Con foto puesta manda ELLA, no el acabado: el usuario quería que su
  // imagen vistiera la app entera (2026-09-01), no que se combinara con
  // otro acabado por debajo. Lo único que hay que decirle a la ventana
  // es si esa imagen es clara u oscura, para poner el texto y los
  // mandos del color contrario.
  const claro = conFoto ? !!aspecto.imagenClara : T.claro;
  const VELO_FOTO = claro
    ? "linear-gradient(178deg, rgba(255,252,244,0.60) 0%, rgba(255,252,244,0.28) 45%, rgba(222,210,184,0.66) 100%)"
    : "linear-gradient(178deg, rgba(10,18,14,0.58) 0%, rgba(10,18,14,0.26) 45%, rgba(5,10,8,0.68) 100%)";
  // ⚠️ La foto se pinta UNA sola vez, en el chasis, y los paneles y las
  // teclas se quedan TRANSLÚCIDOS para que se vea a través de ellos.
  // Antes cada pieza llevaba su propia copia (`url(...)` en el panel, en
  // cada una de las 9 teclas, en los botones de volumen...): el
  // navegador tenía que decodificar y reescalar la misma imagen quince
  // veces, y con un PNG pesado eso dejaba la ventana en blanco al
  // abrirla. Además, así el relieve y los bordes son lo que separa una
  // pieza de otra -- que es justo el aspecto de estar tallado en la
  // misma plancha.
  const materialPanel = conFoto
    ? claro
      ? "linear-gradient(180deg, rgba(255,253,247,0.62), rgba(246,240,228,0.50))"
      : "linear-gradient(180deg, rgba(10,16,13,0.55), rgba(6,11,9,0.68))"
    : null;
  const materialTecla = (activa) =>
    claro
      ? `linear-gradient(180deg, rgba(255,255,255,${activa ? 0.80 : 0.66}) 0%, rgba(255,255,255,${activa ? 0.46 : 0.34}) 48%, rgba(90,74,44,0.20) 100%)`
      : `linear-gradient(180deg, rgba(255,255,255,${activa ? 0.28 : 0.18}) 0%, rgba(0,0,0,${activa ? 0.26 : 0.36}) 48%, rgba(0,0,0,0.52) 100%)`;
  const P = {
    fondo: conFoto ? `${VELO_FOTO}, url("${fondoPropio.url}") center / cover no-repeat` : T.fondo,
    // Los paneles NO son un velo sobre el fondo: cada tema trae su
    // propio color y su propio borde (ver lib/temasMusica.js), porque
    // con un velo genérico un panel sobre champán y el champán eran
    // casi el mismo color y no se veía dónde empezaba el mando.
    // Sobre una foto, un panel translúcido deja de contrastar: enseña
    // la foto en vez del chasis, y cada zona de la imagen le cambia el
    // color. Con foto puesta, los paneles se vuelven opacos.
    panel: conFoto ? materialPanel : T.panel,
    panelVivo: conFoto ? (claro ? "rgba(255, 255, 255, 0.94)" : "rgba(32, 45, 37, 0.88)") : T.panelVivo,
    bordePanel: conFoto ? (claro ? "rgba(90, 74, 44, 0.38)" : "rgba(255, 255, 255, 0.22)") : T.bordePanel,
    linea: T.linea,
    texto: conFoto ? (claro ? "#20262C" : "#F4F1EA") : T.texto,
    tenue: conFoto ? (claro ? "rgba(32, 38, 44, 0.66)" : "rgba(244, 241, 234, 0.66)") : T.tenue,
    oro: T.oro,
    // Latón pulido, no amarillo plano: claro arriba, quiebro a medio
    // camino y oscuro abajo -- ese quiebro es lo que el ojo lee como
    // "reflejo sobre metal".
    oroRelleno: T.oroRelleno,
    mando: T.mando,
    oscuro: T.oscuro,
  };
  const RELIEVE = claro
    ? "inset 0 1px 0 rgba(255,255,255,0.55), 0 8px 20px rgba(90,74,44,0.18)"
    : "inset 0 1px 0 rgba(255,255,255,0.07), 0 10px 26px rgba(0,0,0,0.32)";
  const SUAVE = "all .18s ease";

  // ---------- Materiales ----------
  // TECLA: pieza que sobresale. Degradado propio (claro arriba, oscuro
  // abajo) + filo de luz en el borde superior y filo oscuro en el
  // inferior. Eso es literalmente un bisel, y es lo que separa "botón
  // de metal" de "rectángulo de color".
  const tecla = (activa) =>
    claro
      ? {
          // Sobre chasis claro, una tecla se ve porque es MÁS blanca
          // que el fondo y lleva su propio canto marcado -- al revés
          // que sobre metal oscuro, donde se ve porque es más clara.
          background: conFoto
            ? materialTecla(activa)
            : activa
              ? "linear-gradient(180deg, #FFFFFF 0%, #F6F1E6 48%, #D8CDB6 100%)"
              : "linear-gradient(180deg, #FDFBF6 0%, #EDE7DA 48%, #CFC5AE 100%)",
          boxShadow: activa
            ? "inset 0 1px 0 rgba(255,255,255,1), inset 0 -2px 4px rgba(90,74,44,0.28), 0 6px 14px rgba(70,58,36,0.30)"
            : "inset 0 1px 0 rgba(255,255,255,0.95), inset 0 -2px 3px rgba(90,74,44,0.2), 0 4px 10px rgba(70,58,36,0.22)",
          border: `1px solid ${activa ? T.oro : T.bordePanel}`,
        }
      : {
          background: conFoto
            ? materialTecla(activa)
            : activa
              ? "linear-gradient(180deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.17) 45%, rgba(0,0,0,0.14) 100%)"
              : "linear-gradient(180deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.09) 45%, rgba(0,0,0,0.18) 100%)",
          boxShadow: activa
            ? "inset 0 1px 0 rgba(255,255,255,0.55), inset 0 -2px 3px rgba(0,0,0,0.42), 0 6px 16px rgba(0,0,0,0.5)"
            : "inset 0 1px 0 rgba(255,255,255,0.34), inset 0 -2px 3px rgba(0,0,0,0.36), 0 4px 12px rgba(0,0,0,0.4)",
          border: `1px solid ${activa ? T.oro : "rgba(255,255,255,0.14)"}`,
        };

  // HUECO: lo contrario -- una zona rehundida en el chasis, como el
  // visor de un equipo. Sombra hacia DENTRO y un filo claro abajo (la
  // luz que rebota en el borde inferior del hueco).
  const hueco = {
    background: claro ? "rgba(120,96,56,0.16)" : "rgba(0,0,0,0.28)",
    boxShadow: claro
      ? "inset 0 2px 4px rgba(120,96,56,0.32), inset 0 -1px 0 rgba(255,255,255,0.7)"
      : "inset 0 2px 5px rgba(0,0,0,0.5), inset 0 -1px 0 rgba(255,255,255,0.07)",
  };

  const esMovil = rol === "mando";
  const M = esMovil
    ? { base: 16, bloque: 78, nombre: 17, hora: 11, play: 76, playIcono: 30, salto: 56, silencio: 48, reloj: 17, titulo: 17, texto: 14, etiqueta: 10.5, ancho: 520 }
    : { base: 14, bloque: 70, nombre: 15, hora: 10, play: 64, playIcono: 26, salto: 50, silencio: 44, reloj: 16, titulo: 16, texto: 13, etiqueta: 10, ancho: 900 };

  // El borde es la mitad del contraste: sin él, un panel claro sobre un
  // fondo claro se difumina y no se ve dónde acaba la pieza.
  const tarjeta = { background: P.panel, borderRadius: 18, boxShadow: RELIEVE, border: `1px solid ${P.bordePanel}` };
  const etiqueta = {
    fontSize: M.etiqueta,
    letterSpacing: "0.12em",
    textTransform: "uppercase",
    color: P.tenue,
    fontWeight: 600,
  };
  const cifra = { fontFamily: "'IBM Plex Mono', monospace", fontVariantNumeric: "tabular-nums" };
  // El botón grande de reproducir y el relleno de la barra de avance: los
  // de la música y los del vídeo (PanelVideo, v113.2), una sola pieza.
  // Mando de latón torneado: el reflejo no está centrado sino arriba a la
  // izquierda (de donde viene la luz en todo el resto de la pantalla), y
  // el aro fino claro remata el canto de la pieza.
  const materialPlay = {
    background: P.mando,
    border: "1px solid rgba(255,240,205,0.55)",
    boxShadow: "inset 0 2px 3px rgba(255,255,255,0.5), inset 0 -3px 5px rgba(0,0,0,0.32), 0 8px 20px rgba(0,0,0,0.45)",
  };
  const rellenoAvance = { background: "linear-gradient(180deg, #F0DDA9, #C29A5E)", boxShadow: "0 0 6px rgba(217,183,120,0.5)" };

  // Los tres colores del reloj tienen versión clara y oscura: el verde
  // menta que se lee sobre verde anodizado desaparece sobre champán.
  const colorEstado = (claro
    ? { enHora: "#2E7D4F", retraso: "#B3303E", antes: "rgba(46,38,24,0.45)" }
    : { enHora: "#7FC99A", retraso: "#E88C97", antes: "rgba(242,237,227,0.45)" })[estadoReloj.tipo];

  const barrasEcualizador = (alto, ancho, color) => (
    <span className="flex items-end gap-1" style={{ height: alto, flexShrink: 0 }}>
      {[0, 1, 2, 3].map((barra) => (
        <span
          key={barra}
          className={sonando ? "ecualizador-barra rounded-sm" : "rounded-sm"}
          style={{
            width: ancho,
            height: alto,
            background: color,
            opacity: sonando ? 0.95 : 0.4,
            transform: sonando ? undefined : "scaleY(0.4)",
            transformOrigin: "bottom center",
            animationDelay: `${barra * 0.16}s`,
          }}
        />
      ))}
    </span>
  );

  const cuadriculaBloques = (
    // `minmax(0, 1fr)`: una columna nunca pasa de su tercio. Con `1fr` a
    // secas, un nombre largo ("Sentar invitados y Cena", tres líneas)
    // pedía más alto, la proporción lo convertía en más ancho, y la
    // rejilla pisaba la tarjeta de al lado (él, captura de v56).
    <div ref={rejillaRef} className="grid gap-3" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
      {bloques.map((b, i) => {
        const esActual = i === seleccionado;
        const suenaAqui = i === bloqueSonando;
        const yaPaso = minutosDesdeMedianoche(horas[i]) < ahora.getHours() * 60 + ahora.getMinutes();
        return (
          <button
            key={i}
            onClick={hacer("bloque", i)}
            className={`relative flex flex-col items-center justify-center gap-1 p-2${suenaAqui ? " bloque-sonando" : ""}`}
            style={{
              // Rectángulo suave, no cuadrado: se le quita poca altura
              // (0.82 del ancho) -- a petición del usuario, 2026-09-01.
              // De paso el conjunto ocupa menos alto sin encoger la
              // letra ni perder superficie donde tocar.
              aspectRatio: "1 / 0.82",
              minHeight: M.bloque,
              // Ancho = su columna, siempre; y todos los de una fila, del
              // alto del más alto (un nombre largo ya no deja uno distinto).
              width: "100%",
              alignSelf: "stretch",
              borderRadius: 14,
              transition: SUAVE,
              ...tecla(esActual),
              // El bloque ya pasado se atenúa, pero menos sobre chasis
              // claro: ahí un 0.4 lo dejaba casi borrado del todo.
              opacity: !esActual && yaPaso && !suenaAqui ? (claro ? 0.55 : 0.4) : 1,
            }}
          >
            <span className="absolute" style={{ top: 7, left: 8, ...cifra, fontSize: M.hora, color: P.tenue }}>
              {horas[i]}
            </span>
            {/* Arriba a la derecha, dos avisos distintos en el mismo
                sitio: el punto tenue dice "tiene pista", y el punto con
                aro dice "lo dejaste a medias, seguirá donde estaba". */}
            {pistas[i] && !suenaAqui && (
              <span
                className="absolute rounded-full"
                style={{
                  top: 8,
                  right: 8,
                  width: 6,
                  height: 6,
                  background: P.oro,
                  opacity: posiciones[i] > 3 ? 1 : 0.75,
                  boxShadow: posiciones[i] > 3 ? `0 0 0 3px ${claro ? "rgba(122,92,36,0.28)" : "rgba(217,183,120,0.3)"}` : "none",
                }}
                title={posiciones[i] > 3 ? `Pausado en ${formatearTiempo(posiciones[i])} — seguirá desde ahí` : "Tiene pista"}
              />
            )}
            <span
              className="text-center"
              style={{ fontSize: M.nombre, fontWeight: 600, lineHeight: 1.12, letterSpacing: "-0.01em", color: esActual ? P.texto : P.tenue }}
            >
              {b.texto || `Bloque ${i + 1}`}
            </span>
            {suenaAqui && barrasEcualizador(12, 3, P.oro)}
          </button>
        );
      })}
    </div>
  );

  // Barra fina: solo aparece cuando estás mirando un bloque distinto al
  // que suena. Antes ocupaba 72px con dos líneas de texto; ahora una
  // sola línea basta, porque el nombre ya se lee en el ecualizador que
  // late arriba, en su propio bloque.
  const avisoOtroSonando =
    bloqueSonando != null && !mirandoElQueSuena ? (
      <button
        onClick={hacer("bloque", bloqueSonando)}
        className="w-full flex items-center gap-2.5 px-3"
        style={{ minHeight: 46, borderRadius: 12, background: P.panelVivo, border: `1px solid ${P.oro}`, color: P.texto, transition: SUAVE }}
      >
        {barrasEcualizador(14, 3, P.oro)}
        <span className="flex-1 text-left truncate" style={{ fontSize: M.texto }}>
          {sonando ? "Suena " : "En pausa "}
          <strong style={{ fontWeight: 600 }}>{bloques[bloqueSonando]?.texto || `Bloque ${bloqueSonando + 1}`}</strong>
        </span>
        <span style={{ ...etiqueta, color: P.oro, flexShrink: 0 }}>Ir</span>
      </button>
    ) : null;

  const reproductor = (
    // Mismo motivo que en controlVolumen: llena el alto que le mida el
    // efecto de armonía visual (flex: 1), y centra su contenido dentro.
    <div
      className="px-4 pt-3 pb-4 flex flex-col justify-center"
      style={{ ...tarjeta, flex: 1 }}
    >
      {pistaActual ? (
        <>
          {/* Nombre del bloque y tiempos en la MISMA línea: antes eran
              tres filas (rótulo, nombre de archivo, tiempos). */}
          <div className="flex items-baseline justify-between gap-3 mb-2">
            <span className="truncate" style={{ fontSize: M.texto + 1, fontWeight: 600 }}>
              {bloques[seleccionado]?.texto || `Bloque ${seleccionado + 1}`}
            </span>
            <span style={{ ...cifra, fontSize: M.texto - 1, color: P.tenue, flexShrink: 0 }}>
              {mirandoElQueSuena
                ? `${formatearTiempo(posicion)} / ${formatearTiempo(duracion)}`
                : posiciones[seleccionado] > 3
                  ? `pausado en ${formatearTiempo(posiciones[seleccionado])}`
                  : "sin sonar"}
            </span>
          </div>

          {/* Visor rehundido, como el display de un equipo de audio: la
              barra va DENTRO del hueco, no pintada encima. */}
          <div className="rounded-full mb-4" style={{ ...hueco, height: 7, overflow: "hidden", padding: 1 }}>
            <div
              className="rounded-full"
              style={{
                height: 5,
                width: mirandoElQueSuena && duracion ? `${Math.min(100, (posicion / duracion) * 100)}%` : 0,
                ...rellenoAvance,
                transition: "width .9s linear",
              }}
            />
          </div>

          {/* Transporte y chip de salto en la MISMA fila: el chip ya no
              se lleva una fila entera para él solo. */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <button
                onClick={hacer("saltar", -salto)}
                title={`Atrás ${salto} segundos`}
                aria-label={`Atrás ${salto} segundos`}
                className="flex items-center justify-center"
                style={{ width: M.salto, height: M.salto, borderRadius: 14, ...tecla(false), color: P.texto, transition: SUAVE }}
              >
                <ChevronsLeft size={esMovil ? 22 : 19} />
              </button>
              <button
                onClick={hacer("alternar", seleccionado)}
                className="rounded-full flex items-center justify-center"
                style={{
                  width: M.play,
                  height: M.play,
                  ...materialPlay,
                  transition: SUAVE,
                }}
                title={mirandoElQueSuena ? (sonando ? "Pausar" : "Reanudar") : `Poner "${bloques[seleccionado]?.texto || ""}"`}
              >
                {mirandoElQueSuena && sonando ? (
                  <Pause size={M.playIcono} fill={P.oscuro} color={P.oscuro} />
                ) : (
                  <Play size={M.playIcono} fill={P.oscuro} color={P.oscuro} style={{ marginLeft: 4 }} />
                )}
              </button>
              <button
                onClick={hacer("saltar", salto)}
                title={`Adelante ${salto} segundos`}
                aria-label={`Adelante ${salto} segundos`}
                className="flex items-center justify-center"
                style={{ width: M.salto, height: M.salto, borderRadius: 14, ...tecla(false), color: P.texto, transition: SUAVE }}
              >
                <ChevronsRight size={esMovil ? 22 : 19} />
              </button>
            </div>

            <div className="flex flex-col items-end gap-1.5" style={{ flexShrink: 0 }}>
              {saltoAbierto ? (
                <div className="flex flex-col gap-1">
                  {SALTOS.map((s) => (
                    <button
                      key={s}
                      onClick={() => {
                        setSalto(s);
                        setSaltoAbierto(false);
                      }}
                      className="rounded-full px-2.5"
                      style={{
                        minHeight: 30,
                        fontSize: M.texto - 1,
                        fontWeight: 600,
                        transition: SUAVE,
                        ...(s === salto ? { background: P.oro, color: P.oscuro } : { background: P.panelVivo, color: P.texto }),
                      }}
                    >
                      {s < 60 ? `${s}s` : "1min"}
                    </button>
                  ))}
                </div>
              ) : (
                <>
                  <button
                    onClick={() => setSaltoAbierto(true)}
                    className="rounded-full px-3"
                    style={{ minHeight: 34, ...etiqueta, transition: SUAVE }}
                    title="Cambiar cuánto salta"
                  >
                    ±{salto < 60 ? `${salto}s` : "1m"}
                  </button>
                  {cortinilla && (
                    <button
                      onClick={hacer("cortinilla")}
                      className="rounded-full flex items-center justify-center"
                      style={{ width: 34, height: 34, background: P.panelVivo, color: P.oro, transition: SUAVE }}
                      title="Lanzar la cortinilla" aria-label="Lanzar la cortinilla"
                    >
                      <Radio size={16} />
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </>
      ) : (
        <div className="flex flex-col items-center gap-2 py-6 text-center">
          <Music size={24} style={{ color: P.tenue }} />
          <p style={{ color: P.tenue, fontSize: M.texto }}>
            {esReproductor ? "Este bloque no tiene pista todavía" : "Este bloque no tiene pista (se eligen en el Mac)"}
          </p>
        </div>
      )}
    </div>
  );

  // Bajar (-1) y Subir (+1). Mantener pulsado sigue repitiendo paso a
  // paso: es lo que evita la subida brusca de volumen.
  const botonVolumen = (direccion) => (
    <button
      onPointerDown={(e) => {
        e.preventDefault();
        empezarRepeticion(direccion);
      }}
      onPointerUp={pararRepeticion}
      onPointerLeave={pararRepeticion}
      onPointerCancel={pararRepeticion}
      onContextMenu={(e) => e.preventDefault()}
      className="flex-1 flex flex-col items-center justify-center"
      style={{
        minHeight: M.play - 4,
        borderRadius: 14,
        ...tecla(false),
        color: P.texto,
        touchAction: "manipulation",
        userSelect: "none",
        WebkitUserSelect: "none",
        transition: SUAVE,
      }}
      title={`${direccion < 0 ? "Bajar" : "Subir"} ${PASO_VOLUMEN}% (mantén pulsado para seguir)`}
    >
      <span style={{ fontSize: esMovil ? 26 : 22, fontWeight: 600, lineHeight: 1 }}>{direccion < 0 ? "−" : "+"}</span>
      <span style={{ ...etiqueta, color: P.tenue }}>{direccion < 0 ? "Bajar" : "Subir"}</span>
    </button>
  );

  // Volumen en DOS filas, con la misma altura que el reproductor de al
  // lado -- así los dos paneles quedan a la par, colocados en horizontal
  // o en vertical (petición del usuario, 2026-09-01):
  //   1. Silenciar pegado a la izquierda de la barra, como antes.
  //   2. Bajar y Subir, grandes, con el porcentaje en medio.
  // De ahí que la fila de abajo mida `M.play - 4`: es lo que hace falta
  // para igualar el alto del botón de play y su fila.
  const controlVolumen = (
    // flex: 1: cuando el panel recibe un alto mínimo medido (ver el
    // efecto de armonía visual), la tarjeta lo llena; si su contenido
    // necesita más, el panel crece. Sin alto asignado, ocupa lo justo.
    <div className="flex flex-col gap-3 px-3 py-3" style={{ ...tarjeta, flex: 1 }}>
      <div className="flex items-center gap-2.5">
        <button
          onClick={hacer("silencio")}
          className="flex items-center justify-center"
          style={{
            width: M.silencio,
            height: M.silencio,
            borderRadius: 14,
            ...tecla(false),
            ...(silenciado ? ENCENDIDO_ROJO : {}),
            color: silenciado ? LETRA_SOBRE_ROJO : P.oro,
            flexShrink: 0,
            transition: SUAVE,
          }}
          title={silenciado ? "Quitar el silencio" : "Silenciar"}
        >
          {silenciado ? <VolumeX size={esMovil ? 21 : 18} /> : <Volume2 size={esMovil ? 21 : 18} />}
        </button>
        <input
          type="range"
          min="0"
          max="100"
          step={PASO_VOLUMEN}
          value={silenciado ? 0 : volumen}
          onChange={(e) => {
            const v = Number(e.target.value);
            if (esReproductor) aplicarVolumen(v);
            else enviarOrden("volumen", v);
          }}
          className="flex-1 min-w-0"
          style={{ accentColor: P.oro, height: 30 }}
        />
      </div>

      <div className="flex items-stretch gap-2.5">
        {botonVolumen(-1)}
        {/* El porcentaje va entre los dos botones, como el visor de un
            equipo: es el único sitio donde no le roba altura a nada. */}
        <div className="flex items-center justify-center rounded-xl" style={{ ...hueco, width: esMovil ? 84 : 76, flexShrink: 0 }}>
          <span style={{ ...cifra, fontSize: M.texto + 5, fontWeight: 600, color: silenciado ? P.tenue : P.texto }}>
            {silenciado ? "—" : `${volumen}%`}
          </span>
        </div>
        {botonVolumen(1)}
      </div>

      {/* Cuánto destaca la cortinilla sobre la música. Solo en el
          reproductor: es un ajuste de una vez, de oído, y el número se
          guarda en el evento para poder consultarlo desde fuera.
          Mismas columnas que la fila de arriba (botones al ancho que
          sobre, visor de 76/84 en medio) para que los +/- y las cifras
          queden en la misma vertical -- a petición del usuario. */}
      {esReproductor && cortinilla && (
        <>
          {/* La raya, con su propio aire por arriba y por abajo: con el
              gap de la columna a secas quedaba pegada a los botones. */}
          <div style={{ height: 1, background: P.linea, marginTop: 6, marginBottom: 6 }} />
          <span style={{ ...etiqueta, textAlign: "center" }}>Cortinilla sobre la música</span>
          <div className="flex items-stretch gap-2.5">
            <button
              onClick={() => cambiarRealce(-5)}
              className="flex-1 flex items-center justify-center"
              style={{ minHeight: 40, borderRadius: 14, ...tecla(false), color: P.texto, transition: SUAVE }}
              title="Que destaque menos"
            >
              <span style={{ fontSize: esMovil ? 22 : 19, fontWeight: 600, lineHeight: 1 }}>−</span>
            </button>
            <div
              className="flex items-center justify-center rounded-xl"
              style={{ ...hueco, width: esMovil ? 84 : 76, flexShrink: 0 }}
            >
              <span style={{ ...cifra, fontSize: M.texto + 1, fontWeight: 600, color: P.texto }}>
                {realceCortinilla > 0 ? `+${realceCortinilla}` : realceCortinilla}
              </span>
            </div>
            <button
              onClick={() => cambiarRealce(5)}
              className="flex-1 flex items-center justify-center"
              style={{ minHeight: 40, borderRadius: 14, ...tecla(false), color: P.texto, transition: SUAVE }}
              title="Que destaque más"
            >
              <span style={{ fontSize: esMovil ? 22 : 19, fontWeight: 600, lineHeight: 1 }}>+</span>
            </button>
          </div>
        </>
      )}
    </div>
  );

  // Solo en el Mac, y PLEGADA por defecto: se usa una vez, la semana
  // antes de la boda, no en directo.
  const gestionPistas = (
    <div style={tarjeta}>
      <button
        onClick={() => setPistasAbierto((a) => !a)}
        className="w-full flex items-center justify-between px-4"
        style={{ minHeight: 48, color: P.texto }}
      >
        <span style={etiqueta}>Pistas por bloque</span>
        <span className="flex items-center gap-2" style={{ fontSize: M.texto - 1, color: P.tenue }}>
          {cargandoPistas ? "cargando…" : `${Object.keys(pistas).length}/${bloques.length}`}
          <ChevronDown size={16} style={{ transform: pistasAbierto ? "rotate(180deg)" : "none", transition: SUAVE }} />
        </span>
      </button>
      {pistasAbierto && (
        <div className="px-3 pb-3">
          <div style={{ maxHeight: 240, overflowY: "auto" }}>
            {bloques.map((b, i) => (
              // La papelera, a la izquierda del todo (lejos del pulgar) y
              // fuera de la etiqueta: tocarla no abre el selector de archivos.
              // Sin pista, su hueco, para que todo quede en columna.
              <div
                key={i}
                className="flex items-center gap-2.5 px-2"
                style={{ minHeight: 38, borderRadius: 10, background: i === seleccionado ? P.panelVivo : "transparent", transition: SUAVE }}
              >
                <span className="flex items-center justify-center" style={{ width: 24, flexShrink: 0 }}>
                  {pistas[i] && papeleraArchivo(i, pistas[i].nombre)}
                </span>
                <label className="flex-1 min-w-0 flex items-center gap-3 cursor-pointer" style={{ minHeight: 38, fontSize: M.texto, color: P.texto }}>
                  <span style={{ ...cifra, fontSize: 11, color: P.tenue, width: 36, flexShrink: 0 }}>{horas[i]}</span>
                  <span style={{ width: 76, flexShrink: 0, fontWeight: 500 }}>{b.texto || `Bloque ${i + 1}`}</span>
                  <span className="flex-1 truncate" style={{ color: pistas[i] ? P.texto : P.tenue }}>
                    {pistas[i] ? pistas[i].nombre : "sin pista"}
                  </span>
                  <Upload size={15} style={{ color: P.oro, flexShrink: 0, opacity: 0.8 }} />
                  <input type="file" accept="audio/*" onChange={elegirArchivo(i)} className="sr-only" />
                </label>
              </div>
            ))}
          </div>
          <div
            className="flex items-center gap-2.5 px-2 mt-2"
            style={{ background: P.panelVivo, borderRadius: 12, minHeight: 44, transition: SUAVE }}
          >
            {cortinilla && (
              <span className="flex items-center justify-center" style={{ width: 24, flexShrink: 0 }}>
                {papeleraArchivo("cortinilla", cortinilla.nombre)}
              </span>
            )}
            <label className={`flex-1 min-w-0 flex items-center gap-2.5 cursor-pointer ${cortinilla ? "" : "px-1"}`} style={{ color: P.texto, minHeight: 44, fontSize: M.texto }}>
              <Radio size={16} style={{ flexShrink: 0, color: P.oro }} />
              <span className="truncate">{cortinilla ? `Cortinilla: ${cortinilla.nombre}` : "Elegir cortinilla"}</span>
              <input type="file" accept="audio/*" onChange={elegirArchivo("cortinilla")} className="sr-only" />
            </label>
          </div>
        </div>
      )}
    </div>
  );

  // ---------- Aspecto: acabado, disposición y orden ----------
  // Un panel flotante como «Acciones» de la Lista (v116.5, él: «copiar la
  // ventana auxiliar flotante de la lista de invitados… pero en
  // horizontal»): el mismo MenuFlotante persistente, con los acabados en
  // fila. Se queda abierto mientras se elige —el cambio se ve detrás—, se
  // arrastra por su barra y se cierra con su X o con la paleta. Lo elegido
  // viste Audio y Vídeo (v115.9) y el propio panel (v116.7, él: «la propia
  // ventana debería de cambiar con la selección»): su fondo, sus teclas y
  // sus letras son las del acabado.
  const casilla = { flex: 1, minWidth: 0, borderRadius: 12, padding: "6px 3px 5px", display: "flex", flexDirection: "column", alignItems: "center", gap: 4, ...tecla(false), color: P.texto, transition: SUAVE };
  const muestra = { width: 40, height: 28, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", border: `1px solid ${P.bordePanel}` };
  const nombreCasilla = { fontSize: TIPO.micro + 1, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "100%" };
  const pastilla = (activa) => ({ borderRadius: R.redondo, padding: "6px 12px", fontSize: TIPO.pequeno + 1, fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 6, whiteSpace: "nowrap", transition: SUAVE, ...(activa ? { background: P.oro, color: P.oscuro } : { ...tecla(false), color: P.texto }) });
  const ayudaPanel = { fontSize: TIPO.pequeno, color: P.tenue };
  const elegida = { border: `2px solid ${P.oro}`, padding: "5px 2px 4px" };
  // Los nombres, cortos: caben cinco en el móvil («Verde», no «Verde anodizado»).
  const nombreCorto = (t) => t.nombre.split(" ")[0];
  // ---------- Ajustes del micro (v119.2) ----------
  // La ruedita junto a «Micro»: cuatro líneas con − y +, el número en
  // medio, como el volumen de la música. En el ordenador que suena se
  // aplican y se guardan; desde el mando van como una orden.
  const puedeAjustarMicro = esReproductor || hayReproductor;
  const cambiarAjustesMicro = (nuevos) => {
    if (esReproductor) return fijarAjustesMicro(nuevos);
    setAjustesMicro(normalizarAjustesMicro(nuevos));
    ajustandoMicroHastaRef.current = Date.now() + 1500;
    enviarOrden("ajustesMicro", normalizarAjustesMicro(nuevos));
  };
  const FILAS_AJUSTES_MICRO = [
    { clave: "volumen", texto: "Volumen del micro" },
    { clave: "filtro", texto: "Filtro de eco" },
    { clave: "graves", texto: "Cortar graves" },
    { clave: "bajada", texto: "Bajada de la música" },
  ];
  const teclaAjuste = { height: 38, borderRadius: 11, ...tecla(false), color: P.texto, display: "flex", alignItems: "center", justifyContent: "center", transition: SUAVE };
  const contenidoAjustesMicro = () => (
    <div className="px-1.5 pb-2" data-panel-ajustes-micro>
      {!puedeAjustarMicro && (
        <p className="pt-1.5" style={{ fontSize: TIPO.pequeno, color: P.texto }}>
          Falta el ordenador que reproduce el sonido: los ajustes se guardan en él.
        </p>
      )}
      {/* Columnas fijas, las mismas en las cuatro (norma 6). */}
      <div className="grid items-center gap-x-1.5 gap-y-1.5 pt-1.5" style={{ gridTemplateColumns: "1fr 38px 74px 38px" }}>
        {FILAS_AJUSTES_MICRO.map(({ clave, texto }) => (
          <Fragment key={clave}>
            <span style={{ fontSize: TIPO.pequeno + 1, fontWeight: 600, color: P.texto, whiteSpace: "nowrap" }}>{texto}</span>
            <button
              data-ajuste-micro={`${clave}-menos`}
              onClick={() => cambiarAjustesMicro(pasoAjusteMicro(ajustesMicro, clave, -1))}
              disabled={!puedeAjustarMicro}
              style={{ ...teclaAjuste, opacity: puedeAjustarMicro ? 1 : 0.5 }}
              aria-label={`${texto}: menos`}
            >
              <Minus size={16} />
            </button>
            <span
              data-valor-micro={clave}
              className="flex items-center justify-center rounded-xl"
              style={{ ...hueco, height: 38, fontSize: TIPO.pequeno + 1, fontWeight: 600, color: P.texto, whiteSpace: "nowrap" }}
            >
              {textoAjusteMicro(clave, ajustesMicro[clave])}
            </span>
            <button
              data-ajuste-micro={`${clave}-mas`}
              onClick={() => cambiarAjustesMicro(pasoAjusteMicro(ajustesMicro, clave, 1))}
              disabled={!puedeAjustarMicro}
              style={{ ...teclaAjuste, opacity: puedeAjustarMicro ? 1 : 0.5 }}
              aria-label={`${texto}: más`}
            >
              <Plus size={16} />
            </button>
          </Fragment>
        ))}
      </div>
      <details className="pt-2.5" style={ayudaPanel}>
        <summary style={{ cursor: "pointer" }}>Cómo ajustarlo</summary>
        <ul className="pt-1.5 pl-4" style={{ listStyle: "disc", lineHeight: 1.4 }}>
          <li>Se nota al momento, con el micro abierto: lo más cómodo es que alguien hable mientras se ajusta.</li>
          <li>Si rebota: sube «Cortar graves» y luego el «Filtro de eco».</li>
          <li>Si se come el principio de las palabras, baja el «Filtro de eco».</li>
          <li>Si se oye flojo, sube el «Volumen del micro»; si pita, bájalo y aléjate de los altavoces.</li>
          <li>«Bajada de la música»: cuánto baja mientras se habla, de «No baja» a «Se apaga».</li>
        </ul>
      </details>
    </div>
  );

  const contenidoAspecto = () => (
    <div className="px-1.5 pb-2" data-panel-aspecto>
      {/* Qué se configura (v117, él: «un botón que diga vídeo y configuro
          vídeo; audio y configuro audio… un único lugar de mando»). Cada
          parte guarda lo suyo; al elegirla, la ventana la enseña detrás. */}
      <div className="flex gap-1.5 pt-1.5" data-parte-aspecto>
        {[
          { clave: "audio", texto: "Audio", Icono: Music },
          { clave: "video", texto: "Vídeo", Icono: MonitorPlay },
        ].map(({ clave, texto, Icono }) => (
          <button key={clave} onClick={() => setParte(clave)} aria-pressed={parte === clave} style={{ ...pastilla(parte === clave), flex: 1, justifyContent: "center" }}>
            <Icono size={14} /> {texto}
          </button>
        ))}
      </div>
      <div className="flex gap-1.5 pt-2">
        {Object.entries(TEMAS_MUSICA).map(([clave, t]) => {
          // Con la foto puesta, el acabado NO se pinta: marcarlo como
          // elegido haría creer que se están combinando los dos.
          const esta = !conFoto && clave === aspecto.tema;
          return (
            <button key={clave} onClick={() => cambiarAspecto({ tema: clave, fondoPropioActivo: false })} style={{ ...casilla, ...(esta ? elegida : {}) }} title={t.nombre} aria-pressed={esta}>
              <span style={{ ...muestra, background: t.fondo, color: t.oro }}>{esta && <Check size={14} />}</span>
              <span style={nombreCasilla}>{nombreCorto(t)}</span>
            </button>
          );
        })}
        {/* La imagen propia, una casilla más, con su nombre; sin ninguna,
            la casilla es el propio botón de subir. */}
        {fondoPropio ? (
          <button
            onClick={() => cambiarAspecto({ fondoPropioActivo: !aspecto.fondoPropioActivo })}
            style={{ ...casilla, ...(conFoto ? elegida : {}) }}
            title={conFoto ? `Quitar "${nombreParaMostrar(fondoPropio.nombre)}"` : `Vestir la ventana con "${nombreParaMostrar(fondoPropio.nombre)}"`}
            aria-pressed={conFoto}
          >
            <span style={{ ...muestra, background: `url("${fondoPropio.url}") center / cover no-repeat`, color: "#F0DDA9" }}>{conFoto && <Check size={14} />}</span>
            <span style={nombreCasilla}>{nombreParaMostrar(fondoPropio.nombre)}</span>
          </button>
        ) : (
          <label className="cursor-pointer" style={casilla} title="Vestir la ventana con una imagen tuya">
            <span style={{ ...muestra, border: `1px dashed ${P.oro}`, color: P.oro }}>
              <ImagePlus size={18} />
            </span>
            <span style={nombreCasilla}>{subiendoFondo ? "Subiendo…" : "Mi imagen"}</span>
            <input type="file" accept="image/*" onChange={elegirFondo} className="sr-only" disabled={subiendoFondo} />
          </label>
        )}
      </div>

      {/* Con la imagen puesta: clara u oscura, de eso depende el color de
          lo de encima. Una foto no puede decidirlo sola. */}
      {conFoto && (
        <div className="flex gap-1.5 mt-2">
          {[
            { valor: false, texto: "Imagen oscura" },
            { valor: true, texto: "Imagen clara" },
          ].map((opcion) => (
            <button key={String(opcion.valor)} onClick={() => cambiarAspecto({ imagenClara: opcion.valor })} style={{ ...pastilla(!!aspecto.imagenClara === opcion.valor), flex: 1, justifyContent: "center" }}>
              {opcion.texto}
            </button>
          ))}
        </div>
      )}

      {subiendoFondo && (
        <div className="flex items-center gap-2 mt-2 px-1">
          <ImagePlus size={15} style={{ flexShrink: 0, color: P.oro }} />
          <span className="flex-1 truncate" style={ayudaPanel}>Subiendo la imagen…</span>
          <button onClick={dejarDeSubirFondo} style={pastilla(false)}>
            Dejarlo
          </button>
        </div>
      )}

      {fondoPropio && !subiendoFondo && fondoPropio.peso > PESO_EXCESIVO && (
        <div className="flex items-start gap-2 mt-2 px-1">
          <span className="flex-1" style={{ ...ayudaPanel, color: claro ? "#8E2530" : "#F0A4AC" }}>
            Esta imagen pesa {(fondoPropio.peso / (1024 * 1024)).toFixed(1)} MB: tarda en pintarse, sobre todo en el móvil.
          </span>
          <button onClick={optimizarFondo} style={pastilla(false)}>
            Optimizar
          </button>
        </div>
      )}

      {fondoPropio && !subiendoFondo && (
        <div className="flex items-center gap-1.5 mt-2">
          <label className="cursor-pointer flex-1 min-w-0" style={pastilla(false)}>
            <ImagePlus size={14} style={{ flexShrink: 0 }} />
            <span className="truncate">Cambiar la imagen</span>
            <input type="file" accept="image/*" onChange={elegirFondo} className="sr-only" disabled={subiendoFondo} />
          </label>
          <button
            onClick={() => preguntar({ titulo: "¿Borrar la imagen?", texto: "La ventana vuelve a su acabado normal.", rotulo: "Sí, borrarla", alConfirmar: quitarFondoPropio })}
            style={pastilla(false)}
            title="Borrar la imagen"
            aria-label="Borrar la imagen"
          >
            <Trash2 size={14} />
          </button>
        </div>
      )}
      {fondoPropio && aspecto.fondoPropioActivo && !fondoListo && !subiendoFondo && (
        <p className="mt-2 px-1" style={ayudaPanel}>Cargando tu imagen…</p>
      )}

      {/* Colocación de la parte elegida (v117: también Vídeo). En fila o
          en columna, solo en el ordenador: el móvil va siempre en columna. */}
      {
        // Los tres en una línea (norma de la casa): «Horizontal» y
        // «Vertical» a secas, que el icono ya lo dice.
        <div className="flex gap-1.5 mt-2">
          {!esTactil &&
            [
              { clave: "horizontal", icono: <Columns3 size={14} />, texto: "Horizontal", titulo: "Los paneles, uno al lado de otro" },
              { clave: "vertical", icono: <Rows3 size={14} />, texto: "Vertical", titulo: "Los paneles, uno debajo de otro" },
            ].map((opcion) => (
              <button key={opcion.clave} onClick={() => cambiarAspecto({ disposicion: opcion.clave })} style={{ ...pastilla(aspecto.disposicion === opcion.clave), padding: "6px 10px", flex: "1 1 auto", justifyContent: "center" }} aria-pressed={aspecto.disposicion === opcion.clave} title={opcion.titulo}>
                {opcion.icono} {opcion.texto}
              </button>
            ))}
          <button
            onClick={() => {
              setOrganizando((o) => !o);
              setOrdenandoBotones(false);
            }}
            style={{ ...pastilla(organizando), padding: "6px 10px", flex: "1 1 auto", justifyContent: "center" }}
            aria-pressed={organizando}
          >
            <GripVertical size={14} /> {organizando ? "Listo" : "Mover paneles"}
          </button>
        </div>
      }
      {organizando && (
        <p className="mt-2 px-1" style={ayudaPanel}>
          Coge un panel por su barra y arrástralo: los demás se apartan. También con las flechas.
        </p>
      )}
      {/* Los botones de Vídeo (v120): su orden y su nombre, para todos los
          dispositivos (lib/botonesVideo.js). Solo el anfitrión. */}
      {parte === "video" && data.esAnfitrion && (
        <div className="flex gap-1.5 mt-2">
          <button
            data-ordenar-botones
            onClick={() => {
              setOrdenandoBotones((o) => !o);
              setOrganizando(false);
            }}
            style={{ ...pastilla(ordenandoBotones), padding: "6px 10px", flex: "1 1 auto", justifyContent: "center" }}
            aria-pressed={ordenandoBotones}
          >
            <ListOrdered size={14} /> {ordenandoBotones ? "Listo" : "Ordenar botones"}
          </button>
        </div>
      )}
      {parte === "video" && ordenandoBotones && (
        <p className="mt-2 px-1" style={ayudaPanel}>
          Arrastra cada botón por su asa o muévelo con las flechas; el nombre se cambia escribiendo encima. Vale para todos los dispositivos.
        </p>
      )}
    </div>
  );

  // Los paneles de una parte, en su orden, en fila o en columna (v117: lo
  // mismo para Audio y para Vídeo; PanelVideo le pasa los suyos). En
  // «Mover paneles», cada uno lleva arriba su barra: se coge por ella y se
  // arrastra (lib/useOrdenArrastrable.js), o se mueve con sus flechas.
  // Fuera de ese modo no se ve nada de esto: la pantalla queda limpia.
  // `partes`: { clave: contenido } (null, el que no sale ahora);
  // `arriba`: lo que va siempre lo primero y no se mueve (los avisos).
  const colocarPaneles = (cual, partes, { arriba = null } = {}) => {
    const mover = cual === "video" ? moverVideo : moverAudio;
    const enFila = enFilaDe(cual);
    const visibles = (aspectos[cual] || aspectos.audio).orden.filter((clave) => partes[clave]);
    const Antes = enFila ? ArrowLeft : ArrowUp;
    const Despues = enFila ? ArrowRight : ArrowDown;
    const flecha = (clave, direccion, Icono, texto) => {
      const posicion = visibles.indexOf(clave);
      const tope = direccion < 0 ? posicion === 0 : posicion === visibles.length - 1;
      return (
        <button
          onClick={() => moverPanel(cual, visibles, clave, direccion)}
          disabled={tope}
          className="flex items-center justify-center"
          style={{ width: 34, height: 34, borderRadius: 10, ...tecla(false), color: P.texto, opacity: tope ? 0.35 : 1 }}
          title={texto}
          aria-label={texto}
        >
          <Icono size={15} />
        </button>
      );
    };
    return (
      <div
        className={enFila ? "flex flex-wrap gap-4 items-start" : "flex flex-col gap-2.5"}
        style={{ maxWidth: enFila ? "100%" : M.ancho, margin: "0 auto" }}
        data-paneles={cual}
      >
        {arriba}
        {visibles.map((clave) => {
          const cogido = mover.arrastrando === clave;
          return (
            <Fragment key={clave}>
              {/* Raya fina que separa los mandos de la sección de
                  pistas, con margen a los lados para que no toque los
                  bordes de la ventana -- a petición del usuario. Va
                  a ancho completo, así que además obliga a que
                  "Pistas por bloque" caiga a su propia fila. */}
              {clave === "pistas" && (
                <div className="w-full" style={{ marginTop: 14, marginBottom: 14, paddingLeft: 24, paddingRight: 24 }}>
                  <div style={{ height: 1, background: P.linea }} />
                </div>
              )}
              <div
                ref={(nodo) => {
                  if (cual === "audio") panelesRef.current[clave] = nodo;
                  mover.nodo(clave)(nodo);
                }}
                data-panel-movible={clave}
                style={{
                  position: "relative",
                  display: "flex",
                  flexDirection: "column",
                  ...(enFila
                    ? {
                        flex: `1 1 ${ANCHO_MINIMO_PANEL[clave]}px`,
                        minWidth: ANCHO_MINIMO_PANEL[clave],
                        // Altura MÍNIMA, no fija: si el contenido cabe, la
                        // tarjeta llega justo a la par de los bloques; si
                        // necesita más (el Volumen con la cortinilla, en una
                        // ventana ancha y baja), crece en vez de salirse de su
                        // tarjeta (él, captura de v56).
                        ...(cual === "audio" && alturasPanel[clave] ? { minHeight: alturasPanel[clave] } : {}),
                      }
                    : {}),
                  ...(organizando
                    ? {
                        borderRadius: 20,
                        border: `1px dashed ${P.oro}`,
                        padding: 6,
                        // Cogido, opaco y con sombra: pasa por encima de los
                        // demás sin mezclarse con ellos.
                        ...(cogido ? { background: T.fondo, boxShadow: "0 18px 44px rgba(0,0,0,0.38)" } : {}),
                      }
                    : {}),
                }}
              >
                {organizando && (
                  <div
                    {...mover.asa(clave)}
                    data-asa-panel={clave}
                    className="flex items-center gap-1 px-1 pb-1.5"
                    style={{ cursor: cogido ? "grabbing" : "grab", touchAction: "none", userSelect: "none", WebkitUserSelect: "none" }}
                    title="Arrastra para moverlo"
                  >
                    <GripVertical size={16} style={{ color: P.oro, flexShrink: 0 }} />
                    <span className="flex-1 truncate" style={etiqueta}>{NOMBRES_PANEL[clave]}</span>
                    {flecha(clave, -1, Antes, "Moverlo antes")}
                    {flecha(clave, 1, Despues, "Moverlo después")}
                  </div>
                )}
                {partes[clave]}
              </div>
            </Fragment>
          );
        })}
      </div>
    );
  };

  const avisoVisible = aviso ? (
    <p className="px-4 py-3" style={{ borderRadius: 14, background: "rgba(228,120,130,0.14)", color: claro ? "#8E2530" : "#F0A4AC", fontSize: M.texto }}>
      {aviso}
    </p>
  ) : null;

  // DOS cosas distintas, y confundirlas fue el problema: que este
  // navegador haya enganchado con Supabase (`conectado`) no significa
  // que el otro aparato esté ahí. El Mac decía "conectado" sin haberse
  // abierto siquiera el mando. Ahora la cabecera informa de lo segundo,
  // que es lo que de verdad importa, y lo primero solo sale para
  // explicar POR QUÉ no hay conexión cuando falla.
  const infoCanal = ESTADOS_CANAL[estadoCanal] || { texto: `Canal del mando: ${estadoCanal}`, grave: true };
  const avisoCanal = !conectado ? (
    <div
      className="flex items-start gap-3 px-4 py-3"
      style={{
        borderRadius: 14,
        background: infoCanal.grave ? "rgba(228,120,130,0.14)" : P.panelVivo,
        color: infoCanal.grave ? (claro ? "#8E2530" : "#F0A4AC") : P.tenue,
        fontSize: M.texto,
      }}
    >
      <WifiOff size={18} style={{ flexShrink: 0, marginTop: 2 }} />
      <span>
        <strong style={{ fontWeight: 600 }}>{infoCanal.texto}.</strong>{" "}
        {esReproductor
          ? "La música no se ve afectada: suena desde el archivo guardado en este ordenador, sin pasar por internet. Lo que no funcionará hasta que conecte es controlarla desde el móvil."
          : "Hasta que conecte, este mando no puede dar órdenes al ordenador."}{" "}
        Se reintenta solo cada pocos segundos.
        {/* El motivo exacto, tal cual lo da el navegador: sin esto, un
            fallo de canal solo se puede diagnosticar a ciegas. */}
        {detalleCanal ? (
          <em style={{ display: "block", marginTop: 4, opacity: 0.85, fontStyle: "normal", fontSize: M.texto - 2 }}>
            Detalle: {detalleCanal}
          </em>
        ) : null}
      </span>
    </div>
  ) : rol !== "sin-definir" && !estaElOtro ? (
    <div className="flex items-start gap-3 px-4 py-3" style={{ borderRadius: 14, background: P.panelVivo, color: P.tenue, fontSize: M.texto }}>
      {esReproductor ? <Smartphone size={18} style={{ flexShrink: 0, marginTop: 2 }} /> : <Speaker size={18} style={{ flexShrink: 0, marginTop: 2 }} />}
      <span>
        {esReproductor
          ? "Canal listo, pero el mando todavía no está. Abre «Multimedia» en el iPad o el móvil: entra solo como mando."
          : "Canal listo, pero el ordenador todavía no está. Abre «Multimedia» en el Mac y marca «Audio»."}
      </span>
    </div>
  ) : null;

  // Con dos que suenan, en rojo y por encima de todo: es lo que bloquea.
  const avisoDosOrdenadores = hayDosReproductores ? (
    <p data-dos-reproductores className="px-4 py-3" style={{ borderRadius: 14, background: "rgba(228,120,130,0.14)", color: claro ? "#8E2530" : "#F0A4AC", fontSize: M.texto }}>
      <strong style={{ fontWeight: 600 }}>Hay dos ordenadores reproduciendo el sonido a la vez.</strong> El mando no sabe a cuál hacer caso: cierra
      Multimedia en uno de los dos.
    </p>
  ) : null;

  // Los cuatro paneles reordenables. "pistas" solo existe en el
  // ordenador: en el móvil no se eligen archivos (la lección de la
  // primera prueba fue justo esa, que el mando no gestiona ficheros).
  const panelesVisibles = aspectos.audio.orden.filter((clave) => (clave === "pistas" ? esReproductor : PANELES.includes(clave)));

  // Mide y reparte. Se vuelve a medir con cada cambio de tamaño de la
  // ventana (ResizeObserver) y cuando cambia el número de bloques.
  const enHorizontalAhora = enFilaDe("audio");
  // Mientras se arrastra un panel no se mide: el que va cogido está
  // desplazado y daría alturas falsas. Al soltarlo, se vuelve a medir.
  const midiendoPaneles = enHorizontalAhora && !moverAudio.arrastrando;
  useEffect(() => {
    const rejilla = rejillaRef.current;
    if (!enHorizontalAhora || !rejilla) {
      setAlturasPanel((previas) => (Object.keys(previas).length ? {} : previas));
      return;
    }
    if (!midiendoPaneles) return;
    const GAP = 12; // gap-3 de Tailwind
    const medir = () => {
      const filas = Math.max(1, Math.ceil(bloques.length / 3));
      const caja = rejilla.getBoundingClientRect();
      if (!caja.height) return;
      const altoFila = (caja.height - (filas - 1) * GAP) / filas;
      // Dónde tiene que acabar cada panel, en coordenadas de pantalla.
      const finales = {
        reproductor: caja.top + Math.min(filas, 2) * altoFila + Math.min(filas - 1, 1) * GAP,
        volumen: caja.bottom,
      };
      const siguientes = {};
      for (const [clave, abajo] of Object.entries(finales)) {
        const nodo = panelesRef.current[clave];
        if (!nodo) continue;
        const alto = Math.round(abajo - nodo.getBoundingClientRect().top);
        if (alto > 80) siguientes[clave] = alto;
      }
      setAlturasPanel((previas) => {
        const igual =
          Object.keys(siguientes).length === Object.keys(previas).length &&
          Object.entries(siguientes).every(([k, v]) => previas[k] === v);
        return igual ? previas : siguientes;
      });
    };
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(rejilla);
    return () => observador.disconnect();
  }, [enHorizontalAhora, midiendoPaneles, bloques.length, panelesVisibles.join("|")]);

  const contenidoPanel = {
    bloques: (
      <div className="flex flex-col gap-2.5">
        {cuadriculaBloques}
        {avisoOtroSonando}
      </div>
    ),
    reproductor,
    volumen: controlVolumen,
    // "pistas" solo existe en el ordenador que suena: en el móvil no se
    // eligen archivos (la lección de la primera prueba fue justo esa, que
    // el mando no gestiona ficheros).
    pistas: esReproductor ? gestionPistas : null,
  };

  return (
    <div
      // mando-teclas: sus teclas se hunden al pulsarlas (index.css).
      className="flex flex-col metal-cepillado mando-teclas"
      // Sin el clic de los botones (lib/respuestaTactil.js): este aparato
      // puede estar sonando por los altavoces del local.
      data-sin-sonido-clic
      style={{
        height: "100%",
        background: P.fondo,
        fontFamily: "'Inter', sans-serif",
        fontSize: M.base,
        color: P.texto,
        // El latido del bloque que suena vive en index.css (una
        // animación no se puede escribir en línea), así que su color
        // viaja hasta allí como variable CSS.
        "--oro-latido": claro ? "rgba(122, 92, 36, 0.75)" : "rgba(217, 183, 120, 0.85)",
        "--oro-latido-tenue": claro ? "rgba(122, 92, 36, 0.2)" : "rgba(217, 183, 120, 0.22)",
        "--oro-borde": T.oro,
      }}
    >
      {/* Las DOS pistas que se turnan (ver el fundido cruzado más
          arriba) y la cortinilla. Los manejadores comprueban que el
          evento venga del elemento que manda ahora: mientras dura el
          cruce, el que se está apagando sigue lanzando los suyos y no
          debe tocar nada. */}
      {[audioUnoRef, audioDosRef].map((refPista, indice) => (
        <audio
          key={indice}
          ref={(el) => {
            refPista.current = el;
            if (el && !audioRef.current) audioRef.current = el;
          }}
          onEnded={(e) => {
            if (e.target !== audioRef.current) return;
            setSonando(false);
            // Una pista terminada NO se retoma por la mitad: se borra su
            // marca para que la próxima vez arranque desde el principio.
            if (bloqueSonando != null) setPosiciones((previas) => ({ ...previas, [bloqueSonando]: 0 }));
          }}
          onLoadedMetadata={(e) => {
            if (e.target !== audioRef.current) return;
            setDuracion(e.target.duration || 0);
            // Aquí es donde se retoma de verdad el bloque interrumpido:
            // hasta que no hay metadatos, fijar currentTime no hace nada.
            if (reanudarEnRef.current > 0) {
              e.target.currentTime = Math.min(reanudarEnRef.current, (e.target.duration || 0) - 1);
              setPosicion(e.target.currentTime);
            }
            reanudarEnRef.current = 0;
          }}
        />
      ))}
      <audio ref={cortinillaRef} src={cortinilla?.url} />
      <audio ref={microAudioRef} data-micro-evento />

      {/* Cabecera con el RELOJ dentro: la hora y el retraso ya no
          necesitan una tarjeta propia, que era pura altura perdida. */}
      <div
        className="flex items-center justify-between gap-3 px-4"
        style={{ flexShrink: 0, minHeight: 52, borderBottom: `1px solid ${P.linea}` }}
      >
        <h3 style={{ fontFamily: "'Fraunces', serif", color: P.texto, fontWeight: 600, fontSize: M.titulo, letterSpacing: "-0.01em", flexShrink: 0 }}>
          Multimedia
        </h3>
        {rol !== "sin-definir" && !soloPantalla && (
          <div className="flex items-center gap-2 min-w-0">
            <span style={{ ...cifra, fontSize: M.reloj, fontWeight: 600 }}>
              {String(ahora.getHours()).padStart(2, "0")}:{String(ahora.getMinutes()).padStart(2, "0")}
            </span>
            <span className="rounded-full" style={{ width: 6, height: 6, background: colorEstado, flexShrink: 0 }} />
            <span className="truncate" style={{ fontSize: M.texto - 1, color: P.tenue }} title={estadoReloj.detalle}>
              {estadoReloj.texto}
            </span>
          </div>
        )}
        {!soloPantalla && (
        <span className="flex items-center gap-2" style={{ flexShrink: 0 }}>
          {/* Tres estados, no dos: sin canal (tachado), canal listo pero
              solo (tenue) y los dos aparatos enlazados (dorado). */}
          <span
            className="flex items-center"
            style={{ color: !conectado ? (claro ? "#B3303E" : "#E88C97") : estaElOtro ? P.oro : P.tenue }}
            title={
              !conectado
                ? infoCanal.texto
                : estaElOtro
                  ? esReproductor
                    ? "Mando conectado"
                    : "Ordenador conectado"
                  : "Canal listo, falta el otro dispositivo"
            }
          >
            {conectado ? <Wifi size={16} /> : <WifiOff size={16} />}
          </span>
          {rol === "sin-definir" ? null : (
            <>
              {/* Qué hace este dispositivo (v115.3): el iPad y el móvil,
                  «Mando»; el ordenador, lo que eligió al entrar. */}
              <span
                data-papel-cabecera
                className="flex items-center gap-1.5 rounded-full px-2.5"
                style={{ minHeight: 28, border: `1px solid ${P.bordePanel}`, color: P.texto, fontSize: M.texto - 1, fontWeight: 600, whiteSpace: "nowrap" }}
              >
                {esReproductor ? <Speaker size={14} /> : papelConfirmado?.video ? <MonitorPlay size={14} /> : <Smartphone size={14} />}
                {esTactil ? "Mando" : textoPapel(papelConfirmado)}
              </span>
              <MenuFlotante
                anchor="bottom-left"
                persistente={{
                  titulo: "Apariencia",
                  clave: "apariencia-multimedia",
                  ancho: 380,
                  colores: { fondo: P.fondo, borde: P.oro, titulo: P.texto },
                  barra: (
                    <button
                      onClick={() => cambiarAspecto(aspectoDeFabrica(parte))}
                      className="boton-3d rounded-full flex items-center gap-1 px-2 py-1.5"
                      style={{ color: P.texto, fontSize: TIPO.pequeno, fontWeight: 600 }}
                      title="Volver al aspecto de fábrica"
                    >
                      <RotateCcw size={13} /> Restablecer
                    </button>
                  ),
                }}
                contenido={contenidoAspecto}
                render={({ ref, open, toggle }) => (
                  <button
                    ref={ref}
                    onClick={toggle}
                    className="flex items-center justify-center"
                    style={{ width: 34, height: 34, borderRadius: 10, ...tecla(open), color: open ? P.oro : P.tenue, transition: SUAVE }}
                    title="Apariencia" aria-label="Apariencia" aria-expanded={open}
                  >
                    <Palette size={16} />
                  </button>
                )}
              />
            </>
          )}
        </span>
        )}
      </div>

      {/* Audio | Vídeo | Micro (v119.1, él: «un tercer botón de cabecera…
          juntos en un mismo recuadro»), en teclas como las del resto del
          mando. Lo encendido, en rojo: la parte que se ve y el micrófono
          abierto. El ordenador, antes, dice qué hace. El micro, solo en el
          mando: el ordenador que suena es el que lo pone por los altavoces. */}
      {!soloPantalla && !eligiendoPapel && (
      <div className="px-4 pt-3" style={{ flexShrink: 0 }}>
        <div data-cabecera-partes className="flex gap-1.5" style={{ ...hueco, borderRadius: 14, padding: 4 }}>
          {[
            { clave: "audio", texto: "Audio", Icono: Music },
            { clave: "video", texto: "Vídeo", Icono: MonitorPlay },
          ].map(({ clave, texto, Icono }) => (
            <button
              key={clave}
              onClick={() => setParte(clave)}
              aria-pressed={parte === clave}
              className="flex-1 flex items-center justify-center gap-2"
              style={{
                minHeight: 44,
                borderRadius: 11,
                ...tecla(false),
                ...(parte === clave ? ENCENDIDO_ROJO : {}),
                color: parte === clave ? LETRA_SOBRE_ROJO : P.tenue,
                fontWeight: 600,
                fontSize: M.texto,
                transition: SUAVE,
              }}
            >
              <Icono size={16} /> {texto}
            </button>
          ))}
          {!esReproductor && (
            <button
              data-microfono={microEmisor.estado}
              onClick={() => (microEmisor.estado === "cerrado" ? microEmisor.abrir() : microEmisor.cerrar())}
              disabled={microEmisor.estado === "cerrado" && !hayReproductor}
              aria-pressed={microEmisor.estado === "abierto"}
              className="flex-1 flex items-center justify-center gap-2"
              style={{
                minHeight: 44,
                borderRadius: 11,
                ...tecla(microEmisor.estado === "conectando"),
                ...(microEmisor.estado === "abierto" ? ENCENDIDO_ROJO : {}),
                color: microEmisor.estado === "abierto" ? LETRA_SOBRE_ROJO : P.tenue,
                fontWeight: 600,
                fontSize: M.texto,
                opacity: microEmisor.estado === "cerrado" && !hayReproductor ? 0.5 : 1,
                transition: SUAVE,
              }}
              title={hayReproductor ? "Micrófono de emergencia: lo que oye este móvil sale por los altavoces del ordenador" : "Falta el ordenador que reproduce el sonido"}
            >
              <Mic size={16} /> {microEmisor.estado === "conectando" ? "Micro…" : "Micro"}
            </button>
          )}
          {/* La ruedita del micro (v119.2, él: «una ruedita de configuración
              para el micro»): en el mando y en el ordenador que suena. */}
          <MenuFlotante
            anchor="bottom-left"
            persistente={{
              titulo: "Ajustes del micro",
              clave: "ajustes-micro",
              ancho: 340,
              colores: { fondo: P.fondo, borde: P.oro, titulo: P.texto },
              barra: (
                <button
                  onClick={() => cambiarAjustesMicro(AJUSTES_MICRO_DE_FABRICA)}
                  disabled={!puedeAjustarMicro}
                  className="boton-3d rounded-full flex items-center gap-1 px-2 py-1.5"
                  style={{ color: P.texto, fontSize: TIPO.pequeno, fontWeight: 600 }}
                  title="Volver a los ajustes de fábrica"
                >
                  <RotateCcw size={13} /> Restablecer
                </button>
              ),
            }}
            contenido={contenidoAjustesMicro}
            render={({ ref, open, toggle }) => (
              <button
                ref={ref}
                data-ruedita-micro
                onClick={toggle}
                className="flex items-center justify-center"
                style={{ width: 44, minHeight: 44, flexShrink: 0, borderRadius: 11, ...tecla(open), color: open ? P.oro : P.tenue, transition: SUAVE }}
                title="Ajustes del micro"
                aria-label="Ajustes del micro"
                aria-expanded={open}
              >
                <Settings size={17} />
              </button>
            )}
          />
        </div>
        {!esReproductor && microEmisor.aviso && (
          <p data-aviso-micro className="mt-2" style={{ fontSize: M.texto - 1, color: P.texto, lineHeight: 1.35 }}>
            {microEmisor.aviso}
          </p>
        )}
        {esReproductor && microReceptor.escuchando && (
          <div
            data-micro-sonando
            className="flex items-center justify-center gap-2 mt-2"
            style={{ minHeight: 40, borderRadius: 14, ...ENCENDIDO_ROJO, color: LETRA_SOBRE_ROJO, fontWeight: 600, fontSize: M.texto }}
          >
            <Mic size={16} /> Suena el micrófono del móvil
          </div>
        )}
      </div>
      )}

      {parte === "video" && !eligiendoPapel && (
        <div ref={desplazableVideoRef} className="px-4 pt-3" style={{ flex: 1, overflowY: "auto", paddingBottom: HUECO_ABAJO }}>
          <PanelVideo
            P={P}
            tecla={tecla}
            tarjeta={tarjeta}
            hueco={hueco}
            cifra={cifra}
            etiqueta={etiqueta}
            rellenoAvance={rellenoAvance}
            M={M}
            SUAVE={SUAVE}
            esTactil={esTactil}
            preguntar={preguntar}
            botones={botones}
            apagadoMesas={apagadoMesas}
            estadoMarcador={estadoMarcador}
            colocar={(partes) => colocarPaneles("video", partes)}
            evento={evento}
            persistEvento={data.esAnfitrion ? persistEvento : null}
            editandoBotones={ordenandoBotones}
            desplazable={desplazableVideoRef}
          />
        </div>
      )}
      <div ref={desplazableAudioRef} className="px-4 pt-3" style={{ flex: 1, overflowY: "auto", paddingBottom: HUECO_ABAJO, display: parte === "video" && !eligiendoPapel ? "none" : undefined }}>
        {/* ¿Qué hace este ordenador? (v115.3, él): Audio y Vídeo pueden ir
            juntos; «Solo mando», solo. Sale lo de la última vez marcado. */}
        {eligiendoPapel && (
          <div className="flex flex-col gap-3" style={{ maxWidth: 460, margin: "0 auto", paddingTop: 8 }} data-pregunta-papel>
            <p className="text-center" style={{ fontFamily: "'Fraunces', serif", fontSize: M.titulo + 5, fontWeight: 600, color: P.texto }}>
              ¿Qué hace este ordenador?
            </p>
            <p className="text-center" style={{ color: P.tenue, fontSize: M.texto, marginTop: -6 }}>
              Audio y Vídeo pueden ir juntos.
            </p>
            {[
              {
                clave: "audio",
                Icono: Music,
                titulo: "AUDIO",
                texto: reproductoresOtros > 0 ? "Ya suena otro ordenador: solo puede haber uno." : "La música, por los altavoces. Solo un ordenador.",
              },
              { clave: "video", Icono: MonitorPlay, titulo: "VÍDEO", texto: "Abre la pantalla de la tele." },
              { clave: "mando", Icono: Smartphone, titulo: "Solo mando", texto: "Maneja Audio y Vídeo, sin reproducir nada." },
            ].map(({ clave, Icono, titulo, texto }) => {
              const marcada = papel[clave];
              return (
                <button
                  key={clave}
                  data-papel={clave}
                  aria-pressed={marcada}
                  onClick={() => setPapel((p) => alternarPapel(p, clave))}
                  className="flex items-center gap-3 px-4 text-left"
                  style={{ minHeight: 76, borderRadius: 18, ...tecla(marcada), ...(marcada ? { border: `2px solid ${P.oro}` } : {}), color: P.texto, transition: SUAVE }}
                >
                  <Icono size={24} style={{ color: P.oro, flexShrink: 0 }} />
                  <span className="flex flex-col flex-1 min-w-0">
                    <span style={{ fontFamily: "'Fraunces', serif", fontSize: 20, fontWeight: 600, letterSpacing: "0.02em" }}>{titulo}</span>
                    <span style={{ fontSize: 13, color: P.tenue }}>{texto}</span>
                  </span>
                  <span
                    className="flex items-center justify-center rounded-full"
                    style={{ width: 28, height: 28, flexShrink: 0, ...(marcada ? { background: P.oroRelleno, color: P.oscuro } : { border: `2px solid ${P.bordePanel}` }) }}
                  >
                    {marcada && <Check size={16} />}
                  </span>
                </button>
              );
            })}
            {/* Por qué no deja ser el que suena (ya suena otro, v102.2). */}
            {avisoVisible}
            <button
              data-confirmar-papel
              onClick={confirmarPapel}
              disabled={!papelElegido(papel)}
              className="flex items-center justify-center"
              style={{
                minHeight: 52,
                borderRadius: 16,
                background: P.oroRelleno,
                color: P.oscuro,
                boxShadow: RELIEVE,
                fontWeight: 700,
                fontSize: M.texto + 2,
                opacity: papelElegido(papel) ? 1 : 0.45,
                transition: SUAVE,
              }}
            >
              Listo
            </button>
          </div>
        )}

        {/* Los avisos van SIEMPRE los primeros y ocupan la fila entera:
            no son paneles reordenables, son cosas que hay que ver antes
            de tocar nada. La apariencia flota aparte (v116.5). */}
        {rol !== "sin-definir" &&
          colocarPaneles("audio", contenidoPanel, {
            arriba: (avisoDosOrdenadores || avisoCanal || avisoVisible) && (
              <div className="w-full flex flex-col gap-2.5" style={{ marginBottom: enHorizontalAhora ? 0 : -4 }}>
                {avisoDosOrdenadores}
                {avisoCanal}
                {avisoVisible}
              </div>
            ),
          })}
      </div>
      {ventanaPregunta}
    </div>
  );
}
