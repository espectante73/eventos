// El bip y la vibración al leer un QR en la entrada (v111.3).
import { describe, it, expect, vi, beforeEach } from "vitest";

const osciladores = [];
class ContextoFalso {
  constructor() {
    this.state = "suspended";
    this.currentTime = 5;
    this.destination = {};
    this.resume = vi.fn(async () => {
      this.state = "running";
    });
  }
  createOscillator() {
    const o = { type: "", frequency: { value: 0 }, connect: (x) => x, start: vi.fn(), stop: vi.fn() };
    osciladores.push(o);
    return o;
  }
  createGain() {
    return { gain: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} }, connect: (x) => x };
  }
}

const ventana = (extra = {}) => ({ AudioContext: ContextoFalso, navigator: { ...extra } });
let modulo;
beforeEach(async () => {
  osciladores.length = 0;
  vi.resetModules();
  modulo = await import("./senalLectura");
});

describe("la señal al leer un QR", () => {
  it("vale: un bip agudo y, en Android, una vibración", () => {
    const vibrate = vi.fn();
    modulo.senalLectura("vale", ventana({ vibrate }));
    expect(vibrate).toHaveBeenCalledWith(80);
    expect(osciladores.map((o) => o.frequency.value)).toEqual([2000]);
  });

  it("no vale: dos bips graves y dos vibraciones", () => {
    const vibrate = vi.fn();
    modulo.senalLectura("noVale", ventana({ vibrate }));
    expect(vibrate).toHaveBeenCalledWith([80, 90, 80]);
    expect(osciladores.map((o) => o.frequency.value)).toEqual([340, 340]);
    expect(osciladores[1].start.mock.calls[0][0]).toBeGreaterThan(osciladores[0].stop.mock.calls[0][0]);
  });

  it("en el iPhone (sin vibración) suena igual; sin sonido tampoco falla", () => {
    modulo.senalLectura("vale", ventana());
    expect(osciladores).toHaveLength(1);
    expect(() => modulo.senalLectura("vale", { navigator: {} })).not.toThrow();
  });

  it("al tocar «Leer…» deja el sonido encendido y que suene en silencio", () => {
    const audioSession = { type: "auto" };
    const w = ventana({ audioSession });
    modulo.prepararSenal(w);
    expect(audioSession.type).toBe("playback");
    expect(() => modulo.prepararSenal(ventana())).not.toThrow();
  });
});
