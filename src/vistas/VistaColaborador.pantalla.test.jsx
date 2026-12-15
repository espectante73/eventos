// La pantalla del colaborador, DIBUJADA de verdad.
//
// Es la más delicada de las tres que faltaban: la abren 13 personas que
// no son él, desde sus móviles, durante meses. Si se cae, se entera
// tarde y por WhatsApp.
//
// Comprueba que se PUEDE ver, no cómo se ve (para eso sigue haciendo
// falta su captura, norma 10).
import { describe, it, expect, vi, afterEach } from "vitest";
import { act } from "react";
import { montar, dibujarYSoltar } from "../pruebas/dibujar";
import { VistaColaborador } from "./VistaColaborador";
import { ROL_FAMILIAR } from "../lib/rolFamiliar";
import { LO_NUEVO_HASTA } from "../lib/loNuevo";


const evento = {
  fecha: "2026-11-13",
  hora: "18:00",
  lugar: "El sitio",
  nombre: "La boda",
  precioAdulto: "45",
  precioNino: "20",
  edadNinoDesde: "3",
  edadNinoHasta: "12",
  urlPublica: "https://ejemplo.com",
};

// Una familia entera y un suelto: cubre las ramas del formulario que
// dependen del papel de cada uno (matrimonio, hijo menor, quien viene
// solo) y la del invitado que además es colaborador.
const invitados = [
  { id: "g1", nombre: "Jacob", apellido: "Barrios", grupoFamiliar: "Barrios01", zona: "Icod", rolFamiliar: ROL_FAMILIAR.SUELTO, colaboradorId: "c1", confirmado: true, pagado: false, anioNacimiento: "1990", alergias: "No", email: "", rolesTrabajo: ["Acomodador"] },
  { id: "g2", nombre: "Omar", apellido: "Pacheco", grupoFamiliar: "Pacheco01", zona: "Orotava", rolFamiliar: ROL_FAMILIAR.ESPOSO, colaboradorId: "c1", confirmado: true, pagado: false, anioNacimiento: "1985", anioBoda: "2010", alergias: "", email: "" },
  { id: "g3", nombre: "Míriam", apellido: "Pacheco", grupoFamiliar: "Pacheco01", zona: "Orotava", rolFamiliar: ROL_FAMILIAR.ESPOSA, colaboradorId: "c1", confirmado: true, pagado: true, anioNacimiento: "1988", anioBoda: "2010", alergias: "No", email: "m@m.com" },
  { id: "g4", nombre: "Lucía", apellido: "Pacheco", grupoFamiliar: "Pacheco01", zona: "Orotava", rolFamiliar: ROL_FAMILIAR.HIJO, colaboradorId: "c1", confirmado: true, pagado: false, anioNacimiento: "2018", alergias: "Gluten", email: "" },
];

const colaboradores = [{ id: "c1", nombre: "Barrios, Jacob", invitadoId: "g1", email: "j@j.com", permisos: [] }];

const data = {
  colaboradores,
  invitados,
  persistInvitados: () => {},
  fotosFamiliares: {},
  persistFotosFamiliares: () => {},
  fotosSinBoda: {},
  persistFotosSinBoda: () => {},
  evento,
  ordenFamiliares: [],
  tokenTablon: "",
  esAnfitrion: false,
  familiasSinEmailServidor: ["pacheco01"],
  gastos: [],
  novedades: [],
};

// El formulario se abre desde "Abrir sección…" → "Formulario" (v50.6),
// que además es el camino real de cualquier colaborador.
function abrirPorMenu(vista) {
  const botones = () => [...document.body.querySelectorAll("button")];
  vista.pulsar(botones().find((b) => b.textContent.includes("Abrir sección")));
  vista.pulsar(botones().find((b) => b.textContent.trim().replace(/^\d+|\d+$/g, "") === "Formulario"));
}

const dibujar = (extra = {}) =>
  dibujarYSoltar(
    <VistaColaborador
      data={{ ...data, ...extra }}
      colaboradorId="c1"
      esAnfitrionOriginal={false}
      setRol={() => {}}
      anfitrionToken={null}
      onCerrarSesion={() => {}}
    />
  );

// La lista de invitados de esta pantalla vive detrás del botón "Abrir
// formulario": al entrar solo se ve la portada. Así que hay que pulsarlo,
// que además es el camino real de cualquier colaborador.
function abrirFormulario(extra = {}) {
  const vista = montar(
    <VistaColaborador
      data={{ ...data, ...extra }}
      colaboradorId="c1"
      esAnfitrionOriginal={false}
      setRol={() => {}}
      anfitrionToken={null}
      onCerrarSesion={() => {}}
    />
  );
  abrirPorMenu(vista);
  const html = vista.html;
  vista.desmontar();
  return html;
}

