import { describe, it, expect } from "vitest";
import { aPagarDe, faltaSqlAPagar, personasDelLocal, precioPorPersona, costeLocal, cuentaDelLocal, resumenAPagar, limpiarLocal, conDj, conPropina, sinPropina, propinasSueltas, conceptoPropinaSuelta, desgloseRecaudado, invitacionesDelEvento } from "./aPagar";
import { importeEsperadoInvitado, tramoDeEdad, calcularEdad } from "./invitados";

// Las edades de la app: 0-3 gratis, 4-7 niño, 8 en adelante adulto.
const evento = { fecha: "2026-12-11", precioAdulto: "47", precioNino: "35", edadNinoDesde: "4", edadNinoHasta: "8" };

describe("tramoDeEdad (la misma para la entrada y para el local)", () => {
  it("0-3 bebé, 4-7 niño, 8 en adelante adulto; sin año, adulto", () => {
    expect(tramoDeEdad("2026", evento)).toBe("bebe");
    expect(tramoDeEdad("2023", evento)).toBe("bebe");
    expect(tramoDeEdad("2022", evento)).toBe("nino");
    expect(tramoDeEdad("2019", evento)).toBe("nino");
    expect(tramoDeEdad("2018", evento)).toBe("adulto");
    expect(tramoDeEdad("", evento)).toBe("adulto");
  });
  it("un bebé nacido el año del evento tiene 0 años y no paga entrada", () => {
    expect(calcularEdad("2026", evento)).toBe(0);
    expect(importeEsperadoInvitado({ anioNacimiento: "2026" }, evento)).toBe(0);
  });
  it("la entrada sigue igual: 47 adulto, 35 niño, 0 bebé y quien invita el evento", () => {
    expect(importeEsperadoInvitado({ anioNacimiento: "1980" }, evento)).toBe(47);
    expect(importeEsperadoInvitado({ anioNacimiento: "2020" }, evento)).toBe(35);
    expect(importeEsperadoInvitado({ anioNacimiento: "2024" }, evento)).toBe(0);
    expect(importeEsperadoInvitado({ anioNacimiento: "1980", zona: "DJ", invitaEvento: true }, evento)).toBe(0);
  });
  // v103.2 (él: «todos los que son invitados por el evento registrados
  // igual»): lo decide el regalo, no la zona. Un DJ sin regalo pagaría.
  it("la zona «DJ» ya no decide el importe: sin el regalo, paga como cualquiera", () => {
    expect(importeEsperadoInvitado({ anioNacimiento: "1980", zona: "DJ" }, evento)).toBe(47);
  });
});

describe("aPagarDe", () => {
  it("sin nada guardado, vacío y con su forma", () => {
    expect(aPagarDe({})).toEqual({ partidas: [], otros: [], dj: "", propinas: [] });
    expect(aPagarDe({ aPagar: null })).toEqual({ partidas: [], otros: [], dj: "", propinas: [] });
  });
  it("sin el SQL de la v88 no hay dónde guardar", () => {
    expect(faltaSqlAPagar({ fecha: "2026-12-11" })).toBe(true);
    expect(faltaSqlAPagar({ aPagar: null })).toBe(false);
  });
});

