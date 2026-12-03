// La ventana Invitaciones, DIBUJADA (v90.6, él: «remodelación general, no
// sigue los principios básicos de la app»): todo plegado con las cifras
// arriba, una línea por familia, el orden y el email al tocar el apellido,
// y los ajustes con las piezas de la app (Sí/No, BotonQuitar), sin casillas
// del navegador.
import { it, expect } from "vitest";
import { useState } from "react";
import { act } from "react";
import { montar } from "../../pruebas/dibujar";
import { VentanaInvitaciones } from "./VentanaInvitaciones";

const INVITADOS = [
  { id: "r", apellido: "Cabrera", nombre: "Rosa", email: "rosa@correo.es" },
  { id: "t", apellido: "Cabrera", nombre: "Tomás", email: "" },
  { id: "a", apellido: "Alonso", nombre: "Ana", email: "" },
];
const COLABORADORES = [{ id: "c1", nombre: "Alonso, Ana", invitadoId: "a", email: "ana@correo.es" }];

const NO_LISTAS = [
  { clave: "Pérez01", apellido: "Pérez", miembros: 2, motivos: [{ tipo: "noAsiste", texto: "No asisten" }] },
  {
    clave: "García01",
    apellido: "García",
    miembros: 3,
    motivos: [
      { tipo: "pago", texto: "Sin pagar 2" },
      { tipo: "mesa", texto: "Sin mesa 1" },
    ],
  },
];

// Alonso está enviada: su invitación, apuntada (v110.7: un email suyo sin
// ninguna cuenta como «sin reenviar»).
const INVITACION_ALONSO = { id: "base", tipo: "invitacion", destinatario: "ana@correo.es", exito: true, entrega: null, creadoEn: "2026-12-01T10:00:00Z" };

function dibujar({ evento = { imagenInvitacion: "https://x/plantilla.png" }, envioBloqueado = false, avisosEnviados = [INVITACION_ALONSO], consultaEntregas = null } = {}) {
  const guardados = { invitados: [], eventos: [], previews: [] };
  function Prueba() {
    const [invitados, setInvitados] = useState(INVITADOS);
    const [ev, setEv] = useState(evento);
    const data = {
      evento: ev,
      colaboradores: COLABORADORES,
      invitados,
      avisosEnviados,
      consultaEntregas,
      ordenFamiliares: {},
      persistOrdenFamiliares: () => {},
      persistInvitados: (l) => {
        guardados.invitados.push(l);
        setInvitados(l);
      },
      persistEvento: (e) => {
        guardados.eventos.push(e);
        setEv(e);
      },
    };
    const familias = [
      { clave: "Cabrera01", apellido: "Cabrera", confirmados: invitados.filter((g) => g.apellido === "Cabrera"), invitacionEnviada: false },
      { clave: "Alonso01", apellido: "Alonso", confirmados: invitados.filter((g) => g.apellido === "Alonso"), invitacionEnviada: true },
    ];
    return (
      <VentanaInvitaciones
        data={data}
        familiasListasParaInvitacion={familias}
        destinatariosConEmail={(f) => f.confirmados.map((m) => COLABORADORES.find((c) => c.invitadoId === m.id)?.email || m.email).filter(Boolean)}
        enviarATodos={async () => ({ enviados: [], fallidos: [] })}
        descargando={null}
        setDescargando={() => {}}
        abrirPreviewInvitacion={(f, soloA) => guardados.previews.push([f.clave, soloA])}
        generarImagenParaFamilia={async () => null}
        modoCalibracion={false}
        setModoCalibracion={() => {}}
        marcarInvitacionEnviada={() => {}}
        envioBloqueado={envioBloqueado}
        familiasNoListas={NO_LISTAS}
        onCerrar={() => {}}
      />
    );
  }
  const vista = montar(<Prueba />);
  const boton = (texto) =>
    [...document.body.querySelectorAll("button")].find((b) => b.textContent.trim().startsWith(texto) || b.getAttribute("aria-label") === texto);
  return { vista, guardados, boton };
}

