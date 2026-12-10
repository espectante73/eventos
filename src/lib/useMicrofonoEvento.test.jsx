// Micrófono de emergencia (v119): el móvil manda la voz y el ordenador que
// suena la pone por los altavoces. Aquí no hay red de verdad: una conexión
// de mentira que apunta lo que le hacen, y un «canal» que reparte cada
// mensaje a los demás (como el del mando, que no se devuelve a quien lo
// manda).
import { describe, it, expect, afterEach, vi } from "vitest";
import { act } from "react";
import { montar } from "../pruebas/dibujar";
import { useMicroEmisor, useMicroReceptor, AVISOS_MICRO, ESPERA_RESPUESTA, ESPERA_RECONEXION, esperarCandidatos, ESPERA_CANDIDATOS, MARGEN_TRAS_FUERA, conPaquetesCortos, prioridadDeVoz } from "./useMicrofonoEvento";
import { MANTENER_PUERTA } from "./ajustesMicro";

const conexiones = [];
class ConexionFalsa {
  static respuesta = "respuesta";
  static rechazaRetoque = false;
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
    return { type: "answer", sdp: ConexionFalsa.respuesta };
  }
  async setLocalDescription(d) {
    this.localDescription = d;
  }
  async setRemoteDescription(d) {
    if (ConexionFalsa.rechazaRetoque && d.sdp?.includes("a=ptime:10")) throw new Error("InvalidModificationError");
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
    ConexionFalsa.respuesta = "respuesta";
    ConexionFalsa.rechazaRetoque = false;
    vi.useRealTimers();
  });

  // v120.4: el móvil recibe la respuesta pidiendo paquetes de 10 ms; si su
  // navegador no lo acepta, la de siempre: el micro conecta igual.
  it.each([
    [false, "a=ptime:10"],
    [true, "a=ptime:20"],
  ])("paquetes de 10 ms (navegador que rechaza el retoque: %s) y conecta igual", async (rechaza, ptime) => {
    ConexionFalsa.respuesta = "v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\na=rtpmap:111 opus/48000/2\r\na=ptime:20\r\n";
    ConexionFalsa.rechazaRetoque = rechaza;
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
    const [delMovil] = conexiones;
    expect(delMovil.remoteDescription.sdp).toContain(ptime);
    await pasar(delMovil, "connected");
    expect(salida.movil.estado).toBe("abierto");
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

// v120.4: el navegador casi nunca da la búsqueda por terminada; esperar los
// 2,5 s enteros en cada lado era el retardo al abrir el micro.
describe("cuándo se mandan los caminos", () => {
  const buscando = () => {
    const oyentes = {};
    return {
      iceGatheringState: "gathering",
      localDescription: { sdp: "v=0" },
      addEventListener: (tipo, f) => (oyentes[tipo] = f),
      removeEventListener: (tipo) => delete oyentes[tipo],
      llega: (candidato) => oyentes.icecandidate?.({ candidate: candidato }),
      termina() {
        this.iceGatheringState = "complete";
        oyentes.icegatheringstatechange?.();
      },
      oyentes,
    };
  };
  const listo = (promesa) => {
    let hecho = false;
    promesa.then(() => (hecho = true));
    return () => hecho;
  };
  afterEach(() => vi.useRealTimers());

  it("en cuanto llega el camino de fuera, se manda tras un margen corto (no los 2,5 s)", async () => {
    vi.useFakeTimers();
    const pc = buscando();
    const hecho = listo(esperarCandidatos(pc));
    pc.llega({ type: "host", candidate: "candidate:1 1 udp 1 192.168.1.5 50000 typ host" });
    await vi.advanceTimersByTimeAsync(1000);
    expect(hecho()).toBe(false);
    pc.llega({ type: "srflx", candidate: "candidate:2 1 udp 1 80.1.2.3 50001 typ srflx" });
    await vi.advanceTimersByTimeAsync(MARGEN_TRAS_FUERA - 1);
    expect(hecho()).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(hecho()).toBe(true);
    expect(pc.oyentes).toEqual({});
  });

  it("también lo reconoce por el texto, si el navegador no dice el tipo, y si ya estaba antes de escuchar", async () => {
    vi.useFakeTimers();
    const pc = buscando();
    const hecho = listo(esperarCandidatos(pc));
    pc.llega({ candidate: "candidate:2 1 udp 1 80.1.2.3 50001 typ srflx raddr 0.0.0.0" });
    await vi.advanceTimersByTimeAsync(MARGEN_TRAS_FUERA);
    expect(hecho()).toBe(true);
    const ya = buscando();
    ya.localDescription.sdp = "v=0\r\na=candidate:2 1 udp 1 80.1.2.3 50001 typ srflx\r\n";
    const hechoYa = listo(esperarCandidatos(ya));
    await vi.advanceTimersByTimeAsync(MARGEN_TRAS_FUERA);
    expect(hechoYa()).toBe(true);
  });

  it("si el wifi no deja llegar al de fuera, espera lo de antes; si termina la búsqueda, al momento", async () => {
    vi.useFakeTimers();
    const pc = buscando();
    const hecho = listo(esperarCandidatos(pc));
    pc.llega({ type: "host", candidate: "candidate:1 1 udp 1 192.168.1.5 50000 typ host" });
    await vi.advanceTimersByTimeAsync(ESPERA_CANDIDATOS - 1);
    expect(hecho()).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(hecho()).toBe(true);
    const otra = buscando();
    const hechoOtra = listo(esperarCandidatos(otra));
    otra.termina();
    await vi.advanceTimersByTimeAsync(0);
    expect(hechoOtra()).toBe(true);
  });
});

// v120.4 (él: «afinar más la reducción de retardo del micro en la app»).
describe("la voz, con menos retraso", () => {
  const RESPUESTA = ["v=0", "o=- 1 2 IN IP4 127.0.0.1", "s=-", "t=0 0", "m=audio 9 UDP/TLS/RTP/SAVPF 111", "c=IN IP4 0.0.0.0", "a=rtpmap:111 opus/48000/2", "a=fmtp:111 minptime=10;useinbandfec=1", "a=ptime:20", "a=maxptime:60", "m=application 9 UDP/DTLS/SCTP webrtc-datachannel", "c=IN IP4 0.0.0.0", ""].join("\r\n");

  it("pide paquetes de 10 ms solo en el audio, quitando lo que hubiera, y respeta los saltos de línea", () => {
    const nueva = conPaquetesCortos(RESPUESTA);
    expect(nueva.split("\r\n")).toEqual(["v=0", "o=- 1 2 IN IP4 127.0.0.1", "s=-", "t=0 0", "m=audio 9 UDP/TLS/RTP/SAVPF 111", "c=IN IP4 0.0.0.0", "a=rtpmap:111 opus/48000/2", "a=fmtp:111 minptime=10;useinbandfec=1", "a=ptime:10", "m=application 9 UDP/DTLS/SCTP webrtc-datachannel", "c=IN IP4 0.0.0.0", ""]);
    // Con el audio al final y sin salto final, también.
    expect(conPaquetesCortos("v=0\nm=audio 9 RTP/AVP 111\na=rtpmap:111 opus/48000/2")).toBe("v=0\nm=audio 9 RTP/AVP 111\na=rtpmap:111 opus/48000/2\na=ptime:10");
    // Sin audio (o sin texto), tal cual.
    expect(conPaquetesCortos("respuesta")).toBe("respuesta");
    expect(conPaquetesCortos(undefined)).toBe(undefined);
  });

  it("la voz pide prioridad en el wifi; si el navegador no lo admite, sigue igual", async () => {
    const puestos = [];
    const bueno = { getParameters: () => ({ transactionId: "t", encodings: [{ active: true }] }), setParameters: async (p) => puestos.push(p) };
    const terco = { getParameters: () => ({ encodings: [{}] }), setParameters: async () => { throw new Error("no"); } };
    const vacio = { getParameters: () => ({ encodings: [] }), setParameters: vi.fn() };
    await prioridadDeVoz({ getSenders: () => [terco, bueno, vacio] });
    expect(puestos).toEqual([{ transactionId: "t", encodings: [{ active: true, priority: "high", networkPriority: "high" }] }]);
    expect(vacio.setParameters).not.toHaveBeenCalled();
    await expect(prioridadDeVoz(null)).resolves.toBeUndefined();
  });
});
