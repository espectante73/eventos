// Tablón público de novedades — página de solo lectura, sin login ni
// cuenta, accesible solo con el enlace secreto (?tablon=<token>, ver
// VentanaNovedades.jsx). Pensada para sustituir/complementar el grupo de
// WhatsApp "solo lectura" con el que el anfitrión avisa a los ya
// confirmados: se comparte UN enlace en ese grupo, y crece con él sin
// que nadie tenga que repartir enlaces nuevos.
//
// Deliberadamente independiente de useLedgerData/App.jsx: no hay rol, no
// hay sesión, nada que resolver — solo un token de solo lectura. App.jsx
// la monta ANTES de tocar nada de sesión/login en cuanto detecta
// ?tablon= en la URL (ver el routing al principio de App.jsx).
import { Fragment, useState, useEffect, useCallback, useRef } from "react";
import { Calendar, CalendarPlus, Clock, MapPin, Lock, Music, Pause, ArrowLeft, User, Check, ChevronDown, ChevronUp, Gift } from "lucide-react";
import { C, inputStyle, OP, S, T, DEDO, FONDO_VERDE, DORADO, conAlfa } from "../theme";
import { supabase } from "../supabaseClient";
import { useFichaInstalacion, fichaDelTablon } from "../lib/fichaInstalacion";
import { valorFechaEvento, valorDireccion, cuentaAtrasEvento, opcionesAnios } from "../lib/formato";
import { entrarTablon, anioDeRespuesta, respuestaGuardadaDelEnlace, esRespuestaPersonal, claveDelEnlacePersonal, NO_ENCONTRADO, ANIO_NO_COINCIDE, SOLO_PERSONAL, AVISO_ENLACE_PERSONAL, AVISO_ENLACE_GENERAL } from "../lib/tablonEntrada";
import { getClaveTablonFromUrl, getQrMesaFromUrl } from "../lib/url";
import { InfoItem } from "../components/Portada";
import { SelloCuentaAtras } from "../components/SelloCuentaAtras";
import { Boton, EnlaceTexto } from "../components/Boton";
import { NotaPrivacidad } from "../components/NotaPrivacidad";
import { SeccionPlegable } from "../components/SeccionPlegable";
import { TITULO_NOTA_PRIVACIDAD } from "../constants";
import { uid } from "../lib/id";
import { leerEvento } from "../lib/leerEvento";
import { rondasTablon, pendientesDelTablon } from "../lib/rondasTablon";
import { TeFaltaTablon } from "./TeFaltaTablon";
import { subirFotoFiesta, eliminarFotoFiesta, verificarFotoFiesta, verificarConInvitacion, marcarFotoFamilia, qrMesaDeEsteMovil, olvidarQrMesa } from "../lib/fotosFiesta";
import { TarjetaFotosFiesta } from "./TarjetaFotosFiesta";
import { TarjetaNoticia, CabeceraNoticia, CuerpoZonas, ImagenNoticia } from "./NoticiaTablon";
import { RegistroTablon } from "./RegistroTablon";
import { guardarCancionesTablon } from "../lib/cancionesTablon";
import { pedirMuestras } from "../lib/escuchar";
import { eventoDelCalendario, RUTA_CALENDARIO } from "../lib/calendario";
import { tituloZonas } from "../lib/zonasTablon";
import { preguntasDe, claveOpinionMovil, leerMiOpinion, guardarOpinion } from "../lib/encuesta";
import { TarjetaOpinion, VentanaOpinion, ResultadoEncuesta } from "./OpinionTablon";
import { useCambiosTablon } from "../lib/canalTablon";
import { leerAlbum, RENOVAR_ALBUM_MS } from "../lib/albumFiesta";
import { queAbrir, sinQueAbrir, ABRIR_FOTOS, ABRIR_ANIVERSARIO } from "../lib/emailOpinion";
import { TarjetaAlbum, VentanaAlbum } from "./AlbumTablon";
import { leerFotosAniversario } from "../lib/emailAniversario";
import { TarjetaAniversario } from "./AniversarioTablon";

const BUCKET_MUSICA = "musica-ambiental";

// Aviso de no reenviar. Existía desde agosto como una línea gris al lado
// de "Volver"; pasó a banner rojo el 2026-09-13, al ir a repartir el
// enlace a los ~140 confirmados. Se muestra en DOS sitios -- la pantalla
// de la pregunta y el tablón ya abierto -- así que vive aquí una sola
// vez: retocar el texto en un sitio y olvidar el otro es justo el fallo
// que esto evita.
//
// Lo que dice sale del enlace que tiene en la mano (él, v91.6: «ya no es
// algo que se accede desde el grupo de WhatsApp, ahora es un acceso que
// envía tu colaborador»): el personal se lo manda su colaborador; el
// general, solo abierto sin la casilla «Solo con el enlace personal», es
// el del grupo.
function AvisoNoCompartir({ personal }) {
  return (
    <div
      className="flex items-start gap-2.5 rounded-lg px-4 py-3.5"
      style={{ background: C.peligro, color: C.blanco }}
    >
      <Lock size={19} style={{ flexShrink: 0, marginTop: 4 }} />
      <div>
        <p className="text-lg" style={{ fontWeight: 700, letterSpacing: "0.01em" }}>
          NO COMPARTAS ESTE ENLACE.
        </p>
        <p className="text-lg mt-1.5" style={{ lineHeight: 1.45 }}>
          {personal ? AVISO_ENLACE_PERSONAL : AVISO_ENLACE_GENERAL}
        </p>
      </div>
    </div>
  );
}

// «FALTAN» y «DÍAS», encima y debajo del número de la cuenta atrás.
const ROTULO_CUENTA_ATRAS = { fontFamily: "'IBM Plex Mono', monospace", fontSize: T.pequeno, letterSpacing: 1, textTransform: "uppercase" };

// «Rte. El Rincón · Ctra. el Amparo 190» / «38430 Icod de los Vinos» (él,
// v85.4): el sitio en negrita, y la dirección partida por su primera coma.
function lineasLugar(evento) {
  const lugar = String(evento.lugar || "").trim();
  const direccion = valorDireccion(evento.direccion);
  const [primera, ...resto] = Array.isArray(direccion) ? direccion : [direccion].filter(Boolean);
  if (!lugar) return [primera, ...resto].filter(Boolean).length ? [primera, ...resto] : ["—"];
  return [
    <>
      <b>{lugar}</b>
      {primera ? ` · ${primera}` : ""}
    </>,
    ...resto,
  ];
}

