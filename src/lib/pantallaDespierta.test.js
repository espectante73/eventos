import { it, expect, vi } from "vitest";
import { pantallaDespierta } from "./pantallaDespierta";

const montar = (conCerrojo = true) => {
  const oyentes = new Set();
  const soltar = vi.fn(async () => {});
  const request = vi.fn(async () => ({ release: soltar }));
  const document = { visibilityState: "visible", addEventListener: (_, f) => oyentes.add(f), removeEventListener: (_, f) => oyentes.delete(f) };
  return { win: { navigator: conCerrojo ? { wakeLock: { request } } : {}, document }, document, oyentes, soltar, request };
};

it("la pide, la vuelve a pedir al volver a la app y la suelta al terminar", async () => {
  const m = montar();
  const dormir = pantallaDespierta(m.win);
  await Promise.resolve();
  m.document.visibilityState = "hidden";
  m.oyentes.forEach((f) => f());
  expect(m.request).toHaveBeenCalledTimes(1);
  m.document.visibilityState = "visible";
  m.oyentes.forEach((f) => f());
  expect(m.request).toHaveBeenCalledTimes(2);
  await Promise.resolve();
  dormir();
  expect(m.soltar).toHaveBeenCalledTimes(1);
  expect(m.oyentes.size).toBe(0);
});

it("si se termina antes de que la den, la suelta al llegar; sin esa función, no pasa nada", async () => {
  const m = montar();
  pantallaDespierta(m.win)();
  await Promise.resolve();
  expect(m.soltar).toHaveBeenCalledTimes(1);
  expect(() => pantallaDespierta(montar(false).win)()).not.toThrow();
});
