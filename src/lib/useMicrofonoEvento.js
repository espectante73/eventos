// Micrófono de emergencia (v119, él: «solo sería para avisos y como una
// medida auxiliar; es mejor tenerlo disponible que no tenerlo»).
//
// El móvil (el mando) manda lo que oye su micrófono —el suyo o el de
// solapa enchufado— al ordenador que reproduce el sonido, y sale por los
// mismos altavoces que la música. La voz va de un dispositivo a otro por
// la red (WebRTC), sin pasar por ningún servidor nuestro: por el canal
// del mando (useMandoMusica, evento «senal») solo viajan los mensajes
// para que se encuentren.
//
// ⚠️ Lo que no se arregla desde aquí, y por eso es «de emergencia»:
// - la voz llega algo tarde, como en una videollamada (v120.4: afinado lo
//   que depende de la app: paquetes de 10 ms, prioridad de voz en el wifi,
//   colchón mínimo al recibir; lo demás son los altavoces o la tele, sobre
//   todo si van por Bluetooth);
// - hay wifis de locales que no dejan que dos dispositivos se hablen
//   entre sí: entonces no conecta (con el móvil en datos, puede que sí);
// - si el iPhone bloquea la pantalla, corta el micrófono: mientras está
//   abierto se pide que la pantalla siga encendida.
//
// Mensajes, todos con su `sesion` (una cada vez que se abre):
// - «oferta» (mando → todos): cómo llegar hasta el móvil;
// - «respuesta» (ordenador → ese mando): cómo llegar hasta el ordenador;
// - «elegido» (mando → todos): el primero que contestó; si hubiera otro
//   ordenador sonando, ese suelta;
// - «cerrar» (mando → todos).
// Sin goteo de candidatos: cada lado espera a tener sus caminos y los
// manda todos de una vez. Menos mensajes, menos cosas que fallen.
import { useCallback, useEffect, useRef, useState } from "react";
import { normalizarAjustesMicro, gananciaMicro, corteGraves, umbralPuerta, nivelDb, siguientePuerta, AJUSTES_MICRO_DE_FABRICA } from "./ajustesMicro";

// El servidor público de Google que solo le dice a cada dispositivo su
// dirección vista desde fuera: gratis y sin cuenta. Hace falta cuando el
// móvil va con datos y el ordenador con el wifi.
const SERVIDORES = [{ urls: "stun:stun.l.google.com:19302" }];
export const ESPERA_CANDIDATOS = 2500;
// v120.4 (él: «el retardo del micro… mejorarlo»): el camino «de fuera»
// (el que da el servidor de Google, srflx) llega en 0,04-0,1 s, pero el
// navegador casi nunca da la búsqueda por terminada (en el Mac, ni en 6 s):
// cada lado esperaba siempre los 2,5 s enteros. Ahora se manda en cuanto
// llega ese camino, con este margen para los que vengan detrás. Si el wifi
// no deja llegar a Google, se espera lo de antes.
export const MARGEN_TRAS_FUERA = 400;
// Lo que se espera a que conteste el ordenador y, después, a que conecte.
export const ESPERA_RESPUESTA = 10000;
// Un corte breve del wifi se recupera solo; pasado esto, se da por perdido.
export const ESPERA_RECONEXION = 8000;
// Cada cuánto escucha la puerta del filtro de eco.
const OIDO_PUERTA = 20;

// Norma 13: qué ha podido pasar y qué hacer.
export const AVISOS_MICRO = {
  sinNavegador: "Este navegador no deja usar el micrófono. En el iPhone, abre la app con Safari.",
  sinPermiso: "No hay permiso para usar el micrófono. Tócalo otra vez y acepta cuando lo pregunte; si no pregunta, en Ajustes → Safari → Micrófono.",
  sinOrdenador: "La pantalla principal no contesta. Mira que esté abierta y que se haya tocado una vez («Pantalla completa»).",
  sinConexion: "El móvil y el ordenador no consiguen hablarse: el wifi no lo deja. Prueba con el móvil en datos (4G), sin wifi.",
  cortado: "Se ha cortado el micrófono. Si se bloqueó la pantalla, vuelve a abrirlo.",
};

