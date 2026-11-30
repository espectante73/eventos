// El tablón, al momento (v105): el timbre «ha cambiado algo».
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { montar } from "../pruebas/dibujar";

// Un canal de mentira: guarda lo que se manda y deja «tocar el timbre».
const canalFalso = { state: "joined", joinedOnce: false, oir: null, enviados: [] };
canalFalso.on = (_tipo, _filtro, f) => {
  canalFalso.oir = f;
  return canalFalso;
};
canalFalso.subscribe = () => {
  canalFalso.joinedOnce = true;
  return canalFalso;
};
canalFalso.send = (m) => {
  canalFalso.enviados.push(m);
  return Promise.resolve("ok");
};
canalFalso.httpSend = (evento) => {
  canalFalso.enviados.push({ http: evento });
  return Promise.resolve();
};
vi.mock("../supabaseClient", () => ({
  supabase: {
    channel: vi.fn(() => {
      // Recién creado, cerrado: así se une (y engancha el oído).
      if (!canalFalso.joinedOnce) canalFalso.state = "closed";
      return canalFalso;
    }),
    removeChannel: vi.fn(() => Promise.resolve("ok")),
  },
}));

const { avisarTablon, useCambiosTablon, PAUSA_AVISOS, ESPERA_MINIMA, ESPERA_AL_AZAR } = await import("./canalTablon");

// El tablón, reducido a lo que escucha.
function Escucha({ leer, activo }) {
  useCambiosTablon(leer, activo);
  return null;
}

describe("el timbre del tablón", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("el tablón lee una vez por tanda de avisos, tras una espera corta", () => {
    const leer = vi.fn();
    const vista = montar(<Escucha leer={leer} activo />);
    canalFalso.state = "joined";
    canalFalso.oir();
    canalFalso.oir();
    expect(leer).not.toHaveBeenCalled();
    vi.advanceTimersByTime(ESPERA_MINIMA + ESPERA_AL_AZAR);
    expect(leer).toHaveBeenCalledTimes(1);
    // Un aviso que llega después, otra lectura: el cambio puede ser nuevo.
    canalFalso.oir();
    vi.advanceTimersByTime(ESPERA_MINIMA + ESPERA_AL_AZAR);
    expect(leer).toHaveBeenCalledTimes(2);
    vista.desmontar();
  });

  it("sin estar dentro, no escucha", () => {
    const leer = vi.fn();
    const vista = montar(<Escucha leer={leer} activo={false} />);
    canalFalso.oir?.();
    vi.advanceTimersByTime(ESPERA_MINIMA + ESPERA_AL_AZAR);
    expect(leer).not.toHaveBeenCalled();
    vista.desmontar();
  });

  it("muchos guardados seguidos: uno al momento y otro al acabar la pausa, no uno por cada uno", () => {
    canalFalso.state = "joined";
    canalFalso.enviados = [];
    vi.advanceTimersByTime(PAUSA_AVISOS);
    avisarTablon();
    avisarTablon();
    avisarTablon();
    expect(canalFalso.enviados).toHaveLength(1);
    expect(canalFalso.enviados[0]).toMatchObject({ type: "broadcast", event: "cambio", payload: {} });
    vi.advanceTimersByTime(PAUSA_AVISOS);
    expect(canalFalso.enviados).toHaveLength(2);
  });
});
