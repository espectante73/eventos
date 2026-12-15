import { describe, it, expect } from "vitest";
import {
  CONECTADO,
  CONECTANDO,
  SIN_CONEXION,
  estadoConexion,
  recordar,
  ultimaVez,
  pantallasVistas,
  mudasDe,
  tocaPreguntar,
  textoHace,
  textoUltimo,
  textoMudas,
  textoSalida,
} from "./conexionMando";
import { resumenMando, textoSuena, piezasDelMando } from "./mandoTiempos";

const T = 1_000_000;
const p = (aparato, numero, extra = {}) => ({ aparato, numero, ...extra });

describe("¿oye el mando a las pantallas?", () => {
  const con = (extra) => estadoConexion({ conectado: true, oido: T, desde: 0, ahora: T, ...extra });

  it("oyéndolas, conectado; todas calladas a la vez, primero lo comprueba", () => {
    expect(con({ ahora: T + 6000 })).toBe(CONECTADO);
    expect(con({ ahora: T + 7000 })).toBe(CONECTANDO);
    // Comprobado: la conexión va bien, son ellas las que callan.
    expect(con({ ahora: T + 14000 })).toBe(CONECTADO);
    // O no va: el sordo es este.
    expect(con({ conectado: false, ahora: T + 14000 })).toBe(SIN_CONEXION);
  });

  it("al desbloquear el móvil, «Conectando…», aunque el canal se crea unido", () => {
    expect(con({ ahora: T + 600000, desde: T + 599000 })).toBe(CONECTANDO);
    expect(con({ conectado: false, ahora: T + 600000, desde: T + 599000 })).toBe(CONECTANDO);
  });

  it("recién abierto: conectando; unido y sin pantallas abiertas, conectado", () => {
    expect(estadoConexion({ conectado: false, desde: T, ahora: T + 2000 })).toBe(CONECTANDO);
    expect(estadoConexion({ conectado: true, desde: T, ahora: T + 2000 })).toBe(CONECTADO);
    expect(estadoConexion({ conectado: false, desde: T, ahora: T + 14000 })).toBe(SIN_CONEXION);
  });

  it("modo avión: enseguida; pero si se las oye, se las oye", () => {
    expect(con({ enLinea: false, ahora: T + 1000 })).toBe(CONECTADO);
    expect(con({ enLinea: false, ahora: T + 3500 })).toBe(SIN_CONEXION);
  });
});

describe("lo que se recuerda de las pantallas", () => {
  const tres = () => [p("a", 1), p("b", 2), p("c", 3)].reduce((o, e) => recordar(o, e, T), {});

  it("sin conexión, las de antes siguen: nada de «Sin abrir»", () => {
    const oidas = tres();
    expect(ultimaVez(oidas)).toBe(T);
    expect(Object.keys(pantallasVistas(oidas, { conexion: SIN_CONEXION, oido: T, ahora: T + 300000 }))).toEqual(["a", "b", "c"]);
  });

  it("una que calla mientras las demás hablan: «No contesta»; la que se despide, no", () => {
    let oidas = recordar(recordar(tres(), p("a", 1), T + 11000), p("b", 2), T + 11000);
    const vistas = pantallasVistas(oidas, { conexion: CONECTADO, oido: T + 11000, ahora: T + 11000 });
    expect(Object.keys(vistas).sort()).toEqual(["a", "b"]);
    expect(mudasDe(oidas, vistas)).toEqual([3]);
    const r = resumenMando(vistas, undefined, 1, [3]);
    expect(r.cajas.map((c) => c.texto)).toEqual(["Piloto", "Piloto", "No contesta", "Sin abrir"]);
    oidas = recordar(oidas, { aparato: "c", cerrada: true }, T + 12000);
    expect(mudasDe(oidas, vistas)).toEqual([]);
    expect(ultimaVez(recordar(recordar({}, p("a", 1), T), { aparato: "a", cerrada: true }, T))).toBe(0);
  });

  it("recargada (otro aparato, mismo número) o relevada, ya no es muda", () => {
    const recargada = recordar(tres(), p("nueva", 3), T + 11000);
    expect(Object.keys(recargada).sort()).toEqual(["a", "b", "nueva"]);
    // La 2 hace de la 1, que se paró: ni la 1 ni la 2 faltan.
    const relevo = recordar(recordar(tres(), p("b", 1, { propio: 2 }), T + 11000), p("c", 3), T + 11000);
    expect(mudasDe(relevo, pantallasVistas(relevo, { conexion: CONECTADO, ahora: T + 11000 }))).toEqual([]);
  });

  it("al volver la conexión, las de antes siguen a la vista hasta que les toca hablar", () => {
    const oidas = recordar(tres(), p("a", 1), T + 60000);
    const vistas = pantallasVistas(oidas, { conexion: CONECTADO, enGracia: ["a", "b", "c"], ahora: T + 60000 });
    expect(mudasDe(oidas, vistas)).toEqual([]);
  });

  it("a la que calla se le pregunta; a la que lleva mucho, de vez en cuando", () => {
    const oidas = tres();
    expect(tocaPreguntar(oidas, 0, T + 4000)).toBe(false);
    expect(tocaPreguntar(oidas, 0, T + 5000)).toBe(true);
    expect(tocaPreguntar(oidas, T + 5000, T + 7000)).toBe(false);
    expect(tocaPreguntar(oidas, T + 5000, T + 8000)).toBe(true);
    expect(tocaPreguntar(oidas, T + 60000, T + 70000)).toBe(false);
    expect(tocaPreguntar(oidas, T + 60000, T + 75000)).toBe(true);
    expect(tocaPreguntar({}, 0, T)).toBe(false);
  });
});

describe("lo que se lee", () => {
  it("hace cuánto, y qué se sabía", () => {
    expect([20000, 59400, 60000, 3 * 60000, 60 * 60000].map(textoHace)).toEqual(["hace 20 s", "hace 59 s", "hace 1 min", "hace 3 min", "hace más de una hora"]);
    expect(textoUltimo("2 · Cóctel", T, T + 20000)).toBe("Lo último que supe: 2 · Cóctel, hace 20 s.");
    expect(textoUltimo(null, 0)).toBe("Todavía no he podido hablar con las pantallas.");
    expect(textoMudas([2])).toBe("La 2 no contesta. Si se ha parado, toca su número y elige cuál hace de ella.");
    expect(textoMudas([1, 2, 3])).toContain("La 1, la 2 y la 3 no contestan.");
    expect(textoSalida(false)).toBe("No ha salido: vuelve a tocar.");
  });

  it("con la principal muda, no dice que no suena: no lo sabe", () => {
    const piezas = piezasDelMando({ cronogramaBloques: [{ texto: "Cóctel", duracionMin: 30 }] });
    expect(textoSuena(resumenMando({}, piezas, 1, [1]), piezas, 1)).toBe("La 1 no contesta: no puedo saber si está sonando.");
  });
});
