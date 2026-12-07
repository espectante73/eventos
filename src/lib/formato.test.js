import { describe, it, expect } from "vitest";
import { cuentaAtrasEvento, valorDireccion, formatearFecha, fechaImpresa, formatearDiaSemana, ordenarPorApellidoNombre, parsePrecio, listaConY, valorFechaEvento, TEXTO_SIN_FECHA, euros, paraBuscar, contiene, formatearTiempo } from "./formato";

describe("formatearFecha", () => {
  it("convierte ISO a formato largo en español", () => {
    expect(formatearFecha("2026-11-13")).toBe("13 noviembre 2026");
  });
  it("devuelve tal cual si no reconoce el formato", () => {
    expect(formatearFecha("")).toBe("");
    expect(formatearFecha("13/11/2026")).toBe("13/11/2026");
    expect(formatearFecha("2026-99-13")).toBe("2026-99-13");
  });
});

// v102 (él): la fecha impresa en sobres y tarjetas, «11 diciembre 2026».
describe("fechaImpresa", () => {
  it("la del evento, escrita larga", () => {
    expect(fechaImpresa({ fecha: "2026-12-11" })).toBe("11 diciembre 2026");
  });
  it("sin fecha, o sin confirmar (o oculta en el tablón), no se imprime: una provisional no va al papel", () => {
    expect(fechaImpresa({ fecha: "" })).toBe("");
    expect(fechaImpresa(null)).toBe("");
    expect(fechaImpresa({ fecha: "2026-12-11", fechaSinConfirmar: true })).toBe("");
    expect(fechaImpresa({ fecha: "2026-12-11", tablonOcultarFecha: true })).toBe("");
  });
});

describe("formatearDiaSemana", () => {
  it("calcula el día de la semana en español, en UTC", () => {
    expect(formatearDiaSemana("2026-11-13")).toBe("Viernes"); // boda real
  });
  it("devuelve vacío si no reconoce el formato", () => {
    expect(formatearDiaSemana("")).toBe("");
    expect(formatearDiaSemana("13/11/2026")).toBe("");
  });
});

describe("ordenarPorApellidoNombre", () => {
  it("ordena por apellido y, en empate, por nombre — sin mutar el original", () => {
    const original = [
      { apellido: "Zeta", nombre: "Ana" },
      { apellido: "Alba", nombre: "Zoe" },
      { apellido: "Alba", nombre: "Ana" },
    ];
    const copia = [...original];
    const resultado = ordenarPorApellidoNombre(original);
    expect(resultado.map((g) => `${g.apellido} ${g.nombre}`)).toEqual([
      "Alba Ana",
      "Alba Zoe",
      "Zeta Ana",
    ]);
    expect(original).toEqual(copia); // no se toca el array de entrada
  });
});

describe("parsePrecio", () => {
  it("admite coma decimal y limpia símbolos", () => {
    expect(parsePrecio("35,50 €")).toBe(35.5);
    expect(parsePrecio("40")).toBe(40);
    expect(parsePrecio("")).toBe(0);
    expect(parsePrecio(null)).toBe(0);
    expect(parsePrecio("abc")).toBe(0);
  });
});

describe("listaConY", () => {
  it("junta con comas y un 'y' final, como en una frase", () => {
    expect(listaConY([])).toBe("");
    expect(listaConY(["Ana"])).toBe("Ana");
    expect(listaConY(["Ana", "Bea"])).toBe("Ana y Bea");
    expect(listaConY(["Ana", "Bea", "Cris"])).toBe("Ana, Bea y Cris");
  });
});

// "Todavía no hay fecha confirmada" (usuario, 2026-09-21): su boda no
// tiene día cerrado y un "—" no explica nada. UNA definición para la
// portada y el tablón, o acabarían diciendo cosas distintas.
describe("valorFechaEvento", () => {
  it("con fecha, día de la semana y fecha", () => {
    expect(valorFechaEvento({ fecha: "2026-11-27" })).toEqual(["Viernes", "27 noviembre 2026"]);
  });

  it("marcado \"sin confirmar\", lo dice — aunque haya fecha escrita", () => {
    expect(valorFechaEvento({ fecha: "2026-11-27", fechaSinConfirmar: true })).toBe(TEXTO_SIN_FECHA);
  });

  it("sin fecha y sin marcar, una raya: no es lo mismo \"no la he puesto\" que \"no la hay\"", () => {
    expect(valorFechaEvento({ fecha: "" })).toBe("—");
    expect(valorFechaEvento(undefined)).toBe("—");
  });

  it("la fecha escrita NO se borra: el año hace falta para los aniversarios", () => {
    const evento = { fecha: "2026-11-27", fechaSinConfirmar: true };
    expect(valorFechaEvento(evento)).toBe(TEXTO_SIN_FECHA);
    expect(evento.fecha).toBe("2026-11-27");
  });
});

