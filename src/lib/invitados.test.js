import { describe, it, expect } from "vitest";
import {
  datosCompletos,
  contarDatosRellenados,
  totalDatosInvitado,
  conEmailDeColaborador,
  familiasSinEmail,
  emailObligatorio,
  faltanObligatorios,
  colaboradorConEmail,
  fichasIncompletasDe,
  pideDatosDeBoda,
  pideEmail,
  tieneAlergiaReal,
  calcularEdad,
  dentroDelTramo,
  enLaLlegada,
  LLEGADA,
  textoTramo,
  hayTramo,
  edadPromedio,
  importeEsperadoInvitado,
  previstoARecoger,
  FALTAS_DATOS,
  resolverColaborador,
  fichaCerradaAlColaborador,
  parseImport,
} from "./invitados";

describe("datosCompletos", () => {
  it("exige año de nacimiento Y alergias, no solo uno de los dos", () => {
    expect(datosCompletos({ anioNacimiento: "1990", alergias: "No" })).toBe(true);
    expect(datosCompletos({ anioNacimiento: "1990", alergias: "" })).toBe(false);
    expect(datosCompletos({ anioNacimiento: "", alergias: "No" })).toBe(false);
    expect(datosCompletos({})).toBe(false);
  });
});

describe("tieneAlergiaReal", () => {
  it('"No" es una respuesta explícita, no cuenta como alergia', () => {
    expect(tieneAlergiaReal({ alergias: "No" })).toBe(false);
    expect(tieneAlergiaReal({ alergias: "  " })).toBe(false);
    expect(tieneAlergiaReal({ alergias: "" })).toBe(false);
    expect(tieneAlergiaReal({})).toBe(false);
  });
  it("cualquier otro texto sí cuenta", () => {
    expect(tieneAlergiaReal({ alergias: "Frutos secos" })).toBe(true);
  });
});

describe("contarDatosRellenados", () => {
  const casado = { rolFamiliar: "esposo" };

  it("cuenta solo los campos no vacíos, sin espacios en blanco", () => {
    expect(contarDatosRellenados({}, false)).toBe(0);
    expect(contarDatosRellenados({ anioNacimiento: "1990" }, false)).toBe(1);
    expect(
      contarDatosRellenados(
        {
          ...casado,
          anioNacimiento: "1990",
          anioBoda: "",
          email: "a@a.com",
          cancion: "",
          alergias: "No",
          observaciones: "  ", // solo espacios: no cuenta como relleno
        },
        true
      )
    ).toBe(4);
  });

  // Cambio de comportamiento del 2026-09-14: la foto es la foto DE BODA,
  // así que solo suma a quien se le pide (esposo/esposa). Antes sumaba a
  // cualquiera, incluido un hijo de 8 años.
  it("la foto solo cuenta si a esa persona se le pide foto de boda", () => {
    expect(contarDatosRellenados({}, true)).toBe(0);
    expect(contarDatosRellenados(casado, true)).toBe(1);
  });
});

// v90.1 (él): al acreditar, ver quién queda. Cada filtro deja a los mismos
// que cuenta su cifra del marcador.
describe("el filtro del marcador de llegada", () => {
  const evento = { fecha: "2026-12-11" };
  const lista = [
    { id: "1", confirmado: true, pagado: true, presente: true },
    { id: "2", confirmado: true, pagado: true, presente: false },
    { id: "3", confirmado: true, pagado: false, presente: false }, // sin pagar: no se le espera
    { id: "4", confirmado: false, noAsiste: true, presente: false },
    { id: "5", confirmado: false, presente: false },
  ];
  const ids = (llegada) => lista.filter((g) => enLaLlegada(g, evento, llegada)).map((g) => g.id);
  it("«Faltan» y «Ya están» dejan a los que cuenta el marcador", () => {
    const { yaEstan, faltan } = cuentaLlegadas(lista, evento);
    expect(ids(LLEGADA.YA_ESTAN)).toEqual(["1"]);
    expect(ids(LLEGADA.FALTAN)).toEqual(["2"]);
    expect([ids(LLEGADA.YA_ESTAN).length, ids(LLEGADA.FALTAN).length]).toEqual([yaEstan, faltan]);
  });
  it("sin filtro, todos", () => {
    expect(ids("")).toEqual(["1", "2", "3", "4", "5"]);
  });
});

