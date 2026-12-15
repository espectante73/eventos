// Al volver a mirar el móvil (v121.2): la conexión que parece viva puede
// estar muerta. Un latido; sin respuesta a tiempo, un segundo, que hace a
// la librería rehacerla.
import { describe, it, expect, vi } from "vitest";
import { crearComprobador, PLAZO_LATIDO } from "./comprobarConexion";

function conexionFalsa({ conectada = true } = {}) {
  const c = {
    conectada,
    latidos: 0,
    aperturas: 0,
    alLatido: null,
    isConnected: () => c.conectada,
    connect: () => (c.aperturas += 1),
    sendHeartbeat: () => (c.latidos += 1),
    onHeartbeat: (fn) => (c.alLatido = fn),
  };
  return c;
}

// El reloj de la espera, a mano: se guarda lo pendiente y se dispara cuando
// la prueba quiere.
function esperaAMano() {
  const pendientes = [];
  const esperar = vi.fn((fn, ms) => pendientes.push({ fn, ms }));
  const pasar = () => pendientes.splice(0).forEach(({ fn }) => fn());
  return { esperar, pasar };
}

describe("comprobar la conexión al volver", () => {
  it("si contesta el latido, no toca nada", () => {
    const c = conexionFalsa();
    const { esperar, pasar } = esperaAMano();
    const comprobar = crearComprobador(c, esperar);
    comprobar();
    expect(c.latidos).toBe(1);
    expect(esperar).toHaveBeenCalledWith(expect.any(Function), PLAZO_LATIDO);
    c.alLatido("ok");
    pasar();
    expect(c.latidos).toBe(1);
  });

  it("si no contesta a tiempo, un segundo latido la da por muerta (la librería la rehace)", () => {
    const c = conexionFalsa();
    const { esperar, pasar } = esperaAMano();
    const comprobar = crearComprobador(c, esperar);
    comprobar();
    c.alLatido("sent");
    pasar();
    expect(c.latidos).toBe(2);
  });

  it("sin conexión, la abre sin mandar latidos", () => {
    const c = conexionFalsa({ conectada: false });
    const { esperar } = esperaAMano();
    crearComprobador(c, esperar)();
    expect(c.aperturas).toBe(1);
    expect(c.latidos).toBe(0);
    expect(esperar).not.toHaveBeenCalled();
  });

  it("una sola a la vez: los dos canales del mando no la dan por muerta con dos latidos seguidos", () => {
    const c = conexionFalsa();
    const { esperar, pasar } = esperaAMano();
    const comprobar = crearComprobador(c, esperar);
    comprobar();
    comprobar();
    expect(c.latidos).toBe(1);
    c.alLatido("ok");
    pasar();
    // Terminada la primera, se puede volver a comprobar.
    comprobar();
    expect(c.latidos).toBe(2);
  });

  it("sin librería o si algo lanza, no revienta", () => {
    expect(() => crearComprobador(undefined)()).not.toThrow();
    const rota = { ...conexionFalsa(), isConnected: () => { throw new Error("x"); } };
    const { esperar } = esperaAMano();
    const comprobar = crearComprobador(rota, esperar);
    expect(() => comprobar()).not.toThrow();
  });
});

// v126.1: la pantalla, para saber si se ha quedado sin internet.
describe("preguntar sin prisa (latir)", () => {
  it("un latido a secas, y cuándo contestó; sin conexión, la abre", () => {
    const c = conexionFalsa();
    const comprobar = crearComprobador(c, esperaAMano().esperar);
    expect(comprobar.ultimaRespuesta()).toBe(0);
    comprobar.latir();
    expect(c.latidos).toBe(1);
    c.alLatido("sent");
    expect(comprobar.ultimaRespuesta()).toBe(0);
    c.alLatido("ok");
    expect(Date.now() - comprobar.ultimaRespuesta()).toBeLessThan(1000);
    c.conectada = false;
    comprobar.latir();
    expect([c.latidos, c.aperturas]).toEqual([1, 1]);
  });

  it("no se cruza con la otra comprobación: dos latidos seguidos la darían por muerta", () => {
    const c = conexionFalsa();
    const comprobar = crearComprobador(c, esperaAMano().esperar);
    comprobar();
    comprobar.latir();
    expect(c.latidos).toBe(1);
    expect(() => crearComprobador(undefined).latir()).not.toThrow();
  });
});
