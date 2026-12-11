// Al marcar en Tiempo real, la pantalla cambia sola (v122): las órdenes
// salen por el canal del vídeo solo si se guardó y solo al marcar.
import { it, expect, vi, beforeEach } from "vitest";
import { act } from "react";
import { montar } from "../pruebas/dibujar";
import { idsDePasos } from "../lib/horasCronograma";

const canal = vi.hoisted(() => ({ abiertos: [], ordenes: [], onEstado: null }));
vi.mock("../lib/useMandoMusica", () => ({
  CANAL_VIDEO: "video-evento",
  useMandoMusica: ({ canal: nombre, rol, onEstado }) => {
    canal.abiertos.push([nombre, rol]);
    canal.onEstado = onEstado;
    return { enviarOrden: (...orden) => canal.ordenes.push(orden) };
  },
}));
const { CronogramaConPantalla } = await import("./CronogramaConPantalla");

const bloques = [
  { duracionMin: 30, texto: "Acreditación" },
  { duracionMin: 45, texto: "Cóctel" },
  { duracionMin: 15, texto: "Acomodación" },
];
const [ACREDITACION] = idsDePasos(bloques);

beforeEach(() => {
  canal.abiertos = [];
  canal.ordenes = [];
});

const dibujar = (props) =>
  montar(<CronogramaConPantalla horaInicio="19:00" bloques={bloques} reales={{}} puedeMarcar soloReal abierto {...props} />);
const tocarPaso = (texto) => {
  const fila = document.body.querySelector(`[aria-label="Empieza ahora: ${texto}"]`);
  return act(async () => fila.dispatchEvent(new MouseEvent("click", { bubbles: true })));
};

it("al marcar Acreditación, el marcador sale en la pantalla que ya lo tenía", async () => {
  const onMarcar = vi.fn(async () => ({ aviso: "" }));
  const vista = dibujar({ conPantalla: true, onMarcar });
  expect(canal.abiertos).toContainEqual(["video-evento", "tiempo-real"]);
  canal.onEstado({ aparato: "a", numero: 2, marcador: { en: 2, estilo: "relleno" } });
  await tocarPaso("Acreditación");
  expect(onMarcar).toHaveBeenCalledWith(ACREDITACION, expect.any(String), null);
  expect(canal.ordenes.map(([accion, valor]) => [accion, valor])).toEqual([["marcador", 2]]);
  vista.desmontar();
});

it("si no se guardó (otro marcó a la vez, sin permiso…), la pantalla no cambia", async () => {
  const vista = dibujar({ conPantalla: true, onMarcar: async () => ({ aviso: "Otra persona lo ha marcado a la vez." }) });
  await tocarPaso("Acreditación");
  expect(canal.ordenes).toEqual([]);
  vista.desmontar();
});

it("sin permiso para la pantalla, marca igual y no abre ningún canal", async () => {
  const onMarcar = vi.fn(async () => ({ aviso: "" }));
  const vista = dibujar({ conPantalla: false, onMarcar });
  await tocarPaso("Acreditación");
  expect(onMarcar).toHaveBeenCalled();
  expect(canal.abiertos).toEqual([]);
  expect(canal.ordenes).toEqual([]);
  vista.desmontar();
});