describe("personasDelLocal", () => {
  it("solo los confirmados, el DJ también; los sin año, como adultos y contados aparte", () => {
    const invitados = [
      { confirmado: true, anioNacimiento: "1980" },
      { confirmado: true, anioNacimiento: "1985", zona: "DJ", invitaEvento: true },
      { confirmado: true, anioNacimiento: "" },
      { confirmado: true, anioNacimiento: "2020" },
      { confirmado: true, anioNacimiento: "2025" },
      { confirmado: false, anioNacimiento: "1990" },
      { noAsiste: true, anioNacimiento: "1990" },
    ];
    expect(personasDelLocal(invitados, evento)).toEqual({ adulto: 3, nino: 1, bebe: 1, sinAnio: 1, invitaAdulto: 1, invitaNino: 0, bajaAdulto: 0, bajaNino: 0 });
  });
  // v95.6 (él: «el evento lo invita a su entrada»; «la invitación al DJ
  // tiene que quedar como un asiento independiente»): la entrada del DJ,
  // 0 €, y se ve aparte; el local le cobra como a un adulto más.
  // v103.2: con su regalo, como cualquiera que invita el evento.
  it("el DJ no paga entrada (fuera de lo recaudado), pero el local sí le cuenta como adulto", () => {
    const dj = { confirmado: true, pagado: true, anioNacimiento: "1985", zona: "DJ", invitaEvento: true };
    expect(importeEsperadoInvitado(dj, evento)).toBe(0);
    expect(desgloseRecaudado([dj], evento).adulto).toEqual({ personas: 0, importe: 0 });
    expect(desgloseRecaudado([dj], evento).invitaEvento).toEqual({ personas: 1 });
    expect(personasDelLocal([dj], evento)).toMatchObject({ adulto: 1, invitaAdulto: 1 });
  });
});

describe("costeLocal", () => {
  const aPagar = {
    partidas: [
      { id: "1", concepto: "Menú principal", adulto: "65", nino: "30" },
      { id: "2", concepto: "Cóctel", adulto: "15", nino: "5" },
      { id: "3", concepto: "Tarta", adulto: "6,50", nino: "" },
    ],
    otros: [{ id: "4", concepto: "Montaje de sala", importe: "200" }],
    dj: "",
  };
  it("por persona, la suma de las partidas", () => {
    expect(precioPorPersona(aPagar.partidas)).toEqual({ adulto: 86.5, nino: 35 });
  });
  it("adultos × su precio + niños × el suyo + los otros; los bebés, gratis", () => {
    expect(costeLocal(aPagar, { adulto: 100, nino: 10, bebe: 3 })).toEqual({
      porPersona: { adulto: 86.5, nino: 35 },
      adultos: 8650,
      adultosResto: 8650,
      invitacionEvento: 0,
      bajas: 0,
      ninos: 350,
      ninosResto: 350,
      otros: 200,
      cargos: 200,
      descuentos: [],
      total: 9200,
    });
  });
  // v95.6 y v103 (él: «un asiento independiente»; «su importe lo invita el
  // evento»): quien invita el evento —el DJ también, v103.2— en su propio
  // apunte, sacado de los adultos y los niños: el total, igual.
  it("lo que invita el evento, aparte: los demás + la invitación = lo mismo de antes", () => {
    const c = costeLocal(aPagar, { adulto: 117, nino: 4, bebe: 2, invitaAdulto: 3, invitaNino: 1 });
    expect(c.invitacionEvento).toBe(3 * 86.5 + 35);
    expect(c.adultosResto).toBe(114 * 86.5);
    expect(c.ninosResto).toBe(3 * 35);
    expect(c.adultosResto + c.ninosResto + c.invitacionEvento).toBe(c.adultos + c.ninos);
    expect(c.total).toBe(costeLocal(aPagar, { adulto: 117, nino: 4, bebe: 2 }).total);
  });
});

