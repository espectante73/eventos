// El marcador de llegadas (v69.2): los que ya están y los que faltan. Desde
// v115, el de la tele (MarcadorEntrada) con «Con relleno / Sin relleno»
// arriba, y sin ninguna referencia a los pagos (él).
import { it, expect, afterEach } from "vitest";
import { montar } from "../../pruebas/dibujar";
import { VentanaMarcador } from "./VentanaMarcador";

afterEach(() => localStorage.clear());

it("ya están y faltan, sin decir nada de pagos; «Cambiar» pasa a sin relleno y lo recuerda", () => {
  const invitados = [
    { id: "1", apellido: "Ruiz", nombre: "Ana", confirmado: true, pagado: true, presente: true },
    { id: "2", apellido: "Ruiz", nombre: "Luis", confirmado: true, pagado: true },
    { id: "3", apellido: "Mesa", nombre: "Eva", confirmado: true, pagado: true },
    { id: "4", apellido: "Gil", nombre: "Raúl", confirmado: true, pagado: false },
  ];
  const vista = montar(<VentanaMarcador data={{ invitados, evento: {} }} onCerrar={() => {}} />);
  const numero = (etiqueta) => document.body.querySelector(`[data-marcador="${etiqueta}"]`).textContent;
  expect(numero("Ya están")).toBe("1");
  expect(numero("Faltan")).toBe("2");
  expect(document.body.textContent).not.toMatch(/pagad/i);
  const estilo = () => document.body.querySelector("[data-marcador-entrada]").dataset.marcadorEntrada;
  expect(estilo()).toBe("relleno");
  vista.pulsar(document.body.querySelector("[data-franja-marcador]"));
  expect(estilo()).toBe("borde");
  expect(localStorage.getItem("marcador-estilo")).toBe("borde");
  vista.desmontar();
});
