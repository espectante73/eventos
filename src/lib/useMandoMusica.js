// Canal de mando a distancia para "Música del evento" (2026-08-31).
//
// PRIMER USO DE SUPABASE REALTIME EN ESTE PROYECTO. Todo lo demás en la
// app se refresca preguntando cada minuto (ver useLedgerData.js), que
// para datos está bien pero es inservible aquí: si pulsas "pausa" en el
// móvil, la música tiene que parar AHORA, no dentro de 60 segundos.
//
// Usa "broadcast", no "postgres_changes": son mensajes que van de un
// navegador a otro pasando por Supabase, sin tocar ninguna tabla. Por
// eso este fichero NO necesita ningún cambio en schema.sql -- no hay
// nada que guardar, solo que transmitir.
//
// Tres tipos de mensaje. Los dos de siempre, en sentidos opuestos:
// - "orden"  (mando -> reproductor): "pausa", "bloque 4", "volumen 60"...
// - "estado" (reproductor -> mando): qué suena, en qué minuto, a qué
//   volumen. Así el móvil pinta la realidad de lo que hace el Mac, en
//   vez de suponerla -- si alguien toca el Mac a mano, el móvil se
//   entera igual.
// Y «senal» (v119), en los dos sentidos: lo que se dicen el móvil y el
// ordenador para que el micrófono de emergencia los conecte
// (lib/useMicrofonoEvento.js). La voz no pasa por aquí.
//
// `self: false`: quien manda un mensaje no lo recibe de vuelta. Sin
// esto, el reproductor se contestaría a sí mismo cada vez que informa
// de su estado.
import { useEffect, useRef, useState, useCallback } from "react";
import { supabase } from "../supabaseClient";
import { crearComprobador } from "./comprobarConexion";
import { abrirEnlaceLocal, conId, crearFiltro } from "./enlaceLocal";

const NOMBRE_CANAL = "musica-evento";
// La pantalla de la tele (v58): misma pieza, su propio canal. Cada canal
// tiene su permiso en la base (puede_usar_canal, schema.sql).
export const CANAL_VIDEO = "video-evento";
const ESPERA_REINTENTO = 4000;
const ESPERA_WEB = 5000; // lo que se espera a la otra vía (v126)
// Si en este tiempo no ha llegado nada del otro aparato Y el canal no
// está unido, se da por caído. 12s da margen de sobra: el reproductor
// anuncia su estado cada 3.
const SILENCIO_SOSPECHOSO = 12000;

// Identidad de este aparato dentro del canal. Se calcula una sola vez
// por carga de página: si cambiara, cada repintado se contaría como un
// aparato distinto en la lista de presentes.
const ID_APARATO = Math.random().toString(36).slice(2);

// Uno para toda la página (lib/comprobarConexion.js): la conexión es una
// aunque la usen los dos canales del mando. Se crea al primer uso.
let comprobador = null;
const elComprobador = () => (comprobador ??= crearComprobador(supabase.realtime));
const comprobarConexion = () => elComprobador()();
const latir = () => elComprobador().latir();

// Anunciar el papel de este aparato. Envuelto en try como el resto de
// llamadas a Realtime: nada de esto puede tumbar la ventana.
function anunciarse(canal, rol) {
  try {
    canal?.track({ rol: rol || "sin-definir" });
  } catch {
    // Sin presencia, la cabecera dirá "falta el otro aparato". El mando
    // sigue funcionando: la presencia solo sirve para informar.
  }
}