describe("invitacionesDelEvento (v103): un apunte por familia que invita el evento", () => {
  const invitados = [
    { id: "j", apellido: "Barrios", nombre: "Jacob", grupoFamiliar: "Barrios", confirmado: true, pagado: true, invitaEvento: true, anioNacimiento: "1980" },
    { id: "l", apellido: "Barrios", nombre: "Lucía", grupoFamiliar: "Barrios", confirmado: true, pagado: true, invitaEvento: true, anioNacimiento: "2020" },
    { id: "b", apellido: "Barrios", nombre: "Bebé", grupoFamiliar: "Barrios", confirmado: true, pagado: true, invitaEvento: true, anioNacimiento: "2025" },
    { id: "a", apellido: "Abreu", nombre: "Ana", confirmado: true, pagado: true, invitaEvento: true, anioNacimiento: "1990" },
    { id: "x", apellido: "Abreu", nombre: "Sin confirmar", confirmado: false, invitaEvento: true, anioNacimiento: "1990" },
    { id: "o", apellido: "Gatell", nombre: "Juan", confirmado: true, pagado: true, anioNacimiento: "1970" },
    { id: "d", apellido: "Brown", nombre: "DJ", zona: "DJ", confirmado: true, invitaEvento: true, anioNacimiento: "1985" },
  ];

  it("el DJ el primero y aparte; luego cada familia con sus nombres, sus adultos y niños y lo que cobra el local (los bebés no cuestan)", () => {
    expect(invitacionesDelEvento(invitados, evento, { adulto: 86.5, nino: 35 })).toEqual([
      { clave: "\u0000dj", dj: true, familia: "", nombres: ["DJ"], adulto: 1, nino: 0, importe: 86.5 },
      { clave: "abreu", dj: false, familia: "Abreu", nombres: ["Ana"], adulto: 1, nino: 0, importe: 86.5 },
      { clave: "barrios", dj: false, familia: "Barrios", nombres: ["Jacob", "Lucía"], adulto: 1, nino: 1, importe: 121.5 },
    ]);
  });

  it("un DJ sin el regalo no tiene apunte: paga como cualquiera (v103.2)", () => {
    const sinRegalo = invitados.map((g) => (g.zona === "DJ" ? { ...g, invitaEvento: null } : g));
    expect(invitacionesDelEvento(sinRegalo, evento, { adulto: 1, nino: 1 }).some((f) => f.dj)).toBe(false);
  });

  it("sus apuntes suman lo mismo que la invitación del evento en costeLocal", () => {
    const personas = personasDelLocal(invitados, evento);
    expect(personas).toMatchObject({ invitaAdulto: 3, invitaNino: 1 });
    const porPersona = { adulto: 86.5, nino: 35 };
    const total = invitacionesDelEvento(invitados, evento, porPersona).reduce((s, f) => s + f.importe, 0);
    expect(total).toBe(costeLocal({ partidas: [{ id: "1", concepto: "Menú", adulto: "86,50", nino: "35" }], otros: [] }, personas).invitacionEvento);
  });

  it("no traen dinero, el DJ tampoco: fuera de lo recaudado", () => {
    const d = desgloseRecaudado(invitados, evento);
    expect(d.adulto).toEqual({ personas: 1, importe: 47 });
    expect(d.invitaEvento).toEqual({ personas: 4 });
  });

  it("sin nombres (quien solo repasa las cifras), una sola línea con todos", () => {
    const sinNombres = invitados.map(({ id, confirmado, pagado, invitaEvento, anioNacimiento, zona }) => ({ id, confirmado, pagado, invitaEvento, anioNacimiento, zona }));
    expect(invitacionesDelEvento(sinNombres, evento, { adulto: 10, nino: 5 })).toEqual([
      { clave: "\u0000dj", dj: true, familia: "", nombres: [], adulto: 1, nino: 0, importe: 10 },
      { clave: "", dj: false, familia: "", nombres: [], adulto: 2, nino: 1, importe: 25 },
    ]);
  });
});

describe("cuentaDelLocal (v93.1): la cuenta para pagarle, partida a partida", () => {
  it("cada partida con sus adultos y sus niños; lo demás del local; el total, el mismo de «A pagar»", () => {
    const aPagar = {
      partidas: [
        { id: "1", concepto: "Cóctel", adulto: "15", nino: "8" },
        { id: "2", concepto: "Cena", adulto: "55", nino: "25" },
        { id: "3", concepto: "Tarta de boda", adulto: "6,50", nino: "" },
      ],
      otros: [{ id: "4", concepto: "Montaje", importe: "200" }],
      dj: "600",
    };
    const personas = { adulto: 98, nino: 14, bebe: 3, sinAnio: 0 };
    const cuenta = cuentaDelLocal(aPagar, personas);
    expect(cuenta.partidas).toEqual([
      { id: "1", concepto: "Cóctel", adulto: 15, nino: 8, adultos: 1470, ninos: 112, total: 1582 },
      { id: "2", concepto: "Cena", adulto: 55, nino: 25, adultos: 5390, ninos: 350, total: 5740 },
      { id: "3", concepto: "Tarta de boda", adulto: 6.5, nino: 0, adultos: 637, ninos: 0, total: 637 },
    ]);
    expect(cuenta.otros).toEqual([{ id: "4", concepto: "Montaje", importe: 200 }]);
    // Sin el DJ (eso no es del local): 1582 + 5740 + 637 + 200.
    expect(cuenta.total).toBe(8159);
    expect(cuenta.total).toBe(costeLocal(aPagar, personas).total);
  });
});

