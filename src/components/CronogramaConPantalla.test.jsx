// Al marcar en Tiempo real, las pantallas ponen lo programado para ese
// tiempo, como si se tocara en el mando (v125.5): la orden sale por el
// canal del vídeo solo si se guardó y solo al marcar.
import { it, expect, vi, beforeEach } from "vitest";
import { act } from "react";
import { montar } from "../pruebas/dibujar";
import { idsDePasos } from "../lib/horasCronograma";

const canal = vi.hoisted(() => ({ abiertos: [], ordenes: [] }));
vi.mock("../lib/useMandoMusica", () => ({
  CANAL_VIDEO: "video-evento",
  useMandoMusica: ({ canal: nombre, rol }) => {
    canal.abiertos.push([nombre, rol]);
    return { enviarOrden: (...orden) => canal.ordenes.push(orden) };
  },
}));
const { CronogramaConPantalla } = await import("./CronogramaConPantalla");

const bloques = [
  { duracionMin: 30, texto: "Acreditación" },
  { duracionMin: 45, texto: "Cóctel" },
  { duracionMin: 15, texto: "Acomodación" },
];
const [ACREDITACION, COCTEL] = idsDePasos(bloques);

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

it("al marcar un paso, las pantallas ponen lo programado para ese tiempo", async () => {
  const onMarcar = vi.fn(async () => ({ aviso: "" }));
  const vista = dibujar({ conPantalla: true, onMarcar, evento: { pantallaPrincipal: 2 }, reales: { [ACREDITACION]: "2026-12-11T19:00:00.000Z" } });
  expect(canal.abiertos).toContainEqual(["video-evento", "tiempo-real"]);
  await tocarPaso("Cóctel");
  expect(onMarcar).toHaveBeenCalledWith(COCTEL, expect.any(String), ACREDITACION);
  expect(canal.ordenes).toHaveLength(1);
  const [accion, momento, extra] = canal.ordenes[0];
  expect(accion).toBe("momento");
  expect(momento).toMatchObject({ tipo: "tiempo", clave: "1", indice: 1, principal: 2 });
  expect(momento.desde).toEqual(expect.any(String));
  expect(extra).toEqual({ a: expect.any(Number) });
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
