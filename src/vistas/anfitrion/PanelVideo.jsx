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
// «Vídeos de este ordenador». Los coloca `colocar` (VentanaMusicaEvento),
// el mismo que coloca los de Audio, con el orden y la disposición que se
// eligen en la Apariencia.
//
// La papelera de cada vídeo cargado (v117, su boceto 2): a la izquierda del
// todo; borra la copia guardada en este ordenador, no el archivo. Si el que
// se quita es el que se ve, las pantallas vuelven al Logo.
//
// Los botones, de la base (v120, lib/botonesVideo.js): su nombre y su
// orden, los mismos en todos los dispositivos. Con «Ordenar botones» (la
// Apariencia, solo el anfitrión: `editandoBotones`), la rejilla pasa a una
// lista, una fila por botón: el asa para arrastrarlo (como «Mover
// paneles»), el nombre tras el lápiz (se escribe encima), las flechas y la
// papelera de los que se pueden quitar. Debajo, «+ Añadir vídeo».
import { useEffect, useRef, useState } from "react";
import { Monitor, MonitorOff, Upload, Play, Pause, Square, SkipBack, Volume2, VolumeX, ChevronLeft, ChevronRight, ChevronDown, ArrowUp, ArrowDown, GripVertical, Pencil, Plus } from "lucide-react";
import { BotonQuitar, TAMANO_BOTON_QUITAR } from "../../components/PreguntaSeguridad";
import { useMandoMusica, CANAL_VIDEO } from "../../lib/useMandoMusica";
import { guardarVideo, borrarVideo, leerTodosLosVideos } from "../../lib/almacenPistas";
import { VIDEO_REPOSO, abrirVentanaPantalla, pantallaAbiertaAqui } from "../../lib/ventanaMusica";
import { ENCENDIDO_ROJO, LETRA_SOBRE_ROJO } from "../../lib/temasMusica";
import {
  BOTON_MESAS,
  BOTON_MARCADOR,
  MAX_TITULO_BOTON,
  botonesVideo,
  videosDe,
  tituloBoton,
  sePuedeQuitarBoton,
  faltaSqlBotonesVideo,
  renombrarBoton,
  moverBoton,
  ordenarBotones,
  anadirBotonVideo,
  quitarBoton,
} from "../../lib/botonesVideo";
import { useOrdenArrastrable } from "../../lib/useOrdenArrastrable";
import { useGuardarAlCerrar } from "../../lib/useGuardarAlCerrar";
import {
  apuntarEstado,
  vigentes,
  resumenPantallas,
  textoFalta,
  textoPantallas,
  horaDeArranque,
  posicionAhora,
  textoAnteriores,
  textoSinNombres,
  VOLUMEN_PANTALLA,
} from "../../lib/pantallas";
import { VERSION_APP } from "../../constants";
import { PASO_VOLUMEN, ajustarPorcentaje } from "../../lib/volumen";
import { formatearTiempo } from "../../lib/formato";
import { useMantenerPulsado } from "../../lib/useMantenerPulsado";
import { ESTILOS_MARCADOR, TEXTO_ESTILO, estiloValido } from "../../lib/marcadorPantalla";

const REPASO_PANTALLAS = 3000; // cada cuánto se olvidan las que se cerraron
const MIRAR_PANTALLA_AQUI = 1000; // cada cuánto se mira si la de este ordenador sigue abierta
const AVANCE = 1000; // cada cuánto se mueve la barra de avance
// Mientras se toca el volumen, el mando enseña lo suyo: lo que cuenta la
// pantalla llega un instante después y haría saltar la cifra.
const AJUSTE_VISIBLE = 1500;
// Igual con la mesa: la pantalla cambia un segundo después (todas a la
// vez) y lo cuenta un instante más tarde.
const AJUSTE_MESA = 2500;
// En el ordenador, hasta cinco botones por fila; en el móvil, dos (en una
// fila no caben sus nombres).
const POR_FILA = { tactil: 2, ordenador: 5 };
// La columna del nombre en «Vídeos de este ordenador» (v120: ya no son
// solo «Logo» y «Fotos 1»).
const ANCHO_NOMBRE_VIDEO = 120;

