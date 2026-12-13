// La Lista de invitados, DIBUJADA de verdad.
//
// Por qué existe (él, 2026-09-24): al añadir "Colaborador" al filtro de
// Función, la pantalla entera se cayó con "Algo ha fallado" en cuanto él
// pulsó "Acomodador". Ni `npm run lint` ni `npm run build` lo vieron --
// leer una constante antes de declararla es código válido y solo revienta
// al ejecutarse -- y el resto de las pruebas de este proyecto comprueban
// funciones o el texto del repositorio, nunca una pantalla.
//
// Esto es lo que faltaba: montar la sección con datos de mentira y pasar
// por CADA valor de CADA filtro. No comprueba cómo se ve (para eso sigue
// haciendo falta su captura, norma 10); comprueba que se puede ver.
import { describe, it, expect, vi } from "vitest";
import { act, useState } from "react";
import { dibujarYSoltar, montar } from "../../pruebas/dibujar";
import { SeccionInvitados } from "./SeccionInvitados";
import { ROL_FAMILIAR } from "../../lib/rolFamiliar";
import { C } from "../../theme";

// Los PDF de verdad no se fabrican aquí (jsdom no dibuja): basta saber que
// la pantalla avisa al terminar.
const pedidas = [];
vi.mock("../../lib/pdfAcomodadores", () => ({
  descargarListaAcomodadores: async ({ orden }) => (pedidas.push(orden), 3),
  archivoAcomodadores: (orden) => `acomodadores-por-${orden}.pdf`,
  ORDEN: { MESAS: "mesas", APELLIDO: "apellido" },
}));

const evento = { fecha: "2026-11-13", precioAdulto: "45", precioNino: "20", edadNinoDesde: "3", edadNinoHasta: "12" };

// Un invitado de cada clase que la lista trata distinto: colaborador con
// función, invitado con función y a secas, menor, y quien no tiene rol
// familiar todavía.
const invitados = [
  { id: "g1", nombre: "Jacob", apellido: "Barrios", grupoFamiliar: "Barrios01", zona: "Icod", rolFamiliar: ROL_FAMILIAR.SUELTO, rolesTrabajo: ["Acomodador"], confirmado: true, pagado: true, presente: false, anioNacimiento: "1990", alergias: "No", email: "j@j.com", mesa: 1 },
  { id: "g2", nombre: "Omar", apellido: "Pacheco", grupoFamiliar: "Pacheco01", zona: "Orotava", rolFamiliar: ROL_FAMILIAR.ESPOSO, rolesTrabajo: ["Acomodador"], confirmado: true, pagado: false, presente: false, anioNacimiento: "1985", anioBoda: "2010", alergias: "", email: "", mesa: null },
  { id: "g3", nombre: "Míriam", apellido: "Pacheco", grupoFamiliar: "Pacheco01", zona: "Orotava", rolFamiliar: ROL_FAMILIAR.ESPOSA, rolesTrabajo: [], confirmado: false, pagado: false, presente: false, anioNacimiento: "1988", anioBoda: "2010", alergias: "No", email: "m@m.com", mesa: null },
  { id: "g4", nombre: "Lucía", apellido: "Pacheco", grupoFamiliar: "Pacheco01", zona: "Orotava", rolFamiliar: ROL_FAMILIAR.HIJO, rolesTrabajo: [], confirmado: true, pagado: false, presente: true, anioNacimiento: "2018", alergias: "Gluten", email: "", mesa: null },
  { id: "g5", nombre: "Loly", apellido: "Abrante", grupoFamiliar: "Abrante01", zona: "", rolFamiliar: "", rolesTrabajo: [], confirmado: false, pagado: false, presente: false, anioNacimiento: "", alergias: "", email: "", mesa: null },
];

// Jacob es colaborador Y acomodador: el caso que destapó todo esto.
const colaboradores = [{ id: "c1", nombre: "Barrios, Jacob", invitadoId: "g1", email: "j@j.com", permisos: [] }];

const data = {
  evento,
  persistEvento: () => {},
  colaboradores,
  invitados,
  mesas: [{ numero: 1, capacidad: 10 }],
  persistInvitados: () => {},
  avisarColaborador: () => {},
  asistenciaEnVivo: false,
};

const FILTROS_VACIOS = {
  texto: "",
  grupoFamiliar: "",
  rolFamiliar: "",
  anioBoda: "",
  zona: "",
  colaboradorId: "",
  mesa: "",
  confirmado: "",
  datos: "",
  pagado: "",
  rolTrabajo: "",
  edadDesde: "",
  edadHasta: "",
  llegada: "",
  tablon: "",
};

function dibujar(filtros = {}) {
  return dibujarYSoltar(
    <SeccionInvitados
      data={data}
      asignarColaborador={() => null}
      ocupacionMesa={() => 1}
      panelFlotante={null}
      setPanelFlotante={() => {}}
      colaboradoresPendientes={[]}
      filtros={{ ...FILTROS_VACIOS, ...filtros }}
      setFiltros={() => {}}
      onCerrar={() => {}}
      fijo
    />
  );
}