// v90 (él): filtrar la Lista «de tal edad a tal edad».
describe("el tramo de edad de la Lista", () => {
  const evento = { fecha: "2026-12-11" };
  it("de 60 a 90: entran los dos extremos, y nadie de fuera", () => {
    expect(dentroDelTramo("1966", evento, "60", "90")).toBe(true); // 60
    expect(dentroDelTramo("1936", evento, "60", "90")).toBe(true); // 90
    expect(dentroDelTramo("1967", evento, "60", "90")).toBe(false); // 59
    expect(dentroDelTramo("1935", evento, "60", "90")).toBe(false); // 91
  });
  it("un lado vacío es sin límite por ese lado", () => {
    expect(dentroDelTramo("1930", evento, "65", "")).toBe(true);
    expect(dentroDelTramo("2020", evento, "", "12")).toBe(true);
    expect(dentroDelTramo("2010", evento, "", "12")).toBe(false);
  });
  it("puesto al revés vale igual", () => {
    expect(dentroDelTramo("1956", evento, "90", "60")).toBe(true);
    expect(textoTramo("90", "60")).toBe("De 60 a 90 años");
  });
  it("sin tramo entra todo el mundo; con tramo, quien no tiene año no", () => {
    expect(dentroDelTramo("", evento, "", "")).toBe(true);
    expect(hayTramo("", "")).toBe(false);
    expect(dentroDelTramo("", evento, "0", "")).toBe(false);
  });
  it("un bebé de 0 años entra en «hasta 2»", () => {
    expect(dentroDelTramo("2026", evento, "", "2")).toBe(true);
  });
  it("cómo se nombra en la cabecera", () => {
    expect(textoTramo("60", "")).toBe("De 60 años o más");
    expect(textoTramo("", "12")).toBe("Hasta 12 años");
    expect(textoTramo("5", "5")).toBe("5 años");
    expect(textoTramo("", "")).toBe("");
  });
});

describe("calcularEdad", () => {
  const evento = { fecha: "2026-11-13" };
  it("calcula respecto al año del evento, no al año actual", () => {
    expect(calcularEdad("1990", evento)).toBe(36);
  });
  it("descarta valores imposibles o vacíos", () => {
    expect(calcularEdad("", evento)).toBeNull();
    expect(calcularEdad("abc", evento)).toBeNull();
    expect(calcularEdad("2200", evento)).toBeNull(); // edad negativa
  });
});

describe("edadPromedio", () => {
  const evento = { fecha: "2026-11-13" };
  it("ignora a quien no tiene edad calculable", () => {
    const invitados = [
      { anioNacimiento: "1990" }, // 36
      { anioNacimiento: "2000" }, // 26
      { anioNacimiento: "" }, // se ignora
    ];
    expect(edadPromedio(invitados, evento)).toBe(31);
  });
  it("null si nadie tiene edad calculable", () => {
    expect(edadPromedio([{ anioNacimiento: "" }], evento)).toBeNull();
    expect(edadPromedio([], evento)).toBeNull();
  });
});

describe("importeEsperadoInvitado", () => {
  // v84.2 el DJ no paga; desde la v103.2 por su regalo, como cualquiera que
  // invita el evento (él: «registrados igual»), no por su zona.
  it("quien invita el evento (el DJ también) no paga; los demás, su precio, el DJ sin regalo también", () => {
    const ev = { fecha: "2026-12-11", precioAdulto: "45", precioNino: "20", edadNinoDesde: "2", edadNinoHasta: "12" };
    expect(importeEsperadoInvitado({ anioNacimiento: "1985", zona: "DJ", invitaEvento: true }, ev)).toBe(0);
    expect(importeEsperadoInvitado({ anioNacimiento: "1985", zona: "Icod", invitaEvento: true }, ev)).toBe(0);
    expect(importeEsperadoInvitado({ anioNacimiento: "1985", zona: "Icod" }, ev)).toBe(45);
    expect(importeEsperadoInvitado({ anioNacimiento: "1985", zona: "DJ" }, ev)).toBe(45);
  });

  const evento = {
    fecha: "2026-11-13",
    edadNinoDesde: "2",
    edadNinoHasta: "12",
    precioAdulto: "50",
    precioNino: "25",
  };
  it("bebé por debajo de 'desde' no paga", () => {
    expect(importeEsperadoInvitado({ anioNacimiento: "2025" }, evento)).toBe(0);
  });
  it("entre 'desde' y 'hasta' paga precio niño", () => {
    expect(importeEsperadoInvitado({ anioNacimiento: "2020" }, evento)).toBe(25);
  });
  it("de 'hasta' en adelante paga precio adulto", () => {
    expect(importeEsperadoInvitado({ anioNacimiento: "1990" }, evento)).toBe(50);
  });
  it("sin año de nacimiento, se asume adulto", () => {
    expect(importeEsperadoInvitado({}, evento)).toBe(50);
  });
});