describe("la pantalla del colaborador se puede dibujar", () => {
  it("la portada, al entrar", () => {
    expect(() => dibujar()).not.toThrow();
  });

  it("y su lista de invitados al abrir el formulario", () => {
    const html = abrirFormulario();
    expect(html).toContain("Pacheco, Omar");
    expect(html).toContain("Pacheco, Lucía");
  });

  // v62.4: la cabecera con las piezas de la app, como «Familias».
  it("«Incompletos (N)» en una línea, con su botón «Avisar»; N, las filas que se ven", () => {
    const html = abrirFormulario();
    // Cada fila de la sección lleva su pago (pendiente o el sello) o «datos N de M».
    const seccion = html.slice(html.indexOf("Incompletos ("), html.indexOf("Familias"));
    const filas = (seccion.match(/datos \d+ de \d+|Pago pendiente|Pagado/g) || []).length;
    expect(filas).toBeGreaterThan(0);
    expect(html).toContain(`Incompletos (${filas})`);
    expect(html).not.toContain("INCOMPLETOS");
    expect(html).toMatch(/<button[^>]*>(<[^>]+>)*\s*Avisar/);
  });

  // v62.6: con sus datos ya puestos, la fila dice en rojo qué le falta a
  // su familia (aquí, Omar, que los tiene a medias).
  it("quien ya tiene sus datos dice qué le falta a su familia", () => {
    const html = abrirFormulario();
    const veces = (html.match(/Faltan los datos de Pacheco, Omar/g) || []).length;
    expect(veces, "en las filas de Lucía y Míriam, no en la de Omar").toBe(2);
  });

  // Las rondas (él, v46.5): con datos a medias la fila solo lleva
  // "datos 0 de 6" y el nombre; ni pago ni check hasta completarlos.
  it("una fila con datos a medias enseña «datos N de M» y el nombre", () => {
    const html = abrirFormulario();
    expect(html).toMatch(/datos \d+ de \d+/);
  });

  it("recién estrenado, sin ningún invitado asignado todavía", () => {
    expect(() => dibujar({ invitados: [] })).not.toThrow();
  });

  it("sin fecha confirmada en el evento", () => {
    expect(() => dibujar({ evento: { ...evento, fechaSinConfirmar: true } })).not.toThrow();
  });

  it("con la ficha de alguien abierta, el formulario entero", () => {
    // Abrir una ficha es donde se dibuja todo lo delicado: el importe,
    // la zona, el año de boda, la foto y los avisos.
    const vista = montar(
      <VistaColaborador
        data={data}
        colaboradorId="c1"
        esAnfitrionOriginal={false}
        setRol={() => {}}
        anfitrionToken={null}
        onCerrarSesion={() => {}}
      />
    );
    abrirPorMenu(vista);
    const ficha = [...vista.contenedor.querySelectorAll("button")].find((b) =>
      b.textContent.includes("Pacheco, Omar")
    );
    expect(ficha).toBeTruthy();
    vista.pulsar(ficha);
    const html = vista.html;
    vista.desmontar();
    expect(html).toContain("Año nac.");
    // La zona, en su pastilla (v42): es de solo ver, y estaba en letra
    // pequeña hasta que él pidió resaltarla.
    expect(html).toContain("Orotava");
  });

  // v78 (él): el teléfono del invitado. Llamar, del lado del pulgar, en la
  // fila y en la ficha; WhatsApp, en la ficha.
  it("con teléfono: el auricular en la fila y, en la ficha, llamar y WhatsApp", () => {
    const conTelefono = invitados.map((g) => (g.id === "g2" ? { ...g, telefono: "+34612345678" } : g));
    const vista = montar(
      <VistaColaborador data={{ ...data, invitados: conTelefono }} colaboradorId="c1" esAnfitrionOriginal={false} setRol={() => {}} anfitrionToken={null} onCerrarSesion={() => {}} />
    );
    abrirPorMenu(vista);
    const llamar = () => [...vista.contenedor.querySelectorAll('a[aria-label="Llamar a Pacheco, Omar"]')];
    expect(llamar()).toHaveLength(1);
    expect(llamar()[0].getAttribute("href")).toBe("tel:+34612345678");
    // Quien no tiene teléfono, sin auricular.
    expect(vista.contenedor.querySelector('a[aria-label="Llamar a Pacheco, Lucía"]')).toBeNull();
    vista.pulsar([...vista.contenedor.querySelectorAll("button")].find((b) => b.textContent.includes("Pacheco, Omar")));
    expect(llamar()).toHaveLength(2);
    expect(vista.html).toContain("612 34 56 78");
    // A Omar le faltan las alergias y no ha pedido canción: WhatsApp abre
    // el menú de mensajes (v82.4), y cada uno se abre ya escrito.
    const whatsapp = vista.contenedor.querySelector('button[aria-label="Escribir a Pacheco, Omar por WhatsApp"]');
    expect(whatsapp).not.toBeNull();
    vista.pulsar(whatsapp);
    const opciones = [...document.body.querySelectorAll("button")].map((b) => b.textContent.trim());
    expect(opciones).toEqual(expect.arrayContaining(["Faltan datos", "Música", "Mensaje libre"]));
    const abiertas = [];
    const abrirOriginal = window.open;
    window.open = (url) => abiertas.push(url);
    vista.pulsar([...document.body.querySelectorAll("button")].find((b) => b.textContent.trim() === "Faltan datos"));
    window.open = abrirOriginal;
    expect(abiertas).toHaveLength(1);
    expect(abiertas[0]).toMatch(/^https:\/\/wa\.me\/34612345678\?text=/);
    expect(decodeURIComponent(abiertas[0].split("text=")[1])).toBe("PACHECO, Omar: para la boda del 13 de noviembre nos faltan algunos datos de la familia: Omar (email y alergias) y la foto de boda. ¿Nos los mandan cuando puedan? ¡Gracias!");
    vista.desmontar();
  });

  it("sin ningún mensaje que le toque, WhatsApp abre el chat directo, sin menú", async () => {
    const { LineaContacto } = await import("../components/Contacto");
    const vista = montar(<LineaContacto telefono="+34612345678" nombre="Pacheco, Míriam" mensajes={[]} />);
    expect(vista.contenedor.querySelector('a[aria-label="Escribir a Pacheco, Míriam por WhatsApp"]')?.getAttribute("href")).toBe("https://wa.me/34612345678");
    vista.desmontar();
  });

  // El anfitrión ve esta misma pantalla desde "Formularios" (vista
  // previa), y por ahí pasa por otra rama: calcula él las familias sin
  // email en vez de recibirlas de la base.
  it("también como vista previa del anfitrión", () => {
    expect(() => dibujar({ esAnfitrion: true })).not.toThrow();
  });

  it("si el colaborador no existe (enlace viejo) no revienta", () => {
    expect(() =>
      dibujarYSoltar(
        <VistaColaborador
          data={data}
          colaboradorId="no-existe"
          esAnfitrionOriginal={false}
          setRol={() => {}}
          anfitrionToken={null}
          onCerrarSesion={() => {}}
        />
      )
    ).not.toThrow();
  });
});

