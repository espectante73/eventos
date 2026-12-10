// Cronograma y Contabilidad, DIBUJADAS de verdad.
//
// Las otras dos que faltaban tras la Lista de invitados y la pantalla del
// colaborador: el Cronograma porque es la que más se toca, y Cuentas
// porque ahí hay dinero.
//
// El dibujo del Cronograma (CronogramaVertical) tiene sus propias pruebas;
// aquí se comprueba que la VENTANA se puede abrir y lo lleva dentro.
import { describe, it, expect, vi } from "vitest";
import { act } from "react";
import { dibujarYSoltar, montar } from "../../pruebas/dibujar";
import { ROL_FAMILIAR } from "../../lib/rolFamiliar";
import { euros, fechaCorta } from "../../lib/formato";

// El acuse se dibuja en un <canvas>, que aquí no existe: lo que pinta ya
// tiene sus pruebas (lib/acuseImagen.test.js). Aquí, la ventana.
vi.mock("../../lib/acuseImagen", () => ({ generarPdfAcuse: async () => "data:application/pdf;base64,QUJD" }));

const { VentanaConfigCronograma } = await import("./VentanaConfigCronograma");
const { VentanaCuentas } = await import("./VentanaCuentas");

const evento = {
  fecha: "2026-11-13",
  precioAdulto: "45",
  precioNino: "20",
  edadNinoDesde: "3",
  edadNinoHasta: "12",
  cronogramaHoraInicio: "18:00",
  cronogramaBloques: [
    { texto: "Recepción", duracionMin: 15 },
    { texto: "Cóctel", duracionMin: 30 },
    { texto: "Cena", duracionMin: 90 },
    { texto: "Baile", duracionMin: 140 },
    { texto: "Final", duracionMin: 10 },
  ],
  rolesTrabajoResponsables: { Acomodador: "g2" },
};

const invitados = [
  { id: "g1", nombre: "Jacob", apellido: "Barrios", grupoFamiliar: "Barrios01", rolFamiliar: ROL_FAMILIAR.SUELTO, colaboradorId: "c1", confirmado: true, pagado: true, anioNacimiento: "1990", rolesTrabajo: ["Acomodador"] },
  { id: "g2", nombre: "Omar", apellido: "Pacheco", grupoFamiliar: "Pacheco01", rolFamiliar: ROL_FAMILIAR.ESPOSO, colaboradorId: "c1", confirmado: true, pagado: false, anioNacimiento: "1985", rolesTrabajo: ["Acomodador"] },
  { id: "g3", nombre: "Lucía", apellido: "Pacheco", grupoFamiliar: "Pacheco01", rolFamiliar: ROL_FAMILIAR.HIJO, colaboradorId: "c1", confirmado: true, pagado: false, anioNacimiento: "2018", rolesTrabajo: [] },
];

const colaboradores = [{ id: "c1", nombre: "Barrios, Jacob", invitadoId: "g1", email: "j@j.com", permisos: [] }];

const data = {
  evento,
  persistEvento: () => {},
  colaboradores,
  invitados,
  gastos: [{ id: "x1", concepto: "Flores", categoria: "Decoración", importe: "120", pagado: false }],
  persistGastos: () => {},
  confirmarEntregaColaborador: () => {},
  reenviarAcuseColaborador: () => {},
  deshacerEntregaColaborador: () => {},
};