describe("resolverColaborador", () => {
  const colaboradores = [{ id: "c1", nombre: "Ana" }];
  it("devuelve null si no hay colaborador asignado", () => {
    expect(resolverColaborador({}, colaboradores)).toBeNull();
    expect(resolverColaborador({ colaboradorId: "no-existe" }, colaboradores)).toBeNull();
  });
  it("encuentra el colaborador por id", () => {
    expect(resolverColaborador({ colaboradorId: "c1" }, colaboradores)).toEqual(colaboradores[0]);
  });
});

describe("parseImport", () => {
  // Columnas, en orden: grupoFamiliar, apellido, nombre, colaborador, zona.
  const colaboradores = [{ id: "c1", nombre: "Ana Pérez" }];
  it("acepta filas separadas por tabulador o por coma", () => {
    const texto = "García,Pérez,Juan,Ana Pérez,Norte\nLópez\tGutiérrez\tMaría\t\tSur";
    const filas = parseImport(texto, colaboradores);
    expect(filas).toHaveLength(2);
    expect(filas[0]).toMatchObject({
      grupoFamiliar: "García",
      apellido: "Pérez",
      nombre: "Juan",
      colaboradorId: "c1",
    });
    expect(filas[1]).toMatchObject({
      grupoFamiliar: "López",
      apellido: "Gutiérrez",
      nombre: "María",
      colaboradorId: null,
    });
  });
  it("descarta filas de cabecera o sin nombre/apellido", () => {
    const texto = "Apellido,Nombre\n,SoloNombre\nSoloApellido,";
    expect(parseImport(texto, colaboradores)).toHaveLength(0);
  });
  it("empareja el nombre del colaborador sin distinguir mayúsculas", () => {
    const texto = ",Ruiz,Pedro,ana pérez,";
    const filas = parseImport(texto, colaboradores);
    expect(filas[0].colaboradorId).toBe("c1");
  });
});

// ---------- Qué se le pide a cada persona (2026-09-14) ----------
describe("pideDatosDeBoda", () => {
  it("solo se lo pide a esposo y esposa", () => {
    expect(pideDatosDeBoda({ rolFamiliar: "esposo" })).toBe(true);
    expect(pideDatosDeBoda({ rolFamiliar: "esposa" })).toBe(true);
    expect(pideDatosDeBoda({ rolFamiliar: "hijo" })).toBe(false);
    expect(pideDatosDeBoda({ rolFamiliar: "padre" })).toBe(false);
    expect(pideDatosDeBoda({ rolFamiliar: "suelto" })).toBe(false);
  });

  it("sin rol marcado tampoco se pide: el anfitrión aún no lo ha revisado", () => {
    expect(pideDatosDeBoda({ rolFamiliar: "" })).toBe(false);
    expect(pideDatosDeBoda({})).toBe(false);
  });
});

