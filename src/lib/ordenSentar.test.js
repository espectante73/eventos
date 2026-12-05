// «Orden para sentar» (él, v111.7): el capitán llama por mesas, en el turno
// que él marca en el Plano; la app no mide distancias.
import { describe, it, expect } from "vitest";
import { turnosSentar, alternarTurno, sinTurnos, faltaSqlTurnos, ordenarPorMesas } from "./ordenSentar";

const mesa = (numero, turnoSentar = null) => ({ numero, capacidad: 10, posX: null, posY: null, turnoSentar });
const fila = (apellido, mesas) => ({ clave: apellido, apellido, linea: `${apellido}: X`, mesas, cantidad: 1 });

describe("los turnos", () => {
  it("se enseña la posición, 1, 2, 3…, aunque lo guardado tenga huecos", () => {
    const t = turnosSentar([mesa(1, 7), mesa(2), mesa(3, 2), mesa(4, 5)]);
    expect([...t]).toEqual([[3, 1], [4, 2], [1, 3]]);
  });

  it("tocar una mesa sin turno le da el siguiente; tocarla otra vez se lo quita", () => {
    let mesas = [mesa(1), mesa(2), mesa(3)];
    mesas = alternarTurno(mesas, 3);
    mesas = alternarTurno(mesas, 1);
    expect([...turnosSentar(mesas)]).toEqual([[3, 1], [1, 2]]);
    mesas = alternarTurno(mesas, 3);
    expect([...turnosSentar(mesas)]).toEqual([[1, 1]]);
    // El siguiente, detrás del último que queda.
    mesas = alternarTurno(mesas, 2);
    expect([...turnosSentar(mesas)]).toEqual([[1, 1], [2, 2]]);
  });

  it("solo cambia la mesa tocada (norma 12: se guarda solo lo cambiado)", () => {
    const mesas = [mesa(1), mesa(2)];
    const siguientes = alternarTurno(mesas, 2);
    expect(siguientes[0]).toBe(mesas[0]);
  });

  it("«Borrar» quita todos los turnos y no toca las que no tenían", () => {
    const mesas = [mesa(1, 1), mesa(2)];
    const siguientes = sinTurnos(mesas);
    expect(turnosSentar(siguientes).size).toBe(0);
    expect(siguientes[1]).toBe(mesas[1]);
  });

  it("sin la columna en la base, falta el SQL; sin mesas, no se sabe ni hace falta", () => {
    expect(faltaSqlTurnos([{ numero: 1, capacidad: 10 }])).toBe(true);
    expect(faltaSqlTurnos([mesa(1)])).toBe(false);
    expect(faltaSqlTurnos([])).toBe(false);
  });
});

describe("la lista por mesas", () => {
  it("primero las mesas con turno, en su orden; luego las demás por número; sin mesa, al final", () => {
    const mesas = [mesa(1), mesa(2), mesa(3, 2), mesa(4, 1)];
    const filas = [fila("Ruiz", [1]), fila("Abreu", []), fila("Sosa", [3]), fila("Toledo", [2]), fila("Díaz", [4])];
    expect(ordenarPorMesas(filas, mesas).map((f) => f.apellido)).toEqual(["Díaz", "Sosa", "Ruiz", "Toledo", "Abreu"]);
  });

  it("dentro de una mesa, por apellido (con la ñ en su sitio)", () => {
    const filas = [fila("Ortega", [5]), fila("Núñez", [5]), fila("Ñúñez", [5])];
    expect(ordenarPorMesas(filas, [mesa(5, 1)]).map((f) => f.apellido)).toEqual(["Núñez", "Ñúñez", "Ortega"]);
  });

  it("una familia repartida va con la mesa que antes se sienta, y sus mesas en ese orden", () => {
    const mesas = [mesa(2, 2), mesa(6, 1), mesa(7)];
    const filas = [fila("Gatell", [2, 6]), fila("Abreu", [2]), fila("León", [7])];
    const orden = ordenarPorMesas(filas, mesas);
    expect(orden.map((f) => f.apellido)).toEqual(["Gatell", "Abreu", "León"]);
    expect(orden[0].mesas).toEqual([6, 2]);
  });

  it("a igual mesa, una familia repartida va detrás de las que solo están en ella", () => {
    const filas = [fila("Abreu", [6, 2]), fila("Ruiz", [6]), fila("Sosa", [6])];
    expect(ordenarPorMesas(filas, [mesa(6, 1), mesa(2, 2)]).map((f) => f.apellido)).toEqual(["Ruiz", "Sosa", "Abreu"]);
  });

  it("sin ningún turno, por número de mesa", () => {
    const filas = [fila("A", [3]), fila("B", [1]), fila("C", [2])];
    expect(ordenarPorMesas(filas, [mesa(1), mesa(2), mesa(3)]).map((f) => f.apellido)).toEqual(["B", "C", "A"]);
  });
});
