// El canal de las llegadas (v122.5, el registro de Supabase de la noche del
// evento: miles de «Unauthorized… asistencia-evento»). Solo entra quien
// puede (anfitrión o colaborador): sin papel ni se intenta, porque el
// vigilante lo reintentaba cada 2 segundos mientras la página siguiera
// abierta.
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act } from "react";
import { montar } from "../pruebas/dibujar";

const abiertos = [];
vi.mock("../supabaseClient", () => ({
  supabase: {
    channel: (nombre) => {
      const canal = { nombre, state: "joining", on: () => canal, subscribe: () => canal, send: () => {} };
      abiertos.push(canal);
      return canal;
    },
    removeChannel: () => {},
  },
}));

const { useCanalAsistencia } = await import("./useCanalAsistencia");

function Prueba({ activo }) {
  useCanalAsistencia(() => {}, activo === undefined ? undefined : { activo });
  return null;
}

beforeEach(() => {
  abiertos.length = 0;
  vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
});
afterEach(() => vi.useRealTimers());

describe("el canal de las llegadas", () => {
  it("sin papel no se intenta, ni se reintenta", async () => {
    let vista;
    await act(async () => {
      vista = montar(<Prueba activo={false} />);
    });
    await act(async () => vi.advanceTimersByTime(10000));
    expect(abiertos).toHaveLength(0);
    vista.desmontar();
  });

  it("con papel entra; y entra en cuanto se sabe el papel", async () => {
    let vista;
    await act(async () => {
      vista = montar(<Prueba activo={false} />);
    });
    vista.pintar(<Prueba activo />);
    expect(abiertos.map((c) => c.nombre)).toEqual(["asistencia-evento"]);
    vista.desmontar();
  });

  it("sin decir nada, entra (VistaAcreditar: ya tiene sesión del equipo)", async () => {
    let vista;
    await act(async () => {
      vista = montar(<Prueba />);
    });
    expect(abiertos).toHaveLength(1);
    vista.desmontar();
  });
});