describe("pideEmail", () => {
  const evento = { fecha: "2026-11-13" };

  // v71.6 (él): desde los 16; v98, desde los 15. Con la edad que tendrá el día del evento.
  it("los 15 justos ya pueden dar email; con 14, no", () => {
    expect(pideEmail({ anioNacimiento: "2011" }, evento)).toBe(true); // 15
    expect(pideEmail({ anioNacimiento: "2012" }, evento)).toBe(false); // 14
    expect(pideEmail({ anioNacimiento: "1990" }, evento)).toBe(true);
  });

  it("al hijo de 16 o 17 no se le exige: el de la familia lo da un adulto", () => {
    const hijo = { rolFamiliar: "hijo", anioNacimiento: "2009" };
    expect(emailObligatorio(hijo, evento, { familiaSinEmail: true })).toBe(false);
  });

  // Importante: si bloqueara el email por no saber la edad, el
  // colaborador se lo encontraría cerrado ANTES de poder escribir el año.
  it("sin año de nacimiento se pide", () => {
    expect(pideEmail({}, evento)).toBe(true);
  });
});

describe("totalDatosInvitado", () => {
  const evento = { fecha: "2026-11-13" };

  // v52 (él): lo obligatorio cuenta siempre; lo demás, solo si se ha
  // rellenado. Vacío y no obligatorio no cuenta.
  it("vacío, a cualquiera se le piden solo los obligatorios: año de nacimiento y alergias", () => {
    expect(totalDatosInvitado({ rolFamiliar: "esposo", anioNacimiento: "1990" }, evento)).toBe(2);
    expect(totalDatosInvitado({ rolFamiliar: "hijo", anioNacimiento: "2015" }, evento)).toBe(2);
  });

  it("quien viene solo (S) suma el email, que para él es obligatorio", () => {
    expect(totalDatosInvitado({ rolFamiliar: "suelto", anioNacimiento: "1990" }, evento)).toBe(3);
  });

  it("lo que no es obligatorio cuenta en cuanto se rellena (y ya está relleno)", () => {
    const nino = { rolFamiliar: "hijo", anioNacimiento: "2015", alergias: "No" };
    expect(totalDatosInvitado({ ...nino, cancion: "Bamboleo", observaciones: "Silla alta" }, evento)).toBe(4);
    expect(contarDatosRellenados({ ...nino, cancion: "Bamboleo", observaciones: "Silla alta" }, "", evento)).toBe(4);
  });

  it("una alergia fuera de las tres de siempre (Melocotón) cuenta como contestada", () => {
    const casado = { rolFamiliar: "esposo", anioNacimiento: "1960", anioBoda: "1985", email: "a@a.com", alergias: "Melocotón" };
    expect(contarDatosRellenados(casado, "ruta/foto.jpg", evento)).toBe(5);
    expect(totalDatosInvitado(casado, evento, "ruta/foto.jpg")).toBe(5);
  });

  it("un invitado que es colaborador: su email de Colaboradores cuenta", () => {
    const raul = { rolFamiliar: "suelto", anioNacimiento: "1975", alergias: "No", email: "", cancion: "Bamboleo" };
    const comoColaborador = { id: "c1", invitadoId: "raul", email: "raul@ejemplo.com" };
    expect(contarDatosRellenados(raul, false, evento)).toBe(3);
    expect(contarDatosRellenados(conEmailDeColaborador(raul, comoColaborador), false, evento)).toBe(4);
    expect(totalDatosInvitado(raul, evento)).toBe(4);
    expect(conEmailDeColaborador(raul, undefined)).toBe(raul);
  });

  it("colaborador con la cuenta aún sin email: vale el de su ficha (v91.2, el DJ)", () => {
    const dj = { rolFamiliar: "suelto", anioNacimiento: "1985", alergias: "No", email: "dj@ejemplo.com" };
    expect(conEmailDeColaborador(dj, { id: "c9", invitadoId: "g9", email: "" }).email).toBe("dj@ejemplo.com");
    expect(conEmailDeColaborador(dj, { id: "c9", invitadoId: "g9", email: "otro@ejemplo.com" }).email).toBe("otro@ejemplo.com");
  });

  it("la foto de boda cuenta si está; sin ella, la ficha sigue completa", () => {
    const casada = { rolFamiliar: "esposa", anioNacimiento: "1962", anioBoda: "1985", alergias: "No" };
    expect(contarDatosRellenados(casada, "", evento)).toBe(totalDatosInvitado(casada, evento, ""));
    expect(totalDatosInvitado(casada, evento, "ruta/foto.jpg")).toBe(4);
  });

  it("con lo obligatorio contestado, la ficha sale completa: N de N", () => {
    const nino = { rolFamiliar: "hijo", anioNacimiento: "2015", alergias: "No" };
    expect(contarDatosRellenados(nino, false, evento)).toBe(totalDatosInvitado(nino, evento));
  });
});