// `apagado`: no se abre el canal. Lo usa el mando de quien solo llama a las
// mesas (v114.1): ve solo «Mesas», del canal del vídeo, y al de la música
// no tiene permiso de entrar (se quedaría reintentando toda la noche).
export function useMandoMusica({ onOrden, onEstado, onSenal, rol, canal: nombreCanal = NOMBRE_CANAL, apagado = false } = {}) {
  const canalRef = useRef(null);
  const reintentoRef = useRef(null);
  const [conectado, setConectado] = useState(false);
  // Estado crudo del canal ("SUBSCRIBED", "CHANNEL_ERROR"...) y el texto
  // del error si lo hay: se enseñan tal cual en la ventana. El icono
  // tachado a secas ya nos costó dos rondas de diagnóstico a ciegas.
  const [estadoCanal, setEstadoCanal] = useState("CONECTANDO");
  const [detalleCanal, setDetalleCanal] = useState("");
  // Cuándo llegó el último mensaje del otro aparato. Es la prueba más
  // sólida de que el canal funciona: si algo ha llegado hace tres
  // segundos, está conectado, se diga lo que se diga por otro lado.
  const ultimoMensajeRef = useRef(0);
  // La última vez que el canal quedó unido: también prueba que hay red
  // (v126.1, lib/sinRed.js).
  const unidoRef = useRef(Date.now());
  // Por dentro de este ordenador (v126.1, lib/enlaceLocal.js): solo el canal
  // de las pantallas.
  const enlaceRef = useRef(null);
  // Qué OTROS aparatos hay ahora mismo en el canal, por su papel. Esto
  // es lo que de verdad quiere saber quien mira el icono de wifi: no si
  // mi navegador ha enganchado con Supabase (eso pasa aunque esté yo
  // solo), sino si el otro aparato está ahí.
  const [otrosAparatos, setOtrosAparatos] = useState([]);
  const rolRef = useRef(rol);
  rolRef.current = rol;
  const apagadoRef = useRef(apagado);

  // Los dos callbacks viven en refs y NO en las dependencias del efecto
  // de abajo a propósito: si estuvieran, cada repintado del componente
  // (que llega solo, con cada refresco de datos) cerraría y reabriría el
  // canal entero. Con refs, el canal se abre una vez y se queda.
  const onOrdenRef = useRef(onOrden);
  const onEstadoRef = useRef(onEstado);
  const onSenalRef = useRef(onSenal);
  onSenalRef.current = onSenal;
  useEffect(() => {
    onOrdenRef.current = onOrden;
  }, [onOrden]);
  useEffect(() => {
    onEstadoRef.current = onEstado;
  }, [onEstado]);

  useEffect(() => {
    if (apagadoRef.current) return undefined;
    let vivo = true;
    // Una orden que llega por los dos caminos se hace una vez.
    const esNueva = crearFiltro();
    const alOirOrden = ({ _id, ...orden } = {}, local) => {
      if (esNueva({ _id })) onOrdenRef.current?.(orden, { local });
    };
    if (nombreCanal === CANAL_VIDEO) {
      enlaceRef.current = abrirEnlaceLocal(nombreCanal, ID_APARATO, (evento, payload) => {
        if (evento === "orden") alOirOrden(payload, true);
        else if (evento === "estado") onEstadoRef.current?.(payload, { local: true });
      });
    }

    // ⚠️ Reconectar es CREAR UN CANAL NUEVO, no volver a suscribir el
    // viejo. Fallo real del 2026-09-01: el Mac se quedaba clavado en
    // "el canal no conecta" mientras el móvil iba fino. Motivo: la
    // reconexión llamaba otra vez a `canal.subscribe()`, y por dentro
    // esa función no hace ABSOLUTAMENTE NADA si el canal no está
    // cerrado (todo su cuerpo va dentro de un `if (isClosed())`) --
    // así que un canal en estado "errored" nunca se recuperaba y nadie
    // volvía a avisar de nada. Se tira el canal y se levanta otro.
    // "Vivo" en un solo sitio: lo consultan el vigilante de cada 2s y el
    // propio reintento justo antes de actuar. Con la comprobación
    // escrita dos veces, acabarían diciendo cosas distintas.
    const canalVivo = () =>
      canalRef.current?.state === "joined" ||
      Date.now() - ultimoMensajeRef.current < SILENCIO_SOSPECHOSO;

    const cancelarReintento = () => {
      if (!reintentoRef.current) return;
      clearTimeout(reintentoRef.current);
      reintentoRef.current = null;
    };

    const programarReintento = () => {
      if (!vivo || reintentoRef.current) return;
      reintentoRef.current = setTimeout(() => {
        reintentoRef.current = null;
        if (!vivo) return;
        // ⚠️ Volver a mirar ANTES de tirar nada. Entre que se programó
        // este reintento (hace 4s) y ahora, el canal ha podido
        // conectarse solo -- y de hecho es lo normal al arrancar: el
        // vigilante corre a los 2s, cuando el canal todavía no ha
        // terminado de unirse, y programa un reintento que ya no hace
        // falta. Sin esta comprobación, ese reintento tiraba un canal
        // que funcionaba, al levantar otro volvía a haber un instante
        // "no unido", y el vigilante programaba otro: un parpadeo cada
        // pocos segundos, para siempre. Lo reportó el usuario el
        // 2026-09-16 ("parpadea cada unos 8 segundos, en el Mac y en el
        // iPhone, la música no se corta, es solo visual") y acertó la
        // causa: "el sistema de reconstruirse no se para cuando se
        // conecta".
        if (canalVivo()) return;
        setEstadoCanal("REINTENTANDO");
        const viejo = canalRef.current;
        canalRef.current = null;
        try {
          if (viejo) supabase.removeChannel(viejo);
        } catch {
          // Da igual por qué no se pudo soltar: lo importante es el
          // canal nuevo que viene detrás.
        }
        montar();
      }, ESPERA_REINTENTO);
    };

    // ⚠️ TODO el montaje va dentro de un try. `subscribe()` llama por
    // dentro a `socket.connect()`, que LANZA de verdad si el navegador
    // no puede abrir el WebSocket ("WebSocket not available"). Al
    // ocurrir dentro de un efecto, ese error sube hasta React y tumba la
    // ventana entera -- y esta ventana tiene que seguir funcionando sin
    // canal: la música se reproduce en local, el mando es un extra.
    function montar() {
      if (!vivo) return;
      try {
        // `private`: sin sesión de anfitrión no se entra (v55, la política
        // está en schema.sql, puede_usar_canal). Antes cualquiera con la
        // clave pública podía unirse y mandar órdenes.
        // ⚠️ `presence.key`: sin ella, Supabase da a cada conexión una
        // clave suya y el filtro de abajo («todos menos yo») nunca quitaba
        // a este aparato: cada uno se contaba entre «los otros». Hacía
        // falta para ver si hay OTRO reproductor (v102.2, él: «dos MacBook
        // a la vez con el multimedia… con el mando, ahí se bloqueó»).
        const canal = supabase.channel(nombreCanal, {
          config: { private: true, broadcast: { self: false }, presence: { key: ID_APARATO } },
        });

        canal.on("presence", { event: "sync" }, () => {
          const presentes = canal.presenceState();
          setOtrosAparatos(
            Object.entries(presentes)
              .filter(([clave]) => clave !== ID_APARATO)
              .flatMap(([, apariciones]) => apariciones.map((a) => a.rol))
              .filter(Boolean)
          );
        });

        canal.on("broadcast", { event: "orden" }, ({ payload }) => {
          ultimoMensajeRef.current = Date.now();
          alOirOrden(payload, false);
        });
        canal.on("broadcast", { event: "estado" }, ({ payload }) => {
          ultimoMensajeRef.current = Date.now();
          onEstadoRef.current?.(payload, { local: false });
        });
        canal.on("broadcast", { event: "senal" }, ({ payload }) => {
          ultimoMensajeRef.current = Date.now();
          onSenalRef.current?.(payload);
        });

        canal.subscribe((estado, error) => {
          setEstadoCanal(estado);
          setDetalleCanal(error?.message || "");
          // Anunciarse en cuanto el canal está listo. Sin este `track`,
          // el otro aparato no sabe que existo.
          if (estado === "SUBSCRIBED") {
            unidoRef.current = Date.now();
            anunciarse(canal, rolRef.current);
          }
          if (estado === "CHANNEL_ERROR" || estado === "TIMED_OUT" || estado === "CLOSED") programarReintento();
        });
        canalRef.current = canal;
      } catch (error) {
        // eslint-disable-next-line no-console
        console.error("No se ha podido abrir el canal del mando:", error);
        setEstadoCanal("CHANNEL_ERROR");
        setDetalleCanal(error?.message || "");
        programarReintento();
      }
    }

    montar();

    // El indicador NO puede depender solo del aviso de `subscribe()`:
    // ese aviso se dispara UNA vez, y solo si al suscribirse el canal
    // estaba cerrado. Cada 2 segundos se mira la realidad -- el estado
    // interno del canal y si ha llegado algo hace poco -- y si lleva un
    // buen rato mudo se levanta un canal nuevo. Los setState con el
    // mismo valor no repintan, así que este latido no cuesta nada.
    const vigilante = setInterval(() => {
      const vivoElCanal = canalVivo();
      setConectado(vivoElCanal);
      if (vivoElCanal) {
        // Si había un reintento en cola de cuando aún no estaba
        // conectado, sobra: tirar un canal que va bien es justo lo que
        // provocaba el parpadeo.
        cancelarReintento();
        setEstadoCanal("SUBSCRIBED");
        setDetalleCanal("");
      } else {
        if (canalRef.current?.state === "errored") setEstadoCanal("CHANNEL_ERROR");
        programarReintento();
      }
    }, 2000);

    // ⚠️ `document`/`window` a secas SÍ es lo correcto aquí, aunque este
    // hook lo use una ventana emergente: el WebSocket vive en el realm
    // de la pestaña principal, que es justo la que el navegador puede
    // congelar cuando queda por detrás. Al volver a primer plano (o al
    // recuperar la red) se comprueba enseguida en vez de esperar al
    // siguiente ciclo. Es lo que le pasaba al Mac mientras el móvil,
    // en primer plano, seguía fino.
    const alDespertar = () => {
      if (canalRef.current?.state !== "joined") programarReintento();
    };
    // Al volver de verdad (móvil desbloqueado, la página otra vez a la
    // vista, la red de vuelta), «joined» no basta: la conexión puede estar
    // muerta sin saberlo. Se comprueba enseguida (v121.2).
    const alVolver = () => {
      if (document.visibilityState === "hidden") return;
      comprobarConexion();
      alDespertar();
    };
    document.addEventListener("visibilitychange", alVolver);
    window.addEventListener("pageshow", alVolver);
    window.addEventListener("online", alVolver);
    window.addEventListener("focus", alDespertar);

    return () => {
      vivo = false;
      enlaceRef.current?.cerrar();
      enlaceRef.current = null;
      clearTimeout(reintentoRef.current);
      reintentoRef.current = null;
      clearInterval(vigilante);
      document.removeEventListener("visibilitychange", alVolver);
      window.removeEventListener("pageshow", alVolver);
      window.removeEventListener("online", alVolver);
      window.removeEventListener("focus", alDespertar);
      if (canalRef.current) supabase.removeChannel(canalRef.current);
      canalRef.current = null;
    };
  }, []);

  // Cuando este aparato deja de estar "sin definir" y se declara
  // reproductor o mando, hay que volver a anunciarlo: el otro extremo
  // pinta su aviso a partir de ese papel.
  useEffect(() => {
    if (canalRef.current?.state === "joined") anunciarse(canalRef.current, rol);
  }, [rol]);

  // `accion` es una cadena corta ("play", "pausa", "bloque", "saltar",
  // "volumen", "silencio", "cortinilla") y `valor` lo que necesite esa
  // acción. Se ignora en silencio si el canal todavía no está listo --
  // es un mando: más vale que un toque se pierda a que la app reviente
  // en plena boda. `extra`, lo que acompaña a la orden sin cambiar su
  // valor (la hora de arranque de un vídeo, v113): quien no lo conoce lo
  // ignora. `porLaWeb` (v126): por la otra vía de Supabase, la de las
  // páginas web, cuando el canal no oye nada; promete "ok" o "error".
  const enviarOrden = useCallback((accion, valor, extra = {}, { porLaWeb = false } = {}) => {
    const payload = conId({ ...extra, accion, valor });
    enlaceRef.current?.enviar("orden", payload);
    if (porLaWeb) {
      const canal = canalRef.current;
      if (!canal) return Promise.resolve("error");
      return canal.httpSend("orden", payload, { timeout: ESPERA_WEB }).then(
        () => "ok",
        () => "error"
      );
    }
    try {
      canalRef.current?.send({ type: "broadcast", event: "orden", payload });
    } catch {
      // Un toque perdido es preferible a la app reventando en plena boda.
    }
  }, []);

  const enviarEstado = useCallback((estado) => {
    enlaceRef.current?.enviar("estado", estado);
    try {
      canalRef.current?.send({ type: "broadcast", event: "estado", payload: estado });
    } catch {
      // Igual que enviarOrden: informar del estado nunca puede tumbar
      // la ventana que está sonando.
    }
  }, []);

  // Las señales del micrófono de emergencia (v119): igual que las órdenes,
  // un mensaje perdido no puede tumbar nada.
  const enviarSenal = useCallback((senal) => {
    try {
      canalRef.current?.send({ type: "broadcast", event: "senal", payload: senal });
    } catch {
      // El micrófono avisa solo si no conecta a tiempo.
    }
  }, []);

  const ultimaRed = useCallback(() => Math.max(ultimoMensajeRef.current, unidoRef.current, elComprobador().ultimaRespuesta()), []);

  return {
    conectado,
    estadoCanal,
    detalleCanal,
    // "Está el otro" es lo que se muestra en la cabecera; `conectado`
    // (canal enganchado) se queda para el diagnóstico de por qué no.
    hayReproductor: otrosAparatos.includes("reproductor"),
    // Cuántos OTROS aparatos dicen que suenan: con dos, el mando no sabe a
    // cuál hacer caso (cada uno manda su estado y se pisan).
    reproductoresOtros: otrosAparatos.filter((r) => r === "reproductor").length,
    hayMando: otrosAparatos.includes("mando"),
    hayPantalla: otrosAparatos.includes("pantalla"),
    // Quién es este aparato: cada pantalla lo dice en su estado, para que
    // el mando las distinga (v113).
    aparato: ID_APARATO,
    // Mirar ya si la conexión sigue viva (v126: el mando, con todas las
    // pantallas calladas a la vez).
    comprobar: comprobarConexion,
    // Para saber si hay red (v126.1, lib/sinRed.js): preguntar, y la última
    // prueba de que la hay. Lo que llega por dentro del ordenador, no cuenta.
    latir,
    ultimaRed,
    enviarOrden,
    enviarEstado,
    enviarSenal,
  };
}
