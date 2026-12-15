// La pantalla de la tele (?pantalla, v58): solo el vídeo, a pantalla
// completa. Se abre en el Mac conectado a la tele (Multimedia → Vídeo →
// «Abrir la pantalla»), se arrastra allí y se pulsa «Pantalla completa».
//
// El logo, en bucle, es el reposo: lo que se ve mientras no se pone otra
// cosa. «Fotos 1» y «Fotos 2» se ven una vez y, al terminar, vuelve solo
// al logo. Cada cambio, con un fundido.
//
// Varias pantallas con un solo mando (v113, lib/pantallas.js): cada una
// con su número, elegido aquí y guardado en este ordenador; todas arrancan
// a la vez. En silencio, salvo la que el mando elige para el sonido, y
// solo si esta ha tenido un toque (sin él, el navegador no deja sonar).
// Pausa, reanudar y volumen (v113.2), también desde el mando.
//
// La llamada a las mesas (v114, lib/llamadaMesas.js): una diapositiva por
// mesa, en el orden de la lista para acomodadores, y el EQUIPO al final.
// Las pasa el mando y todas cambian a la vez. Solo con la cuenta del
// anfitrión (los nombres y las mesas son suyos); debajo, el Logo en bucle.
//
// El marcador de la entrada (v115, lib/marcadorPantalla.js, él: «si tengo
// 3 pantallas que solo en una se pueda ver el marcador, las demás el
// logo»): en la pantalla que elige el mando; las demás, el Logo. Se quita
// solo al marcar «Cóctel» en Tiempo real. La que se abre después aprende
// de las demás en cuál va. También solo con la cuenta del anfitrión.
//
// Ponerse al día (v122.4, lib/pantallas.js, hayQueCopiar): una orden que
// se pierde no se repite; la pantalla que oye a otra que ha visto más
// órdenes copia lo que ve esa. También la recién abierta.
//
// Los vídeos viven dentro del navegador de ESTE Mac (lib/almacenPistas.js):
// se cargan una vez en Multimedia → Programación, en el mismo ordenador, y
// esa noche no se descarga nada.
//
// El mando por tiempos (v125.5, lib/mandoTiempos.js): la orden «momento»
// trae la pieza entera y cada pantalla hace lo suyo (planDePantalla): su
// vídeo, las mesas, el marcador o el Piloto automático. Solo la principal
// suena: el sonido del vídeo o la pista de la pieza, en bucle, con su
// propio par de <audio> que se funden. Cada pista sigue donde se dejó. Una
// sorpresa, al acabar, pasa al Piloto automático y lo cuenta a las demás
// («finSorpresa»). Las órdenes de antes (poner, mesas, marcador, sonido)
// siguen valiendo: las usan los mandos de solo «Mesas» o «Marcador».
//
// La principal es también la del micrófono de emergencia (v125.7, antes
// en «Audio»): mientras se habla, baja todo lo suyo, vídeo y pista. Y la
// pista que suena se adelanta o atrasa desde el mando («saltarPista»).
//
// El relevo (v125.8, lib/relevoPantallas.js): si un ordenador falla, el
// mando le dice a otro que haga de él («relevo»). Cambia su número y, en el
// momento, pone lo de ese puesto: su imagen y, si es la principal, la pista
// por donde iba. La que pierde el puesto se calla, también si vuelve más
// tarde, hasta que se le devuelve («devolver»).
//
// La cortinilla (v125.9, recuperada de «Audio»): en la principal, al pasar
// al tiempo siguiente (conCortinilla, lib/mandoTiempos.js), mientras la
// pista que sale baja y la que entra sube (volumenesDeCruce). Destaca sobre
// la música lo que diga el evento; «Probar», en la Programación, la hace
// sonar sola («cortinilla»).
//
// El Piloto automático, de reserva (v126.1): sin internet más de 30
// segundos, todas menos la principal (lib/sinRed.js); y en lugar de un
// vídeo que falta, dañado o congelado 15 segundos (lib/videoParado.js). El
// mando de este mismo ordenador le habla por dentro (lib/enlaceLocal.js).
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMandoMusica, CANAL_VIDEO } from "../lib/useMandoMusica";
import { leerTodosLosVideos, leerTodasLasPistas } from "../lib/almacenPistas";
import { planDePantalla, conCortinilla } from "../lib/mandoTiempos";
import { leerPuesto, guardarPuesto, puestoNormal, alRelevar, alDevolver, alOir, puntoDePista } from "../lib/relevoPantallas";
import { pantallaPrincipalDe, pilotoDe, CLAVE_CORTINILLA } from "../lib/programacion";
import { useSinRed, cortadaYa } from "../lib/sinRed";
import { crearVigiaDeVideo } from "../lib/videoParado";
import { porcentajeAVolumen, porcentajeCortinilla, realceDe, volumenesDeCruce, duracionCruce } from "../lib/volumen";
import { useMicroReceptor } from "../lib/useMicrofonoEvento";
import { leerAjustesMicro, guardarAjustesMicro, normalizarAjustesMicro, factorBajada } from "../lib/ajustesMicro";
import { VERSION_APP } from "../constants";
import { anunciarVersionTele } from "../lib/versionTele";
import { cogerCerrojoPantalla, VIDEO_REPOSO, despuesDe } from "../lib/ventanaMusica";
import {
  NUMEROS_PANTALLA,
  siguienteLibre,
  apuntarEstado,
  vigentes,
  esperaHasta,
  suenaEsta,
  VOLUMEN_PANTALLA,
  cuentaLaOrden,
  hayQueCopiar,
  puntoAlQueIr,
  posicionAhora,
  APUNTAR_TRAS,
  alCambiarNumeroPantalla,
  puntoDeSalto,
} from "../lib/pantallas";
import { diapositivasMesas, tituloDiapositiva, limitarIndice } from "../lib/llamadaMesas";
import { DiapositivaMesa } from "./DiapositivaMesa";
import { MarcadorEntrada } from "./MarcadorEntrada";
import { estiloValido, marcadorTerminado } from "../lib/marcadorPantalla";
import { PantallaCargando } from "../components/PantallaCargando";
import { useSesionSiempreViva } from "../lib/sesionViva";
import { Boton } from "../components/Boton";
import { C, T, R, OP, conAlfa } from "../theme";

const FUNDIDO = 1500; // ms que tarda un vídeo en fundirse con el siguiente
const LATIDO_ESTADO = 3000; // cada cuánto le cuenta al mando qué se ve
const REPASO_VIDEO = 1000; // cada cuánto se mira si el vídeo se ha parado
// La primera vez, antes de proponer un número, se oye a las demás: cada
// una se anuncia en cada latido.
const ESPERA_NUMERO = LATIDO_ESTADO + 500;

// El volumen: el del mando (la misma curva que la música, lib/volumen.js),
// más bajo mientras suena el micrófono (`bajada`, v125.7).
const volumenDe = (sonido) => porcentajeAVolumen(sonido.volumen) * (sonido.bajada ?? 1);
// Con sonido o sin él (`suena`) y a su volumen.
function ajustarSonido(el, suena, sonido) {
  if (!el) return;
  el.muted = !suena || Boolean(sonido.silenciado);
  el.volume = volumenDe(sonido);
}
// El volumen de la pista: el del mando, o 0 en silencio.
const volumenPista = (sonido) => (sonido.silenciado ? 0 : volumenDe(sonido));
const PASO_FUNDIDO = 50; // ms entre paso y paso del fundido de las pistas

const numeroFinito = (n) => (Number.isFinite(n) ? n : null);

// Llevar un vídeo a un punto (v122.4, al copiar a otra pantalla): recién
// cargado, en cuanto sabe cuánto dura. `posicion`, una función: lo que
// tarde en cargar también corre en la otra.
function irA(el, posicion) {
  const src = el.getAttribute("src");
  const ir = () => {
    if (el.getAttribute("src") !== src) return;
    const segundos = posicion();
    if (Number.isFinite(segundos)) el.currentTime = segundos;
  };
  if (el.readyState >= 1) ir();
  else el.addEventListener("loadedmetadata", ir, { once: true });
}
const limitar = (v) => Math.min(100, Math.max(0, Number(v) || 0));