it("al abrirla, todo plegado y las cifras arriba; sin casillas del navegador", () => {
  const { vista } = dibujar();
  const texto = vista.contenedor.textContent;
  for (const rotulo of ["Faltan", "Enviadas", "Sin email", "Enviar", "Plantilla", "Qué se imprime", "Calibración", "Cómo funciona"]) {
    expect(texto).toContain(rotulo);
  }
  expect(texto).toContain("1 sin enviar");
  // Plegado: ninguna familia a la vista todavía.
  expect(texto).not.toContain("Cabrera");
  expect(vista.contenedor.querySelector('input[type="checkbox"]')).toBeNull();
  vista.desmontar();
});

it("«Enviar»: una línea por familia; tocar el apellido enseña el orden y el email, que se corrige aquí y va a su ficha", () => {
  const { vista, guardados, boton } = dibujar();
  vista.pulsar(boton("Enviar"));
  expect(vista.contenedor.textContent).toContain("Cabrera");
  expect(vista.contenedor.textContent).toContain("Enviada");
  expect(vista.contenedor.querySelectorAll('button[aria-label="Descargar la invitación"]').length).toBe(2);
  vista.pulsar(boton("Cabrera"));
  const email = vista.contenedor.querySelector('input[aria-label="Email de Cabrera, Tomás"]');
  expect(email).toBeTruthy();
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(email, "tomas@correo.es");
    email.dispatchEvent(new Event("input", { bubbles: true }));
  });
  act(() => email.dispatchEvent(new FocusEvent("focusout", { bubbles: true })));
  const ultima = guardados.invitados.at(-1);
  expect(ultima.find((g) => g.id === "t").email).toBe("tomas@correo.es");
  vista.desmontar();
});

it("el email de quien también es colaborador se ve, pero se cambia en Colaboradores", () => {
  const { vista, boton } = dibujar();
  vista.pulsar(boton("Enviar"));
  vista.pulsar(boton("Alonso"));
  expect(vista.contenedor.querySelector('input[aria-label="Email de Alonso, Ana"]')).toBeNull();
  expect(vista.contenedor.textContent).toContain("ana@correo.es");
  vista.desmontar();
});

it("«Qué se imprime»: el Sí/No de la app guarda en el evento", () => {
  const { vista, guardados, boton } = dibujar();
  vista.pulsar(boton("Qué se imprime"));
  const hora = vista.contenedor.querySelector('[role="radiogroup"][aria-label="Imprimir hora"]');
  const no = [...hora.querySelectorAll("button")].find((b) => b.textContent === "No");
  vista.pulsar(no);
  expect(guardados.eventos.at(-1).imprimirHora).toBe(false);
  vista.desmontar();
});

it("«Plantilla»: quitarla es el círculo rojo de la app y pregunta antes", () => {
  const { vista, guardados, boton } = dibujar();
  vista.pulsar(boton("Plantilla"));
  vista.pulsar(boton("Quitar la plantilla"));
  expect(document.body.textContent).toContain("¿Quitar la plantilla?");
  expect(guardados.eventos).toEqual([]);
  vista.desmontar();
});

it("con la acomodación sin terminar (v90.7): lo dice, y se descarga pero no se envía", () => {
  const { vista, boton } = dibujar({ envioBloqueado: true });
  expect(vista.contenedor.textContent).toContain("bloqueado · 1 sin enviar");
  vista.pulsar(boton("Enviar"));
  expect(vista.contenedor.textContent).toContain("Bloqueado: falta marcar «Acomodación terminada» en Acomodación.");
  const enviar = [...vista.contenedor.querySelectorAll('button[aria-label="Enviar por email"], button[aria-label="Enviar otra vez por email"], button[title*="Acomodación terminada"]')];
  expect(enviar.length).toBeGreaterThan(0);
  enviar.forEach((b) => expect(b.disabled).toBe(true));
  vista.contenedor.querySelectorAll('button[aria-label="Descargar la invitación"]').forEach((b) => expect(b.disabled).toBe(false));
  vista.desmontar();
});

it("las cuentas cuadran (v90.8): «No listas» arriba, y su apartado dice por qué cada una", () => {
  const { vista, boton } = dibujar();
  const cabecera = vista.contenedor.textContent;
  for (const rotulo of ["Faltan", "Enviadas", "Sin email", "No listas"]) expect(cabecera).toContain(rotulo);
  expect(cabecera).toContain("2 familias");
  vista.pulsar(boton("No listas"));
  const texto = vista.contenedor.textContent;
  expect(texto).toContain("García");
  expect(texto).toContain("Sin pagar 2");
  expect(texto).toContain("Sin mesa 1");
  expect(texto).toContain("No asisten");
  // Sin pagar y sin mesa, cada uno de su color (él, v90.9).
  const color = (t) => vista.contenedor.querySelector(`[data-motivo="${t}"]`).style.color;
  expect(color("pago")).not.toBe(color("mesa"));
  vista.desmontar();
});

