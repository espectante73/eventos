// Arrastrar paneles (v117, él: «el mover paneles no es fluido… tropieza
// mucho»). El navegador de pruebas no mide nada: aquí cada panel dice dónde
// está según su puesto (100 de alto, 10 de hueco), como en una columna real.
import { describe, it, expect, afterEach } from "vitest";
import { act, useState } from "react";
import { montar } from "../pruebas/dibujar";
import { posicionDestino, useOrdenArrastrable } from "./useOrdenArrastrable";

const caja = (left, top, width = 100, height = 100) => ({ left, top, width, height });

describe("posicionDestino", () => {
  it("en columna: cuenta los que tienen su mitad por encima del centro", () => {
    const otros = [caja(0, 0), caja(0, 110), caja(0, 220)];
    expect(posicionDestino({ x: 50, y: 40 }, otros)).toBe(0);
    expect(posicionDestino({ x: 50, y: 60 }, otros)).toBe(1);
    expect(posicionDestino({ x: 50, y: 300 }, otros)).toBe(3);
  });

  // Sin temblores: uno alto sobre uno bajo. Tras cambiarse, para volver
  // hace falta subir mucho más de lo que se bajó.
  it("en columna, uno alto que pasa a uno bajo no vuelve a saltar", () => {
    // El alto (200) arriba; el bajo (50) debajo, en 210.
    const bajo = caja(0, 210, 100, 50);
    // Su centro pasa la mitad del bajo (235): se cambian.
    expect(posicionDestino({ x: 50, y: 236 }, [bajo])).toBe(1);
    // Ya cambiados, el bajo está arriba (0-50): ese mismo centro sigue después.
    expect(posicionDestino({ x: 50, y: 236 }, [caja(0, 0, 100, 50)])).toBe(1);
  });

  it("en fila: lo de filas de arriba y, en la suya, lo que queda a la izquierda", () => {
    const otros = [caja(0, 0), caja(110, 0), caja(0, 110)];
    expect(posicionDestino({ x: 40, y: 50 }, otros, true)).toBe(0);
    expect(posicionDestino({ x: 60, y: 50 }, otros, true)).toBe(1);
    expect(posicionDestino({ x: 170, y: 50 }, otros, true)).toBe(2);
    // Debajo de la primera fila y a la derecha del de la segunda.
    expect(posicionDestino({ x: 60, y: 160 }, otros, true)).toBe(3);
  });
});

function Lista({ inicial, alCambiar }) {
  const [orden, setOrden] = useState(inicial);
  const mover = useOrdenArrastrable({
    alCambiar: (nuevo) => {
      alCambiar(nuevo);
      setOrden(nuevo);
    },
  });
  return (
    <div>
      {orden.map((clave) => (
        <div
          key={clave}
          data-panel={clave}
          data-cogido={mover.arrastrando === clave}
          ref={(el) => {
            mover.nodo(clave)(el);
            // Dónde está: según su puesto entre los hermanos.
            if (el) el.getBoundingClientRect = () => {
              const i = [...el.parentNode.children].indexOf(el);
              return { left: 0, top: i * 110, width: 300, height: 100, right: 300, bottom: i * 110 + 100 };
            };
          }}
        >
          <span data-asa={clave} {...mover.asa(clave)}>
            {clave}
            <button data-flecha={clave}>↓</button>
          </span>
        </div>
      ))}
    </div>
  );
}

const puntero = (tipo, el, x, y) =>
  act(async () => (el || window).dispatchEvent(new MouseEvent(tipo, { bubbles: true, clientX: x, clientY: y, button: 0 })));

describe("useOrdenArrastrable", () => {
  let vista;
  afterEach(() => vista?.desmontar());

  it("el panel cogido por su barra pasa delante del siguiente al bajar y se suelta", async () => {
    const cambios = [];
    vista = montar(<Lista inicial={["a", "b", "c"]} alCambiar={(o) => cambios.push(o.join(""))} />);
    const a = () => document.querySelector('[data-panel="a"]');
    await puntero("pointerdown", document.querySelector('[data-asa="a"]'), 10, 10);
    expect(a().dataset.cogido).toBe("true");
    // Bajado 150: su centro (200) pasa la mitad de «b» (160), no la de «c» (270).
    await puntero("pointermove", null, 10, 160);
    expect(cambios).toEqual(["bac"]);
    expect([...document.querySelectorAll("[data-panel]")].map((el) => el.dataset.panel)).toEqual(["b", "a", "c"]);
    // Sigue al puntero desde su sitio nuevo (110): 160 − 10 − 110 = 40.
    expect(a().style.transform).toBe("translate3d(0px, 40px, 0)");
    await puntero("pointerup", null, 10, 160);
    expect(a().dataset.cogido).toBe("false");
    expect(a().style.transform).toBe("");
    // Suelto, moverse ya no hace nada.
    await puntero("pointermove", null, 10, 400);
    expect(cambios).toEqual(["bac"]);
  });

  it("los botones de la barra no arrastran", async () => {
    const cambios = [];
    vista = montar(<Lista inicial={["a", "b"]} alCambiar={(o) => cambios.push(o)} />);
    await puntero("pointerdown", document.querySelector('[data-flecha="a"]'), 10, 10);
    await puntero("pointermove", null, 10, 300);
    expect(cambios).toEqual([]);
    expect(document.querySelector('[data-panel="a"]').dataset.cogido).toBe("false");
  });
});
