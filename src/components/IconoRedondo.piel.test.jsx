// Los iconos redondos fuera del menú (v133.1): en la piel 2D, el icono de
// las cabeceras plegables, de las filas de «Día del evento» y de las de
// «Sesiones» va en su círculo (IconoRedondo, la misma pieza del menú); en la
// 3D, suelto como siempre. La piel se lee al cargarse theme.js: cada caso
// vuelve a cargar los archivos con la suya.
import { it, expect, vi, afterEach } from "vitest";
import { act } from "react";
import { Palette } from "lucide-react";
import { montar } from "../pruebas/dibujar";

afterEach(() => {
  localStorage.clear();
  vi.resetModules();
});

const SESIONES = [
  { id: "1", nombre: "iPhone · app", tipo: "movil", esta: true, ultimoUso: "2026-12-17T15:00:00Z" },
  { id: "2", nombre: "Windows · Chrome", tipo: "ordenador", esta: false, ultimoUso: "2026-12-11T23:40:00Z" },
];

async function circulos(apariencia) {
  if (apariencia) localStorage.setItem("apariencia", JSON.stringify(apariencia));
  vi.resetModules();
  const { SeccionPlegable } = await import("./SeccionPlegable");
  const { VentanaDiaEvento } = await import("../vistas/anfitrion/VentanaDiaEvento");
  const { ModalSesiones } = await import("./ModalSesiones");
  const cuenta = () => document.body.querySelectorAll("[data-icono-fila]").length;

  let vista = montar(
    <SeccionPlegable icono={Palette} titulo="Colores">
      dentro
    </SeccionPlegable>
  );
  const plegable = cuenta();
  vista.desmontar();

  vista = montar(<VentanaDiaEvento data={{ evento: { asistenciaAbierta: false }, persistEvento: () => {}, obtenerFotosFiesta: () => Promise.resolve([]) }} onCerrar={() => {}} />);
  const diaDelEvento = cuenta();
  const acreditacion = document.body.textContent.includes("Acreditación · cerrada");
  vista.desmontar();

  await act(async () => {
    vista = montar(<ModalSesiones onCerrar={() => {}} leer={async () => ({ sesiones: SESIONES, error: null })} cerrar={vi.fn()} cerrarEsa={vi.fn()} />);
  });
  const sesiones = cuenta();
  vista.desmontar();
  return { plegable, diaDelEvento, acreditacion, sesiones };
}

it("3D: ningún círculo; los iconos, sueltos como siempre", async () => {
  const r = await circulos(null);
  expect(r).toEqual({ plegable: 0, diaDelEvento: 0, acreditacion: true, sesiones: 0 });
});

it("2D: el icono en su círculo en la cabecera plegable, en cada fila de Día del evento y en cada sesión", async () => {
  const r = await circulos({ piel: "2d" });
  expect(r.plegable).toBe(1);
  expect(r.diaDelEvento).toBeGreaterThanOrEqual(4);
  expect(r.acreditacion).toBe(true);
  expect(r.sesiones).toBe(SESIONES.length);
});
