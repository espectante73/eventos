// Ventana «Multimedia» (desde 2026-08-31). Desde v125.7 (paso 2.2 de la
// reforma, él) ya no tiene «Audio»: es el MANDO. Un botón por tiempo del
// Cronograma, las sorpresas y el Piloto automático (PanelVideo.jsx,
// lib/mandoTiempos.js), y el micrófono de emergencia. Lo que se ve y lo que
// suena lo hacen las pantallas (PaginaPantalla.jsx); solo suena la
// principal (CLAUDE.md 1.11.8).
//
// El ordenador, al entrar, dice qué es: una de las pantallas (se abre sola,
// con ese número) o «Solo mando»; en los dos casos, también mando. El móvil
// y el iPad, siempre mando, sin preguntar.
//
// ⚠️ En el ordenador vive en una página propia, y en el móvil dentro de la
// app: NUNCA `window`/`navigator`/`document` a secas aquí dentro, siempre
// el objeto `ventana` que llega por props (CLAUDE.md 2.2).
import { Fragment, useState, useRef, useEffect, useCallback } from "react";
import {
  Smartphone,
  Wifi,
  WifiOff,
  Palette,
  GripVertical,
  ListOrdered,
  ArrowUp,
  ArrowDown,
  ArrowLeftRight,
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
  Volume1,
} from "lucide-react";
import { useMandoMusica } from "../../lib/useMandoMusica";
import { useMicroEmisor } from "../../lib/useMicrofonoEvento";
import { AJUSTES_MICRO_DE_FABRICA, leerAjustesMicro, normalizarAjustesMicro, pasoAjusteMicro, textoAjusteMicro } from "../../lib/ajustesMicro";
import { abrirVentanaPantalla, papelRecordado, recordarPapel, textoPapel } from "../../lib/ventanaMusica";
import { NUMEROS_PANTALLA, leerNumeroPantalla, guardarNumeroPantalla, alCambiarNumeroPantalla } from "../../lib/pantallas";
import { pantallaPrincipalDe } from "../../lib/programacion";
import { CONECTADO, CONECTANDO, SIN_CONEXION, SOLO_AQUI, tituloConexion } from "../../lib/conexionMando";
import { PanelVideo, ANCHO_DOS_COLUMNAS } from "./PanelVideo";
import { leerFondo, subirFondo, borrarFondo, nombreParaMostrar, PESO_EXCESIVO } from "../../lib/fondoMusica";
import { usePreguntaSeguridad } from "../../components/PreguntaSeguridad";
import { useOrdenArrastrable } from "../../lib/useOrdenArrastrable";
import { MenuFlotante } from "../../components/MenuFlotante";
// TIPO: la escala de letra de la app (aquí T es el acabado de Multimedia).
import { T as TIPO, R } from "../../theme";
import {
  TEMAS_MUSICA,
  ASPECTO_POR_DEFECTO,
  leerAspecto,
  guardarAspecto,
  fusionarOrden,
  ENCENDIDO_ROJO,
  LETRA_SOBRE_ROJO,
  CON_SONIDO,
  rojoConexion,
  ALTAVOZ_VIVO,
  teclaDeChasis,
  letraSobreOro,
} from "../../lib/temasMusica";

// Cómo se llama cada panel en el modo "mover paneles" (PanelVideo.jsx).
const NOMBRES_PANEL = {
  ahora: "Ahora",
  tiempos: "Tiempos",
  sorpresas: "Sorpresas",
  piloto: "Piloto automático",
  pista: "Pista",
  archivos: "Archivos de este ordenador",
};

// Desde este ancho caben dos columnas: el iPad, también de pie, el
// ordenador y el móvil tumbado.
const ANCHO_PARA_DOS = 760;

// Lo que deja abajo lo que se desliza: con la barra de «Sonido», solo aire.
// Sin ella (quien lleva unos botones sueltos, la pregunta del ordenador), en
// el móvil la barra de ventanas flota encima (v115.6) y deja su hueco
// (--hueco-barra-ventanas).
const AIRE_ABAJO = 14;
const HUECO_ABAJO = "calc(12px + var(--hueco-barra-ventanas, 0px))";