function Aviso({ titulo, texto, children }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center" style={{ color: C.paper }}>
      <p style={{ fontFamily: "'Fraunces', serif", fontSize: T.titulo, fontWeight: 600 }}>{titulo}</p>
      {texto && <p style={{ fontSize: T.normal, opacity: OP.secundario, maxWidth: 520 }}>{texto}</p>}
      {children}
    </div>
  );
}

export function PaginaPantalla({ data }) {
  // La tele, toda la noche y sin nadie delante (lib/sesionViva.js).
  useSesionSiempreViva();
  // Una sola pantalla por dispositivo: dos a la vez se pisarían el mando.
  // La nueva sustituye a la anterior (v120.2, lib/ventanaMusica.js).
  const [estado, setEstado] = useState(null);
  useEffect(() => cogerCerrojoPantalla(setEstado), []);
  useEffect(() => {
    document.title = "Pantalla del evento";
  }, []);
  // Sustituida: se cierra sola (la abrió Multimedia, así que puede).
  useEffect(() => {
    if (estado === "relevada") window.close();
  }, [estado]);

  if (estado === null) return <PantallaCargando />;
  return (
    <div className="fixed inset-0" style={{ background: C.negro }}>
      {estado === "libre" ? (
        <Reproductor data={data} />
      ) : estado === "esperando" ? (
        <Aviso titulo="Cerrando la pantalla anterior…" texto="Esta la sustituye en un momento. Si no, cierra la otra ventana de la pantalla en este ordenador." />
      ) : (
        <Aviso titulo="Esta pantalla ya no se usa" texto="Se abrió otra en este ordenador. Puedes cerrar esta ventana." />
      )}
    </div>
  );
}

