// El marcador de la entrada (v115, él). Nombres inventados.
import { describe, it, expect } from "vitest";
import {
  familiasEnLaEntrada,
  llegadaFamilia,
  cifraLlegada,
  marcadorTerminado,
  pasoCoctel,
  estiloValido,
  otroEstilo,
  leerEstiloMarcador,
  guardarEstiloMarcador,
  ESTILOS_MARCADOR,
} from "./marcadorPantalla";
import { cuentaLlegadas } from "./invitados";
import { pasoQueSeLlama } from "./horasCronograma";

const inv = (id, nombre, apellido, grupoFamiliar, extra = {}) => ({ id, nombre, apellido, grupoFamiliar, confirmado: true, pagado: true, ...extra });

const invitados = [
  inv("r1", "Ana", "Rodríguez", "Rodriguez01", { rolFamiliar: "esposa", presente: true }),
  inv("r2", "Luis", "Rodríguez", "Rodriguez01", { rolFamiliar: "esposo" }),
  inv("r3", "Pablo", "Rodríguez", "Rodriguez01", { rolFamiliar: "hijo" }),
  inv("a1", "Eva", "Acosta", "Acosta01", { presente: true }),
  inv("a2", "Juan", "Acosta", "Acosta01", { presente: true }),
  inv("m1", "Rosa", "Martín", "Martin01"),
  // Sin pagar, sin confirmar o «No asiste»: no se le espera en la entrada.
  inv("s1", "Sara", "Suárez", "Suarez01", { pagado: false }),
  inv("c1", "Marta", "Cabrera", "Cabrera01", { confirmado: false }),
  inv("n1", "Hugo", "Navarro", "Navarro01", { noAsiste: true }),
];

describe("una pastilla por familia de la entrada", () => {
  const familias = familiasEnLaEntrada(invitados, {});

  it("las mismas que su QR, de la A a la Z, nombradas como en Acomodación", () => {
    expect(familias.map((f) => f.nombre)).toEqual(["Acosta, Eva", "Martín, Rosa", "Rodríguez, Luis"]);
    expect(familias.map((f) => f.clave)).toEqual(["Acosta01", "Martin01", "Rodriguez01"]);
  });

  it("dentro, a medias o fuera, con su cifra", () => {
    expect(familias.map(llegadaFamilia)).toEqual(["dentro", "fuera", "aMedias"]);
    expect(familias.map(cifraLlegada)).toEqual(["2", "1", "1/3"]);
  });

  it("suman lo mismo que los números del marcador", () => {
    const { yaEstan, faltan } = cuentaLlegadas(invitados, {});
    expect(familias.reduce((n, f) => n + f.llegados, 0)).toBe(yaEstan);
    expect(familias.reduce((n, f) => n + f.cuantos - f.llegados, 0)).toBe(faltan);
  });

  it("sin nadie, ninguna", () => {
    expect(familiasEnLaEntrada([], {})).toEqual([]);
    expect(familiasEnLaEntrada()).toEqual([]);
  });
});

// Él: «se apaga con Cóctel».
describe("se quita al marcar «Cóctel» en Tiempo real", () => {
  const bloques = [{ texto: "Recepción" }, { texto: "Cóctel" }, { texto: "Acomodación" }];

  it("el paso «Cóctel», con o sin tilde ni mayúsculas", () => {
    expect(pasoCoctel(bloques)).toBe("paso:coctel");
    expect(pasoCoctel([{ texto: "COCTEL de bienvenida" }])).toBe("paso:coctel de bienvenida");
    expect(pasoCoctel([{ texto: "Cena" }])).toBeNull();
    expect(pasoCoctel()).toBeNull();
  });

  it("antes de marcarlo sigue; marcado, sobra; sin ese paso, no se quita solo", () => {
    expect(marcadorTerminado({ cronogramaBloques: bloques, cronogramaReales: {} })).toBe(false);
    expect(marcadorTerminado({ cronogramaBloques: bloques, cronogramaReales: { "paso:recepcion": "2026-12-11T18:00:00Z" } })).toBe(false);
    expect(marcadorTerminado({ cronogramaBloques: bloques, cronogramaReales: { "paso:coctel": "2026-12-11T18:20:00Z" } })).toBe(true);
    expect(marcadorTerminado({ cronogramaBloques: [{ texto: "Cena" }], cronogramaReales: { "paso:cena": "x" } })).toBe(false);
    expect(marcadorTerminado()).toBe(false);
  });

  it("la misma búsqueda que enciende «Mesas» con «Acomodación»", () => {
    expect(pasoQueSeLlama(bloques, "acomod")).toBe("paso:acomodacion");
    expect(pasoQueSeLlama(bloques, "baile")).toBeNull();
  });
});

describe("con relleno o sin él", () => {
  it("lo desconocido, con relleno; y se pasa de uno a otro", () => {
    expect(estiloValido("raro")).toBe(ESTILOS_MARCADOR.RELLENO);
    expect(estiloValido(ESTILOS_MARCADOR.BORDE)).toBe(ESTILOS_MARCADOR.BORDE);
    expect(otroEstilo(ESTILOS_MARCADOR.RELLENO)).toBe(ESTILOS_MARCADOR.BORDE);
    expect(otroEstilo(ESTILOS_MARCADOR.BORDE)).toBe(ESTILOS_MARCADOR.RELLENO);
  });

  it("el de la ventana se queda guardado en el aparato", () => {
    const guardado = {};
    const almacen = { getItem: (k) => guardado[k] ?? null, setItem: (k, v) => (guardado[k] = v) };
    expect(leerEstiloMarcador(almacen)).toBe(ESTILOS_MARCADOR.RELLENO);
    guardarEstiloMarcador(ESTILOS_MARCADOR.BORDE, almacen);
    expect(leerEstiloMarcador(almacen)).toBe(ESTILOS_MARCADOR.BORDE);
    expect(leerEstiloMarcador({ getItem: () => { throw new Error("privado"); } })).toBe(ESTILOS_MARCADOR.RELLENO);
  });
});