describe("resumenAPagar", () => {
  it("entra = recaudado + propinas; sale = local + DJ + tus gastos; y lo que sobra", () => {
    const ev = { ...evento, aPagar: { partidas: [{ id: "1", concepto: "Menú", adulto: "80", nino: "40" }], otros: [], dj: "600" } };
    const invitados = [
      { confirmado: true, anioNacimiento: "1980" },
      { confirmado: true, anioNacimiento: "1982" },
      { confirmado: true, anioNacimiento: "2020" },
    ];
    const r = resumenAPagar({ evento: ev, invitados, gastos: [{ importe: "100" }, { importe: "80,50" }], recaudado: 1000, propinas: 20 });
    expect(r.local.total).toBe(200);
    expect(r.dj).toBe(600);
    expect(r.tusGastos).toBe(180.5);
    expect(r.entra).toBe(1020);
    expect(r.sale).toBe(980.5);
    expect(r.diferencia).toBe(39.5);
  });
  it("sin nada apuntado, sale solo lo de tus gastos (como el balance de antes)", () => {
    const r = resumenAPagar({ evento, invitados: [], gastos: [{ importe: "50" }], recaudado: 100, propinas: 0 });
    expect(r.sale).toBe(50);
    expect(r.diferencia).toBe(50);
  });
});

describe("limpiarLocal", () => {
  it("quita las filas vacías y limpia los textos", () => {
    const { valor, aviso } = limpiarLocal(
      {
        partidas: [
          { id: "1", concepto: " Menú ", adulto: "65 ", nino: "30" },
          { id: "2", concepto: "", adulto: "", nino: "" },
        ],
        otros: [{ id: "3", concepto: "Montaje", importe: "200 €" }, { id: "4", concepto: " ", importe: "" }],
      },
      { dj: "600" }
    );
    expect(aviso).toBe("");
    expect(valor).toEqual({ partidas: [{ id: "1", concepto: "Menú", adulto: "65", nino: "30" }], otros: [{ id: "3", concepto: "Montaje", importe: "200" }], dj: "600", propinas: [] });
  });
  it("una partida sin nombre o con un precio que no es un número no se guarda", () => {
    const actual = { partidas: [], otros: [], dj: "" };
    expect(limpiarLocal({ partidas: [{ id: "1", concepto: "", adulto: "65", nino: "" }], otros: [] }, actual)).toEqual({ valor: actual, aviso: expect.stringContaining("falta el nombre") });
    expect(limpiarLocal({ partidas: [{ id: "1", concepto: "Tarta", adulto: "seis", nino: "" }], otros: [] }, actual).aviso).toContain("«Tarta»");
    // «1.250» sería 1,25 € al sumar: se pide sin puntos.
    expect(limpiarLocal({ partidas: [], otros: [{ id: "2", concepto: "Sala", importe: "1.250" }] }, actual).aviso).toContain("«Sala»");
  });
});