describe("la Lista de invitados se puede dibujar", () => {
  // v65: las unidades familiares, confirmadas o no (Barrios01, Pacheco01,
  // Abrante01), para repartir las fotos del evento por familia.
  it("la cabecera cuenta las familias", () => {
    expect(dibujar()).toMatch(/>Familias<\/div><div[^>]*>3</);
  });

  // v89.6 (él, «B2 con margen»): quien ya llegó, en una pastilla verde con
  // margen; la columna «Llegó» ya no existe.
  it("quien ya llegó lleva su nombre en verde, y no hay columna «Llegó»", () => {
    const html = dibujar();
    const pastillas = [...html.matchAll(/<span data-llego=""[^>]*>(.*?)<\/span><\/span>/g)].map((m) => m[1]);
    expect(pastillas.length, "solo Lucía ha llegado").toBe(1);
    expect(pastillas[0]).toContain("Pacheco, Lucía");
    expect(html).toMatch(/data-llego=""[^>]*style="[^"]*background:/);
    expect(html).not.toContain(">Llegó<");
    expect(html).not.toContain("Ya está (");
  });

  // v89.7 (él, con su captura): en la celda, el número de la mesa grande y
  // su ocupación pequeña, sin la palabra «Mesa»; al abrirlo, lo de siempre.
  // v90.1 (él): «centra los números de la columna mesa».
  it("la mesa: el número grande y la ocupación pequeña, sin «Mesa», centrados", () => {
    const html = dibujar();
    const centro = '<span class="flex items-center justify-center gap-1 w-full">';
    expect(html).toMatch(new RegExp(`<span aria-hidden="true"[^>]*>${centro}<span style="font-size: ?18px;[^"]*">1</span><span[^>]*>\\(1/10\\)</span></span></span>`));
    expect(html).toContain("Mesa 1 (1/10)</option>");
    expect(html).toMatch(new RegExp(`<span aria-hidden="true"[^>]*>${centro}<span style="font-size: ?12px;[^"]*">Sin mesa</span></span></span>`));
  });

  it("sin ningún filtro, con todos dentro", () => {
    const html = dibujar();
    expect(html).toContain("Barrios, Jacob");
    expect(html).toContain("Abrante, Loly");
  });

  // ⚠️ El fallo real: "Cannot access ... before initialization" al entrar
  // en la rama del filtro de Función. Cada valor de cada filtro se dibuja
  // una vez; si alguno revienta, esta prueba se pone roja en vez de
  // hacerlo la pantalla de él.
  const casos = [
    ["texto", ["barrios", "pacheco", "nadie"]],
    ["grupoFamiliar", ["Barrios01"]],
    ["rolFamiliar", ["matrimonio", "esposo", "esposa", "hijo", "sin"]],
    ["anioBoda", ["con", "sin"]],
    ["zona", ["Icod", "Orotava"]],
    ["colaboradorId", ["sin", "c1"]],
    ["mesa", ["1", "sin"]],
    ["confirmado", ["si", "no"]],
    ["datos", ["si", "no", "completo", "pendiente", "sinEmail", "sinTelefono", "sinAlergias", "sinAnio"]],
    ["pagado", ["si", "no"]],
    ["rolTrabajo", ["Acomodador", "es-colaborador", "sin"]],
    ["edadDesde", ["0", "60"]],
    ["edadHasta", ["12"]],
    ["llegada", ["faltan", "yaEstan"]],
  ];

  for (const [campo, valores] of casos) {
    for (const valor of valores) {
      it(`con el filtro ${campo} = "${valor}"`, () => {
        expect(() => dibujar({ [campo]: valor })).not.toThrow();
      });
    }
  }

  // v85 (él): «de los confirmados, ¿a cuántos de 16 en adelante les falta
  // el email?». Lucía (8 años) no cuenta: a ella no se le pide.
  it("Confirmado + «Sin email»: los confirmados de 16 en adelante sin email", () => {
    const html = dibujar({ confirmado: "confirmado", datos: "sinEmail" });
    expect(html).toContain("Pacheco, Omar");
    expect(html).not.toContain("Pacheco, Lucía");
    expect(html).not.toContain("Abrante, Loly");
    // (Barrios, Jacob tiene email, pero su nombre sale igual: es colaborador.)
  });

  it("«Sin alergias», sin más filtros: confirmados o no, quien no las ha contestado", () => {
    const html = dibujar({ datos: "sinAlergias" });
    expect(html).toContain("Pacheco, Omar");
    expect(html).toContain("Abrante, Loly");
    expect(html).not.toContain("Pacheco, Míriam");
  });

  // v90 (él): «de tal edad a tal edad», sin columna. Loly no tiene año:
  // con un tramo puesto, queda fuera.
  it("el tramo de edad: de 0 a 12, solo Lucía, y arriba el tramo con su X", () => {
    const html = dibujar({ edadDesde: "0", edadHasta: "12" });
    expect(html).toContain("Pacheco, Lucía");
    expect(html).not.toContain("Pacheco, Omar");
    expect(html).not.toContain("Abrante, Loly");
    expect(html).toMatch(/>De 0 a 12 años<\/div><div[^>]*>1</);
    expect(html).toContain('aria-label="Quitar el tramo de edad"');
  });

  it("sin tramo, la edad media se puede tocar y no hay X", () => {
    const html = dibujar();
    expect(html).toMatch(/<button[^>]*title="Filtrar por tramo de edad"[^>]*>.*?>Edad media</);
    expect(html).not.toContain("Quitar el tramo de edad");
  });

  it("filtrando por Colaborador solo queda quien lo es", () => {
    const html = dibujar({ rolTrabajo: "es-colaborador" });
    expect(html).toContain("Barrios, Jacob");
    expect(html).not.toContain("Abrante, Loly");
  });

  it('"Sin función" deja fuera a quien tiene un papel del día', () => {
    const html = dibujar({ rolTrabajo: "sin" });
    expect(html).toContain("Abrante, Loly");
    // ⚠️ Aquí NO vale mirar a Jacob: su nombre sale también en el
    // desplegable de "Colaborador" de cada fila, así que estaría en el
    // html aunque su fila no se pinte. Omar es acomodador y no es
    // colaborador: solo aparece si su fila está.
    expect(html).not.toContain("Pacheco, Omar");
  });

  it("con la lista vacía tampoco se cae", () => {
    const vacio = { ...data, invitados: [], colaboradores: [], mesas: [] };
    expect(() =>
      dibujarYSoltar(
        <SeccionInvitados
          data={vacio}
          asignarColaborador={() => null}
          ocupacionMesa={() => 0}
          panelFlotante={null}
          setPanelFlotante={() => {}}
          colaboradoresPendientes={[]}
          filtros={FILTROS_VACIOS}
          setFiltros={() => {}}
          onCerrar={() => {}}
          fijo
        />
      )
    ).not.toThrow();
  });
});

// v53.8: borrar desde la Lista a quien es colaborador lo elimina del todo;
// antes de hacerlo, la pregunta lo dice con el texto del usuario.
describe("eliminar desde la Lista a quien es colaborador", () => {
  it("la pregunta avisa de que se elimina también su función de colaborador", () => {
    const vista = montar(
      <SeccionInvitados
        data={data}
        asignarColaborador={() => null}
        ocupacionMesa={() => 1}
        panelFlotante={null}
        setPanelFlotante={() => {}}
        colaboradoresPendientes={[]}
        filtros={FILTROS_VACIOS}
        setFiltros={() => {}}
        onCerrar={() => {}}
        fijo
      />
    );
    const papelera = [...document.body.querySelectorAll("button")].find(
      (b) => (b.getAttribute("aria-label") || b.title || "") === "Eliminar a Barrios, Jacob"
    );
    expect(papelera, "no encuentro la papelera de Jacob").toBeTruthy();
    vista.pulsar(papelera);
    expect(document.body.textContent).toContain(
      "Si eliminas a este colaborador desde invitados, eliminas al invitado y su función de colaborador."
    );
    vista.desmontar();
  });
});


// v99.5 (él): las fotos de una familia borrada se quedaban en «Fotos sin
// familia». Ahora se van con su última persona, y la pregunta lo dice.
describe("eliminar a la última de su familia", () => {
  const montarCon = (extra) =>
    montar(
      <SeccionInvitados
        data={{ ...data, fotosFamiliares: { Abrante01: "boda/abrante01.jpg", Pacheco01: "boda/pacheco01.jpg" }, fotosAniversario: {}, fotosBodaFinal: {}, ...extra }}
        asignarColaborador={() => null}
        ocupacionMesa={() => 1}
        panelFlotante={null}
        setPanelFlotante={() => {}}
        colaboradoresPendientes={[]}
        filtros={FILTROS_VACIOS}
        setFiltros={() => {}}
        onCerrar={() => {}}
        fijo
      />
    );
  const papeleraDe = (nombre) => [...document.body.querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === `Eliminar a ${nombre}`);

  it("la pregunta dice que también se borran sus fotos, y al decir «Sí, eliminar» se borran", async () => {
    const guardados = [];
    const borradas = [];
    const vista = montarCon({
      persistInvitados: async (lista) => (guardados.push(lista.map((g) => g.id)), null),
      borrarFotosDeFamilias: async (familias) => (borradas.push(familias), null),
    });
    vista.pulsar(papeleraDe("Abrante, Loly"));
    expect(document.body.textContent).toContain("Es la última persona de «Abrante01»: también se borran la foto de boda.");
    const si = [...document.body.querySelectorAll("button")].find((b) => b.textContent === "Sí, eliminar");
    await act(async () => si.click());
    expect(guardados).toEqual([["g1", "g2", "g3", "g4"]]);
    expect(borradas).toEqual([["Abrante01"]]);
    vista.desmontar();
  });

  it("si queda alguien de su familia, ni lo dice ni borra fotos", async () => {
    const borradas = [];
    const vista = montarCon({ persistInvitados: async () => null, borrarFotosDeFamilias: async (f) => (borradas.push(f), null) });
    vista.pulsar(papeleraDe("Pacheco, Lucía"));
    expect(document.body.textContent).not.toContain("Es la última persona de");
    const si = [...document.body.querySelectorAll("button")].find((b) => b.textContent === "Sí, eliminar");
    await act(async () => si.click());
    expect(borradas).toEqual([]);
    vista.desmontar();
  });

  it("si no se pudo guardar la Lista, las fotos no se tocan", async () => {
    const borradas = [];
    const vista = montarCon({ persistInvitados: async () => new Error("red"), borrarFotosDeFamilias: async (f) => (borradas.push(f), null) });
    vista.pulsar(papeleraDe("Abrante, Loly"));
    const si = [...document.body.querySelectorAll("button")].find((b) => b.textContent === "Sí, eliminar");
    await act(async () => si.click());
    expect(borradas).toEqual([]);
    vista.desmontar();
  });
});

