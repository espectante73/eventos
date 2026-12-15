// Varias pantallas con un solo mando (v113, él).
import { describe, it, expect } from "vitest";
import {
  leerNumeroPantalla,
  guardarNumeroPantalla,
  siguienteLibre,
  apuntarEstado,
  vigentes,
  resumenPantallas,
  esperaHasta,
  horaDeArranque,
  posicionAhora,
  textoAnteriores,
  textoSinNombres,
  OLVIDAR_PANTALLA,
  cuentaLaOrden,
  hayQueCopiar,
  alCambiarNumeroPantalla,
  puntoDeSalto,
} from "./pantallas";

const almacen = () => {
  const datos = {};
  return { getItem: (k) => datos[k] ?? null, setItem: (k, v) => (datos[k] = v) };
};

describe("el número de cada pantalla", () => {
  it("se guarda en su ordenador; sin guardar, o algo raro, no tiene", () => {
    const a = almacen();
    expect(leerNumeroPantalla(a)).toBeNull();
    guardarNumeroPantalla(3, a);
    expect(leerNumeroPantalla(a)).toBe(3);
    a.setItem("pantalla-evento-numero", "9");
    expect(leerNumeroPantalla(a)).toBeNull();
  });

  it("la primera vez, el primero libre", () => {
    expect(siguienteLibre([])).toBe(1);
    expect(siguienteLibre([1, 3])).toBe(2);
    expect(siguienteLibre([1, 2, 3, 4])).toBeNull();
  });

  // v125.7: la pregunta de Multimedia y la pantalla, el mismo número.
  it("cambiado en otra página de este ordenador, se entera", () => {
    localStorage.clear();
    const oidos = [];
    const soltar = alCambiarNumeroPantalla((n) => oidos.push(n));
    localStorage.setItem("pantalla-evento-numero", "2");
    window.dispatchEvent(new StorageEvent("storage", { key: "pantalla-evento-numero", newValue: "2" }));
    window.dispatchEvent(new StorageEvent("storage", { key: "otra-cosa", newValue: "4" }));
    expect(oidos).toEqual([2]);
    soltar();
    window.dispatchEvent(new StorageEvent("storage", { key: "pantalla-evento-numero", newValue: "2" }));
    expect(oidos).toEqual([2]);
    localStorage.clear();
  });
});

// v125.7 (él): las mezclas del DJ, de unos 20 minutos, se adelantan y atrasan.
describe("el salto de la pista", () => {
  it("adelanta y atrasa sin pasarse del principio ni del final", () => {
    expect(puntoDeSalto(252, 30, 1200)).toBe(282);
    expect(puntoDeSalto(252, -60, 1200)).toBe(192);
    expect(puntoDeSalto(5, -10, 1200)).toBe(0);
    expect(puntoDeSalto(1195, 30, 1200)).toBe(1199);
  });

  it("sin saber cuánto dura, solo frena en el principio", () => {
    expect(puntoDeSalto(100, 60, NaN)).toBe(160);
    expect(puntoDeSalto(undefined, 10, null)).toBe(10);
  });
});

const pantalla = (aparato, numero, extra = {}) => ({
  aparato,
  numero,
  poniendo: "logo",
  hay: { logo: true, fotos1: true, fotos2: true },
  sonido: false,
  puedeSonar: true,
  ...extra,
});

describe("lo que sabe el mando", () => {
  it("una pantalla que deja de contar se olvida", () => {
    let p = apuntarEstado({}, pantalla("a", 1), 0);
    p = apuntarEstado(p, pantalla("b", 2), 5000);
    expect(Object.keys(vigentes(p, 9000))).toEqual(["a", "b"]);
    expect(Object.keys(vigentes(p, OLVIDAR_PANTALLA + 1))).toEqual(["b"]);
  });

  it("cuenta las pantallas y cuál suena", () => {
    let p = {};
    p = apuntarEstado(p, pantalla("a", 2, { poniendo: "fotos1", sonido: true }), 0);
    p = apuntarEstado(p, pantalla("b", 1, { poniendo: "fotos1" }), 0);
    p = apuntarEstado(p, pantalla("c", 3, { poniendo: "logo", puedeSonar: false }), 0);
    const r = resumenPantallas(p);
    expect(r.cuantas).toBe(3);
    expect(r.suena).toEqual([2]);
  });

  it("dos con el mismo número", () => {
    let p = {};
    p = apuntarEstado(p, pantalla("a", 2), 0);
    p = apuntarEstado(p, pantalla("b", 2), 0);
    p = apuntarEstado(p, pantalla("c", null, { hay: { logo: true, fotos2: true } }), 0);
    const r = resumenPantallas(p);
    expect(r.repetidos).toEqual([2]);
  });

  it("una pantalla de antes (sin aparato) cuenta como una", () => {
    const p = apuntarEstado({}, { poniendo: "logo", hay: {} }, 0);
    expect(resumenPantallas(p).cuantas).toBe(1);
  });

});

describe("todas a la vez", () => {
  it("cada pantalla espera hasta la hora que dice el mando", () => {
    expect(horaDeArranque(10000)).toBe(11000);
    expect(esperaHasta(11000, 10200)).toBe(800);
  });

  it("sin hora, ya pasada o con un reloj muy desfasado, empieza ya", () => {
    expect(esperaHasta(undefined, 10000)).toBe(0);
    expect(esperaHasta(9000, 10000)).toBe(0);
    expect(esperaHasta(60000, 10000)).toBe(0);
  });
});

