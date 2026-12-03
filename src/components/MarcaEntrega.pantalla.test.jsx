// ¿Llegó el email? (v110): la marca de «Emails enviados», como en WhatsApp.
import { it, expect } from "vitest";
import { montar } from "../pruebas/dibujar";
import { MarcaEntrega } from "./MarcaEntrega";

it("cada estado, su marca y su texto al tocarla", () => {
  const casos = [
    [{ entrega: "delivered", exito: true }, "llego", "Llegó"],
    [{ entrega: "bounced", exito: true }, "reboto", "Rebotó"],
    [{ entrega: "delivery_delayed", exito: true }, "retrasado", "Retrasado"],
    [{ exito: true }, "enCamino", "Salió"],
    [{ exito: false }, "rechazado", "No salió"],
    [{}, "sinConfirmar", "Todavía sin confirmar"],
  ];
  for (const [aviso, estado, texto] of casos) {
    const vista = montar(<MarcaEntrega aviso={aviso} />);
    const marca = vista.contenedor.querySelector("[data-entrega]");
    expect(marca.dataset.entrega).toBe(estado);
    expect(marca.title.startsWith(texto)).toBe(true);
    vista.desmontar();
  }
});