// Las dos listas para acomodadores salen del Imprimir de la Lista (él,
// v54.1): sin pantalla nueva, y solo ahí, no en canciones ni alergias.
describe("Imprimir: la lista para acomodadores", () => {
  const conPanel = (panelFlotante) =>
    dibujarYSoltar(
      <SeccionInvitados
        data={data}
        asignarColaborador={() => null}
        ocupacionMesa={() => 1}
        panelFlotante={panelFlotante}
        setPanelFlotante={() => {}}
        colaboradoresPendientes={[]}
        filtros={FILTROS_VACIOS}
        setFiltros={() => {}}
        onCerrar={() => {}}
        fijo
      />
    );

  it("el botón está en el Imprimir de la lista de invitados", () => {
    expect(conPanel("tabla")).toContain("Lista para acomodadores");
  });

  it("al terminar avisa de que se han descargado y dónde están (norma 9)", async () => {
    const vista = montar(
      <SeccionInvitados
        data={data}
        asignarColaborador={() => null}
        ocupacionMesa={() => 1}
        panelFlotante="tabla"
        setPanelFlotante={() => {}}
        colaboradoresPendientes={[]}
        filtros={FILTROS_VACIOS}
        setFiltros={() => {}}
        onCerrar={() => {}}
        fijo
      />
    );
    const boton = [...document.body.querySelectorAll("button")].find((b) => b.textContent.includes("Lista para acomodadores"));
    await act(async () => boton.dispatchEvent(new MouseEvent("click", { bubbles: true })));
    // Se elige el orden (él, v111.7: «poder elegir»).
    const porMesas = [...document.body.querySelectorAll("button")].find((b) => b.textContent === "Por mesas");
    expect([...document.body.querySelectorAll("button")].some((b) => b.textContent === "Por apellido")).toBe(true);
    await act(async () => porMesas.dispatchEvent(new MouseEvent("click", { bubbles: true })));
    expect(pedidas).toEqual(["mesas"]);
    expect(document.body.textContent).toContain("Lista descargada");
    expect(document.body.textContent).toContain("acomodadores-por-mesas.pdf");
    expect(document.body.textContent).toContain("carpeta de Descargas");
    vista.desmontar();
  });

  it("y no en el de canciones ni en el de alergias", () => {
    expect(conPanel("canciones")).not.toContain("Lista para acomodadores");
    expect(conPanel("alergias")).not.toContain("Lista para acomodadores");
  });
});

// v112.1 (él: «la misma lógica de 1ª columna mesa y color invertido a la
// lista de alergias»): la mesa, primera columna, en blanco sobre oscuro, y
// con su fondo también en el papel.
describe("la lista de alergias, con la mesa primero", () => {
  const hexARgb = (h) => `rgb(${[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(", ")})`;
  it("la mesa va la primera, en color invertido, e imprime su fondo", () => {
    const conMesa = {
      ...data,
      invitados: data.invitados.map((g) => (g.id === "g4" ? { ...g, mesa: 3 } : g.id === "g1" ? { ...g, alergias: "Lactosa" } : g)),
    };
    const vista = montar(
      <SeccionInvitados
        data={conMesa}
        asignarColaborador={() => null}
        ocupacionMesa={() => 1}
        panelFlotante="alergias"
        setPanelFlotante={() => {}}
        colaboradoresPendientes={[]}
        filtros={FILTROS_VACIOS}
        setFiltros={() => {}}
        onCerrar={() => {}}
        fijo
      />
    );
    const mesa = [...document.body.querySelectorAll("#zona-imprimible [data-mesa-invertida]")].find((m) => m.textContent === "3");
    expect(mesa.style.background).toBe(hexARgb(C.ink));
    expect(mesa.style.printColorAdjust || mesa.style.webkitPrintColorAdjust).toBe("exact");
    const fila = mesa.closest(".grid");
    expect(fila.firstElementChild.contains(mesa)).toBe(true);
    expect(fila.textContent).toContain("Pacheco, Lucía");
    const cabecera = [...document.body.querySelectorAll("#zona-imprimible .grid")][0];
    expect(cabecera.firstElementChild.textContent).toBe("Mesa");
    // v112.2 (él: «un toque más cálido»): la fila alterna, en champán muy suave.
    expect(fila.style.background).toBe(hexARgb(C.champanPastel));
    vista.desmontar();
  });
});