// El pago para toda la familia (norma 11): al tocar "Pago pendiente" de
// uno, si hay más de su familia, pregunta "¿toda la familia?" con Sí y No.
describe("el pago y la llegada, por familias (v60)", () => {
  const hermano = (id, nombre, extra = {}) => ({
    id, nombre, apellido: "Ruiz", grupoFamiliar: "Ruiz01", rolFamiliar: ROL_FAMILIAR.HIJO,
    colaboradorId: "c1", confirmado: true, pagado: false, anioNacimiento: "2010", alergias: "No",
    email: "r@r.com", cancion: "Una", conservarDatos: true, ...extra,
  });
  // Luis lo lleva OTRO colaborador: la familia se ve entera igual.
  const familia = [hermano("r1", "Ana"), hermano("r2", "Luis", { colaboradorId: "c2" })];
  const comoMiembros = familia.map((m) => ({ ...m, datosCompletos: true, presente: false, esMio: m.colaboradorId === "c1" }));
  // `luis`: lo que traiga Luis de más (su pago pendiente, v61).
  const montarRuiz = (luis = {}) => {
    const marcadas = [];
    const elegidas = [];
    const respuestas = [];
    const datos = {
      ...data,
      invitados: [...invitados, familia[0]],
      responderImpago: async (g, id, va) => respuestas.push([g.id, id, va]),
      obtenerMisFamilias: async () => [...comoMiembros.map((m) => (m.id === "r2" ? { ...m, ...luis } : m)), ...invitados.filter((g) => g.colaboradorId === "c1").map((g) => ({ ...g, datosCompletos: Boolean(g.anioNacimiento && g.alergias), esMio: true }))],
      marcarFamilia: async (g, campo, valor) => marcadas.push([g.id, campo, valor]),
      marcarMiembros: async (g, ids, campo, valor) => elegidas.push([g.id, ids, campo, valor]),
    };
    const vista = montar(
      <VistaColaborador data={datos} colaboradorId="c1" esAnfitrionOriginal={false} setRol={() => {}} anfitrionToken={null} onCerrarSesion={() => {}} />
    );
    abrirPorMenu(vista);
    return { vista, marcadas, elegidas, respuestas };
  };
  const botones = () => [...document.body.querySelectorAll("button")];
  const pulsarAsync = (b) => act(async () => b.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  const pagoRuiz = () => botones().find((b) => b.textContent.startsWith("Pago ·") && b.parentElement.parentElement.textContent.includes("Ruiz"));

  it("con los datos cerrados, la familia va en una fila con su pago", async () => {
    const { vista } = montarRuiz();
    await act(async () => {});
    expect(document.body.textContent).toContain("Familias");
    expect(pagoRuiz(), "la fila de los Ruiz con «Pago ·»").toBeTruthy();
    // Los Pacheco tienen datos a medias (Omar): siguen persona a persona.
    expect(botones().some((b) => b.textContent.includes("Pacheco, Omar"))).toBe(true);
    vista.desmontar();
  });

  it("«¿Pagan todos los Ruiz?»: «Sí» marca a toda la familia", async () => {
    const { vista, marcadas } = montarRuiz();
    await act(async () => {});
    await pulsarAsync(pagoRuiz());
    const html = document.body.innerHTML;
    expect(html).toContain("¿Pagan todos los Ruiz?");
    expect(html).toContain("Total:");
    expect(html).toContain("Al marcar como pagado, los datos del invitado quedarán bloqueados, solo podrás añadir nuevas canciones.");
    expect(botones().some((b) => b.textContent.trim() === "No")).toBe(true);
    await pulsarAsync(botones().find((b) => b.textContent.trim() === "Sí"));
    expect(marcadas).toEqual([["r1", "pagado", true]]);
    vista.desmontar();
  });

  it("tocar el nombre abre la familia; su miembro abre su ficha y el de otro colaborador solo se ve", async () => {
    const { vista } = montarRuiz();
    await act(async () => {});
    const nombreFamilia = botones().find((b) => b.textContent.startsWith("Ruiz") && b.querySelector("[aria-label=\"Cerrada\"]"));
    await pulsarAsync(nombreFamilia);
    expect(document.body.textContent).toContain("Ruiz, Luis");
    expect(botones().some((b) => b.textContent.includes("Ruiz, Luis"))).toBe(false);
    await pulsarAsync(botones().find((b) => b.textContent.includes("Ruiz, Ana")));
    expect(botones().some((b) => b.textContent.trim() === "Guardar")).toBe(true);
    vista.desmontar();
  });

  it("«No»: la familia se abre para elegir quién, y «Guardar» marca a los elegidos", async () => {
    const { vista, elegidas } = montarRuiz();
    await act(async () => {});
    await pulsarAsync(pagoRuiz());
    await pulsarAsync(botones().find((b) => b.textContent.trim() === "No"));
    expect(document.body.textContent).toContain("2 de 2");
    // Luis no paga: se le quita.
    await pulsarAsync(botones().find((b) => b.getAttribute("aria-label") === "Ruiz, Luis: sí"));
    expect(document.body.textContent).toContain("1 de 2");
    await pulsarAsync(botones().find((b) => b.textContent.trim() === "Guardar"));
    expect(elegidas).toEqual([["r1", ["r1"], "pagado", true]]);
    vista.desmontar();
  });

  // El que no paga con su familia (él, v61).
  it("al guardar el cobro, por el que no paga: «¿va a ir a la fiesta?», Sí/No", async () => {
    const { vista, respuestas } = montarRuiz();
    await act(async () => {});
    await pulsarAsync(pagoRuiz());
    await pulsarAsync(botones().find((b) => b.textContent.trim() === "No"));
    await pulsarAsync(botones().find((b) => b.getAttribute("aria-label") === "Ruiz, Luis: sí"));
    await pulsarAsync(botones().find((b) => b.textContent.trim() === "Guardar"));
    expect(document.body.textContent).toContain("¿Ruiz, Luis va a ir a la fiesta?");
    await pulsarAsync(botones().find((b) => b.textContent.trim() === "No"));
    expect(respuestas).toEqual([["r1", "r2", false]]);
    vista.desmontar();
  });

  it("con su plazo en curso, su aviso en rojo y no se le vuelve a preguntar", async () => {
    const { vista } = montarRuiz({ pagoPendienteHasta: "2999-01-01", plazosPago: 1 });
    await act(async () => {});
    expect(document.body.textContent).toContain("Ruiz, Luis: pago pendiente hasta el");
    await pulsarAsync(pagoRuiz());
    await pulsarAsync(botones().find((b) => b.textContent.trim() === "No"));
    await pulsarAsync(botones().find((b) => b.getAttribute("aria-label") === "Ruiz, Luis: sí"));
    await pulsarAsync(botones().find((b) => b.textContent.trim() === "Guardar"));
    expect(document.body.textContent).not.toContain("va a ir a la fiesta?");
    vista.desmontar();
  });

  // Tocar el aviso, en cualquier momento (él, v61.1).
  const avisoLuis = () => botones().find((b) => b.textContent.includes("Ruiz, Luis:"));

  it("en plazo, tocar el aviso deja acreditar el pago", async () => {
    const { vista, elegidas } = montarRuiz({ pagoPendienteHasta: "2999-01-01", plazosPago: 1 });
    await act(async () => {});
    await pulsarAsync(avisoLuis());
    expect(document.body.textContent).toContain("¿Ha pagado Ruiz, Luis?");
    await pulsarAsync(botones().find((b) => b.textContent.trim() === "Sí"));
    expect(elegidas).toEqual([["r1", ["r2"], "pagado", true]]);
    vista.desmontar();
  });

  it("en plazo, «No ha pagado» y «Sí va»: se queda como está, sin gastar otro plazo", async () => {
    const { vista, respuestas } = montarRuiz({ pagoPendienteHasta: "2999-01-01", plazosPago: 1 });
    await act(async () => {});
    await pulsarAsync(avisoLuis());
    await pulsarAsync(botones().find((b) => b.textContent.trim() === "No"));
    expect(document.body.textContent).toContain("sigue con su pago pendiente");
    await pulsarAsync(botones().find((b) => b.textContent.trim() === "Sí"));
    expect(respuestas).toEqual([]);
    vista.desmontar();
  });

  it("en plazo, cambiar la respuesta a «No»: «No asiste»", async () => {
    const { vista, respuestas } = montarRuiz({ pagoPendienteHasta: "2999-01-01", plazosPago: 1 });
    await act(async () => {});
    await pulsarAsync(avisoLuis());
    await pulsarAsync(botones().find((b) => b.textContent.trim() === "No"));
    await pulsarAsync(botones().find((b) => b.textContent.trim() === "No"));
    expect(respuestas).toEqual([["r1", "r2", false]]);
    vista.desmontar();
  });

  it("el último plazo vencido: tocar el aviso pregunta, y solo deja «No»", async () => {
    const { vista, respuestas } = montarRuiz({ pagoPendienteHasta: "2020-01-01", plazosPago: 3 });
    await act(async () => {});
    expect(avisoLuis().textContent).toContain("Ruiz, Luis: último plazo vencido");
    await pulsarAsync(avisoLuis());
    await pulsarAsync(botones().find((b) => b.textContent.trim() === "No"));
    expect(document.body.textContent).toContain("Ya no quedan plazos");
    expect(botones().find((b) => b.textContent.trim() === "Sí").disabled).toBe(true);
    await pulsarAsync(botones().find((b) => b.textContent.trim() === "No"));
    expect(respuestas).toEqual([["r1", "r2", false]]);
    vista.desmontar();
  });
});

// Pagado, la ficha se cierra al colaborador (él, v54): ni se abre ni se ve.
describe("la ficha pagada, cerrada salvo sus canciones (v82.8)", () => {
  const botones = () => [...document.body.querySelectorAll("button")];
  const boton = (t) => botones().find((b) => b.textContent.trim() === t);
  const escribir = (vista, input, valor) =>
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, valor);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
  const abrirMiriam = () => {
    const guardados = [];
    const vista = montar(
      <VistaColaborador data={{ ...data, persistInvitados: (lista) => guardados.push(lista) }} colaboradorId="c1" esAnfitrionOriginal={false} setRol={() => {}} anfitrionToken={null} onCerrarSesion={() => {}} />
    );
    abrirPorMenu(vista);
    // Míriam ya ha pagado.
    vista.pulsar(botones().find((b) => b.textContent.includes("Pacheco, Míriam")));
    return { vista, guardados };
  };

  it("tocar el nombre abre solo sus canciones, no el formulario", () => {
    const { vista } = abrirMiriam();
    const texto = document.body.textContent;
    expect(texto).toContain("Canciones · Pacheco, Míriam");
    expect(texto).toContain("Sus demás datos quedan cerrados");
    expect(document.body.querySelectorAll('input[placeholder="Canción"]')).toHaveLength(3);
    expect(texto, "ni rastro de los datos de la ficha").not.toContain("Alergias *");
    vista.desmontar();
  });

  it("«Guardar» cambia solo la canción, y el pago sigue puesto", () => {
    const { vista, guardados } = abrirMiriam();
    escribir(vista, document.body.querySelector('input[aria-label="Canción 1"]'), " Bailando ");
    escribir(vista, document.body.querySelector('input[aria-label="Artista 1"]'), "Enrique Iglesias");
    vista.pulsar(boton("Guardar"));
    expect(guardados).toHaveLength(1);
    const antes = invitados.find((g) => g.id === "g3");
    const despues = guardados[0].find((g) => g.id === "g3");
    expect(despues).toEqual({ ...antes, cancion: "Bailando — Enrique Iglesias" });
    expect(document.body.textContent, "se cierra").not.toContain("Canciones · Pacheco, Míriam");
    vista.desmontar();
  });

  it("sin cambios, «Guardar» cierra sin subir nada", () => {
    const { vista, guardados } = abrirMiriam();
    vista.pulsar(boton("Guardar"));
    expect(guardados).toHaveLength(0);
    vista.desmontar();
  });

  it("«Cancelar» con algo escrito pregunta antes de descartar", () => {
    const { vista, guardados } = abrirMiriam();
    escribir(vista, document.body.querySelector('input[aria-label="Canción 1"]'), "Bailando");
    vista.pulsar(boton("Cancelar"));
    expect(document.body.textContent).toContain("¿Descartar los cambios?");
    vista.pulsar(boton("Sí, descartar"));
    expect(guardados).toHaveLength(0);
    expect(document.body.textContent).not.toContain("Canciones · Pacheco, Míriam");
    vista.desmontar();
  });
});

