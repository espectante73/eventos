// «Emails enviados» (v110.4, él: «necesito 3 colores y poder filtrar»).
import { it, expect } from "vitest";
import { montar } from "../../pruebas/dibujar";
import { HistorialEmails } from "./HistorialEmails";
import { COLOR_GRUPO } from "../../components/MarcaEntrega";

const aviso = (id, tipo, entrega, exito = true) => ({ id, tipo, entrega, exito, destinatario: `${id}@correo.es`, asunto: "Asunto", creadoEn: "2026-12-03T10:00:00Z" });
const AVISOS = [
  aviso("a", "invitacion", "delivered"),
  aviso("b", "invitacion", "opened"),
  aviso("c", "invitacion", "bounced"),
  aviso("d", "invitacion", null),
  aviso("e", "datos", "delivered"),
  aviso("f", "datos", null, false),
];

function abrir(props = {}) {
  const vista = montar(<HistorialEmails avisosEnviados={AVISOS} listos consultaEntregas={null} {...props} />);
  vista.pulsar([...vista.contenedor.querySelectorAll("button")].find((b) => b.textContent.includes("Emails enviados")));
  const cifra = (g) => vista.contenedor.querySelector(`[data-filtro-entrega="${g}"]`);
  const filas = () => [...vista.contenedor.querySelectorAll("[data-entrega]")].map((m) => m.dataset.entrega);
  return { vista, cifra, filas };
}

it("tres cifras con su color: verde llegó, dorado sin saber, rojo no llegó", () => {
  const { vista, cifra } = abrir();
  expect(cifra("llego").textContent).toBe("3");
  expect(cifra("sinSaber").textContent).toBe("1");
  expect(cifra("noLlego").textContent).toBe("2");
  expect(cifra("noLlego").style.color).toBe(hexARgb(COLOR_GRUPO.noLlego));
  // Y la marca de cada fila, del color de su grupo.
  const marca = vista.contenedor.querySelector('[data-entrega="reboto"]');
  expect(marca.style.color).toBe(hexARgb(COLOR_GRUPO.noLlego));
  vista.desmontar();
});

it("tocar una cifra deja solo esos; otra vez, todos", () => {
  const { vista, cifra, filas } = abrir();
  expect(filas()).toHaveLength(6);
  vista.pulsar(cifra("noLlego"));
  expect(cifra("noLlego").getAttribute("aria-pressed")).toBe("true");
  expect(filas().sort()).toEqual(["reboto", "rechazado"]);
  vista.pulsar(cifra("noLlego"));
  expect(filas()).toHaveLength(6);
  vista.desmontar();
});

it("se combina con el tipo, y las cifras cuentan lo de ese tipo", () => {
  const { vista, cifra, filas } = abrir();
  vista.elegir(vista.contenedor.querySelector('select[aria-label="Tipo de email"]'), "invitacion");
  expect(cifra("noLlego").textContent).toBe("1");
  expect(cifra("llego").textContent).toBe("2");
  vista.pulsar(cifra("noLlego"));
  expect(filas()).toEqual(["reboto"]);
  vista.pulsar(cifra("sinSaber"));
  expect(filas()).toEqual(["enCamino"]);
  vista.desmontar();
});

it("con la llave que solo deja enviar, lo dice", () => {
  const { vista } = abrir({ consultaEntregas: "llave" });
  expect(vista.contenedor.textContent).toContain("«Full access»");
  vista.desmontar();
});

function hexARgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
}