describe("el Cronograma se puede dibujar", () => {
  const dibujar = (extra = {}) =>
    dibujarYSoltar(<VentanaConfigCronograma data={{ ...data, ...extra }} ventana={null} />);

  it("con sus bloques", () => {
    const html = dibujar();
    expect(html).toContain("Inicio");
    // El fin estimado, al lado (v107.4): la suma de los bloques.
    expect(html).toContain("Fin estimado");
    expect(html).toContain("data-cronograma-vertical");
  });

  // v121.1 (él: «que solo se pueda activar el tiempo real en un solo lugar»,
  // «solo en Día del evento»): aquí ya no hay botón «Tiempo real».
  it("sin botón «Tiempo real»: se marca solo en Día del evento", () => {
    const vista = montar(<VentanaConfigCronograma data={data} ventana={null} />);
    expect(vista.contenedor.querySelector("[data-cronograma-vertical]")).not.toBeNull();
    const botones = [...vista.contenedor.querySelectorAll("button")].map((b) => b.textContent);
    expect(botones.some((t) => t.includes("Tiempo real"))).toBe(false);
    expect(vista.contenedor.querySelector("[data-marca-real]")).toBeNull();
    vista.desmontar();
  });

  it("recién estrenado, sin ningún bloque guardado", () => {
    expect(() => dibujar({ evento: { ...evento, cronogramaBloques: [] } })).not.toThrow();
  });

  // Aquí vivía el fallo de los nombres duplicados: la lista se armaba
  // pegando colaboradores e invitados con rol, y quien era las dos cosas
  // salía dos veces (norma 16).
  it("al desplegar «¿Quién lo atiende?», cada persona sale UNA vez", () => {
    const vista = montar(<VentanaConfigCronograma data={data} ventana={null} />);
    // Se mira en el Cóctel (la Recepción tiene su propia prueba abajo).
    // ⚠️ El primer <select> de la ventana es la hora de inicio, no el
    // bloque: se busca por lo que lleva dentro.
    const elegirBloque = [...vista.contenedor.querySelectorAll("select")].find((sel) =>
      sel.textContent.includes("Cóctel")
    );
    vista.elegir(elegirBloque, "1");
    const desplegar = [...vista.contenedor.querySelectorAll("button")].find((b) =>
      b.textContent.includes("¿Quién lo atiende?")
    );
    expect(desplegar).toBeTruthy();
    vista.pulsar(desplegar);
    const html = vista.html;
    vista.desmontar();
    const veces = (html.match(/Barrios, Jacob/g) || []).length;
    expect(veces).toBe(1);
    // Y con su papel al lado, no en una fila aparte.
    expect(html).toContain("Acomodador");
  });

  // v95.7 (él: «ahora tenemos un sistema de acreditación en la puerta con
  // QR y lo hará un acomodador; lo pueden acompañar otros acomodadores»):
  // la Recepción ya no es automática; se elige como cualquier bloque.
  it("en la Recepción se elige quién la atiende, como en cualquier bloque (ya no es automática)", () => {
    const vista = montar(<VentanaConfigCronograma data={data} ventana={null} />);
    const desplegar = [...vista.contenedor.querySelectorAll("button")].find((b) =>
      b.textContent.includes("¿Quién lo atiende?")
    );
    vista.pulsar(desplegar);
    const html = vista.html;
    vista.desmontar();
    expect(html).not.toContain("Automático");
    expect(html).toContain("Interno");
    expect(html).toContain("Pacheco, Omar");
    expect((html.match(/type="checkbox"/g) || []).length).toBeGreaterThanOrEqual(2);
  });
});