// El formulario de la ficha (él, v50): nada sube hasta "Guardar", que no
// guarda sin los obligatorios; "Cancelar" descarta, preguntando antes; y
// mientras está abierto, no se sale por ningún otro sitio.
describe("el formulario: Guardar y Cancelar", () => {
  const botones = () => [...document.body.querySelectorAll("button")];
  const boton = (t) => botones().find((b) => b.textContent.trim() === t);
  const escribir = (vista, input, valor) =>
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, valor);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });

  // Los campos viven en apartados plegados (v52): hay que abrirlos.
  const abrirApartado = (vista, titulo) =>
    vista.pulsar(botones().find((b) => b.textContent.trim().startsWith(titulo)));
  const escribirEmail = (vista, valor) => {
    abrirApartado(vista, "Año nac.");
    escribir(vista, document.body.querySelector('input[placeholder="correo@ejemplo.com"]'), valor);
  };
  const escribirOtraAlergia = (vista, valor) => {
    abrirApartado(vista, "Alergias");
    const otras = [...document.body.querySelectorAll("label")].find((l) => l.textContent.trim() === "Otras");
    vista.pulsar(otras.querySelector("input"));
    escribir(vista, document.body.querySelector('input[aria-label="Otra alergia"]'), valor);
  };

  // Omar: esposo, sin alergias, y su familia no tiene email.
  function abrirOmar() {
    const guardados = [];
    const vista = montar(
      <VistaColaborador
        data={{ ...data, persistInvitados: (lista) => guardados.push(lista) }}
        colaboradorId="c1"
        esAnfitrionOriginal={false}
        setRol={() => {}}
        anfitrionToken={null}
        onCerrarSesion={() => {}}
      />
    );
    abrirPorMenu(vista);
    vista.pulsar(botones().find((b) => b.textContent.includes("Pacheco, Omar")));
    return { vista, guardados };
  }

  it("al pie «* Obligatorios», sin «Cerrar» ni el aviso largo del email", () => {
    const { vista } = abrirOmar();
    const html = vista.html;
    vista.desmontar();
    expect(html).toContain("* Obligatorios");
    expect(html).not.toContain("Nadie de esta familia tiene email");
    expect(boton("Cerrar")).toBeFalsy();
    // Su familia no tiene email y él es esposo: le toca, con asterisco.
    expect(html).toContain("Email *");
  });

  it("sin los obligatorios, «Guardar» no guarda y la ficha sigue abierta", () => {
    const { vista, guardados } = abrirOmar();
    vista.pulsar(boton("Guardar"));
    expect(guardados).toHaveLength(0);
    expect(boton("Guardar")).toBeTruthy();
    vista.desmontar();
  });

  // v50.4: el cursor va al primero que falta, y lo que falta late en rojo
  // hasta rellenarlo.
  it("«Guardar» abre el apartado del primero que falta, lleva el cursor y lo que falta late", () => {
    const { vista } = abrirOmar();
    vista.pulsar(boton("Guardar"));
    const email = document.body.querySelector('[data-campo="email"]');
    expect(email, "el apartado del email tenía que abrirse solo").toBeTruthy();
    expect(email.contains(document.activeElement)).toBe(true);
    expect(document.body.querySelector('[data-apartado="datos"]').className).toContain("ficha-incompleta");
    // Alergias sigue cerrado (uno abierto a la vez), pero late igual.
    expect(document.body.querySelector('[data-apartado="alergias"]').className).toContain("ficha-incompleta");
    expect(document.body.textContent).toContain("Faltan datos");
    escribirOtraAlergia(vista, "Marisco");
    expect(document.body.querySelector('[data-apartado="alergias"]').className ?? "").not.toContain("ficha-incompleta");
    vista.desmontar();
  });

  // La foto de boda de Omar (esposo): «No», que no tienen (v58.2).
  // Si Guardar ya abrió el apartado, no se vuelve a pulsar: lo cerraría.
  const marcarSinFotoBoda = (vista) => {
    const casilla = () => [...document.body.querySelectorAll("label")].find((l) => l.title === "No tienen foto de boda");
    if (!casilla()) abrirApartado(vista, "Boda");
    vista.pulsar(casilla().querySelector("input"));
  };

  it("con todo lo obligatorio, «Guardar» sube una vez y cierra", () => {
    const { vista, guardados } = abrirOmar();
    escribirEmail(vista, "omar@ejemplo.com");
    escribirOtraAlergia(vista, "Marisco");
    marcarSinFotoBoda(vista);
    expect(guardados).toHaveLength(0); // escribir no sube nada
    vista.pulsar(boton("Guardar"));
    expect(guardados).toHaveLength(1);
    const omar = guardados[0].find((g) => g.id === "g2");
    expect(omar.email).toBe("omar@ejemplo.com");
    expect(omar.alergias).toBe("Marisco");
    expect(boton("Guardar")).toBeFalsy();
    vista.desmontar();
  });

  // El caso de Daniel Luis (v58.2): con lo obligatorio ya relleno, escribir
  // solo la canción y pulsar «Guardar» la sube. Lucía: menor, con año y
  // alergias, sin pagar.
  it("con lo obligatorio completo, escribir solo la canción y «Guardar» la sube", () => {
    const guardados = [];
    const vista = montar(
      <VistaColaborador data={{ ...data, persistInvitados: (lista) => guardados.push(lista) }} colaboradorId="c1" esAnfitrionOriginal={false} setRol={() => {}} anfitrionToken={null} onCerrarSesion={() => {}} />
    );
    abrirPorMenu(vista);
    vista.pulsar(botones().find((b) => b.textContent.includes("Pacheco, Lucía")));
    abrirApartado(vista, "Canciones");
    // Tres huecos de «Canción» y «Artista» (v69): se rellena el primero.
    expect(document.body.querySelectorAll('input[placeholder="Canción"]')).toHaveLength(3);
    escribir(vista, document.body.querySelector('input[aria-label="Canción 1"]'), "Bailando");
    escribir(vista, document.body.querySelector('input[aria-label="Artista 1"]'), "Enrique Iglesias");
    vista.pulsar(boton("Guardar"));
    expect(guardados).toHaveLength(1);
    expect(guardados[0].find((g) => g.id === "g4").cancion).toBe("Bailando — Enrique Iglesias");
    vista.desmontar();
  });

  // Él, v58.2: un matrimonio sin foto y sin «No» no se guarda, y se dice.
  it("matrimonio sin foto de boda ni «No»: no guarda y avisa", () => {
    const { vista, guardados } = abrirOmar();
    escribirEmail(vista, "omar@ejemplo.com");
    escribirOtraAlergia(vista, "Marisco");
    vista.pulsar(boton("Guardar"));
    expect(guardados).toHaveLength(0);
    expect(document.body.textContent).toContain("Falta la foto de boda: súbela, o marca «No» si no tienen.");
    vista.pulsar(boton("Entendido"));
    marcarSinFotoBoda(vista);
    vista.pulsar(boton("Guardar"));
    expect(guardados).toHaveLength(1);
    vista.desmontar();
  });

  // Él, v58.3: foto y año en bloque. Con foto y sin año, no guarda.
  it("con foto de boda y sin año: no guarda y avisa", () => {
    const guardados = [];
    const sinAnio = invitados.map((g) => (g.grupoFamiliar === "Pacheco01" ? { ...g, anioBoda: "" } : g));
    const vista = montar(
      <VistaColaborador
        data={{ ...data, invitados: sinAnio, fotosFamiliares: { Pacheco01: "https://ejemplo.com/boda.jpg" }, persistInvitados: (lista) => guardados.push(lista) }}
        colaboradorId="c1" esAnfitrionOriginal={false} setRol={() => {}} anfitrionToken={null} onCerrarSesion={() => {}}
      />
    );
    abrirPorMenu(vista);
    vista.pulsar(botones().find((b) => b.textContent.includes("Pacheco, Omar")));
    escribirEmail(vista, "omar@ejemplo.com");
    escribirOtraAlergia(vista, "Marisco");
    vista.pulsar(boton("Guardar"));
    expect(guardados).toHaveLength(0);
    expect(document.body.textContent).toContain("Falta el año de boda: con la foto, va su año.");
    vista.desmontar();
  });

  it("«Cancelar» con algo escrito pregunta «¿Descartar los cambios?»", () => {
    const { vista, guardados } = abrirOmar();
    escribirOtraAlergia(vista, "Marisco");
    vista.pulsar(boton("Cancelar"));
    expect(document.body.textContent).toContain("¿Descartar los cambios?");
    // "No" vuelve al formulario con lo escrito.
    vista.pulsar(boton("No"));
    expect(document.body.querySelector('input[aria-label="Otra alergia"]').value).toBe("Marisco");
    // "Sí, descartar" cierra sin subir nada.
    vista.pulsar(boton("Cancelar"));
    vista.pulsar(boton("Sí, descartar"));
    expect(guardados).toHaveLength(0);
    expect(boton("Guardar")).toBeFalsy();
    vista.desmontar();
  });

  // v61.2: la X de la ventana, igual que «Cancelar».
  it("la X del formulario con algo escrito pregunta «¿Descartar los cambios?»", () => {
    const { vista, guardados } = abrirOmar();
    escribirOtraAlergia(vista, "Marisco");
    vista.pulsar(document.body.querySelector('button[aria-label="Cerrar"]'));
    expect(document.body.textContent).toContain("¿Descartar los cambios?");
    vista.pulsar(boton("No"));
    expect(document.body.querySelector('input[aria-label="Otra alergia"]').value).toBe("Marisco");
    vista.pulsar(document.body.querySelector('button[aria-label="Cerrar"]'));
    vista.pulsar(boton("Sí, descartar"));
    expect(guardados).toHaveLength(0);
    expect(boton("Guardar")).toBeFalsy();
    vista.desmontar();
  });

  // v52: seis apartados plegados, uno abierto a la vez; Boda solo O y A.
  it("todo cerrado al abrir, y uno solo abierto a la vez", () => {
    const { vista } = abrirOmar();
    expect(document.body.querySelector('input[placeholder="correo@ejemplo.com"]')).toBeFalsy();
    abrirApartado(vista, "Año nac.");
    expect(document.body.querySelector('input[placeholder="correo@ejemplo.com"]')).toBeTruthy();
    abrirApartado(vista, "Canciones");
    expect(document.body.querySelector('input[placeholder="correo@ejemplo.com"]')).toBeFalsy();
    expect(document.body.querySelector('input[placeholder="Artista"]')).toBeTruthy();
    vista.desmontar();
  });

  it("«Boda» sale al esposo, no a quien no viene con pareja", () => {
    const { vista } = abrirOmar();
    expect(botones().some((b) => b.textContent.trim().startsWith("Boda"))).toBe(true);
    vista.desmontar();
    const otra = montar(
      <VistaColaborador data={data} colaboradorId="c1" esAnfitrionOriginal={false} setRol={() => {}} anfitrionToken={null} onCerrarSesion={() => {}} />
    );
    abrirPorMenu(otra);
    otra.pulsar(botones().find((b) => b.textContent.includes("Pacheco, Lucía")));
    expect(botones().some((b) => b.textContent.trim().startsWith("Boda"))).toBe(false);
    otra.desmontar();
  });

  it("en Alergias, el campo de «Otras» solo sale al marcarla", () => {
    const { vista } = abrirOmar();
    abrirApartado(vista, "Alergias");
    expect(document.body.querySelector('input[aria-label="Otra alergia"]')).toBeFalsy();
    const otras = [...document.body.querySelectorAll("label")].find((l) => l.textContent.trim() === "Otras");
    vista.pulsar(otras.querySelector("input"));
    expect(document.body.querySelector('input[aria-label="Otra alergia"]')).toBeTruthy();
    vista.desmontar();
  });

  it("«Cancelar» sin cambios cierra sin preguntar", () => {
    const { vista } = abrirOmar();
    vista.pulsar(boton("Cancelar"));
    expect(document.body.textContent).not.toContain("¿Descartar los cambios?");
    expect(boton("Guardar")).toBeFalsy();
    vista.desmontar();
  });

  it("con la ficha abierta, tocar otra fila no la cierra (se perdería lo escrito)", () => {
    const { vista } = abrirOmar();
    escribirOtraAlergia(vista, "Marisco");
    vista.pulsar(botones().find((b) => b.textContent.includes("Pacheco, Lucía")));
    vista.pulsar(botones().find((b) => b.textContent.includes("Pacheco, Omar")));
    expect(document.body.querySelector('input[aria-label="Otra alergia"]').value).toBe("Marisco");
    vista.desmontar();
  });
});