// Quién es este dispositivo para el micrófono: uno por carga de página
// (las pruebas dan uno a cada dispositivo de mentira, con `id`).
const ID_MICRO = Math.random().toString(36).slice(2);
const nuevaSesion = () => Math.random().toString(36).slice(2);
const crearConexion = (win) => new win.RTCPeerConnection({ iceServers: SERVIDORES });

// v120.4: la voz en paquetes de 10 ms en vez de 20 (lo de fábrica de
// Opus): el móvil espera menos para mandar cada trozo. Se le pide al móvil
// en la respuesta del ordenador (a=ptime), que es lo que mira para elegir.
export const PAQUETE_VOZ_MS = 10;
export function conPaquetesCortos(sdp) {
  if (typeof sdp !== "string" || !/^m=audio /m.test(sdp)) return sdp;
  const salto = sdp.includes("\r\n") ? "\r\n" : "\n";
  const lineas = sdp.split(salto);
  const final = lineas.at(-1) === "" ? lineas.pop() : null;
  const fuera = [];
  let enAudio = false;
  const cerrarAudio = () => enAudio && fuera.push(`a=ptime:${PAQUETE_VOZ_MS}`);
  for (const linea of lineas) {
    if (linea.startsWith("m=")) {
      cerrarAudio();
      enAudio = linea.startsWith("m=audio ");
    } else if (enAudio && /^a=(max)?ptime:/.test(linea)) continue;
    fuera.push(linea);
  }
  cerrarAudio();
  if (final != null) fuera.push(final);
  return fuera.join(salto);
}

// v120.4: la voz, con prioridad en el wifi (como una llamada): en un local
// lleno de móviles, no espera detrás de lo demás. Si el navegador no lo
// admite, sigue igual.
export async function prioridadDeVoz(pc) {
  for (const emisor of pc?.getSenders?.() || []) {
    try {
      const parametros = emisor.getParameters();
      if (!parametros?.encodings?.length) continue;
      parametros.encodings = parametros.encodings.map((e) => ({ ...e, priority: "high", networkPriority: "high" }));
      await emisor.setParameters(parametros);
    } catch {
      // No lo admite: sin prioridad, como antes.
    }
  }
}

const esDeFuera = (candidato) => candidato?.type === "srflx" || / typ srflx/.test(candidato?.candidate || "");

// Espera a tener todos los caminos posibles, o el de fuera y `margen` más,
// o, como mucho, `ms`.
export function esperarCandidatos(pc, ms = ESPERA_CANDIDATOS, win = window, margen = MARGEN_TRAS_FUERA) {
  if (pc.iceGatheringState === "complete") return Promise.resolve();
  return new Promise((resolve) => {
    let reloj = null;
    let tras = null;
    const mirar = () => {
      if (pc.iceGatheringState === "complete") listo();
    };
    const alCandidato = (e) => {
      if (tras == null && esDeFuera(e?.candidate)) tras = win.setTimeout(listo, margen);
    };
    function listo() {
      win.clearTimeout(reloj);
      win.clearTimeout(tras);
      pc.removeEventListener?.("icegatheringstatechange", mirar);
      pc.removeEventListener?.("icecandidate", alCandidato);
      resolve();
    }
    reloj = win.setTimeout(listo, ms);
    pc.addEventListener?.("icegatheringstatechange", mirar);
    pc.addEventListener?.("icecandidate", alCandidato);
    // Por si ya había llegado antes de empezar a escuchar.
    if (/ typ srflx/.test(pc.localDescription?.sdp || "")) tras = win.setTimeout(listo, margen);
  });
}

