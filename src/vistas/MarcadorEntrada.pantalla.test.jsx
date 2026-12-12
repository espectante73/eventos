// El marcador de la entrada (MarcadorEntrada, v115), DIBUJADO. Aquí se
// comprueba qué dice; cómo se ve, en su captura. Nombres inventados.
import { it, expect } from "vitest";
import { montar } from "../pruebas/dibujar";
import { MarcadorEntrada } from "./MarcadorEntrada";

const inv = (id, nombre, apellido, grupoFamiliar, extra = {}) => ({ id, nombre, apellido, grupoFamiliar, confirmado: true, pagado: true, ...extra });
const invitados = [
  inv("a1", "Eva", "Acosta", "Acosta01", { presente: true }),
  inv("r1", "Ana", "Rodríguez", "Rodriguez01", { presente: true }),
  inv("r2", "Luis", "Rodríguez", "Rodriguez01"),
  inv("m1", "Rosa", "Martín", "Martin01"),
  inv("s1", "Sara", "Suárez", "Suarez01", { pagado: false }),
];
const pastillas = () => [...document.body.querySelectorAll("[data-familia-marcador]")];
const numero = (etiqueta) => document.body.querySelector(`[data-marcador="${etiqueta}"]`).textContent;

it("los dos números en su recuadro y una pastilla por familia, marcada al llegar; nada de pagos", () => {
  const vista = montar(<MarcadorEntrada invitados={invitados} evento={{}} estilo="relleno" />);
  expect(numero("Ya están")).toBe("2");
  expect(numero("Faltan")).toBe("2");
  expect(pastillas().map((p) => [p.dataset.familiaMarcador, p.dataset.pastillaLlegada, p.querySelector("[data-capa-pastilla]").textContent])).toEqual([
    ["Acosta, Eva", "dentro", "Acosta, Eva1"],
    ["Martín, Rosa", "fuera", "Martín, Rosa1"],
    ["Rodríguez, Ana", "aMedias", "Rodríguez, Ana1/2"],
  ]);
  // Se rellena de verde según llega (v122.3): a medias se ve desde lejos.
  expect(pastillas().map((p) => p.querySelector("[data-relleno-llegada]").dataset.rellenoLlegada)).toEqual(["100", "0", "50"]);
  expect(pastillas()[2].querySelector("[data-relleno-llegada]").style.clipPath).toBe("inset(0 50% 0 0)");
  expect(document.body.textContent).not.toMatch(/pagad/i);
  expect(document.body.querySelector("[data-marcador-entrada]").dataset.marcadorEntrada).toBe("relleno");
  vista.desmontar();
});

it("sin relleno, el otro estilo", () => {
  const vista = montar(<MarcadorEntrada invitados={invitados} evento={{}} estilo="borde" />);
  expect(document.body.querySelector("[data-marcador-entrada]").dataset.marcadorEntrada).toBe("borde");
  vista.desmontar();
});
