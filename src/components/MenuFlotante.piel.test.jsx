// Las filas del menú según la piel de Apariencia (v132.3): en la 3D, el icono
// suelto de siempre; en la 2D, en un círculo, y con el menú claro, la fila
// blanca, salvo las de peligro, que guardan su color. La piel se lee al
// cargarse theme.js: cada caso vuelve a cargar los archivos con la suya.
import { it, expect, vi, afterEach } from "vitest";
import { Settings, Trash2 } from "lucide-react";
import { montar } from "../pruebas/dibujar";

afterEach(() => {
  localStorage.clear();
  vi.resetModules();
});

async function abrirMenu(apariencia) {
  if (apariencia) localStorage.setItem("apariencia", JSON.stringify(apariencia));
  vi.resetModules();
  const { MenuFlotante } = await import("./MenuFlotante");
  const { C } = await import("../theme");
  const opciones = [
    { id: "ajustes", etiqueta: "Ajustes", icono: Settings, onClick: () => {} },
    { id: "borrar", etiqueta: "Borrado", icono: Trash2, fondo: C.peligro, color: C.paper, onClick: () => {} },
  ];
  const vista = montar(
    <MenuFlotante
      opciones={opciones}
      render={({ ref, toggle }) => (
        <button ref={ref} onClick={toggle}>
          Menú
        </button>
      )}
    />
  );
  vista.pulsar(document.body.querySelector("button"));
  const fila = (rotulo) => [...document.body.querySelectorAll("button")].find((b) => b.textContent === rotulo);
  return { vista, C, fila };
}

it("3D: el icono suelto, sin círculo", async () => {
  const { vista, fila } = await abrirMenu(null);
  expect(fila("Ajustes").querySelector("[data-icono-fila]")).toBeNull();
  vista.desmontar();
});

it("2D, menú oscuro: el icono en un círculo, la fila sin fondo blanco", async () => {
  const { vista, fila } = await abrirMenu({ piel: "2d" });
  expect(fila("Ajustes").querySelector("[data-icono-fila]")).not.toBeNull();
  expect(fila("Ajustes").style.background).toBe("");
  vista.desmontar();
});

it("2D, menú claro: fila blanca con la letra del principal; la de peligro, con su color", async () => {
  const { vista, C, fila } = await abrirMenu({ piel: "2d", menu: "claro" });
  const blanca = document.createElement("i");
  blanca.style.background = C.blanco;
  const verde = document.createElement("i");
  verde.style.color = C.ink;
  expect(fila("Ajustes").style.background).toBe(blanca.style.background);
  expect(fila("Ajustes").style.color).toBe(verde.style.color);
  const roja = document.createElement("i");
  roja.style.background = C.peligro;
  expect(fila("Borrado").style.background).toBe(roja.style.background);
  vista.desmontar();
});

it("el menú claro solo cuenta en la 2D", async () => {
  const { vista, fila } = await abrirMenu({ piel: "3d", menu: "claro" });
  expect(fila("Ajustes").style.background).toBe("");
  expect(fila("Ajustes").querySelector("[data-icono-fila]")).toBeNull();
  vista.desmontar();
});