// v50.6: el colaborador tiene su "Abrir sección…", con el sello de sus
// fichas incompletas encima y solo sus líneas dentro.
describe("el «Abrir sección…» del colaborador", () => {
  const botones = () => [...document.body.querySelectorAll("button")];
  const montarVista = (extra = {}) =>
    montar(
      <VistaColaborador data={{ ...data, ...extra }} colaboradorId="c1" esAnfitrionOriginal={false} setRol={() => {}} anfitrionToken={null} onCerrarSesion={() => {}} />
    );

  // v63.5: al desplegarse, el velo claro esmerilado detrás; tocarlo cierra.
  // v95.9 (él: «esta idea también cuando apriete el botón de inicio»): a
  // pantalla entera, como el de los submenús (en la v63.6 era solo un dedo
  // alrededor de los botones), y un poco menos blanco.
  it("desplegado, pone el velo claro detrás, a pantalla entera", () => {
    const vista = montarVista();
    vista.pulsar(botones().find((b) => b.textContent.includes("Abrir sección")));
    const velo = document.body.querySelector("[data-velo-menu]");
    expect(velo, "el velo del menú").toBeTruthy();
    expect(velo.style.background).toBe("rgba(239, 233, 222, 0.42)");
    vista.desmontar();
    expect(velo.style.inset).toBe("0px");
    expect(velo.style.width).toBe("");
  });

  it("lleva el sello encima, y ya no hay botones sueltos", () => {
    const vista = montarVista();
    const abrir = botones().find((b) => b.textContent.includes("Abrir sección"));
    expect(abrir.textContent).toMatch(/\d/); // el número del sello
    expect(botones().some((b) => b.textContent.includes("Abrir formulario"))).toBe(false);
    expect(botones().some((b) => b.textContent.trim().endsWith("Mi cuenta"))).toBe(false);
    vista.desmontar();
  });

  it("dentro: Formulario y Mi cuenta; lo de permiso, solo con permiso", () => {
    const vista = montarVista();
    vista.pulsar(botones().find((b) => b.textContent.includes("Abrir sección")));
    const nombres = botones().map((b) => b.textContent.trim().replace(/^\d+|\d+$/g, ""));
    expect(nombres).toContain("Formulario");
    expect(nombres).toContain("Mi cuenta");
    expect(nombres).not.toContain("Datos evento");
    expect(nombres).not.toContain("Invitaciones");
    vista.pulsar(botones().find((b) => b.textContent.trim() === "Mi cuenta"));
    expect(document.body.textContent).toContain("Cerrar sesión");
    vista.desmontar();
  });

  // El permiso Multimedia (v57.2): Música, solo a quien lo tiene.
  it("«Multimedia», solo con su permiso", () => {
    const nombresCon = (permisos) => {
      const vista = montarVista({ colaboradores: [{ ...colaboradores[0], permisos }] });
      vista.pulsar(botones().find((b) => b.textContent.includes("Abrir sección")));
      const nombres = botones().map((b) => b.textContent.trim().replace(/^\d+|\d+$/g, ""));
      vista.desmontar();
      return nombres;
    };
    expect(nombresCon([])).not.toContain("Multimedia");
    expect(nombresCon(["multimedia"])).toContain("Multimedia");
    expect(nombresCon(["multimedia:sorpresa:fotos1"])).toContain("Multimedia");
    expect(nombresCon(["multimedia:sorpresa:quitada"])).not.toContain("Multimedia");
  });
});