describe("email: al menos uno por familia", () => {
  const evento = { fecha: "2026-11-13" };

  it("una familia sin ningún email de un adulto se señala; con uno basta", () => {
    const esposo = { id: "o", apellido: "Abreu", grupoFamiliar: "Abreu01", rolFamiliar: "esposo", confirmado: true, email: "" };
    const esposa = { id: "a", apellido: "Abreu", grupoFamiliar: "Abreu01", rolFamiliar: "esposa", confirmado: true, email: "" };
    const hijo = { id: "h", apellido: "Abreu", grupoFamiliar: "Abreu01", rolFamiliar: "hijo", confirmado: true, email: "hijo@a.com" };
    expect([...familiasSinEmail([esposo, esposa, hijo], [])]).toEqual(["abreu01"]);
    expect(familiasSinEmail([esposo, { ...esposa, email: "a@a.com" }, hijo], []).size).toBe(0);
  });

  it("el email de Colaboradores cuenta para la familia", () => {
    const raul = { id: "r", apellido: "Sierra", grupoFamiliar: "Sierra01", rolFamiliar: "suelto", confirmado: true, email: "" };
    expect(familiasSinEmail([raul], [{ id: "c", invitadoId: "r", email: "raul@a.com" }]).size).toBe(0);
  });

  // v50: el formulario del colaborador no guarda sin los obligatorios, y
  // el email lo es solo para quien puede darlo por la familia.
  describe("los obligatorios del formulario", () => {
    const adulto = { anioNacimiento: "1970", alergias: "No", email: "" };

    it("quien viene solo (S) siempre tiene que dar email", () => {
      expect(emailObligatorio({ ...adulto, rolFamiliar: "suelto" }, evento)).toBe(true);
    });

    it("en una familia sin email, los dos cónyuges y el padre o madre sin pareja", () => {
      for (const rol of ["esposo", "esposa", "padre"]) {
        expect(emailObligatorio({ ...adulto, rolFamiliar: rol }, evento, { familiaSinEmail: true })).toBe(true);
        expect(emailObligatorio({ ...adulto, rolFamiliar: rol }, evento, { familiaSinEmail: false })).toBe(false);
      }
    });

    it("al menor, a quien no puede darlo por la familia y al colaborador vinculado, no", () => {
      const sin = { familiaSinEmail: true };
      expect(emailObligatorio({ rolFamiliar: "hijo", anioNacimiento: "2015" }, evento, sin)).toBe(false);
      expect(emailObligatorio({ ...adulto, rolFamiliar: "hijo" }, evento, sin)).toBe(false);
      expect(emailObligatorio({ ...adulto, rolFamiliar: "" }, evento, sin)).toBe(false);
      expect(emailObligatorio({ ...adulto, rolFamiliar: "suelto" }, evento, { colaboradorVinculado: { email: "" } })).toBe(false);
    });

    it("dice qué falta, en el orden del formulario", () => {
      expect(faltanObligatorios({ rolFamiliar: "suelto" }, evento)).toEqual(["anioNacimiento", "email", "alergias"]);
      expect(faltanObligatorios({ ...adulto, rolFamiliar: "suelto", email: "no-es-un-email" }, evento)).toEqual(["email"]);
      expect(faltanObligatorios({ ...adulto, rolFamiliar: "suelto", email: "a@b.es" }, evento)).toEqual([]);
      expect(faltanObligatorios({ ...adulto, rolFamiliar: "esposo" }, evento)).toEqual([]);
    });
  });

  // v50.6: el anfitrión también es colaborador, y su sello cuenta igual.
  describe("el sello del anfitrión como colaborador", () => {
    const colaboradores = [
      { id: "c1", email: "Benito@Correo.es" },
      { id: "c2", email: "otra@correo.es" },
    ];

    it("se le reconoce por su email, sin mirar mayúsculas", () => {
      expect(colaboradorConEmail(colaboradores, "benito@correo.es")?.id).toBe("c1");
      expect(colaboradorConEmail(colaboradores, "")).toBe(null);
      expect(colaboradorConEmail(colaboradores, "nadie@correo.es")).toBe(null);
    });

    it("si su email está en dos colaboradores, en ninguno (mejor sin sello que con el de otro)", () => {
      expect(colaboradorConEmail([...colaboradores, { id: "c3", email: "benito@correo.es" }], "benito@correo.es")).toBe(null);
    });

    it("cuenta solo sus confirmados incompletos", () => {
      const invitados = [
        { id: "a", colaboradorId: "c1", confirmado: true, anioNacimiento: "", alergias: "" },
        { id: "b", colaboradorId: "c1", confirmado: false, anioNacimiento: "", alergias: "" },
        { id: "c", colaboradorId: "c2", confirmado: true, anioNacimiento: "", alergias: "" },
      ];
      const ids = fichasIncompletasDe("c1", { invitados, colaboradores, evento }).map((g) => g.id);
      expect(ids).toEqual(["a"]);
    });
  });
});