describe("Contabilidad se puede dibujar", () => {
  const dibujar = (extra = {}) =>
    dibujarYSoltar(<VentanaCuentas data={{ ...data, ...extra }} onCerrar={() => {}} />);

  it("con sus tres partes plegadas", () => {
    expect(dibujar()).toContain("Contabilidad");
  });

  it("sin gastos y sin colaboradores tampoco se cae", () => {
    expect(() => dibujar({ gastos: [], colaboradores: [] })).not.toThrow();
  });

  it("al abrir cada parte", () => {
    for (const titulo of ["Resumen", "A pagar", "Recaudado por colaborador", "1 gasto"]) {
      const vista = montar(<VentanaCuentas data={data} onCerrar={() => {}} />);
      const boton = [...vista.contenedor.querySelectorAll("button")].find((b) =>
        b.textContent.includes(titulo)
      );
      if (boton) expect(() => vista.pulsar(boton)).not.toThrow();
      vista.desmontar();
    }
  });
  // v84.8 (él): la cantidad final, con los sin confirmar como adultos; y sin
  // el texto de explicación al pie, que quitó por lioso.
  it("el Resumen dice lo previsto a recoger: confirmados con su edad y sin confirmar como adultos", () => {
    const conPendiente = [...invitados, { id: "g4", nombre: "Ana", apellido: "Sierra", grupoFamiliar: "Sierra01", confirmado: false, anioNacimiento: "2018" }];
    const vista = montar(<VentanaCuentas data={{ ...data, invitados: conPendiente }} onCerrar={() => {}} />);
    vista.pulsar([...vista.contenedor.querySelectorAll("button")].find((b) => b.textContent.includes("Resumen")));
    const texto = vista.contenedor.textContent;
    // 45 + 45 + 20 (la niña, con su edad) + 45 (sin confirmar, como adulta).
    expect(texto).toContain(`${euros(155)}Previsto a recoger`);
    expect(texto).not.toContain("Lo que entra");
    // Arriba, antes que las otras cuatro (v84.9).
    expect(texto.indexOf("Previsto a recoger")).toBeLessThan(texto.indexOf("Recaudado"));
    vista.desmontar();
  });
  // v85.9 (él): la propina «es parte de la contabilidad». La escribe él al
  // confirmar la recogida, sale en «Recogido» y suma al balance.
  it("las propinas de las entregas suman al balance, y cada entrega con la suya", () => {
    const conPropina = [{ ...colaboradores[0], entregas: [{ id: "e1", fecha: "2026-11-14T10:00:00Z", importe: 45, propina: 20, invitados: ["g1"] }] }];
    const vista = montar(<VentanaCuentas data={{ ...data, colaboradores: conPropina }} onCerrar={() => {}} />);
    vista.pulsar([...vista.contenedor.querySelectorAll("button")].find((b) => b.textContent.includes("Resumen")));
    let texto = vista.contenedor.textContent;
    expect(texto).toContain(`${euros(20)}Propinas`);
    // 45 recaudado + 20 de propina − 120 de gastos.
    // 45 recaudado + 20 de propina − 120 de gastos (sin precios del local ni DJ).
    expect(texto).toContain(`${euros(45 + 20 - 120)}Balance (recaudado + propinas − a pagar)`);
    vista.pulsar([...vista.contenedor.querySelectorAll("button")].find((b) => b.textContent.includes("Recaudado por colaborador")));
    vista.pulsar([...vista.contenedor.querySelectorAll("button")].find((b) => b.textContent.includes("Entregas (1)")));
    texto = vista.contenedor.textContent;
    expect(texto).toContain(`${euros(45)} + ${euros(20)} propina`);
    vista.desmontar();
  });
  // v86.1, v87 (él): arriba los que tienen algo por entregar; abajo, los
  // que lo han entregado todo.
  it("los que tienen algo por entregar, arriba; los que lo entregaron todo, abajo", () => {
    const tres = [
      { id: "c1", nombre: "Ana", email: "a@a.com", permisos: [], entregas: [{ id: "e1", fecha: "2026-11-14T10:00:00Z", importe: 45, invitados: ["g1"] }] },
      { id: "c2", nombre: "Bea", email: "b@b.com", permisos: [] },
      { id: "c3", nombre: "Ciro", email: "c@c.com", permisos: [] },
    ];
    const conPagado = [...invitados, { id: "g9", nombre: "Pepe", apellido: "Sosa", grupoFamiliar: "Sosa01", colaboradorId: "c3", confirmado: true, pagado: true, anioNacimiento: "1980" }];
    const vista = montar(<VentanaCuentas data={{ ...data, invitados: conPagado, colaboradores: tres }} onCerrar={() => {}} />);
    vista.pulsar([...vista.contenedor.querySelectorAll("button")].find((b) => b.textContent.includes("Recaudado por colaborador")));
    const orden = [...vista.contenedor.textContent.matchAll(/Recaudado por (Ana|Bea|Ciro)/g)].map((m) => m[1]);
    // Ciro tiene a Pepe por entregar; Bea, nada; Ana lo entregó todo.
    expect(orden).toEqual(["Ciro", "Bea", "Ana"]);
    vista.desmontar();
  });
  // v87 (él): una entrega nueva solo con lo cobrado desde la anterior.
  it("tras una entrega, lo que paga después sale «Por entregar» aparte", () => {
    const yeray = [{ ...colaboradores[0], entregas: [{ id: "e1", fecha: "2026-11-14T10:00:00Z", importe: 45, invitados: ["g1"] }] }];
    const pagaOmar = invitados.map((g) => (g.id === "g2" ? { ...g, pagado: true } : g));
    const vista = montar(<VentanaCuentas data={{ ...data, invitados: pagaOmar, colaboradores: yeray }} onCerrar={() => {}} />);
    vista.pulsar([...vista.contenedor.querySelectorAll("button")].find((b) => b.textContent.includes("Recaudado por colaborador")));
    expect(vista.contenedor.textContent).toContain(`Por entregar: ${euros(45)} (1 invitado)`);
    vista.desmontar();
  });
  // v88 (él): el Balance del Resumen y el «Sobran/Faltan» de «A pagar» son
  // la MISMA cuenta: con lo del local y el DJ, los dos dicen lo mismo.
  it("el Balance del Resumen es el mismo que el de «A pagar»", () => {
    const aPagar = { partidas: [{ id: "1", concepto: "Menú", adulto: "50", nino: "20" }], otros: [], dj: "100" };
    const vista = montar(<VentanaCuentas data={{ ...data, evento: { ...evento, aPagar } }} onCerrar={() => {}} />);
    // Entra 45; sale local 2 × 50 + 1 × 20 = 120, DJ 100 y gastos 120: faltan 295.
    const titulos = vista.contenedor.textContent;
    expect(titulos).toContain(`Balance ${euros(-295)}`);
    expect(titulos).toContain(`Faltan ${euros(295)}`);
    vista.pulsar([...vista.contenedor.querySelectorAll("button")].find((b) => b.textContent.includes("Resumen")));
    expect(vista.contenedor.textContent).toContain(`${euros(340)}Total a pagar`);
    vista.desmontar();
  });
  // v88.2 (él): «9 · 144 €» se leía 9.144; el número va con la palabra.
  it("el título de Gastos lleva cuántos son, y a la derecha solo el total", () => {
    const vista = montar(<VentanaCuentas data={{ ...data, gastos: [...data.gastos, { id: "x2", concepto: "Imprenta", importe: "24" }] }} onCerrar={() => {}} />);
    const texto = vista.contenedor.textContent;
    expect(texto).toContain(`2 gastos${euros(144)}`);
    expect(texto).not.toContain("2 ·");
    vista.desmontar();
  });
  it("al confirmar la entrega, la propina va junto al importe", () => {
    const vista = montar(<VentanaCuentas data={data} onCerrar={() => {}} />);
    vista.pulsar([...vista.contenedor.querySelectorAll("button")].find((b) => b.textContent.includes("Recaudado por colaborador")));
    vista.pulsar([...vista.contenedor.querySelectorAll("button")].find((b) => b.textContent.includes("Confirmar entrega")));
    const propina = vista.contenedor.querySelector('input[aria-label="Propina"]');
    expect(propina).not.toBeNull();
    expect(propina.value).toBe("");
    // En la misma pieza que su rótulo y su «€» (norma 6).
    expect(propina.parentElement.textContent).toContain("+ propina");
    vista.desmontar();
  });
});

