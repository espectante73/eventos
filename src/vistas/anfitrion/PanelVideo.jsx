// Multimedia → Vídeo (v58): el mando de la pantalla de la tele. Los botones
// de los vídeos (Logo, Fotos 1, Fotos 2 y, desde la v120, los que se
// añadan) y, en el ordenador, cargar sus vídeos y abrir la pantalla
// (PaginaPantalla.jsx). Mismo lenguaje que el
// mando de la música, ya aprobado: recibe sus materiales (paleta, tecla,
// tarjeta y medidas) de VentanaMusicaEvento en vez de copiarlos.
//
// Varias pantallas (v113, lib/pantallas.js): las cuenta, dice lo que le
// falta a cada una y dice qué suena (siempre, en la principal). Al tocar un
// botón, todas arrancan a la vez.
//
// Transporte y volumen (v113.2, él: «no tiene para subir volumen y no
// puedo diferenciar si el vídeo está parado o en marcha»): las piezas de
// Audio, que llegan de VentanaMusicaEvento (rellenoAvance, hueco), y su
// «mantener pulsado» (useMantenerPulsado).
//
// En grupos a la vista (v129, él: «tener los botones aislados en grupos»;
// su boceto B, «cajas y sonido a mano»): cada grupo, su caja con su color
// (CajaMando.jsx). Los tiempos, una línea cada uno, todas iguales; los ya
// pasados, apagados y con su hora real. Al lado del nombre, su ▶ (v115.4,
// él: «play o pausa son iconos que deberían verse en los cinco botones»). El
// que se ve, en la misma línea, partido (v115.7, su dibujo): ⏮ vuelve al
// principio en todas y ⏸ / ▶ pausa o sigue: resaltado, lo que hace el toque
// (v115.8, él: «tienes invertido el funcionamiento play / pausa»; en marcha,
// ⏸; en pausa, ▶) y, en marcha, esa mitad rellena del dorado de la
// apariencia elegida. El «Sonido» (silenciar, volumen y micro), fijo abajo:
// siempre a mano, también mientras se programa.
//
// La llamada a las mesas (v114, lib/llamadaMesas.js): en el tiempo que las
// tiene programadas, Anterior / Siguiente. Las diapositivas las cuenta cada
// pantalla: el mando no necesita los nombres. Y el marcador de la entrada
// (v115, lib/marcadorPantalla.js), con relleno o sin él.
//
// `multimedia` (multimediaDe, lib/permisoMultimedia.js): lo que lleva quien
// lo usa. Todo el mando o, desde la v126.2, solo sus tiempos y sus
// sorpresas: sus botones, dónde va la noche y, en su tiempo, pasar las mesas
// o el estilo del marcador. Nada más (ni pistas, ni volumen, ni relevos, ni
// archivos); y antes de mover la noche más de un paso, se le pregunta
// (preguntaAlTocar, lib/mandoTiempos.js).
//
// Paneles que se colocan (v117, él: «si estoy configurando vídeo, que yo
// pueda mover los paneles, ponerlo en vertical, ponerlo en horizontal»):
// cada caja, uno (PANELES, lib/temasMusica.js). Los coloca `colocar`
// (VentanaMusicaEvento), con el orden y la disposición que se eligen en la
// Apariencia. Lo que sale al usarse (las mesas, el estilo del marcador, la
// barra de avance de una sorpresa), dentro de «Ahora».
//
// Los archivos (v125.8, él: «que estén todos los archivos en todos los
// lugares disponibles, se muestren o no»): la misma lista en todos los
// ordenadores (archivosDe, lib/programacion.js), vídeos y pistas, con su
// cuenta. Así cualquiera puede hacer de otro: tocando su caja en «Ahora» se
// elige quién lo releva (lib/relevoPantallas.js).
//
// La papelera de cada archivo cargado (v117, su boceto 2): a la izquierda del
// todo; borra la copia guardada en este ordenador, no el archivo. Si es el
// que se ve, la pantalla de este ordenador pasa al Piloto automático y las
// demás siguen (v126.3; PaginaPantalla.jsx, seguirSin).
//
// Los botones, de la base (v120, lib/botonesVideo.js): su nombre y su
// orden, los mismos en todos los dispositivos. Con «Programación» (v125, la
// Apariencia, solo el anfitrión: `editandoBotones`), la rejilla pasa a la
// programación de cada tiempo y cada sorpresa (ProgramacionMultimedia.jsx).
//
// El mando por tiempos (v125.5, su boceto; lib/mandoTiempos.js): un botón
// por tiempo del Cronograma, uno por sorpresa y el Piloto automático. Tocar uno = cada pantalla hace lo programado y la
// principal suena; un tiempo se apunta también en Tiempo real
// (`marcarTiempoReal`). Arriba, «Ahora»: el tiempo y lo que enseña cada
// pantalla; qué suena, en la barra de «Sonido». No se elige cuál suena:
// siempre, la principal.
//
// El mando nunca finge (v126, lib/conexionMando.js): sin conexión lo dice
// en rojo, con lo último que supo y los botones apagados; lo que se toca
// sale por otra vía y dice si ha salido. Una pantalla que deja de contestar
// mientras las demás hablan es «No contesta», no «Sin abrir».
//
// En el ordenador de la principal, sin internet se sigue llevando esa
// pantalla (v126.1, SOLO_AQUI): el mando va como siempre, con su aviso, y lo
// que no se pudo apuntar en Tiempo real se apunta al volver, con su hora.
import { useEffect, useReducer, useRef, useState } from "react";
import { Monitor, MonitorOff, Upload, Play, Pause, SkipBack, Volume1, Volume2, VolumeX, ChevronLeft, ChevronRight, ChevronDown, ChevronsLeft, ChevronsRight, Check, Music, Film, X, Wifi, WifiOff, Clock, Gift, Plane } from "lucide-react";
import { BotonQuitar } from "../../components/PreguntaSeguridad";
import { usePantallasDelMando } from "../../lib/usePantallasDelMando";
import { CONECTADO, CONECTANDO, SIN_CONEXION, SOLO_AQUI, seManda, textoSoloAqui, tituloConexion, textoUltimo, textoMudas, tituloMudas, TEXTO_TODAS_MUDAS } from "../../lib/conexionMando";
import { guardarVideo, borrarVideo, leerTodosLosVideos, guardarPista, borrarPista, leerTodasLasPistas } from "../../lib/almacenPistas";
import { VIDEO_REPOSO, abrirVentanaPantalla, pantallaAbiertaAqui } from "../../lib/ventanaMusica";
import { ENCENDIDO_ROJO, LETRA_SOBRE_ROJO, CON_SONIDO, ALTAVOZ_VIVO, letraSobreOro, rojoConexion, acabadoGrupo, fondoBarraSonido } from "../../lib/temasMusica";
import { momentoDe, piezasDelMando, resumenMando, textoSuena, faltasDePieza, textoFaltaEn, textosRotos, marcasParaIr, marcasDeToques, horaDeTiempo, desdeDeTiempo, indiceDeAhora, preguntaAlTocar } from "../../lib/mandoTiempos";
import { pantallaPrincipalDe, archivosDe, CLAVE_CORTINILLA } from "../../lib/programacion";
import { relevosDe, suplentesDe, sinToque, textoSinToque, notasSuplente, textoRelevo } from "../../lib/relevoPantallas";
import { marcasAbiertas, horaDeReal, AVISOS_TIEMPO_REAL } from "../../lib/tiemposReales";
import { botonesVideo, tituloBoton } from "../../lib/botonesVideo";
import { ProgramacionMultimedia } from "./ProgramacionMultimedia";
import { CajaMando, FranjaGrupo } from "./CajaMando";
import {
  resumenPantallas,
  horaDeArranque,
  posicionAhora,
  textoAnteriores,
  textoSinNombres,
  VOLUMEN_PANTALLA,
  NUMEROS_PANTALLA,
  leerNumeroPantalla,
} from "../../lib/pantallas";
import { VERSION_APP } from "../../constants";
import { PASO_VOLUMEN, ajustarPorcentaje } from "../../lib/volumen";
import { formatearTiempo } from "../../lib/formato";
import { useMantenerPulsado } from "../../lib/useMantenerPulsado";
import { ESTILOS_MARCADOR, TEXTO_ESTILO, estiloValido } from "../../lib/marcadorPantalla";