function Reproductor({ data }) {
  // Dos <video> que se turnan: el que entra se funde sobre el que sale.
  const videos = useRef([null, null]);
  const [visible, setVisible] = useState(0);
  const visibleRef = useRef(0);
  const [poniendo, setPoniendo] = useState(null);
  const poniendoRef = useRef(null);
  const [urls, setUrls] = useState(null); // null = todavía leyendo
  const urlsRef = useRef({});
  const [completa, setCompleta] = useState(false);
  // Su número (v113): el de este ordenador. Y lo que cuentan las demás
  // pantallas, para proponer uno libre y avisar si se repite.
  // Su puesto: el número y, si hace de otra o está callada, también
  // (v125.8, lib/relevoPantallas.js).
  const [puesto, setPuesto] = useState(() => leerPuesto());
  const puestoRef = useRef(puesto);
  const { numero, callada } = puesto;
  // Lo último que contó la que suena en cada número, aunque ya no conteste:
  // por dónde iba la pista, para quien tome su puesto.
  const ultimasRef = useRef({});
  const [otras, setOtras] = useState({});
  const otrasRef = useRef({});
  otrasRef.current = otras;
  // El sonido: qué pantalla eligió el mando (por defecto, ninguna) y si
  // esta ya ha tenido su toque.
  const [elegida, setElegida] = useState(null);
  const [puedeSonar, setPuedeSonar] = useState(false);
  // Lo que el mando maneja como en Audio (v113.2).
  const [volumen, setVolumen] = useState(VOLUMEN_PANTALLA);
  const [silenciado, setSilenciado] = useState(false);
  const [pausado, setPausado] = useState(false);
  // Mientras suena el micrófono, todo baja a esta parte (1: nada).
  const [bajadaMicro, setBajadaMicro] = useState(1);
  const sonidoRef = useRef({});
  sonidoRef.current = { numero, callada, elegida, puedeSonar, volumen, silenciado, pausado, conMarcador: false, bajada: bajadaMicro };
  const arranqueRef = useRef(null);
  // Cuántas órdenes ha visto y cuántas están a punto de verse (v122.4,
  // lib/pantallas.js, hayQueCopiar).
  const turnoRef = useRef(0);
  const pendientesRef = useRef(0);
  // El mando por tiempos (v125.5): lo que se ve ahora (un tiempo, una
  // sorpresa o el Piloto) y el tiempo en que se está, aunque haya una
  // sorpresa encima. null: aún nada (o una orden de las de antes).
  const [momento, setMomento] = useState(null);
  const momentoRef = useRef(null);
  const [tiempo, setTiempo] = useState(null);
  const tiempoRef = useRef(null);
  // Sin internet (v126.1) y los vídeos que han fallado aquí: las claves,
  // hasta que se vuelven a tocar o se leen otra vez los archivos. Qué vídeo
  // lleva cada uno de los dos <video>.
  const [sinRed, setSinRed] = useState(false);
  const [rotos, setRotos] = useState([]);
  const rotosRef = useRef([]);
  const clavesRef = useRef([null, null]);
  // Las pistas: dos <audio> que se turnan y se funden, como los vídeos.
  // `pistaRef`: la que suena (o está en pausa); cada una sigue donde se dejó.
  const audios = useRef([null, null]);
  const audioActivoRef = useRef(0);
  const pistaRef = useRef(null);
  const pistaUrlsRef = useRef({});
  const pistaNombresRef = useRef({});
  const [pistasLeidas, setPistasLeidas] = useState({});
  // La cortinilla (v125.9): su <audio>, cuándo arranca y cuánto destaca.
  const cortinillaRef = useRef(null);
  const esperaCortinillaRef = useRef(null);
  const realceRef = useRef(null);
  // La voz del micrófono (v125.7): su <audio> y el sonido del navegador
  // que la sube nacen en el primer toque, con los demás.
  const microAudioRef = useRef(null);
  const microContextoRef = useRef(null);
  const posicionesPistaRef = useRef({});
  const fundidoPistaRef = useRef(null);
  const arranquePistaRef = useRef(null);
  // La última mesa que se vio en un tiempo, para volver a ella.
  const mesaDelTiempoRef = useRef({ clave: null, indice: 0 });
  // Para avisar a las demás de que acabó una sorpresa (finSorpresa).
  const enviarOrdenRef = useRef(null);
  // Cambiar de puesto, desde efectos que se montan antes (v125.8).
  const cambiarPuestoRef = useRef(() => {});

  // La llamada a las mesas: sus diapositivas (null sin la cuenta del
  // anfitrión) y la que se ve (null: ninguna).
  const { esAnfitrion, invitados, ordenFamiliares, colaboradores, mesas, evento } = data || {};
  const diapositivas = useMemo(
    () => (esAnfitrion ? diapositivasMesas({ invitados, ordenFamiliares, colaboradores, mesas }) : null),
    [esAnfitrion, invitados, ordenFamiliares, colaboradores, mesas]
  );
  const [indiceMesa, setIndiceMesa] = useState(null);
  if (indiceMesa != null && momento?.tipo === "tiempo") mesaDelTiempoRef.current = { clave: momento.clave, indice: indiceMesa };
  const mesasRef = useRef({});
  mesasRef.current = { diapositivas, indice: indiceMesa };
  // La última que se vio, para que se funda al terminar en vez de saltar.
  const ultimaMesaRef = useRef(null);
  if (indiceMesa != null && diapositivas?.[indiceMesa]) ultimaMesaRef.current = diapositivas[indiceMesa];
  const mesaRef = useRef(null);
  // Cambiar de diapositiva (o quitarla) a la hora que dice el mando.
  const aSuHora = useCallback((a, hacer) => {
    clearTimeout(mesaRef.current);
    const espera = esperaHasta(a);
    if (espera > 0) mesaRef.current = setTimeout(hacer, espera);
    else hacer();
  }, []);
  useEffect(() => () => clearTimeout(mesaRef.current), []);

  // El marcador: en qué pantalla (null: ninguna) y con qué estilo. Lo dice
  // el mando o, en una recién abierta, lo que cuentan las demás.
  const [marcador, setMarcador] = useState({ en: null, estilo: estiloValido() });
  const marcadorConocidoRef = useRef(false);
  const terminado = marcadorTerminado(evento);
  // La principal: la que dice el momento o, sin él, la Programación.
  const esPrincipal = numero != null && !callada && numero === (momento?.principal ?? pantallaPrincipalDe(evento));
  const cortada = cortadaYa({ sinRed, esPrincipal, enSorpresa: momento?.tipo === "sorpresa" && poniendo === momento.clave, pausado });
  sonidoRef.current.cortada = cortada;
  // Lo de esta pantalla en el momento de ahora (lib/mandoTiempos.js).
  const plan = planDePantalla(momento, numero, { callada, sinRed: cortada });
  const conMarcador = Boolean(esAnfitrion) && (Boolean(plan?.marcador) || (!cortada && !terminado && marcador.en != null && marcador.en === numero));
  sonidoRef.current.conMarcador = conMarcador;
  // Una vez visto, se queda montado para fundirse al quitarlo.
  const marcadorVistoRef = useRef(false);
  if (conMarcador) marcadorVistoRef.current = true;
  const marcadorRef = useRef(marcador);
  marcadorRef.current = marcador;

  // Lo de esta pantalla en un momento, con su puesto de ahora mismo.
  const miPlan = (m) =>
    planDePantalla(m, sonidoRef.current.numero, {
      callada: sonidoRef.current.callada,
      sinRed: sonidoRef.current.cortada,
      falta: (clave) => !urlsRef.current[clave] || rotosRef.current.includes(clave),
      piloto: pilotoDe(evento),
    });
  // ¿Suena el vídeo `clave` aquí? Con el mando por tiempos, lo dice el plan
  // de esta pantalla; con las órdenes de antes, la elegida (suenaEsta).
  const suenaVideo = (clave) => {
    const ahora = sonidoRef.current;
    if (ahora.callada) return false;
    if (momentoRef.current) {
      const p = miPlan(momentoRef.current);
      // Con «Sigue igual», el vídeo que ya se veía sigue sonando (v125.9).
      if (p?.sigue) return Boolean(ahora.puedeSonar) && p.sonido === "video" && clave === p.suenaDe;
      return Boolean(ahora.puedeSonar) && p?.sonido === "video" && clave === p.video;
    }
    return suenaEsta({ ...ahora, clave });
  };

  // ---------- Las pistas (v125.5, solo en la principal) ----------
  // El que entra sube mientras el que sale baja; al final, el que sale se
  // para. Lee el volumen en cada paso: si se toca a medio fundido, se nota.
  // Con la cortinilla, las dos se apartan del centro y duran lo que ella
  // (v125.9, lib/volumen.js: él lo dio por bueno de oído en «Audio»).
  const fundirPistas = useCallback((sale, entra, cortinilla = false) => {
    clearInterval(fundidoPistaRef.current);
    const pasos = Math.max(1, Math.round((cortinilla ? duracionCruce(cortinillaRef.current?.duration) : FUNDIDO) / PASO_FUNDIDO));
    const desde = sale ? sale.volume : 0;
    let paso = 0;
    fundidoPistaRef.current = setInterval(() => {
      paso += 1;
      const t = Math.min(1, paso / pasos);
      const objetivo = volumenPista(sonidoRef.current);
      if (sale) sale.volume = t >= 1 ? 0 : volumenesDeCruce(desde, t, cortinilla).saliente;
      if (entra) entra.volume = t >= 1 ? objetivo : volumenesDeCruce(objetivo, t, cortinilla).entrante;
      if (t >= 1) {
        clearInterval(fundidoPistaRef.current);
        fundidoPistaRef.current = null;
        sale?.pause();
      }
    }, PASO_FUNDIDO);
  }, []);
  useEffect(() => () => {
    clearInterval(fundidoPistaRef.current);
    clearTimeout(arranquePistaRef.current);
    clearTimeout(esperaCortinillaRef.current);
  }, []);

  // ---------- La cortinilla (v125.9) ----------
  const realce = realceDe(evento);
  useEffect(() => {
    realceRef.current = realce;
  }, [realce]);
  const volumenCortinilla = () => {
    const { silenciado: calla, volumen: v, bajada = 1 } = sonidoRef.current;
    return calla ? 0 : porcentajeAVolumen(porcentajeCortinilla(v, realceRef.current)) * bajada;
  };
  // Puede sonar aquí: cargada, con su toque, y en la principal.
  const hayCortinilla = () => {
    const { numero: n, callada: calla, puedeSonar: puede } = sonidoRef.current;
    const laPrincipal = momentoRef.current?.principal ?? pantallaPrincipalDe(evento);
    return Boolean(cortinillaRef.current && pistaUrlsRef.current[CLAVE_CORTINILLA] && puede && !calla && n === laPrincipal);
  };
  const callarCortinilla = () => {
    clearTimeout(esperaCortinillaRef.current);
    cortinillaRef.current?.pause();
  };
  const sonarCortinilla = (a) => {
    callarCortinilla();
    const sonar = () => {
      const el = cortinillaRef.current;
      if (!el) return;
      el.muted = false;
      el.volume = volumenCortinilla();
      el.currentTime = 0;
      el.play()?.catch?.(() => {});
    };
    const espera = esperaHasta(a);
    if (espera > 0) esperaCortinillaRef.current = setTimeout(sonar, espera);
    else sonar();
  };

  // Pone la pista `clave` (null: ninguna) a la hora `a`. La misma que ya
  // suena no se toca. `enMarcha`: si arranca o se queda en pausa.
  const ponerPista = useCallback(
    (clave, a, { enMarcha = true, cortinilla = false } = {}) => {
      if (clave === pistaRef.current) return;
      clearTimeout(arranquePistaRef.current);
      const indiceSale = audioActivoRef.current;
      const sale = audios.current[indiceSale];
      if (pistaRef.current && sale) posicionesPistaRef.current[pistaRef.current] = sale.currentTime;
      const url = clave ? pistaUrlsRef.current[clave] : null;
      // Sin su archivo en este ordenador, como si no tuviera: no suena nada.
      pistaRef.current = url ? clave : null;
      const arrancar = () => {
        const entra = url ? audios.current[1 - indiceSale] : null;
        if (entra) {
          entra.src = url;
          entra.loop = true;
          entra.volume = 0;
          const punto = posicionesPistaRef.current[clave] || 0;
          if (punto) irA(entra, () => punto);
          if (enMarcha) entra.play()?.catch?.(() => {});
          audioActivoRef.current = 1 - indiceSale;
        }
        // La que sale baja y se para; si estaba en pausa, se queda así.
        fundirPistas(sale && !sale.paused ? sale : null, entra && enMarcha ? entra : null, cortinilla);
      };
      const espera = esperaHasta(a);
      if (espera > 0) arranquePistaRef.current = setTimeout(arrancar, espera);
      else arrancar();
    },
    [fundirPistas]
  );
  const pistaActiva = () => (pistaRef.current ? audios.current[audioActivoRef.current] : null);

  const apuntarRotos = (claves) => {
    rotosRef.current = claves;
    setRotos(claves);
  };

  // Lee los vídeos guardados. No se liberan las URL viejas al recargar:
  // la que se está viendo dejaría de verse. Se liberan al cerrar.
  const cargar = useCallback(async () => {
    let nuevas = {};
    try {
      const guardados = await leerTodosLosVideos();
      for (const [clave, v] of Object.entries(guardados)) nuevas[clave] = URL.createObjectURL(v.datos);
    } catch {
      nuevas = {};
    }
    // Las pistas de cada pieza (v125.5): solo suenan en la principal, pero
    // cada una cuenta cuáles tiene, para que el mando diga lo que falta.
    let pistas = {};
    const nombres = {};
    try {
      const guardadas = await leerTodasLasPistas();
      for (const [clave, v] of Object.entries(guardadas)) {
        if (!v?.datos) continue;
        pistas[clave] = URL.createObjectURL(v.datos);
        nombres[clave] = v.nombre || null;
      }
    } catch {
      pistas = {};
    }
    urlsRef.current = nuevas;
    apuntarRotos([]);
    pistaUrlsRef.current = pistas;
    pistaNombresRef.current = nombres;
    // La cortinilla, ya puesta: así se sabe cuánto dura al cruzar.
    if (cortinillaRef.current) {
      if (pistas[CLAVE_CORTINILLA]) cortinillaRef.current.src = pistas[CLAVE_CORTINILLA];
      else cortinillaRef.current.removeAttribute("src");
    }
    setPistasLeidas(Object.fromEntries(Object.keys(pistas).map((clave) => [clave, true])));
    setUrls(nuevas);
  }, []);
  useEffect(() => {
    cargar();
    return () => [...Object.values(urlsRef.current), ...Object.values(pistaUrlsRef.current)].forEach((u) => URL.revokeObjectURL(u));
  }, [cargar]);

  // `a`: la hora a la que arrancan todas (la dice el mando). Se prepara
  // ya y arranca entonces, a la vez que las demás.
  // `quieto`: se ve su primer fotograma, sin arrancar (el Logo al abrir).
  // `desde`: copiada de otra pantalla (v122.4), en su mismo punto.
  // `bucle`: los tiempos y el Piloto se repiten; una sorpresa, no (v125.5).
  const poner = useCallback((clave, a, { quieto = false, desde = null, bucle = clave === VIDEO_REPOSO } = {}) => {
    const url = urlsRef.current[clave];
    if (!url) return;
    clearTimeout(arranqueRef.current);
    const sale = visibleRef.current;
    const entra = 1 - sale;
    const el = videos.current[entra];
    if (!el) return;
    clavesRef.current[entra] = clave;
    el.src = url;
    el.loop = bucle;
    el.muted = true;
    el.currentTime = 0;
    if (desde) irA(el, desde);
    const arrancar = () => {
      ajustarSonido(el, suenaVideo(clave), sonidoRef.current);
      if (quieto) el.pause();
      else el.play()?.catch?.(() => {});
      setPausado(quieto);
      // El que sale se funde ya sin sonido.
      if (videos.current[sale]) videos.current[sale].muted = true;
      visibleRef.current = entra;
      setVisible(entra);
      poniendoRef.current = clave;
      setPoniendo(clave);
      setTimeout(() => {
        if (visibleRef.current !== sale) videos.current[sale]?.pause();
      }, FUNDIDO);
    };
    const espera = esperaHasta(a);
    if (espera > 0) arranqueRef.current = setTimeout(arrancar, espera);
    else arrancar();
  }, []);
  useEffect(() => () => clearTimeout(arranqueRef.current), []);

  // Pausa y reanudar: cualquiera, también el Logo (v115.4, él: que espere
  // a que se le dé al play).
  const hayVideoPuesto = () => Boolean(poniendoRef.current);
  const pausar = useCallback(() => {
    if (!hayVideoPuesto()) return;
    clearTimeout(arranqueRef.current);
    videos.current[visibleRef.current]?.pause();
    pistaActiva()?.pause();
    callarCortinilla();
    setPausado(true);
  }, []);
  // Todas desde el mismo punto (`desde`, el de la pantalla que manda) y a
  // la misma hora (`a`): así, si alguna se adelantó, vuelven a ir juntas.
  // Con el mando por tiempos cada una puede enseñar un vídeo distinto: el
  // punto vale solo para la que enseña el mismo (`clave`).
  const reanudar = useCallback((a, desde, clave = null) => {
    const el = videos.current[visibleRef.current];
    if (!el || !hayVideoPuesto()) return;
    clearTimeout(arranqueRef.current);
    el.pause();
    if (Number.isFinite(Number(desde)) && (clave == null || clave === poniendoRef.current)) el.currentTime = Number(desde);
    const arrancar = () => {
      ajustarSonido(el, suenaVideo(poniendoRef.current), sonidoRef.current);
      el.play()?.catch?.(() => {});
      const pista = pistaActiva();
      if (pista) {
        pista.volume = volumenPista(sonidoRef.current);
        pista.play()?.catch?.(() => {});
      }
      setPausado(false);
    };
    const espera = esperaHasta(a);
    if (espera > 0) arranqueRef.current = setTimeout(arrancar, espera);
    else arrancar();
  }, []);

  // Al principio (v115.7, el ⏮ del mando): en marcha, todas vuelven a
  // empezar a la vez, como al reanudar desde 0; en pausa, se quedan en
  // pausa, al principio.
  const alPrincipio = useCallback(
    (a) => {
      const el = videos.current[visibleRef.current];
      if (!el || !hayVideoPuesto()) return;
      const pista = pistaActiva();
      if (pista) pista.currentTime = 0;
      if (sonidoRef.current.pausado) {
        clearTimeout(arranqueRef.current);
        el.currentTime = 0;
        return;
      }
      reanudar(a, 0);
    },
    [reanudar]
  );

  // Si cambia lo elegido o el volumen mientras se ve un vídeo, se nota ya;
  // también en la pista (si no está a medio fundido: él lo lee solo).
  useEffect(() => {
    ajustarSonido(videos.current[visibleRef.current], suenaVideo(poniendoRef.current), { volumen, silenciado, bajada: bajadaMicro });
    const pista = pistaActiva();
    if (pista && !fundidoPistaRef.current) pista.volume = volumenPista({ volumen, silenciado, bajada: bajadaMicro });
    if (cortinillaRef.current) cortinillaRef.current.volume = volumenCortinilla();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [numero, callada, elegida, puedeSonar, volumen, silenciado, momento, bajadaMicro]);

  // Adelantar o atrasar la pista que suena (v125.7). Solo la principal
  // tiene pista: en las demás no hace nada.
  const saltarPista = (segundos) => {
    const el = pistaActiva();
    if (!el) return false;
    el.currentTime = puntoDeSalto(el.currentTime, segundos, el.duration);
    return true;
  };

  // El toque que deja sonar: el primero en esta pantalla (normalmente,
  // «Pantalla completa»). Dentro del propio toque se ponen en marcha los
  // dos <video>: Safari solo deja sonar el que ha arrancado con un toque.
  useEffect(() => {
    if (puedeSonar) return undefined;
    const alTocar = () => {
      const delante = videos.current[visibleRef.current];
      for (const el of videos.current) {
        if (!el || (el === delante && !el.paused)) continue;
        if (!el.getAttribute("src")) {
          if (!urlsRef.current[VIDEO_REPOSO]) continue;
          el.src = urlsRef.current[VIDEO_REPOSO];
        }
        el.muted = true;
        // El de delante, si está en pausa (el Logo esperando), se queda
        // en pausa: el toque solo deja sonar, no arranca nada.
        el.play()
          ?.then?.(() => {
            if (el !== videos.current[visibleRef.current] || sonidoRef.current.pausado) el.pause();
          })
          ?.catch?.(() => {});
      }
      // Las de las pistas (v125.5): la que toca, suena ya; la otra se pone
      // en marcha y se para, para que el navegador la deje sonar después.
      audios.current.forEach((el, i) => {
        if (!el) return;
        if (pistaRef.current && i === audioActivoRef.current) {
          if (!sonidoRef.current.pausado) {
            el.volume = volumenPista(sonidoRef.current);
            el.play()?.catch?.(() => {});
          }
          return;
        }
        if (!el.paused) return;
        if (!el.getAttribute("src")) {
          const alguna = Object.values(pistaUrlsRef.current)[0];
          if (!alguna) return;
          el.src = alguna;
        }
        el.muted = true;
        el.play()
          ?.then?.(() => {
            el.pause();
            el.muted = false;
          })
          ?.catch?.(() => {
            el.muted = false;
          });
      });
      // La cortinilla (v125.9), igual: arranca callada y se para.
      const corta = cortinillaRef.current;
      if (corta?.getAttribute("src")) {
        corta.muted = true;
        corta
          .play()
          ?.then?.(() => corta.pause())
          ?.catch?.(() => {})
          ?.then?.(() => (corta.muted = false));
      }
      // La voz del micrófono (v125.7): su <audio> y el sonido del
      // navegador que la sube, con el permiso de este toque.
      const voz = microAudioRef.current;
      if (voz) voz.play()?.then?.(() => voz.pause())?.catch?.(() => {});
      try {
        const Contexto = window.AudioContext || window.webkitAudioContext;
        if (Contexto && !microContextoRef.current) microContextoRef.current = new Contexto();
        microContextoRef.current?.resume?.()?.catch?.(() => {});
      } catch {
        // Sin él, la voz suena igual, sin subirla.
      }
      setPuedeSonar(true);
    };
    const eventos = ["click", "touchend", "keydown"];
    eventos.forEach((e) => document.addEventListener(e, alTocar));
    return () => eventos.forEach((e) => document.removeEventListener(e, alTocar));
  }, [puedeSonar]);

  // La primera vez, el primero libre, tras oír a las demás.
  useEffect(() => {
    if (numero != null) return undefined;
    const t = setTimeout(() => {
      // El de una que está haciendo de otra sigue siendo suyo.
      const n = siguienteLibre(Object.values(vigentes(otrasRef.current)).flatMap((o) => [o.numero, o.propio ?? null]));
      if (n != null) cambiarPuestoRef.current(puestoNormal(n));
    }, ESPERA_NUMERO);
    return () => clearTimeout(t);
  }, [numero]);
  // A mano: el número elegido es el suyo, sin relevo.
  const elegirNumero = (n) => n != null && n !== puestoRef.current.numero && cambiarPuestoRef.current(puestoNormal(n));
  // Elegido en la pregunta de Multimedia, en este mismo ordenador (v125.7):
  // el mismo número, una sola pieza.
  useEffect(() => alCambiarNumeroPantalla((n) => n != null && n !== puestoRef.current.numero && cambiarPuestoRef.current(puestoNormal(n))), []);
  const repetido = numero != null && !callada && Object.values(vigentes(otras)).some((o) => o.numero === numero && !o.callada);

  // Al abrir, el logo QUIETO (v115.4, él: «empieza el logo solo, no
  // espera a poner play»): algo en pantalla desde el primer momento, y
  // arranca cuando el mando le da al ▶.
  useEffect(() => {
    if (urls && !poniendoRef.current && urls[VIDEO_REPOSO]) poner(VIDEO_REPOSO, null, { quieto: true });
  }, [urls, poner]);

  // ---------- El mando por tiempos (v125.5) ----------
  // Hace lo de esta pantalla en un momento (lib/mandoTiempos.js,
  // planDePantalla). `quieto`: copiado de otra que está en pausa. `desde`:
  // el punto de su vídeo, si es el mismo que enseña la otra.
  // `seguir`: no es una orden nueva, sino otro puesto (v125.8): el vídeo que
  // ya se ve no vuelve a empezar.
  const aplicarMomento = (m, a, { quieto = false, desde = null, seguir = false, cortinilla = false } = {}) => {
    if (!m) return;
    const plan = miPlan(m);
    momentoRef.current = m;
    const suenaCortinilla = cortinilla && hayCortinilla();
    if (suenaCortinilla) sonarCortinilla(a);
    else callarCortinilla();
    setMomento(m);
    if (m.tipo === "tiempo") {
      const t = { clave: m.clave, rotulo: m.rotulo, indice: m.indice ?? null, desde: m.desde ?? null };
      tiempoRef.current = t;
      setTiempo(t);
    }
    // El marcador de las órdenes de antes, fuera: ahora lo dice el plan.
    setMarcador((mk) => (mk.en == null ? mk : { ...mk, en: null }));
    if (!plan.sigue) {
      const clave = plan.video;
      // Un tiempo con el vídeo que ya se ve (el Piloto, casi siempre) sigue
      // donde iba; una sorpresa empieza siempre.
      const sigueIgual = (plan.bucle || seguir) && clave === poniendoRef.current;
      if (!sigueIgual) poner(clave, a, { bucle: plan.bucle, quieto, desde });
      else {
        // Otro que estuviera a punto de entrar, ya no entra.
        clearTimeout(arranqueRef.current);
        const el = videos.current[visibleRef.current];
        if (el) {
          el.loop = plan.bucle;
          ajustarSonido(el, suenaVideo(clave), sonidoRef.current);
          if (!quieto && sonidoRef.current.pausado) reanudar(a);
        }
      }
      // Las mesas, donde tocan: si se vuelve al mismo tiempo, en la que se
      // dejó; si no, la primera.
      const vuelta = m.tipo === "tiempo" && mesaDelTiempoRef.current.clave === m.clave;
      const indice = plan.mesas && mesasRef.current.diapositivas ? limitarIndice(vuelta ? mesaDelTiempoRef.current.indice : 0, mesasRef.current.diapositivas.length) : null;
      aSuHora(a, () => setIndiceMesa(indice));
    }
    ponerPista(plan.sonido === "pista" ? plan.pista : null, a, { enMarcha: !quieto, cortinilla: suenaCortinilla });
  };
  // ---------- El relevo (v125.8, lib/relevoPantallas.js) ----------
  // Otro número, o se calla, o vuelve a sonar: se hace ya lo de ese puesto,
  // sin esperar a la próxima orden (él: que la 2 «se comporte como la 1»).
  const tomarPuesto = () => seguirA(ultimasRef.current[puestoRef.current.numero] || null, Boolean(sonidoRef.current.pausado));
  // Lo de esta pantalla, por donde lo lleva otra (`anterior`, o null).
  const seguirA = (anterior, quieto) => {
    const m = momentoRef.current;
    if (!m) return;
    const plan = miPlan(m);
    // La pista, por donde la llevaba la que tenía el puesto.
    const punto = plan.pista ? puntoDePista(anterior, plan.pista) : null;
    if (punto != null) posicionesPistaRef.current[plan.pista] = punto;
    // El vídeo, igual, si era el mismo (el Logo da igual por dónde vaya).
    const mismo = anterior && plan.video && plan.video !== VIDEO_REPOSO && plan.video === anterior.poniendo;
    aplicarMomento(m, null, { quieto, desde: mismo ? () => posicionAhora(anterior) : null, seguir: true });
    // Y las mesas, en la que se está llamando.
    const { diapositivas: todas } = mesasRef.current;
    const enMesas = plan.mesas && todas ? [anterior, ...Object.values(vigentes(otrasRef.current))].find((o) => o?.mesas?.indice != null) : null;
    if (enMesas) aSuHora(null, () => setIndiceMesa(limitarIndice(enMesas.mesas.indice, todas.length)));
  };
  const cambiarPuesto = (nuevo) => {
    const antes = puestoRef.current;
    if (nuevo === antes) return;
    puestoRef.current = nuevo;
    sonidoRef.current = { ...sonidoRef.current, numero: nuevo.numero, callada: nuevo.callada };
    guardarPuesto(nuevo);
    setPuesto(nuevo);
    if (nuevo.numero !== antes.numero || nuevo.callada !== antes.callada) tomarPuesto();
  };
  cambiarPuestoRef.current = cambiarPuesto;

  // «Probar» en la Programación: sola, con lo que se acaba de elegir, sin
  // esperar a que llegue guardado.
  const probarCortinilla = (valor) => {
    if (Number.isFinite(valor)) realceRef.current = valor;
    if (hayCortinilla()) sonarCortinilla(null);
  };

  // Una sorpresa que acaba: el Piloto automático aquí y, en las demás, lo
  // mismo (las que la enseñaban acaban a la vez; las de «Sigue igual», no).
  const acabarSorpresa = (clave, avisar) => {
    const m = momentoRef.current;
    if (m?.tipo !== "sorpresa" || m.clave !== clave || !m.alAcabar) return;
    aplicarMomento(m.alAcabar, null);
    if (avisar) enviarOrdenRef.current?.("finSorpresa", clave);
  };
  // ---------- El Piloto automático, de reserva (v126.1) ----------
  // Un vídeo dañado o congelado: en su lugar, el Piloto (miPlan ya lo sabe,
  // por `rotos`). Una sorpresa que falla en la principal acaba en todas: es
  // la que suena. El del propio Piloto no tiene reserva.
  const fallaVideo = (clave) => {
    if (!clave || clave === VIDEO_REPOSO || rotosRef.current.includes(clave)) return;
    apuntarRotos([...rotosRef.current, clave]);
    const m = momentoRef.current;
    const laQueSuena = sonidoRef.current.numero === m?.principal && !sonidoRef.current.callada;
    if (laQueSuena && m.alAcabar && m.clave === clave) acabarSorpresa(clave, true);
    // Con «Sigue igual», el de debajo; o uno suelto, de los mandos de antes.
    else if (!m || miPlan(m).sigue) poner(VIDEO_REPOSO, null);
    else aplicarMomento(m, null, { seguir: true });
  };
  const fallaVideoRef = useRef(fallaVideo);
  fallaVideoRef.current = fallaVideo;
  useEffect(() => {
    const parado = crearVigiaDeVideo();
    const repaso = setInterval(() => {
      const quieto = sonidoRef.current.pausado || document.visibilityState === "hidden";
      if (parado({ el: videos.current[visibleRef.current], quieto })) fallaVideoRef.current(poniendoRef.current);
    }, REPASO_VIDEO);
    return () => clearInterval(repaso);
  }, []);

  // Se queda sin internet, o vuelve (lib/sinRed.js). La principal no cambia
  // de vídeo ni de música: solo se le va el marcador, al dibujar.
  const cambiaLaRed = () => {
    const m = momentoRef.current;
    if (esPrincipal) return;
    if (cortada) {
      if (m) aplicarMomento(m, null, { seguir: true });
      else {
        aSuHora(null, () => setIndiceMesa(null));
        if (poniendoRef.current && poniendoRef.current !== VIDEO_REPOSO) poner(VIDEO_REPOSO, null);
      }
      return;
    }
    // Lo que ve la principal ya se copió al oírla (hayQueCopiar). Con las
    // órdenes de antes no queda nada guardado: se copia a la primera que hable.
    if (!m) turnoRef.current = -1;
    const suyo = m && miPlan(m);
    const igual = suyo && Object.values(vigentes(otrasRef.current)).find((o) => o.momento?.clave === m.clave && o.poniendo === suyo.video);
    seguirA(igual || null, Boolean(igual?.pausado));
  };
  const cortadaRef = useRef(false);
  useEffect(() => {
    if (cortadaRef.current === cortada) return;
    cortadaRef.current = cortada;
    cambiaLaRed();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cortada]);

  // Una orden de las de antes (un vídeo suelto): fuera el momento.
  const olvidarMomento = () => {
    if (!momentoRef.current) return;
    momentoRef.current = null;
    setMomento(null);
    ponerPista(null, null);
  };

  // Para el mando: quién es, qué se ve y por dónde va, qué hay cargado y
  // el sonido.
  const estado = () => {
    const ahora = sonidoRef.current;
    const el = videos.current[visibleRef.current];
    const m = momentoRef.current;
    const planAhora = miPlan(m);
    const principal = m?.principal ?? pantallaPrincipalDe(evento);
    return {
      aparato,
      // Para que el mando avise si esta sigue con una versión anterior.
      version: VERSION_APP,
      numero: ahora.numero,
      // El relevo (v125.8): su número de siempre si hace de otra, desde
      // cuándo, y si está callada porque otra hace de ella.
      propio: puestoRef.current.propio,
      puestoDesde: puestoRef.current.desde,
      callada: puestoRef.current.callada,
      poniendo: poniendoRef.current,
      // Los que tiene cargados (v120): el mando da por que falta el que
      // no está, también uno añadido después.
      hay: Object.fromEntries(Object.keys(urlsRef.current).map((clave) => [clave, true])),
      // La que suena: con el mando por tiempos, la principal; con el de
      // antes, la elegida.
      sonido: ahora.numero != null && !ahora.callada && (m ? ahora.numero === principal : ahora.elegida === ahora.numero),
      puedeSonar: ahora.puedeSonar,
      pausado: ahora.pausado,
      posicion: numeroFinito(el?.currentTime),
      duracion: numeroFinito(el?.duration),
      volumen: ahora.volumen,
      silenciado: ahora.silenciado,
      // La llamada a las mesas: lo que dice el mando de cada una y la que
      // se ve. null: esta pantalla no tiene los nombres.
      mesas: mesasRef.current.diapositivas
        ? { titulos: mesasRef.current.diapositivas.map(tituloDiapositiva), indice: mesasRef.current.indice }
        : null,
      // El marcador: en cuál y con qué estilo (null: sin los nombres).
      marcador: mesasRef.current.diapositivas ? { en: marcadorRef.current.en, estilo: marcadorRef.current.estilo } : null,
      // Para ponerse al día entre ellas (v122.4): cuántas órdenes lleva
      // vistas y cuál suena.
      turno: turnoRef.current,
      elegida: ahora.elegida,
      // El mando por tiempos (v125.5): lo que se ve (entero, para que otra
      // lo copie), el tiempo en que se está, qué enseña esta, qué suena y
      // qué pistas tiene.
      momento: m,
      tiempo: tiempoRef.current,
      muestra: mesasRef.current.indice != null ? "mesas" : ahora.conMarcador ? "marcador" : poniendoRef.current ? (poniendoRef.current === VIDEO_REPOSO ? "piloto" : "video") : null,
      principal,
      suena: planAhora?.sonido ?? null,
      // Los vídeos que han fallado aquí (v126.1).
      rotos: rotosRef.current,
      hayPista: Object.fromEntries(Object.keys(pistaUrlsRef.current).map((clave) => [clave, true])),
      // La pista que suena aquí (solo en la principal), para adelantarla o
      // atrasarla desde el mando (v125.7).
      pista: estadoPista(),
    };
  };
  const estadoPista = () => {
    const el = pistaActiva();
    if (!el) return null;
    const clave = pistaRef.current;
    return { clave, nombre: pistaNombresRef.current[clave] || null, posicion: numeroFinito(el.currentTime), duracion: numeroFinito(el.duration), pausado: el.paused };
  };

  // Una orden cuenta cuando ya se ve (a su hora, un poco después).
  const apuntarOrden = (a) => {
    pendientesRef.current += 1;
    setTimeout(() => {
      turnoRef.current += 1;
      pendientesRef.current -= 1;
    }, esperaHasta(a) + APUNTAR_TRAS);
  };

  // Otra pantalla va por delante: se perdió alguna orden (o esta se acaba
  // de abrir). Se copia lo que ve esa, ya, en vez de esperar a la próxima.
  const copiar = (otra) => {
    turnoRef.current = otra.turno;
    if (otra.elegida !== undefined) setElegida(otra.elegida ?? null);
    if (otra.volumen != null) setVolumen(limitar(otra.volumen));
    setSilenciado(Boolean(otra.silenciado));
    // Con el mando por tiempos (v125.5), lo que se copia es el MOMENTO, no
    // el vídeo de la otra: cada una enseña lo suyo. El punto, solo si las
    // dos enseñan el mismo vídeo.
    if (otra.momento) {
      if (otra.marcador?.estilo) setMarcador((mk) => ({ ...mk, estilo: estiloValido(otra.marcador.estilo) }));
      if (otra.tiempo) {
        tiempoRef.current = otra.tiempo;
        setTiempo(otra.tiempo);
      }
      const suyo = miPlan(otra.momento);
      const mismo = suyo && !suyo.sigue && suyo.video === otra.poniendo && otra.poniendo !== VIDEO_REPOSO;
      aplicarMomento(otra.momento, null, { quieto: Boolean(otra.pausado), desde: mismo ? () => posicionAhora(otra) : null });
      const { diapositivas: todas } = mesasRef.current;
      if (suyo?.mesas && todas && otra.mesas?.indice != null) aSuHora(null, () => setIndiceMesa(limitarIndice(otra.mesas.indice, todas.length)));
      return;
    }
    olvidarMomento();
    if (otra.marcador) {
      marcadorConocidoRef.current = true;
      setMarcador({ en: otra.marcador.en ?? null, estilo: estiloValido(otra.marcador.estilo) });
    }
    const { diapositivas: todas } = mesasRef.current;
    if (otra.mesas && todas) {
      const indice = limitarIndice(otra.mesas.indice, todas.length);
      aSuHora(null, () => setIndiceMesa(indice));
    }
    if (!otra.poniendo) return;
    // El Logo es un bucle: da igual por dónde vaya.
    const conPunto = otra.poniendo !== VIDEO_REPOSO;
    const punto = () => posicionAhora(otra);
    if (otra.poniendo !== poniendoRef.current) {
      poner(otra.poniendo, null, { quieto: Boolean(otra.pausado), desde: conPunto ? punto : null });
      return;
    }
    if (otra.pausado && !sonidoRef.current.pausado) pausar();
    else if (!otra.pausado && sonidoRef.current.pausado) reanudar(null);
    const el = videos.current[visibleRef.current];
    const ir = conPunto && el ? puntoAlQueIr(el.currentTime, punto()) : null;
    if (ir != null) el.currentTime = ir;
  };
  const { enviarEstado, enviarOrden, aparato, ultimaRed, latir } = useMandoMusica({
    canal: CANAL_VIDEO,
    rol: "pantalla",
    onOrden: ({ accion, valor, a, desde, estilo, clave } = {}, { local = false } = {}) => {
      // Sin internet solo se lleva la principal, desde su ordenador: en otra,
      // la orden contaría y, al volver la red, las demás la copiarían.
      if (local && sonidoRef.current.cortada && !esPrincipal && cuentaLaOrden(accion)) return;
      if (cuentaLaOrden(accion)) apuntarOrden(a);
      // Tocar otra vez un vídeo que falló es probarlo de nuevo.
      if (accion === "momento" && rotosRef.current.includes(valor?.clave)) apuntarRotos(rotosRef.current.filter((c) => c !== valor.clave));
      if (accion === "momento") aplicarMomento(valor, a, { cortinilla: conCortinilla(tiempoRef.current, valor) });
      else if (accion === "cortinilla") probarCortinilla(valor);
      else if (accion === "finSorpresa") acabarSorpresa(valor, false);
      else if (accion === "relevo") cambiarPuesto(alRelevar(puestoRef.current, valor, aparato));
      else if (accion === "devolver") cambiarPuesto(alDevolver(puestoRef.current, valor || {}));
      else if (accion === "estiloMarcador") setMarcador((mk) => ({ ...mk, estilo: estiloValido(valor) }));
      else if (accion === "poner") {
        // Un vídeo suelto (las órdenes de antes): fuera el momento. Quita la
        // llamada a las mesas, cuando él arranca.
        olvidarMomento();
        poner(valor, a);
        aSuHora(a, () => setIndiceMesa(null));
      } else if (accion === "mesas") {
        const { diapositivas: todas } = mesasRef.current;
        const indice = limitarIndice(valor, todas?.length);
        if (indice == null) return;
        // Con el mando por tiempos, pasar de mesa solo mueve las pantallas
        // que las enseñan (v125.5).
        if (momentoRef.current) {
          if (miPlan(momentoRef.current)?.mesas) aSuHora(a, () => setIndiceMesa(indice));
          return;
        }
        // Debajo, el Logo: si sonaba un vídeo, se calla.
        if (poniendoRef.current !== VIDEO_REPOSO) poner(VIDEO_REPOSO, a);
        // La llamada a las mesas, en todas: el marcador, fuera.
        setMarcador((m) => ({ ...m, en: null }));
        aSuHora(a, () => setIndiceMesa(indice));
      } else if (accion === "marcador") {
        marcadorConocidoRef.current = true;
        const en = valor == null || !Number.isFinite(Number(valor)) ? null : Number(valor);
        // Encendido desde el mando de solo «Marcador»: manda él, fuera el
        // momento. Al encenderlo, las demás, el Logo: fuera las mesas y el
        // vídeo.
        if (en != null) olvidarMomento();
        if (en != null && marcadorRef.current.en == null) {
          if (poniendoRef.current !== VIDEO_REPOSO) poner(VIDEO_REPOSO, a);
          aSuHora(a, () => setIndiceMesa(null));
        }
        setMarcador({ en, estilo: estiloValido(estilo) });
      } else if (accion === "terminarMesas") aSuHora(a, () => setIndiceMesa(null));
      else if (accion === "recargar") cargar();
      else if (accion === "pedirEstado") enviarEstado(estado());
      else if (accion === "sonido") setElegida(valor ?? null);
      else if (accion === "pausa") pausar();
      else if (accion === "reanudar") reanudar(a, desde, clave);
      else if (accion === "saltarPista") {
        // Para que el mando vea ya por dónde va.
        if (saltarPista(valor)) setTimeout(() => enviarEstado(estado()), 100);
      } else if (accion === "principio") {
        alPrincipio(a);
        // Para que el mando vea ya por dónde va (la posición sola no avisa).
        setTimeout(() => enviarEstado(estado()), esperaHasta(a) + 100);
      }
      else if (accion === "volumen") {
        setVolumen(limitar(valor));
        setSilenciado(false);
      } else if (accion === "silencio") setSilenciado(Boolean(valor));
    },
    // Las demás pantallas también se anuncian: su número y, a la recién
    // abierta, en cuál va el marcador.
    onEstado: (e) => {
      if (!e?.aparato) return;
      setOtras((o) => apuntarEstado(o, e));
      if (e.cerrada) return;
      // El relevo (v125.8), antes de copiar nada: si otra hace de esta, se
      // calla. Y lo que cuenta la que tiene cada puesto, para seguirla.
      if (e.numero != null && !e.callada) ultimasRef.current[e.numero] = { ...e, visto: Date.now() };
      cambiarPuesto(alOir(puestoRef.current, e));
      if (!marcadorConocidoRef.current && e.marcador) {
        marcadorConocidoRef.current = true;
        setMarcador({ en: e.marcador.en ?? null, estilo: estiloValido(e.marcador.estilo) });
      }
      // Con los vídeos ya leídos: si no, no habría qué poner.
      if (urls && hayQueCopiar(e, { turno: turnoRef.current, pendientes: pendientesRef.current })) copiar({ ...e, visto: Date.now() });
    },
  });
  enviarOrdenRef.current = enviarOrden;
  useSinRed({ ultima: ultimaRed, latir, alCambiar: setSinRed });
  useEffect(() => {
    enviarEstado(estado());
    const latido = setInterval(() => {
      enviarEstado(estado());
      setOtras((o) => vigentes(o));
    }, LATIDO_ESTADO);
    return () => clearInterval(latido);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [poniendo, urls, puesto, elegida, puedeSonar, pausado, volumen, silenciado, indiceMesa, diapositivas, marcador, momento, tiempo, pistasLeidas, conMarcador, rotos, enviarEstado]);

  // Al cerrarla, se despide (v126): así el mando distingue «Sin abrir» de
  // «No contesta» (se colgó, se apagó o se quedó sin internet).
  useEffect(() => {
    const despedirse = () => enviarEstado({ aparato, cerrada: true });
    window.addEventListener("pagehide", despedirse);
    return () => window.removeEventListener("pagehide", despedirse);
  }, [enviarEstado, aparato]);

  // Su versión, a las demás ventanas de este ordenador (v122.1,
  // lib/versionTele.js): si queda atrás, la principal lo avisa.
  useEffect(() => anunciarVersionTele(VERSION_APP), []);

  // Pantalla completa, y que el Mac no se duerma mientras está abierta.
  useEffect(() => {
    const alCambiar = () => setCompleta(Boolean(document.fullscreenElement || document.webkitFullscreenElement));
    document.addEventListener("fullscreenchange", alCambiar);
    document.addEventListener("webkitfullscreenchange", alCambiar);
    let cerrojo = null;
    const pedirDespierto = () => {
      if (document.visibilityState === "visible") navigator.wakeLock?.request("screen").then((c) => (cerrojo = c)).catch(() => {});
    };
    pedirDespierto();
    document.addEventListener("visibilitychange", pedirDespierto);
    return () => {
      document.removeEventListener("fullscreenchange", alCambiar);
      document.removeEventListener("webkitfullscreenchange", alCambiar);
      document.removeEventListener("visibilitychange", pedirDespierto);
      cerrojo?.release?.().catch?.(() => {});
    };
  }, []);

  const ponerCompleta = () => {
    const raiz = document.documentElement;
    (raiz.requestFullscreen || raiz.webkitRequestFullscreen)?.call(raiz)?.catch?.(() => {});
  };

  return (
    <div className="absolute inset-0" style={{ cursor: completa ? "none" : undefined }}>
      {[0, 1].map((i) => (
        <video
          key={i}
          ref={(nodo) => (videos.current[i] = nodo)}
          playsInline
          muted
          // Para que el Logo quieto enseñe su primer fotograma, no negro.
          preload="auto"
          // Dañado (v126.1): el que se ve o el que iba a entrar.
          onError={() => fallaVideo(clavesRef.current[i])}
          onEnded={() => {
            if (visibleRef.current !== i) return;
            // Con el mando por tiempos, solo acaba una sorpresa (lo demás va
            // en bucle): entra el Piloto automático, y se lo cuenta a las
            // demás (v125.5).
            if (momentoRef.current) {
              acabarSorpresa(poniendoRef.current, true);
              return;
            }
            const siguiente = despuesDe(poniendoRef.current);
            if (siguiente) poner(siguiente);
          }}
          className="absolute inset-0 w-full h-full"
          style={{ objectFit: "contain", opacity: visible === i && poniendo ? 1 : 0, transition: `opacity ${FUNDIDO}ms ease` }}
        />
      ))}
      {/* Las pistas (v125.5): solo suenan en la principal. */}
      {[0, 1].map((i) => (
        <audio key={`pista-${i}`} ref={(nodo) => (audios.current[i] = nodo)} preload="auto" data-pista-pantalla={i} />
      ))}
      <audio ref={cortinillaRef} preload="auto" data-cortinilla-pantalla />
      {/* El micrófono de emergencia (v125.7): en la principal, ya con su
          toque (sin él, la voz no podría sonar y el mando lo creería). */}
      <audio ref={microAudioRef} data-micro-evento />
      {esPrincipal && puedeSonar && <MicroDeLaPrincipal audio={microAudioRef} contexto={microContextoRef} alBajar={setBajadaMicro} />}
      {/* La llamada a las mesas, encima del vídeo; al terminar, se funde. */}
      {ultimaMesaRef.current && (
        <div className="absolute inset-0" style={{ opacity: indiceMesa != null ? 1 : 0, transition: `opacity ${FUNDIDO}ms ease`, pointerEvents: "none" }}>
          <DiapositivaMesa d={ultimaMesaRef.current} />
        </div>
      )}
      {/* El marcador, en la elegida; al quitarlo, se funde. */}
      {marcadorVistoRef.current && (
        <div className="absolute inset-0" style={{ opacity: conMarcador ? 1 : 0, transition: `opacity ${FUNDIDO}ms ease`, pointerEvents: "none" }} data-velo-marcador>
          <MarcadorEntrada invitados={invitados} evento={evento} estilo={marcador.estilo} />
        </div>
      )}
      {urls && !urls[VIDEO_REPOSO] && (!poniendo || poniendo === VIDEO_REPOSO) && indiceMesa == null && !conMarcador && (
        <Aviso titulo="Falta el vídeo del Piloto automático" texto="Cárgalo en Multimedia → Programación (Piloto automático), en este mismo ordenador." />
      )}
      {/* Su versión, diminuta abajo a la izquierda (v122.1, él: «apareciera
          también chiquitito en la pantalla que se esté proyectando»). En su
          pastilla oscura: sola, en blanco, no se veía sobre el Logo, que es
          blanco (v122.2, sus fotos). Algo hacia dentro: muchas teles
          recortan los bordes de la imagen. */}
      <span
        data-version-pantalla
        className="absolute"
        style={{ left: "3%", bottom: "3%", padding: "1px 6px", borderRadius: R.caja, background: conAlfa(C.negro, 0.35), fontSize: T.micro, color: C.blanco, opacity: OP.secundario, pointerEvents: "none" }}
      >
        v{VERSION_APP}
      </span>
      {!completa && (
        <div className="absolute left-0 right-0 bottom-0 flex justify-center pb-6">
          {/* Sobre un fondo oscuro: el logo es claro, y el texto claro
              encima no se leía (él, captura de v58). */}
          {/* Casi opaco (v113.1, su captura): con el número y sus botones, el
              recuadro tapa el centro del logo, y sus letras se mezclaban con
              las de aquí. */}
          <div className="flex flex-col items-center gap-2 px-5 py-3" style={{ background: conAlfa(C.negro, 0.9), borderRadius: R.caja, color: C.paper }}>
            {/* Su número, para reconocerla desde el mando (v113). */}
            <p data-numero-pantalla style={{ fontFamily: "'Fraunces', serif", fontSize: T.cifra, fontWeight: 600, letterSpacing: "0.08em" }}>
              {numero != null ? `PANTALLA ${numero}` : "PANTALLA"}
            </p>
            <div className="flex items-center gap-2">
              <span style={{ fontSize: T.normal }}>Esta pantalla:</span>
              {NUMEROS_PANTALLA.map((n) => (
                <Boton key={n} oscuro variante={numero === n ? "principal" : "secundario"} aria-pressed={numero === n} onClick={() => elegirNumero(n)} data-elegir-numero={n}>
                  {n}
                </Boton>
              ))}
            </div>
            {repetido && (
              <p data-numero-repetido style={{ fontSize: T.normal, color: C.goldClaro, fontWeight: 600 }}>
                Otra pantalla también es la {numero}: elige otro número.
              </p>
            )}
            {(callada || puesto.propio != null) && (
              <p data-relevo-pantalla style={{ fontSize: T.normal, color: C.goldClaro, fontWeight: 600 }}>
                {callada ? `Otra hace ahora de la ${numero}: esta está callada. El puesto se devuelve desde el mando.` : `Es la ${puesto.propio} y hace de la ${numero}, hasta que se devuelva el puesto desde el mando.`}
              </p>
            )}
            <p style={{ fontSize: T.normal }}>Arrastra esta ventana a la tele y pulsa:</p>
            <Boton variante="principal" oscuro onClick={ponerCompleta}>
              Pantalla completa
            </Boton>
          </div>
        </div>
      )}
    </div>
  );
}

// El micrófono de emergencia (v125.7, antes en «Audio»): suena en la
// principal, la única que suena (CLAUDE.md 1.11.8). Se apunta en el canal
// de la música como «el que reproduce»: ahí lo busca el mando. Mientras se
// habla, baja todo lo de esta pantalla lo que diga la ruedita; sus ajustes
// se guardan aquí y se le cuentan al mando.
function MicroDeLaPrincipal({ audio, contexto, alBajar }) {
  const [ajustes, setAjustes] = useState(() => leerAjustesMicro());
  const ajustesRef = useRef(ajustes);
  ajustesRef.current = ajustes;
  const hablandoRef = useRef(false);
  // El canal se abre más abajo: las señales salen por esta ref.
  const enviarSenalRef = useRef(null);
  const enviarSenal = useCallback((senal) => enviarSenalRef.current?.(senal), []);
  const alEmpezar = useCallback(() => {
    hablandoRef.current = true;
    alBajar(factorBajada(ajustesRef.current.bajada));
  }, [alBajar]);
  const alTerminar = useCallback(() => {
    hablandoRef.current = false;
    alBajar(1);
  }, [alBajar]);
  const receptor = useMicroReceptor({ enviarSenal, ventana: window, activo: true, audio, contexto, ajustes, alEmpezar, alTerminar });
  const { enviarEstado, enviarSenal: senal } = useMandoMusica({
    rol: "reproductor",
    onSenal: (s) => receptor.alSenal(s),
    onOrden: ({ accion, valor } = {}) => {
      if (accion === "ajustesMicro") {
        const limpios = normalizarAjustesMicro(valor);
        guardarAjustesMicro(limpios);
        setAjustes(limpios);
      } else if (accion === "pedirEstado") enviarEstado({ micro: ajustesRef.current });
    },
  });
  enviarSenalRef.current = senal;
  // La «Bajada» cambiada con el micro abierto: se nota ya.
  useEffect(() => {
    if (hablandoRef.current) alBajar(factorBajada(ajustes.bajada));
  }, [ajustes.bajada, alBajar]);
  // Sus ajustes, al mando: al cambiar y en cada latido.
  useEffect(() => {
    enviarEstado({ micro: ajustes });
    const latido = setInterval(() => enviarEstado({ micro: ajustesRef.current }), LATIDO_ESTADO);
    return () => clearInterval(latido);
  }, [ajustes, enviarEstado]);
  return null;
}
