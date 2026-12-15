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
      const hay = (r) => bus.oyentes.some((o) => o !== yo.current && o.canal === canal && o.rol === r);
      return { conectado: true, estadoCanal: "SUBSCRIBED", detalleCanal: "", hayReproductor: hay("reproductor"), hayMando: false, hayPantalla: hay("pantalla"), reproductoresOtros: 0, aparato: yo.current.aparato, ...fns.current };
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

// v125.5: el mando por tiempos. La Acreditación lleva, programado por
// defecto, el marcador en la pantalla 1.
it("tocar «1 · Acreditación» en el mando pone el marcador en la pantalla, y el mando lo cuenta", async () => {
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
  const pulsar = (el) => act(async () => el.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  // El ordenador dice primero qué hace (v115.3): este, solo mando.
  await pulsar(document.body.querySelector('[data-papel="mando"]'));
  await pulsar(document.body.querySelector("[data-confirmar-papel]"));
  // La pantalla cuenta su estado cada 3 s; aquí, al montar el mando le pide.
  await act(async () => new Promise((r) => setTimeout(r, 50)));
  await pulsar(document.body.querySelector('[data-pieza="tiempo:0"]'));
  // Todas a la vez: un segundo después.
  await act(async () => new Promise((r) => setTimeout(r, 1200)));
  expect(document.body.querySelector("[data-velo-marcador]")?.style.opacity).toBe("1");
  // Lo cuenta la pantalla (al momento, al pedírselo) y el mando lo enseña.
  await act(async () => new Promise((r) => setTimeout(r, 3200)));
  expect(document.body.querySelector("[data-ahora]").textContent).toBe("Ahora: 1 · Acreditación");
  expect(document.body.querySelector('[data-caja-pantalla="1"] [data-que-ensena]').textContent).toBe("Marcador");
  mando.desmontar();
  pantalla.desmontar();
}, 15000);

// v125.7: sin «Audio», el micrófono suena en la pantalla principal. Con su
// toque, el mando la encuentra (se enciende «Micro») y la ruedita le llega
// y se guarda allí.
it("el micro: la pantalla principal, con su toque, enciende el «Micro» del mando y guarda la ruedita", async () => {
  Object.defineProperty(navigator, "locks", { configurable: true, value: { request: async (_n, _o, alObtener) => alObtener({}) } });
  URL.createObjectURL = (b) => `blob:${b}`;
  URL.revokeObjectURL = () => {};
  localStorage.setItem("pantalla-evento-numero", "1");
  let pantalla, mando;
  await act(async () => {
    pantalla = montar(<PaginaPantalla data={data} />);
  });
  // El mando, un móvil (sin la pregunta): aquí todo comparte documento, y
  // cualquier clic sería también el toque de la pantalla.
  const matchMediaAntes = window.matchMedia;
  window.matchMedia = () => ({ matches: true });
  try {
    await act(async () => {
      mando = montar(<PaginaMusica data={data} />);
    });
  } finally {
    window.matchMedia = matchMediaAntes;
  }
  const de = (sel) => document.body.querySelector(sel);
  const pulsar = (el) => act(async () => el.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  await act(async () => new Promise((r) => setTimeout(r, 50)));
  // Sin el toque de la pantalla, no puede sonar: el mando no la encuentra.
  expect(de("[data-microfono]").disabled).toBe(true);
  await pulsar(de("[data-numero-pantalla]"));
  await act(async () => new Promise((r) => setTimeout(r, 50)));
  expect(de("[data-microfono]").disabled).toBe(false);
  await pulsar(de("[data-ruedita-micro]"));
  await pulsar(de('[data-ajuste-micro="graves-mas"]'));
  await act(async () => new Promise((r) => setTimeout(r, 50)));
  expect(JSON.parse(localStorage.getItem("multimedia-ajustes-micro")).graves).toBe(1);
  mando.desmontar();
  pantalla.desmontar();
}, 15000);

// v125.8: la 1 falla y, desde el mando, la 2 hace de ella: cambia de
// imagen en el momento y la 1 se calla. Al devolver el puesto, cada una a
// lo suyo. Las dos pantallas y el mando, de verdad.
it("el relevo de punta a punta: la 2 hace de la 1 y se le devuelve", async () => {
  Object.defineProperty(navigator, "locks", { configurable: true, value: { request: async (_n, _o, alObtener) => alObtener({}) } });
  URL.createObjectURL = (b) => `blob:${b}`;
  URL.revokeObjectURL = () => {};
  const cajas = [];
  const abrirPantalla = async (n) => {
    localStorage.setItem("pantalla-evento-numero", String(n));
    let vista;
    const antes = new Set(document.body.children);
    await act(async () => {
      vista = montar(<PaginaPantalla data={data} />);
    });
    cajas.push([...document.body.children].find((c) => !antes.has(c)));
    return vista;
  };
  const uno = await abrirPantalla(1);
  const dos = await abrirPantalla(2);
  let mando;
  const matchMediaAntes = window.matchMedia;
  window.matchMedia = () => ({ matches: true });
  try {
    await act(async () => {
      mando = montar(<PaginaMusica data={data} />);
    });
  } finally {
    window.matchMedia = matchMediaAntes;
  }
  const de = (sel) => document.body.querySelector(sel);
  const pulsar = (el) => act(async () => el.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  const esperar = (ms) => act(async () => new Promise((r) => setTimeout(r, ms)));
  const numeroDe = (i) => cajas[i].querySelector("[data-numero-pantalla]").textContent;
  const marcadorEn = (i) => cajas[i].querySelector("[data-velo-marcador]")?.style.opacity === "1";
  await esperar(50);
  // La Acreditación: el marcador en la 1; la 2, el Piloto.
  await pulsar(de('[data-pieza="tiempo:0"]'));
  await esperar(1300);
  expect([marcadorEn(0), marcadorEn(1)]).toEqual([true, false]);

  await pulsar(de('[data-caja-pantalla="1"]'));
  await pulsar(de('[data-releva="2"]'));
  await esperar(100);
  expect(numeroDe(1)).toBe("PANTALLA 1");
  expect(marcadorEn(1)).toBe(true);
  expect(cajas[0].querySelector("[data-relevo-pantalla]").textContent).toContain("callada");
  expect(de('[data-relevo="1"] span').textContent).toBe("La 2 hace de 1 · la 1 ha vuelto");

  await pulsar(de('[data-devolver="1"]'));
  await esperar(100);
  expect([numeroDe(0), numeroDe(1)]).toEqual(["PANTALLA 1", "PANTALLA 2"]);
  expect([marcadorEn(0), marcadorEn(1)]).toEqual([true, false]);
  // Lo cuentan las pantallas, ya con su puesto.
  await esperar(50);
  expect(de("[data-relevo]")).toBeNull();
  mando.desmontar();
  dos.desmontar();
  uno.desmontar();
}, 15000);