describe("lo que el local descuenta o invita, en negativo (v115.5)", () => {
  it("en «Otros del local» se acepta con el signo menos de cualquier teclado; en el precio por persona, no", () => {
    const actual = { partidas: [], otros: [], dj: "" };
    const otros = (importe) => limpiarLocal({ partidas: [], otros: [{ id: "1", concepto: "Invitación del local", importe }] }, actual);
    expect(otros("-84").valor.otros[0].importe).toBe("-84");
    expect(otros("−84").valor.otros[0].importe).toBe("-84");
    expect(otros("- 84,50 €").valor.otros[0].importe).toBe("-84,50");
    expect(otros("84-").aviso).toContain("−84");
    expect(limpiarLocal({ partidas: [{ id: "1", concepto: "Menú", adulto: "-60", nino: "" }], otros: [] }, actual).aviso).toContain("«Menú»");
    expect(conDj(actual, "-600").aviso).toContain("DJ");
  });
  it("resta del local, y sale como su propio apunte; los cargos, juntos", () => {
    const aPagar = { partidas: [{ id: "1", concepto: "Menú", adulto: "42", nino: "20" }], otros: [{ id: "2", concepto: "Montaje", importe: "100" }, { id: "3", concepto: "Invitación del local", importe: "-84" }], dj: "" };
    const local = costeLocal(aPagar, { adulto: 10, nino: 0 });
    expect(local.otros).toBe(16);
    expect(local.cargos).toBe(100);
    expect(local.descuentos).toEqual([{ id: "3", concepto: "Invitación del local", importe: -84 }]);
    expect(local.total).toBe(420 + 16);
    expect(cuentaDelLocal(aPagar, { adulto: 10, nino: 0 }).total).toBe(436);
  });
});

describe("conDj", () => {
  it("guarda el número y deja lo demás", () => {
    const actual = { partidas: [{ id: "1", concepto: "Menú", adulto: "65", nino: "" }], otros: [], dj: "" };
    expect(conDj(actual, " 600 ")).toEqual({ valor: { ...actual, dj: "600", propinas: [] }, aviso: "" });
    expect(conDj(actual, "")).toEqual({ valor: { ...actual, dj: "", propinas: [] }, aviso: "" });
    expect(conDj(actual, "seiscientos")).toEqual({ valor: actual, aviso: expect.stringContaining("DJ") });
  });
});

describe("desgloseRecaudado (v94.5: cuántos pagaron como adultos y como niños)", () => {
  it("los pagados por su edad, sin quien invita el evento (el DJ); los bebés, todos los confirmados; la suma es «Recaudado»", () => {
    const invitados = [
      { id: "a", confirmado: true, pagado: true, anioNacimiento: "1980" },
      { id: "s", confirmado: true, pagado: true, anioNacimiento: "" }, // sin año: adulto
      { id: "n", confirmado: true, pagado: true, anioNacimiento: "2020" },
      { id: "np", confirmado: true, pagado: false, anioNacimiento: "2021" }, // niño sin pagar
      { id: "b", confirmado: true, pagado: false, anioNacimiento: "2025" },
      { id: "dj", confirmado: true, pagado: true, anioNacimiento: "1975", zona: "DJ", invitaEvento: true },
      { id: "x", confirmado: false, pagado: true, anioNacimiento: "1990" },
    ];
    const d = desgloseRecaudado(invitados, evento);
    expect(d.adulto).toEqual({ personas: 2, importe: 94 });
    expect(d.nino).toEqual({ personas: 1, importe: 35 });
    expect(d.bebe).toEqual({ personas: 1 });
    expect(d.precioAdulto).toBe(47);
    expect(d.precioNino).toBe(35);
    const recaudado = invitados.filter((g) => g.confirmado && g.pagado).reduce((s, g) => s + importeEsperadoInvitado(g, evento), 0);
    expect(d.adulto.importe + d.nino.importe).toBe(recaudado);
  });
});