// «Canciones para bailar» (él, v79.5): una fila por petición, sin nombres,
// con la edad de quien la pidió y una estrella por cada vez que se pidió.
describe("las canciones, en lista", () => {
  const conCanciones = {
    ...data,
    invitados: data.invitados.map((g) =>
      g.id === "g1" ? { ...g, cancion: "Bailando — Enrique Iglesias\n\nLa bamba — Ritchie Valens" } : g.id === "g2" ? { ...g, cancion: "bailando" } : g
    ),
  };
  const abrir = () =>
    montar(
      <SeccionInvitados
        data={conCanciones}
        asignarColaborador={() => null}
        ocupacionMesa={() => 1}
        panelFlotante="canciones"
        setPanelFlotante={() => {}}
        colaboradoresPendientes={[]}
        filtros={FILTROS_VACIOS}
        setFiltros={() => {}}
        onCerrar={() => {}}
        fijo
      />
    );
  // Las filas de la lista, como «estrellas|canción|edad» (la 4.ª, el ▶).
  const filas = () =>
    [...document.body.querySelectorAll("#zona-imprimible > div > div.grid")]
      .slice(1)
      .map((f) => [...f.children].slice(0, 3).map((c) => c.textContent).join("|"));

  // v92.1 (él): «check para cerrar a mano» las canciones del tablón.
  it("«Canciones cerradas» arriba: «Sí» las cierra en el tablón", () => {
    const guardados = [];
    const vista = montar(
      <SeccionInvitados
        data={{ ...conCanciones, persistEvento: (e) => guardados.push(e) }}
        asignarColaborador={() => null}
        ocupacionMesa={() => 1}
        panelFlotante="canciones"
        setPanelFlotante={() => {}}
        colaboradoresPendientes={[]}
        filtros={FILTROS_VACIOS}
        setFiltros={() => {}}
        onCerrar={() => {}}
        fijo
      />
    );
    expect(document.body.textContent).toContain("Cada invitado puede cambiar las suyas en el tablón, con su enlace personal.");
    const si = [...document.body.querySelectorAll('button[role="radio"]')].find((b) => b.textContent.trim() === "Sí");
    vista.pulsar(si);
    expect(guardados.at(-1).cancionesCerradas).toBe(true);
    vista.desmontar();
  });

  // v102.1 (él: «otra forma para que sea directo a Spotify, más sencillo»).
  it("«Exportar CSV» → «Pasar a Spotify»: cada canción una vez, copiada; TuneMyMusic aparte; y lo dice en la cabecera", async () => {
    const copiado = [];
    const abiertas = [];
    const portapapeles = navigator.clipboard;
    const abrirOriginal = window.open;
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async (t) => copiado.push(t) } });
    window.open = (url) => abiertas.push(url);
    const vista = abrir();
    const boton = (t) => [...document.body.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
    vista.pulsar(boton("Exportar CSV"));
    expect(boton("Para Apple Music")).toBeTruthy();
    await act(async () => {
      boton("Pasar a Spotify").click();
    });
    expect(copiado[0].split("\n")).toHaveLength(2);
    expect(abiertas).toEqual(["https://www.tunemymusic.com/es/transfer/freetext-to-spotify"]);
    expect(document.body.querySelector("[data-aviso-spotify]").textContent).toBe("Copiadas 2 canciones: pégalas en TuneMyMusic (se ha abierto aparte) y elige Spotify.");
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: portapapeles });
    window.open = abrirOriginal;
    vista.desmontar();
  });

  it("sin nombres; la misma canción, una fila por quien la pidió y escrita igual", () => {
    const vista = abrir();
    expect(filas()).toEqual(["★★|Bailando — Enrique Iglesias|41", "★★|Bailando — Enrique Iglesias|36", "★|La bamba — Ritchie Valens|36"]);
    expect(document.querySelector("#zona-imprimible").textContent).not.toContain("Barrios");
    vista.desmontar();
  });

  it("«No pasar al DJ» va por canción: tacha todas sus peticiones y las demás siguen (v84.3)", async () => {
    const persistCancionesFueraDj = vi.fn();
    const vista = montar(
      <SeccionInvitados
        data={{ ...conCanciones, evento: { ...conCanciones.evento, cancionesFueraDj: ["bailando"] }, persistCancionesFueraDj }}
        asignarColaborador={() => null}
        ocupacionMesa={() => 1}
        panelFlotante="canciones"
        setPanelFlotante={() => {}}
        colaboradoresPendientes={[]}
        filtros={FILTROS_VACIOS}
        setFiltros={() => {}}
        onCerrar={() => {}}
        fijo
      />
    );
    expect(document.body.querySelectorAll('button[aria-label^="No pasa al DJ"]')).toHaveLength(2);
    const tachadas = [...document.body.querySelectorAll("button")].filter((b) => b.style.textDecoration === "line-through");
    expect(tachadas.map((b) => b.textContent)).toEqual(["Bailando — Enrique Iglesias", "Bailando — Enrique Iglesias"]);
    const pasar = document.body.querySelector('button[aria-label="No pasar al DJ"]');
    await act(async () => pasar.dispatchEvent(new MouseEvent("click", { bubbles: true })));
    expect(persistCancionesFueraDj.mock.calls[0][0](["bailando"])).toEqual(["bailando", "labamba"]);
    vista.desmontar();
  });

  it("tocando una canción se corrige en la ficha de quien la pidió (v79.6)", async () => {
    const persistInvitados = vi.fn();
    const vista = montar(
      <SeccionInvitados
        data={{ ...conCanciones, persistInvitados }}
        asignarColaborador={() => null}
        ocupacionMesa={() => 1}
        panelFlotante="canciones"
        setPanelFlotante={() => {}}
        colaboradoresPendientes={[]}
        filtros={FILTROS_VACIOS}
        setFiltros={() => {}}
        onCerrar={() => {}}
        fijo
      />
    );
    const botones = () => [...document.body.querySelectorAll("button")];
    // La del más joven (36): la que escribió Barrios, Jacob.
    const fila = botones().filter((b) => b.textContent === "Bailando — Enrique Iglesias")[1];
    await act(async () => fila.dispatchEvent(new MouseEvent("click", { bubbles: true })));
    expect(document.body.textContent).toContain("Pedida por Barrios, Jacob (36)");
    const titulo = document.body.querySelector('input[aria-label="Canción"]');
    expect(titulo.value).toBe("Bailando");
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(titulo, "Bailando!");
      titulo.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await act(async () => botones().find((b) => b.textContent === "Guardar").dispatchEvent(new MouseEvent("click", { bubbles: true })));
    const guardados = persistInvitados.mock.calls[0][0];
    expect(guardados.find((g) => g.id === "g1").cancion).toBe("Bailando! — Enrique Iglesias\n\nLa bamba — Ritchie Valens");
    vista.desmontar();
  });

  it("su título se lee: dorado sobre la cabecera verde, no verde sobre verde (v80.2)", () => {
    const vista = abrir();
    const titulo = [...document.body.querySelectorAll("h3")].find((h) => h.textContent.startsWith("Canciones para bailar"));
    const tinta = document.createElement("span");
    tinta.style.color = C.ink;
    expect(titulo.style.color).not.toBe(tinta.style.color);
    vista.desmontar();
  });

  it("las cifras van en la cabecera de la ventana, como en la Lista; no dentro de lo que se desplaza (v80.5)", () => {
    const vista = abrir();
    const cabecera = document.body.querySelector(".modal-flotante-caja [data-extra-ventana]");
    expect(cabecera.textContent).toContain("Peticiones");
    expect(cabecera.textContent).toContain("Distintas");
    expect(document.querySelector("#zona-imprimible").textContent).not.toContain("Peticiones");
    vista.desmontar();
  });

  it("la que Deezer no encontró sale en rojo y negrita (v80.1)", () => {
    const html = dibujarYSoltar(
      <SeccionInvitados
        data={{ ...conCanciones, evento: { ...evento, catalogoCanciones: { labamba: { noEncontrada: true, consulta: "La bamba Ritchie Valens" } } } }}
        asignarColaborador={() => null}
        ocupacionMesa={() => 1}
        panelFlotante="canciones"
        setPanelFlotante={() => {}}
        colaboradoresPendientes={[]}
        filtros={FILTROS_VACIOS}
        setFiltros={() => {}}
        onCerrar={() => {}}
        fijo
      />
    );
    expect(html).toMatch(/title="Deezer no la encuentra: tócala para corregirla"[^>]*>La bamba — Ritchie Valens/);
  });

  it("tocando «Edad», de mayor a menor; otra vez, de menor a mayor", async () => {
    const vista = abrir();
    const edad = () => [...document.body.querySelectorAll("#zona-imprimible button")].find((b) => b.textContent.startsWith("Edad"));
    await act(async () => edad().dispatchEvent(new MouseEvent("click", { bubbles: true })));
    expect(filas().map((f) => f.split("|")[2])).toEqual(["41", "36", "36"]);
    await act(async () => edad().dispatchEvent(new MouseEvent("click", { bubbles: true })));
    expect(filas().map((f) => f.split("|")[2])).toEqual(["36", "36", "41"]);
    vista.desmontar();
  });
});

