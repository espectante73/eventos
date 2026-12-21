import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { createElement } from "react";
import { montar } from "../pruebas/dibujar";
import { estilosBoton, EnlaceTexto } from "./Boton";
import { C, DEDO, RADIOS } from "../theme";

// La pieza existe para que no vuelva a haber 12 tamaños distintos: estas
// pruebas fijan que cada variante y cada tamaño tengan un único aspecto.
describe("estilosBoton", () => {
  it("el principal va lleno y el secundario solo con contorno", () => {
    expect(estilosBoton("principal").background).toBe("#1F3A2E");
    expect(estilosBoton("secundario").background).toBe("transparent");
    expect(estilosBoton("secundario").border).toContain("#1F3A2E");
  });

  it("el peligro es rojo y con letra blanca, en cualquier fondo", () => {
    expect(estilosBoton("peligro").background).toBe(C.wax);
    expect(estilosBoton("peligro", "pequeno", true).color).toBe(C.blanco);
  });

  it("sobre fondo oscuro cambia para que se vea", () => {
    expect(estilosBoton("principal", "normal", true).background).toBe("#D9B778");
    expect(estilosBoton("secundario", "normal", true).color).toBe("#D9B778");
  });

  it("solo hay dos tamaños, y el pequeño es más bajo", () => {
    expect(estilosBoton("principal", "normal").minHeight).toBe(36);
    expect(estilosBoton("principal", "pequeno").minHeight).toBe(28);
  });

  // La piel 2D (Apariencia, v132.2): plana, el acento solo en el principal.
  it("en la piel 2D: principal del acento con letra blanca, secundario relleno suave, del alto del dedo", () => {
    const principal = estilosBoton("principal", "normal", false, "2d");
    expect(principal).toMatchObject({ background: C.accion, color: C.blanco, minHeight: DEDO, borderRadius: RADIOS["2d"].caja });
    const secundario = estilosBoton("secundario", "normal", false, "2d");
    expect(secundario).toMatchObject({ background: C.suave, color: C.ink });
    expect(secundario.border).toContain("transparent");
    // Los pequeños van en filas de tabla: no crecen.
    expect(estilosBoton("principal", "pequeno", false, "2d").minHeight).toBe(28);
    // Y la 3D, como siempre.
    expect(estilosBoton("principal", "normal", false, "3d")).toEqual(estilosBoton("principal"));
  });

  it("una variante desconocida no rompe: cae en secundario", () => {
    expect(estilosBoton("inventada").background).toBe(estilosBoton("secundario").background);
  });
});

// El link de texto: la norma 4, que separa acciones de links.
// Una ACCIÓN sobre los datos lleva relieve; un LINK que te lleva a otro
// sitio (otra pantalla del login, otra web) va subrayado.
describe("EnlaceTexto", () => {
  let vista, contenedor;
  beforeEach(() => {
    vista = montar(createElement("span"));
    contenedor = vista.contenedor;
  });
  afterEach(() => vista.desmontar());
  const pintar = (props, texto) => vista.pintar(createElement(EnlaceTexto, props, texto));

  it("sin href es un botón: en el login no se va a ninguna parte", () => {
    pintar({ onClick: () => {} }, "He olvidado mi contraseña");
    const el = contenedor.firstChild;
    expect(el.tagName).toBe("BUTTON");
    expect(el.style.textDecoration).toBe("underline");
  });

  it("con href sale de la app, y siempre en pestaña nueva", () => {
    pintar({ href: "https://ejemplo.com" }, "ver el proyecto");
    const el = contenedor.firstChild;
    expect(el.tagName).toBe("A");
    expect(el.target).toBe("_blank");
    // Sin esto, la web de destino puede manipular la pestaña de origen.
    expect(el.rel).toContain("noreferrer");
  });

  it("nunca lleva relieve: eso es de los botones", () => {
    pintar({ onClick: () => {} }, "Crear cuenta");
    expect(contenedor.firstChild.className).not.toContain("boton-3d");
  });

  it("dentro de una frase hereda la letra, para no verse como un trozo suelto", () => {
    pintar({ href: "https://ejemplo.com", enLinea: true }, "ver el proyecto en GitHub");
    const el = contenedor.firstChild;
    expect(el.style.display).toBe("inline");
    expect(el.style.fontSize).toBe("inherit");
    // Aun siendo texto corrido, el dedo necesita dónde acertar.
    expect(el.style.paddingTop).toBe("8px");
  });
});