// v113.2 (él): «no puedo diferenciar si el vídeo está parado o en marcha».
describe("el transporte", () => {
  it("manda la que suena; si ninguna, la de número más bajo", () => {
    let p = {};
    p = apuntarEstado(p, pantalla("a", 3), 0);
    p = apuntarEstado(p, pantalla("b", 1), 0);
    expect(resumenPantallas(p).referencia.numero).toBe(1);
    p = apuntarEstado(p, pantalla("a", 3, { sonido: true }), 0);
    expect(resumenPantallas(p).referencia.numero).toBe(3);
    expect(resumenPantallas({}).referencia).toBeNull();
  });

  it("por dónde va: lo que contó más lo corrido; en pausa, quieto; nunca pasado el final", () => {
    const p = { posicion: 10, duracion: 60, pausado: false, visto: 1000 };
    expect(posicionAhora(p, 3500)).toBe(12.5);
    expect(posicionAhora({ ...p, pausado: true }, 3500)).toBe(10);
    expect(posicionAhora(p, 100000)).toBe(60);
    expect(posicionAhora({ visto: 0 }, 1000)).toBeNull();
  });
});

// v113.3 (él): «se ve el botón siempre en pausa aunque esté reproduciendo».
// Su pantalla seguía con la versión de antes: no conocía la pausa.
describe("una pantalla con una versión anterior", () => {
  it("el mando lo sabe: la que dice una versión menor, o ninguna (las de antes)", () => {
    let p = {};
    p = apuntarEstado(p, pantalla("a", 1, { version: "113.3" }), 0);
    p = apuntarEstado(p, pantalla("b", 2, { version: "113.2" }), 0);
    p = apuntarEstado(p, pantalla("c", 3), 0);
    p = apuntarEstado(p, pantalla("d", 4, { version: "114" }), 0);
    expect(resumenPantallas(p, "113.3").anteriores).toEqual([2, 3]);
    expect(resumenPantallas(p).anteriores).toEqual([]);
  });

  it("lo dice con su número y qué hacer", () => {
    expect(textoAnteriores([2])).toBe("La pantalla 2 tiene una versión anterior: cuando no se esté viendo nada importante, haz clic en ella, recárgala (Comando + R en el Mac) y pulsa «Pantalla completa».");
    expect(textoAnteriores([2, 3])).toBe("Las pantallas 2 y 3 tienen una versión anterior: cuando no se esté viendo nada importante, haz clic en cada una, recárgalas (Comando + R en el Mac) y pulsa «Pantalla completa».");
  });
});

// v114 (él): la llamada a las mesas. Cada pantalla cuenta sus diapositivas.
describe("la llamada a las mesas", () => {
  const titulos = ["Mesa 9", "Mesa 4", "Equipo"];
  it("la de la que suena o, si no, la primera con los nombres; y las que no los tienen", () => {
    let p = {};
    p = apuntarEstado(p, pantalla("a", 1, { mesas: null }), 0);
    p = apuntarEstado(p, pantalla("b", 2, { mesas: { titulos, indice: 1 } }), 0);
    p = apuntarEstado(p, pantalla("c", 3, { mesas: null }), 0);
    const r = resumenPantallas(p);
    expect(r.mesas).toEqual({ titulos, indice: 1 });
    expect(r.sinNombres).toEqual([1, 3]);
  });

  it("una de antes (no dice nada de mesas) no cuenta como «sin nombres»: ya avisa la versión", () => {
    const r = resumenPantallas(apuntarEstado({}, pantalla("a", 1), 0));
    expect(r.mesas).toBeNull();
    expect(r.sinNombres).toEqual([]);
  });

  it("lo dice con su número y qué hacer", () => {
    expect(textoSinNombres([2])).toBe("La pantalla 2 no tiene los nombres para las mesas y el marcador: ábrela con la cuenta del anfitrión (los nombres solo los ve él).");
    expect(textoSinNombres([2, 3])).toBe("Las pantallas 2 y 3 no tienen los nombres para las mesas y el marcador: ábrelas con la cuenta del anfitrión (los nombres solo los ve él).");
  });
});

// v115: cada una cuenta con qué estilo enseña el marcador.
describe("el marcador de la entrada", () => {
  it("con qué estilo, según la primera que lo cuenta; sin los nombres, nada", () => {
    let p = {};
    p = apuntarEstado(p, pantalla("a", 1, { marcador: null }), 0);
    p = apuntarEstado(p, pantalla("b", 2, { marcador: { estilo: "borde" } }), 0);
    expect(resumenPantallas(p).marcador).toEqual({ estilo: "borde" });
    expect(resumenPantallas(apuntarEstado({}, pantalla("a", 1, { marcador: null }), 0)).marcador).toBeNull();
  });
});

// v122.4: la que se perdió órdenes copia a la que va por delante.
describe("ponerse al día", () => {
  it("cuentan las órdenes que cambian lo que se ve o se oye; pedir el estado o recargar, no", () => {
    for (const a of ["momento", "mesas", "estiloMarcador", "pausa", "reanudar", "principio", "volumen", "silencio"]) expect(cuentaLaOrden(a)).toBe(true);
    for (const a of ["pedirEstado", "recargar", undefined]) expect(cuentaLaOrden(a)).toBe(false);
  });

  it("copia solo a la que va por delante, y nunca con una orden suya a punto de verse", () => {
    expect(hayQueCopiar({ turno: 3 }, { turno: 2 })).toBe(true);
    expect(hayQueCopiar({ turno: 2 }, { turno: 2 })).toBe(false);
    expect(hayQueCopiar({ turno: 1 }, { turno: 2 })).toBe(false);
    expect(hayQueCopiar({ turno: 3 }, { turno: 2, pendientes: 1 })).toBe(false);
    // Una de antes de la v122.4 no cuenta: no se la copia.
    expect(hayQueCopiar({ poniendo: "fotos1" }, { turno: 0 })).toBe(false);
  });

});