// Pagado, la ficha se cierra al colaborador; quitar el pago (una
// devolución) la vuelve a abrir, a propósito (él, v54).
describe("fichaCerradaAlColaborador", () => {
  it("cerrada con el pago, abierta sin él", () => {
    expect(fichaCerradaAlColaborador({ pagado: true })).toBe(true);
    expect(fichaCerradaAlColaborador({ pagado: false })).toBe(false);
    expect(fichaCerradaAlColaborador({})).toBe(false);
  });
});

// La foto de boda al guardar (él, v58.2): un matrimonio, con foto o «No».
describe("faltanObligatorios: la foto de boda", () => {
  const esposo = { anioNacimiento: "1980", alergias: "No", rolFamiliar: "esposo", email: "a@a.com" };
  const evento = {};
  it("sin foto y sin «No», falta", () => {
    expect(faltanObligatorios(esposo, evento, { fotoBoda: { hay: false, sinFoto: false } })).toContain("fotoBoda");
  });
  it("con foto, o con «No», no falta", () => {
    expect(faltanObligatorios(esposo, evento, { fotoBoda: { hay: true, sinFoto: false } })).not.toContain("fotoBoda");
    expect(faltanObligatorios(esposo, evento, { fotoBoda: { hay: false, sinFoto: true } })).not.toContain("fotoBoda");
  });
  it("a quien no es del matrimonio no se le pide", () => {
    expect(faltanObligatorios({ ...esposo, rolFamiliar: "hijo" }, evento, { fotoBoda: { hay: false, sinFoto: false } })).not.toContain("fotoBoda");
  });
  it("foto y año en bloque: con foto, sin año, falta el año", () => {
    const sinAnio = { ...esposo, anioBoda: "" };
    expect(faltanObligatorios(sinAnio, evento, { fotoBoda: { hay: true, sinFoto: false } })).toContain("anioBoda");
    expect(faltanObligatorios({ ...sinAnio, anioBoda: "2010" }, evento, { fotoBoda: { hay: true, sinFoto: false } })).not.toContain("anioBoda");
  });
  it("sin pedírsela (lo ya guardado, las cuentas), no cuenta", () => {
    expect(faltanObligatorios(esposo, evento)).not.toContain("fotoBoda");
  });
});

// v69.2: el marcador de llegadas (grande y el de la Lista) cuenta igual.
import { cuentaLlegadas } from "./invitados";
describe("cuentaLlegadas", () => {
  const g = (id, extra) => ({ id, confirmado: true, pagado: true, ...extra });
  const lista = [g("1", { presente: true }), g("2"), g("3", { pagado: false }), g("4", { noAsiste: true }), g("5", { confirmado: false })];
  it("espera a los confirmados que han pagado y no han dicho «No asiste»", () => {
    expect(cuentaLlegadas(lista, {})).toEqual({ esperados: 2, yaEstan: 1, faltan: 1 });
  });
  it("en Modo Pruebas, sin mirar el pago", () => {
    expect(cuentaLlegadas(lista, { modoPruebasActivo: true })).toEqual({ esperados: 3, yaEstan: 1, faltan: 2 });
  });
});

