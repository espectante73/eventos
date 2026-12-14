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

// Él: «el mando ya es tiempo real, son lo mismo». Quitar la última marca =
// volver atrás en el mando.
it("al quitar la última marca, las pantallas vuelven al tiempo de antes, desde su hora real", async () => {
  const onMarcar = vi.fn(async () => ({ aviso: "" }));
  const reales = { [ACREDITACION]: "2026-12-11T19:00:00.000Z", [COCTEL]: "2026-12-11T19:30:00.000Z" };
  const vista = dibujar({ conPantalla: true, onMarcar, evento: { modoPruebasActivo: true }, reales });
  const fila = document.body.querySelector('[aria-label="Quitar la hora real de Cóctel"]');
  await act(async () => fila.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  const si = [...document.body.querySelectorAll("button")].find((b) => b.textContent.trim() === "Sí");
  await act(async () => si.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  expect(onMarcar).toHaveBeenCalledWith(COCTEL, null, COCTEL);
  expect(canal.ordenes).toHaveLength(1);
  expect(canal.ordenes[0][0]).toBe("momento");
  expect(canal.ordenes[0][1]).toMatchObject({ tipo: "tiempo", indice: 0, desde: reales[ACREDITACION] });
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