// v110 (él: «quiero una comprobación de que el email llegó»): la familia
// enviada dice si llegó o rebotó, y junto a qué email.
it("¿llegó?: «No llegó» en rojo, vuelve a «Faltan» y la marca junto al email; «Llegó» si llegó a todos", () => {
  const aviso = (entrega, creadoEn, exito = true) => ({ id: creadoEn, tipo: "invitacion", destinatario: "ana@correo.es", exito, entrega, creadoEn });
  // Rechazada por Resend (el límite de 100 al día).
  let { vista, boton } = dibujar({ avisosEnviados: [aviso(null, "2026-12-03T10:00:00Z", false)] });
  // Vuelve a faltar: Cabrera (sin enviar) y Alonso (no le llegó).
  expect(vista.contenedor.textContent).toContain("2 sin enviar");
  vista.pulsar(boton("Enviar"));
  const pastilla = () => vista.contenedor.querySelector("[data-entrega-familia]");
  expect(pastilla().dataset.entregaFamilia).toBe("noLlego");
  // v110.5: el porqué en la pastilla: no salió (el límite).
  expect(pastilla().textContent).toContain("No salió");
  expect(pastilla().title).toContain("ana@correo.es");
  vista.pulsar(boton("Alonso"));
  expect(vista.contenedor.querySelector('[data-entrega="rechazado"]')).toBeTruthy();
  // v110.1: el porqué, escrito (en el móvil el texto de la marca no se ve).
  expect(vista.contenedor.textContent).toContain("ana@correo.es: no salió: Resend lo rechazó (por ejemplo, pasado el límite de 100 al día)");
  vista.desmontar();

  // Corregida y reenviada: cuenta la última, que llegó.
  ({ vista, boton } = dibujar({ avisosEnviados: [aviso("bounced", "2026-12-03T10:00:00Z"), aviso("delivered", "2026-12-03T11:00:00Z")] }));
  vista.pulsar(boton("Enviar"));
  expect(pastilla().dataset.entregaFamilia).toBe("llego");
  expect(pastilla().textContent).toContain("Llegó");
  vista.desmontar();

  // Sin saberlo aún: «Enviada», como siempre.
  ({ vista, boton } = dibujar({ avisosEnviados: [aviso("sent", "2026-12-03T10:00:00Z")] }));
  vista.pulsar(boton("Enviar"));
  expect(pastilla().dataset.entregaFamilia).toBe("enviada");
  vista.desmontar();
});

// v110.3: con la llave de Resend que solo deja enviar no se sabe si
// llegaron; en Invitaciones no se decía y parecía que todo había llegado.
it("si la llave de Resend no deja consultar, «Enviar» lo dice", () => {
  const { vista, boton } = dibujar({ consultaEntregas: "llave" });
  vista.pulsar(boton("Enviar"));
  expect(vista.contenedor.textContent).toContain("la llave de Resend tiene que ser «Full access»");
  vista.desmontar();
});

// v110.5 (él: «necesito un botón que me muestre lo que necesito», sin bajar):
// las cifras de arriba filtran la lista de «Enviar».
it("tocar «Faltan» o «Enviadas» deja solo esas familias; otra vez, todas", () => {
  const { vista, boton } = dibujar();
  const familias = () => [...vista.contenedor.querySelectorAll("button[aria-expanded]")].map((b) => b.textContent.split("·")[0].trim());
  vista.pulsar(boton("Faltan"));
  // Abre «Enviar» solo: no hay que buscarlo.
  expect(familias()).toEqual(["Cabrera"]);
  vista.pulsar(boton("Enviadas"));
  expect(familias()).toEqual(["Alonso"]);
  vista.pulsar(boton("Enviadas"));
  expect(familias().sort()).toEqual(["Alonso", "Cabrera"]);
  // «No listas» abre su apartado.
  vista.pulsar(boton("No listas"));
  expect(vista.contenedor.textContent).toContain("Sin pagar 2");
  vista.desmontar();
});

