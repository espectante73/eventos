// La llamada a las mesas en la pantalla (v114, él). Nombres inventados.
import { describe, it, expect } from "vitest";
import { diapositivasMesas, tituloDiapositiva, textoOtras, limitarIndice, pasoAcomodacion, mesasApagadas } from "./llamadaMesas";
import { lineaFamilia, partesFamilia } from "./familiasInvitacion";

const inv = (id, nombre, apellido, grupoFamiliar, mesa, extra = {}) => ({
  id, nombre, apellido, grupoFamiliar, mesa, confirmado: true, pagado: true, ...extra,
});

const invitados = [
  inv("r1", "Ana", "Rodríguez", "Rodriguez01", 9),
  inv("r2", "Luis", "Rodríguez", "Rodriguez01", 9),
  inv("h1", "Carmen", "Hernández", "Hernandez01", 9),
  inv("m1", "Rosa", "Martín", "Martin01", 4),
  inv("p1", "Eva", "Pérez", "Perez01", 4),
  inv("p2", "Juan", "Pérez", "Perez01", 9),
  inv("s1", "Sara", "Suárez", "Suarez01", null),
  inv("c1", "Marta", "Cabrera", "Cabrera01", 4, { rolesTrabajo: ["Acomodadora"] }),
];
// La mesa 9 se sienta antes que la 4 (el turno del Plano).
const mesas = [
  { numero: 4, capacidad: 8, turnoSentar: 2 },
  { numero: 9, capacidad: 9, turnoSentar: 1 },
];

describe("las diapositivas, en el orden de la lista para acomodadores", () => {
  const d = diapositivasMesas({ invitados, ordenFamiliares: {}, colaboradores: [], mesas });

  it("una por mesa, por su turno, y el EQUIPO al final", () => {
    expect(d.map(tituloDiapositiva)).toEqual(["Mesa 9", "Mesa 4", "Equipo"]);
  });

  it("cada familia con el apellido (y sus dos puntos) aparte de los nombres", () => {
    expect(d[0].familias.map((f) => [f.apellido, f.nombres])).toEqual([
      ["Hernández:", "Carmen"],
      ["Rodríguez:", "Ana y Luis"],
      // Repartida (Eva en la 4, Juan en la 9): con la que antes se sienta,
      // detrás de las que solo están en ella, como en el documento.
      ["Pérez:", "Eva y Juan"],
    ]);
    expect(d[0].familias[2].otras).toEqual([4]);
  });

  it("los de aquí / sitios: todos los que se sientan en ella", () => {
    expect(d[0].cuenta).toEqual({ aqui: 4, sitios: 9 });
    expect(d[1].cuenta).toEqual({ aqui: 2, sitios: 8 });
  });

  it("sin mesa no sale: no hay mesa a la que llamarla", () => {
    expect(d.flatMap((x) => x.familias).some((f) => f.apellido === "Suárez:")).toBe(false);
  });

  it("en el EQUIPO, cada familia con su mesa", () => {
    expect(d[2].familias).toMatchObject([{ apellido: "Cabrera:", nombres: "Marta", mesa: 4 }]);
  });

  it("sin nadie con mesa, ninguna diapositiva", () => {
    expect(diapositivasMesas({ invitados: [inv("x", "Ana", "Ruiz", "Ruiz01", null)], mesas })).toEqual([]);
    expect(diapositivasMesas()).toEqual([]);
  });
});

describe("la familia repartida en dos mesas", () => {
  const repartida = [inv("p1", "Eva", "Pérez", "Perez01", 4), inv("p2", "Juan", "Pérez", "Perez01", 9)];
  const d = diapositivasMesas({ invitados: repartida, ordenFamiliares: {}, mesas });

  it("sale una vez, en la mesa que antes se sienta, con la otra al lado", () => {
    expect(d.map(tituloDiapositiva)).toEqual(["Mesa 9"]);
    expect(d[0].familias[0]).toMatchObject({ apellido: "Pérez:", nombres: "Eva y Juan", otras: [4] });
    expect(textoOtras(d[0].familias[0].otras)).toBe("también mesa 4");
  });

  it("en su mesa cuenta solo a quien se sienta en ella", () => {
    expect(d[0].cuenta).toEqual({ aqui: 1, sitios: 9 });
  });
});

describe("piezas sueltas", () => {
  it("la línea de la invitación y sus dos partes dicen lo mismo", () => {
    const p = partesFamilia("Rodríguez", ["Ana", "Luis", "Pablo"]);
    expect(p).toEqual({ apellido: "Rodríguez:", nombres: "Ana, Luis y Pablo" });
    expect(lineaFamilia("Rodríguez", ["Ana", "Luis", "Pablo"])).toBe(`${p.apellido} ${p.nombres}`);
  });

  it("«también mesas 4 y 7»; sin otras, nada", () => {
    expect(textoOtras([4, 7])).toBe("también mesas 4 y 7");
    expect(textoOtras([])).toBe("");
  });

  it("la diapositiva pedida, siempre dentro de las que hay", () => {
    expect(limitarIndice(0, 13)).toBe(0);
    expect(limitarIndice(20, 13)).toBe(12);
    expect(limitarIndice(-1, 13)).toBe(0);
    expect(limitarIndice(null, 13)).toBeNull();
    expect(limitarIndice(0, 0)).toBeNull();
    expect(limitarIndice("x", 13)).toBeNull();
  });
});

// v114.1 (él): «tendrá que sincronizarse con tiempos del evento "tiempo
// real" cuando se active "Acomodación"».
describe("«Mesas» se enciende con «Acomodación» en Tiempo real", () => {
  const bloques = [{ texto: "Recepción" }, { texto: "Acomodación" }, { texto: "Cena" }];

  it("el paso «Acomodación», con o sin tilde ni mayúsculas", () => {
    expect(pasoAcomodacion(bloques)).toBe("paso:acomodacion");
    expect(pasoAcomodacion([{ texto: "ACOMODACION de invitados" }])).toBe("paso:acomodacion de invitados");
    expect(pasoAcomodacion([{ texto: "Cena" }])).toBeNull();
    expect(pasoAcomodacion()).toBeNull();
  });

  it("apagado hasta que se marca; luego, encendido", () => {
    expect(mesasApagadas({ cronogramaBloques: bloques, cronogramaReales: {} }).texto).toBe("Se enciende cuando se marque «Acomodación» en Tiempo real.");
    expect(mesasApagadas({ cronogramaBloques: bloques, cronogramaReales: { "paso:recepcion": "2026-12-11T18:00:00Z" } })).not.toBeNull();
    expect(mesasApagadas({ cronogramaBloques: bloques, cronogramaReales: { "paso:acomodacion": "2026-12-11T19:02:00Z" } })).toBeNull();
  });

  it("sin ese paso en el Cronograma, lo dice", () => {
    expect(mesasApagadas({ cronogramaBloques: [{ texto: "Cena" }] }).titulo).toBe("Falta el paso «Acomodación»");
  });
});