const MIRAR_PANTALLA_AQUI = 1000; // cada cuánto se mira si la de este ordenador sigue abierta
// Mientras se toca el volumen, el mando enseña lo suyo: lo que cuenta la
// pantalla llega un instante después y haría saltar la cifra.
const AJUSTE_VISIBLE = 1500;
// Igual con la mesa: la pantalla cambia un segundo después (todas a la
// vez) y lo cuenta un instante más tarde.
const AJUSTE_MESA = 2500;
// Las medidas del mando (v129): cada línea, del mismo alto, también la que
// se ve, para que nada se mueva al cambiar de tiempo. La barra de «Sonido»,
// con su fila a la altura de la flecha de las ventanas (BarraVentanas.jsx: 52
// de alto y 16 hasta abajo), que en el móvil flota en la esquina del pulgar:
// HUECO_FLECHA es su sitio, y sin ella no ocupa nada.
const ALTO_LINEA = 48;
const ALTO_BARRA_SONIDO = 52;
const AIRE_ABAJO_SONIDO = 16;
const HUECO_FLECHA = "min(var(--hueco-barra-ventanas, 0px), 40px)";
export const ANCHO_DOS_COLUMNAS = 1080;
// La columna del nombre en «Archivos de este ordenador»: cabe «4 · Picoteo
// y Cena» (v125.8: también los tiempos).
const ANCHO_NOMBRE_ARCHIVO = 150;
const ANCHO_LISTA_ARCHIVOS = 600;

// Cuánto salta la pista con « y », en segundos (v125.7, él: «de 10 en 10,
// o 30, o 1 minuto»).
const SALTOS = [10, 30, 60];

