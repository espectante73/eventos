// La Acreditación se encuentra por su nombre (la Programación pone en ella
// el marcador si aún no se ha elegido otra cosa).
import { describe, it, expect } from "vitest";
import { pasoAcreditacion } from "./tiempoRealEnPantalla";
import { idsDePasos } from "./horasCronograma";

describe("pasoAcreditacion", () => {
  it("encuentra la Acreditación por su nombre, con o sin tilde", () => {
    const bloques = [{ texto: "Acreditación" }, { texto: "Cóctel" }];
    expect(pasoAcreditacion(bloques)).toBe(idsDePasos(bloques)[0]);
    expect(pasoAcreditacion([{ texto: "acreditacion" }])).toBe(idsDePasos([{ texto: "acreditacion" }])[0]);
    expect(pasoAcreditacion([{ texto: "Llegada" }])).toBeNull();
  });
});
