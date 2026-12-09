// Micrófono de emergencia (v119): el móvil manda la voz y el ordenador que
// suena la pone por los altavoces. Aquí no hay red de verdad: una conexión
// de mentira que apunta lo que le hacen, y un «canal» que reparte cada
// mensaje a los demás (como el del mando, que no se devuelve a quien lo
// manda).
import { describe, it, expect, afterEach, vi } from "vitest";
import { act } from "react";
import { montar } from "../pruebas/dibujar";
import { useMicroEmisor, useMicroReceptor, AVISOS_MICRO, ESPERA_RESPUESTA, ESPERA_RECONEXION } from "./useMicrofonoEvento";
import { MANTENER_PUERTA } from "./ajustesMicro";

const conexiones = [];
class ConexionFalsa {
  constructor() {
    this.connectionState = "new";
    this.iceGatheringState = "complete";
    this.pistas = [];
    conexiones.push(this);
  }
  addTrack(pista) {
    this.pistas.push(pista);
  }
  async createOffer() {
    return { type: "offer", sdp: "oferta" };
  }
  async createAnswer() {
    return { type: "answer", sdp: "respuesta" };
  }
  async setLocalDescription(d) {
    this.localDescription = d;
  }
  async setRemoteDescription(d) {
    this.remoteDescription = d;
    if (d.type === "offer") this.ontrack?.({ streams: ["voz"], receiver: { jitterBufferTarget: 100 } });
  }
  close() {
    this.connectionState = "closed";
    this.cerrada = true;
  }
}
const pasar = (pc, estado) => act(async () => {
  pc.connectionState = estado;
  pc.onconnectionstatechange?.();
});

const pistaFalsa = () => ({ stop: vi.fn(), onended: null });
function ventanaFalsa({ permiso = true } = {}) {
  const pista = pistaFalsa();
  const pedido = [];
  return {
    pista,
    pedido,
    RTCPeerConnection: ConexionFalsa,
    MediaStream: class {},
    setTimeout: (...a) => setTimeout(...a),
    clearTimeout: (...a) => clearTimeout(...a),
    setInterval: (...a) => setInterval(...a),
    clearInterval: (...a) => clearInterval(...a),
    navigator: {
      mediaDevices: {
        getUserMedia: async (que) => {
          pedido.push(que);
          if (!permiso) throw new Error("NotAllowedError");
          return { getTracks: () => [pista] };
        },
      },
    },
  };
}
const audioFalso = () => ({ current: { play: vi.fn(() => Promise.resolve()), pause: vi.fn(), srcObject: null, volume: 0 } });

// El canal: cada mensaje llega a todos menos a quien lo manda.
function canal() {
  const oyentes = {};
  const mensajes = [];
  return {
    oyentes,
    mensajes,
    enviar: (de) => (m) => {
      mensajes.push({ de, ...m });
      for (const [quien, oir] of Object.entries(oyentes)) if (quien !== de) oir(m);
    },
  };
}

function Movil({ bus, ventana, salida }) {
  const micro = useMicroEmisor({ enviarSenal: bus.enviar("movil"), ventana, id: "movil" });
  bus.oyentes.movil = micro.alSenal;
  salida.movil = micro;
  return null;
}
function Ordenador({ nombre = "mac", bus, ventana, salida, activo = true, audio, contexto, ajustes, alEmpezar, alTerminar }) {
  const micro = useMicroReceptor({ enviarSenal: bus.enviar(nombre), ventana, activo, audio, contexto, ajustes, alEmpezar, alTerminar, id: nombre });
  bus.oyentes[nombre] = micro.alSenal;
  salida[nombre] = micro;
  return null;
}

// Deja correr las promesas pendientes (las de la conexión).
const esperar = () => act(async () => {
  for (let i = 0; i < 10; i++) await Promise.resolve();
});