const TEXTO_SIN_SQL = "Falta subir el SQL de la versión 120: hasta entonces, los cambios de los botones no se guardan.";

// «al Logo» o, renombrado, «a «Portada»».
const alReposo = (titulo) => (titulo === "Logo" ? "al Logo" : `a «${titulo}»`);

// Una fila de «Ordenar botones» (v120). El nombre se guarda al salir del
// campo o con Intro, y también al cerrar (trampa 2.4); Esc lo deja como
// estaba. `onRenombrar` dice si se guardó (si no, vuelve el de antes).
function FilaBoton({ boton, primero, ultimo, cogido, nodo, asa, onRenombrar, onMover, onQuitar, preguntaQuitar, P, tecla, hueco, M }) {
  const [texto, setTexto] = useState(boton.titulo);
  const guardarSiCambio = () => {
    if (texto.trim() === boton.titulo) return;
    if (!onRenombrar(texto)) setTexto(boton.titulo);
  };
  useGuardarAlCerrar(guardarSiCambio);
  const flecha = (direccion, Icono, rotulo, tope) => (
    <button
      data-mover-boton={`${boton.clave}${direccion < 0 ? "-antes" : "-despues"}`}
      onClick={() => onMover(direccion)}
      disabled={tope}
      className="flex items-center justify-center"
      style={{ width: 34, height: 34, borderRadius: 10, ...tecla(false), color: P.texto, opacity: tope ? 0.35 : 1, flexShrink: 0 }}
      title={rotulo}
      aria-label={`${boton.titulo}: ${rotulo.toLowerCase()}`}
    >
      <Icono size={15} />
    </button>
  );
  return (
    <div
      ref={nodo}
      data-fila-boton={boton.clave}
      className="flex items-center gap-2"
      style={{
        position: "relative",
        minHeight: 48,
        borderRadius: 14,
        padding: "4px 6px 4px 0",
        // Cogido, opaco y con sombra, como un panel de «Mover paneles».
        ...(cogido ? { background: P.panel, boxShadow: "0 18px 44px rgba(0,0,0,0.38)" } : {}),
      }}
    >
      <span
        {...asa}
        data-asa-boton={boton.clave}
        className="flex items-center justify-center"
        style={{ width: 28, alignSelf: "stretch", flexShrink: 0, color: P.oro, cursor: cogido ? "grabbing" : "grab", touchAction: "none", userSelect: "none", WebkitUserSelect: "none" }}
        title="Arrastra para moverlo"
      >
        <GripVertical size={18} />
      </span>
      <label className="flex-1 min-w-0 flex items-center gap-2 px-3" style={{ ...hueco, minHeight: 40, borderRadius: 10, cursor: "text" }}>
        <Pencil size={14} aria-hidden style={{ color: P.tenue, flexShrink: 0 }} />
        <input
          data-nombre-boton={boton.clave}
          value={texto}
          maxLength={MAX_TITULO_BOTON}
          onChange={(e) => setTexto(e.target.value)}
          onBlur={guardarSiCambio}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
            if (e.key === "Escape") setTexto(boton.titulo);
          }}
          aria-label={`Nombre del botón «${boton.titulo}»`}
          className="flex-1 min-w-0 bg-transparent outline-none"
          // 16 como mínimo: con menos, el iPhone amplía la página al escribir.
          style={{ color: P.texto, fontSize: Math.max(16, M.texto), fontWeight: 600 }}
        />
      </label>
      {flecha(-1, ArrowUp, "Moverlo antes", primero)}
      {flecha(1, ArrowDown, "Moverlo después", ultimo)}
      <span className="flex items-center justify-center" style={{ width: TAMANO_BOTON_QUITAR, flexShrink: 0 }}>
        {onQuitar && <BotonQuitar borrar data-quitar-boton={boton.clave} titulo={`Eliminar el botón «${boton.titulo}»`} pregunta={preguntaQuitar} onClick={onQuitar} />}
      </span>
    </div>
  );
}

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
  // Sin él (pruebas, otro uso), en columna y en el orden de siempre.
  colocar = (partes) => (
    <div className="flex flex-col gap-3" style={{ maxWidth: M.ancho, margin: "0 auto" }}>
      {Object.entries(partes).map(([clave, contenido]) => contenido && <div key={clave}>{contenido}</div>)}
    </div>
  ),
}) {
  const soloPantalla = !botones.todo;
  // Lo último que ha contado cada pantalla, por aparato.
  const [pantallas, setPantallas] = useState({});
  const { hayPantalla: hayPresente, enviarOrden } = useMandoMusica({
    canal: CANAL_VIDEO,
    rol: "mando",
    onEstado: (e) => e && setPantallas((p) => apuntarEstado(p, e)),
  });
  useEffect(() => {
    const repaso = setInterval(() => setPantallas((p) => vigentes(p)), REPASO_PANTALLAS);
    return () => clearInterval(repaso);
  }, []);
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const avance = setInterval(() => setAhora(Date.now()), AVANCE);
    return () => clearInterval(avance);
  }, []);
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
  const hayPantalla = hayPresente || r.cuantas > 0;

  // El transporte, el de la pantalla que manda (la que suena o la 1).
  const ref = r.referencia;
  const puesto = ref?.poniendo || null;
  const esLogo = !puesto || puesto === VIDEO_REPOSO;
  const tituloPuesto = puesto ? tituloDe(puesto) : "";
  const posicion = posicionAhora(ref, ahora);
  const duracion = ref?.duracion || null;

  // El volumen: el de la que suena. Con «Ninguna», apagado.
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
    setAhora(Date.now());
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
    setAhora(Date.now());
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
    setAhora(Date.now());
    enviarOrden("marcador", en, { estilo, a: horaDeArranque() });
  };

  // Recién conectado, el mando no sabe nada: se lo pide a la pantalla.
  useEffect(() => {
    if (hayPantalla) enviarOrden("pedirEstado");
  }, [hayPantalla, enviarOrden]);

  // Los vídeos guardados en ESTE ordenador (solo sus nombres).
  const [guardados, setGuardados] = useState({});
  // Su tarjeta nace PLEGADA, como «Pistas por bloque» en Audio (v117, él:
  // «esto plegado, no debe estar a la vista»): se usa antes de la fiesta,
  // no en directo. «Abrir la pantalla» queda fuera, siempre a la vista.
  const [videosAbierto, setVideosAbierto] = useState(false);
  const leerGuardados = () =>
    leerTodosLosVideos()
      .then((t) => setGuardados(Object.fromEntries(Object.entries(t).map(([c, v]) => [c, v.nombre]))))
      .catch(() => setGuardados({}));
  useEffect(() => {
    if (!esTactil) leerGuardados();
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
  // Con la entrada de v115.3: el ordenador de la tele marca «Vídeo» al
  // entrar y la pantalla se abre sola.
  const TEXTO_SIN_PANTALLA = "Ábrela en el ordenador de la tele: entra en Multimedia y marca «VÍDEO».";
  // Abierta, pero sin noticias suyas en los últimos segundos: casi siempre
  // el móvil, que vuelve de estar bloqueado y reconecta. No es que le
  // falten los nombres (v121.2, él: «me llegan mensajes… conéctate a la
  // cuenta del anfitrión. Pero yo soy el anfitrión»). Se le pide que
  // cuente, para que el siguiente toque ya valga.
  const sinNoticias = () => {
    enviarOrden("pedirEstado");
    aviso("La pantalla aún no contesta", "Suele ser la conexión del móvil, que se recupera sola: espera unos segundos y vuelve a tocar.");
  };

  const poner = (clave, titulo) => {
    if (!hayPantalla) {
      aviso("La pantalla no está abierta", TEXTO_SIN_PANTALLA);
      return;
    }
    // Si falta solo en alguna, se pone en las demás (el aviso sigue arriba).
    if (r.faltaEnTodas(clave)) {
      aviso(`Falta «${titulo}»`, "Cárgalo en Multimedia → Vídeo, en el ordenador de cada pantalla.");
      return;
    }
    ajusteMesaRef.current = null;
    enviarOrden("poner", clave, { a: horaDeArranque() });
  };

  const empezarMesas = () => {
    if (apagadoMesas) {
      aviso(apagadoMesas.titulo, apagadoMesas.texto);
      return;
    }
    if (!hayPantalla) {
      aviso("La pantalla no está abierta", TEXTO_SIN_PANTALLA);
      return;
    }
    if (r.cuantas === 0) {
      sinNoticias();
      return;
    }
    if (todasAnteriores) {
      avisarAnterior(r.anteriores);
      return;
    }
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
    if (!hayPantalla) {
      aviso("La pantalla no está abierta", TEXTO_SIN_PANTALLA);
      return;
    }
    if (r.cuantas === 0) {
      sinNoticias();
      return;
    }
    if (todasAnteriores) {
      avisarAnterior(r.anteriores);
      return;
    }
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

  // El sonido, en una sola pantalla o en ninguna (`numero` null).
  const elegirSonido = ({ numero, puedeSonar }) => {
    if (!puedeSonar) {
      aviso(`La pantalla ${numero} aún no puede sonar`, "El navegador no deja sonar nada sin un toque: toca esa pantalla una vez (por ejemplo, «Pantalla completa») y vuelve a elegirla.");
      return;
    }
    enviarOrden("sonido", numero);
  };
  // Al principio, en todas a la vez; si está en pausa, se queda en pausa
  // (v115.7: retroceder no arranca nada sin querer).
  const alPrincipio = () => enviarOrden("principio", null, { a: horaDeArranque() });
  // Pausar o seguir el que está puesto, también el Logo (v115.4).
  const alternar = () => {
    if (!ref) return;
    if (ref.pausado) enviarOrden("reanudar", null, { a: horaDeArranque(), desde: ref.posicion });
    else enviarOrden("pausa");
  };

  const avisos = [
    // Lo primero: con una versión anterior, la pantalla no hace caso.
    ...(r.anteriores.length > 0 ? [textoAnteriores(r.anteriores)] : []),
    ...r.repetidos.map((n) => `Dos pantallas son la ${n}: cambia el número en una de ellas.`),
    ...(r.sinNombres.length > 0 ? [textoSinNombres(r.sinNombres)] : []),
    ...r.faltas.map(textoFalta),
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

  // «Ordenar botones» (v120): cada cambio va a la base. Sin el SQL de la
  // v120 no se guardaría nada (guardar_evento se salta lo que no conoce),
  // así que lo dice en vez de fingir que se guardó.
  const puedeEditar = Boolean(persistEvento) && editandoBotones;
  const sinSql = faltaSqlBotonesVideo(evento);
  const [avisoBotones, setAvisoBotones] = useState("");
  const guardarLista = ({ lista: nueva, aviso: motivo }) => {
    const porQue = sinSql ? TEXTO_SIN_SQL : motivo;
    setAvisoBotones(porQue || "");
    if (porQue) return false;
    persistEvento({ ...evento, botonesVideo: nueva });
    return true;
  };
  // El arrastre (lib/useOrdenArrastrable.js, el de «Mover paneles»):
  // mientras dura, el orden nuevo solo se ve; al soltar, se guarda una vez.
  const [ordenArrastre, setOrdenArrastre] = useState(null);
  const moverBotones = useOrdenArrastrable({ alCambiar: setOrdenArrastre, desplazable });
  const listaVista = ordenArrastre ? ordenarBotones(lista, ordenArrastre).lista : lista;
  useEffect(() => {
    if (moverBotones.arrastrando || !ordenArrastre) return;
    setOrdenArrastre(null);
    guardarLista(ordenarBotones(lista, ordenArrastre));
  });
  // Quitar un botón: de la lista y, si está en este ordenador, su vídeo.
  // Si es el que se ve, las pantallas vuelven al Logo.
  const quitarDeLista = async (clave) => {
    if (!guardarLista(quitarBoton(lista, clave))) return;
    if (guardados[clave]) await quitar(clave);
    else if (r.poniendo === clave) enviarOrden("poner", VIDEO_REPOSO, { a: horaDeArranque() });
  };
  const editor = (
    <div data-editar-botones className="flex flex-col gap-1 px-3 py-3" style={tarjeta}>
      {sinSql && (
        <p data-falta-sql-botones className="px-1 pb-1" style={{ fontSize: M.texto, color: P.oro }}>
          {TEXTO_SIN_SQL}
        </p>
      )}
      {listaVista.map((b, i) => (
        <FilaBoton
          key={b.clave}
          boton={b}
          primero={i === 0}
          ultimo={i === listaVista.length - 1}
          cogido={moverBotones.arrastrando === b.clave}
          nodo={moverBotones.nodo(b.clave)}
          asa={moverBotones.asa(b.clave)}
          onRenombrar={(titulo) => guardarLista(renombrarBoton(lista, b.clave, titulo))}
          onMover={(direccion) => guardarLista(moverBoton(lista, b.clave, direccion))}
          onQuitar={sePuedeQuitarBoton(b.clave) ? () => quitarDeLista(b.clave) : null}
          preguntaQuitar={{
            titulo: `¿Eliminar el botón «${b.titulo}»?`,
            texto: esTactil
              ? "Desaparece del mando en todos los dispositivos. El archivo del vídeo no se toca."
              : "Desaparece del mando en todos los dispositivos y su vídeo se borra de este ordenador. El archivo de tu Mac no se toca.",
            rotulo: "Sí, eliminar",
          }}
          P={P}
          tecla={tecla}
          hueco={hueco}
          M={M}
        />
      ))}
      {avisoBotones && (
        <p data-aviso-botones className="px-1 pt-1" style={{ fontSize: M.texto, color: P.oro }}>
          {avisoBotones}
        </p>
      )}
      <button
        data-anadir-video
        onClick={() => guardarLista(anadirBotonVideo(lista))}
        className="w-full flex items-center justify-center gap-2 mt-2"
        style={{ minHeight: 44, borderRadius: 12, ...tecla(false), color: P.texto, fontWeight: 600, fontSize: M.texto }}
      >
        <Plus size={16} /> Añadir vídeo
      </button>
    </div>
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

  const pantalla = (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2 px-4 py-3" style={{ ...tarjeta, color: hayPantalla ? P.texto : P.tenue, fontSize: M.texto }}>
        {hayPantalla ? <Monitor size={18} /> : <MonitorOff size={18} />}
        <span data-resumen-pantallas>
          {hayPantalla
            ? `En pantalla: ${enMesas ? titulosMesas[indiceMesa] : (r.poniendo && tituloDe(r.poniendo)) || "nada todavía"}${enMarcador ? ` · marcador en la ${marcador.en}` : ""}${r.cuantas > 0 ? ` · ${textoPantallas(r.cuantas)}` : ""}`
            : "La pantalla no está abierta"}
        </span>
      </div>
      {avisos.length > 0 && !soloPantalla && (
        <div data-avisos-pantallas className="flex flex-col gap-1 px-4 py-2" style={{ ...tarjeta, color: P.oro, fontSize: M.texto }}>
          {avisos.map((a) => (
            <span key={a}>{a}</span>
          ))}
        </div>
      )}
    </div>
  );

  // Cada botón (v120: de la lista, en su orden): un vídeo, «Acomodación»
  // o «Marcador», con su nombre.
  const teclaVideo = ({ clave, titulo }) => {
    const enPantalla = !enMesas && r.poniendo === clave;
    const enMarcha = enPantalla && !ref?.pausado;
    const falta = r.faltaEnTodas(clave);
    if (!enPantalla) {
      return (
        <button
          key={clave}
          data-boton-video={clave}
          onClick={() => poner(clave, titulo)}
          className="relative flex flex-col items-stretch"
          style={{ ...teclaEntera, ...tecla(false), opacity: falta ? 0.45 : 1 }}
          aria-pressed={false}
          title="Poner en todas las pantallas"
        >
          {contenidoTecla(titulo, Play, false)}
        </button>
      );
    }
    // El puesto, partido: ⏮ | ⏸ / ▶ (resaltado, lo que hace el toque).
    return (
      <div
        key={clave}
        data-tecla-puesta={clave}
        role="group"
        aria-label={titulo}
        className="relative flex flex-col overflow-hidden"
        style={{ minHeight: ALTO_TECLA, borderRadius: 14, transition: SUAVE, ...tecla(true), opacity: falta ? 0.45 : 1 }}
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
            data-boton-video={clave}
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

  const botonesYTarjetas = puedeEditar ? editor : (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${columnasBotones}, minmax(0, 1fr))` }}>
        {visibles.map((b) => (b.clave === BOTON_MESAS ? teclaMesas(b) : b.clave === BOTON_MARCADOR ? teclaMarcador(b) : teclaVideo(b)))}
      </div>

      {/* El marcador: en qué pantalla (las demás, el Logo) y con relleno o
          sin él. «Ninguna» lo quita. */}
      {botones.marcador && !estadoMarcador.terminado && (eligiendoMarcador || enMarcador) && (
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
      )}

      {/* Llamando a las mesas: cuál se ve, Anterior / Siguiente y Terminar. */}
      {enMesas && (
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
          <button
            data-terminar-mesas
            onClick={() => irAMesa(null)}
            className="flex items-center justify-center"
            style={{ minHeight: 44, borderRadius: 12, ...tecla(false), color: P.texto, fontWeight: 600, fontSize: M.texto }}
          >
            Terminar · vuelve {alReposo(tituloReposo)}
          </button>
        </div>
      )}

      {/* En marcha o en pausa y por dónde va. El ▶ / ⏸, en su botón de
          arriba (v115.4: el grande de aquí hacía lo mismo). */}
      {r.cuantas > 0 && !enMesas && !soloPantalla && (
        <div data-transporte-video className="flex flex-col gap-3 px-4 pt-3 pb-4" style={tarjeta}>
          <div className="flex items-baseline justify-between gap-3">
            <span data-estado-video className="flex items-center gap-1.5 truncate" style={{ fontSize: M.texto + 1, fontWeight: 600, color: P.texto }}>
              {!puesto ? (
                "Nada puesto todavía"
              ) : (
                <>
                  {tituloPuesto} ·{" "}
                  {ref.pausado ? <Pause size={14} fill="currentColor" aria-hidden /> : <Play size={14} fill="currentColor" aria-hidden />}
                  {ref.pausado ? "En pausa" : esLogo ? "En bucle" : "En marcha"}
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
      )}

    </div>
  );

  // El sonido (v113, él: «que haya que elegirla expresamente»): por
  // defecto, ninguna. Apagada, la que aún no ha tenido su toque.
  const sonido = r.cuantas > 0 && !soloPantalla && (
        <div className="flex flex-col gap-2 px-4 py-3" style={tarjeta}>
          <span style={etiqueta}>Sonido del vídeo</span>
          <div className="flex flex-wrap gap-2">
            {[{ numero: null, puedeSonar: true }, ...r.numeradas].map((p) => {
              const activa = p.numero == null ? r.suena.length === 0 : r.suena.includes(p.numero);
              return (
                <button
                  key={p.numero ?? "ninguna"}
                  data-sonido-pantalla={p.numero ?? "ninguna"}
                  onClick={() => elegirSonido(p)}
                  aria-pressed={activa}
                  className="flex items-center justify-center gap-2"
                  style={{
                    minHeight: 44,
                    minWidth: 56,
                    padding: "0 14px",
                    borderRadius: 12,
                    transition: SUAVE,
                    ...tecla(activa),
                    color: activa ? P.texto : P.tenue,
                    fontWeight: 600,
                    fontSize: M.texto,
                    opacity: p.puedeSonar ? 1 : 0.45,
                  }}
                >
                  {p.numero == null ? "Ninguna" : p.numero}
                  {activa && <span className="rounded-full" style={{ width: 8, height: 8, background: P.oro }} />}
                </button>
              );
            })}
          </div>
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

  const videos = !esTactil && !soloPantalla && (
        <div className="flex flex-col" style={tarjeta}>
          <button
            data-plegar-videos
            onClick={() => setVideosAbierto((a) => !a)}
            aria-expanded={videosAbierto}
            className="w-full flex items-center justify-between px-4"
            style={{ minHeight: 48, color: P.texto }}
          >
            <span style={etiqueta}>Vídeos de este ordenador</span>
            <span className="flex items-center gap-2" style={{ fontSize: M.texto - 1, color: P.tenue }}>
              {listaVideos.filter((v) => guardados[v.clave]).length}/{listaVideos.length}
              <ChevronDown size={16} style={{ transform: videosAbierto ? "rotate(180deg)" : "none", transition: SUAVE }} />
            </span>
          </button>
          {videosAbierto && (
          <div className="flex flex-col gap-2 px-4 pb-3">
          {listaVideos.map(({ clave, titulo }) => (
            // La papelera, delante del nombre y fuera de la etiqueta: tocarla
            // no abre el selector de archivos. Sin cargar, solo su hueco.
            <div key={clave} className="flex items-center gap-3">
              <span className="flex items-center justify-center" style={{ width: 24, flexShrink: 0 }}>
                {guardados[clave] && (
                  <BotonQuitar
                    borrar
                    data-quitar-video={clave}
                    titulo={`Eliminar «${titulo}» de este ordenador`}
                    pregunta={{
                      titulo: `¿Eliminar «${titulo}» de este ordenador?`,
                      texto:
                        r.poniendo === clave && clave !== VIDEO_REPOSO
                          ? `Es el que se ve ahora: las pantallas vuelven ${alReposo(tituloReposo)}. El archivo de tu Mac no se toca: se puede volver a elegir.`
                          : "Se borra la copia guardada en Multimedia. El archivo de tu Mac no se toca: se puede volver a elegir.",
                      rotulo: "Sí, eliminar",
                    }}
                    onClick={() => quitar(clave)}
                  />
                )}
              </span>
              <label className="flex-1 min-w-0 flex items-center gap-3" style={{ fontSize: M.texto, color: P.texto, cursor: "pointer" }}>
                <span className="truncate" style={{ width: ANCHO_NOMBRE_VIDEO, flexShrink: 0, fontWeight: 600 }}>
                  {titulo}
                </span>
                <span className="truncate flex-1" style={{ color: guardados[clave] ? P.texto : P.tenue }}>
                  {guardados[clave] || "Sin cargar"}
                </span>
                <span className="flex items-center gap-1 px-3 py-1.5" style={{ borderRadius: 10, ...tecla(false), color: P.texto }}>
                  <Upload size={14} /> Elegir
                </span>
                <input type="file" accept="video/*" className="hidden" onChange={(e) => cargar(clave, e.target.files?.[0])} />
              </label>
            </div>
          ))}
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

  return colocar({ pantalla, botones: botonesYTarjetas, sonido, videos });
}