// `multimedia` (multimediaDe, lib/permisoMultimedia.js): quien lleva solo
// algunos tiempos o sorpresas ve el mando con esos botones, sin el micro, la
// Apariencia ni los archivos (PanelVideo.jsx).
export function VentanaMusicaEvento({ data, ventana, multimedia }) {
  const { evento, persistEvento } = data;
  const { preguntar, ventanaPregunta } = usePreguntaSeguridad();
  const principal = pantallaPrincipalDe(evento);

  // El móvil y el iPad son siempre mando, sin preguntar (v115.3, él:
  // «si el dispositivo es móvil siempre sea mando»). El ordenador,
  // "sin-definir" hasta que dice qué es (lib/ventanaMusica.js): pregunta
  // siempre, porque el clic de «Listo» es el que abre su pantalla.
  const esTactil = Boolean(ventana?.matchMedia?.("(pointer: coarse) and (hover: none)")?.matches);
  const [rol, setRol] = useState(() => (esTactil ? "mando" : "sin-definir"));
  const eligiendoPapel = rol === "sin-definir" && multimedia.todo;
  // Lo marcado en la pregunta (sale lo de la última vez): el número de su
  // pantalla, "mando" o nada. Y lo confirmado.
  const [eleccion, setEleccion] = useState(() => {
    const p = papelRecordado();
    return p.mando ? "mando" : p.pantalla ? leerNumeroPantalla() : null;
  });
  const [papelConfirmado, setPapelConfirmado] = useState(null);
  // Su número es el de la propia pantalla (una sola pieza, v125.7): si se
  // cambia allí, aquí también.
  const [numeroPantalla, setNumeroPantalla] = useState(() => leerNumeroPantalla());
  useEffect(() => alCambiarNumeroPantalla(setNumeroPantalla, ventana || window), [ventana]);
  // Este ordenador es la principal: su micrófono se oiría a sí mismo por
  // los altavoces. Aquí, sin «Micro» (sí su ruedita).
  const esLaPrincipal = Boolean(papelConfirmado?.pantalla) && numeroPantalla === principal;

  // Los de la ruedita del micro (v119.2, lib/ajustesMicro.js): los guarda y
  // los aplica la pantalla principal; aquí se ven y se cambian.
  const [ajustesMicro, setAjustesMicro] = useState(() => leerAjustesMicro());
  // Tras tocar − o +, el mando no hace caso un rato al latido de la
  // pantalla (traería el valor de antes).
  const ajustandoMicroHastaRef = useRef(0);
  const [aviso, setAviso] = useState("");

  // ---------- Aspecto (2026-09-01) ----------
  // Acabado, disposición y orden de los paneles. Se lee UNA vez al
  // montar y se guarda en cada cambio: son preferencias de este
  // dispositivo, no datos del evento, así que no tocan Supabase.
  const [aspecto, setAspecto] = useState(() => leerAspecto());
  // Modo "mover paneles": mientras está activo, cada panel enseña su
  // asa. Fuera de él la pantalla queda limpia.
  const [organizando, setOrganizando] = useState(false);
  // «Programación» (v125, solo el anfitrión): uno de los dos modos a la
  // vez, como mucho.
  const [ordenandoBotones, setOrdenandoBotones] = useState(false);
  // En dos columnas, si caben; el móvil, siempre en una. La Programación, a
  // todo el ancho. Al girar el iPad o estrechar la ventana, se vuelve a mirar.
  const [ancho, setAncho] = useState(() => ventana.innerWidth >= ANCHO_PARA_DOS);
  useEffect(() => {
    const mirar = () => setAncho(ventana.innerWidth >= ANCHO_PARA_DOS);
    ventana.addEventListener("resize", mirar);
    return () => ventana.removeEventListener("resize", mirar);
  }, [ventana]);
  const enDosColumnas = ancho && aspecto.disposicion === "horizontal" && !ordenandoBotones;
  // Arrastrar un panel (lib/useOrdenArrastrable.js, v117), con su caja que
  // se desplaza.
  const desplazableRef = useRef(null);
  const ordenarPaneles = (visibles) =>
    setAspecto((previo) => {
      const nuevo = { ...previo, orden: fusionarOrden(previo.orden, visibles) };
      guardarAspecto(nuevo);
      return nuevo;
    });
  // Uno por columna: se arrastra dentro de la suya, y a la otra se pasa con
  // su botón. En una sola columna, el primero.
  const arrastres = [
    useOrdenArrastrable({ alCambiar: ordenarPaneles, desplazable: desplazableRef }),
    useOrdenArrastrable({ alCambiar: ordenarPaneles, desplazable: desplazableRef }),
  ];
  // Imagen de fondo propia: { nombre, url }. Vive en Supabase Storage,
  // no en el navegador: si no, solo existiría en el dispositivo donde se
  // subió -- ver lib/fondoMusica.js.
  const [fondoPropio, setFondoPropio] = useState(null);
  const [subiendoFondo, setSubiendoFondo] = useState(false);
  // La foto NO se pinta hasta que el navegador la tiene descargada y
  // decodificada: con un PNG pesado, la ventana se quedaba en blanco
  // (2026-09-01). Si no llega a cargar, no entra nunca y la ventana
  // funciona igual.
  const [fondoListo, setFondoListo] = useState(false);

  // El fondo se pide a Storage al abrir, en todos los dispositivos: es lo
  // que hace que la imagen subida en el Mac aparezca también en el móvil.
  useEffect(() => {
    let cancelado = false;
    leerFondo()
      .then((fondo) => {
        if (!cancelado) setFondoPropio(fondo);
      })
      .catch(() => {
        // Un fondo que no carga no es motivo para dar la lata en plena
        // fiesta: la ventana se queda con el acabado elegido y ya está.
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

  // ---------- Micrófono de emergencia (v119) ----------
  // Este dispositivo manda la voz y la pantalla principal la pone por los
  // altavoces (lib/useMicrofonoEvento.js), bajando lo que suena mientras
  // se habla (v125.7: antes, el ordenador de «Audio»). Va por el canal de
  // la música, donde la principal se apunta como «reproductor».
  const alRecibirEstado = useCallback((estado) => {
    if (!estado?.micro || Date.now() <= ajustandoMicroHastaRef.current) return;
    const llegados = normalizarAjustesMicro(estado.micro);
    setAjustesMicro((previos) => (JSON.stringify(previos) === JSON.stringify(llegados) ? previos : llegados));
  }, []);
  // El canal se abre más abajo: las señales salen por esta ref.
  const enviarSenalRef = useRef(null);
  const enviarSenalMicro = useCallback((senal) => enviarSenalRef.current?.(senal), []);
  const microEmisor = useMicroEmisor({ enviarSenal: enviarSenalMicro, ventana });
  const { conectado, hayReproductor, enviarOrden, enviarSenal } = useMandoMusica({
    onEstado: alRecibirEstado,
    onSenal: (senal) => microEmisor.alSenal(senal),
    rol,
    apagado: !multimedia.todo,
  });
  enviarSenalRef.current = enviarSenal;
  // Si el mando oye a las pantallas (v126): lo sabe PanelVideo. Hasta que
  // se dibuja (la pregunta del ordenador), lo que diga este canal.
  const [conexionPantallas, setConexionPantallas] = useState(null);
  const conexion = conexionPantallas ?? (conectado ? CONECTADO : CONECTANDO);
  const sinInternet = conexion === SIN_CONEXION || conexion === SOLO_AQUI;
  // En cuanto están los dos, la principal cuenta sus ajustes, sin esperar
  // a su latido.
  useEffect(() => {
    if (conectado && hayReproductor) enviarOrden("pedirEstado");
  }, [conectado, hayReproductor, enviarOrden]);

  // «Listo» en la pregunta del ordenador, dentro del propio clic: la
  // pantalla de la tele se abre (fuera del clic, Safari la bloquea,
  // CLAUDE.md 2.2), ya con su número.
  const confirmarPapel = () => {
    if (eleccion == null) return;
    const papel = eleccion === "mando" ? { pantalla: false, mando: true } : { pantalla: true, mando: false };
    setRol("mando");
    setAviso("");
    recordarPapel(papel);
    setPapelConfirmado(papel);
    if (!papel.pantalla) return;
    guardarNumeroPantalla(eleccion);
    setNumeroPantalla(eleccion);
    if (!abrirVentanaPantalla()) {
      preguntar({
        titulo: "El navegador no deja abrir la pantalla",
        texto: "Permite las ventanas emergentes para esta web y pulsa «Abrir la pantalla», en «Archivos de este ordenador».",
        soloAviso: true,
      });
    }
  };

  // ---------- Aspecto ----------
  const cambiarAspecto = (cambios) => {
    setAspecto((previo) => {
      const nuevo = { ...previo, ...cambios };
      guardarAspecto(nuevo);
      return nuevo;
    });
  };

  // Mover un panel un puesto antes o después entre los que se ven: las
  // flechas del asa, para quien no quiera arrastrar.
  const moverPanel = (visibles, clave, direccion) => {
    const orden = [...visibles];
    const desde = orden.indexOf(clave);
    const hasta = desde + direccion;
    if (desde < 0 || hasta < 0 || hasta >= orden.length) return;
    orden.splice(hasta, 0, orden.splice(desde, 1)[0]);
    ordenarPaneles(orden);
  };
  const cambiarDeColumna = (clave) =>
    cambiarAspecto({ pulgar: aspecto.pulgar.includes(clave) ? aspecto.pulgar.filter((p) => p !== clave) : [...aspecto.pulgar, clave] });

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

  // ---------- Paleta y sistema visual de esta ventana ----------
  // El acabado sale del tema elegido (lib/temasMusica.js): cada uno es
  // una PALETA COMPLETA, no solo un color de fondo -- sobre el champán
  // claro, el texto crema del verde anodizado no se leería. El chasis
  // sigue siendo el mismo objeto de metal en los cuatro: banda más
  // clara arriba (donde da la luz) y oscurecido hacia abajo.
  const T = TEMAS_MUSICA[aspecto.tema] || TEMAS_MUSICA.anodizado;
  // La foto solo se pinta si está ELEGIDA en el catálogo de acabados, con
  // un velo liviano que se abre en el centro (2026-09-01).
  const conFoto = !!fondoPropio && fondoListo && aspecto.fondoPropioActivo;
  // Con foto puesta manda ELLA, no el acabado: lo único que hay que
  // decirle a la ventana es si esa imagen es clara u oscura, para poner el
  // texto y los mandos del color contrario.
  const claro = conFoto ? !!aspecto.imagenClara : T.claro;
  const VELO_FOTO = claro
    ? "linear-gradient(178deg, rgba(255,252,244,0.60) 0%, rgba(255,252,244,0.28) 45%, rgba(222,210,184,0.66) 100%)"
    : "linear-gradient(178deg, rgba(10,18,14,0.58) 0%, rgba(10,18,14,0.26) 45%, rgba(5,10,8,0.68) 100%)";
  // ⚠️ La foto se pinta UNA sola vez, en el chasis, y los paneles y las
  // teclas se quedan TRANSLÚCIDOS para que se vea a través de ellos: una
  // copia por pieza dejaba la ventana en blanco al abrirla.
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
    // Los paneles NO son un velo sobre el fondo: cada tema trae su propio
    // color y su propio borde (lib/temasMusica.js). Con foto, opacos.
    panel: conFoto ? materialPanel : T.panel,
    panelVivo: conFoto ? (claro ? "rgba(255, 255, 255, 0.94)" : "rgba(32, 45, 37, 0.88)") : T.panelVivo,
    bordePanel: conFoto ? (claro ? "rgba(90, 74, 44, 0.38)" : "rgba(255, 255, 255, 0.22)") : T.bordePanel,
    linea: T.linea,
    texto: conFoto ? (claro ? "#20262C" : "#F4F1EA") : T.texto,
    tenue: conFoto ? (claro ? "rgba(32, 38, 44, 0.66)" : "rgba(244, 241, 234, 0.66)") : T.tenue,
    oro: T.oro,
    // Latón pulido, no amarillo plano.
    oroRelleno: T.oroRelleno,
    mando: T.mando,
    oscuro: T.oscuro,
    // Claro u oscuro: lo necesita el color invertido (invertido(P),
    // lib/temasMusica.js).
    claro,
    conFoto,
  };
  const RELIEVE = claro
    ? "inset 0 1px 0 rgba(255,255,255,0.55), 0 8px 20px rgba(90,74,44,0.18)"
    : "inset 0 1px 0 rgba(255,255,255,0.07), 0 10px 26px rgba(0,0,0,0.32)";
  const SUAVE = "all .18s ease";

  // TECLA: pieza que sobresale, con su bisel (lib/temasMusica.js).
  const tecla = (activa) => ({
    ...teclaDeChasis(claro, activa, { oro: T.oro, borde: claro ? T.bordePanel : undefined }),
    ...(conFoto ? { background: materialTecla(activa) } : {}),
  });

  // HUECO: lo contrario -- una zona rehundida en el chasis, como el
  // visor de un equipo.
  const hueco = {
    background: claro ? "rgba(120,96,56,0.16)" : "rgba(0,0,0,0.28)",
    boxShadow: claro
      ? "inset 0 2px 4px rgba(120,96,56,0.32), inset 0 -1px 0 rgba(255,255,255,0.7)"
      : "inset 0 2px 5px rgba(0,0,0,0.5), inset 0 -1px 0 rgba(255,255,255,0.07)",
  };

  // Las medidas, por el dispositivo, no por el papel (v125.7): desde que
  // todos son mando, el ordenador se quedaba con el ancho del móvil y
  // cortaba los nombres de los tiempos.
  const M = esTactil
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
  // El relleno de las barras de avance (PanelVideo).
  const rellenoAvance = { background: "linear-gradient(180deg, #F0DDA9, #C29A5E)", boxShadow: "0 0 6px rgba(217,183,120,0.5)" };

  // ---------- Aspecto: acabado, disposición y orden ----------
  // Un panel flotante como «Acciones» de la Lista (v116.5): el mismo
  // MenuFlotante persistente, con los acabados en fila. Se queda abierto
  // mientras se elige —el cambio se ve detrás—, se arrastra por su barra y
  // se cierra con su X o con la paleta. Lo elegido viste también el propio
  // panel (v116.7).
  const casilla = { flex: 1, minWidth: 0, borderRadius: 12, padding: "6px 3px 5px", display: "flex", flexDirection: "column", alignItems: "center", gap: 4, ...tecla(false), color: P.texto, transition: SUAVE };
  const muestra = { width: 40, height: 28, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", border: `1px solid ${P.bordePanel}` };
  const nombreCasilla = { fontSize: TIPO.micro + 1, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "100%" };
  const pastilla = (activa) => ({ borderRadius: R.redondo, padding: "6px 12px", fontSize: TIPO.pequeno + 1, fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 6, whiteSpace: "nowrap", transition: SUAVE, ...(activa ? { background: P.oro, color: letraSobreOro(P) } : { ...tecla(false), color: P.texto }) });
  const ayudaPanel = { fontSize: TIPO.pequeno, color: P.tenue };
  const elegida = { border: `2px solid ${P.oro}`, padding: "5px 2px 4px" };
  // Los nombres, cortos: caben cinco en el móvil («Verde», no «Verde anodizado»).
  const nombreCorto = (t) => t.nombre.split(" ")[0];
  // ---------- Ajustes del micro (v119.2) ----------
  // La ruedita del micro: cuatro líneas con − y +, el número en medio, como
  // el volumen. Van a la pantalla principal como una orden;
  // ella los aplica y los guarda.
  const puedeAjustarMicro = hayReproductor;
  const cambiarAjustesMicro = (nuevos) => {
    const limpios = normalizarAjustesMicro(nuevos);
    setAjustesMicro(limpios);
    ajustandoMicroHastaRef.current = Date.now() + 1500;
    enviarOrden("ajustesMicro", limpios);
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
          Falta la pantalla principal, abierta y tocada una vez: los ajustes se guardan en ella.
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
          <li>«Bajada de la música»: cuánto baja todo lo que suena mientras se habla, de «No baja» a «Se apaga».</li>
        </ul>
      </details>
    </div>
  );

  const contenidoAspecto = () => (
    <div className="px-1.5 pb-2" data-panel-aspecto>
      <div className="flex gap-1.5 pt-1.5">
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

      {/* Colocación: en dos columnas o en una, si caben (el móvil va siempre
          en una). Los tres en una línea (norma de la casa). */}
      <div className="flex gap-1.5 mt-2">
        {ancho &&
          [
            { clave: "horizontal", icono: <Columns3 size={14} />, texto: "Horizontal", titulo: "Los paneles, en dos columnas" },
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
      {organizando && (
        <p className="mt-2 px-1" style={ayudaPanel}>
          Coge un panel por su barra y arrástralo: los demás se apartan. También con las flechas{enDosColumnas ? "; ⇄ lo pasa a la otra columna" : ""}.
        </p>
      )}
      {/* «Programación» (v125, antes «Ordenar botones», v120): qué se ve y
          qué suena en cada tiempo y cada sorpresa (ProgramacionMultimedia).
          Solo el anfitrión. */}
      {data.esAnfitrion && (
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
            <ListOrdered size={14} /> {ordenandoBotones ? "Listo" : "Programación"}
          </button>
        </div>
      )}
      {ordenandoBotones && (
        <p className="mt-2 px-1" style={ayudaPanel}>
          Cada tiempo del Cronograma y cada sorpresa: qué se ve en cada pantalla y qué suena en la principal. Vale para todos los dispositivos; los archivos, en cada ordenador.
        </p>
      )}
    </div>
  );

  // Los paneles, en su orden, en una columna o en dos (PanelVideo le pasa
  // los suyos); para el zurdo, las dos en espejo. En «Mover paneles», cada
  // uno lleva arriba su barra: se coge por ella y se arrastra
  // (lib/useOrdenArrastrable.js), o se mueve con sus flechas. Fuera de ese
  // modo no se ve nada de esto.
  // `partes`: { clave: contenido } (null, el que no sale ahora);
  // `arriba`: lo que va siempre lo primero y no se mueve (los avisos).
  const botonAsa = (texto, Icono, alPulsar, tope = false) => (
    <button
      onClick={alPulsar}
      disabled={tope}
      className="flex items-center justify-center"
      style={{ width: 34, height: 34, borderRadius: 10, ...tecla(false), color: P.texto, opacity: tope ? 0.35 : 1 }}
      title={texto}
      aria-label={texto}
    >
      <Icono size={15} />
    </button>
  );
  const colocarPaneles = (partes, { arriba = null } = {}) => {
    const visibles = aspecto.orden.filter((clave) => partes[clave]);
    const enElPulgar = (clave) => aspecto.pulgar.includes(clave);
    const columnas = enDosColumnas ? [visibles.filter((c) => !enElPulgar(c)), visibles.filter(enElPulgar)] : [visibles];
    return (
      <div className="flex flex-col gap-3" style={{ maxWidth: enDosColumnas ? ANCHO_DOS_COLUMNAS : M.ancho, margin: "0 auto" }}>
        {arriba}
        <div className="flex items-start zurdo:flex-row-reverse" style={{ gap: 14 }} data-paneles="video" data-columnas={columnas.length}>
          {columnas.map((claves, columna) => {
            const mover = arrastres[columna];
            return (
              <div key={columna} className="flex-1 min-w-0 flex flex-col" style={{ gap: ancho ? 14 : 10 }}>
                {claves.map((clave, posicion) => {
                  const cogido = mover.arrastrando === clave;
                  return (
                    <div
                      key={clave}
                      ref={mover.nodo(clave)}
                      data-panel-movible={clave}
                      style={{
                        position: "relative",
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
                          {enDosColumnas && botonAsa("Pasarlo a la otra columna", ArrowLeftRight, () => cambiarDeColumna(clave))}
                          {botonAsa("Moverlo antes", ArrowUp, () => moverPanel(claves, clave, -1), posicion === 0)}
                          {botonAsa("Moverlo después", ArrowDown, () => moverPanel(claves, clave, 1), posicion === claves.length - 1)}
                        </div>
                      )}
                      {partes[clave]}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const avisoVisible = aviso ? (
    <p className="px-4 py-3 w-full" style={{ borderRadius: 14, background: "rgba(228,120,130,0.14)", color: claro ? "#8E2530" : "#F0A4AC", fontSize: M.texto }}>
      {aviso}
    </p>
  ) : null;

  // ¿Qué hace este ordenador? (v125.7, él): una de las pantallas, con su
  // número, o «Solo mando». Sale lo de la última vez marcado. La
  // principal lleva su altavoz: es la que suena.
  const verde = claro ? CON_SONIDO : ALTAVOZ_VIVO;
  const marcadaPantalla = typeof eleccion === "number";
  const tarjetaOpcion = (marcada) => ({ borderRadius: 18, ...tecla(marcada), ...(marcada ? { border: `2px solid ${P.oro}` } : {}), color: P.texto, transition: SUAVE });
  const tituloOpcion = { fontFamily: "'Fraunces', serif", fontSize: 20, fontWeight: 600, letterSpacing: "0.02em" };
  const preguntaPapel = (
    <div className="flex flex-col gap-3" style={{ maxWidth: 460, margin: "0 auto", paddingTop: 8 }} data-pregunta-papel>
      <p className="text-center" style={{ fontFamily: "'Fraunces', serif", fontSize: M.titulo + 5, fontWeight: 600, color: P.texto }}>
        ¿Qué hace este ordenador?
      </p>
      <p className="text-center" style={{ color: P.tenue, fontSize: M.texto, marginTop: -6 }}>
        Sea cual sea, también es mando.
      </p>
      <div className="flex flex-col gap-3 px-4 py-3" style={tarjetaOpcion(marcadaPantalla)}>
        <span className="flex items-center gap-3">
          <MonitorPlay size={24} style={{ color: P.oro, flexShrink: 0 }} />
          <span className="flex flex-col flex-1 min-w-0">
            <span style={tituloOpcion}>PANTALLA</span>
            <span style={{ fontSize: 13, color: P.tenue }}>Abre la pantalla de la tele con este número. Suena solo la principal.</span>
          </span>
        </span>
        <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${NUMEROS_PANTALLA.length}, minmax(0, 1fr))` }}>
          {NUMEROS_PANTALLA.map((n) => {
            const marcada = eleccion === n;
            return (
              <button
                key={n}
                data-papel={`pantalla-${n}`}
                aria-pressed={marcada}
                onClick={() => setEleccion(n)}
                className="flex items-center justify-center gap-1"
                style={{ minHeight: 48, borderRadius: 12, ...tecla(marcada), ...(marcada ? { background: P.oroRelleno, color: P.oscuro } : { color: P.texto }), fontWeight: 700, fontSize: M.texto + 4, transition: SUAVE }}
              >
                {n}
                {n === principal && <Volume1 size={16} strokeWidth={2.6} aria-label="la principal: la que suena" style={{ color: marcada ? P.oscuro : verde }} />}
              </button>
            );
          })}
        </div>
      </div>
      <button
        data-papel="mando"
        aria-pressed={eleccion === "mando"}
        onClick={() => setEleccion("mando")}
        className="flex items-center gap-3 px-4 text-left"
        style={{ minHeight: 76, ...tarjetaOpcion(eleccion === "mando") }}
      >
        <Smartphone size={24} style={{ color: P.oro, flexShrink: 0 }} />
        <span className="flex flex-col flex-1 min-w-0">
          <span style={tituloOpcion}>Solo mando</span>
          <span style={{ fontSize: 13, color: P.tenue }}>Maneja las pantallas, sin enseñar nada.</span>
        </span>
        <span
          className="flex items-center justify-center rounded-full"
          style={{ width: 28, height: 28, flexShrink: 0, ...(eleccion === "mando" ? { background: P.oroRelleno, color: P.oscuro } : { border: `2px solid ${P.bordePanel}` }) }}
        >
          {eleccion === "mando" && <Check size={16} />}
        </span>
      </button>
      {avisoVisible}
      <button
        data-confirmar-papel
        onClick={confirmarPapel}
        disabled={eleccion == null}
        className="flex items-center justify-center"
        style={{
          minHeight: 52,
          borderRadius: 16,
          background: P.oroRelleno,
          color: P.oscuro,
          boxShadow: RELIEVE,
          fontWeight: 700,
          fontSize: M.texto + 2,
          opacity: eleccion == null ? 0.45 : 1,
          transition: SUAVE,
        }}
      >
        Listo
      </button>
    </div>
  );

  // ---------- El micrófono de emergencia (v119.1-119.2) ----------
  // Va en la barra de «Sonido» (PanelVideo), siempre a mano; encendido, en
  // rojo. En la principal, sin «Micro»: se oiría a sí misma. Su ruedita, a
  // su lado si cabe; en el móvil, arriba, junto a la paleta (v129).
  const microDesactivado = microEmisor.estado === "cerrado" && !hayReproductor;
  const ruedita = (
    <MenuFlotante
      anchor={ancho ? "right" : "bottom-left"}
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
          style={{ ...(ancho ? { width: 48, minHeight: 52, borderRadius: 12 } : { width: 34, height: 34, borderRadius: 10 }), flexShrink: 0, ...tecla(open), color: open ? P.oro : P.tenue, transition: SUAVE }}
          title="Ajustes del micro"
          aria-label="Ajustes del micro"
          aria-expanded={open}
        >
          <Settings size={ancho ? 18 : 16} />
        </button>
      )}
    />
  );
  const medidasMicro = { minHeight: 52, borderRadius: 12, width: ancho ? 120 : 56, flexShrink: 0, fontSize: ancho ? M.texto + 1 : TIPO.micro + 1 };
  const micro = {
    boton: (
      <div data-fila-micro className="flex items-center gap-2" style={{ flexShrink: 0 }}>
        {esLaPrincipal ? (
          <span
            className="flex items-center justify-center gap-1.5 text-center"
            style={{ ...medidasMicro, width: ancho ? 150 : 64, fontSize: TIPO.micro + 1, lineHeight: 1.2, color: P.tenue }}
            title="El micro de los demás suena por la pantalla de este ordenador"
          >
            {ancho && <Mic size={18} style={{ flexShrink: 0 }} />} El micro suena aquí
          </span>
        ) : (
          <button
            data-microfono={microEmisor.estado}
            onClick={() => (microEmisor.estado === "cerrado" ? microEmisor.abrir() : microEmisor.cerrar())}
            disabled={microDesactivado}
            aria-pressed={microEmisor.estado === "abierto"}
            className={`flex items-center justify-center ${ancho ? "gap-2" : "flex-col gap-0.5"}`}
            style={{
              ...medidasMicro,
              ...tecla(microEmisor.estado === "conectando"),
              ...(microEmisor.estado === "abierto" ? ENCENDIDO_ROJO : {}),
              color: microEmisor.estado === "abierto" ? LETRA_SOBRE_ROJO : P.texto,
              fontWeight: 600,
              opacity: microDesactivado ? 0.5 : 1,
              transition: SUAVE,
            }}
            title={hayReproductor ? "Micrófono de emergencia: lo que oye este dispositivo sale por la pantalla principal" : "Falta la pantalla principal, abierta y tocada una vez"}
          >
            <Mic size={ancho ? 18 : 20} /> {microEmisor.estado === "conectando" ? "Micro…" : "Micro"}
          </button>
        )}
        {ancho && ruedita}
      </div>
    ),
    aviso: microEmisor.aviso && (
      <p data-aviso-micro className="px-3 pt-2" style={{ fontSize: M.texto - 1, color: P.texto, lineHeight: 1.35 }}>
        {microEmisor.aviso}
      </p>
    ),
  };

  return (
    <div
      // mando-teclas: sus teclas se hunden al pulsarlas (index.css).
      className="flex flex-col metal-cepillado mando-teclas"
      // Sin el clic de los botones (lib/respuestaTactil.js): este
      // dispositivo puede estar junto a los altavoces del local.
      data-sin-sonido-clic
      style={{
        height: "100%",
        background: P.fondo,
        fontFamily: "'Inter', sans-serif",
        fontSize: M.base,
        color: P.texto,
      }}
    >
      <div
        className="flex items-center justify-between gap-3 px-4"
        style={{ flexShrink: 0, minHeight: 52, borderBottom: `1px solid ${P.linea}` }}
      >
        <h3 style={{ fontFamily: "'Fraunces', serif", color: P.texto, fontWeight: 600, fontSize: M.titulo, letterSpacing: "-0.01em", flexShrink: 0 }}>
          Multimedia
        </h3>
        {multimedia.todo && (
          <span className="flex items-center gap-2" style={{ flexShrink: 0 }}>
            {/* Con conexión o sin ella: lo mismo que dice «Ahora» (v126; el
                mando nunca finge, CLAUDE.md 1.11.8). */}
            <span
              data-conexion-mando={conexion}
              className="flex items-center"
              style={{ color: conexion === CONECTADO ? P.oro : sinInternet ? rojoConexion(P) : P.tenue }}
              title={conexion === CONECTADO ? "Conectado" : sinInternet ? `${tituloConexion(conexion)}. Se reintenta solo.` : tituloConexion(conexion)}
            >
              {sinInternet ? <WifiOff size={16} /> : <Wifi size={16} />}
            </span>
            {rol !== "sin-definir" && (
              <>
                {/* Qué hace este dispositivo: el iPad y el móvil, «Mando»;
                    el ordenador, lo que eligió al entrar. */}
                <span
                  data-papel-cabecera
                  className="flex items-center gap-1.5 rounded-full px-2.5"
                  style={{ minHeight: 28, border: `1px solid ${P.bordePanel}`, color: P.texto, fontSize: M.texto - 1, fontWeight: 600, whiteSpace: "nowrap" }}
                >
                  {papelConfirmado?.pantalla ? <MonitorPlay size={14} /> : <Smartphone size={14} />}
                  {esTactil ? "Mando" : textoPapel(papelConfirmado, numeroPantalla)}
                </span>
                {!ancho && ruedita}
                <MenuFlotante
                  anchor="bottom-left"
                  persistente={{
                    titulo: "Apariencia",
                    clave: "apariencia-multimedia",
                    ancho: 380,
                    colores: { fondo: P.fondo, borde: P.oro, titulo: P.texto },
                    barra: (
                      <button
                        onClick={() => cambiarAspecto(ASPECTO_POR_DEFECTO)}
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
                      title="Apariencia"
                      aria-label="Apariencia"
                      aria-expanded={open}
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

      {eligiendoPapel ? (
        <div className="px-4 pt-3" style={{ flex: 1, overflowY: "auto", paddingBottom: HUECO_ABAJO }}>
          {preguntaPapel}
        </div>
      ) : (
        <PanelVideo
          alCambiarConexion={setConexionPantallas}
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
          ancho={ancho}
          preguntar={preguntar}
          multimedia={multimedia}
          micro={micro}
          colocar={(partes, { pie }) => (
            <>
              <div ref={desplazableRef} data-desplazable className="px-4 pt-3" style={{ flex: 1, minHeight: 0, overflowY: "auto", paddingBottom: pie ? AIRE_ABAJO : HUECO_ABAJO }}>
                {colocarPaneles(partes, { arriba: avisoVisible })}
              </div>
              {pie}
            </>
          )}
          evento={evento}
          persistEvento={data.esAnfitrion ? persistEvento : null}
          editandoBotones={ordenandoBotones}
          desplazable={desplazableRef}
          marcarTiempoReal={data.marcarTiempoReal}
        />
      )}
      {ventanaPregunta}
    </div>
  );
}
