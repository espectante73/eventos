import { describe, it, expect, vi } from "vitest";
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { useMandoMusica } from "./useMandoMusica";

// Realtime puede lanzar de verdad al suscribirse: `subscribe()` llama por
// dentro a `socket.connect()`, que tira "WebSocket not available" si el
// navegador no puede abrir la conexión. Al pasar dentro de un efecto, ese
// error sube hasta React y tumba la ventana entera -- y la ventana de
// música tiene que seguir funcionando sin canal, porque la música se
// reproduce en local. Esta prueba fija ese comportamiento.
const canalFalso = vi.hoisted(() => ({ lanza: true, enviados: [], contesta: async () => ({ success: true }) }));
vi.mock("../supabaseClient", () => ({
  supabase: {
    channel: () => ({
      on() {
        return this;
      },
      subscribe() {
        if (!canalFalso.lanza) return;
        throw new Error("WebSocket not available: fallo simulado");
      },
      presenceState: () => ({}),
      httpSend(...mensaje) {
        canalFalso.enviados.push(mensaje);
        return canalFalso.contesta();
      },
      state: "errored",
    }),
    removeChannel: () => {},
  },
}));

function Sonda() {
  const { conectado, estadoCanal } = useMandoMusica({ rol: "reproductor" });
  return <span>{`${conectado ? "sí" : "no"}|${estadoCanal}`}</span>;
}

describe("useMandoMusica con Realtime caído", () => {
  it("no propaga el error: informa del fallo y deja seguir a la ventana", async () => {
    const div = document.createElement("div");
    document.body.appendChild(div);
    await act(async () => {
      createRoot(div).render(<Sonda />);
    });
    expect(div.textContent).toBe("no|CHANNEL_ERROR");
  });
});

// v126: con el canal caído, una orden por la otra vía dice si ha salido.
it("la otra vía (porLaWeb): «ok» si ha salido, «error» si no; nunca lanza", async () => {
  let mando;
  function Sonda2() {
    mando = useMandoMusica({ rol: "mando" });
    return null;
  }
  const montar = () =>
    act(async () => {
      createRoot(document.createElement("div")).render(<Sonda2 />);
    });
  const mandar = () => mando.enviarOrden("momento", { clave: "1" }, { a: 5 }, { porLaWeb: true });
  await montar();
  expect(await mandar()).toBe("error"); // ni canal hay
  canalFalso.lanza = false;
  await montar();
  expect(await mandar()).toBe("ok");
  expect(canalFalso.enviados.at(-1)).toEqual(["orden", { a: 5, accion: "momento", valor: { clave: "1" }, _id: expect.any(String) }, { timeout: expect.any(Number) }]);
  canalFalso.contesta = async () => {
    throw new Error("sin red");
  };
  expect(await mandar()).toBe("error");
});

// v126.1: el mando y la pantalla del mismo ordenador, también por dentro.
it("en el canal de las pantallas, la orden sale además por dentro del ordenador, con su número suelto", async () => {
  const dentro = [];
  const de = globalThis.BroadcastChannel;
  globalThis.BroadcastChannel = class {
    constructor(nombre) {
      this.nombre = nombre;
      dentro.push(this);
      this.mandados = [];
    }
    postMessage(m) {
      this.mandados.push(m);
    }
    close() {
      this.cerrado = true;
    }
  };
  try {
    canalFalso.lanza = false;
    const oidas = [];
    const estados = [];
    let mando;
    const Sonda3 = ({ canal }) => {
      mando = useMandoMusica({ rol: "mando", canal, onOrden: (o, m) => oidas.push([o, m]), onEstado: (e, m) => estados.push([e, m]) });
      return null;
    };
    const raiz = createRoot(document.createElement("div"));
    await act(async () => raiz.render(<Sonda3 canal="video-evento" />));
    expect(dentro).toHaveLength(1);
    mando.enviarOrden("pausa");
    const [{ de: mio, evento, payload }] = dentro[0].mandados;
    expect([evento, payload]).toEqual(["orden", { accion: "pausa", valor: undefined, _id: expect.any(String) }]);
    // De otra página: se hace una vez, y se sabe que vino por dentro.
    const orden = { de: "otra", evento: "orden", payload: { accion: "saltarPista", valor: 30, _id: "x" } };
    dentro[0].onmessage({ data: orden });
    dentro[0].onmessage({ data: orden });
    dentro[0].onmessage({ data: { ...orden, de: mio } });
    expect(oidas).toEqual([[{ accion: "saltarPista", valor: 30 }, { local: true }]]);
    dentro[0].onmessage({ data: { de: "otra", evento: "estado", payload: { numero: 1 } } });
    expect(estados).toEqual([[{ numero: 1 }, { local: true }]]);
    await act(async () => raiz.unmount());
    expect(dentro[0].cerrado).toBe(true);
    // El de la música, no: el micrófono necesita la red.
    await act(async () => createRoot(document.createElement("div")).render(<Sonda3 />));
    expect(dentro).toHaveLength(1);
  } finally {
    globalThis.BroadcastChannel = de;
  }
});
