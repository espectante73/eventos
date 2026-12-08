// El marcador de llegadas (v69.2): los que ya están y los que faltan. Desde
// v115, el de la tele (MarcadorEntrada), sin ninguna referencia a los pagos
// (él); y desde v115.1, sin selector: sigue lo elegido en el mando.
import { it, expect, afterEach } from "vitest";
import { act } from "react";
import { montar } from "../../pruebas/dibujar";
import { VentanaMarcador } from "./VentanaMarcador";

afterEach(() => localStorage.clear());

it("ya están y faltan, sin nada de pagos ni selector; sigue el estilo que guarda el mando", () => {
  const invitados = [
    { id: "1", apellido: "Ruiz", nombre: "Ana", confirmado: true, pagado: true, presente: true },
    { id: "2", apellido: "Ruiz", nombre: "Luis", confirmado: true, pagado: true },
    { id: "3", apellido: "Mesa", nombre: "Eva", confirmado: true, pagado: true },
    { id: "4", apellido: "Gil", nombre: "Raúl", confirmado: true, pagado: false },
  ];
  localStorage.setItem("marcador-estilo", "borde");
  const vista = montar(<VentanaMarcador data={{ invitados, evento: {} }} onCerrar={() => {}} />);
  const numero = (etiqueta) => document.body.querySelector(`[data-marcador="${etiqueta}"]`).textContent;
  expect(numero("Ya están")).toBe("1");
  expect(numero("Faltan")).toBe("2");
  expect(document.body.textContent).not.toMatch(/pagad/i);
  expect(document.body.textContent).not.toContain("Cambiar");
  const estilo = () => document.body.querySelector("[data-marcador-entrada]").dataset.marcadorEntrada;
  expect(estilo()).toBe("borde");
  // El mando, en otra ventana del mismo ordenador, elige con relleno.
  act(() => {
    localStorage.setItem("marcador-estilo", "relleno");
    window.dispatchEvent(new StorageEvent("storage", { key: "marcador-estilo" }));
  });
  expect(estilo()).toBe("relleno");
  vista.desmontar();
});
