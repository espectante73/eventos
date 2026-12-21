// «Apariencia» (v132.1), DIBUJADA: elegir una paleta, un color propio o el
// fondo guarda y recarga; la ventana vuelve abierta tras la recarga.
import { it, expect, vi, afterEach } from "vitest";
import { act } from "react";
import { montar } from "../pruebas/dibujar";
import { ModalApariencia, aplicarYRecargar, leerReabrirApariencia, quitarReabrirApariencia } from "./ModalApariencia";
import { CLAVE_APARIENCIA, APARIENCIA_DE_SIEMPRE } from "../lib/paletas";

afterEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

async function dibujar({ guardada, imagen = null, guardarImagen = vi.fn(async () => ({ aviso: "" })), seccionInicial } = {}) {
  if (guardada) localStorage.setItem(CLAVE_APARIENCIA, JSON.stringify(guardada));
  const aplicar = vi.fn(() => ({ aviso: "" }));
  let vista;
  await act(async () => {
    vista = montar(<ModalApariencia onCerrar={() => {}} aplicar={aplicar} leerImagen={async () => imagen} guardarImagen={guardarImagen} seccionInicial={seccionInicial} />);
  });
  return { vista, aplicar, guardarImagen };
}
const boton = (rotulo) => [...document.body.querySelectorAll("button")].find((b) => b.textContent.trim() === rotulo);
const tocar = (rotulo) => act(async () => boton(rotulo).dispatchEvent(new MouseEvent("click", { bubbles: true })));

it("abre en «Colores», con la de siempre marcada y sin «Volver a la de siempre»", async () => {
  const { vista } = await dibujar();
  expect(boton("Siempre").getAttribute("aria-pressed")).toBe("true");
  expect(boton("Salvia").getAttribute("aria-pressed")).toBe("false");
  expect(["Siempre", "Salvia", "Arena", "Niebla", "Lavanda", "Rosa"].every((n) => boton(n))).toBe(true);
  expect(boton("Volver a la de siempre")).toBeUndefined();
  vista.desmontar();
});

it("tocar una paleta la aplica, quitando los colores propios, y vuelve a «Colores»", async () => {
  const { vista, aplicar } = await dibujar({ guardada: { ...APARIENCIA_DE_SIEMPRE, principal: "#2C3F55", tipoFondo: "liso" } });
  await tocar("Arena");
  expect(aplicar).toHaveBeenCalledWith({ paleta: "arena", principal: null, fondo: null, tipoFondo: "liso", piel: "3d", menu: "oscuro" }, "colores");
  vista.desmontar();
});

it("un color propio se aplica al cerrar el selector, y dice si se ha tenido que oscurecer", async () => {
  const { vista, aplicar } = await dibujar({ guardada: { ...APARIENCIA_DE_SIEMPRE, paleta: "arena", principal: "#F5E663" }, seccionInicial: "personalizar" });
  expect(document.body.querySelector("[data-aviso-legible]").textContent).toContain("se ha oscurecido un poco");
  const campo = document.body.querySelector('input[aria-label="Color del fondo"]');
  campo.value = "#fffdf5";
  await act(async () => campo.dispatchEvent(new Event("change", { bubbles: true })));
  expect(aplicar).toHaveBeenCalledWith({ paleta: "arena", principal: "#F5E663", fondo: "#FFFDF5", tipoFondo: "papel", piel: "3d", menu: "oscuro" }, "personalizar");
  vista.desmontar();
});

// Las de noche (v133): su propio grupo, debajo de las de día.
it("«De día» y «De noche», cada grupo con sus paletas; tocar una de noche la aplica", async () => {
  const { vista, aplicar } = await dibujar();
  const grupo = (rotulo) => [...document.body.querySelector(`[data-grupo-paletas="${rotulo}"]`).querySelectorAll("button")].map((b) => b.textContent.trim());
  expect(grupo("De día")).toEqual(["Siempre", "Salvia", "Arena", "Niebla", "Lavanda", "Rosa"]);
  expect(grupo("De noche")).toEqual(["Dorada", "Azul", "Burdeos", "Bosque", "Grafito"]);
  await tocar("Azul");
  expect(aplicar).toHaveBeenCalledWith({ ...APARIENCIA_DE_SIEMPRE, paleta: "azul" }, "colores");
  vista.desmontar();
});

it("con una de noche, «Personalizar» dice que los colores propios son solo de día, sin selectores", async () => {
  const { vista } = await dibujar({ guardada: { ...APARIENCIA_DE_SIEMPRE, paleta: "bosque" }, seccionInicial: "personalizar" });
  expect(document.body.textContent).toContain("Bosque, de noche");
  expect(document.body.textContent).toContain("Solo de día");
  expect(document.body.querySelector("[data-aviso-legible]").textContent).toContain("solo con las de día");
  expect(document.body.querySelector('input[type="color"]')).toBe(null);
  vista.desmontar();
});

it("el fondo: papel, liso o una imagen; sin imagen guardada, «Tu imagen» la pide", async () => {
  const { vista, aplicar } = await dibujar({ seccionInicial: "fondo" });
  expect(boton("Papel").getAttribute("aria-pressed")).toBe("true");
  await tocar("Liso");
  expect(aplicar).toHaveBeenLastCalledWith({ ...APARIENCIA_DE_SIEMPRE, tipoFondo: "liso" }, "fondo");
  // Mientras recarga, todo queda quieto: un segundo toque no se cuela.
  expect(boton("Papel").disabled).toBe(true);
  vista.desmontar();

  const otra = await dibujar({ seccionInicial: "fondo" });
  const entrada = document.body.querySelector('input[type="file"]');
  const abrir = vi.spyOn(entrada, "click").mockImplementation(() => {});
  await tocar("Tu imagen");
  expect(abrir).toHaveBeenCalled();
  expect(otra.aplicar).not.toHaveBeenCalled();
  expect(boton("Elegir otra imagen")).toBeUndefined();
  otra.vista.desmontar();
});

