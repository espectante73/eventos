// Multimedia → Vídeo (v58): el mando de la pantalla de la tele. Los botones
// de los vídeos (Logo, Fotos 1, Fotos 2 y, desde la v120, los que se
// añadan) y, en el ordenador, cargar sus vídeos y abrir la pantalla
// (PaginaPantalla.jsx). Mismo lenguaje que el
// mando de la música, ya aprobado: recibe sus materiales (paleta, tecla,
// tarjeta y medidas) de VentanaMusicaEvento en vez de copiarlos.
//
// Varias pantallas (v113, lib/pantallas.js): las cuenta, dice lo que le
// falta a cada una y elige cuál suena («Sonido del vídeo»: por defecto,
// ninguna). Al poner un vídeo, todas arrancan a la vez.
//
// Transporte y volumen (v113.2, él: «no tiene para subir volumen y no
// puedo diferenciar si el vídeo está parado o en marcha»): las piezas de
// Audio, que llegan de VentanaMusicaEvento (rellenoAvance, hueco), y su
// «mantener pulsado» (useMantenerPulsado).
//
// Cada botón lleva su ▶ / ⏸ (v115.4, él: «play o pausa son iconos que
// deberían verse en los cinco botones»); «Acomodación» y «Marcador», ▶ los
// pone y ■ los quita. Sin el botón grande de debajo, que hacía lo mismo
// (él). El nombre, arriba y fuera de los iconos; el vídeo que está puesto
// se parte por la mitad (v115.7, él, su dibujo y el boceto 3): ⏮ vuelve al
// principio en todas y ⏸ / ▶ pausa o sigue: resaltado, lo que hace el
// toque (v115.8, él: «tienes invertido el funcionamiento play / pausa»; en
// marcha, ⏸; en pausa, ▶) y, en marcha, esa mitad rellena del dorado de la
// apariencia elegida.
//
// La llamada a las mesas (v114, lib/llamadaMesas.js): el cuarto botón,
// «Acomodación» (se llamaba «Mesas»), pone en todas las pantallas la primera mesa del orden de la
// lista para acomodadores; luego, Anterior / Siguiente y Terminar (vuelve
// al Logo). Las diapositivas las cuenta cada pantalla: el mando no
// necesita los nombres.
//
// `botones` (botonesDelVideo, lib/permisos.js): sin `todo`, solo «Mesas»
// (v114.1, el capitán de acomodadores) y/o «Marcador» (v115).
// `apagadoMesas` ({ titulo, texto } o null): por qué aún no se puede
// (para un colaborador, hasta que se marca «Acomodación» en Tiempo real).
//
// El marcador de la entrada (v115, lib/marcadorPantalla.js): «Marcador» lo
// pone en la pantalla que se elija (las demás, el Logo), con relleno o sin
// él. Se quita con «Ninguna» o, solo, al marcar «Cóctel» en Tiempo real
// (`estadoMarcador`: { terminado, sinPaso }).
//
// Paneles que se colocan (v117, él: «si estoy configurando vídeo, que yo
// pueda mover los paneles, ponerlo en vertical, ponerlo en horizontal»):
// «En pantalla», «Botones» (con las tarjetas que salen al usarlos:
// Marcador, Acomodación y la barra de avance), «Sonido del vídeo» y
// «Archivos de este ordenador». Los coloca `colocar` (VentanaMusicaEvento),
// el mismo que coloca los de Audio, con el orden y la disposición que se
// eligen en la Apariencia.
//
// Los archivos (v125.8, él: «que estén todos los archivos en todos los
// lugares disponibles, se muestren o no»): la misma lista en todos los
// ordenadores (archivosDe, lib/programacion.js), vídeos y pistas, con su
// cuenta. Así cualquiera puede hacer de otro: tocando su caja en «Ahora» se
// elige quién lo releva (lib/relevoPantallas.js).
//
// La papelera de cada archivo cargado (v117, su boceto 2): a la izquierda del
// todo; borra la copia guardada en este ordenador, no el archivo. Si el que
// se quita es el que se ve, las pantallas vuelven al Logo.
//
// Los botones, de la base (v120, lib/botonesVideo.js): su nombre y su
// orden, los mismos en todos los dispositivos. Con «Programación» (v125, la
// Apariencia, solo el anfitrión: `editandoBotones`), la rejilla pasa a la
// programación de cada tiempo y cada sorpresa (ProgramacionMultimedia.jsx).
//
// El mando por tiempos (v125.5, su boceto; lib/mandoTiempos.js): con
// Multimedia entero, un botón por tiempo del Cronograma, uno por sorpresa
// y el Piloto automático. Tocar uno = cada pantalla hace lo programado y la
// principal suena; un tiempo se apunta también en Tiempo real
// (`marcarTiempoReal`). Arriba, «Ahora»: el tiempo, lo que enseña cada
// pantalla y qué suena. El que se ve, partido en ⏮ | ⏸ / ▶; los ya pasados,
// con su hora real. Sin el panel «Sonido del vídeo»: suena la principal.
// Los de solo «Mesas» o «Marcador» siguen con sus botones de antes.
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
import { Monitor, MonitorOff, Upload, Play, Pause, Square, SkipBack, Volume1, Volume2, VolumeX, ChevronLeft, ChevronRight, ChevronDown, ChevronsLeft, ChevronsRight, Check, Music, Film, X, Wifi, WifiOff } from "lucide-react";
import { BotonQuitar } from "../../components/PreguntaSeguridad";
import { usePantallasDelMando } from "../../lib/usePantallasDelMando";
import { CONECTADO, CONECTANDO, SIN_CONEXION, SOLO_AQUI, seManda, textoSoloAqui, tituloConexion, textoUltimo, textoMudas, tituloMudas, TEXTO_TODAS_MUDAS } from "../../lib/conexionMando";
import { guardarVideo, borrarVideo, leerTodosLosVideos, guardarPista, borrarPista, leerTodasLasPistas } from "../../lib/almacenPistas";
import { VIDEO_REPOSO, abrirVentanaPantalla, pantallaAbiertaAqui } from "../../lib/ventanaMusica";
import { ENCENDIDO_ROJO, LETRA_SOBRE_ROJO, CON_SONIDO, ALTAVOZ_VIVO, letraSobreOro, rojoConexion } from "../../lib/temasMusica";
import { momentoDe, piezasDelMando, resumenMando, textoSuena, faltasDePieza, textoFaltaEn, textosRotos, marcasParaIr, marcasDeToques, horaDeTiempo, desdeDeTiempo } from "../../lib/mandoTiempos";
import { pantallaPrincipalDe, archivosDe, CLAVE_CORTINILLA } from "../../lib/programacion";
import { relevosDe, suplentesDe, sinToque, textoSinToque, notasSuplente, textoRelevo } from "../../lib/relevoPantallas";
import { marcasAbiertas, horaDeReal, AVISOS_TIEMPO_REAL } from "../../lib/tiemposReales";
import { BOTON_MESAS, BOTON_MARCADOR, botonesVideo, videosDe, tituloBoton } from "../../lib/botonesVideo";
import { ProgramacionMultimedia } from "./ProgramacionMultimedia";
import {
  resumenPantallas,
  textoFalta,
  textoPantallas,
  horaDeArranque,
  posicionAhora,
  textoAnteriores,
  textoSinNombres,
  VOLUMEN_PANTALLA,
  NUMEROS_PANTALLA,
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
// En el ordenador, hasta cinco botones por fila; en el móvil, dos (en una
// fila no caben sus nombres).
const POR_FILA = { tactil: 2, ordenador: 5 };
// La columna del nombre en «Archivos de este ordenador»: cabe «4 · Picoteo
// y Cena» (v125.8: también los tiempos).
const ANCHO_NOMBRE_ARCHIVO = 150;
const ANCHO_LISTA_ARCHIVOS = 600;

// Cuánto salta la pista con « y », en segundos (v125.7, él: «de 10 en 10,
// o 30, o 1 minuto»).
const SALTOS = [10, 30, 60];

// «al Logo» o, renombrado, «a «Portada»».
const alReposo = (titulo) => (titulo === "Logo" ? "al Logo" : `a «${titulo}»`);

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
  botones = { todo: true, mesas: true, marcador: false },
  apagadoMesas = null,
  estadoMarcador = { terminado: false, sinPaso: false },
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
  // Sin él (pruebas, otro uso), en columna y en el orden de siempre.
  colocar = (partes) => (
    <div className="flex flex-col gap-3" style={{ maxWidth: M.ancho, margin: "0 auto" }}>
      {Object.entries(partes).map(([clave, contenido]) => contenido && <div key={clave}>{contenido}</div>)}
    </div>
  ),
}) {
  const soloPantalla = !botones.todo;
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
  // Los botones, en su orden (v120), y los que ve este: sin `todo`, solo
  // «Acomodación» y/o «Marcador».
  const lista = botonesVideo(evento);
  const listaVideos = videosDe(lista);
  const tituloDe = (clave) => tituloBoton(lista, clave);
  const tituloReposo = tituloDe(VIDEO_REPOSO);
  const visibles = lista.filter((b) => (b.clave === BOTON_MESAS ? botones.mesas : b.clave === BOTON_MARCADOR ? botones.marcador : !soloPantalla));
  const r = resumenPantallas(pantallas, listaVideos, VERSION_APP);
  const cuantosBotones = visibles.length;
  const filasBotones = Math.ceil(cuantosBotones / (esTactil ? POR_FILA.tactil : POR_FILA.ordenador));
  const columnasBotones = filasBotones > 0 ? Math.ceil(cuantosBotones / filasBotones) : 1;
  const hayPantalla = hayPresente || r.cuantas > 0 || mudas.length > 0;

  // El transporte, el de la pantalla que manda (la que suena o la 1).
  const ref = r.referencia;

  // El mando por tiempos (v125.5, lib/mandoTiempos.js): con Multimedia
  // entero; los de solo «Mesas» o «Marcador», con sus botones de antes.
  const porTiempos = !soloPantalla;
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
  // El transporte: con el mando por tiempos, solo el de una sorpresa (los
  // tiempos y el Piloto van en bucle); con el de antes, el de la que suena.
  const refTransporte = porTiempos ? refSorpresa : ref;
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
    if (apagadoMesas) {
      preguntar({ ...apagadoMesas, soloAviso: true });
      return;
    }
    ajusteMesaRef.current = { valor: indice, hasta: Date.now() + AJUSTE_MESA };
    repintar();
    enviarOrden(indice == null ? "terminarMesas" : "mesas", indice, { a: horaDeArranque() });
  };

  // El marcador: en qué pantalla y con qué estilo, lo que cuentan las
  // pantallas y, mientras llega, lo que acaba de pedir el mando.
  const ajusteMarcadorRef = useRef(null);
  const marcador =
    ajusteMarcadorRef.current && Date.now() < ajusteMarcadorRef.current.hasta
      ? ajusteMarcadorRef.current.valor
      : { en: r.marcador?.en ?? null, estilo: estiloValido(r.marcador?.estilo) };
  const enMarcador = !estadoMarcador.terminado && marcador.en != null;
  // La tarjeta para elegir la pantalla, abierta al tocar «Marcador».
  const [eligiendoMarcador, setEligiendoMarcador] = useState(false);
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
  const ponerMarcador = (en, estilo = marcador.estilo) => {
    if (en != null && r.anteriores.includes(en)) {
      avisarAnterior([en]);
      return;
    }
    ajusteMarcadorRef.current = { valor: { en, estilo }, hasta: Date.now() + AJUSTE_MESA };
    repintar();
    enviarOrden("marcador", en, { estilo, a: horaDeArranque() });
  };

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
  // `conNombres`: hace falta haber sabido antes qué mesas tienen.
  const puedeMandar = ({ conNombres = false } = {}) => {
    if (!conectado) {
      if (!conNombres || r.cuantas > 0) return true;
      aviso(tituloConexion(conexion), `${textoUltimo(null, 0)} Espera unos segundos y vuelve a tocar.`);
      return false;
    }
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

  const empezarMesas = () => {
    if (apagadoMesas) {
      aviso(apagadoMesas.titulo, apagadoMesas.texto);
      return;
    }
    if (!puedeMandar({ conNombres: true })) return;
    if (!r.mesas) {
      aviso("Las pantallas no tienen los nombres", "Ábrelas con la cuenta del anfitrión: los nombres de las mesas solo los ve él.");
      return;
    }
    if (!titulosMesas.length) {
      aviso("No hay mesas que llamar", "Ninguna familia confirmada tiene mesa todavía (Acomodación).");
      return;
    }
    if (!enMesas) irAMesa(0);
  };

  const empezarMarcador = () => {
    if (estadoMarcador.terminado) {
      aviso("La acreditación ha terminado", "El marcador se quitó al marcar «Cóctel» en Tiempo real. Si se marcó sin querer, desmárcalo allí.");
      return;
    }
    if (!puedeMandar({ conNombres: true })) return;
    if (!r.marcador) {
      aviso("Las pantallas no tienen los nombres", "Ábrelas con la cuenta del anfitrión: las familias solo las ve él.");
      return;
    }
    setEligiendoMarcador(true);
    // Con una sola pantalla, directo a ella.
    if (!enMarcador && r.numeradas.length === 1) ponerMarcador(r.numeradas[0].numero);
  };
  const quitarMarcador = () => {
    setEligiendoMarcador(false);
    ponerMarcador(null);
  };

  // Al principio, en todas a la vez; si está en pausa, se queda en pausa
  // (v115.7: retroceder no arranca nada sin querer).
  const alPrincipio = () => enviarOrden("principio", null, { a: horaDeArranque() });
  // Pausar o seguir el que está puesto, también el Logo (v115.4).
  // Con el mando por tiempos, cada pantalla puede enseñar un vídeo
  // distinto: el punto vale para las que enseñan el mismo (`clave`).
  const alternar = () => {
    const base = refTransporte || ref;
    if (!base) return;
    if (base.pausado) enviarOrden("reanudar", null, { a: horaDeArranque(), desde: base.posicion, ...(porTiempos ? { clave: base.poniendo } : {}) });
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
  const tocarPieza = async (pieza) => {
    if (!puedeMandar()) return;
    // Sin conexión, lo último que salió vale más que lo último que se supo.
    const antes = (!conectado && enviadoRef.current) || { momento: momentoVisto, tiempo: tiempoVisto };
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
    ...(porTiempos && mudas.length > 0 && !todasMudas && !soloAqui ? [textoMudas(mudas)] : []),
    // Un vídeo dañado o congelado (v126.1).
    ...textosRotos(pantallas, piezas),
    // Lo primero: con una versión anterior, la pantalla no hace caso.
    ...(r.anteriores.length > 0 ? [textoAnteriores(r.anteriores)] : []),
    ...r.repetidos.map((n) => `Dos pantallas son la ${n}: cambia el número en una de ellas.`),
    ...(r.sinNombres.length > 0 ? [textoSinNombres(r.sinNombres)] : []),
    // Las de reserva, listas para relevar a la principal (v125.8).
    ...(porTiempos && sinToque(pantallas, principal).length > 0 ? [textoSinToque(sinToque(pantallas, principal), principal)] : []),
    // Con el mando por tiempos, lo que falta lo dice cada botón.
    ...(porTiempos ? [] : r.faltas.map(textoFalta)),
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
      // El que se ve, fuera: las pantallas vuelven al Logo (si lo hay).
      if (r.poniendo === clave && clave !== VIDEO_REPOSO && guardados[VIDEO_REPOSO]) enviarOrden("poner", VIDEO_REPOSO, { a: horaDeArranque() });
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
  // Quitar una sorpresa: su vídeo, de este ordenador; si es la que se ve,
  // las pantallas vuelven al Logo.
  const alQuitarSorpresa = async (clave) => {
    if (guardados[clave]) await quitar(clave);
    else if (r.poniendo === clave) enviarOrden("poner", VIDEO_REPOSO, { a: horaDeArranque() });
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

  // Cada botón: el nombre arriba y, debajo, su icono (v115.7).
  const ALTO_TECLA = M.bloque + 14;
  const ICONO_TECLA = M.nombre + 3;
  const nombreTecla = (titulo, activo) => (
    <span className="block text-center truncate px-2" style={{ paddingTop: 9, fontSize: M.nombre, fontWeight: 600, color: activo ? P.texto : P.tenue }}>
      {titulo}
    </span>
  );
  const teclaEntera = { minHeight: ALTO_TECLA, borderRadius: 14, transition: SUAVE, padding: 0 };
  // Un botón entero: el nombre, su icono y, si lo hay, por qué está apagado.
  const contenidoTecla = (titulo, Icono, activo, nota = null) => (
    <>
      {nombreTecla(titulo, activo)}
      <span className="flex-1 flex flex-col items-center justify-center gap-1 pb-2">
        <Icono size={ICONO_TECLA} fill="currentColor" aria-hidden style={{ color: activo ? P.oro : P.tenue }} />
        {nota}
      </span>
    </>
  );

  // Sin conexión, o conectando (v126): lo dice la propia tarjeta de arriba,
  // con lo último que se supo.
  const rojo = rojoConexion(P);
  const IconoConexion = conexion === CONECTANDO ? Wifi : todasMudas ? MonitorOff : WifiOff;
  const avisoConexion = (que) => (
    <>
      <div className="flex items-center gap-2" style={{ color: conexion === CONECTANDO ? P.texto : rojo }}>
        <IconoConexion size={18} style={{ flexShrink: 0 }} />
        <span data-conexion={todasMudas ? "mudas" : conexion} style={{ fontSize: M.texto + 1, fontWeight: 700 }}>
          {todasMudas ? tituloMudas(mudas) : tituloConexion(conexion)}
        </span>
      </div>
      <span data-ultimo style={{ fontSize: M.texto, color: P.texto }}>
        {textoUltimo(que, oido)}
        {todasMudas && ` ${TEXTO_TODAS_MUDAS}`}
      </span>
    </>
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
  const apagable = (contenido) => contenido && <div style={{ opacity: conexion === SIN_CONEXION || todasMudas ? 0.45 : 1, transition: SUAVE }}>{contenido}</div>;

  const pantallaDeAntes = !oye ? (
    <div data-en-pantalla className="flex flex-col gap-2 px-4 py-3" style={tarjeta}>
      {avisoConexion(enMesas ? titulosMesas[indiceMesa] : r.poniendo && tituloDe(r.poniendo))}
      {lineaNota}
    </div>
  ) : (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2 px-4 py-3" style={{ ...tarjeta, color: hayPantalla ? P.texto : P.tenue, fontSize: M.texto }}>
        {hayPantalla ? <Monitor size={18} /> : <MonitorOff size={18} />}
        <span data-resumen-pantallas>
          {hayPantalla
            ? `En pantalla: ${enMesas ? titulosMesas[indiceMesa] : (r.poniendo && tituloDe(r.poniendo)) || "nada todavía"}${enMarcador ? ` · marcador en la ${marcador.en}` : ""}${r.cuantas > 0 ? ` · ${textoPantallas(r.cuantas)}` : ""}`
            : "La pantalla no está abierta"}
        </span>
      </div>
      {lineaSoloAqui && <div className="px-4 py-2" style={tarjeta}>{lineaSoloAqui}</div>}
      {avisos.length > 0 && !soloPantalla && (
        <div data-avisos-pantallas className="flex flex-col gap-1 px-4 py-2" style={{ ...tarjeta, color: P.oro, fontSize: M.texto }}>
          {avisos.map((a) => (
            <span key={a}>{a}</span>
          ))}
        </div>
      )}
    </div>
  );

  // «Ahora» (v125.5, su boceto): el tiempo en que se está y desde cuándo,
  // lo que enseña cada pantalla (la principal, con su altavoz) y qué suena.
  const verde = P.claro ? CON_SONIDO : ALTAVOZ_VIVO;

  // El relevo (v125.8, lib/relevoPantallas.js): se toca la caja de la que
  // falla y se elige cuál hace de ella. Se deshace con «Devolver».
  const archivos = archivosDe(evento);
  const relevos = porTiempos ? relevosDe(pantallas) : [];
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
  const pantallaPorTiempos = (
    <div className="flex flex-col gap-3">
      <div data-en-pantalla className="flex flex-col gap-2.5 px-4 py-3" style={{ ...tarjeta, color: hayPantalla ? P.texto : P.tenue }}>
        {!oye ? (
          avisoConexion(tiempoVisto?.rotulo || momentoVisto?.titulo)
        ) : (
        <div className="flex items-center gap-2">
          {hayPantalla ? <Monitor size={18} style={{ flexShrink: 0 }} /> : <MonitorOff size={18} style={{ flexShrink: 0 }} />}
          <span data-ahora className="truncate" style={{ fontSize: M.texto + 1, fontWeight: 700 }}>
            {!hayPantalla ? "La pantalla no está abierta" : tiempoVisto ? `Ahora: ${tiempoVisto.rotulo}` : "Ahora: nada todavía"}
          </span>
          {hayPantalla && tiempoVisto?.desde && (
            <span data-desde className="ml-auto" style={{ fontSize: M.texto - 1, color: P.tenue, flexShrink: 0 }}>
              desde las <span style={cifra}>{horaDeReal(tiempoVisto.desde)}</span>
            </span>
          )}
        </div>
        )}
        {lineaSoloAqui}
        {lineaNota}
        {(conectado ? hayPantalla : r.cuantas > 0) && (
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
            {oye && (
              <span data-suena className="flex items-center gap-1.5" style={{ fontSize: M.texto - 1, color: P.tenue }}>
                <Volume1 size={15} strokeWidth={2.6} aria-hidden style={{ color: verde, flexShrink: 0 }} />
                {textoSuena(rm, piezas, principal)}
              </span>
            )}
          </>
        )}
      </div>
      {conectado && avisos.length > 0 && (
        <div data-avisos-pantallas className="flex flex-col gap-1 px-4 py-2" style={{ ...tarjeta, color: P.oro, fontSize: M.texto }}>
          {avisos.map((a) => (
            <span key={a}>{a}</span>
          ))}
        </div>
      )}
    </div>
  );
  const pantalla = porTiempos ? pantallaPorTiempos : pantallaDeAntes;

  // El que se ve, partido (v115.7, su boceto 3): ⏮ vuelve al principio en
  // todas y ⏸ / ▶ pausa o sigue; resaltado, lo que hace el toque (v115.8)
  // y, en marcha, esa mitad dorada. `id`: «tipo:clave» de la pieza.
  const teclaPartida = (id, titulo) => {
    const base = refTransporte || ref;
    const enMarcha = !base?.pausado;
    return (
      <div
        key={id}
        data-pieza-puesta={id}
        role="group"
        aria-label={titulo}
        className="relative flex flex-col overflow-hidden"
        style={{ minHeight: ALTO_TECLA, borderRadius: 14, transition: SUAVE, ...tecla(true) }}
      >
        {nombreTecla(titulo, true)}
        <div className="flex-1 flex" style={{ minHeight: 44 }}>
          <button
            data-principio-video
            onClick={alPrincipio}
            className="flex-1 flex items-center justify-center"
            style={{ color: P.oro, touchAction: "manipulation" }}
            aria-label={`${titulo}: al principio`}
            title="Al principio, en todas las pantallas"
          >
            <SkipBack size={ICONO_TECLA} fill="currentColor" aria-hidden />
          </button>
          <span aria-hidden style={{ width: 1, background: P.linea, marginBottom: 8 }} />
          <button
            data-alternar-pieza={id}
            data-en-marcha={enMarcha}
            onClick={alternar}
            className="flex-1 flex items-center justify-center gap-1.5"
            style={{ ...(enMarcha ? { background: P.oroRelleno, color: P.oscuro } : { color: P.oro }), transition: SUAVE, touchAction: "manipulation" }}
            aria-pressed={true}
            aria-label={enMarcha ? `${titulo}: en marcha; pausar` : `${titulo}: en pausa; seguir`}
            title={enMarcha ? "Pausar en todas las pantallas" : "Seguir en todas las pantallas"}
          >
            <Pause size={ICONO_TECLA} fill="currentColor" aria-hidden data-resaltado={enMarcha} style={{ opacity: enMarcha ? 1 : 0.3 }} />
            <span aria-hidden style={{ fontSize: M.nombre, fontWeight: 600, opacity: 0.5 }}>/</span>
            <Play size={ICONO_TECLA} fill="currentColor" aria-hidden data-resaltado={!enMarcha} style={{ opacity: enMarcha ? 0.3 : 1 }} />
          </button>
        </div>
      </div>
    );
  };
  // Lo que va debajo del ▶ de cada botón: «Ahora», lo que falta o la hora
  // real del tiempo.
  const notaPieza = (contenido, color = P.tenue) => (
    <span data-nota-pieza className="flex items-center gap-1" style={{ ...etiqueta, letterSpacing: "0.06em", color, textAlign: "center" }}>
      {contenido}
    </span>
  );
  // Cada pieza del mando por tiempos (v125.5): un tiempo, una sorpresa o el
  // Piloto. La que se ve, partida; el tiempo en que se está (con una
  // sorpresa encima), resaltado con «Ahora»: tocarlo vuelve a lo suyo.
  const teclaPieza = (pieza, { titulo = pieza.rotulo, notaFija = null } = {}) => {
    const id = `${pieza.tipo}:${pieza.clave}`;
    if (momentoVisto?.tipo === pieza.tipo && momentoVisto?.clave === pieza.clave) return teclaPartida(id, titulo);
    const esAhora = pieza.tipo === "tiempo" && tiempoVisto?.clave === pieza.clave;
    const faltan = faltasDePieza(pieza, pantallas);
    const hora = pieza.tipo === "tiempo" ? horaDeTiempo(evento?.cronogramaBloques, evento?.cronogramaReales, pieza.indice) : "";
    const nota = esAhora
      ? notaPieza("Ahora", P.oro)
      : faltan.length
        ? notaPieza(textoFaltaEn(faltan))
        : hora
          ? notaPieza(
              <>
                <Check size={11} strokeWidth={3} aria-hidden /> {hora}
              </>
            )
          : notaFija && notaPieza(notaFija);
    return (
      <button
        key={id}
        data-pieza={id}
        onClick={() => tocarPieza(pieza)}
        className="relative flex flex-col items-stretch"
        style={{ ...teclaEntera, ...tecla(esAhora) }}
        aria-pressed={esAhora}
      >
        {contenidoTecla(titulo, Play, esAhora, nota)}
      </button>
    );
  };
  const teclaMesas = ({ clave, titulo }) => (
    <button
      key={clave}
      data-empezar-mesas
      onClick={enMesas ? () => irAMesa(null) : empezarMesas}
      className="relative flex flex-col items-stretch"
      style={{ ...teclaEntera, ...tecla(enMesas), opacity: apagadoMesas || (hayPantalla && !titulosMesas.length) ? 0.45 : 1 }}
      aria-pressed={enMesas}
      aria-disabled={Boolean(apagadoMesas)}
    >
      {/* Apagado, dice cuándo se enciende sin tener que tocarlo. */}
      {contenidoTecla(
        titulo,
        enMesas ? Square : Play,
        enMesas,
        apagadoMesas && (
          <span data-mesas-apagadas style={{ ...etiqueta, color: P.tenue, textAlign: "center" }}>
            Se enciende en Tiempo real
          </span>
        )
      )}
    </button>
  );
  const teclaMarcador = ({ clave, titulo }) => (
    <button
      key={clave}
      data-empezar-marcador
      onClick={enMarcador ? quitarMarcador : empezarMarcador}
      className="relative flex flex-col items-stretch"
      style={{ ...teclaEntera, ...tecla(enMarcador), opacity: estadoMarcador.terminado ? 0.45 : 1 }}
      aria-pressed={enMarcador}
      aria-disabled={estadoMarcador.terminado}
    >
      {contenidoTecla(
        titulo,
        enMarcador ? Square : Play,
        enMarcador,
        estadoMarcador.terminado && (
          <span data-marcador-terminado style={{ ...etiqueta, color: P.tenue, textAlign: "center" }}>
            Se quitó con «Cóctel»
          </span>
        )
      )}
    </button>
  );

  // El marcador del mando de solo «Marcador»: en qué pantalla (las demás,
  // el Logo) y con relleno o sin él. «Ninguna» lo quita.
  const tarjetaMarcadorDeAntes = botones.marcador && !estadoMarcador.terminado && (eligiendoMarcador || enMarcador) && (
    <div data-tarjeta-marcador className="flex flex-col gap-2 px-4 py-3" style={tarjeta}>
      <span style={etiqueta}>Marcador en la pantalla</span>
      <div className="flex flex-wrap gap-2">
        {[{ numero: null }, ...r.numeradas].map(({ numero }) => {
          const activa = numero == null ? marcador.en == null : marcador.en === numero;
          // La de una versión anterior no lo sabe enseñar: apagada.
          const anterior = numero != null && r.anteriores.includes(numero);
          return (
            <button
              key={numero ?? "ninguna"}
              data-marcador-pantalla={numero ?? "ninguna"}
              onClick={() => (numero == null ? quitarMarcador() : ponerMarcador(numero))}
              aria-pressed={activa}
              className="flex items-center justify-center gap-2"
              style={{ minHeight: 44, minWidth: 56, padding: "0 14px", borderRadius: 12, transition: SUAVE, ...tecla(activa), color: activa ? P.texto : P.tenue, fontWeight: 600, fontSize: M.texto, opacity: anterior ? 0.45 : 1 }}
            >
              {numero == null ? "Ninguna" : numero}
              {activa && <span className="rounded-full" style={{ width: 8, height: 8, background: P.oro }} />}
            </button>
          );
        })}
      </div>
      <div className="flex gap-2 mt-1">
        {Object.values(ESTILOS_MARCADOR).map((estilo) => {
          const activo = marcador.estilo === estilo;
          return (
            <button
              key={estilo}
              data-estilo-pantalla={estilo}
              onClick={() => ponerMarcador(marcador.en, estilo)}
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
      <span data-aviso-marcador style={{ ...etiqueta, color: P.tenue }}>
        {estadoMarcador.sinPaso
          ? "En el Cronograma no hay ningún paso «Cóctel»: quítalo con «Ninguna»."
          : "Se quita solo al marcar «Cóctel» en Tiempo real."}
      </span>
    </div>
  );

  // Llamando a las mesas: cuál se ve, Anterior / Siguiente y, con el mando
  // de antes, Terminar (con el de tiempos, lo quita el siguiente tiempo).
  const tarjetaMesas = enMesas && (
    <div data-llamada-mesas className="flex flex-col gap-3 px-4 pt-3 pb-4" style={tarjeta}>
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
                minHeight: M.play - 4,
                borderRadius: 14,
                ...tecla(false),
                color: P.texto,
                fontWeight: 600,
                fontSize: M.texto,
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
      {!porTiempos && (
      <button
        data-terminar-mesas
        onClick={() => irAMesa(null)}
        className="flex items-center justify-center"
        style={{ minHeight: 44, borderRadius: 12, ...tecla(false), color: P.texto, fontWeight: 600, fontSize: M.texto }}
      >
        Terminar · vuelve {alReposo(tituloReposo)}
      </button>
      )}
    </div>
  );

  // En marcha o en pausa y por dónde va. El ▶ / ⏸, en su botón de arriba
  // (v115.4: el grande de aquí hacía lo mismo). Con el mando por tiempos,
  // solo el de una sorpresa (lo demás va en bucle).
  const tarjetaTransporte = (porTiempos ? Boolean(refSorpresa) : r.cuantas > 0 && !enMesas && !soloPantalla) && (
    <div data-transporte-video className="flex flex-col gap-3 px-4 pt-3 pb-4" style={tarjeta}>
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

  // El estilo del marcador, con el mando por tiempos: dónde sale lo dice
  // la Programación; aquí, con relleno o sin él.
  const enMarcadorAhora = listaPantallas.some((p) => p.muestra === "marcador");
  const ponerEstilo = (estilo) => {
    ajusteMarcadorRef.current = { valor: { en: marcador.en, estilo }, hasta: Date.now() + AJUSTE_MESA };
    repintar();
    enviarOrden("estiloMarcador", estilo);
  };
  const tarjetaEstiloMarcador = porTiempos && enMarcadorAhora && (
    <div data-tarjeta-marcador className="flex flex-col gap-2 px-4 py-3" style={tarjeta}>
      <span style={etiqueta}>Marcador</span>
      <div className="flex gap-2">
        {Object.values(ESTILOS_MARCADOR).map((estilo) => {
          const activo = marcador.estilo === estilo;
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
  const conPista = porTiempos ? listaPantallas.find((p) => p.pista?.clave) : null;
  const pistaAhora = conPista ? { ...conPista.pista, visto: conPista.visto } : null;
  const posicionPista = pistaAhora ? posicionAhora(pistaAhora, ahora) : null;
  const tarjetaPista = pistaAhora && (
    <div data-tarjeta-pista className="flex flex-col gap-3 px-4 pt-3 pb-4" style={tarjeta}>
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

  // Cada grupo con su rótulo (y, a la derecha, lo que conviene saber).
  const rotuloGrupo = (texto, nota = null) => (
    <div className="flex items-baseline justify-between gap-3" style={{ padding: "2px 4px 0" }}>
      <span style={etiqueta}>{texto}</span>
      {nota && <span style={{ fontSize: M.etiqueta + 1, color: P.tenue, textAlign: "right" }}>{nota}</span>}
    </div>
  );
  // Las teclas, repartidas en filas parejas: dos en el móvil, hasta cinco
  // en el ordenador.
  const rejilla = (teclas) => {
    const filas = Math.max(1, Math.ceil(teclas.length / (esTactil ? POR_FILA.tactil : POR_FILA.ordenador)));
    return (
      <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${Math.max(1, Math.ceil(teclas.length / filas))}, minmax(0, 1fr))` }}>
        {teclas}
      </div>
    );
  };

  const botonesYTarjetas = puedeEditar ? (
    editor
  ) : porTiempos ? (
    <div className="flex flex-col gap-3" data-mando-tiempos>
      {piezas.tiempos.length > 0 ? (
        <>
          {rotuloGrupo("Tiempos")}
          {rejilla(piezas.tiempos.map((t) => teclaPieza(t)))}
        </>
      ) : (
        <p style={{ fontSize: M.texto, color: P.tenue, padding: "0 4px" }}>Todavía no hay tiempos: créalos en Configuración → Cronograma.</p>
      )}
      {tarjetaMesas}
      {tarjetaEstiloMarcador}
      {tarjetaPista}
      {piezas.sorpresas.length > 0 && (
        <>
          {rotuloGrupo("Sorpresas", "encima; al acabar, el Piloto")}
          {rejilla(piezas.sorpresas.map((x) => teclaPieza(x, { titulo: x.titulo })))}
        </>
      )}
      {tarjetaTransporte}
      {rotuloGrupo("Piloto automático")}
      {teclaPieza(piezas.piloto, { titulo: piezas.piloto.titulo, notaFija: "en todas las pantallas" })}
    </div>
  ) : (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${columnasBotones}, minmax(0, 1fr))` }}>
        {visibles.map((b) => (b.clave === BOTON_MESAS ? teclaMesas(b) : b.clave === BOTON_MARCADOR ? teclaMarcador(b) : null))}
      </div>
      {tarjetaMarcadorDeAntes}
      {tarjetaMesas}
      {tarjetaTransporte}
    </div>
  );

  // El volumen de la que suena: con el mando por tiempos, la principal
  // (v125.5; ya no se elige aquí, lo dice la Programación).
  const sonido = r.cuantas > 0 && !soloPantalla && (
        <div data-volumen-principal className="flex flex-col gap-2 px-4 py-3" style={tarjeta}>
          <span style={etiqueta}>Volumen · suena la pantalla {principal}</span>
          {/* El volumen, como en Audio: silenciar y la barra; debajo, − / +
              (mantener pulsado sigue) con la cifra en medio. */}
          <div data-volumen-video className="flex flex-col gap-2.5 mt-1" style={{ opacity: conSonido ? 1 : 0.45 }}>
            <div className="flex items-center gap-2.5">
              <button
                disabled={!conSonido}
                onClick={() => enviarOrden("silencio", !silenciado)}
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
                aria-label={silenciado ? "Quitar el silencio" : "Silenciar"}
              >
                {silenciado ? <VolumeX size={esTactil ? 21 : 18} /> : <Volume2 size={esTactil ? 21 : 18} />}
              </button>
              <input
                type="range"
                min="0"
                max="100"
                step={PASO_VOLUMEN}
                disabled={!conSonido}
                value={silenciado ? 0 : volumen}
                onChange={(e) => enviarVolumen(Number(e.target.value))}
                aria-label="Volumen del vídeo"
                className="flex-1 min-w-0"
                style={{ accentColor: P.oro, height: 30 }}
              />
            </div>
            <div className="flex items-stretch gap-2.5">
              {[-1, 1].map((direccion) => (
                <button
                  key={direccion}
                  data-paso-volumen-video={direccion}
                  disabled={!conSonido}
                  {...pulsado(direccion)}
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
                    order: direccion < 0 ? 0 : 2,
                  }}
                  title={`${direccion < 0 ? "Bajar" : "Subir"} ${PASO_VOLUMEN}% (mantén pulsado para seguir)`}
                >
                  <span style={{ fontSize: esTactil ? 26 : 22, fontWeight: 600, lineHeight: 1 }}>{direccion < 0 ? "−" : "+"}</span>
                  <span style={{ ...etiqueta, color: P.tenue }}>{direccion < 0 ? "Bajar" : "Subir"}</span>
                </button>
              ))}
              <div className="flex items-center justify-center rounded-xl" style={{ ...hueco, width: esTactil ? 84 : 76, flexShrink: 0, order: 1 }}>
                <span data-cifra-volumen-video style={{ ...cifra, fontSize: M.texto + 5, fontWeight: 600, color: silenciado || !conSonido ? P.tenue : P.texto }}>
                  {silenciado || !conSonido ? "—" : `${volumen}%`}
                </span>
              </div>
            </div>
          </div>
        </div>
  );

  // Los archivos de la noche, los mismos en todos los ordenadores (v125.8).
  const nombreDe = ({ tipo, clave }) => (tipo === "pista" ? pistas : guardados)[clave];
  const videos = !esTactil && !soloPantalla && (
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
                        !esPista && r.poniendo === clave && clave !== VIDEO_REPOSO
                          ? `Es el que se ve ahora: las pantallas vuelven ${alReposo(tituloReposo)}. El archivo de tu Mac no se toca: se puede volver a elegir.`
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

  return colocar({ pantalla, botones: puedeEditar ? botonesYTarjetas : apagable(botonesYTarjetas), sonido: apagable(sonido), videos });
}