// v84.8 (él): la cantidad final que se debería recoger.
describe("previstoARecoger", () => {
  const evento = { fecha: "2026-12-11", precioAdulto: "50", precioNino: "25", edadNinoDesde: "2", edadNinoHasta: "12" };
  const lista = [
    { id: "1", confirmado: true, anioNacimiento: "1985" }, // adulto: 50
    { id: "2", confirmado: true, anioNacimiento: "2020" }, // niño: 25
    { id: "3", confirmado: true, anioNacimiento: "2025" }, // bebé: 0
    { id: "4", confirmado: true, anioNacimiento: "1980", zona: "DJ", invitaEvento: true }, // el DJ, con su regalo: 0
    { id: "5", confirmado: false, anioNacimiento: "2020" }, // sin confirmar: como adulto, 50
    { id: "6", confirmado: false }, // sin confirmar: 50
    { id: "7", confirmado: false, noAsiste: true, anioNacimiento: "1985" }, // no asiste: fuera
  ];

  it("confirmados con su edad, y los sin confirmar todos como adultos; «No asiste», fuera", () => {
    expect(previstoARecoger(lista, evento)).toEqual({ total: 175, deConfirmados: 75, deBajas: 0, deSinConfirmar: 100, sinConfirmar: 2 });
  });

  it("lo de los confirmados es lo mismo que suman importeEsperadoInvitado de cada uno", () => {
    const suma = lista.filter((g) => g.confirmado).reduce((s, g) => s + importeEsperadoInvitado(g, evento), 0);
    expect(previstoARecoger(lista, evento).deConfirmados).toBe(suma);
  });

  it("sin precio puesto, todo a 0", () => {
    expect(previstoARecoger(lista, { fecha: "2026-12-11" }).total).toBe(0);
  });
});

// v85 (él): el filtro «Datos» de la Lista, por lo que le falta a cada uno.
describe("FALTAS_DATOS", () => {
  const evento = { fecha: "2026-12-11" };
  const falta = (valor, g) => FALTAS_DATOS.find((f) => f.valor === valor).falta(g, evento);

  it("el email y el teléfono, desde los 15 (los de 15 cuentan; los de 14, no)", () => {
    expect(falta("sinEmail", { anioNacimiento: "2011", email: "" })).toBe(true);
    expect(falta("sinEmail", { anioNacimiento: "2012", email: "" })).toBe(false);
    expect(falta("sinTelefono", { anioNacimiento: "1980" })).toBe(true);
    expect(falta("sinTelefono", { anioNacimiento: "1980", telefono: "+34612345678" })).toBe(false);
  });

  it("sin año, se le piden como a un adulto, igual que en el formulario", () => {
    expect(falta("sinEmail", { email: " " })).toBe(true);
    expect(falta("sinAnio", { anioNacimiento: "" })).toBe(true);
  });

  it("las alergias faltan solo sin contestar: «No» ya es una respuesta", () => {
    expect(falta("sinAlergias", { alergias: "" })).toBe(true);
    expect(falta("sinAlergias", { alergias: "No" })).toBe(false);
  });
});

import { envioInvitacionesBloqueado, confirmadosSinMesa } from "./invitados";

describe("el candado del envío de invitaciones (v90.7)", () => {
  it("cerrado hasta «Acomodación terminada»; en Modo Pruebas, abierto", () => {
    expect(envioInvitacionesBloqueado({})).toBe(true);
    expect(envioInvitacionesBloqueado(null)).toBe(true);
    expect(envioInvitacionesBloqueado({ acomodacionTerminada: true })).toBe(false);
    expect(envioInvitacionesBloqueado({ modoPruebasActivo: true })).toBe(false);
  });

  it("cuenta los confirmados sin mesa; los «No asiste» y los sin confirmar, no", () => {
    const lista = [
      { confirmado: true, mesa: null },
      { confirmado: true, mesa: 0 },
      { confirmado: true, mesa: 3 },
      { confirmado: true, noAsiste: true, mesa: null },
      { confirmado: false, mesa: null },
    ];
    expect(confirmadosSinMesa(lista)).toBe(1);
  });
});