// Un importe, igual en toda la app (él, v61.4).
describe("euros", () => {
  const sinRaros = (t) => t.replace(/\s/g, " ");
  it("como en España: el símbolo detrás y, sin céntimos, sin decimales", () => {
    expect(sinRaros(euros(47))).toBe("47 €");
    expect(sinRaros(euros(110))).toBe("110 €");
  });
  it("con céntimos, con coma y dos decimales", () => {
    expect(sinRaros(euros(47.5))).toBe("47,50 €");
    expect(sinRaros(euros("35,5"))).toBe("35,50 €");
  });
  it("vacío o raro, cero", () => {
    expect(sinRaros(euros(undefined))).toBe("0 €");
    expect(sinRaros(euros("abc"))).toBe("0 €");
  });
});

describe("la cuenta atrás del tablón (v69.1)", () => {
  const hoy = new Date(Date.UTC(2026, 9, 18, 10));
  const evento = { fecha: "2026-12-11" };
  it("los días que faltan, en plural y en singular", () => {
    expect(cuentaAtrasEvento(evento, hoy)).toEqual({ hoy: false, arriba: "Faltan", numero: "54", abajo: "días" });
    expect(cuentaAtrasEvento({ fecha: "2026-10-19" }, hoy)).toEqual({ hoy: false, arriba: "Falta", numero: "1", abajo: "día" });
  });
  it("el mismo día, «¡Es hoy!»; después, nada", () => {
    expect(cuentaAtrasEvento({ fecha: "2026-10-18" }, hoy)).toMatchObject({ hoy: true, numero: "¡Es hoy!" });
    expect(cuentaAtrasEvento({ fecha: "2026-10-17" }, hoy)).toBeNull();
  });
  it("sin fecha confirmada no cuenta: sería contar hacia una provisional", () => {
    expect(cuentaAtrasEvento({ ...evento, fechaSinConfirmar: true }, hoy)).toBeNull();
    expect(cuentaAtrasEvento({ ...evento, tablonOcultarFecha: true }, hoy)).toBeNull();
    expect(cuentaAtrasEvento({ fecha: "" }, hoy)).toBeNull();
  });
});

describe("valorDireccion (Portada y tablón, v69.3)", () => {
  it("en dos líneas, partida en la primera coma; sin coma, en una", () => {
    expect(valorDireccion("Ctra. el Amparo 190, 38430 Icod de los Vinos")).toEqual(["Ctra. el Amparo 190", "38430 Icod de los Vinos"]);
    expect(valorDireccion("Calle Real 3")).toBe("Calle Real 3");
    expect(valorDireccion("")).toBe("");
  });
});

// v78.3 (él): «no me encuentra a la familia N´gabu».
describe("buscar", () => {
  it("sin mayúsculas, tildes ni comillas o apóstrofos", () => {
    expect(paraBuscar("  N’Gabú  Ruiz ")).toBe("ngabu ruiz");
    for (const escrito of ["N´gabu", "n'gabu", "Ngabu", "N`gabu", "N‘gabu"]) {
      expect(contiene("N’gabu, Ama", escrito)).toBe(true);
      expect(contiene("N'gabu, Ama", escrito)).toBe(true);
    }
    expect(contiene("Peña, José", "pena jose")).toBe(true);
    expect(contiene("Peña, José", "pena, jose")).toBe(true);
    expect(contiene("Peña, José", "jose pena")).toBe(false);
  });
});

describe("formatearTiempo (la música y el vídeo de Multimedia)", () => {
  it("minutos y segundos, sin negativos ni basura", () => {
    expect(formatearTiempo(65.7)).toBe("1:05");
    expect(formatearTiempo(0)).toBe("0:00");
    expect(formatearTiempo(-3)).toBe("0:00");
    expect(formatearTiempo(null)).toBe("0:00");
  });
});
