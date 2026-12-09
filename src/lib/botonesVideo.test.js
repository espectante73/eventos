import { describe, it, expect } from "vitest";
import {
  BOTONES_DE_FABRICA,
  botonesVideo,
  videosDe,
  tituloBoton,
  sePuedeQuitarBoton,
  faltaSqlBotonesVideo,
  renombrarBoton,
  moverBoton,
  ordenarBotones,
  anadirBotonVideo,
  quitarBoton,
} from "./botonesVideo";

const claves = (lista) => lista.map((b) => b.clave);

describe("la lista de botones de Vídeo", () => {
  it("sin nada guardado, los cinco de siempre", () => {
    expect(botonesVideo({ botonesVideo: null })).toEqual(BOTONES_DE_FABRICA);
    expect(botonesVideo(null)).toEqual(BOTONES_DE_FABRICA);
    expect(claves(videosDe(botonesVideo(null)))).toEqual(["logo", "fotos1", "fotos2"]);
  });

  it("respeta el orden y los nombres guardados", () => {
    const guardado = [
      { clave: "marcador", titulo: "Marcador" },
      { clave: "fotos2", titulo: "Nuestra historia" },
      { clave: "logo", titulo: "Portada" },
      { clave: "mesas", titulo: "Acomodación" },
    ];
    const lista = botonesVideo({ botonesVideo: guardado });
    expect(claves(lista)).toEqual(["marcador", "fotos2", "logo", "mesas"]);
    expect(tituloBoton(lista, "logo")).toBe("Portada");
  });

  it("los de la app que falten entran al final; un vídeo quitado no vuelve", () => {
    const lista = botonesVideo({ botonesVideo: [{ clave: "fotos1", titulo: "Fotos 1" }] });
    expect(claves(lista)).toEqual(["fotos1", "logo", "mesas", "marcador"]);
  });

  it("descarta repetidos y vacíos; sin nombre, el de fábrica", () => {
    const lista = botonesVideo({ botonesVideo: [{ clave: "logo", titulo: "  " }, { clave: "logo", titulo: "Otro" }, { clave: "" }, null] });
    expect(lista[0]).toEqual({ clave: "logo", titulo: "Logo" });
    expect(lista.filter((b) => b.clave === "logo")).toHaveLength(1);
  });

  it("sabe si falta el SQL de la v120", () => {
    expect(faltaSqlBotonesVideo({})).toBe(true);
    expect(faltaSqlBotonesVideo({ botonesVideo: null })).toBe(false);
  });
});

describe("cambiarlos", () => {
  const lista = BOTONES_DE_FABRICA;

  it("renombra, sin dejarlo vacío ni repetido (dan igual mayúsculas y tildes)", () => {
    expect(renombrarBoton(lista, "fotos1", "  Nuestra   historia ").lista[1].titulo).toBe("Nuestra historia");
    expect(renombrarBoton(lista, "fotos1", "   ").aviso).toMatch(/Escribe un nombre/);
    const repetido = renombrarBoton(lista, "fotos1", "acomodacion");
    expect(repetido.aviso).toBe("Ya hay un botón «Acomodación»: ponle otro nombre (dan igual las mayúsculas y las tildes).");
    expect(repetido.lista).toBe(lista);
    expect(renombrarBoton(lista, "fotos1", "fotos 1").aviso).toBe("");
  });

  it("mueve con las flechas, sin pasarse de los extremos", () => {
    expect(claves(moverBoton(lista, "mesas", -1).lista)).toEqual(["logo", "fotos1", "mesas", "fotos2", "marcador"]);
    expect(moverBoton(lista, "logo", -1).lista).toBe(lista);
    expect(moverBoton(lista, "marcador", 1).lista).toBe(lista);
  });

  it("ordena con el arrastre; lo que no viene, al final", () => {
    expect(claves(ordenarBotones(lista, ["marcador", "logo"]).lista)).toEqual(["marcador", "logo", "fotos1", "fotos2", "mesas"]);
  });

  it("añade un vídeo al final con el primer «Vídeo N» libre", () => {
    const una = anadirBotonVideo(lista, "va");
    expect(una.lista.at(-1)).toEqual({ clave: "va", titulo: "Vídeo 4" });
    expect(una.clave).toBe("va");
    const conVideo4 = renombrarBoton(lista, "fotos2", "Vídeo 4").lista;
    expect(anadirBotonVideo(conVideo4, "vb").lista.at(-1).titulo).toBe("Vídeo 5");
  });

  it("quita los vídeos; el Logo, Acomodación y Marcador no", () => {
    expect(claves(quitarBoton(lista, "fotos1").lista)).toEqual(["logo", "fotos2", "mesas", "marcador"]);
    expect(sePuedeQuitarBoton("fotos1")).toBe(true);
    for (const clave of ["logo", "mesas", "marcador"]) {
      expect(sePuedeQuitarBoton(clave)).toBe(false);
      const r = quitarBoton(lista, clave);
      expect(r.lista).toBe(lista);
      expect(r.aviso).toMatch(/no se quita: es de la app/);
    }
  });
});
