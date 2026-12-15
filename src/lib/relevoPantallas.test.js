import { describe, it, expect } from "vitest";
import {
  puestoNormal,
  leerPuesto,
  guardarPuesto,
  alRelevar,
  alDevolver,
  alOir,
  puntoDePista,
  laDelPuesto,
  relevosDe,
  suplentesDe,
  cuantosFaltan,
  sinToque,
  textoSinToque,
  notasSuplente,
  textoRelevo,
} from "./relevoPantallas";

const almacenFalso = () => {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
};
// Lo que cuenta una pantalla de su puesto.
const cuenta = (p) => ({ numero: p.numero, propio: p.propio, puestoDesde: p.desde, callada: p.callada });
const orden = { aparato: "dos", numero: 1, desde: 100 };

describe("el relevo", () => {
  it("la elegida pasa a ser la 1 y recuerda que es la 2; la 1, si lo oye, calla; las demás, igual", () => {
    expect(alRelevar(puestoNormal(2), orden, "dos")).toEqual({ numero: 1, propio: 2, desde: 100, callada: false });
    expect(alRelevar(puestoNormal(1), orden, "uno")).toEqual({ numero: 1, propio: null, desde: 0, callada: true });
    const tres = puestoNormal(3);
    expect(alRelevar(tres, orden, "tres")).toBe(tres);
    expect(alRelevar(tres, { aparato: "tres", numero: 9, desde: 1 }, "tres")).toBe(tres);
  });

  it("la 1 que estaba apagada o sin conexión, al volver oye a la 2 y se calla sola", () => {
    const dos = alRelevar(puestoNormal(2), orden, "dos");
    expect(alOir(puestoNormal(1), cuenta(dos))).toMatchObject({ numero: 1, callada: true });
    // Y la 2 no se calla al oír a la 1: su relevo es más reciente.
    expect(alOir(dos, cuenta(puestoNormal(1)))).toBe(dos);
    expect(alOir(dos, cuenta({ ...puestoNormal(1), callada: true }))).toBe(dos);
  });

  it("se queda callada aunque deje de oír a la que la releva", () => {
    const uno = alOir(puestoNormal(1), cuenta(alRelevar(puestoNormal(2), orden, "dos")));
    expect(alOir(uno, cuenta(puestoNormal(3)))).toBe(uno);
  });

  it("devolver: la 2 vuelve a ser la 2 y la 1 suena otra vez", () => {
    const dos = alRelevar(puestoNormal(2), orden, "dos");
    const uno = { ...puestoNormal(1), callada: true };
    expect(alDevolver(dos, { numero: 1, desde: 200 })).toEqual(puestoNormal(2));
    expect(alDevolver(uno, { numero: 1, desde: 200 })).toEqual({ numero: 1, propio: null, desde: 200, callada: false });
    const tres = puestoNormal(3);
    expect(alDevolver(tres, { numero: 1, desde: 200 })).toBe(tres);
  });

  it("si la 2 no oyó que se devolvía, al oír a la 1 vuelve a lo suyo: nunca suenan dos", () => {
    const dos = alRelevar(puestoNormal(2), orden, "dos");
    const uno = alDevolver({ ...puestoNormal(1), callada: true }, { numero: 1, desde: 200 });
    expect(alOir(dos, cuenta(uno))).toEqual(puestoNormal(2));
    expect(alOir(uno, cuenta(dos))).toBe(uno);
  });

  it("un segundo relevo: gana el último, y al devolver cada una vuelve a su número", () => {
    const dos = alRelevar(puestoNormal(2), orden, "dos");
    const otra = { aparato: "tres", numero: 1, desde: 150 };
    const tres = alRelevar(puestoNormal(3), otra, "tres");
    const dosCallada = alRelevar(dos, otra, "dos");
    expect(dosCallada).toMatchObject({ numero: 1, propio: 2, callada: true });
    expect(alOir(dos, cuenta(tres))).toMatchObject({ callada: true });
    expect(alDevolver(dosCallada, { numero: 1, desde: 200 }).numero).toBe(2);
    expect(alDevolver(tres, { numero: 1, desde: 200 }).numero).toBe(3);
  });

  it("se guarda en el ordenador; cambiado el número a mano, ya no vale", () => {
    const a = almacenFalso();
    guardarPuesto({ numero: 1, propio: 2, desde: 100, callada: false }, a);
    expect(leerPuesto(a)).toEqual({ numero: 1, propio: 2, desde: 100, callada: false });
    a.setItem("pantalla-evento-numero", "3");
    expect(leerPuesto(a)).toEqual(puestoNormal(3));
    guardarPuesto(puestoNormal(2), a);
    expect(leerPuesto(a)).toEqual(puestoNormal(2));
    a.setItem("pantalla-evento-relevo", "{roto");
    expect(leerPuesto(a)).toEqual(puestoNormal(2));
    expect(leerPuesto(almacenFalso())).toEqual(puestoNormal(null));
  });
});

