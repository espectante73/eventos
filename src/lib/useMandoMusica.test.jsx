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
  expect(canalFalso.enviados.at(-1)).toEqual(["orden", { a: 5, accion: "momento", valor: { clave: "1" } }, { timeout: expect.any(Number) }]);
  canalFalso.contesta = async () => {
    throw new Error("sin red");
  };
  expect(await mandar()).toBe("error");
});