// v88.7 (él): los gastos se ordenan tocando Fecha o Concepto, como la Lista.
// v95 (él: «la contabilidad es para repasar lo que se me escape a mí, no
// necesita nombres de personas»): la del colaborador con el permiso.
describe("Contabilidad, solo cifras", () => {
  const boton = (texto) => [...document.body.querySelectorAll("button")].find((b) => b.textContent.includes(texto));
  const conEntrega = [{ ...colaboradores[0], entregas: [{ id: "e1", fecha: "2026-11-14T10:00:00Z", importe: 45, propina: 5, invitados: ["g1"] }] }];
  const pagaOmar = invitados.map((g) => (g.id === "g2" ? { ...g, pagado: true } : g));

  it("las mismas cifras, sin un nombre de invitado y sin nada que tocar", () => {
    const vista = montar(<VentanaCuentas data={{ ...data, invitados: pagaOmar, colaboradores: conEntrega }} soloCifras onCerrar={() => {}} />);
    // Una parte abierta cada vez (norma 5): se mira cada una al abrirla.
    const vistas = {};
    for (const titulo of ["Resumen", "A pagar", "Cuenta del local", "1 gasto", "Recaudado por colaborador", "Entregas (1)"]) {
      vista.pulsar(boton(titulo));
      vistas[titulo] = document.body.textContent;
      // Los invitados (Omar y Lucía Pacheco), nunca.
      expect(vistas[titulo]).not.toMatch(/Pacheco|Omar|Lucía/);
      // Ni entregar, ni acuses, ni precios, ni gastos que tocar.
      for (const fuera of ["Confirmar entrega", "Probar acuse", "Conceptos"]) expect(boton(fuera)).toBeUndefined();
      expect(document.body.querySelector('button[title="Ver el acuse de esta entrega, sin enviarlo"], button[title^="Reenviar"], button[title^="Deshacer"], button[title="Precios del local"]')).toBeNull();
      expect(document.body.querySelectorAll("input, select")).toHaveLength(0);
    }
    expect(vistas["1 gasto"]).toContain("Flores");
    expect(vistas["Entregas (1)"]).toContain(`Por entregar: ${euros(45)} (1 invitado)`);
    expect(vistas["Entregas (1)"]).toContain(`${euros(45)} + ${euros(5)} propina`);
    vista.desmontar();
  });

  it("mientras llegan los datos, «Cargando»; si no llegan, el motivo", () => {
    const vacios = { evento: {}, invitados: [], colaboradores: [], gastos: [] };
    expect(dibujarYSoltar(<VentanaCuentas data={{ ...vacios, cargando: true }} soloCifras onCerrar={() => {}} />)).not.toContain("Resumen");
    expect(dibujarYSoltar(<VentanaCuentas data={{ ...vacios, cargando: true, motivo: "No se ha podido cargar" }} soloCifras onCerrar={() => {}} />)).toContain("No se ha podido cargar");
  });
});

