// «Imprimir» de Acomodación (v109.2, él): las tarjetas QR, las de
// acomodación y los sobres, que vivían en «Día del evento». Las pruebas de
// las tarjetas QR vienen de allí (v92.9-99.3).
import { it, expect } from "vitest";
import { act } from "react";
import { montar } from "../../pruebas/dibujar";
import { usePreguntaSeguridad } from "../../components/PreguntaSeguridad";
import { ImprimirAcomodacion, TITULO_IMPRIMIR_BLOQUEADO } from "./ImprimirAcomodacion";

function Con({ data }) {
  const { preguntar, ventanaPregunta } = usePreguntaSeguridad();
  return (
    <>
      <ImprimirAcomodacion data={data} preguntar={preguntar} rotulo="Imprimir" />
      {ventanaPregunta}
    </>
  );
}
const boton = (t) => [...document.body.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const imprimir = () => document.body.querySelector("[data-imprimir]");
const TOKEN = "0f8fad5b-d9cb-469f-a165-70867728950e";

it("apagado hasta «Acomodación terminada», y dice por qué", () => {
  const vista = montar(<Con data={{ evento: { acomodacionTerminada: false } }} />);
  expect(imprimir().disabled).toBe(true);
  expect(imprimir().title).toBe(TITULO_IMPRIMIR_BLOQUEADO);
  vista.desmontar();
});

it("con la acomodación terminada, el desplegable con las tres", () => {
  const vista = montar(<Con data={{ evento: { acomodacionTerminada: true }, invitados: [] }} />);
  expect(imprimir().disabled).toBe(false);
  vista.pulsar(imprimir());
  for (const t of ["QR", "Acomodación", "Matrimonios"]) expect(boton(t)).toBeTruthy();
  expect(document.body.textContent).toContain("Tarjetas");
  expect(document.body.textContent).toContain("Sobres");
  vista.desmontar();
});

// v92.9 (él): una tarjeta QR por mesa, con su número. Sin mesas, lo dice.
it("las tarjetas QR: sin ninguna mesa, avisa de crearlas", async () => {
  const pedidos = [];
  const data = {
    evento: { urlPublica: "https://nexuspoint.rsvp", acomodacionTerminada: true },
    tokenTablon: TOKEN,
    obtenerQrMesas: async () => {
      pedidos.push(1);
      return [];
    },
  };
  const vista = montar(<Con data={data} />);
  vista.pulsar(imprimir());
  await act(async () => boton("QR").click());
  expect(pedidos).toHaveLength(1);
  expect(document.body.textContent).toContain("No hay ninguna mesa: créalas primero.");
  expect(document.body.querySelector("[data-botones-qr]")).toBeNull();
  vista.desmontar();
});

// v99.3 (él): «primero ver, después descargar».
it("las tarjetas QR: con mesas, abre la vista previa con una tarjeta por mesa", async () => {
  const data = {
    evento: { urlPublica: "https://nexuspoint.rsvp", acomodacionTerminada: true, nombre: "Las Bodas de todos." },
    tokenTablon: TOKEN,
    obtenerQrMesas: async () => [
      { numero: 2, codigo: "bbbbbbbbbbbb" },
      { numero: 1, codigo: "aaaaaaaaaaaa" },
      { numero: 3, codigo: "cccccccccccc" },
    ],
  };
  const vista = montar(<Con data={data} />);
  vista.pulsar(imprimir());
  await act(async () => boton("QR").click());
  // v101.7: «Descargar», en dos, PDF y PNG.
  expect(document.body.querySelector('[data-botones-qr] [data-descargar="pdf"]').textContent).toBe("PDF");
  expect(document.body.querySelector("[data-resumen-qr]").textContent).toBe("3 tarjetas, una por mesa, en 2 folios A4: 2 por folio.");
  vista.desmontar();
});
