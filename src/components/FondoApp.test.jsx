// El fondo de la app (v132.1): papel con renglones (el de siempre), liso, o
// una foto detrás con un velo del color del fondo.
import { it, expect } from "vitest";
import { act } from "react";
import { montar } from "../pruebas/dibujar";
import { C } from "../theme";
import { estiloFondo, CapaImagenFondo, RENGLONES } from "./FondoApp";

it("papel = el de siempre; liso = sin renglones; con imagen, la pantalla deja ver la foto", () => {
  expect(estiloFondo("papel")).toEqual({ background: C.paper, backgroundImage: RENGLONES });
  expect(estiloFondo("liso")).toEqual({ background: C.paper });
  expect(estiloFondo("imagen")).toEqual({ background: "transparent" });
});

it("la capa de la foto va fija, detrás de todo y sin estorbar a los toques; sin foto, el color del fondo", async () => {
  let vista;
  await act(async () => {
    vista = montar(<CapaImagenFondo leer={async () => null} />);
  });
  const capa = document.body.querySelector("[data-fondo-imagen]");
  expect(capa.style.position).toBe("fixed");
  expect(capa.style.zIndex).toBe("-1");
  expect(capa.style.pointerEvents).toBe("none");
  expect(capa.style.background).not.toContain("url(");
  vista.desmontar();
});