it("la pastilla dice por qué no llegó: rebotó", () => {
  const { vista, boton } = dibujar({ avisosEnviados: [{ id: "1", tipo: "invitacion", destinatario: "ana@correo.es", exito: true, entrega: "bounced", creadoEn: "2026-12-03T10:00:00Z" }] });
  vista.pulsar(boton("Faltan"));
  expect(vista.contenedor.querySelector("[data-entrega-familia]").textContent).toContain("Rebotó");
  vista.desmontar();
});

// v110.6 (su captura: «1 falló» se perdía entre 66 verdes; él: «falta el
// filtro con los 3 colores»): arriba, los tres colores de las pastillas.
it("los tres colores de arriba dejan solo esas familias", () => {
  const { vista, boton } = dibujar({ avisosEnviados: [{ id: "1", tipo: "invitacion", destinatario: "ana@correo.es", exito: true, entrega: "sent", creadoEn: "2026-12-03T10:00:00Z" }] });
  const familias = () => [...vista.contenedor.querySelectorAll("button[aria-expanded]")].map((b) => b.textContent.split("·")[0].trim());
  expect(boton("Falló").textContent).toContain("0");
  vista.pulsar(boton("Sin saber"));
  expect(familias()).toEqual(["Alonso"]);
  vista.pulsar(boton("Llegó"));
  expect(vista.contenedor.textContent).toContain("Ninguna así.");
  vista.desmontar();
});

it("«Falló» recoge las que rebotaron (también en Faltan)", () => {
  const { vista, boton } = dibujar({ avisosEnviados: [{ id: "1", tipo: "invitacion", destinatario: "ana@correo.es", exito: true, entrega: "bounced", creadoEn: "2026-12-03T10:00:00Z" }] });
  const familias = () => [...vista.contenedor.querySelectorAll("button[aria-expanded]")].map((b) => b.textContent.split("·")[0].trim());
  vista.pulsar(boton("Falló"));
  expect(familias()).toEqual(["Alonso"]);
  vista.desmontar();
});

// v110.7 (él: «al corregir el email se me pone verde, dando a entender que
// llegó, pero yo no lo he reenviado»).
it("corregido el email y sin reenviar, no sale verde: «Sin reenviar», y vuelve a Faltan", () => {
  const { vista, boton } = dibujar({ avisosEnviados: [{ id: "1", tipo: "invitacion", destinatario: "ana@mal.es", exito: true, entrega: "bounced", creadoEn: "2026-12-03T10:00:00Z" }] });
  vista.pulsar(boton("Faltan"));
  const pastilla = vista.contenedor.querySelector("[data-entrega-familia]");
  expect(pastilla.textContent).toContain("Sin reenviar");
  vista.pulsar(boton("Alonso"));
  expect(vista.contenedor.textContent).toContain("aún no se le ha enviado (email corregido o nuevo). Reenvíala.");
  vista.desmontar();
});

// v110.7 (él: «debe permitirme enviar solamente al miembro de la familia que
// tenía mal el email»).
it("«Solo a este»: con el email corregido, la envía solo a ese; si rebotó, primero se corrige", () => {
  let { vista, boton, guardados } = dibujar({ avisosEnviados: [{ id: "1", tipo: "invitacion", destinatario: "ana@mal.es", exito: true, entrega: "bounced", creadoEn: "2026-12-03T10:00:00Z" }] });
  vista.pulsar(boton("Faltan"));
  vista.pulsar(boton("Alonso"));
  vista.pulsar(boton("Solo a este"));
  expect(guardados.previews).toEqual([["Alonso01", "ana@correo.es"]]);
  vista.desmontar();

  // Rebotó y aún sin corregir: no se ofrece reenviar al mismo email.
  ({ vista, boton } = dibujar({ avisosEnviados: [{ id: "1", tipo: "invitacion", destinatario: "ana@correo.es", exito: true, entrega: "bounced", creadoEn: "2026-12-03T10:00:00Z" }] }));
  vista.pulsar(boton("Faltan"));
  vista.pulsar(boton("Alonso"));
  expect(boton("Solo a este")).toBeUndefined();
  vista.desmontar();
});