// En el móvil, el formulario va a pantalla entera en la barra de ventanas
// (él, v57.1); en el ordenador, sigue siendo una ventana flotante.
describe("el formulario en la barra de ventanas del móvil", () => {
  const conTactil = (fn) => {
    const antes = window.matchMedia;
    window.matchMedia = () => ({ matches: true });
    try {
      return fn();
    } finally {
      window.matchMedia = antes;
    }
  };
  const barraDe = (extra = {}) => ({
    delante: "inicio",
    formularioEnBarra: false,
    abrirFormulario: () => {},
    cerrarFormulario: () => {},
    ...extra,
  });

  it("en el móvil, «Formulario» lo manda a la barra", () =>
    conTactil(() => {
      const abiertos = [];
      const vista = montar(
        <VistaColaborador data={data} colaboradorId="c1" esAnfitrionOriginal={false} setRol={() => {}} anfitrionToken={null} onCerrarSesion={() => {}} barra={barraDe({ abrirFormulario: () => abiertos.push(1) })} />
      );
      abrirPorMenu(vista);
      expect(abiertos).toEqual([1]);
      vista.desmontar();
    }));

  it("en la barra y delante, se dibuja a pantalla entera; detrás, sigue montado pero oculto", () =>
    conTactil(() => {
      const dibujarCon = (delante) => {
        const vista = montar(
          <VistaColaborador data={data} colaboradorId="c1" esAnfitrionOriginal={false} setRol={() => {}} anfitrionToken={null} onCerrarSesion={() => {}} barra={barraDe({ formularioEnBarra: true, delante })} />
        );
        const ventana = document.body.querySelector(".ventana-fija");
        const capa = ventana?.parentElement;
        const resultado = {
          hay: Boolean(ventana),
          oculta: capa?.style.display === "none",
          texto: document.body.textContent,
          desplaza: ventana?.querySelector(".ventana-cuerpo")?.style.overflowY,
          conX: Boolean(ventana?.querySelector('button[aria-label="Cerrar"]')),
        };
        vista.desmontar();
        return resultado;
      };
      const delante = dibujarCon("formulario");
      expect(delante.hay).toBe(true);
      // Su cuerpo desplaza: si no, lo de abajo (y «Guardar») no se alcanza.
      expect(delante.desplaza).toBe("auto");
      // Y se cierra desde arriba, como toda ventana (norma 5).
      expect(delante.conX).toBe(true);
      expect(delante.oculta).toBe(false);
      expect(delante.texto).toContain("Tus datos");
      const detras = dibujarCon("inicio");
      expect(detras.hay).toBe(true);
      expect(detras.oculta).toBe(true);
    }));
});