// El mando: abre y cierra. `estado`: "cerrado" | "conectando" | "abierto".
export function useMicroEmisor({ enviarSenal, ventana, id = ID_MICRO } = {}) {
  const win = ventana || window;
  const [estado, setEstado] = useState("cerrado");
  const [aviso, setAviso] = useState("");
  const actual = useRef(null);
  const enviarRef = useRef(enviarSenal);
  enviarRef.current = enviarSenal;
  const enviar = (mensaje) => {
    try {
      enviarRef.current?.(mensaje);
    } catch {
      // Un mensaje perdido no puede tumbar el mando.
    }
  };

  const cerrar = useCallback(
    (motivo = "") => {
      const a = actual.current;
      actual.current = null;
      if (a) {
        win.clearTimeout(a.espera);
        enviar({ tipo: "cerrar", sesion: a.sesion });
        a.stream?.getTracks().forEach((pista) => {
          pista.onended = null;
          pista.stop();
        });
        try {
          a.pc?.close();
        } catch {
          // Ya estaba cerrada.
        }
        a.despierto?.release?.().catch(() => {});
      }
      setEstado("cerrado");
      setAviso(motivo);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [win]
  );

  // Si no conecta a tiempo, se cierra diciendo por qué.
  const vigilar = (a, motivo) => {
    win.clearTimeout(a.espera);
    a.espera = win.setTimeout(() => {
      if (actual.current === a && a.pc?.connectionState !== "connected") cerrar(motivo);
    }, ESPERA_RESPUESTA);
  };

  const abrir = useCallback(async () => {
    if (actual.current) return;
    setAviso("");
    const medios = win.navigator?.mediaDevices;
    if (!medios?.getUserMedia || !win.RTCPeerConnection) {
      setAviso(AVISOS_MICRO.sinNavegador);
      return;
    }
    const a = { sesion: nuevaSesion(), elegido: null };
    actual.current = a;
    setEstado("conectando");
    let stream;
    try {
      // ⚠️ Con el tratamiento de voz del móvil, como en una llamada. La
      // v119 lo quitaba (para que no pitara) y en el iPhone eso apaga
      // también el volumen automático: el micro de solapa llegaba casi
      // sin señal (él, v119.1: «apenas imperceptible»).
      stream = await medios.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    } catch {
      if (actual.current === a) {
        actual.current = null;
        setEstado("cerrado");
        setAviso(AVISOS_MICRO.sinPermiso);
      }
      return;
    }
    // Cerrado mientras preguntaba el permiso.
    if (actual.current !== a) {
      stream.getTracks().forEach((pista) => pista.stop());
      return;
    }
    a.stream = stream;
    try {
      const pc = crearConexion(win);
      a.pc = pc;
      stream.getTracks().forEach((pista) => {
        pista.onended = () => actual.current === a && cerrar(AVISOS_MICRO.cortado);
        pc.addTrack(pista, stream);
      });
      pc.onconnectionstatechange = () => {
        if (actual.current !== a) return;
        if (pc.connectionState === "connected") {
          win.clearTimeout(a.espera);
          setEstado("abierto");
        } else if (pc.connectionState === "failed") cerrar(AVISOS_MICRO.sinConexion);
      };
      await pc.setLocalDescription(await pc.createOffer());
      await esperarCandidatos(pc, ESPERA_CANDIDATOS, win);
      if (actual.current !== a) return;
      enviar({ tipo: "oferta", sesion: a.sesion, de: id, sdp: pc.localDescription.sdp });
      vigilar(a, AVISOS_MICRO.sinOrdenador);
      // La pantalla, encendida: si el iPhone la bloquea, corta el micrófono.
      win.navigator.wakeLock
        ?.request("screen")
        .then((cerrojo) => {
          if (actual.current === a) a.despierto = cerrojo;
          else cerrojo.release().catch(() => {});
        })
        .catch(() => {});
    } catch {
      if (actual.current === a) cerrar(AVISOS_MICRO.sinConexion);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [win, cerrar]);

  const alSenal = useCallback(
    async (mensaje) => {
      const a = actual.current;
      if (!a?.pc || mensaje?.sesion !== a.sesion) return;
      // Contesta el primero; si hubiera dos ordenadores, el otro suelta.
      if (mensaje.tipo !== "respuesta" || a.elegido || mensaje.para !== id) return;
      a.elegido = mensaje.de;
      enviar({ tipo: "elegido", sesion: a.sesion, para: mensaje.de });
      vigilar(a, AVISOS_MICRO.sinConexion);
      try {
        try {
          await a.pc.setRemoteDescription({ type: "answer", sdp: conPaquetesCortos(mensaje.sdp) });
        } catch {
          // Si este navegador no acepta el retoque, la respuesta tal cual.
          await a.pc.setRemoteDescription({ type: "answer", sdp: mensaje.sdp });
        }
        prioridadDeVoz(a.pc);
      } catch {
        if (actual.current === a) cerrar(AVISOS_MICRO.sinConexion);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cerrar, id]
  );

  useEffect(() => () => cerrar(), [cerrar]);

  return { estado, aviso, abrir, cerrar, alSenal };
}

// La voz, por Web Audio, con los ajustes del micro (lib/ajustesMicro.js):
//   voz → cortar graves → puerta (filtro de eco) → volumen → tope → altavoces
// El tope es un compresor que no deja pasar de −6 dB: subir sin él
// saturaría en los picos (v119.1, él: «se oye muy, muy débil»). La puerta
// escucha después de cortar graves, para que un golpe sordo no la abra.
// Devuelve { aplicar(ajustes), soltar() }, o null si este navegador no
// puede (entonces la voz suena tal cual por el <audio>).
export function montarVoz(contexto, stream, ajustes, win = window) {
  if (!contexto || contexto.state !== "running") return null;
  try {
    const fuente = contexto.createMediaStreamSource(stream);
    const graves = contexto.createBiquadFilter();
    graves.type = "highpass";
    graves.Q.value = 0.707;
    const puerta = contexto.createGain();
    const subir = contexto.createGain();
    const tope = contexto.createDynamicsCompressor();
    tope.threshold.value = -6;
    tope.knee.value = 0;
    tope.ratio.value = 20;
    tope.attack.value = 0.003;
    tope.release.value = 0.1;
    const oido = contexto.createAnalyser();
    oido.fftSize = 1024;
    fuente.connect(graves);
    graves.connect(puerta);
    puerta.connect(subir);
    subir.connect(tope);
    tope.connect(contexto.destination);
    graves.connect(oido);

    let actuales = normalizarAjustesMicro(ajustes);
    let estadoPuerta = { abierta: true, ultimoFuerte: 0 };
    const aplicar = (nuevos) => {
      actuales = normalizarAjustesMicro(nuevos);
      subir.gain.value = gananciaMicro(actuales.volumen);
      // Sin cortar: 10 Hz, por debajo de lo que se oye.
      graves.frequency.value = corteGraves(actuales.graves) || 10;
      if (umbralPuerta(actuales.filtro) == null) {
        estadoPuerta = { abierta: true, ultimoFuerte: 0 };
        puerta.gain.value = 1;
      }
    };
    aplicar(ajustes);

    const muestras = new Float32Array(oido.fftSize);
    const escuchar = win.setInterval(() => {
      const umbral = umbralPuerta(actuales.filtro);
      if (umbral == null) return;
      oido.getFloatTimeDomainData(muestras);
      const antes = estadoPuerta.abierta;
      estadoPuerta = siguientePuerta(estadoPuerta, nivelDb(muestras), umbral, Date.now());
      // Se abre de golpe (no comerse la palabra) y se cierra suave.
      if (estadoPuerta.abierta !== antes) puerta.gain.setTargetAtTime(estadoPuerta.abierta ? 1 : 0, contexto.currentTime, estadoPuerta.abierta ? 0.005 : 0.05);
    }, OIDO_PUERTA);

    const piezas = [fuente, graves, puerta, subir, tope, oido];
    return {
      aplicar,
      soltar: () => {
        win.clearInterval(escuchar);
        for (const pieza of piezas) {
          try {
            pieza.disconnect();
          } catch {
            // Ya suelta.
          }
        }
      },
    };
  } catch {
    return null;
  }
}

// El ordenador que reproduce el sonido: contesta, y lo que llega suena en
// `audio` (un <audio> FIJO, desbloqueado en el primer clic con los demás:
// Safari no deja sonar uno creado sobre la marcha). `contexto`: el sonido
// del navegador (Web Audio), creado en ese mismo clic, para subir la voz;
// sin él, suena tal cual por el <audio>. `ajustes`: los de la ruedita del
// micro, que se notan al momento. `alEmpezar` y `alTerminar`: para bajar
// la música y volver a subirla.
export function useMicroReceptor({ enviarSenal, ventana, activo, audio, contexto, ajustes = AJUSTES_MICRO_DE_FABRICA, alEmpezar, alTerminar, id = ID_MICRO } = {}) {
  const win = ventana || window;
  const [escuchando, setEscuchando] = useState(false);
  const actual = useRef(null);
  const refs = useRef({});
  refs.current = { enviarSenal, activo, audio, contexto, ajustes, alEmpezar, alTerminar };

  const terminar = useCallback(
    (sesion) => {
      const a = actual.current;
      if (!a || (sesion && a.sesion !== sesion)) return;
      actual.current = null;
      win.clearTimeout(a.corte);
      try {
        a.pc?.close();
      } catch {
        // Ya estaba cerrada.
      }
      a.cadena?.soltar();
      const el = refs.current.audio?.current;
      if (el?.srcObject) {
        el.pause?.();
        el.srcObject = null;
        el.muted = false;
      }
      if (a.sonando) {
        setEscuchando(false);
        refs.current.alTerminar?.();
      }
    },
    [win]
  );

  const alSenal = useCallback(
    async (mensaje) => {
      if (!mensaje) return;
      if (mensaje.tipo === "cerrar") return terminar(mensaje.sesion);
      if (mensaje.tipo === "elegido") {
        if (mensaje.para !== id) terminar(mensaje.sesion);
        return;
      }
      if (mensaje.tipo !== "oferta" || !refs.current.activo || !win.RTCPeerConnection) return;
      // Una oferta nueva manda sobre la anterior (el móvil volvió a abrir).
      terminar();
      const a = { sesion: mensaje.sesion, sonando: false };
      actual.current = a;
      try {
        const pc = crearConexion(win);
        a.pc = pc;
        pc.ontrack = (e) => {
          const el = refs.current.audio?.current;
          if (actual.current !== a || !el) return;
          const voz = e.streams?.[0] || new win.MediaStream([e.track]);
          el.srcObject = voz;
          el.volume = 1;
          // Con Web Audio, la voz sale subida por él y el <audio> queda
          // mudo (Chrome no pasa una voz que llega por la red a Web Audio
          // si no la está reproduciendo también un <audio>).
          a.cadena?.soltar();
          a.cadena = montarVoz(refs.current.contexto?.current, voz, refs.current.ajustes, win);
          el.muted = Boolean(a.cadena);
          el.play?.()?.catch?.(() => {});
          // Lo menos posible de colchón: es un aviso en directo.
          if (e.receiver && "jitterBufferTarget" in e.receiver) e.receiver.jitterBufferTarget = 0;
        };
        pc.onconnectionstatechange = () => {
          if (actual.current !== a) return;
          const s = pc.connectionState;
          if (s === "connected") {
            win.clearTimeout(a.corte);
            if (!a.sonando) {
              a.sonando = true;
              setEscuchando(true);
              refs.current.alEmpezar?.();
            }
          } else if (s === "failed" || s === "closed") terminar(a.sesion);
          else if (s === "disconnected") {
            win.clearTimeout(a.corte);
            a.corte = win.setTimeout(() => terminar(a.sesion), ESPERA_RECONEXION);
          }
        };
        await pc.setRemoteDescription({ type: "offer", sdp: mensaje.sdp });
        await pc.setLocalDescription(await pc.createAnswer());
        await esperarCandidatos(pc, ESPERA_CANDIDATOS, win);
        if (actual.current !== a) return;
        refs.current.enviarSenal?.({ tipo: "respuesta", sesion: a.sesion, de: id, para: mensaje.de, sdp: pc.localDescription.sdp });
      } catch {
        terminar(a.sesion);
      }
    },
    [win, terminar, id]
  );

  useEffect(() => {
    if (!activo) terminar();
  }, [activo, terminar]);
  // Lo que se toca en la ruedita, al momento, con el micro abierto.
  useEffect(() => {
    actual.current?.cadena?.aplicar(ajustes);
  }, [ajustes]);
  useEffect(() => () => terminar(), [terminar]);

  return { escuchando, alSenal };
}
