// El mando y la pantalla juntos (v115.2), con un canal de mentira en
// memoria: lo que manda uno le llega al otro, como por Supabase.
import { it, expect, vi, afterEach } from "vitest";
import { act } from "react";
import { montar } from "../pruebas/dibujar";

const bus = vi.hoisted(() => ({ oyentes: [] }));
vi.mock("../lib/useMandoMusica", async () => {
  const { useEffect, useRef, useState } = await import("react");
  return {
    CANAL_VIDEO: "video-evento",
    useMandoMusica: ({ canal, rol, onOrden, onEstado } = {}) => {
      const yo = useRef(null);
      if (!yo.current) yo.current = { aparato: `${rol}-${bus.oyentes.length}` };
      yo.current.onOrden = onOrden;
      yo.current.onEstado = onEstado;
      yo.current.rol = rol;
      yo.current.canal = canal;
      const [, repintar] = useState(0);
      useEffect(() => {
        const o = yo.current;
        o.repintar = () => repintar((n) => n + 1);
        bus.oyentes.push(o);
        bus.oyentes.forEach((x) => x.repintar?.());
        return () => bus.oyentes.splice(bus.oyentes.indexOf(o), 1);
      }, []);
      // Como por la red: llega un instante después, y nunca a uno mismo.
      const fns = useRef(null);
      if (!fns.current) {
        const otros = () => bus.oyentes.filter((o) => o !== yo.current && o.canal === yo.current.canal);
        fns.current = {
          enviarOrden: (accion, valor, extra = {}) => setTimeout(() => otros().forEach((o) => o.onOrden?.({ ...extra, accion, valor })), 0),
          enviarEstado: (e) => setTimeout(() => otros().forEach((o) => o.onEstado?.(e)), 0),
        };
      }
      const hayPantalla = bus.oyentes.some((o) => o !== yo.current && o.canal === canal && o.rol === "pantalla");
      return { conectado: true, estadoCanal: "SUBSCRIBED", detalleCanal: "", hayReproductor: false, hayMando: false, hayPantalla, reproductoresOtros: 0, aparato: yo.current.aparato, ...fns.current };
    },
  };
});
vi.mock("../lib/almacenPistas", () => ({
  guardarPista: async () => {},
  leerTodasLasPistas: async () => ({}),
  guardarVideo: async () => {},
  leerTodosLosVideos: async () => ({ logo: { nombre: "logo.mp4", datos: "LOGO" } }),
}));
vi.mock("../lib/fondoMusica", async (original) => ({ ...(await original()), leerFondo: async () => null }));

const { PaginaMusica } = await import("./PaginaMusica");
const { PaginaPantalla } = await import("./PaginaPantalla");

afterEach(() => {
  delete navigator.locks;
  localStorage.clear();
});

const inv = (id, nombre, apellido, extra = {}) => ({ id, nombre, apellido, grupoFamiliar: `${apellido}01`, confirmado: true, pagado: true, mesa: 1, ...extra });
const data = {
  esAnfitrion: true,
  invitados: [inv("a", "Ana", "Ruiz", { presente: true }), inv("b", "Eva", "Mesa")],
  ordenFamiliares: {},
  colaboradores: [],
  mesas: [{ numero: 1, capacidad: 8 }],
  evento: { fecha: "2026-12-11", cronogramaHoraInicio: "18:00", cronogramaBloques: [{ texto: "Acreditación", duracionMin: 20 }, { texto: "Cóctel", duracionMin: 30 }] },
  persistEvento: () => {},
};

it("pulsar «Marcador» en el mando lo pone en la pantalla", async () => {
  Object.defineProperty(navigator, "locks", { configurable: true, value: { request: async (_n, _o, alObtener) => alObtener({}) } });
  URL.createObjectURL = (b) => `blob:${b}`;
  URL.revokeObjectURL = () => {};
  localStorage.setItem("pantalla-evento-numero", "1");
  let pantalla, mando;
  await act(async () => {
    pantalla = montar(<PaginaPantalla data={data} />);
  });
  await act(async () => {
    mando = montar(<PaginaMusica data={data} />);
  });
  await act(async () => new Promise((r) => setTimeout(r, 50)));
  const boton = (texto) => [...document.body.querySelectorAll("button")].find((b) => b.textContent.trim() === texto);
  const pulsar = (el) => act(async () => el.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  // El ordenador dice primero qué hace (v115.3): este, solo mando.
  await pulsar(document.body.querySelector('[data-papel="mando"]'));
  await pulsar(document.body.querySelector("[data-confirmar-papel]"));
  await pulsar(boton("Vídeo"));
  // La pantalla cuenta su estado cada 3 s; aquí, al montar el mando le pide.
  await act(async () => new Promise((r) => setTimeout(r, 50)));
  console.log("RESUMEN:", document.body.querySelector("[data-resumen-pantallas]")?.textContent);
  await pulsar(document.body.querySelector("[data-empezar-marcador]"));
  await act(async () => new Promise((r) => setTimeout(r, 1200)));
  const texto = document.body.textContent;
  console.log("AVISO?", /no está abierta|no tienen|versión anterior|terminado/.exec(texto)?.[0]);
  const velo = document.body.querySelector("[data-velo-marcador]");
  console.log("VELO:", velo?.style.opacity);
  expect(velo?.style.opacity).toBe("1");
  mando.desmontar();
  pantalla.desmontar();
});