// Las Acciones, en un panel que se queda abierto (él, v58.5): elegir una
// opción no lo cierra; su X lo cierra a él solo, no la ventana.
describe("las Acciones de Invitados, en su panel", () => {
  it("se queda abierto al elegir una opción, y su X lo cierra sin cerrar la ventana", () => {
    let cerrada = false;
    const vista = montar(
      <SeccionInvitados
        data={data}
        asignarColaborador={() => null}
        ocupacionMesa={() => 1}
        panelFlotante={null}
        setPanelFlotante={() => {}}
        colaboradoresPendientes={[]}
        filtros={FILTROS_VACIOS}
        setFiltros={() => {}}
        onCerrar={() => (cerrada = true)}
        fijo
      />
    );
    const botones = () => [...document.body.querySelectorAll("button")];
    vista.pulsar(botones().find((b) => b.textContent.includes("Acciones")));
    const cerrarPanel = () => botones().find((b) => b.getAttribute("aria-label") === "Cerrar Acciones");
    expect(cerrarPanel()).toBeTruthy();
    vista.pulsar(botones().find((b) => b.textContent.trim() === "Formulario"));
    expect(cerrarPanel(), "elegir una opción no cierra el panel").toBeTruthy();
    // Se trabaja con la lista detrás: sin velo (v63.5).
    expect(document.body.querySelector("[data-velo-menu]")).toBeNull();
    expect(botones().some((b) => b.textContent.trim() === "Formulario" && b.getAttribute("aria-pressed") === "true")).toBe(true);
    vista.pulsar(cerrarPanel());
    expect(cerrarPanel()).toBeFalsy();
    expect(cerrada).toBe(false);
    vista.desmontar();
  });
});

// v72.5 (él): ordenar se suma como un filtro más («el primero que activo es
// el amo; el segundo, su esclavo»), las familias no se separan, y toda
// columna con algo puesto -- filtro u orden -- queda señalada.
describe("ordenar por niveles", () => {
  const familias = [
    { id: "a1", nombre: "Jacob", apellido: "Barrios", grupoFamiliar: "Barrios01", zona: "Icod", confirmado: false },
    { id: "a2", nombre: "Ana", apellido: "Alonso", grupoFamiliar: "Alonso01", zona: "Icod", confirmado: false },
    { id: "a3", nombre: "Loly", apellido: "Barrios", grupoFamiliar: "Barrios01", zona: "Icod", confirmado: false },
    { id: "a4", nombre: "Eva", apellido: "Cruz", grupoFamiliar: "Cruz01", zona: "Arona", confirmado: false },
  ];
  const montarLista = (filtros = {}) =>
    montar(
      <SeccionInvitados
        data={{ ...data, invitados: familias, colaboradores: [] }}
        asignarColaborador={() => null}
        ocupacionMesa={() => 1}
        panelFlotante={null}
        setPanelFlotante={() => {}}
        colaboradoresPendientes={[]}
        filtros={{ ...FILTROS_VACIOS, ...filtros }}
        setFiltros={() => {}}
        onCerrar={() => {}}
        fijo
      />
    );
  const titulo = (vista, texto) => [...vista.contenedor.querySelectorAll("button")].find((b) => b.textContent.startsWith(texto));
  const ordenDe = (vista) =>
    ["Alonso, Ana", "Barrios, Jacob", "Barrios, Loly", "Cruz, Eva"]
      .map((n) => [n, vista.html.indexOf(n)])
      .sort((a, b) => a[1] - b[1])
      .map(([n]) => n);
  const normalizar = (color) => {
    const el = document.createElement("span");
    el.style.background = color;
    return el.style.background;
  };

  it("por Zona: dentro de cada zona, las familias juntas", () => {
    const vista = montarLista();
    vista.pulsar(titulo(vista, "Zona"));
    expect(ordenDe(vista)).toEqual(["Cruz, Eva", "Alonso, Ana", "Barrios, Jacob", "Barrios, Loly"]);
    vista.desmontar();
  });

  it("Zona y luego Familia: la segunda no borra la primera, y cada una lleva su número", () => {
    const vista = montarLista();
    vista.pulsar(titulo(vista, "Zona"));
    vista.pulsar(titulo(vista, "Familia"));
    expect(titulo(vista, "Zona").textContent).toContain("▲1");
    expect(titulo(vista, "Familia").textContent).toContain("▲2");
    expect(ordenDe(vista)[0]).toBe("Cruz, Eva");
    vista.desmontar();
  });

  it("la columna con un orden o un filtro puesto se señala; las demás, no", () => {
    const vista = montarLista({ confirmado: "tentativa" });
    vista.pulsar(titulo(vista, "Zona"));
    const tinta = (texto) => titulo(vista, texto).parentElement.style.background;
    // Los colores de la cabecera, invertidos (él, v72.6): fondo dorado y letra verde.
    const activa = normalizar(C.goldClaro);
    expect(tinta("Zona")).toBe(activa);
    expect(tinta("Confirm.")).toBe(activa);
    expect(tinta("Mesa")).not.toBe(activa);
    const letra = (texto) => titulo(vista, texto).style.color;
    expect(letra("Zona")).toBe(normalizar(C.ink));
    expect(letra("Mesa")).not.toBe(letra("Zona"));
    vista.desmontar();
  });
});