describe("por dónde sigue la pista", () => {
  const anterior = (extra = {}, visto = 1000) => ({ visto, pista: { clave: "1", posicion: 60, duracion: 1200, pausado: false, ...extra } });
  it("si aún responde, lo que ha corrido; si se apagó, donde se quedó", () => {
    expect(puntoDePista(anterior(), "1", 3000)).toBe(62);
    expect(puntoDePista(anterior(), "1", 60000)).toBe(60);
    expect(puntoDePista(anterior({ pausado: true }), "1", 3000)).toBe(60);
    expect(puntoDePista(anterior({ posicion: 1199 }), "1", 3000)).toBe(1);
  });
  it("sonaba otra, o no se sabe: null", () => {
    expect(puntoDePista(anterior(), "2", 3000)).toBeNull();
    expect(puntoDePista(null, "1", 3000)).toBeNull();
    expect(puntoDePista({ visto: 0, pista: null }, "1", 3000)).toBeNull();
  });
});

describe("lo que ve el mando", () => {
  const p = (aparato, numero, extra = {}) => ({ aparato, numero, version: "125.8", puedeSonar: true, propio: null, callada: false, ...extra });
  const con = (...ps) => Object.fromEntries(ps.map((x) => [x.aparato, x]));

  it("el puesto es de la que no está callada", () => {
    expect(laDelPuesto([p("uno", 1, { callada: true }), p("dos", 1, { propio: 2 })], 1).aparato).toBe("dos");
    expect(laDelPuesto([p("uno", 1, { callada: true })], 1).aparato).toBe("uno");
    expect(laDelPuesto([], 1)).toBeNull();
  });

  it("los relevos en marcha, y si la de siempre ya ha vuelto", () => {
    expect(relevosDe(con(p("uno", 1), p("dos", 2)))).toEqual([]);
    expect(relevosDe(con(p("dos", 1, { propio: 2 })))).toEqual([{ numero: 1, propio: 2, haVuelto: false }]);
    const vuelta = relevosDe(con(p("uno", 1, { callada: true }), p("dos", 1, { propio: 2 })));
    expect(vuelta).toEqual([{ numero: 1, propio: 2, haVuelto: true }]);
    expect(textoRelevo(vuelta[0])).toBe("La 2 hace de 1 · la 1 ha vuelto");
    expect(relevosDe(con(p("uno", 1, { callada: true })))).toEqual([{ numero: 1, propio: null, haVuelto: true }]);
  });

  it("quién puede hacer de la 1: las abiertas, al día y con su número; nunca la principal de otra", () => {
    const archivos = [{ tipo: "video", clave: "logo" }, { tipo: "pista", clave: "0" }];
    const todas = con(p("tres", 3, { hay: { logo: true }, hayPista: { 0: true } }), p("dos", 2, { puedeSonar: false, hay: { logo: true }, hayPista: {} }), p("vieja", 4, { version: "125.7" }));
    expect(suplentesDe(todas, 1, { principal: 1, version: "125.8", archivos })).toEqual([
      { aparato: "dos", numero: 2, puedeSonar: false, faltan: 1 },
      { aparato: "tres", numero: 3, puedeSonar: true, faltan: 0 },
    ]);
    // De la 3 no puede hacer la 1: se quedaría la noche sin sonido.
    expect(suplentesDe(con(p("uno", 1), p("dos", 2)), 3, { principal: 1 }).map((s) => s.numero)).toEqual([2]);
    // Ni la que ya hace de otra, ni la callada.
    expect(suplentesDe(con(p("dos", 1, { propio: 2 }), p("uno", 1, { callada: true })), 3, { principal: 4 })).toEqual([]);
  });

  it("lo que le falta, dicho antes de elegirla", () => {
    expect(cuantosFaltan({}, [{ tipo: "video", clave: "logo" }])).toBe(1);
    expect(notasSuplente({ numero: 2, puedeSonar: true, faltan: 0 }, true)).toEqual([]);
    expect(notasSuplente({ numero: 2, puedeSonar: false, faltan: 3 }, true)).toEqual(["Faltan 3 archivos", "Tócala una vez"]);
    expect(notasSuplente({ numero: 2, puedeSonar: false, faltan: 1 }, false)).toEqual(["Falta 1 archivo"]);
  });

  it("las de reserva sin su toque", () => {
    const todas = con(p("uno", 1, { puedeSonar: false }), p("dos", 2, { puedeSonar: false }), p("tres", 3, { puedeSonar: false }), p("cuatro", 4));
    expect(sinToque(todas, 1)).toEqual([2, 3]);
    expect(textoSinToque([2, 3], 1)).toBe("La 2 y la 3 no podrían sonar si hicieran de la 1: tócalas una vez («Pantalla completa»).");
    expect(textoSinToque([2], 1)).toBe("La 2 no podría sonar si hiciera de la 1: tócala una vez («Pantalla completa»).");
  });
});
