// Los saltos de línea de las plantillas con HTML (v109.4).
import { describe, it, expect } from "vitest";
import { conSaltosDeLinea } from "./textoEnriquecido";

describe("cada Intro, un salto de línea", () => {
  it("un Intro es un <br>; dos, una línea en blanco", () => {
    expect(conSaltosDeLinea("Hola,\nAquí tienes tu invitación.")).toBe("Hola,<br>\nAquí tienes tu invitación.");
    expect(conSaltosDeLinea("Hola,\n\nAquí tienes")).toBe("Hola,<br>\n<br>\nAquí tienes");
    expect(conSaltosDeLinea("Hola,\r\nAdiós")).toBe("Hola,<br>\nAdiós");
  });

  it("lo que ya salta no se dobla: <br> a mano, párrafos", () => {
    expect(conSaltosDeLinea("Hola,<br>\nAdiós")).toBe("Hola,<br>\nAdiós");
    expect(conSaltosDeLinea("Hola,<br/> \nAdiós")).toBe("Hola,<br/> \nAdiós");
    expect(conSaltosDeLinea("<p>Uno</p>\n<p>Dos</p>")).toBe("<p>Uno</p>\n<p>Dos</p>");
  });

  it("sin Intro, igual que estaba (la de por defecto); los del final, fuera", () => {
    const porDefecto = "Hola,<br><br>Aquí tienes tu invitación. ¡Les esperamos con muchas ganas!";
    expect(conSaltosDeLinea(porDefecto)).toBe(porDefecto);
    expect(conSaltosDeLinea("Hola\n\n")).toBe("Hola");
    expect(conSaltosDeLinea("")).toBe("");
    expect(conSaltosDeLinea(null)).toBe("");
  });

  it("la negrita no salta sola; las mayúsculas dan igual; una etiqueta que solo empieza igual no cuenta", () => {
    expect(conSaltosDeLinea("<b>Hola</b>\nAdiós")).toBe("<b>Hola</b><br>\nAdiós");
    expect(conSaltosDeLinea("<BR>\nx")).toBe("<BR>\nx");
    expect(conSaltosDeLinea("<brillo>\nx")).toBe("<brillo><br>\nx");
  });
});