// v79.1: en un Android, abrir «Avisos en este móvil» dejaba el panel en
// blanco: contaba como la ficha de un invitado y lo escondía todo.
it("abrir «Avisos en este móvil» no esconde el panel", async () => {
  const registro = { pushManager: { getSubscription: async () => null } };
  Object.defineProperty(navigator, "serviceWorker", { value: { getRegistration: async () => registro }, configurable: true });
  window.PushManager = function () {};
  window.Notification = { permission: "default" };
  let vista;
  await act(async () => {
    vista = montar(
      <VistaColaborador data={data} colaboradorId="c1" esAnfitrionOriginal={false} setRol={() => {}} anfitrionToken={null} onCerrarSesion={() => {}} />
    );
  });
  abrirPorMenu(vista);
  // Que el apartado pregunte al móvil (es asíncrono).
  await act(async () => {});
  const avisos = [...vista.contenedor.querySelectorAll("button")].find((b) => b.textContent.includes("Avisos en este móvil"));
  expect(avisos).toBeTruthy();
  await act(async () => vista.pulsar(avisos));
  // El bloque de arriba (con «Tus datos») sigue a la vista en el móvil.
  const tusDatos = [...vista.contenedor.querySelectorAll("button")].find((b) => b.textContent.includes("Tus datos"));
  expect(tusDatos.closest(".hidden")).toBeNull();
  // Y se puede cerrar: volver a tocarlo lo pliega.
  await act(async () => vista.pulsar(avisos));
  expect(document.body.textContent).not.toContain("Activar avisos");
  vista.desmontar();
  delete navigator.serviceWorker;
  delete window.PushManager;
  delete window.Notification;
});

describe("«Lo nuevo» arriba del Inicio (v81.9)", () => {
  const montarInicio = (esAnfitrionOriginal = false) =>
    montar(<VistaColaborador data={data} colaboradorId="c1" esAnfitrionOriginal={esAnfitrionOriginal} setRol={() => {}} anfitrionToken={null} onCerrarSesion={() => {}} />);

  afterEach(() => vi.useRealTimers());

  it("al entrar, lo primero, plegado en una línea; al tocarlo, las novedades", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-10T12:00:00"));
    for (const anfitrion of [false, true]) {
      const vista = montarInicio(anfitrion);
      const html = vista.html;
      expect(html, anfitrion ? "vista previa" : "colaborador").toContain("Lo nuevo");
      expect(html.indexOf("Lo nuevo"), "antes que la Portada").toBeLessThan(html.indexOf("Abrir sección"));
      expect(html, "plegado").not.toContain("Escucha en la ficha de tu invitado");
      vista.pulsar([...document.body.querySelectorAll("button")].find((b) => b.textContent.includes("Lo nuevo")));
      expect(vista.html).toContain("Escucha en la ficha de tu invitado");
      expect(vista.html).toContain("el mensaje ya sale escrito");
      // Los pasos, siempre (v82): aquí no es un móvil ni le falta instalarla.
      expect(vista.html).toContain("Instala la app");
      expect(vista.html).toContain("«Añadir a pantalla de inicio»");
      vista.desmontar();
    }
  });

  it("en el panel ya no está: un solo sitio", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-10T12:00:00"));
    const html = abrirFormulario();
    expect((html.match(/Lo nuevo/g) || []).length).toBe(1);
  });

  it("pasada su fecha, se va sola", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const [a, m, d] = LO_NUEVO_HASTA.split("-").map(Number);
    vi.setSystemTime(new Date(a, m - 1, d + 1, 9));
    const vista = montarInicio();
    expect(vista.html).not.toContain("Lo nuevo");
    vista.desmontar();
  });
});