export function VistaTablon({ token }) {
  // "cargando" | "invalido" | "bloqueado" | "listo"
  const [estado, setEstado] = useState("cargando");
  const [evento, setEvento] = useState(null);
  // Quién ha entrado (tablon_quien_soy, v64-64.3): { nombre, colaborador,
  // colaboradorEsYo, esColaborador }, o null.
  const [yo, setYo] = useState(null);
  const [novedades, setNovedades] = useState([]);
  // «De dónde venimos» (v73): las zonas de los confirmados, si está publicada.
  const [zonas, setZonas] = useState(null);
  // Sus fotos de la fiesta (tablon_fotos, v67.4-68): null si no
  // se le reconoce; con `abierta` falso, la tarjeta no sale.
  const [fotosFiesta, setFotosFiesta] = useState(null);
  // «Tu opinión del evento» (v104), con las fotos abiertas: lo que da
  // tablon_mi_opinion ({ abierta, yaOpino, mia }), o null.
  const [opinion, setOpinion] = useState(null);
  const [verOpinion, setVerOpinion] = useState(false);
  // El álbum del evento (v111): solo con su enlace personal, con email y
  // abierto (lib/albumFiesta.js). null: no sale.
  const [album, setAlbum] = useState(null);
  const [verAlbum, setVerAlbum] = useState(false);
  // Sus fotos de aniversario (v131.2): solo esposo o esposa, con su enlace
  // personal y el álbum abierto (lib/emailAniversario.js). null: no sale.
  const [aniversario, setAniversario] = useState(null);
  // El botón del email de aniversario lleva a su tarjeta en cuanto llega.
  const [irAAniversario, setIrAAniversario] = useState(false);
  // El QR de su mesa (v93, él): el de la dirección si viene de escanearlo,
  // o el que ya leyó este móvil. Confirma el móvil para subir fotos solo.
  const [qrMesa] = useState(() => qrMesaDeEsteMovil(getQrMesaFromUrl()));
  // Solo una novedad abierta a la vez -- a petición del usuario: con 5+
  // novedades, tenerlas todas desplegadas de golpe (o ir abriendo varias
  // sin plegar las anteriores) era un muro de texto imposible de leer.
  const [idAbierto, setIdAbierto] = useState(null);
  // La entrada que es una imagen (v107), abierta a pantalla entera; al
  // cerrarla, el tablón queda como estaba.
  const [imagenAbierta, setImagenAbierta] = useState(null);
  // La nota de privacidad, al pie: cerrada hasta que alguien la pide.
  const [notaAbierta, setNotaAbierta] = useState(false);
  // «Te falta» (v87.2): sale una vez cada vez que se abre el tablón.
  const [teFaltaVisto, setTeFaltaVisto] = useState(false);
  // ---------- Pregunta de acceso (capa extra sobre el enlace en sí) ----------
  // A petición del usuario, 2026-08-25: aunque el enlace se reenvíe fuera
  // del grupo, sin la respuesta correcta el tablón no enseña nada -- ni
  // siquiera la fecha/hora/lugar del evento. La respuesta correcta ya
  // usada se recuerda en ESTE dispositivo (localStorage), para no tener
  // que volver a escribirla cada vez que se abre el enlace.
  const claveLocalStorage = `tablon-respuesta-${token}`;
  // Texto fijo desde 2026-08-29: la pregunta ya no es un secreto
  // configurable con una respuesta arbitraria -- siempre pide el mismo
  // dato (nombre y apellido), comprobado en servidor contra los
  // invitados confirmados (ver tablon_verificar_respuesta en
  // schema.sql). El anfitrión puede seguir retocando el REDACTADO desde
  // Novedades (persistPreguntaTablon), así que igualmente se carga.
  const [pregunta, setPregunta] = useState("Apellido familiar y nombre, tal como los tiene tu colaborador");
  const [respuestaEscrita, setRespuestaEscrita] = useState("");
  // Quién es, si ha entrado con su enlace personal (v85.2): { nombre
  // «Apellido, Nombre», respuesta: la clave de su ficha (v88.6) }, o null.
  const [personaEnlace, setPersonaEnlace] = useState(null);
  // «Solo con enlace personal» (v88.6, él, evento."tablonSoloPersonal"): sin
  // su enlace, la puerta solo dice SOLO_PERSONAL. Quien decide es la base
  // (tablon_respuesta_vale); esto solo elige qué puerta enseñar.
  const [soloPersonal, setSoloPersonal] = useState(false);
  // El año de nacimiento, la otra mitad de la entrada (v70), y los años que
  // ofrece su desplegable (los de la lista, sin decir de quién).
  const [anioEscrito, setAnioEscrito] = useState("");
  const [rangoAnios, setRangoAnios] = useState(null);
  // Identifica este NAVEGADOR (no a la persona) de forma estable, para
  // poder avisar al anfitrión si el mismo nombre entra desde muchos
  // dispositivos distintos (ver tablon_accesos en schema.sql) -- nunca
  // se usa para identificar a nadie, solo para contar cuántos
  // dispositivos distintos comparten un mismo nombre.
  const dispositivoIdRef = useRef("");
  const [errorRespuesta, setErrorRespuesta] = useState("");
  const [comprobando, setComprobando] = useState(false);
  // La respuesta YA verificada -- se manda en cada refresco periódico
  // (tablon_listar_novedades la exige también, no solo el token), pero
  // vive en un ref (no en estado) porque no hace falta que dispare
  // ningún re-render por sí sola.
  const respuestaVerificadaRef = useRef("");
  // Con la casilla, todo el que está dentro entró con su enlace personal.
  // Y quien entró con él y lo recuerda este móvil (claveDelEnlacePersonal).
  const enlacePersonal = soloPersonal || Boolean(personaEnlace) || esRespuestaPersonal(respuestaVerificadaRef.current);

  // ---------- Música ambiental ----------
  // Los navegadores bloquean el audio automático hasta que la propia
  // persona interactúa con la página -- por eso esto nunca sale sola
  // sola, siempre hace falta el primer clic en el botón de abajo.
  const [pistas, setPistas] = useState([]);
  const [sonando, setSonando] = useState(false);
  const audioRef = useRef(null);
  const indicePistaRef = useRef(0);

  useEffect(() => {
    (async () => {
      const { data: archivos } = await supabase.storage.from(BUCKET_MUSICA).list();
      const urls = (archivos || [])
        .filter((f) => f.name && !f.name.startsWith("."))
        .map((f) => supabase.storage.from(BUCKET_MUSICA).getPublicUrl(f.name).data.publicUrl);
      setPistas(urls);
    })();
  }, []);

  const siguientePista = useCallback(() => {
    if (pistas.length === 0 || !audioRef.current) return;
    indicePistaRef.current = (indicePistaRef.current + 1) % pistas.length;
    audioRef.current.src = pistas[indicePistaRef.current];
    audioRef.current.play().catch(() => {});
  }, [pistas]);

  const alternarMusica = () => {
    if (!audioRef.current || pistas.length === 0) return;
    if (sonando) {
      audioRef.current.pause();
      setSonando(false);
    } else {
      if (!audioRef.current.src) audioRef.current.src = pistas[indicePistaRef.current];
      audioRef.current.play().then(() => setSonando(true)).catch(() => {});
    }
  };

  // Carga fecha/hora/lugar + novedades -- solo se llama una vez superado
  // el acceso por nombre.
  const cargarContenido = useCallback(
    async () => {
      // El evento, sin lo privado (lib/leerEvento.js, v63), y quién ha
      // entrado (v64): su nombre y su colaborador.
      // Su email, solo con su enlace personal (v87.2, tablon_mi_email): la
      // clave de su ficha y su año. Sin la función en la base, nada: sale
      // «Sí» o «No», como antes.
      const clave = claveDelEnlacePersonal(getClaveTablonFromUrl(), respuestaVerificadaRef.current);
      const [eventoLeido, { data: novedadesFilas }, { data: quien }, { data: fotos }, { data: zonasLeidas }, { data: miEmail }] = await Promise.all([
        leerEvento(supabase),
        supabase.rpc("tablon_listar_novedades", {
          p_token: token,
          p_respuesta: respuestaVerificadaRef.current,
          p_dispositivo_id: dispositivoIdRef.current,
        }),
        supabase.rpc("tablon_quien_soy", { p_token: token, p_respuesta: respuestaVerificadaRef.current }),
        supabase.rpc("tablon_fotos", {
          p_token: token,
          p_respuesta: respuestaVerificadaRef.current,
          p_dispositivo: dispositivoIdRef.current,
        }),
        supabase.rpc("tablon_zonas", { p_token: token, p_respuesta: respuestaVerificadaRef.current }),
        clave ? supabase.rpc("tablon_mi_email", { p_token: token, p_clave: clave, p_respuesta: respuestaVerificadaRef.current }) : Promise.resolve({ data: null }),
      ]);
      // Si él cierra la puerta general con alguien dentro que entró por
      // ella, al siguiente refresco vuelve a la puerta, que le dice qué hacer.
      setSoloPersonal(eventoLeido?.tablonSoloPersonal === true);
      if (eventoLeido?.tablonSoloPersonal === true && !esRespuestaPersonal(respuestaVerificadaRef.current)) {
        try {
          window.localStorage.removeItem(claveLocalStorage);
        } catch (_) {
          // Sin almacenamiento, no había nada guardado.
        }
        respuestaVerificadaRef.current = "";
        setYo(null);
        setEstado("bloqueado");
        return;
      }
      // Su opinión (v104), solo con las fotos abiertas: la clave de este
      // móvil va con su nombre (un móvil que comparte una pareja).
      const nombre = quien?.nombre || respuestaVerificadaRef.current;
      const miOpinion = fotos?.abierta
        ? await leerMiOpinion(supabase, { token, respuesta: respuestaVerificadaRef.current, clave: claveOpinionMovil(token, nombre) })
        : null;
      setOpinion(miOpinion);
      setEvento(eventoLeido);
      // Con el año con el que entró (v70.1): el importe de su entrada en la guía.
      setYo({
        ...(quien || {}),
        nombre: quien?.nombre || respuestaVerificadaRef.current,
        anio: anioDeRespuesta(respuestaVerificadaRef.current),
        email: typeof miEmail === "string" ? miEmail : "",
      });
      setNovedades(novedadesFilas || []);
      setFotosFiesta(fotos || null);
      setZonas(zonasLeidas || null);
      // Todas plegadas por defecto (ni siquiera la más reciente se abre
      // sola) -- a petición del usuario, 2026-08-25. Sigue habiendo como
      // mucho una abierta a la vez (ver `alternar`, más abajo).
      setEstado("listo");
    },
    [token, claveLocalStorage]
  );

  // El álbum se pide al abrirlo él y se renueva antes de que caduque su
  // pase (2 h); no en cada refresco del tablón: cada vez es un pase nuevo.
  // Lo que pide el enlace del email de opinión y fotos (v124): abrir la
  // encuesta, con su nota ya puesta si tocó una estrella, o ir a las fotos.
  // Una sola vez, ya dentro, y se quita de la dirección: recargar no lo
  // vuelve a abrir. Con la opinión ya dada desde otro móvil, solo se lleva a
  // su tarjeta, que lo dice.
  const pedidoRef = useRef(queAbrir(window.location.search));
  const [notaDelEmail, setNotaDelEmail] = useState(null);
  useEffect(() => {
    const pedido = pedidoRef.current;
    if (estado !== "listo" || !pedido.abrir) return;
    pedidoRef.current = { abrir: null, nota: null };
    try {
      window.history.replaceState(window.history.state, "", window.location.pathname + sinQueAbrir(window.location.search) + window.location.hash);
    } catch (_) {
      // Sin poder tocar la dirección, recargar la volvería a abrir; nada más.
    }
    const llevarA = (marca) => window.requestAnimationFrame(() => document.querySelector(`[${marca}]`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
    if (pedido.abrir === ABRIR_FOTOS) llevarA("data-tarjeta-fotos");
    else if (pedido.abrir === ABRIR_ANIVERSARIO) setIrAAniversario(true);
    else if (!fotosFiesta?.abierta || !opinion?.abierta) return;
    else if (opinion.yaOpino && !opinion.mia) llevarA("data-tarjeta-opinion");
    else {
      setNotaDelEmail(pedido.nota);
      setVerOpinion(true);
    }
  }, [estado, opinion, fotosFiesta]);

  useEffect(() => {
    if (!irAAniversario || !aniversario) return;
    setIrAAniversario(false);
    window.requestAnimationFrame(() => document.querySelector("[data-tarjeta-aniversario]")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }, [irAAniversario, aniversario]);

  // Con el álbum, también sus fotos de aniversario (v131.2), con el mismo
  // pase y la misma renovación.
  const albumAbierto = estado === "listo" && evento?.albumAbierto === true;
  useEffect(() => {
    if (!albumAbierto) {
      setAlbum(null);
      setAniversario(null);
      return undefined;
    }
    let vigente = true;
    const pedir = () => {
      const acceso = { token, clave: claveDelEnlacePersonal(getClaveTablonFromUrl(), respuestaVerificadaRef.current), respuesta: respuestaVerificadaRef.current };
      leerAlbum(supabase, acceso).then((leido) => vigente && setAlbum(leido));
      leerFotosAniversario(supabase, acceso).then((leidas) => vigente && setAniversario(leidas));
    };
    pedir();
    const renovar = setInterval(pedir, RENOVAR_ALBUM_MS);
    return () => {
      vigente = false;
      clearInterval(renovar);
    };
  }, [albumAbierto, token]);

  // Primer arranque: valida el token, genera (o recupera) el id de este
  // dispositivo, y mira si ya hay un nombre guardado de una vez anterior
  // (y sigue siendo válido -- por si el anfitrión quitó a esa persona de
  // confirmados desde entonces), para pasar directo sin volver a
  // preguntar. El acceso por nombre es SIEMPRE obligatorio desde
  // 2026-08-29 -- ya no existe un modo "sin pregunta configurada" que
  // deje pasar directo.
  useEffect(() => {
    let cancelado = false;
    (async () => {
      const { data: esValido } = await supabase.rpc("tablon_verificar_token", { p_token: token });
      if (cancelado) return;
      if (esValido !== true) {
        setEstado("invalido");
        return;
      }
      try {
        const claveDispositivo = "tablon-dispositivo-id";
        let idGuardado = window.localStorage.getItem(claveDispositivo);
        if (!idGuardado) {
          idGuardado = uid();
          window.localStorage.setItem(claveDispositivo, idGuardado);
        }
        dispositivoIdRef.current = idGuardado;
      } catch (_) {
        // Sin almacenamiento disponible, cada visita cuenta como un
        // dispositivo "nuevo" para el aviso de accesos sospechosos --
        // no afecta a si se puede entrar o no.
      }
      const eventoPuerta = await leerEvento(supabase);
      if (cancelado) return;
      setSoloPersonal(eventoPuerta?.tablonSoloPersonal === true);
      const { data: preguntaTexto } = await supabase.rpc("tablon_obtener_pregunta", { p_token: token });
      if (cancelado) return;
      if (preguntaTexto) setPregunta(preguntaTexto);
      const { data: anios } = await supabase.rpc("tablon_anios", { p_token: token });
      if (cancelado) return;
      if (anios?.desde) setRangoAnios(anios);
      let guardada = "";
      try {
        guardada = window.localStorage.getItem(claveLocalStorage) || "";
      } catch (_) {
        // Almacenamiento no disponible (navegación privada estricta...)
        // -- se pedirá la respuesta cada vez, sin más.
      }
      // El enlace personal (v85.2, ?tablon=…&yo=<clave>): la base dice de
      // quién es, y la puerta solo pide el año. La respuesta guardada en este
      // móvil vale si es de esa misma persona (la de antes, con su nombre,
      // pasa a su clave: v88.6); si es de otro de la familia, se pregunta.
      // Sin la función en la base (o con una clave que ya no vale), la
      // puerta de siempre.
      const clave = getClaveTablonFromUrl();
      if (clave) {
        const { data: persona } = await supabase.rpc("tablon_por_clave", { p_token: token, p_clave: clave });
        if (cancelado) return;
        if (persona?.respuesta) {
          setPersonaEnlace(persona);
          setRespuestaEscrita(persona.respuesta);
          guardada = respuestaGuardadaDelEnlace(guardada, persona);
        }
      }
      if (guardada) {
        const { data: sigueValiendo } = await supabase.rpc("tablon_verificar_respuesta", {
          p_token: token,
          p_respuesta: guardada,
        });
        if (cancelado) return;
        if (sigueValiendo === true) {
          respuestaVerificadaRef.current = guardada;
          try {
            window.localStorage.setItem(claveLocalStorage, guardada);
          } catch (_) {
            // Sin almacenamiento, se volverá a pasar la próxima vez.
          }
          cargarContenido();
          return;
        }
        try {
          window.localStorage.removeItem(claveLocalStorage);
        } catch (_) {
          // Nada que hacer si tampoco se puede borrar.
        }
      }
      setEstado("bloqueado");
    })();
    return () => {
      cancelado = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- claveLocalStorage se deriva de `token`, no hace falta repetirlo
  }, [token, cargarContenido]);

  // Su propia ficha de instalación (v85.2, él: «crea un acceso directo en
  // el escritorio de tu móvil»): empieza en ESTE tablón, con su enlace
  // personal si lo trae (lib/fichaInstalacion.js).
  useFichaInstalacion(fichaDelTablon(token, getClaveTablonFromUrl()), "Tablón");

  // Refresco periódico -- solo tiene sentido una vez desbloqueado (antes
  // de eso no hay nada real que refrescar). También al volver a él: a la
  // pestaña y, en el ordenador, a su ventana (v92.4, él: con el tablón
  // abierto al lado, abrió las canciones y «Cambiar» no salía; volver a una
  // ventana no cambia la pestaña visible, y esperaba al minuto). Pestaña y
  // ventana avisan a la vez al cambiar de pestaña: una sola lectura.
  const ultimaLecturaRef = useRef(0);
  const refrescar = useCallback(() => {
    if (Date.now() - ultimaLecturaRef.current < 2000) return;
    ultimaLecturaRef.current = Date.now();
    cargarContenido();
  }, [cargarContenido]);
  useEffect(() => {
    if (estado !== "listo") return;
    const intervalo = setInterval(refrescar, 60 * 1000);
    const alVolverVisible = () => {
      if (document.visibilityState === "visible") refrescar();
    };
    document.addEventListener("visibilitychange", alVolverVisible);
    window.addEventListener("focus", refrescar);
    return () => {
      clearInterval(intervalo);
      document.removeEventListener("visibilitychange", alVolverVisible);
      window.removeEventListener("focus", refrescar);
    };
  }, [estado, refrescar]);

  // Y al momento (v105, él: «cuando yo haga un cambio en la app, se
  // actualice en el tablón inmediatamente»): el anfitrión o un colaborador
  // guarda algo y el tablón abierto vuelve a leer (lib/canalTablon.js). Sin
  // la pausa de `refrescar`: dos cambios seguidos traen dos avisos, y el
  // segundo no puede perderse.
  const leerAhora = useCallback(() => {
    ultimaLecturaRef.current = Date.now();
    cargarContenido();
  }, [cargarContenido]);
  useCambiosTablon(leerAhora, estado === "listo");

  const enviarRespuesta = async (e) => {
    e.preventDefault();
    setComprobando(true);
    setErrorRespuesta("");
    // Apellido, nombre y año (v70, lib/tablonEntrada.js). Norma 13: si no
    // entra, se dice EN QUÉ se ha podido equivocar; lo que compara la base
    // perdona mayúsculas, tildes, comas y espacios de más, pero NO el
    // orden (apellido primero) ni el año.
    const { respuesta, aviso: motivo } = await entrarTablon(supabase, token, respuestaEscrita, anioEscrito);
    setComprobando(false);
    if (motivo) {
      // Con el enlace personal el nombre lo pone la app: solo puede ser el año.
      setErrorRespuesta(personaEnlace && motivo === NO_ENCONTRADO ? ANIO_NO_COINCIDE : motivo);
      return;
    }
    try {
      window.localStorage.setItem(claveLocalStorage, respuesta);
    } catch (_) {
      // Sin almacenamiento disponible, no pasa nada -- solo tocará
      // responder de nuevo la próxima vez.
    }
    respuestaVerificadaRef.current = respuesta;
    cargarContenido();
  };

  const alternar = (id) => {
    setIdAbierto((actual) => (actual === id ? null : id));
  };
  // «Comprueba tus datos», al abrirlo, con lo último (v92.4): si el
  // anfitrión acaba de abrir o cerrar las canciones, «Cambiar» ya sale o no.
  const alternarRegistro = () => {
    if (idAbierto !== "registro") {
      ultimaLecturaRef.current = Date.now();
      cargarContenido();
    }
    alternar("registro");
  };

  // Sus canciones (v92.1, él): solo con su enlace personal, como su email,
  // y dentro de «Comprueba tus datos» (v92.3). Con la clave del enlace o la
  // que recuerda este móvil (claveDelEnlacePersonal).
  const puedeCambiarCanciones = Boolean(yo) && esRespuestaPersonal(respuestaVerificadaRef.current);
  const guardarCanciones = async (huecos) => {
    const { cancion, aviso } = await guardarCancionesTablon(supabase, {
      token,
      clave: claveDelEnlacePersonal(getClaveTablonFromUrl(), respuestaVerificadaRef.current),
      respuesta: respuestaVerificadaRef.current,
      huecos,
    });
    if (!aviso) setYo((y) => (y ? { ...y, cancion, sinCancion: cancion.trim() ? false : y.sinCancion } : y));
    return aviso;
  };
  // Su ▶ de escucha previa (v92.5, él), como el del colaborador: con la
  // misma respuesta personal que guarda las canciones.
  const escucharCancion = (consulta) => pedirMuestras({ consulta, tablon: { token, respuesta: respuestaVerificadaRef.current } });

  // En un móvil que comparte la familia, cada uno entra con su nombre y ve
  // a su colaborador (v64.2): «Cambiar» olvida el nombre guardado aquí y
  // lo vuelve a preguntar.
  const cambiarDeNombre = () => {
    try {
      window.localStorage.removeItem(claveLocalStorage);
    } catch (_) {
      // Sin almacenamiento, no había nada guardado.
    }
    respuestaVerificadaRef.current = "";
    setRespuestaEscrita("");
    setAnioEscrito("");
    setYo(null);
    setTeFaltaVisto(false);
    setFotosFiesta(null);
    setOpinion(null);
    setVerOpinion(false);
    setEstado("bloqueado");
  };

  // Guardar su opinión (v104), sin su nombre: la base solo apunta, aparte,
  // que ya opinó.
  const guardarMiOpinion = async ({ respuestas, comentario }) => {
    const resultado = await guardarOpinion(supabase, {
      token,
      respuesta: respuestaVerificadaRef.current,
      clave: claveOpinionMovil(token, yo?.nombre),
      respuestas,
      comentario,
    });
    if (!resultado.aviso) setOpinion((o) => ({ ...(o || {}), yaOpino: true, mia: { respuestas, comentario } }));
    return resultado;
  };

  // Subir o eliminar una foto de la fiesta (lib/fotosFiesta.js) y volver a
  // leer las suyas, que pueden haber cambiado también desde otro móvil.
  const conFotosAlDia = async (accion) => {
    const quien = { token, respuesta: respuestaVerificadaRef.current, dispositivo: dispositivoIdRef.current };
    const resultado = await accion(quien);
    const { data } = await supabase.rpc("tablon_fotos", { p_token: token, p_respuesta: quien.respuesta, p_dispositivo: quien.dispositivo });
    setFotosFiesta(data || null);
    return resultado;
  };
  const subirFoto = (archivo) => conFotosAlDia((quien) => subirFotoFiesta(supabase, { ...quien, archivo }));
  const eliminarFoto = (id) => conFotosAlDia((quien) => eliminarFotoFiesta(supabase, { ...quien, id }));
  // El año, el de la entrada (v70); la mesa y su código, los del QR de su
  // tarjeta (v93). Un QR que no vale, o de otra mesa, se olvida: la próxima
  // vez se le pide escanear el suyo.
  const verificarFoto = ({ mesa, codigo }) =>
    conFotosAlDia(async (quien) => {
      const resultado = await verificarFotoFiesta(supabase, { ...quien, anio: anioDeRespuesta(quien.respuesta), mesa, codigo });
      if (resultado.respuesta === "no" || resultado.respuesta === "otra") olvidarQrMesa();
      return resultado;
    });

  // O con el QR de su invitación (v111.4): el código de su familia, leído
  // de la imagen; el año, el de la entrada.
  const verificarInvitacion = (codigo) =>
    conFotosAlDia((quien) => verificarConInvitacion(supabase, { ...quien, anio: anioDeRespuesta(quien.respuesta), codigo }));

  // La foto de familia (v85.5): la marca quien la subió, desde su móvil.
  const marcarFoto = (id, marcar) => conFotosAlDia((quien) => marcarFotoFamilia(supabase, { ...quien, id, marcar }));

  // El día del evento, con las fotos abiertas (v85.5, él: «sería el
  // protagonista»): las fotos, lo primero, doradas y latiendo; el recuadro
  // verde y el colaborador, plegados, como ya lo estaba la FAQ (v70.5). Al
  // cerrar la recogida, todo vuelve a estar como siempre. Con el resultado de
  // la encuesta publicado (v131.1, él), igual: la opinión, lo principal; y
  // al quitarlo, todo como siempre.
  const diaFotos = Boolean(fotosFiesta?.abierta);
  const resultadoPublicado = Number.isInteger(evento?.encuestaResultado?.participan);
  const plegarResto = diaFotos || resultadoPublicado;
  const verdePlegado = plegarResto && idAbierto !== "verde";

  // La tarjeta de quién le atiende (v64), una sola pieza: a la vista o, el
  // día de las fotos, dentro de su línea plegada (v85.5).
  const tarjetaColaborador = yo?.colaborador ? (
    <div
      className="rounded-lg px-5 py-4 mb-6 flex items-start gap-3"
      style={{ background: DORADO.fondo, boxShadow: DORADO.relieveFlotante, color: C.ink }}
    >
      <User size={28} className="mt-1" style={{ flexShrink: 0 }} aria-hidden />
      <div className="min-w-0">
        <div className="text-xs uppercase" style={{ fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 1 }}>
          Tu colaborador
        </div>
        <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: T.titulo }}>
          {yo.colaborador}
          {yo.colaboradorEsYo && " (tú)"}
        </div>
        {!yo.colaboradorEsYo && (
          <p className="text-sm mt-1">Recoge tus datos y el importe de tu entrada: para cualquier duda, pregúntale.</p>
        )}
        {yo.esColaborador && (
          <p className="text-sm mt-1">
            <b>Recuerda: eres colaborador.</b> Entra con tu cuenta e introduce los datos de tus invitados en el formulario.{" "}
            <EnlaceTexto href="/" enLinea color={C.ink}>
              Entrar
            </EnlaceTexto>
          </p>
        )}
      </div>
    </div>
  ) : null;

  const cuentaAtras = cuentaAtrasEvento(evento);
  // El importe lo decide el regalo de la Lista, que trae tablon_quien_soy
  // (v103; el DJ también, v103.2: antes, su zona).
  const rondas = rondasTablon(yo, evento);
  const pendientes = pendientesDelTablon(yo, evento);

  if (estado === "cargando") {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ background: C.paper, color: C.ink, fontFamily: "'Fraunces', serif" }}
      >
        Cargando…
      </div>
    );
  }

  if (estado === "invalido") {
    return (
      <div
        className="min-h-screen flex items-center justify-center px-4"
        style={{ background: C.paper, color: C.ink, fontFamily: "'Inter', sans-serif" }}
      >
        <div className="max-w-md w-full p-6 rounded-lg text-center" style={{ background: C.tarjeta, border: `1px solid ${C.line}` }}>
          <h1 className="text-xl mb-2" style={{ fontFamily: "'Fraunces', serif", color: C.wax, fontWeight: 700 }}>
            Enlace no válido
          </h1>
          <p className="text-sm" style={{ color: C.charcoal, opacity: OP.secundario }}>
            Este enlace no funciona o ha caducado. Pide al anfitrión que te pase el enlace
            correcto del tablón.
          </p>
        </div>
      </div>
    );
  }

  // «Solo con enlace personal» (v88.6, él): el enlace general sigue
  // abriendo, pero solo para decir esto. Sin formulario: por nombre y año ya
  // no entra nadie.
  if (estado === "bloqueado" && soloPersonal && !personaEnlace) {
    return (
      <div
        className="min-h-screen flex items-center justify-center px-4"
        style={{ background: C.paper, color: C.ink, fontFamily: "'Inter', sans-serif" }}
      >
        <div
          data-solo-personal
          className="max-w-sm w-full p-6 rounded-lg text-center"
          style={{ background: C.tarjeta, border: `1px solid ${C.line}`, boxShadow: S.flotante }}
        >
          <Lock size={22} className="mx-auto mb-3" style={{ color: C.gold }} />
          <h1 className="text-lg" style={{ fontFamily: "'Fraunces', serif", color: C.ink, fontWeight: 700 }}>
            {SOLO_PERSONAL}
          </h1>
        </div>
      </div>
    );
  }

  if (estado === "bloqueado") {
    return (
      <div
        className="min-h-screen flex items-center justify-center px-4"
        style={{ background: C.paper, color: C.ink, fontFamily: "'Inter', sans-serif" }}
      >
        <div className="max-w-sm w-full">
        <div className="mb-4">
          <AvisoNoCompartir personal={enlacePersonal} />
        </div>
        <form
          onSubmit={enviarRespuesta}
          className="w-full p-6 rounded-lg"
          style={{ background: C.tarjeta, border: `1px solid ${C.line}`, boxShadow: S.flotante }}
        >
          <div className="flex items-center gap-2 mb-5" style={{ color: C.gold }}>
            <Lock size={18} />
            <h1 className="text-lg min-w-0 truncate" style={{ fontFamily: "'Fraunces', serif", color: C.ink, fontWeight: 700 }}>
              {personaEnlace ? `Hola, ${personaEnlace.nombre}` : "Antes de entrar…"}
            </h1>
          </div>
          {/* Con aire entre el texto, el desplegable y el botón (él, v100;
              v100.1: «más aire»): los tres huecos iguales, de 32; bajo el
              título, 20 (v100.3, opción B: el doble no le convenció). */}
          <p className="text-sm mb-8" style={{ color: C.charcoal }}>
            {personaEnlace ? "Para entrar, elige tu año de nacimiento." : pregunta}
          </p>
          {/* Apellido y nombre, y el año al lado, en la misma línea
              (norma 6), en su desplegable sin teclado (v70). Con el enlace
              personal (v85.2), el nombre ya lo sabe la app: solo el año. */}
          <div className="flex items-center gap-2">
            {!personaEnlace && (
              <input
                autoFocus
                value={respuestaEscrita}
                onChange={(e) => setRespuestaEscrita(e.target.value)}
                placeholder="Ej.: Apellido Nombre"
                className="flex-1 min-w-0"
                style={{ ...inputStyle, height: 42 }}
                required
              />
            )}
            <select
              value={anioEscrito}
              onChange={(e) => setAnioEscrito(e.target.value)}
              aria-label="Tu año de nacimiento"
              className={personaEnlace ? "flex-1 min-w-0" : undefined}
              style={{ ...inputStyle, height: 42 }}
              required
            >
              <option value="">Año</option>
              {opcionesAnios(rangoAnios).map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
          {/* Aclaración fija, aparte del texto editable de arriba (que el
              anfitrión puede retocar) -- a petición del usuario,
              2026-08-29: el apellido tiene que ser el FAMILIAR (el que
              consta en la invitación), no cualquier otro apellido que la
              persona pueda tener -- si no, no coincidirá nunca con lo
              guardado en la lista de invitados. */}
          {!personaEnlace && (
            <p className="text-xs mb-2" style={{ color: C.charcoal, opacity: OP.secundario }}>
              El apellido debe ser el familiar, el mismo que tiene tu colaborador en su formulario, no otro apellido que tengas.
            </p>
          )}
          {personaEnlace && <div className="mb-8" />}
          {errorRespuesta && (
            <p className="text-sm mb-2" style={{ color: C.wax }}>
              {errorRespuesta}
            </p>
          )}
          <button
            type="submit"
            disabled={comprobando}
            className="boton-3d boton-verde-solido w-full py-2 rounded-full font-medium"
            style={{ height: 44 }}
          >
            {comprobando ? "Comprobando…" : "Entrar"}
          </button>
          {/* Un enlace que ha llegado a otro (un móvil de la familia): la
              puerta de siempre, con su nombre. */}
          {personaEnlace && (
            <div className="flex justify-end zurdo:justify-start mt-2">
              <EnlaceTexto
                onClick={() => {
                  setPersonaEnlace(null);
                  setRespuestaEscrita("");
                  setErrorRespuesta("");
                }}
              >
                {soloPersonal ? "¿No eres tú?" : "¿No eres tú? Entra con tu nombre"}
              </EnlaceTexto>
            </div>
          )}
        </form>
        </div>
      </div>
    );
  }

  // La lista de la FAQ: una sola pieza, abierta o dentro de su apartado
  // plegado (con las fotos abiertas, v70.5).
  // «De dónde venimos» (v73, él): una noticia más, la primera y plegada como
  // las demás; su cuerpo no es texto, son las zonas (ZonasTablon).
  const noticias = evento?.zonasTablon
    ? [{ id: "zonas-tablon", titulo: tituloZonas(evento), esNovedad: true, automatica: true }, ...novedades]
    : novedades;
  const listaFaq = (
    <div className="space-y-2">
      {noticias.map((n) => {
        const abierta = idAbierto === n.id;
        return (
          <TarjetaNoticia key={n.id}>
            {/* La fecha, debajo de la etiqueta (v103.5, CabeceraNoticia). */}
            {/* Con imagen (v107), tocarla la abre a pantalla entera: nada
                que desplegar. */}
            <button
              onClick={() => (n.imagen ? setImagenAbierta(n) : alternar(n.id))}
              className="boton-3d w-full flex items-start justify-between gap-2 px-4 py-3 text-left"
            >
              <CabeceraNoticia titulo={n.titulo} esNovedad={n.esNovedad} abierta={abierta} fecha={n.automatica ? "" : n.creadaEn} conImagen={Boolean(n.imagen)} />
            </button>
            {abierta && n.automatica && <CuerpoZonas datos={zonas} />}
            {abierta && !n.automatica && !n.imagen && (
              <div
                className="px-4 pt-3 pb-4 text-sm"
                style={{
                  borderTop: `1px solid ${C.line}`,
                  color: C.charcoal,
                  // Sin esto, un salto de línea o un tabulador sueltos
                  // (Enter/Tab en VentanaNovedades) se colapsan como
                  // cualquier espacio en blanco de HTML normal -- con
                  // "pre-wrap" se ven de verdad, y el texto sigue
                  // rompiendo línea solo si no cabe (no queda todo en
                  // una única línea horizontal interminable).
                  whiteSpace: "pre-wrap",
                }}
                // El anfitrión es el único que escribe este HTML (admite
                // <b>/<br> sencillo, mismo criterio que las plantillas de
                // email en Configuración) -- no es contenido de terceros.
                dangerouslySetInnerHTML={{ __html: n.cuerpo }}
              />
            )}
          </TarjetaNoticia>
        );
      })}
      {noticias.length === 0 && (
        <p className="text-sm italic" style={{ color: C.charcoal, opacity: OP.secundario }}>
          Todavía no hay ninguna novedad publicada.
        </p>
      )}
      {imagenAbierta && <ImagenNoticia titulo={imagenAbierta.titulo} imagen={imagenAbierta.imagen} onCerrar={() => setImagenAbierta(null)} />}
    </div>
  );

  return (
    <div className="min-h-screen" style={{ background: C.paper }}>
      {/* Botón de música flotante: solo aparece si hay al menos una pista
          subida (Configuración → Fondo musical). El primer clic de
          cada visitante es obligatorio -- ver el comentario de más arriba
          sobre el bloqueo de autoplay de los navegadores. */}
      {pistas.length > 0 && (
        <>
          <audio ref={audioRef} onEnded={siguientePista} />
          <button
            onClick={alternarMusica}
            // A la izquierda si este móvil ya tiene elegida esa mano (se
            // elige dentro de la app; al tablón no se le pregunta).
            className="fixed bottom-5 right-5 zurdo:right-auto zurdo:left-5 flex items-center justify-center rounded-full boton-3d"
            style={{ width: 52, height: 52, background: C.relleno, color: C.letraClara, zIndex: 50 }}
            title={sonando ? "Pausar la música" : "Activar fondo musical"}
          >
            {sonando ? <Pause size={20} /> : <Music size={20} />}
          </button>
        </>
      )}

      <div className="max-w-2xl mx-auto px-4 py-6">
        <div className="mb-4">
          <AvisoNoCompartir personal={enlacePersonal} />
        </div>

        <div className="flex items-center gap-2 mb-4">
          <a href="/" className="text-xs underline inline-flex items-center gap-1" style={{ color: C.charcoal, opacity: OP.secundario }}>
            <ArrowLeft size={13} aria-hidden />
            Volver a la web
          </a>
        </div>

        {yo?.nombre && (
          <div className="flex items-center justify-between gap-2 mb-4 zurdo:flex-row-reverse">
            <span className="text-xs min-w-0 truncate" style={{ color: C.charcoal }}>
              Has entrado como <b>{yo.nombre}</b>
            </span>
            <Boton tamano="pequeno" onClick={cambiarDeNombre}>
              Cambiar
            </Boton>
          </div>
        )}

        {aniversario && <TarjetaAniversario fotos={aniversario} evento={evento} />}
        {album && <TarjetaAlbum album={album} onAbrir={() => setVerAlbum(true)} />}
        {verAlbum && album && <VentanaAlbum album={album} evento={evento} onCerrar={() => setVerAlbum(false)} />}
        {diaFotos && (
          <TarjetaFotosFiesta destacada estado={fotosFiesta} qrMesa={qrMesa} onSubir={subirFoto} onEliminar={eliminarFoto} onVerificar={verificarFoto} onVerificarInvitacion={verificarInvitacion} onMarcarFamilia={marcarFoto} />
        )}
        {diaFotos && opinion?.abierta && <TarjetaOpinion estado={opinion} onAbrir={() => setVerOpinion(true)} />}
        {verOpinion && opinion && (
          <VentanaOpinion
            preguntas={preguntasDe(evento)}
            mia={opinion.mia}
            notaInicial={notaDelEmail}
            onGuardar={guardarMiOpinion}
            onCerrar={() => {
              setVerOpinion(false);
              setNotaDelEmail(null);
            }}
          />
        )}
        {/* El resultado que él publica al cerrar (v104): participación y opinión general. */}
        {resultadoPublicado && <ResultadoEncuesta resultado={evento.encuestaResultado} />}

        {/* Plegado el día del evento (v85.5): lo básico, y se abre entero. */}
        {evento && verdePlegado && (
          <button
            type="button"
            onClick={() => alternar("verde")}
            aria-expanded={false}
            aria-label="Ver los datos del evento"
            className="w-full text-left rounded-lg px-5 py-4 mb-4 flex items-center justify-between gap-3"
            style={{ background: FONDO_VERDE }}
          >
            <span className="min-w-0">
              {evento.nombre && (
                <span className="block text-xl truncate" style={{ fontFamily: "'Fraunces', serif", color: C.blanco, fontWeight: 700 }}>
                  {evento.nombre}
                </span>
              )}
              <span className="block text-sm mt-1 truncate" style={{ color: C.goldClaro }}>
                <b>{evento.hora || "—"}</b>
                {evento.lugar ? ` · ${String(evento.lugar).trim()}` : ""}
              </span>
            </span>
            <span className="flex items-center gap-2 flex-shrink-0">
              {cuentaAtras && <SelloCuentaAtras evento={evento} enLinea quieto />}
              <ChevronDown size={22} style={{ color: C.gold }} aria-hidden />
            </span>
          </button>
        )}

        {evento && !verdePlegado && (
          <div
            className="rounded-lg px-5 py-5 mb-6"
            style={{ background: FONDO_VERDE }}
          >
            {/* El nombre y, a su lado, los días que faltan (él, v69.1):
                grande y en dorado, lo primero que se ve al abrir. */}
            <div className="flex items-start justify-between gap-3">
              {evento.nombre && (
                <h1 className="text-2xl mb-3 min-w-0" style={{ fontFamily: "'Fraunces', serif", color: C.blanco, fontWeight: 700 }}>
                  {evento.nombre}
                </h1>
              )}
              {/* En el círculo dorado del inicio de la app (él, v85.4): la
                  misma pieza, aquí en su sitio y no fija en la esquina. El
                  día de las fotos, quieto. Plegable, con su flecha (también
                  pasado el evento, ya sin cuenta atrás). */}
              {(cuentaAtras || plegarResto) && (
                <div className="mb-3 flex items-center gap-2">
                  {cuentaAtras && <SelloCuentaAtras evento={evento} enLinea quieto={diaFotos} />}
                  {plegarResto && (
                    <button type="button" onClick={() => alternar("verde")} aria-expanded aria-label="Plegar los datos del evento" style={{ minWidth: DEDO, minHeight: DEDO }} className="flex items-center justify-center">
                      <ChevronUp size={22} style={{ color: C.gold }} aria-hidden />
                    </button>
                  )}
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-start gap-x-6 gap-y-2">
              {/* Fecha ocultable temporalmente desde Novedades -- a
                  petición del usuario, 2026-08-27. Solo afecta a esta
                  pantalla pública, no a la portada ni a la invitación. */}
              {/* La fila de la fecha se enseña SIEMPRE. Antes se podía
                  esconder entera (`tablonOcultarFecha`, 2026-08-27), un
                  parche temporal para el mismo problema que ahora
                  resuelve bien "Todavía no hay fecha confirmada": el
                  invitado veía medio tablón y sin saber por qué. Ahora ve
                  lo mismo que el anfitrión, y cuando no hay día cerrado
                  lo pone con todas las letras (usuario, 2026-09-21).
                  ⚠️ `tablonOcultarFecha` se sigue respetando como si
                  fuera "sin confirmar", y NO es un puente que se pueda
                  quitar sin pensarlo. Nació para cubrir la ventana entre
                  el despliegue y el SQL (ya ejecutado el 2026-09-21),
                  pero se queda por un motivo mejor: una foto de Deshacer
                  o de Modo Pruebas ANTERIOR a esa migración trae
                  `tablonOcultarFecha = true` y `fechaSinConfirmar` vacío.
                  Al restaurarla, sin esta línea, la fecha provisional se
                  les escaparía a los invitados sin que nadie se entere.
                  Quitarla solo cuando ya no quede ninguna foto vieja. */}
              <InfoItem
                claro
                icon={Calendar}
                label="Fecha"
                value={valorFechaEvento(evento.tablonOcultarFecha ? { ...evento, fechaSinConfirmar: true } : evento)}
              />
              <InfoItem claro icon={Clock} label="Hora" value={evento.hora || "—"} />
              {/* Lugar y dirección en un solo apartado (él, v85.4, «B»: el
                  recuadro más corto, sin partir nada): el sitio en negrita y
                  su dirección detrás, como en la Portada (v69.3). */}
              <InfoItem claro icon={MapPin} label="Lugar" value={lineasLugar(evento)} />
            </div>
            {/* «Añadir a mi calendario» (él, v92.6), junto a la fecha y del
                lado del pulgar: el evento en el calendario de su móvil, con
                aviso la víspera. Solo con la fecha confirmada y a la vista
                (lib/calendario.js). */}
            {eventoDelCalendario(evento) && (
              <div className="mt-3 flex justify-end zurdo:justify-start">
                <Boton
                  variante="secundario"
                  oscuro
                  icono={CalendarPlus}
                  onClick={() => {
                    window.location.href = RUTA_CALENDARIO;
                  }}
                >
                  Añadir a mi calendario
                </Boton>
              </div>
            )}
            {/* La guía de las tres rondas (él, v69.4), al ritmo de cada uno
                (lib/rondasTablon.js): la suya en negrita y con «Ahora»; las
                cumplidas, claras y con su visto; las demás, difuminadas
                pero legibles. */}
            {rondas && (
              <ul className="mt-4 pt-3 flex flex-col gap-1.5" style={{ borderTop: `1px solid ${conAlfa(C.gold, 0.4)}` }}>
                {rondas.map((r) => (
                  <Fragment key={r.id}>
                  <li
                    data-ronda={r.id}
                    data-estado={r.estado}
                    className="flex items-center justify-between gap-2"
                    style={{ opacity: r.estado === "pendiente" ? OP.tenue : 1 }}
                  >
                    <span className="flex items-center gap-2" style={{ color: C.blanco, fontWeight: r.estado === "ahora" ? 700 : 400 }}>
                      <MapPin size={16} style={{ color: C.gold, flexShrink: 0 }} aria-hidden />
                      {r.etiqueta}
                    </span>
                    {r.estado === "ahora" && <span style={{ ...ROTULO_CUENTA_ATRAS, color: C.goldClaro }}>Ahora</span>}
                    {r.estado === "hecha" && (
                      <span className="flex items-center gap-1 text-sm" style={{ color: C.goldClaro }}>
                        {/* Lo invita el evento (v103.1): el regalo, como en la Lista. */}
                        {r.regalo ? <Gift size={15} aria-label="Lo invita el evento" data-regalo /> : <Check size={15} aria-hidden />}
                        {r.nota}
                      </span>
                    )}
                  </li>
                  {/* «Comprueba tus datos» (v85.2, él), plegado justo debajo
                      de su ronda: «Datos» no sale dos veces por separado. Una
                      sola cosa abierta, con las novedades. */}
                  {r.id === "datos" && (
                    <li className="pl-6">
                      <RegistroTablon
                        yo={yo}
                        evento={evento}
                        canciones={puedeCambiarCanciones ? { cerradas: Boolean(evento?.cancionesCerradas), onGuardar: guardarCanciones, buscar: escucharCancion } : null}
                        abierta={idAbierto === "registro"}
                        onAlternar={alternarRegistro}
                      />
                    </li>
                  )}
                  </Fragment>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Quién le atiende antes del evento (él, v64), bien a la vista:
            tarjeta propia en el dorado de las fichas y el nombre en grande.
            Para todos, también si su colaborador es él mismo; y a quien es
            colaborador, que entre a sus formularios (v64.3). */}
        {/* El día de las fotos (v85.5) y con el resultado publicado (v131.1),
            plegado en una línea, como la FAQ. */}
        {yo?.colaborador && plegarResto && (
          <div className="mb-1">
            <SeccionPlegable sencilla titulo="Tu colaborador" resumen={yo.colaborador} abierta={idAbierto === "colaborador"} onAlternar={() => alternar("colaborador")}>
              {tarjetaColaborador}
            </SeccionPlegable>
          </div>
        )}
        {yo?.colaborador && !plegarResto && tarjetaColaborador}

        {/* La FAQ, con las Novedades (con las fotos abiertas, plegada; v70.5;
            y con el resultado publicado, v131.1). */}
        {plegarResto ? (
          <SeccionPlegable sencilla titulo="FAQ" resumen="Información relativa al evento">
            {listaFaq}
          </SeccionPlegable>
        ) : (
          <>
            <h2
              className="text-sm uppercase mb-1"
              style={{ color: C.gold, fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 1 }}
            >
              FAQ
            </h2>
            <p className="text-xs mb-2" style={{ color: C.charcoal, opacity: OP.secundario }}>
              Información relativa al evento dividida por secciones
            </p>
            {listaFaq}
          </>
        )}

        <div>
          {/* Al pie, discreto y sin competir con las novedades: la nota de
              privacidad (usuario, 2026-09-21, eligiendo entre sección
              plegada, link al pie o texto abierto). Link subrayado, no
              botón: te lleva a otro sitio, no hace nada (norma 4, ver
              EnlaceTexto). Y al lado del pulgar. */}
          <div className="flex justify-end zurdo:justify-start mt-6">
            <EnlaceTexto onClick={() => setNotaAbierta(true)}>{TITULO_NOTA_PRIVACIDAD}</EnlaceTexto>
          </div>
        </div>
      </div>
      {notaAbierta && <NotaPrivacidad evento={evento} onCerrar={() => setNotaAbierta(false)} />}
      {/* Sin pagar, siempre (no se cierra); lo demás, hasta «Entendido». */}
      {pendientes && (pendientes.importe > 0 || !teFaltaVisto) && (
        <TeFaltaTablon
          pendientes={pendientes}
          nombre={yo?.nombre}
          colaborador={yo?.colaborador}
          colaboradorEsYo={yo?.colaboradorEsYo}
          onCerrar={() => setTeFaltaVisto(true)}
          onCambiar={cambiarDeNombre}
        />
      )}
    </div>
  );
}