// v75.2 (él): quién ha entrado al tablón, con un circulito tras el nombre.
describe("el circulito del tablón", () => {
  // Jacob y Omar, con teléfono: tienen tablón (sin él, no, v101.5).
  const conTelefono = data.invitados.map((g) => (["g1", "g2"].includes(g.id) ? { ...g, telefono: "+34600000000" } : g));
  const conEntradas = (entradasTablon, invitados = conTelefono) =>
    dibujarYSoltar(
      <SeccionInvitados
        data={{ ...data, invitados, entradasTablon }}
        asignarColaborador={() => null}
        ocupacionMesa={() => 1}
        panelFlotante={null}
        setPanelFlotante={() => {}}
        colaboradoresPendientes={[]}
        filtros={FILTROS_VACIOS}
        setFiltros={() => {}}
        onCerrar={() => {}}
        fijo
      />
    );

  it("verde quien entró, rojo el que no, negro quien no tiene teléfono; nada a los no confirmados", () => {
    const html = conEntradas({ g1: "2026-10-27T17:40:00Z" });
    expect(html.match(/aria-label="Entró al tablón el /g)).toHaveLength(1);
    // Rojo: solo Omar (Míriam y Loly sin confirmar); Lucía, sin teléfono, negro (v101.6).
    expect(html.match(/aria-label="Aún no ha entrado al tablón"/g)).toHaveLength(1);
    expect(html.match(/aria-label="Sin tablón: no tiene teléfono[^"]*"/g)).toHaveLength(1);
  });

  it("la edad no importa: la niña con teléfono puede entrar, en rojo", () => {
    const html = conEntradas({ g1: "2026-10-27T17:40:00Z" }, conTelefono.map((g) => (g.id === "g4" ? { ...g, telefono: "+34611111111" } : g)));
    expect(html.match(/aria-label="Aún no ha entrado al tablón"/g)).toHaveLength(2);
    expect(html).not.toMatch(/aria-label="Sin tablón: no tiene teléfono/);
  });

  it("arriba, el recuento: cuántos entraron, cuántos podrían y no, y cuántos no tienen tablón", () => {
    const html = conEntradas({ g1: "2026-10-27T17:40:00Z" });
    // El puntito arriba, donde va el rótulo; la cifra, debajo.
    expect(html).toMatch(/aria-label="Han entrado al tablón"[^>]*><\/span>\u200b<\/div><div[^>]*>1</);
    expect(html).toMatch(/aria-label="Aún no han entrado al tablón, y podrían: tócalo para ver solo a ellos"[^>]*><\/span>\u200b<\/div><div[^>]*>1</);
    expect(html).toMatch(/aria-label="Sin tablón: no tienen teléfono[^"]*"[^>]*><\/span>\u200b<\/div><div[^>]*>1</);
  });

  it("sin teléfono, negro, haya entrado o no: el negro es fijo (v101.5-101.6)", () => {
    const html = conEntradas({ g1: "2026-10-27T17:40:00Z" }, data.invitados);
    // Jacob (aunque entró), Omar y Lucía, ninguno con teléfono.
    expect(html.match(/aria-label="Sin tablón: no tiene teléfono[^"]*"/g)).toHaveLength(3);
    expect(html).not.toMatch(/aria-label="(Aún no ha entrado al tablón|Entró al tablón)/);
    expect(html).toMatch(/aria-label="Han entrado al tablón"[^>]*><\/span>\u200b<\/div><div[^>]*>0</);
    expect(html).toMatch(/aria-label="Sin tablón: no tienen teléfono[^"]*"[^>]*><\/span>\u200b<\/div><div[^>]*>3</);
  });

  it("mientras no han llegado las entradas, ningún circulito", () => {
    expect(conEntradas(null)).not.toMatch(/aria-label="(Entró al tablón|Aún no ha entrado)/);
  });
});

// v78.1 (él): el teléfono, «solo visible al editar y no visible en normal».
describe("la columna Teléfono", () => {
  it("no está en la Lista normal; con «Editar», aparece junto al nombre (a un menor, «—»)", () => {
    const conTelefono = invitados.map((x) => (x.id === "g1" ? { ...x, telefono: "+34612345678" } : x));
    const vista = montar(
      <SeccionInvitados
        data={{ ...data, invitados: conTelefono }}
        asignarColaborador={() => null}
        ocupacionMesa={() => 1}
        panelFlotante={null}
        setPanelFlotante={() => {}}
        colaboradoresPendientes={[]}
        filtros={FILTROS_VACIOS}
        setFiltros={() => {}}
        onCerrar={() => {}}
        fijo
      />
    );
    const telefono = (n) => document.body.querySelector(`input[aria-label="Teléfono de ${n}"]`);
    expect(document.body.textContent).not.toContain("Teléfono");
    const botones = () => [...document.body.querySelectorAll("button")];
    vista.pulsar(botones().find((b) => b.textContent.includes("Acciones")));
    vista.pulsar(botones().find((b) => b.textContent.trim().endsWith("Edición")));
    expect(document.body.textContent).toContain("Teléfono");
    expect(telefono("Barrios, Jacob").value).toBe("612 34 56 78");
    expect(telefono("Pacheco, Omar").value).toBe("");
    // Lucía nació en 2018: sin casilla.
    expect(telefono("Pacheco, Lucía")).toBeNull();
    vista.desmontar();
  });
});

// v103 (él): «su importe lo invita el evento… debe de salir el sello pagado».
describe("Lo invita el evento", () => {
  const montarCon = (lista, persistInvitados = () => {}) =>
    montar(
      <SeccionInvitados
        data={{ ...data, invitados: lista, persistInvitados }}
        asignarColaborador={() => null}
        ocupacionMesa={() => 1}
        panelFlotante={null}
        setPanelFlotante={() => {}}
        colaboradoresPendientes={[]}
        filtros={FILTROS_VACIOS}
        setFiltros={() => {}}
        onCerrar={() => {}}
        fijo
      />
    );
  const botones = () => [...document.body.querySelectorAll("button")];
  const editar = (vista) => {
    vista.pulsar(botones().find((b) => b.textContent.includes("Acciones")));
    vista.pulsar(botones().find((b) => b.textContent.trim().endsWith("Edición")));
  };
  const conColumna = invitados.map((x) => ({ ...x, invitaEvento: null, ...(x.id === "g2" ? { alergias: "No" } : {}) }));

  it("con «Editar», el regalo en Pagado pregunta por la familia; «Sí», todos sus confirmados pagados", () => {
    const guardado = vi.fn();
    const vista = montarCon(conColumna, guardado);
    expect(document.body.querySelector("[data-invita-evento]")).toBeNull();
    editar(vista);
    vista.pulsar(document.body.querySelector('[data-invita-evento="g2"]'));
    expect(document.body.textContent).toContain("¿Lo invita el evento a toda la familia?");
    vista.pulsar(botones().find((b) => b.textContent.trim() === "Sí"));
    const lista = guardado.mock.calls.at(-1)[0];
    const de = (id) => lista.find((g) => g.id === id);
    expect([de("g2").invitaEvento, de("g2").pagado, de("g4").invitaEvento, de("g4").pagado]).toEqual([true, true, true, true]);
    // Míriam no está confirmada: no entra.
    expect(de("g3").invitaEvento).toBeNull();
    vista.desmontar();
  });

  it("fuera de «Editar», el regalo dorado en vez del visto", () => {
    const vista = montarCon(conColumna.map((x) => (x.id === "g1" ? { ...x, invitaEvento: true } : x)));
    expect(document.body.querySelectorAll('[aria-label="Pagado: lo invita el evento"]')).toHaveLength(1);
    vista.desmontar();
  });

  // v103.2 (él: «todos los que son invitados por el evento registrados igual»).
  it("el DJ también lleva el regalo, como los demás", () => {
    const conDj = [...conColumna, { ...conColumna[0], id: "dj", nombre: "Música", apellido: "Prueba", grupoFamiliar: "Prueba01", zona: "DJ", rolesTrabajo: [], pagado: false }];
    const vista = montarCon(conDj);
    editar(vista);
    expect(document.body.querySelector('[data-invita-evento="dj"]')).toBeTruthy();
    vista.desmontar();
  });

  it("sin el SQL de la v103, el botón no se puede pulsar", () => {
    const vista = montarCon(invitados);
    editar(vista);
    expect(document.body.querySelector('[data-invita-evento="g2"]').disabled).toBe(true);
    vista.desmontar();
  });
});

// v123 (él): «5 no fueron en el último minuto… no pueden contar como que
// asistieron», y su dinero se queda.
describe("Baja de última hora", () => {
  const montarCon = (lista, persistInvitados = () => {}) =>
    montar(
      <SeccionInvitados
        data={{ ...data, invitados: lista, persistInvitados }}
        asignarColaborador={() => null}
        ocupacionMesa={() => 1}
        panelFlotante={null}
        setPanelFlotante={() => {}}
        colaboradoresPendientes={[]}
        filtros={FILTROS_VACIOS}
        setFiltros={() => {}}
        onCerrar={() => {}}
        fijo
      />
    );
  const botones = () => [...document.body.querySelectorAll("button")];
  // La pregunta va al final del documento: su «No», no el de una fila.
  const responder = (vista, texto) => vista.pulsar(botones().filter((b) => b.textContent.trim() === texto).at(-1));
  const editar = (vista) => {
    vista.pulsar(botones().find((b) => b.textContent.includes("Acciones")));
    vista.pulsar(botones().find((b) => b.textContent.trim().endsWith("Edición")));
  };
  const conColumna = invitados.map((x) => ({ ...x, bajaUltimaHora: null }));

  it("sola en su familia: pregunta si se queda pagada; «Sí», baja con su dinero y sin mesa", () => {
    const guardado = vi.fn();
    const vista = montarCon(conColumna, guardado);
    expect(document.body.querySelector("[data-baja]")).toBeNull();
    editar(vista);
    vista.pulsar(document.body.querySelector('[data-baja="g1"]'));
    expect(document.body.textContent).toContain("¿Se queda su entrada pagada?");
    responder(vista, "Sí");
    const g1 = guardado.mock.calls.at(-1)[0].find((g) => g.id === "g1");
    expect(g1).toMatchObject({ bajaUltimaHora: true, noAsiste: true, confirmado: false, pagado: true, mesa: null });
    vista.desmontar();
  });

  it("con familia: primero «¿toda la familia?»; «No» es solo a esa persona, y luego el dinero", () => {
    const guardado = vi.fn();
    const vista = montarCon(conColumna, guardado);
    editar(vista);
    vista.pulsar(document.body.querySelector('[data-baja="g2"]'));
    expect(document.body.textContent).toContain("¿Baja de última hora de toda la familia?");
    responder(vista, "No");
    expect(document.body.textContent).toContain("¿Se queda su entrada pagada?");
    responder(vista, "No");
    const lista = guardado.mock.calls.at(-1)[0];
    expect(lista.find((g) => g.id === "g2")).toMatchObject({ bajaUltimaHora: true, pagado: false });
    expect(lista.find((g) => g.id === "g4").bajaUltimaHora).toBeNull();
    vista.desmontar();
  });

  it("la baja se ve en «Confirm.» y, si se quedó pagada, el visto en «Pagado»", () => {
    const vista = montarCon(conColumna.map((x) => (x.id === "g1" ? { ...x, confirmado: false, noAsiste: true, bajaUltimaHora: true } : x)));
    expect(document.body.querySelector('[title="Baja de última hora"]').textContent.trim()).toBe("Baja");
    vista.desmontar();
  });

  it("sin el SQL de la v123, el botón no se puede pulsar", () => {
    const vista = montarCon(invitados);
    editar(vista);
    expect(document.body.querySelector('[data-baja="g1"]').disabled).toBe(true);
    vista.desmontar();
  });
});

// v78.3 (él): «no me encuentra a la familia N´gabu».
it("el buscador encuentra «N'gabu» escrito «N´gabu», sin mayúsculas ni tildes", () => {
  const conNgabu = [...invitados, { id: "g9", nombre: "Amélie", apellido: "N'gabu", grupoFamiliar: "N'gabu01", rolFamiliar: ROL_FAMILIAR.SUELTO, rolesTrabajo: [], confirmado: true, anioNacimiento: "1980", alergias: "No", email: "", mesa: null }];
  const html = dibujarYSoltar(
    <SeccionInvitados
      data={{ ...data, invitados: conNgabu }}
      asignarColaborador={() => null}
      ocupacionMesa={() => 1}
      panelFlotante={null}
      setPanelFlotante={() => {}}
      colaboradoresPendientes={[]}
      filtros={{ ...FILTROS_VACIOS, texto: "N´gabu amelie" }}
      setFiltros={() => {}}
      onCerrar={() => {}}
      fijo
    />
  );
  expect(html).toContain("N'gabu, Amélie");
  expect(html).not.toContain("Pacheco, Omar");
});

// v88.9 (él): la ventana de Alergias, con lo escrito uniforme («MARISCO» y
// «marisco» salen «Marisco») y sin letras rojas, que no se leían.
describe("la ventana de Alergias", () => {
  const html = dibujarYSoltar(
    <SeccionInvitados
      data={{ ...data, invitados: invitados.map((g) => (g.id === "g4" ? { ...g, alergias: "Gluten, GAMBAS, NUECES Y ALMENDRAS" } : g)) }}
      asignarColaborador={() => null}
      ocupacionMesa={() => 1}
      panelFlotante="alergias"
      setPanelFlotante={() => {}}
      colaboradoresPendientes={[]}
      filtros={FILTROS_VACIOS}
      setFiltros={() => {}}
      onCerrar={() => {}}
      fijo
    />
  );
  it("lo escrito, con la primera letra en mayúscula y el resto en minúscula", () => {
    expect(html).toContain("Gluten, Gambas, nueces y almendras");
    expect(html).not.toContain("GAMBAS");
  });
});

// v89.3 (él): la Lista reducida. Se ocultan columnas en este aparato, se van
// con ellas su filtro y su orden, y «Ver todas» lo deshace.
describe("ocultar columnas de la Lista", () => {
  it("oculta «Pagado» y su filtro; la línea lo recuerda y «Ver todas» la vuelve a enseñar", () => {
    localStorage.clear();
    const setFiltros = vi.fn();
    const vista = montar(
      <SeccionInvitados
        data={data}
        asignarColaborador={() => null}
        ocupacionMesa={() => 1}
        panelFlotante={null}
        setPanelFlotante={() => {}}
        colaboradoresPendientes={[]}
        filtros={{ ...FILTROS_VACIOS, pagado: "pendiente" }}
        setFiltros={setFiltros}
        onCerrar={() => {}}
        fijo
      />
    );
    const botones = () => [...document.body.querySelectorAll("button")];
    const rejilla = () => document.body.querySelector('[style*="grid-template-columns"]').style.gridTemplateColumns;
    expect(rejilla()).toBe("1.5fr 1fr 0.5fr 0.7fr 0.85fr 1.4fr 1fr 0.9fr 0.85fr 0.75fr 100px");

    vista.pulsar(botones().find((b) => b.textContent.includes("Acciones")));
    vista.pulsar(botones().find((b) => b.textContent.trim() === "Columnas"));
    // Pegado al botón, no una ventana aparte (él, v89.4): una fila por columna.
    const panel = () => [...document.body.querySelectorAll("[data-menu-panel]")].find((p) => p.textContent.includes("Familia"));
    const fila = (titulo) => [...panel().querySelectorAll("button")].find((b) => b.textContent.trim() === titulo);
    expect(fila("Invitado"), "el nombre se ve siempre: no sale").toBeFalsy();
    expect(fila("Ver todas"), "sin nada oculto no hace falta").toBeFalsy();
    vista.pulsar(fila("Pagado"));
    expect(fila("Ver todas"), "el panel sigue abierto, ya con «Ver todas»").toBeTruthy();

    expect(rejilla()).toBe("1.5fr 1fr 0.5fr 0.7fr 0.85fr 1.4fr 1fr 0.9fr 0.85fr 100px");
    expect(setFiltros).toHaveBeenCalledWith(expect.objectContaining({ pagado: "" }));
    expect(JSON.parse(localStorage.getItem("listaColumnasOcultas"))).toEqual(["pagado"]);
    expect(vista.html).toContain("1 columna oculta");

    vista.pulsar([...document.body.querySelectorAll("a, button")].find((b) => b.textContent.trim() === "Ver todas"));
    expect(rejilla()).toBe("1.5fr 1fr 0.5fr 0.7fr 0.85fr 1.4fr 1fr 0.9fr 0.85fr 0.75fr 100px");
    expect(localStorage.getItem("listaColumnasOcultas")).toBeNull();
    expect(vista.html).not.toContain("columna oculta");
    vista.desmontar();
  });
});

// v90: tocar «Edad media», escribir el tramo y ver la lista filtrarse.
describe("el tramo de edad, de punta a punta", () => {
  function ConSusFiltros() {
    const [filtros, setFiltros] = useState(FILTROS_VACIOS);
    return (
      <SeccionInvitados
        data={data}
        asignarColaborador={() => null}
        ocupacionMesa={() => 1}
        panelFlotante={null}
        setPanelFlotante={() => {}}
        colaboradoresPendientes={[]}
        filtros={filtros}
        setFiltros={setFiltros}
        onCerrar={() => {}}
        fijo
      />
    );
  }
  const escribir = (campo, valor) =>
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(campo, valor);
      campo.dispatchEvent(new Event("input", { bubbles: true }));
    });

  it("De [30] a [ ]: quedan los de 30 o más, y la X lo quita", () => {
    const vista = montar(<ConSusFiltros />);
    const edad = document.body.querySelector('button[title="Filtrar por tramo de edad"]');
    vista.pulsar(edad);
    const desde = document.body.querySelector('input[aria-label="Desde qué edad"]');
    expect(desde, "no se abre el tramo").toBeTruthy();
    expect(document.body.querySelector('input[aria-label="Hasta qué edad"]')).toBeTruthy();
    escribir(desde, "30");
    expect(vista.html).toContain("De 30 años o más");
    expect(vista.html).toContain("Pacheco, Omar");
    expect(vista.html).not.toContain("Pacheco, Lucía");
    vista.pulsar(document.body.querySelector('button[aria-label="Quitar el tramo de edad"]'));
    expect(vista.html).toContain("Pacheco, Lucía");
    expect(vista.html).not.toContain("De 30 años o más");
    vista.desmontar();
  });
});

// v90.1 (él): «al acreditar quiero filtrar para ver quién me queda». Se toca
// la cifra del marcador; deja a los mismos que cuenta.
describe("el filtro del marcador de llegada", () => {
  // Lucía ya llegó (y ha pagado); Jacob se espera y falta; Omar no ha
  // pagado y Loly no ha confirmado: el marcador no los cuenta.
  const conLlegadas = { ...data, invitados: invitados.map((g) => (g.id === "g4" ? { ...g, pagado: true } : g)) };
  function ConSusFiltros() {
    const [filtros, setFiltros] = useState(FILTROS_VACIOS);
    return (
      <SeccionInvitados
        data={conLlegadas}
        asignarColaborador={() => null}
        ocupacionMesa={() => 1}
        panelFlotante={null}
        setPanelFlotante={() => {}}
        colaboradoresPendientes={[]}
        filtros={filtros}
        setFiltros={setFiltros}
        onCerrar={() => {}}
        fijo
      />
    );
  }
  const boton = (titulo) => document.body.querySelector(`button[title="${titulo}"]`);

  it("«Faltan» deja a quien falta; otra vez, todos; «Ya están», quien está dentro", () => {
    const vista = montar(<ConSusFiltros />);
    vista.pulsar(boton("Ver solo a los que faltan"));
    expect(vista.html).not.toContain("Pacheco, Lucía");
    expect(vista.html).not.toContain("Pacheco, Omar");
    expect(vista.html).not.toContain("Abrante, Loly");
    expect(vista.html).toContain('aria-label="Quitar el filtro «Faltan»"');
    vista.pulsar(boton("Ver a todos"));
    expect(vista.html).toContain("Pacheco, Lucía");
    expect(vista.html).toContain("Abrante, Loly");
    vista.pulsar(boton("Ver solo a los que ya están"));
    expect(vista.html).toContain("Pacheco, Lucía");
    expect(vista.html).not.toContain("Abrante, Loly");
    vista.pulsar(document.body.querySelector('button[aria-label="Quitar el filtro «Ya están»"]'));
    expect(vista.html).toContain("Abrante, Loly");
    vista.desmontar();
  });
});

// v105 (él): «mejor que el número rojo filtre», «y que desde ahí el
// anfitrión pueda enviarlo una última vez a cada uno de ellos».
describe("el número rojo del tablón filtra, y desde ahí el WhatsApp", () => {
  // Jacob entró; Omar, con teléfono, no (rojo); Lucía, sin teléfono (negro).
  const conTablon = {
    ...data,
    esAnfitrion: true,
    tokenTablon: "tok",
    evento: { ...data.evento, urlPublica: "https://ejemplo.test" },
    entradasTablon: { g1: "2026-10-27T17:40:00Z" },
    invitados: data.invitados.map((g) =>
      ["g1", "g2"].includes(g.id) ? { ...g, telefono: "+34600000000", claveTablon: `clave-${g.id}`, enlaceTablonEn: g.id === "g2" ? "2026-11-30T12:00:00Z" : null } : g
    ),
  };
  function ConSusFiltros() {
    const [filtros, setFiltros] = useState(FILTROS_VACIOS);
    return (
      <SeccionInvitados
        data={conTablon}
        asignarColaborador={() => null}
        ocupacionMesa={() => 1}
        panelFlotante={null}
        setPanelFlotante={() => {}}
        colaboradoresPendientes={[]}
        filtros={filtros}
        setFiltros={setFiltros}
        onCerrar={() => {}}
        fijo
      />
    );
  }
  const boton = (titulo) => document.body.querySelector(`button[title="${titulo}"]`);

  it("tocándolo, solo los rojos, cada uno con su WhatsApp y el día en que se le mandó; otra vez, todos", () => {
    const vista = montar(<ConSusFiltros />);
    expect(vista.html).not.toContain("data-recordatorio-tablon");
    vista.pulsar(boton("Aún no han entrado al tablón, y podrían: tócalo para ver solo a ellos"));
    // Una sola fila: la de Omar (Jacob sigue nombrado, pero como su colaborador).
    expect(vista.html.match(/data-recordatorio-tablon/g)).toHaveLength(1);
    expect(vista.html).not.toContain('aria-label="Entró al tablón el ');
    expect(vista.html).not.toContain("Pacheco, Lucía");
    const whatsapp = document.body.querySelector('[data-recordatorio-tablon] a[aria-label="Escribir a Pacheco, Omar por WhatsApp"]');
    expect(whatsapp).not.toBeNull();
    expect(decodeURIComponent(whatsapp.getAttribute("href"))).toContain("yo=clave-g2");
    expect(vista.html).toContain('aria-label="Enlace mandado el 30 nov"');
    expect(vista.html).toContain('aria-label="Quitar el filtro «Aún no han entrado al tablón»"');
    // Solo la columna del nombre (v105.2): ni Familia ni Mesa.
    const seVe = (el) => !el.closest('[style*="display: none"]');
    const cabecera = () => [...document.body.querySelectorAll("button")].filter(seVe).map((b) => b.textContent);
    expect(cabecera().some((t) => t.startsWith("Familia"))).toBe(false);
    expect(cabecera().some((t) => t.startsWith("Mesa"))).toBe(false);
    vista.pulsar(boton("Aún no han entrado al tablón: tócalo para ver a todos"));
    expect(cabecera().some((t) => t.startsWith("Familia"))).toBe(true);
    expect(vista.html).toContain('aria-label="Entró al tablón el ');
    expect(vista.html).toContain("Pacheco, Lucía");
    expect(vista.html).not.toContain("data-recordatorio-tablon");
    vista.desmontar();
  });
});
