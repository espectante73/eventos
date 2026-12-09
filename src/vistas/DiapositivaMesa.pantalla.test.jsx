// La diapositiva de la llamada a las mesas (DiapositivaMesa, v114), DIBUJADA.
// Aquí se comprueba qué dice; cómo se ve, en su captura. Nombres inventados.
import { describe, it, expect } from "vitest";
import { act } from "react";
import { montar } from "../pruebas/dibujar";
import { DiapositivaMesa } from "./DiapositivaMesa";

const familia = (clave, apellido, nombres, mesa = 9, otras = []) => ({ clave, apellido: `${apellido}:`, nombres, mesa, otras });

async function dibujar(d) {
  let vista;
  await act(async () => {
    vista = montar(<DiapositivaMesa d={d} />);
  });
  return vista;
}
const lineas = () => [...document.body.querySelectorAll("[data-familia-pantalla]")];

describe("la diapositiva de una mesa", () => {
  it("«MESA», su número en el círculo, la mesa con sus sillas y las familias, el apellido en negrita", async () => {
    const vista = await dibujar({
      numero: 9,
      cuenta: { aqui: 7, sitios: 9 },
      familias: [familia("r", "Rodríguez", "Ana, Luis y Pablo"), familia("p", "Pérez", "Eva y Juan", 9, [4])],
    });
    expect(document.body.textContent).toContain("MESA");
    expect(document.body.querySelector("[data-numero-mesa]").textContent).toBe("9");
    // Nueve sillas como las del Plano de Acomodación (v119.3) y la mesa.
    expect(document.body.querySelectorAll("[data-mesa-sillas] [data-silla]")).toHaveLength(9);
    expect(document.body.querySelectorAll("[data-mesa-sillas] circle")).toHaveLength(1);
    expect(document.body.querySelector("[data-mesa-sillas]").textContent).toBe("7/9");
    expect(lineas().map((l) => l.textContent)).toEqual(["Rodríguez: Ana, Luis y Pablo", "Pérez: Eva y Juan · también mesa 4"]);
    const [apellido, nombres] = lineas()[0].querySelectorAll("span span");
    expect(apellido.textContent).toBe("Rodríguez:");
    expect(apellido.style.fontWeight).toBe("700");
    expect(nombres.style.fontWeight).toBe("400");
    vista.desmontar();
  });

  it("la del EQUIPO: «se sientan al final» y la mesa de cada familia delante", async () => {
    const vista = await dibujar({ equipo: true, familias: [familia("c", "Cabrera", "Marta", 13), familia("g", "González", "Luis", 2)] });
    expect(document.body.textContent).toContain("EQUIPO");
    expect(document.body.textContent).toContain("se sientan al final");
    expect(document.body.querySelector("[data-numero-mesa]")).toBeNull();
    expect(lineas().map((l) => l.textContent)).toEqual(["13Cabrera: Marta", "2González: Luis"]);
    vista.desmontar();
  });
});