// v116 (él: «ya me han dado propina y no tengo cómo registrar esa entrada»).
describe("propinas que llegan aparte, sin acuse (v116)", () => {
  const actual = { partidas: [{ id: "1", concepto: "Menú", adulto: "42", nino: "" }], otros: [], dj: "600" };
  it("se apuntan con día, de quién (si se quiere) e importe", () => {
    const { valor, aviso } = conPropina(actual, { id: "p1", fecha: "2026-12-08", deQuien: " Familia Pérez ", importe: "20 €" });
    expect(aviso).toBe("");
    expect(valor.propinas).toEqual([{ id: "p1", fecha: "2026-12-08", deQuien: "Familia Pérez", importe: "20" }]);
    expect(valor.dj).toBe("600");
    expect(conPropina(actual, { id: "p2", fecha: "2026-12-08", deQuien: "", importe: "7,50" }).valor.propinas[0].importe).toBe("7,50");
  });
  it("sin importe, a cero o sin día, no se apunta y dice por qué", () => {
    for (const importe of ["", "0", "veinte", "5-"]) {
      expect(conPropina(actual, { id: "p", fecha: "2026-12-08", importe })).toEqual({ valor: actual, aviso: expect.stringContaining("importe") });
    }
    expect(conPropina(actual, { id: "p", fecha: "", importe: "20" }).aviso).toContain("día");
  });
  it("guardar lo del local o lo del DJ no las pierde; y se borran", () => {
    const conUna = conPropina(actual, { id: "p1", fecha: "2026-12-08", importe: "20" }).valor;
    expect(limpiarLocal({ partidas: conUna.partidas, otros: [] }, conUna).valor.propinas).toHaveLength(1);
    expect(conDj(conUna, "650").valor.propinas).toHaveLength(1);
    expect(sinPropina(conUna, "p1")).toEqual({ valor: { ...conUna, propinas: [] }, aviso: "" });
  });
  it("suman en «Propinas» y en lo que entra, por fecha", () => {
    const aPagar = { propinas: [{ id: "b", fecha: "2026-12-08", importe: "10" }, { id: "a", fecha: "2026-12-01", importe: "20,50" }] };
    expect(propinasSueltas(aPagar)).toEqual({ lista: [aPagar.propinas[1], aPagar.propinas[0]], total: 30.5 });
    const r = resumenAPagar({ evento: { ...evento, aPagar }, invitados: [], gastos: [], recaudado: 100, propinas: 6 });
    expect(r.propinas).toBe(36.5);
    expect(r.entra).toBe(136.5);
    expect(r.diferencia).toBe(136.5);
  });
});

// v116.2 (él: «otro asiento que corrige un asiento anterior; así no hay que
// tocar todo lo que ya está registrado»); v116.3 (él: «que me permitieras
// poner en el importe un menos delante»).
describe("corrección de propinas: el mismo asiento, con un menos delante (v116.3)", () => {
  const actual = { partidas: [], otros: [], dj: "" };
  it("en negativo, con el menos de cualquier teclado, y con su motivo en el concepto", () => {
    const { valor, aviso } = conPropina(actual, { id: "c1", fecha: "2026-12-08", deQuien: " Propina contada de más ", importe: "−10" });
    expect(aviso).toBe("");
    expect(valor.propinas).toEqual([{ id: "c1", fecha: "2026-12-08", deQuien: "Propina contada de más", importe: "-10" }]);
    expect(conceptoPropinaSuelta(valor.propinas[0])).toBe("Propina contada de más");
    expect(conPropina(actual, { id: "c", fecha: "2026-12-08", deQuien: "", importe: "-10" }).aviso).toContain("motivo");
  });
  it("las de la v116.2, con su nota, se siguen leyendo", () => {
    expect(conceptoPropinaSuelta({ correccion: true, nota: "x", importe: "-10" })).toBe("Corrección: x");
  });
  it("resta en «Propinas» y en lo que entra", () => {
    const aPagar = { propinas: [{ id: "c1", fecha: "2026-12-08", deQuien: "x", importe: "-10" }] };
    const r = resumenAPagar({ evento: { ...evento, aPagar }, invitados: [], gastos: [], recaudado: 100, propinas: 30 });
    expect(r.propinas).toBe(20);
    expect(r.entra).toBe(120);
  });
});