describe("micrófono de emergencia", () => {
  let vista;
  afterEach(() => {
    vista?.desmontar();
    vista = null;
    conexiones.length = 0;
    vi.useRealTimers();
  });

  it("el móvil abre, el ordenador contesta, suena y la música baja; al cerrar, se apaga y vuelve", async () => {
    const bus = canal();
    const salida = {};
    const ventana = ventanaFalsa();
    const audio = audioFalso();
    const avisos = [];
    vista = montar(
      <>
        <Movil bus={bus} ventana={ventana} salida={salida} />
        <Ordenador bus={bus} ventana={ventana} salida={salida} audio={audio} alEmpezar={() => avisos.push("baja")} alTerminar={() => avisos.push("sube")} />
      </>
    );
    await act(async () => salida.movil.abrir());
    await esperar();
    expect(salida.movil.estado).toBe("conectando");
    expect(bus.mensajes.map((m) => `${m.de}:${m.tipo}`)).toEqual(["movil:oferta", "mac:respuesta", "movil:elegido"]);
    const [delMovil, delMac] = conexiones;
    expect(delMac.remoteDescription).toEqual({ type: "offer", sdp: "oferta" });
    expect(delMovil.remoteDescription).toEqual({ type: "answer", sdp: "respuesta" });
    // La voz va al <audio> fijo del ordenador, con el colchón al mínimo.
    expect(audio.current.srcObject).toBe("voz");
    expect(audio.current.play).toHaveBeenCalled();

    await pasar(delMovil, "connected");
    await pasar(delMac, "connected");
    expect(salida.movil.estado).toBe("abierto");
    expect(salida.mac.escuchando).toBe(true);
    expect(avisos).toEqual(["baja"]);

    await act(async () => salida.movil.cerrar());
    expect(salida.movil.estado).toBe("cerrado");
    expect(ventana.pista.stop).toHaveBeenCalled();
    expect(delMovil.cerrada).toBe(true);
    expect(delMac.cerrada).toBe(true);
    expect(salida.mac.escuchando).toBe(false);
    expect(audio.current.srcObject).toBeNull();
    expect(avisos).toEqual(["baja", "sube"]);
  });

  // El sonido del navegador, de mentira: cada pieza apunta a qué se conecta
  // y lo que le ponen; el «oído» de la puerta oye lo que diga `oye.nivel`.
  function contextoFalso() {
    const piezas = [];
    const oye = { nivel: 0.5 };
    const pieza = (extra = {}) => {
      const p = { conectadas: [], connect: (otra) => p.conectadas.push(otra), disconnect: vi.fn(), ...extra };
      piezas.push(p);
      return p;
    };
    const param = () => ({ value: 0, setTargetAtTime: vi.fn() });
    const contexto = {
      current: {
        state: "running",
        currentTime: 0,
        destination: "altavoces",
        createMediaStreamSource: (voz) => pieza({ voz }),
        createBiquadFilter: () => pieza({ type: "", Q: param(), frequency: param() }),
        createGain: () => pieza({ gain: param() }),
        createDynamicsCompressor: () => pieza({ threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() }),
        createAnalyser: () => pieza({ fftSize: 0, getFloatTimeDomainData: (m) => m.fill(oye.nivel) }),
      },
    };
    return { contexto, piezas, oye };
  }

  // v119.1 (él: «con el volumen al máximo se oye muy, muy débil»): el
  // iPhone, con su tratamiento de voz (volumen automático). v119.2 (él: «una
  // ruedita de configuración para el micro»): el ordenador la pasa por los
  // ajustes, que se notan al momento; al terminar, lo suelta todo.
  it("la voz llega con el volumen automático del móvil y pasa por los ajustes del micro, al momento", async () => {
    const bus = canal();
    const salida = {};
    const ventana = ventanaFalsa();
    const audio = audioFalso();
    const { contexto, piezas } = contextoFalso();
    const sala = (ajustes) => (
      <>
        <Movil bus={bus} ventana={ventana} salida={salida} />
        <Ordenador bus={bus} ventana={ventana} salida={salida} audio={audio} contexto={contexto} ajustes={ajustes} />
      </>
    );
    vista = montar(sala({ volumen: 6, filtro: 0, graves: 0, bajada: 7 }));
    await act(async () => salida.movil.abrir());
    await esperar();
    expect(ventana.pedido[0].audio).toEqual({ echoCancellation: true, noiseSuppression: true, autoGainControl: true });
    const [fuente, graves, puerta, subir, tope, oido] = piezas;
    expect(fuente.voz).toBe("voz");
    // voz → cortar graves → puerta → volumen → tope → altavoces; la puerta
    // escucha después de cortar graves.
    expect(fuente.conectadas).toEqual([graves]);
    expect(graves.conectadas).toEqual([puerta, oido]);
    expect(puerta.conectadas).toEqual([subir]);
    expect(subir.conectadas).toEqual([tope]);
    expect(tope.conectadas).toEqual(["altavoces"]);
    expect(graves.type).toBe("highpass");
    expect(tope.threshold.value).toBe(-6);
    // El 6 es la subida de la v119.1 (×3); sin cortar graves ni puerta.
    expect(subir.gain.value).toBe(3);
    expect(graves.frequency.value).toBe(10);
    expect(puerta.gain.value).toBe(1);
    // Sale por Web Audio: el <audio> va mudo.
    expect(audio.current.muted).toBe(true);

    // Tocado con el micro abierto: se nota ya, sin volver a conectar.
    vista.pintar(sala({ volumen: 10, filtro: 0, graves: 4, bajada: 7 }));
    expect(subir.gain.value).toBe(5);
    expect(graves.frequency.value).toBe(150);
    expect(piezas).toHaveLength(6);

    await act(async () => salida.movil.cerrar());
    for (const p of piezas) expect(p.disconnect).toHaveBeenCalled();
    expect(audio.current.muted).toBe(false);
  });

  it("con el filtro de eco puesto, en silencio se cierra al rato y con voz se abre", async () => {
    vi.useFakeTimers();
    const bus = canal();
    const salida = {};
    const ventana = ventanaFalsa();
    const { contexto, piezas, oye } = contextoFalso();
    vista = montar(
      <>
        <Movil bus={bus} ventana={ventana} salida={salida} />
        <Ordenador bus={bus} ventana={ventana} salida={salida} audio={audioFalso()} contexto={contexto} ajustes={{ volumen: 6, filtro: 5, graves: 0, bajada: 7 }} />
      </>
    );
    await act(async () => salida.movil.abrir());
    await esperar();
    await pasar(conexiones[0], "connected");
    await pasar(conexiones[1], "connected");
    const puerta = piezas[2];
    // Un eco flojo (≈ −60 dB, por debajo de los −40 del 5): se cierra.
    oye.nivel = 0.001;
    await act(async () => vi.advanceTimersByTime(MANTENER_PUERTA + 100));
    expect(puerta.gain.setTargetAtTime.mock.calls.at(-1)[0]).toBe(0);
    // La voz directa (≈ −6 dB): se abre.
    oye.nivel = 0.5;
    await act(async () => vi.advanceTimersByTime(40));
    expect(puerta.gain.setTargetAtTime.mock.calls.at(-1)[0]).toBe(1);
  });

  it("sin el sonido del navegador en marcha, la voz suena tal cual por el <audio>", async () => {
    const bus = canal();
    const salida = {};
    const ventana = ventanaFalsa();
    const audio = audioFalso();
    vista = montar(
      <>
        <Movil bus={bus} ventana={ventana} salida={salida} />
        <Ordenador bus={bus} ventana={ventana} salida={salida} audio={audio} contexto={{ current: { state: "suspended" } }} />
      </>
    );
    await act(async () => salida.movil.abrir());
    await esperar();
    expect(audio.current.srcObject).toBe("voz");
    expect(audio.current.muted).toBe(false);
  });

  it("sin ordenador que suene, al rato se cierra y dice qué mirar", async () => {
    vi.useFakeTimers();
    const bus = canal();
    const salida = {};
    const ventana = ventanaFalsa();
    vista = montar(
      <>
        <Movil bus={bus} ventana={ventana} salida={salida} />
        <Ordenador bus={bus} ventana={ventana} salida={salida} activo={false} audio={audioFalso()} />
      </>
    );
    await act(async () => salida.movil.abrir());
    await esperar();
    expect(bus.mensajes.map((m) => m.tipo)).toEqual(["oferta"]);
    await act(async () => vi.advanceTimersByTime(ESPERA_RESPUESTA + 10));
    expect(salida.movil.estado).toBe("cerrado");
    expect(salida.movil.aviso).toBe(AVISOS_MICRO.sinOrdenador);
  });

  it("sin permiso para el micrófono, lo dice y no manda nada", async () => {
    const bus = canal();
    const salida = {};
    vista = montar(<Movil bus={bus} ventana={ventanaFalsa({ permiso: false })} salida={salida} />);
    await act(async () => salida.movil.abrir());
    expect(salida.movil.estado).toBe("cerrado");
    expect(salida.movil.aviso).toBe(AVISOS_MICRO.sinPermiso);
    expect(bus.mensajes).toEqual([]);
  });

  it("si el wifi no deja conectar, lo dice", async () => {
    const bus = canal();
    const salida = {};
    const ventana = ventanaFalsa();
    vista = montar(
      <>
        <Movil bus={bus} ventana={ventana} salida={salida} />
        <Ordenador bus={bus} ventana={ventana} salida={salida} audio={audioFalso()} />
      </>
    );
    await act(async () => salida.movil.abrir());
    await esperar();
    await pasar(conexiones[0], "failed");
    expect(salida.movil.estado).toBe("cerrado");
    expect(salida.movil.aviso).toBe(AVISOS_MICRO.sinConexion);
  });

  it("con dos ordenadores, se queda el primero que contesta y el otro suelta", async () => {
    const bus = canal();
    const salida = {};
    const ventana = ventanaFalsa();
    vista = montar(
      <>
        <Movil bus={bus} ventana={ventana} salida={salida} />
        <Ordenador nombre="mac" bus={bus} ventana={ventana} salida={salida} audio={audioFalso()} />
        <Ordenador nombre="otro" bus={bus} ventana={ventana} salida={salida} audio={audioFalso()} />
      </>
    );
    await act(async () => salida.movil.abrir());
    await esperar();
    const elegido = bus.mensajes.find((m) => m.tipo === "elegido");
    expect(elegido.para).toBe("mac");
    const [, delMac, delOtro] = conexiones;
    expect(delMac.cerrada).toBeUndefined();
    expect(delOtro.cerrada).toBe(true);
  });

  it("si el móvil desaparece sin cerrar, el ordenador suelta al rato y la música vuelve", async () => {
    vi.useFakeTimers();
    const bus = canal();
    const salida = {};
    const ventana = ventanaFalsa();
    const avisos = [];
    vista = montar(
      <>
        <Movil bus={bus} ventana={ventana} salida={salida} />
        <Ordenador bus={bus} ventana={ventana} salida={salida} audio={audioFalso()} alEmpezar={() => avisos.push("baja")} alTerminar={() => avisos.push("sube")} />
      </>
    );
    await act(async () => salida.movil.abrir());
    await esperar();
    const delMac = conexiones[1];
    await pasar(delMac, "connected");
    await pasar(delMac, "disconnected");
    expect(salida.mac.escuchando).toBe(true);
    await act(async () => vi.advanceTimersByTime(ESPERA_RECONEXION + 10));
    expect(salida.mac.escuchando).toBe(false);
    expect(avisos).toEqual(["baja", "sube"]);
  });
});