it("al elegir una foto la guarda y pone el fondo con imagen; si no puede, lo dice", async () => {
  const guardarImagen = vi.fn(async () => ({ aviso: "No se ha podido guardar la imagen. Prueba con otra foto (JPG o PNG)." }));
  const { vista, aplicar } = await dibujar({ seccionInicial: "fondo", guardarImagen });
  const entrada = document.body.querySelector('input[type="file"]');
  const foto = new File(["x"], "playa.jpg", { type: "image/jpeg" });
  Object.defineProperty(entrada, "files", { value: [foto], configurable: true });
  await act(async () => entrada.dispatchEvent(new Event("change", { bubbles: true })));
  expect(guardarImagen).toHaveBeenCalledWith(foto);
  expect(aplicar).not.toHaveBeenCalled();
  expect(document.body.textContent).toContain("Prueba con otra foto");
  vista.desmontar();

  const bien = await dibujar({ seccionInicial: "fondo" });
  const otra = document.body.querySelector('input[type="file"]');
  Object.defineProperty(otra, "files", { value: [foto], configurable: true });
  await act(async () => otra.dispatchEvent(new Event("change", { bubbles: true })));
  expect(bien.aplicar).toHaveBeenCalledWith({ ...APARIENCIA_DE_SIEMPRE, tipoFondo: "imagen" }, "fondo");
  bien.vista.desmontar();
});

it("con algo elegido, «Volver a la de siempre» lo deja todo como al principio", async () => {
  const { vista, aplicar } = await dibujar({ guardada: { paleta: "rosa", principal: null, fondo: null, tipoFondo: "imagen" } });
  await tocar("Volver a la de siempre");
  expect(aplicar).toHaveBeenCalledWith({ ...APARIENCIA_DE_SIEMPRE }, "colores");
  vista.desmontar();

  // También con solo la piel 2D: vuelve a la 3D.
  const plana = await dibujar({ guardada: { ...APARIENCIA_DE_SIEMPRE, piel: "2d" } });
  await tocar("Volver a la de siempre");
  expect(plana.aplicar).toHaveBeenCalledWith({ ...APARIENCIA_DE_SIEMPRE }, "colores");
  plana.vista.desmontar();
});

it("la piel: 3D o 2D, cada una con su muestra; la elegida no recarga otra vez", async () => {
  const { vista, aplicar } = await dibujar({ seccionInicial: "piel" });
  // El rótulo va detrás de la muestra, que lleva escrito «Guardar» y «Cancelar».
  const piel = (rotulo) => [...document.body.querySelectorAll("button")].find((b) => b.textContent === `GuardarCancelar${rotulo}`);
  const tocarPiel = (rotulo) => act(async () => piel(rotulo).dispatchEvent(new MouseEvent("click", { bubbles: true })));
  expect(piel("3D, con relieve").getAttribute("aria-pressed")).toBe("true");
  expect(piel("2D, plana").getAttribute("aria-pressed")).toBe("false");
  await tocarPiel("3D, con relieve");
  expect(aplicar).not.toHaveBeenCalled();
  // En la 3D no hay menú que elegir: el suyo es siempre el de relieve.
  expect(document.body.textContent).not.toContain("Menú claro");
  await tocarPiel("2D, plana");
  expect(aplicar).toHaveBeenCalledWith({ ...APARIENCIA_DE_SIEMPRE, piel: "2d" }, "piel");
  vista.desmontar();
});

it("con la 2D, el menú oscuro o claro; el elegido no recarga otra vez", async () => {
  const { vista, aplicar } = await dibujar({ guardada: { ...APARIENCIA_DE_SIEMPRE, piel: "2d" }, seccionInicial: "piel" });
  const menu = (rotulo) => [...document.body.querySelectorAll("button")].find((b) => b.textContent === `Inicio${rotulo}`);
  expect(menu("Menú oscuro").getAttribute("aria-pressed")).toBe("true");
  await act(async () => menu("Menú oscuro").dispatchEvent(new MouseEvent("click", { bubbles: true })));
  expect(aplicar).not.toHaveBeenCalled();
  await act(async () => menu("Menú claro").dispatchEvent(new MouseEvent("click", { bubbles: true })));
  expect(aplicar).toHaveBeenCalledWith({ ...APARIENCIA_DE_SIEMPRE, piel: "2d", menu: "claro" }, "piel");
  vista.desmontar();
});

it("aplicar guarda, deja dicho qué apartado reabrir y recarga", () => {
  const recargar = vi.fn();
  const r = aplicarYRecargar({ ...APARIENCIA_DE_SIEMPRE, paleta: "niebla" }, "colores", { recargar });
  expect(r.aviso).toBe("");
  expect(JSON.parse(localStorage.getItem(CLAVE_APARIENCIA)).paleta).toBe("niebla");
  expect(recargar).toHaveBeenCalled();
  expect(leerReabrirApariencia()).toBe("colores");
  quitarReabrirApariencia();
  expect(leerReabrirApariencia()).toBe(null);
});

it("si el dispositivo no deja guardar, lo dice y no recarga", () => {
  const recargar = vi.fn();
  const almacen = { setItem: () => { throw new Error("lleno"); } };
  const r = aplicarYRecargar(APARIENCIA_DE_SIEMPRE, "colores", { almacen, recargar });
  expect(r.aviso).toContain("modo privado");
  expect(recargar).not.toHaveBeenCalled();
});