// v95 (él: «el administrador los envía pero no tiene registro de lo que envió
// para poder chequear», «botón ver y que permita descargar»; y la vista previa
// «con el botón cancelar / enviar en lo alto y que ocupe la pantalla»).
describe("el acuse de una entrega, a la vista", () => {
  const boton = (texto) => [...document.body.querySelectorAll("button")].find((b) => b.textContent.includes(texto));
  const conEntrega = [{ ...colaboradores[0], entregas: [{ id: "e1", fecha: "2026-11-14T10:00:00Z", importe: 45, propina: 5, invitados: ["g1"] }] }];

  it("«Ver» lo enseña sin enviarlo, con «Descargar» arriba", async () => {
    const vista = montar(<VentanaCuentas data={{ ...data, colaboradores: conEntrega }} onCerrar={() => {}} />);
    vista.pulsar(boton("Recaudado por colaborador"));
    vista.pulsar(boton("Entregas (1)"));
    await act(async () => document.body.querySelector('button[title="Ver el acuse de esta entrega, sin enviarlo"]').click());
    const texto = document.body.textContent;
    expect(texto).toContain(`Acuse — Barrios, Jacob · ${fechaCorta("2026-11-14")}`);
    expect(boton("Descargar")).toBeDefined();
    expect(boton("Aceptar y enviar")).toBeUndefined();
    expect(texto).not.toContain("Texto del email");
    const botones = document.body.querySelector("[data-botones-acuse]");
    const pdf = document.body.querySelector('iframe[title="Vista previa del acuse"]');
    expect(botones.compareDocumentPosition(pdf) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    vista.desmontar();
  });

  it("«Probar acuse»: Cancelar y Aceptar ARRIBA, antes del email y del PDF, y a pantalla entera", async () => {
    const pagaOmar = invitados.map((g) => (g.id === "g2" ? { ...g, pagado: true } : g));
    const vista = montar(<VentanaCuentas data={{ ...data, invitados: pagaOmar }} onCerrar={() => {}} />);
    vista.pulsar(boton("Recaudado por colaborador"));
    await act(async () => boton("Probar acuse").click());
    const botones = document.body.querySelector("[data-botones-acuse]");
    expect(botones.textContent).toContain("Cancelar");
    expect(botones.textContent).toContain("Aceptar y enviar");
    const email = document.body.querySelector("[data-texto-email]");
    expect(botones.compareDocumentPosition(email) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const caja = botones.closest(".modal-flotante-caja");
    expect(caja.style.height).toContain("100dvh");
    vista.desmontar();
  });
});

describe("los gastos se ordenan tocando el título", () => {
  // Apuntados: Flores, Netlify, Imprenta (lo último, arriba).
  const gastos = [
    { id: "g1", fecha: "2026-11-02", concepto: "Netlify", importe: "19", creadoEn: "2026-11-02T10:00:00Z" },
    { id: "g2", fecha: "2026-10-29", concepto: "Imprenta", importe: "24", creadoEn: "2026-11-03T10:00:00Z" },
    { id: "g3", fecha: "2026-11-05", concepto: "Flores", importe: "30", creadoEn: "2026-11-01T10:00:00Z" },
  ];
  const conceptosEnOrden = (vista) =>
    [...vista.contenedor.querySelectorAll('select[aria-label="Concepto"]')].slice(1).map((s) => s.value);
  // El título, no el botón «Conceptos»: su texto, sin la flecha ni el nivel.
  const tocarTitulo = (vista, texto) =>
    vista.pulsar([...vista.contenedor.querySelectorAll("button")].find((b) => b.textContent.replace(/[▲▼⇅\d]/g, "") === texto));

  it("Fecha: de la más antigua a la más reciente, al revés y fuera; Concepto: de la A a la Z", () => {
    const vista = montar(<VentanaCuentas data={{ ...data, evento: { ...evento, conceptosGastos: [] }, gastos }} onCerrar={() => {}} />);
    vista.pulsar([...vista.contenedor.querySelectorAll("button")].find((b) => b.textContent.startsWith("3 gastos")));
    expect(conceptosEnOrden(vista)).toEqual(["Imprenta", "Netlify", "Flores"]);
    tocarTitulo(vista, "Fecha");
    expect(conceptosEnOrden(vista)).toEqual(["Imprenta", "Netlify", "Flores"]);
    tocarTitulo(vista, "Fecha");
    expect(conceptosEnOrden(vista)).toEqual(["Flores", "Netlify", "Imprenta"]);
    tocarTitulo(vista, "Fecha");
    tocarTitulo(vista, "Concepto");
    expect(conceptosEnOrden(vista)).toEqual(["Flores", "Imprenta", "Netlify"]);
    vista.desmontar();
  });
});