// v85.2 (él): con la familia pagada la ficha ya no se abre; en la fila, el
// teléfono y a su derecha WhatsApp, con su enlace personal al tablón, y la
// fila de esa persona se marca mientras su menú está abierto.
it("la fila lleva teléfono y WhatsApp; su menú trae «Enlace tablón» y marca a quién va", () => {
  const conTelefono = invitados.map((g) => (g.id === "g1" ? { ...g, pagado: true, telefono: "+34612345678", claveTablon: "k7q2xw9a" } : g));
  const vista = montar(
    <VistaColaborador
      data={{ ...data, invitados: conTelefono, tokenTablon: "11111111-2222-3333-4444-555555555555" }}
      colaboradorId="c1"
      esAnfitrionOriginal={false}
      setRol={() => {}}
      anfitrionToken={null}
      onCerrarSesion={() => {}}
    />
  );
  abrirPorMenu(vista);
  // Su familia, ya cerrada: se despliega para ver a cada uno.
  vista.pulsar([...document.body.querySelectorAll("button")].find((b) => /^Barrios\s*\d/.test(b.textContent.trim())));
  const llamar = document.body.querySelector('a[aria-label="Llamar a Barrios, Jacob"]');
  const whatsapp = document.body.querySelector('button[aria-label="Escribir a Barrios, Jacob por WhatsApp"]');
  expect(llamar).toBeTruthy();
  expect(whatsapp).toBeTruthy();
  // A la derecha del teléfono.
  expect(llamar.compareDocumentPosition(whatsapp) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  vista.pulsar(whatsapp);
  expect(document.body.textContent).toContain("Enlace tablón");
  expect(whatsapp.closest("[data-escribiendole]")).toBeTruthy();
  vista.desmontar();
});

// El DJ (v91.1): cuenta de colaborador solo para Multimedia. Sin invitados,
// sin «Formulario». Aquí, como lo ve el anfitrión con «Cambiar vista».
it("el DJ ve Multimedia y Mi cuenta, sin «Formulario»", () => {
  const dj = { id: "g9", nombre: "Julien", apellido: "Brown", grupoFamiliar: "Brown01", zona: "DJ", rolFamiliar: ROL_FAMILIAR.SUELTO, confirmado: true };
  const vista = montar(
    <VistaColaborador
      data={{ ...data, esAnfitrion: true, invitados: [...invitados, dj], colaboradores: [...colaboradores, { id: "c9", nombre: "Brown, Julien", invitadoId: "g9", email: "dj@dj.com", permisos: ["multimedia"] }] }}
      colaboradorId="c9"
      esAnfitrionOriginal={false}
      setRol={() => {}}
      anfitrionToken={null}
      onCerrarSesion={() => {}}
    />
  );
  const botones = () => [...document.body.querySelectorAll("button")];
  vista.pulsar(botones().find((b) => b.textContent.includes("Abrir sección")));
  const rotulos = botones().map((b) => b.textContent.trim().replace(/^\d+|\d+$/g, ""));
  expect(rotulos).toContain("Multimedia");
  expect(rotulos).toContain("Mi cuenta");
  expect(rotulos).not.toContain("Formulario");
  // Sin el permiso de la lista, no sale «Canciones» (v93.7: así se llama en el menú).
  expect(rotulos).not.toContain("Canciones");
  vista.desmontar();
});

it("con el permiso de la lista (v91.5), sale «Canciones» en su menú", () => {
  const vista = montar(
    <VistaColaborador data={{ ...data, colaboradores: [{ ...colaboradores[0], permisos: ["multimedia", "canciones_dj"] }] }} colaboradorId="c1" esAnfitrionOriginal={false} setRol={() => {}} anfitrionToken={null} onCerrarSesion={() => {}} />
  );
  const botones = () => [...document.body.querySelectorAll("button")];
  vista.pulsar(botones().find((b) => b.textContent.includes("Abrir sección")));
  expect(botones().map((b) => b.textContent.trim())).toContain("Canciones");
  vista.desmontar();
});

// v102.1 (él: «quiero darle permiso [al DJ] para ver el cronograma»): con el
// permiso, lo ve aunque no esté «Visible para colaboradores»; sin él, no.
it("con el permiso «Ver el cronograma», el cronograma del día en su inicio; sin él, no", () => {
  const conCronograma = { ...evento, cronogramaVisibleColaboradores: false, cronogramaHoraInicio: "18:00", cronogramaBloques: [{ texto: "Cena", duracionMin: 90 }] };
  const ver = (permisos) => {
    const vista = montar(
      <VistaColaborador data={{ ...data, evento: conCronograma, colaboradores: [{ ...colaboradores[0], permisos }] }} colaboradorId="c1" esAnfitrionOriginal={false} setRol={() => {}} anfitrionToken={null} onCerrarSesion={() => {}} />
    );
    const hay = Boolean(document.body.querySelector("[data-cronograma-vertical]"));
    vista.desmontar();
    return hay;
  };
  expect(ver(["cronograma_ver"])).toBe(true);
  expect(ver([])).toBe(false);
  // v126.2: quien lleva un tiempo en Multimedia también lo ve, con su botón
  // «Tiempo real»; quien solo lleva una sorpresa, no.
  expect(ver(["multimedia"])).toBe(true);
  expect(ver(["multimedia:sorpresa:fotos1"])).toBe(false);
  expect(ver(["multimedia:tiempo:0"])).toBe(true);
  const conBoton = montar(
    <VistaColaborador data={{ ...data, evento: conCronograma, colaboradores: [{ ...colaboradores[0], permisos: ["multimedia:tiempo:0"] }] }} colaboradorId="c1" esAnfitrionOriginal={false} setRol={() => {}} anfitrionToken={null} onCerrarSesion={() => {}} />
  );
  expect([...document.body.querySelectorAll("[data-cronograma-vertical] button")].some((b) => b.textContent.trim() === "Tiempo real")).toBe(true);
  conBoton.desmontar();
});

// v92 (él): «si hay cambios, un aviso al DJ en rojo "canciones nuevas o
// cambiadas"». Como lo ve el anfitrión con «Cambiar vista», con lo que el DJ
// vio ayer guardado en este aparato.
it("el DJ con canciones nuevas desde ayer: aviso rojo en su inicio, que abre la lista", async () => {
  const dj = { id: "g9", nombre: "Julien", apellido: "Brown", grupoFamiliar: "Brown01", zona: "DJ", rolFamiliar: ROL_FAMILIAR.SUELTO, confirmado: true };
  const conCancion = [
    { ...invitados[0], cancion: "Bamboleo — Gipsy Kings", anioNacimiento: "1990" },
    { ...invitados[1], cancion: "Titanium — David Guetta", anioNacimiento: "1990" },
  ];
  localStorage.setItem("canciones-dj-vistas-c9", JSON.stringify({ dia: "2026-11-18", desde: "2026-11-18", referencia: ["bamboleo"], ultima: ["bamboleo"] }));
  const vista = montar(
    <VistaColaborador
      data={{ ...data, esAnfitrion: true, invitados: [...conCancion, ...invitados.slice(2), dj], colaboradores: [...colaboradores, { id: "c9", nombre: "Brown, Julien", invitadoId: "g9", email: "dj@dj.com", permisos: ["multimedia", "canciones_dj"] }] }}
      colaboradorId="c9"
      esAnfitrionOriginal={false}
      setRol={() => {}}
      anfitrionToken={null}
      onCerrarSesion={() => {}}
    />
  );
  await act(async () => {});
  const aviso = [...document.body.querySelectorAll("button")].find((b) => b.textContent.includes("canción nueva o cambiada"));
  expect(aviso.textContent).toContain("1 canción nueva o cambiada desde el 18 nov");
  vista.pulsar(aviso);
  expect(document.body.textContent).toContain("Ver solo esas");
  vista.desmontar();
  localStorage.clear();
});

// El aviso rojo (v91.4, él: «solamente hay permiso de edición cuando se le
// permite editar texto»): Multimedia es un permiso en la app.
it("el aviso rojo: «de edición» solo para texto; Multimedia, «en la app»", () => {
  let vista = montar(
    <VistaColaborador data={{ ...data, colaboradores: [{ ...colaboradores[0], permisos: ["multimedia"] }] }} colaboradorId="c1" esAnfitrionOriginal={false} setRol={() => {}} anfitrionToken={null} onCerrarSesion={() => {}} />
  );
  expect(vista.contenedor.textContent).toContain("Tienes permiso en la app: Multimedia (todo el mando).");
  expect(vista.contenedor.textContent).not.toContain("edición");
  vista.desmontar();
  vista = montar(
    <VistaColaborador data={{ ...data, colaboradores: [{ ...colaboradores[0], permisos: ["novedades_editar", "multimedia"] }] }} colaboradorId="c1" esAnfitrionOriginal={false} setRol={() => {}} anfitrionToken={null} onCerrarSesion={() => {}} />
  );
  expect(vista.contenedor.textContent).toContain("Tienes permiso de edición: Editar el texto de Novedades.");
  expect(vista.contenedor.textContent).toContain("Tienes permiso en la app: Multimedia");
  vista.desmontar();
  // v126.2: dos botones sueltos son UN permiso.
  vista = montar(
    <VistaColaborador data={{ ...data, colaboradores: [{ ...colaboradores[0], permisos: ["multimedia:sorpresa:fotos2", "multimedia:sorpresa:fotos1"] }] }} colaboradorId="c1" esAnfitrionOriginal={false} setRol={() => {}} anfitrionToken={null} onCerrarSesion={() => {}} />
  );
  expect(vista.contenedor.textContent).toContain("Tienes permiso en la app: Multimedia (solo «Fotos 1» y «Fotos 2»).");
  vista.desmontar();
});