export function PanelVideo({
  P,
  tecla,
  tarjeta,
  hueco,
  cifra,
  etiqueta,
  rellenoAvance,
  M,
  SUAVE,
  esTactil,
  preguntar,
  multimedia = { todo: true, lleva: () => true },
  // Los botones (v120): su nombre y su orden salen de `evento`; los cambia
  // solo quien tiene `persistEvento` (el anfitrión), con `editandoBotones`.
  // `desplazable`: la caja que se desplaza sola al arrastrar cerca del borde.
  evento = null,
  persistEvento = null,
  editandoBotones = false,
  desplazable = null,
  // Apuntar en Tiempo real el tiempo que se toca (v125.5): el de
  // useLedgerData, el mismo que usa el Cronograma.
  marcarTiempoReal = null,
  // Para el icono de la cabecera de Multimedia (v126): el mismo estado.
  alCambiarConexion = null,
  // Caben dos columnas (el iPad y el ordenador): con la barra deslizante del
  // volumen. En el móvil, sin ella: − y + (mantener pulsado sigue).
  ancho = false,
  // Las piezas del micro de emergencia, ya dibujadas (VentanaMusicaEvento).
  micro = null,
  // (partes, { pie }): cada caja en su sitio y, debajo de lo que se
  // desliza, la barra de «Sonido».
  colocar,
}) {
  const { todo, lleva } = multimedia;
  // Lo que cuenta cada pantalla, por aparato, y si se las oye de verdad
  // (v126). Sin conexión, `pantallas` es lo último que se supo.
  const principal = pantallaPrincipalDe(evento);
  const { pantallas, mudas, todasMudas, conexion, conectando, oido, nota, hayPresente, enviarOrden, esperarA, ahora: ahoraMismo } = usePantallasDelMando({ principal });
  // Con internet o, sin él, en el ordenador de la principal (v126.1).
  const conectado = seManda(conexion);
  const soloAqui = conexion === SOLO_AQUI;
  // Se oye a alguna. Si no (sin conexión, o ninguna contesta), lo que se
  // enseña es lo último que se supo, con las barras de avance paradas.
  const oye = conectado && !todasMudas;
  const ahora = oye ? ahoraMismo : oido;
  useEffect(() => {
    alCambiarConexion?.(conexion);
  }, [conexion, alCambiarConexion]);
  useEffect(() => () => alCambiarConexion?.(null), [alCambiarConexion]);
  // Enseñar al momento lo que se acaba de pedir. Con la hora, dos toques
  // en el mismo milisegundo no repintaban (el mando se quedaba en la mesa de
  // antes).
  const [, repintar] = useReducer((n) => n + 1, 0);
  // Los botones de los vídeos, en su orden (v120).
  const lista = botonesVideo(evento);
  const tituloDe = (clave) => tituloBoton(lista, clave);
  const r = resumenPantallas(pantallas, VERSION_APP);
  const hayPantalla = hayPresente || r.cuantas > 0 || mudas.length > 0;

  // El transporte, el de la pantalla que manda (la que suena o la 1).
  const ref = r.referencia;

  // El mando por tiempos (v125.5, lib/mandoTiempos.js).
  const piezas = piezasDelMando(evento);
  const rm = resumenMando(pantallas, piezas, principal, mudas);
  // Lo que se acaba de tocar, mientras las pantallas lo cuentan.
  const ajusteMomentoRef = useRef(null);
  const ajusteMomento = ajusteMomentoRef.current && Date.now() < ajusteMomentoRef.current.hasta ? ajusteMomentoRef.current : null;
  const momentoVisto = ajusteMomento ? ajusteMomento.momento : rm.momento;
  const tiempoVisto = ajusteMomento?.tiempo ?? rm.tiempo;
  // Lo último que salió sin conexión (v126); con ella, mandan las pantallas.
  const enviadoRef = useRef(null);
  if (conectado) enviadoRef.current = null;
  // Una sorpresa que se ve: su barra de avance, la de la pantalla que la
  // enseña (mejor la que suena).
  const listaPantallas = Object.values(pantallas);
  const refSorpresa =
    momentoVisto?.tipo === "sorpresa"
      ? listaPantallas.find((p) => p.poniendo === momentoVisto.clave && p.sonido) || listaPantallas.find((p) => p.poniendo === momentoVisto.clave) || null
      : null;
  // El transporte: solo el de una sorpresa (los tiempos y el Piloto van en
  // bucle).
  const refTransporte = refSorpresa;
  const puesto = refTransporte?.poniendo || null;
  const esLogo = !puesto || puesto === VIDEO_REPOSO;
  const tituloPuesto = puesto ? tituloDe(puesto) : "";
  const posicion = posicionAhora(refTransporte, ahora);
  const duracion = refTransporte?.duracion || null;

  // El volumen: el de la que suena (la principal); sin ella abierta,
  // apagado.
  const conSonido = r.suena.length > 0;
  const refRef = useRef(ref);
  refRef.current = ref;
  const ajusteRef = useRef(null);
  const volumenAhora = () =>
    ajusteRef.current && Date.now() < ajusteRef.current.hasta ? ajusteRef.current.valor : (refRef.current?.volumen ?? VOLUMEN_PANTALLA);
  const volumen = volumenAhora();
  const silenciado = Boolean(ref?.silenciado) && !(ajusteRef.current && Date.now() < ajusteRef.current.hasta);
  const enviarVolumen = (v) => {
    ajusteRef.current = { valor: v, hasta: Date.now() + AJUSTE_VISIBLE };
    repintar();
    enviarOrden("volumen", v);
  };
  const pulsado = useMantenerPulsado((direccion) => {
    const siguiente = ajustarPorcentaje(volumenAhora(), direccion);
    if (siguiente !== volumenAhora()) enviarVolumen(siguiente);
  });
  // La llamada a las mesas: lo que cuentan las pantallas y, mientras se
  // pasa, lo que acaba de pedir el mando.
  const titulosMesas = r.mesas?.titulos || [];
  const ajusteMesaRef = useRef(null);
  const indiceMesa = ajusteMesaRef.current && Date.now() < ajusteMesaRef.current.hasta ? ajusteMesaRef.current.valor : (r.mesas?.indice ?? null);
  const enMesas = indiceMesa != null && indiceMesa < titulosMesas.length;
  const irAMesa = (indice) => {
    ajusteMesaRef.current = { valor: indice, hasta: Date.now() + AJUSTE_MESA };
    repintar();
    enviarOrden("mesas", indice, { a: horaDeArranque() });
  };

  // El marcador: con qué estilo, lo que cuentan las pantallas y, mientras
  // llega, lo que acaba de pedir el mando.
  const ajusteMarcadorRef = useRef(null);
  const estiloMarcador = ajusteMarcadorRef.current && Date.now() < ajusteMarcadorRef.current.hasta ? ajusteMarcadorRef.current.valor : estiloValido(r.marcador?.estilo);
  // El relevo (v125.8): el número tocado en «Ahora», para elegir quién hace
  // de esa pantalla.
  const [relevando, setRelevando] = useState(null);
  // Cuánto salta la pista con « y ».
  const [salto, setSalto] = useState(30);
  // Una pantalla con una versión anterior no conoce lo nuevo: lo dice en
  // vez de no hacer nada (v115.1, él: «está el botón pero no lo abre»).
  const avisarAnterior = (numeros) =>
    aviso(numeros.length === 1 ? "La pantalla tiene una versión anterior" : "Las pantallas tienen una versión anterior", textoAnteriores(numeros));
  const todasAnteriores = r.cuantas > 0 && r.anteriores.length === r.cuantas;

  // Los vídeos y las pistas guardados en ESTE ordenador (solo sus nombres).
  const [guardados, setGuardados] = useState({});
  const [pistas, setPistas] = useState({});
  // Su tarjeta nace PLEGADA, como «Pistas por bloque» en Audio (v117, él:
  // «esto plegado, no debe estar a la vista»): se usa antes de la fiesta,
  // no en directo. «Abrir la pantalla» queda fuera, siempre a la vista.
  const [videosAbierto, setVideosAbierto] = useState(false);
  const leerGuardados = () =>
    leerTodosLosVideos()
      .then((t) => setGuardados(Object.fromEntries(Object.entries(t).map(([c, v]) => [c, v.nombre]))))
      .catch(() => setGuardados({}));
  const leerPistas = () =>
    leerTodasLasPistas()
      .then((t) => setPistas(Object.fromEntries(Object.entries(t).map(([c, v]) => [c, v.nombre]))))
      .catch(() => setPistas({}));
  useEffect(() => {
    if (esTactil) return;
    leerGuardados();
    leerPistas();
  }, [esTactil]);
  // La pantalla de ESTE ordenador, abierta (v120.1): «Abrir la pantalla»
  // pasa a «PANTALLA ABIERTA», en rojo y latiendo; tocarlo la trae delante.
  const [abiertaAqui, setAbiertaAqui] = useState(false);
  useEffect(() => {
    if (esTactil) return undefined;
    let vivo = true;
    const mirar = () =>
      pantallaAbiertaAqui()
        .then((abierta) => vivo && setAbiertaAqui(abierta))
        .catch(() => {});
    mirar();
    const repaso = setInterval(mirar, MIRAR_PANTALLA_AQUI);
    return () => {
      vivo = false;
      clearInterval(repaso);
    };
  }, [esTactil]);

  const aviso = (titulo, texto) => preguntar({ titulo, texto, soloAviso: true });
  // Con la entrada de v125.7: el ordenador de la tele elige su número al
  // entrar y la pantalla se abre sola.
  const TEXTO_SIN_PANTALLA = "Ábrela en el ordenador de la tele: en Multimedia, elige su número («Pantalla 1», «2»…).";
  // Abierta, pero sin noticias suyas en los últimos segundos: casi siempre
  // el móvil, que vuelve de estar bloqueado y reconecta. No es que le
  // falten los nombres (v121.2, él: «me llegan mensajes… conéctate a la
  // cuenta del anfitrión. Pero yo soy el anfitrión»). Se le pide que
  // cuente, para que el siguiente toque ya valga.
  const sinNoticias = () => {
    enviarOrden("pedirEstado");
    if (todasMudas) aviso(tituloMudas(mudas), TEXTO_TODAS_MUDAS);
    else aviso("La pantalla aún no contesta", "Suele ser la conexión del móvil, que se recupera sola: espera unos segundos y vuelve a tocar.");
  };
  // ¿Se puede mandar? Conectado, si hay alguna pantalla que conteste. Sin
  // conexión, siempre se intenta: no saber de ellas no es que no estén.
  const puedeMandar = () => {
    if (!conectado) return true;
    if (!hayPantalla) {
      aviso("La pantalla no está abierta", TEXTO_SIN_PANTALLA);
      return false;
    }
    if (r.cuantas === 0 || todasMudas) {
      sinNoticias();
      return false;
    }
    if (todasAnteriores) {
      avisarAnterior(r.anteriores);
      return false;
    }
    return true;
  };

  // Al principio, en todas a la vez; si está en pausa, se queda en pausa
  // (v115.7: retroceder no arranca nada sin querer).
  const alPrincipio = () => enviarOrden("principio", null, { a: horaDeArranque() });
  // Pausar o seguir el que está puesto, también el Logo (v115.4).
  // Cada pantalla puede enseñar un vídeo distinto: el punto vale para las que enseñan el mismo (`clave`).
  const alternar = () => {
    const base = refTransporte || ref;
    if (!base) return;
    if (base.pausado) enviarOrden("reanudar", null, { a: horaDeArranque(), desde: base.posicion, clave: base.poniendo });
    else enviarOrden("pausa");
  };

  // ---------- El mando por tiempos (v125.5) ----------
  // Tiempo real, como si se marcara en el Cronograma: el día del evento o
  // en Modo Pruebas, y solo quien puede (la base lo decide; sin permiso o
  // fuera del día, en silencio).
  const apuntarMarcas = async (marcas) => {
    for (const { paso, hora, anterior } of marcas) {
      const { aviso: motivo } = (await marcarTiempoReal(paso, hora, anterior)) || {};
      if (!motivo) continue;
      if (motivo !== AVISOS_TIEMPO_REAL.sinPermiso && motivo !== AVISOS_TIEMPO_REAL.fueraDeDia) aviso("No se ha apuntado en Tiempo real", motivo);
      return;
    }
  };
  // Lo tocado sin internet (v126.1): se apunta al volver, con la hora a la
  // que se tocó.
  const sinApuntarRef = useRef([]);
  const apuntarTiempo = (indice) => {
    if (!marcarTiempoReal || !marcasAbiertas(evento)) return;
    if (soloAqui) sinApuntarRef.current.push({ indice, hora: Date.now() });
    else apuntarMarcas(marcasParaIr(evento.cronogramaBloques, evento.cronogramaReales, indice, Date.now()));
  };
  useEffect(() => {
    if (conexion !== CONECTADO || !sinApuntarRef.current.length) return;
    apuntarMarcas(marcasDeToques(evento.cronogramaBloques, evento.cronogramaReales, sinApuntarRef.current.splice(0)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conexion]);
  // Tocar una pieza: cada pantalla, lo suyo, todas a la vez.
  const tocarPieza = (pieza) => {
    if (!puedeMandar()) return;
    // Sin conexión, lo último que salió vale más que lo último que se supo.
    const antes = (!conectado && enviadoRef.current) || { momento: momentoVisto, tiempo: tiempoVisto };
    const pregunta = todo ? null : preguntaAlTocar(pieza, piezas.tiempos, indiceDeAhora(evento, antes.tiempo));
    if (pregunta) preguntar({ ...pregunta, alConfirmar: () => ponerPieza(pieza, antes) });
    else ponerPieza(pieza, antes);
  };
  const ponerPieza = async (pieza, antes) => {
    // Un tiempo ya marcado (volver atrás, o a él tras una sorpresa), desde
    // su hora real: la misma que dice Tiempo real.
    const desde = pieza.tipo === "tiempo" ? desdeDeTiempo(evento, pieza.indice) : new Date().toISOString();
    // Con lo que se ve y el tiempo de ahora: «Sigue igual» y el DJ (v125.9).
    const tiempoDeAhora = piezas.tiempos.find((t) => t.clave === antes.tiempo?.clave) || null;
    const momento = { ...momentoDe(pieza, evento, { visto: antes.momento, tiempo: tiempoDeAhora }), desde };
    const tiempo = pieza.tipo === "tiempo" ? { clave: pieza.clave, rotulo: pieza.rotulo, indice: pieza.indice, desde } : null;
    // Con una sorpresa, se sigue en el tiempo de antes, aunque las pantallas
    // aún no lo hayan contado (tres toques seguidos).
    const queda = { momento, tiempo: tiempo || antes.tiempo };
    if (conectado) {
      ajusteMomentoRef.current = { ...queda, hasta: Date.now() + AJUSTE_MESA };
      ajusteMesaRef.current = null;
      repintar();
      enviarOrden("momento", momento, { a: horaDeArranque() });
      esperarA(`${pieza.tipo}:${pieza.clave}`, pieza.rotulo);
    } else {
      // Aquí no se pinta como hecho: no se ve. Y si no ha salido, tampoco
      // se apunta en Tiempo real.
      if (!(await enviarOrden("momento", momento, { a: horaDeArranque() }))) return;
      enviadoRef.current = queda;
    }
    if (tiempo) apuntarTiempo(pieza.indice);
  };

  // La cortinilla, sola, por la principal (v125.9): para ajustarla de oído.
  // `avisar`: con «Probar» dice por qué no suena; al tocar − o +, no.
  const probarCortinilla = (realce, { avisar = true } = {}) => {
    const p = rm.principal;
    const motivo = !hayPantalla
      ? ["La pantalla no está abierta", TEXTO_SIN_PANTALLA]
      : !p || p.callada
        ? ["No está la pantalla principal", `La cortinilla suena en la ${principal}: ábrela en su ordenador.`]
        : !p.puedeSonar
          ? [`La ${principal} aún no puede sonar`, "Toca esa pantalla una vez (por ejemplo, «Pantalla completa») y vuelve a probar."]
          : p.hayPista && !p.hayPista[CLAVE_CORTINILLA]
            ? ["Falta la cortinilla", `Cárgala en el ordenador de la pantalla ${principal}, en «Archivos de este ordenador».`]
            : null;
    if (!motivo) enviarOrden("cortinilla", realce);
    else if (avisar) aviso(...motivo);
  };

  const avisos = [
    // Una que ha dejado de contestar (v126).
    ...(mudas.length > 0 && !todasMudas && !soloAqui ? [textoMudas(mudas)] : []),
    // Un vídeo dañado o congelado (v126.1).
    ...textosRotos(pantallas, piezas),
    // Lo primero: con una versión anterior, la pantalla no hace caso.
    ...(r.anteriores.length > 0 ? [textoAnteriores(r.anteriores)] : []),
    ...r.repetidos.map((n) => `Dos pantallas son la ${n}: cambia el número en una de ellas.`),
    ...(r.sinNombres.length > 0 ? [textoSinNombres(r.sinNombres)] : []),
    // Las de reserva, listas para relevar a la principal (v125.8).
    ...(sinToque(pantallas, principal).length > 0 ? [textoSinToque(sinToque(pantallas, principal), principal)] : []),
  ];

  const cargar = async (clave, archivo) => {
    if (!archivo) return;
    try {
      await guardarVideo(clave, archivo);
      await leerGuardados();
      // La pantalla de este mismo ordenador lo lee al momento.
      enviarOrden("recargar");
    } catch (error) {
      preguntar({ titulo: "No se pudo guardar el vídeo", texto: "Puede que el navegador no tenga sitio para un archivo tan grande.", detalle: error?.message, soloAviso: true });
    }
  };
  const quitar = async (clave) => {
    try {
      await borrarVideo(clave);
      await leerGuardados();
      enviarOrden("recargar");
    } catch (error) {
      preguntar({ titulo: "No se pudo eliminar el vídeo", texto: "Vuelve a probar.", detalle: error?.message, soloAviso: true });
    }
  };

  const cargarPista = async (clave, archivo) => {
    if (!archivo) return;
    try {
      await guardarPista(clave, archivo);
      await leerPistas();
      enviarOrden("recargar");
    } catch (error) {
      preguntar({ titulo: "No se pudo guardar el audio", texto: "Puede que el navegador no tenga sitio para un archivo tan grande.", detalle: error?.message, soloAviso: true });
    }
  };
  const quitarPista = async (clave) => {
    try {
      await borrarPista(clave);
      await leerPistas();
      enviarOrden("recargar");
    } catch (error) {
      preguntar({ titulo: "No se pudo eliminar el audio", texto: "Vuelve a probar.", detalle: error?.message, soloAviso: true });
    }
  };

  // «Programación» (v125, ProgramacionMultimedia.jsx; antes «Ordenar
  // botones», v120): solo el anfitrión. Usa la carga y el borrado de
  // archivos de aquí, que avisan a la pantalla de este ordenador.
  const puedeEditar = Boolean(persistEvento) && editandoBotones;
  // Quitar una sorpresa: si es la que se ve, acaba ya en todas las
  // pantallas, como si hubiera terminado; y su vídeo, de este ordenador.
  const alQuitarSorpresa = async (clave) => {
    if (momentoVisto?.tipo === "sorpresa" && momentoVisto.clave === clave) enviarOrden("finSorpresa", clave);
    if (guardados[clave]) await quitar(clave);
  };
  const editor = (
    <ProgramacionMultimedia
      evento={evento}
      persistEvento={persistEvento}
      P={P}
      tecla={tecla}
      tarjeta={tarjeta}
      hueco={hueco}
      etiqueta={etiqueta}
      M={M}
      SUAVE={SUAVE}
      esTactil={esTactil}
      videos={guardados}
      cargarVideo={cargar}
      quitarVideo={quitar}
      alQuitarSorpresa={alQuitarSorpresa}
      pistas={pistas}
      cargarPista={cargarPista}
      quitarPista={quitarPista}
      probarCortinilla={probarCortinilla}
      desplazable={desplazable}
    />
  );

  // Sin conexión, o conectando (v126): lo dice la franja de «Ahora», en rojo,
  // y dentro, lo último que se supo.
  const rojo = rojoConexion(P);
  const conectandose = conexion === CONECTANDO;
  const IconoConexion = conectandose ? Wifi : todasMudas ? MonitorOff : WifiOff;
  const ultimo = !oye && (
    <span data-ultimo style={{ fontSize: M.texto, color: P.texto }}>
      {textoUltimo(tiempoVisto?.rotulo || momentoVisto?.titulo, oido)}
      {todasMudas && ` ${TEXTO_TODAS_MUDAS}`}
    </span>
  );
  // Qué pasó con lo último que se tocó, si no ha llegado o no se sabe.
  const lineaNota = nota && (
    <span data-nota-orden role="status" style={{ fontSize: M.texto, fontWeight: 600, color: rojo }}>
      {nota}
    </span>
  );
  // En el ordenador de la principal, sin internet (v126.1).
  const lineaSoloAqui = soloAqui && (
    <span data-solo-aqui role="status" className="flex items-start gap-2" style={{ fontSize: M.texto, fontWeight: 600, color: conectando ? P.tenue : rojo }}>
      {conectando ? <Wifi size={16} aria-hidden style={{ flexShrink: 0, marginTop: 2 }} /> : <WifiOff size={16} aria-hidden style={{ flexShrink: 0, marginTop: 2 }} />}
      <span>{textoSoloAqui(conectando)}</span>
    </span>
  );
  // Los botones, apagados sin conexión: se pueden tocar (salen por la otra
  // vía), pero se ve que no se está mandando como siempre.
  const luz = conexion === SIN_CONEXION || todasMudas ? 0.45 : 1;
  const apagable = (contenido) => contenido && <div data-apagable style={{ opacity: luz, transition: SUAVE }}>{contenido}</div>;

  const verde = P.claro ? CON_SONIDO : ALTAVOZ_VIVO;

  // El relevo (v125.8, lib/relevoPantallas.js): se toca la caja de la que
  // falla y se elige cuál hace de ella. Se deshace con «Devolver».
  const archivos = archivosDe(evento);
  const relevos = relevosDe(pantallas);
  const relevar = (aparato, numero) => {
    setRelevando(null);
    enviarOrden("relevo", { aparato, numero, desde: Date.now() });
  };
  const devolver = ({ numero, propio, haVuelto }) => {
    const hacer = () => enviarOrden("devolver", { numero, desde: Date.now() });
    if (haVuelto) {
      hacer();
      return;
    }
    // Sin la de siempre, el puesto se queda vacío: se avisa antes.
    preguntar({
      titulo: `La ${numero} todavía no ha vuelto. ¿Devolverle el puesto?`,
      texto: `La ${propio} vuelve a lo suyo y en la ${numero} no habrá nada${numero === principal ? ", tampoco sonido," : ""} hasta que se abra.`,
      alConfirmar: hacer,
    });
  };
  const botonPequeno = { minHeight: 44, borderRadius: 12, ...tecla(false), color: P.texto, fontSize: M.texto, fontWeight: 600, transition: SUAVE, touchAction: "manipulation" };
  const suplentes = relevando == null ? [] : suplentesDe(pantallas, relevando, { principal, version: VERSION_APP, archivos });
  const notaRelevo =
    suplentes.length === 0
      ? `No hay otra pantalla que pueda hacerlo. En otro ordenador, abre Multimedia y elige «Pantalla ${relevando}».`
      : relevando === principal && `Solo si la ${relevando} se ha parado: si perdió la wifi pero sigue sonando, se oirían las dos.`;
  const tarjetaRelevo = relevando != null && (
    <div data-tarjeta-relevo={relevando} className="flex flex-col gap-2 pt-2.5" style={{ borderTop: `1px solid ${P.linea}` }}>
      {/* La salida, arriba (norma 1.2.5). */}
      <div className="flex items-center justify-between gap-2">
        <span style={{ fontSize: M.texto + 1, fontWeight: 700, color: P.texto }}>¿Cuál hace de la {relevando}?</span>
        <button data-cerrar-relevo onClick={() => setRelevando(null)} aria-label="Cerrar sin cambiar nada" className="flex items-center justify-center" style={{ ...botonPequeno, width: 44, flexShrink: 0 }}>
          <X size={18} aria-hidden />
        </button>
      </div>
      {suplentes.length > 0 && (
        <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${suplentes.length}, minmax(0, 1fr))` }}>
          {suplentes.map((x) => {
            const notas = notasSuplente(x, relevando === principal);
            return (
              <button key={x.aparato} data-releva={x.numero} onClick={() => relevar(x.aparato, relevando)} className="flex flex-col items-center justify-center py-2 px-1 min-w-0" style={botonPequeno}>
                <span style={{ fontSize: M.texto + 2, fontWeight: 700 }}>La {x.numero}</span>
                {(notas.length ? notas : ["Lista"]).map((t) => (
                  <span key={t} className="truncate" style={{ fontSize: M.etiqueta + 1, maxWidth: "100%", color: notas.length ? P.tenue : verde }}>
                    {t}
                  </span>
                ))}
              </button>
            );
          })}
        </div>
      )}
      {notaRelevo && (
        <span data-nota-relevo style={{ fontSize: M.texto - 1, color: P.tenue }}>
          {notaRelevo}
        </span>
      )}
    </div>
  );
  // Lo que enseña cada pantalla (v125.5, su boceto): la principal, con su
  // altavoz. Tocar una, elegir quién hace de ella.
  const lasPantallas = todo && (conectado ? hayPantalla : r.cuantas > 0) && (
    <>
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${NUMEROS_PANTALLA.length}, minmax(0, 1fr))`, opacity: conectado ? 1 : 0.45 }}>
        {rm.cajas.map((c) => (
          <button
            key={c.numero}
            data-caja-pantalla={c.numero}
            data-principal={c.principal || undefined}
            // Con el mando sordo, la que falla puede que no falle.
            disabled={!oye || soloAqui}
            onClick={() => setRelevando((n) => (n === c.numero ? null : c.numero))}
            aria-expanded={relevando === c.numero}
            title={`Elegir qué pantalla hace de la ${c.numero}`}
            className="flex flex-col items-center py-1.5 min-w-0"
            style={{ ...tecla(relevando === c.numero), borderRadius: 10, transition: SUAVE, touchAction: "manipulation" }}
          >
            <span className="flex items-center gap-1" style={{ fontSize: M.texto + 2, fontWeight: 700, color: c.abierta ? P.texto : P.tenue }}>
              {c.numero}
              {c.principal && <Volume1 size={15} strokeWidth={2.6} aria-label="la principal: la que suena" style={{ color: verde }} />}
            </span>
            <span data-que-ensena className="truncate" style={{ fontSize: M.etiqueta + 1, color: c.muda ? rojo : P.tenue, maxWidth: "100%", padding: "0 2px" }}>
              {c.texto}
            </span>
          </button>
        ))}
      </div>
      {oye && !soloAqui && tarjetaRelevo}
      {oye && relevos.map((x) => (
        <div key={x.numero} data-relevo={x.numero} className="flex items-center gap-3">
          <span className="truncate" style={{ fontSize: M.texto, fontWeight: 600, color: P.oro }}>
            {textoRelevo(x)}
          </span>
          <button data-devolver={x.numero} onClick={() => devolver(x)} className="px-3" style={{ ...botonPequeno, flexShrink: 0 }}>
            Devolver
          </button>
        </div>
      ))}
    </>
  );
  const losAvisos = todo && conectado && avisos.length > 0 && (
    <div data-avisos-pantallas className="flex flex-col gap-1" style={{ color: P.oro, fontSize: M.texto }}>
      {avisos.map((a) => (
        <span key={a}>{a}</span>
      ))}
    </div>
  );

  const lineaPieza = { minHeight: ALTO_LINEA, borderRadius: 12, transition: SUAVE };
  const nombrePieza = (titulo, color, peso = 600) => (
    <span data-nombre-pieza className="block truncate" style={{ fontSize: M.nombre - 1, fontWeight: peso, color }}>
      {titulo}
    </span>
  );
  // El que se ve, partido (v115.7, su boceto 3): ⏮ vuelve al principio en
  // todas y ⏸ / ▶ pausa o sigue; resaltado, lo que hace el toque (v115.8)
  // y, en marcha, esa mitad dorada. `id`: «tipo:clave» de la pieza.
  const ICONO_TECLA = M.nombre + 3;
  const teclaPartida = (id, titulo) => {
    const base = refTransporte || ref;
    const enMarcha = !base?.pausado;
    return (
      <div
        key={id}
        data-pieza-puesta={id}
        role="group"
        aria-label={titulo}
        className="flex items-stretch overflow-hidden"
        style={{ ...lineaPieza, ...tecla(true) }}
      >
        <span className="flex-1 min-w-0 flex items-center px-3">{nombrePieza(titulo, P.texto, 700)}</span>
        <button
          data-principio-video
          onClick={alPrincipio}
          className="flex items-center justify-center"
          style={{ width: ancho ? 58 : 50, flexShrink: 0, color: P.oro, touchAction: "manipulation", borderLeft: `1px solid ${P.linea}` }}
          aria-label={`${titulo}: al principio`}
          title="Al principio, en todas las pantallas"
        >
          <SkipBack size={ICONO_TECLA} fill="currentColor" aria-hidden />
        </button>
        <button
          data-alternar-pieza={id}
          data-en-marcha={enMarcha}
          onClick={alternar}
          className="flex items-center justify-center gap-1.5"
          style={{ width: ancho ? 92 : 80, flexShrink: 0, borderLeft: `1px solid ${P.linea}`, ...(enMarcha ? { background: P.oroRelleno, color: P.oscuro } : { color: P.oro }), transition: SUAVE, touchAction: "manipulation" }}
          aria-pressed={true}
          aria-label={enMarcha ? `${titulo}: en marcha; pausar` : `${titulo}: en pausa; seguir`}
          title={enMarcha ? "Pausar en todas las pantallas" : "Seguir en todas las pantallas"}
        >
          <Pause size={ICONO_TECLA} fill="currentColor" aria-hidden data-resaltado={enMarcha} style={{ opacity: enMarcha ? 1 : 0.3 }} />
          <span aria-hidden style={{ fontSize: M.nombre, fontWeight: 600, opacity: 0.5 }}>/</span>
          <Play size={ICONO_TECLA} fill="currentColor" aria-hidden data-resaltado={!enMarcha} style={{ opacity: enMarcha ? 0.3 : 1 }} />
        </button>
      </div>
    );
  };
  // Lo que acompaña al nombre: «Ahora», lo que falta o la hora real del
  // tiempo.
  const notaPieza = (contenido, color = P.tenue) => (
    <span data-nota-pieza className="flex items-center gap-1" style={{ ...etiqueta, letterSpacing: "0.06em", color, whiteSpace: "nowrap" }}>
      {contenido}
    </span>
  );
  // Cada pieza del mando por tiempos (v125.5): un tiempo, una sorpresa o el
  // Piloto. La que se ve, partida; el tiempo en que se está (con una
  // sorpresa encima), resaltado con «Ahora»: tocarlo vuelve a lo suyo. La
  // nota, a la derecha; `notaDebajo`, bajo el nombre (las sorpresas, de dos
  // en dos).
  const teclaPieza = (pieza, { titulo = pieza.rotulo, notaDebajo = false } = {}) => {
    const id = `${pieza.tipo}:${pieza.clave}`;
    if (momentoVisto?.tipo === pieza.tipo && momentoVisto?.clave === pieza.clave) return teclaPartida(id, titulo);
    const esAhora = pieza.tipo === "tiempo" && tiempoVisto?.clave === pieza.clave;
    const faltan = faltasDePieza(pieza, pantallas);
    const hora = pieza.tipo === "tiempo" ? horaDeTiempo(evento?.cronogramaBloques, evento?.cronogramaReales, pieza.indice) : "";
    // Sin pantallas, el último marcado sigue siendo el de ahora: no se apaga.
    const pasado = Boolean(hora) && pieza.indice !== indiceDeAhora(evento, tiempoVisto);
    const nota = esAhora
      ? notaPieza("Ahora", P.oro)
      : faltan.length
        ? notaPieza(textoFaltaEn(faltan))
        : hora && notaPieza(
            <>
              <Check size={11} strokeWidth={3} aria-hidden /> {hora}
            </>
          );
    return (
      <button
        key={id}
        data-pieza={id}
        onClick={() => tocarPieza(pieza)}
        className="flex items-center gap-2.5 px-3 min-w-0 text-left"
        style={{ ...lineaPieza, ...tecla(esAhora), touchAction: "manipulation" }}
        aria-pressed={esAhora}
      >
        <Play size={15} fill="currentColor" aria-hidden style={{ flexShrink: 0, color: esAhora ? P.oro : P.texto, opacity: pasado ? 0.45 : 1 }} />
        <span className="flex-1 min-w-0">
          {nombrePieza(titulo, pasado ? P.tenue : P.texto)}
          {notaDebajo && nota}
        </span>
        {!notaDebajo && nota && <span style={{ flexShrink: 0 }}>{nota}</span>}
      </button>
    );
  };
  // Lo que sale al usarse va dentro de «Ahora» (v129), tras las pantallas y
  // una línea; quien lleva unos botones sueltos no ve las pantallas.
  const enUso = todo ? { borderTop: `1px solid ${P.linea}`, paddingTop: 10 } : {};
  // Llamando a las mesas: cuál se ve y Anterior / Siguiente; las quita el
  // siguiente tiempo. Son del tiempo en que se está: las pasa quien lo lleva.
  const esSuTiempo = todo || lleva(piezas.tiempos.find((t) => t.clave === tiempoVisto?.clave));
  const tarjetaMesas = enMesas && esSuTiempo && (
    <div data-llamada-mesas className="flex flex-col gap-2.5" style={enUso}>
      <div className="flex items-baseline justify-between gap-3">
        <span data-mesa-en-pantalla style={{ fontSize: M.texto + 1, fontWeight: 600, color: P.texto }}>
          {titulosMesas[indiceMesa]}
        </span>
        <span data-cuenta-mesas style={{ ...cifra, fontSize: M.texto - 1, color: P.tenue, flexShrink: 0 }}>
          {indiceMesa + 1} de {titulosMesas.length}
        </span>
      </div>
      <div className="flex items-stretch gap-2.5">
        {[-1, 1].map((direccion) => {
          const destino = indiceMesa + direccion;
          const puede = destino >= 0 && destino < titulosMesas.length;
          return (
            <button
              key={direccion}
              data-paso-mesa={direccion}
              disabled={!puede}
              onClick={() => irAMesa(destino)}
              className="flex-1 flex items-center justify-center gap-1.5"
              style={{
                minHeight: 60,
                borderRadius: 14,
                ...tecla(false),
                color: P.texto,
                fontWeight: 600,
                fontSize: M.texto + 2,
                opacity: puede ? 1 : 0.45,
                touchAction: "manipulation",
                transition: SUAVE,
              }}
            >
              {direccion < 0 && <ChevronLeft size={20} aria-hidden />}
              {direccion < 0 ? "Anterior" : "Siguiente"}
              {direccion > 0 && <ChevronRight size={20} aria-hidden />}
            </button>
          );
        })}
      </div>
    </div>
  );

  // En marcha o en pausa y por dónde va. El ▶ / ⏸, en su botón de arriba
  // (v115.4: el grande de aquí hacía lo mismo). Solo el de una sorpresa (lo
  // demás va en bucle).
  const tarjetaTransporte = refSorpresa && lleva(piezas.sorpresas.find((x) => x.clave === puesto)) && (
    <div data-transporte-video className="flex flex-col gap-2.5" style={enUso}>
      <div className="flex items-baseline justify-between gap-3">
        <span data-estado-video className="flex items-center gap-1.5 truncate" style={{ fontSize: M.texto + 1, fontWeight: 600, color: P.texto }}>
          {!puesto ? (
            "Nada puesto todavía"
          ) : (
            <>
              {tituloPuesto} ·{" "}
              {refTransporte.pausado ? <Pause size={14} fill="currentColor" aria-hidden /> : <Play size={14} fill="currentColor" aria-hidden />}
              {refTransporte.pausado ? "En pausa" : esLogo ? "En bucle" : "En marcha"}
            </>
          )}
        </span>
        {!esLogo && posicion != null && (
          <span data-tiempo-video style={{ ...cifra, fontSize: M.texto - 1, color: P.tenue, flexShrink: 0 }}>
            {duracion ? `${formatearTiempo(posicion)} / ${formatearTiempo(duracion)}` : formatearTiempo(posicion)}
          </span>
        )}
      </div>
      <div className="rounded-full" style={{ ...hueco, height: 7, overflow: "hidden", padding: 1 }}>
        <div
          className="rounded-full"
          style={{ height: 5, width: !esLogo && duracion ? `${Math.min(100, (posicion / duracion) * 100)}%` : 0, ...rellenoAvance, transition: "width .9s linear" }}
        />
      </div>
    </div>
  );

  // El estilo del marcador: dónde sale lo dice la Programación; aquí, con
  // relleno o sin él.
  const enMarcadorAhora = listaPantallas.some((p) => p.muestra === "marcador");
  const ponerEstilo = (estilo) => {
    ajusteMarcadorRef.current = { valor: estilo, hasta: Date.now() + AJUSTE_MESA };
    repintar();
    enviarOrden("estiloMarcador", estilo);
  };
  const tarjetaEstiloMarcador = enMarcadorAhora && esSuTiempo && (
    <div data-tarjeta-marcador className="flex flex-col gap-2" style={enUso}>
      <span style={etiqueta}>Marcador</span>
      <div className="flex gap-2">
        {Object.values(ESTILOS_MARCADOR).map((estilo) => {
          const activo = estiloMarcador === estilo;
          return (
            <button
              key={estilo}
              data-estilo-pantalla={estilo}
              onClick={() => ponerEstilo(estilo)}
              aria-pressed={activo}
              className="flex-1 flex items-center justify-center gap-2"
              style={{ minHeight: 44, padding: "0 14px", borderRadius: 12, transition: SUAVE, ...tecla(activo), color: activo ? P.texto : P.tenue, fontWeight: 600, fontSize: M.texto }}
            >
              {TEXTO_ESTILO[estilo]}
              {activo && <span className="rounded-full" style={{ width: 8, height: 8, background: P.oro }} />}
            </button>
          );
        })}
      </div>
    </div>
  );

  // ---------- La pista que suena (v125.7, él) ----------
  // Sus pistas eran las mezclas del DJ, de unos 20 minutos, ya grabadas:
  // « y » la adelantan o atrasan en la principal, la única que suena. Al
  // volver a ese tiempo, sigue donde se dejó.
  const conPista = todo ? listaPantallas.find((p) => p.pista?.clave) : null;
  const pistaAhora = conPista ? { ...conPista.pista, visto: conPista.visto } : null;
  const posicionPista = pistaAhora ? posicionAhora(pistaAhora, ahora) : null;
  const tarjetaPista = pistaAhora && (
    <div data-tarjeta-pista className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3 min-w-0">
        <span data-nombre-pista className="flex items-center gap-1.5 min-w-0" style={{ fontSize: M.texto + 1, fontWeight: 600, color: P.texto }}>
          <Music size={14} aria-hidden style={{ flexShrink: 0, color: P.oro }} />
          <span className="truncate">{pistaAhora.nombre || "Pista"}</span>
        </span>
        {posicionPista != null && (
          <span data-tiempo-pista style={{ ...cifra, fontSize: M.texto - 1, color: P.tenue, flexShrink: 0 }}>
            {pistaAhora.duracion ? `${formatearTiempo(posicionPista)} / ${formatearTiempo(pistaAhora.duracion)}` : formatearTiempo(posicionPista)}
          </span>
        )}
      </div>
      <div className="rounded-full" style={{ ...hueco, height: 7, overflow: "hidden", padding: 1 }}>
        <div
          className="rounded-full"
          style={{ height: 5, width: pistaAhora.duracion && posicionPista != null ? `${Math.min(100, (posicionPista / pistaAhora.duracion) * 100)}%` : 0, ...rellenoAvance, transition: "width .9s linear" }}
        />
      </div>
      {/* « y » y cuánto saltan, los tres a la vista en la misma fila; sin
          invertir con la mano (CLAUDE.md 1.4, regla 3: «atrás» quedaría a
          la derecha). */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          {[-1, 1].map((direccion) => {
            const texto = `${direccion < 0 ? "Atrás" : "Adelante"} ${salto < 60 ? `${salto} segundos` : "1 minuto"}`;
            const Icono = direccion < 0 ? ChevronsLeft : ChevronsRight;
            return (
              <button
                key={direccion}
                data-saltar-pista={direccion}
                onClick={() => enviarOrden("saltarPista", direccion * salto)}
                title={texto}
                aria-label={texto}
                className="flex items-center justify-center"
                style={{ width: M.salto, height: M.salto, borderRadius: 14, ...tecla(false), color: P.texto, transition: SUAVE, touchAction: "manipulation" }}
              >
                <Icono size={esTactil ? 22 : 19} />
              </button>
            );
          })}
        </div>
        <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${SALTOS.length}, 52px)`, flexShrink: 0 }}>
          {SALTOS.map((s) => {
            const puesto = s === salto;
            return (
              <button
                key={s}
                data-salto={s}
                aria-pressed={puesto}
                onClick={() => setSalto(s)}
                className="flex items-center justify-center"
                style={{
                  minHeight: 44,
                  borderRadius: 12,
                  ...tecla(puesto),
                  ...(puesto ? { background: P.oro, color: letraSobreOro(P) } : { color: P.texto }),
                  fontSize: M.texto,
                  fontWeight: 600,
                  transition: SUAVE,
                }}
              >
                {s < 60 ? `${s}s` : "1min"}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  // ---------- Las cajas (v129) ----------
  // «Ahora»: en su franja, el tiempo en que se está y desde cuándo; si no
  // hay conexión, eso, en rojo. Dentro, las pantallas, los avisos y lo que se
  // esté usando.
  const enUsoAhora = (tarjetaMesas || tarjetaEstiloMarcador || tarjetaTransporte) && (
    <>
      {tarjetaMesas}
      {tarjetaEstiloMarcador}
      {tarjetaTransporte}
    </>
  );
  const dentroDeAhora = [ultimo, lineaSoloAqui, lineaNota, lasPantallas, losAvisos, enUsoAhora].some(Boolean);
  const cajaAhora = (
    <CajaMando
      P={P}
      M={M}
      grupo="ahora"
      data-en-pantalla
      Icono={!oye ? IconoConexion : hayPantalla ? Monitor : MonitorOff}
      franja={!oye && !conectandose ? { ...ENCENDIDO_ROJO, border: "none", color: LETRA_SOBRE_ROJO } : null}
      nombre={
        !oye ? (
          <span data-conexion={todasMudas ? "mudas" : conexion}>{todasMudas ? tituloMudas(mudas) : tituloConexion(conexion)}</span>
        ) : (
          <span data-ahora>{!hayPantalla ? "La pantalla no está abierta" : tiempoVisto ? `Ahora: ${tiempoVisto.rotulo}` : "Ahora: nada todavía"}</span>
        )
      }
      nota={
        oye && hayPantalla && tiempoVisto?.desde && (
          <span data-desde style={{ whiteSpace: "nowrap" }}>
            desde las <span style={cifra}>{horaDeReal(tiempoVisto.desde)}</span>
          </span>
        )
      }
      relleno={10}
    >
      {dentroDeAhora && (
        <div className="flex flex-col gap-2.5">
          {ultimo}
          {lineaSoloAqui}
          {lineaNota}
          {lasPantallas}
          {losAvisos}
          {apagable(enUsoAhora)}
        </div>
      )}
    </CajaMando>
  );

  // Los botones de quien lo usa: todos o, sin todo el mando, los suyos.
  const susTiempos = piezas.tiempos.filter(lleva);
  const susSorpresas = piezas.sorpresas.filter(lleva);
  const cajaTiempos = (susTiempos.length > 0 || todo) && (
    <CajaMando P={P} M={M} grupo="tiempos" Icono={Clock} nombre="Tiempos">
      {susTiempos.length > 0 ? (
        <div className="grid" style={{ gap: 6, gridTemplateColumns: "minmax(0, 1fr)" }}>{susTiempos.map((t) => teclaPieza(t))}</div>
      ) : (
        <p style={{ fontSize: M.texto, color: P.texto, padding: "0 4px" }}>Todavía no hay tiempos: créalos en Configuración → Cronograma.</p>
      )}
    </CajaMando>
  );
  // De dos en dos; mientras se ve una, en una columna: la partida necesita
  // la línea entera y no deja un hueco al lado.
  const unaSorpresaPuesta = susSorpresas.some((x) => momentoVisto?.tipo === "sorpresa" && momentoVisto.clave === x.clave);
  const cajaSorpresas = susSorpresas.length > 0 && (
    <CajaMando P={P} M={M} grupo="sorpresas" Icono={Gift} nombre="Sorpresas" nota="al acabar, el Piloto">
      <div className="grid" style={{ gap: 6, gridTemplateColumns: `repeat(${unaSorpresaPuesta || susSorpresas.length === 1 ? 1 : 2}, minmax(0, 1fr))` }}>
        {susSorpresas.map((x) => teclaPieza(x, { titulo: x.titulo, notaDebajo: !unaSorpresaPuesta }))}
      </div>
    </CajaMando>
  );
  const cajaPiloto = todo && (
    <CajaMando P={P} M={M} grupo="piloto" Icono={Plane} nombre="Piloto automático" nota="en todas las pantallas">
      <div className="grid">{teclaPieza(piezas.piloto, { titulo: piezas.piloto.titulo })}</div>
    </CajaMando>
  );
  const cajaPista = tarjetaPista && (
    <CajaMando P={P} M={M} grupo="sonido" Icono={Music} nombre="Pista" relleno={12}>
      {tarjetaPista}
    </CajaMando>
  );

  // ---------- «Sonido», fijo abajo (v129) ----------
  // Qué suena, en su franja; silenciar, el volumen de la que suena (la
  // principal: no se elige aquí, lo dice la Programación) y el micro. El
  // grupo del volumen no se invierte con la mano (CLAUDE.md 1.4, regla 3);
  // los dos grupos, sí: el micro y la flecha de las ventanas, del pulgar.
  const colorSonido = acabadoGrupo(P, "sonido");
  const teclaBarra = { minHeight: ALTO_BARRA_SONIDO, borderRadius: 12, ...tecla(false), transition: SUAVE, touchAction: "manipulation" };
  const barraSonido = todo && (
    <div data-barra-sonido style={{ flexShrink: 0, background: fondoBarraSonido(P), boxShadow: "0 -8px 20px rgba(0,0,0,0.28)", position: "relative" }}>
      <div style={{ background: colorSonido.franja }}>
        <FranjaGrupo
          M={M}
          Icono={Volume2}
          nombre="Sonido"
          nota={oye && hayPantalla && <span data-suena>{textoSuena(rm, piezas, principal)}</span>}
          colores={{ color: colorSonido.letra }}
          style={{ maxWidth: ANCHO_DOS_COLUMNAS, margin: "0 auto" }}
        />
      </div>
      <div style={{ maxWidth: ANCHO_DOS_COLUMNAS, margin: "0 auto" }}>
        {micro?.aviso}
        <div className={`flex items-center zurdo:flex-row-reverse ${ancho ? "gap-3 px-3" : "gap-1.5 px-2.5"}`} style={{ paddingTop: 8, paddingBottom: AIRE_ABAJO_SONIDO }}>
          <div data-volumen-principal className={`flex-1 min-w-0 flex items-center ${ancho ? "gap-2.5" : "gap-1.5"}`} style={{ opacity: conSonido ? luz : 0.45 }}>
            <button
              disabled={!conSonido}
              onClick={() => enviarOrden("silencio", !silenciado)}
              className="flex items-center justify-center"
              style={{ ...teclaBarra, width: 48, flexShrink: 0, ...(silenciado ? ENCENDIDO_ROJO : {}), color: silenciado ? LETRA_SOBRE_ROJO : P.oro }}
              title={silenciado ? "Quitar el silencio" : "Silenciar"}
              aria-label={silenciado ? "Quitar el silencio" : "Silenciar"}
            >
              {silenciado ? <VolumeX size={21} /> : <Volume2 size={21} />}
            </button>
            {ancho && (
              <input
                type="range"
                min="0"
                max="100"
                step={PASO_VOLUMEN}
                disabled={!conSonido}
                value={silenciado ? 0 : volumen}
                onChange={(e) => enviarVolumen(Number(e.target.value))}
                aria-label="Volumen del vídeo"
                className="min-w-0"
                style={{ flex: 3, accentColor: P.oro, height: 30, margin: "0 6px" }}
              />
            )}
            {/* Mantener pulsado sigue subiendo o bajando. */}
            {[-1, 1].map((direccion) => (
              <button
                key={direccion}
                data-paso-volumen-video={direccion}
                disabled={!conSonido}
                {...pulsado(direccion)}
                className="flex-1 min-w-0 flex items-center justify-center"
                style={{ ...teclaBarra, color: P.texto, fontSize: 28, fontWeight: 600, lineHeight: 1, userSelect: "none", WebkitUserSelect: "none", order: direccion < 0 ? 0 : 2 }}
                title={`${direccion < 0 ? "Bajar" : "Subir"} ${PASO_VOLUMEN}% (mantén pulsado para seguir)`}
                aria-label={direccion < 0 ? "Bajar el volumen" : "Subir el volumen"}
              >
                {direccion < 0 ? "−" : "+"}
              </button>
            ))}
            <span
              data-cifra-volumen-video
              className="flex items-center justify-center"
              style={{ ...hueco, ...cifra, width: 54, minHeight: ALTO_BARRA_SONIDO, borderRadius: 12, flexShrink: 0, order: 1, fontSize: 16, fontWeight: 600, color: silenciado || !conSonido ? P.tenue : P.texto }}
            >
              {silenciado || !conSonido ? "—" : `${volumen}%`}
            </span>
          </div>
          {micro?.boton}
          <span aria-hidden style={{ width: HUECO_FLECHA, flexShrink: 0 }} />
        </div>
      </div>
    </div>
  );

  // Los archivos de la noche, los mismos en todos los ordenadores (v125.8).
  const nombreDe = ({ tipo, clave }) => (tipo === "pista" ? pistas : guardados)[clave];
  // ¿Es el que se ve ahora en la pantalla de este ordenador?
  const seVeAqui = (clave) => abiertaAqui && clave !== VIDEO_REPOSO && listaPantallas.some((p) => p.numero === leerNumeroPantalla() && p.poniendo === clave);
  const videos = !esTactil && todo && (
        <div className="flex flex-col" style={tarjeta}>
          <button
            data-plegar-videos
            onClick={() => setVideosAbierto((a) => !a)}
            aria-expanded={videosAbierto}
            className="w-full flex items-center justify-between px-4"
            style={{ minHeight: 48, color: P.texto }}
          >
            <span style={etiqueta}>Archivos de este ordenador</span>
            <span data-cuenta-archivos className="flex items-center gap-2" style={{ fontSize: M.texto - 1, color: P.tenue }}>
              {archivos.filter((a) => nombreDe(a)).length}/{archivos.length}
              <ChevronDown size={16} style={{ transform: videosAbierto ? "rotate(180deg)" : "none", transition: SUAVE }} />
            </span>
          </button>
          {videosAbierto && (
          // Estrecha también en el Mac: «Elegir», cerca de su nombre (norma 1.2.6).
          <div className="flex flex-col gap-2 px-4 pb-3" style={{ maxWidth: ANCHO_LISTA_ARCHIVOS }}>
          {archivos.map((a) => {
            const { tipo, clave, nombre } = a;
            const esPista = tipo === "pista";
            const cargado = nombreDe(a);
            const Icono = esPista ? Music : Film;
            const que = `${esPista ? "la pista" : "el vídeo"} de «${nombre}»`;
            return (
            // La papelera, delante del nombre y fuera de la etiqueta: tocarla
            // no abre el selector de archivos. Sin cargar, solo su hueco.
            <div key={`${tipo}-${clave}`} data-fila-archivo={`${tipo}-${clave}`} className="flex items-center gap-3">
              <span className="flex items-center justify-center" style={{ width: 24, flexShrink: 0 }}>
                {cargado && (
                  <BotonQuitar
                    borrar
                    data-quitar-video={esPista ? undefined : clave}
                    data-quitar-pista={esPista ? clave : undefined}
                    titulo={`Eliminar ${que} de este ordenador`}
                    pregunta={{
                      titulo: `¿Eliminar ${que} de este ordenador?`,
                      texto:
                        !esPista && seVeAqui(clave)
                          ? "Es el que se ve ahora en la pantalla de este ordenador: en su lugar entra el Piloto automático. El archivo de tu Mac no se toca: se puede volver a elegir."
                          : "Se borra la copia guardada en Multimedia. El archivo de tu Mac no se toca: se puede volver a elegir.",
                      rotulo: "Sí, eliminar",
                    }}
                    onClick={() => (esPista ? quitarPista(clave) : quitar(clave))}
                  />
                )}
              </span>
              <label className="flex-1 min-w-0 flex items-center gap-3" style={{ fontSize: M.texto, color: P.texto, cursor: "pointer" }}>
                <span className="flex items-center gap-2" style={{ width: ANCHO_NOMBRE_ARCHIVO, flexShrink: 0, fontWeight: 600 }}>
                  <Icono size={14} aria-label={esPista ? "Pista" : "Vídeo"} style={{ flexShrink: 0, color: P.oro }} />
                  <span className="truncate">{nombre}</span>
                </span>
                <span className="truncate flex-1" style={{ color: cargado ? P.texto : P.tenue }}>
                  {cargado || "Sin cargar"}
                </span>
                <span className="flex items-center gap-1 px-3 py-1.5" style={{ borderRadius: 10, ...tecla(false), color: P.texto }}>
                  <Upload size={14} /> Elegir
                </span>
                <input type="file" accept={esPista ? "audio/*" : "video/*"} className="hidden" onChange={(e) => (esPista ? cargarPista : cargar)(clave, e.target.files?.[0])} />
              </label>
            </div>
            );
          })}
          <p style={{ fontSize: M.texto - 1, color: P.tenue }}>
            Carga los mismos en todos los ordenadores: así cualquiera puede hacer de otro si falla.
          </p>
          </div>
          )}
          {/* «Abrir la pantalla», siempre a la vista, fuera de lo plegado
              (v117.1, él: «ese botón tiene que quedar por fuera»). */}
          <div className="px-4 pb-3">
            <button
              data-abrir-pantalla
              data-pantalla-abierta={abiertaAqui}
              onClick={() => {
                if (!abrirVentanaPantalla()) aviso("El navegador no deja abrir la pantalla", "Permite las ventanas emergentes para esta web y vuelve a pulsar.");
              }}
              className={`w-full flex items-center justify-center gap-2${abiertaAqui ? " pantalla-abierta-latido" : ""}`}
              style={{
                minHeight: 44,
                borderRadius: 12,
                ...tecla(true),
                ...(abiertaAqui ? ENCENDIDO_ROJO : {}),
                color: abiertaAqui ? LETRA_SOBRE_ROJO : P.texto,
                fontWeight: 600,
                fontSize: M.texto,
                letterSpacing: abiertaAqui ? "0.06em" : undefined,
                transition: SUAVE,
              }}
              title={abiertaAqui ? "La pantalla de este ordenador está abierta: tócalo para traerla delante" : undefined}
            >
              <Monitor size={16} /> {abiertaAqui ? "PANTALLA ABIERTA" : "Abrir la pantalla"}
            </button>
          </div>
        </div>
  );

  return colocar(
    puedeEditar
      ? { ahora: cajaAhora, tiempos: editor, archivos: videos }
      : { ahora: cajaAhora, tiempos: apagable(cajaTiempos), sorpresas: apagable(cajaSorpresas), piloto: apagable(cajaPiloto), pista: apagable(cajaPista), archivos: videos },
    { pie: barraSonido },
  );
}
