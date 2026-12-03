// ¿Llegó el email? (v110, él).
import { describe, it, expect } from "vitest";
import { estadoEntrega, entregaDeInvitacion, fallidoDeEmail, noLlego, grupoEntrega, grupoDeFamilia, textoFamilia, TEXTO_ENTREGA } from "./entregaEmail";

describe("el estado de un email", () => {
  it("lo que dice Resend manda; antes, si lo aceptó", () => {
    expect(estadoEntrega({ entrega: "delivered" })).toBe("llego");
    expect(estadoEntrega({ entrega: "opened", exito: true })).toBe("llego");
    expect(estadoEntrega({ entrega: "bounced", exito: true })).toBe("reboto");
    expect(estadoEntrega({ entrega: "suppressed" })).toBe("reboto");
    expect(estadoEntrega({ entrega: "complained" })).toBe("spam");
    expect(estadoEntrega({ entrega: "delivery_delayed" })).toBe("retrasado");
    expect(estadoEntrega({ entrega: "sent", exito: true })).toBe("enCamino");
    expect(estadoEntrega({ exito: true })).toBe("enCamino");
    expect(estadoEntrega({ exito: false })).toBe("rechazado");
    expect(estadoEntrega({})).toBe("sinConfirmar");
    // Un evento que no conocemos: queda lo que se sabe.
    expect(estadoEntrega({ entrega: "otro", exito: true })).toBe("enCamino");
  });

  it("cada estado tiene su texto; no llegó = rebotó o rechazado", () => {
    for (const e of ["llego", "spam", "reboto", "rechazado", "sinEnviar", "retrasado", "enCamino", "sinConfirmar"]) expect(TEXTO_ENTREGA[e]).toBeTruthy();
    expect(["reboto", "rechazado", "sinEnviar"].every(noLlego)).toBe(true);
    expect(["llego", "spam", "retrasado", "enCamino", "sinConfirmar"].some(noLlego)).toBe(false);
  });
});

// v110.4 (él: «necesito 3 colores»).
describe("los tres colores", () => {
  it("verde llegó, dorado aún sin saber, rojo no llegó", () => {
    expect(["llego", "spam"].map(grupoEntrega)).toEqual(["llego", "llego"]);
    expect(["reboto", "rechazado"].map(grupoEntrega)).toEqual(["noLlego", "noLlego"]);
    expect(["enCamino", "retrasado", "sinConfirmar", undefined].map(grupoEntrega)).toEqual(["sinSaber", "sinSaber", "sinSaber", "sinSaber"]);
  });

  it("la familia: si falló a alguno, rojo; sin invitación seguida, dorado", () => {
    expect(["llego", "noLlego", "parcial", "enCamino", undefined].map(grupoDeFamilia)).toEqual(["llego", "noLlego", "noLlego", "sinSaber", "sinSaber"]);
  });
});

describe("la invitación de una familia", () => {
  const inv = (para, entrega, creadoEn, tipo = "invitacion") => ({ destinatario: para, entrega, creadoEn, tipo, exito: true });

  it("si falló alguno de sus emails, a medias, y dice a cuál", () => {
    const avisos = [inv("ana@correo.es", "delivered", "2026-12-03T10:00"), inv("Luis@Correo.es ", "bounced", "2026-12-03T10:00")];
    const e = entregaDeInvitacion(avisos, ["ana@correo.es", "luis@correo.es"]);
    expect(e.estado).toBe("parcial");
    expect(e.fallidos).toEqual(["luis@correo.es"]);
    expect(fallidoDeEmail(e, " LUIS@correo.es")).toBe("reboto");
    expect(fallidoDeEmail(e, "ana@correo.es")).toBeNull();
  });

  // v110 (él): pasado el límite de 100 al día, Resend rechaza el resto.
  it("si no llegó a ninguno (rechazado por el límite, o rebotó), no llegó", () => {
    const rechazado = (para) => ({ destinatario: para, tipo: "invitacion", exito: false, creadoEn: "2026-12-03T10:00" });
    const e = entregaDeInvitacion([rechazado("ana@correo.es"), inv("luis@correo.es", "bounced", "2026-12-03T10:00")], ["ana@correo.es", "luis@correo.es"]);
    expect(e.estado).toBe("noLlego");
    expect(fallidoDeEmail(e, "ana@correo.es")).toBe("rechazado");
    expect(TEXTO_ENTREGA.rechazado).toContain("límite de 100");
  });

  it("llegó si llegó a todos; si aún no se sabe de alguno, en camino", () => {
    expect(entregaDeInvitacion([inv("ana@correo.es", "delivered", "2026-12-03T10:00")], ["ana@correo.es"]).estado).toBe("llego");
    const avisos = [inv("ana@correo.es", "delivered", "2026-12-03T10:00"), inv("luis@correo.es", null, "2026-12-03T10:00")];
    expect(entregaDeInvitacion(avisos, ["ana@correo.es", "luis@correo.es"]).estado).toBe("enCamino");
  });

  it("cuenta la última a cada email: corregida y reenviada, ya no sale en rojo", () => {
    const avisos = [inv("ana@correo.es", "bounced", "2026-12-03T10:00"), inv("ana@correo.es", "delivered", "2026-12-03T11:00")];
    expect(entregaDeInvitacion(avisos, ["ana@correo.es"]).estado).toBe("llego");
    // El email viejo, mal escrito, ya no es de la familia: no cuenta.
    const corregido = [inv("ana@corero.es", "bounced", "2026-12-03T10:00"), inv("ana@correo.es", "delivered", "2026-12-03T11:00")];
    expect(entregaDeInvitacion(corregido, ["ana@correo.es"]).estado).toBe("llego");
  });

  it("solo cuentan las invitaciones a sus emails de ahora; sin email, nada", () => {
    // Un email suyo sin ninguna invitación: aún no se le ha enviado.
    expect(entregaDeInvitacion([inv("ana@correo.es", "delivered", "2026-12-03T10:00", "asignados")], ["ana@correo.es"]).porEmail["ana@correo.es"]).toBe("sinEnviar");
    expect(entregaDeInvitacion([inv("otro@correo.es", "delivered", "2026-12-03T10:00")], ["ana@correo.es"]).estado).toBe("noLlego");
    expect(entregaDeInvitacion([], [])).toBeNull();
    expect(entregaDeInvitacion([], ["", " "])).toBeNull();
  });

  // v110.7 (él: «al corregir el email se me pone verde, pero no lo he reenviado»).
  it("corregido y sin reenviar: no llegó a ese email, aunque llegara a los demás", () => {
    const avisos = [inv("ana@correo.es", "delivered", "2026-12-03T10:00"), inv("luis@corero.es", "bounced", "2026-12-03T10:00")];
    const e = entregaDeInvitacion(avisos, ["ana@correo.es", "luis@correo.es"]);
    expect(e.estado).toBe("parcial");
    expect(fallidoDeEmail(e, "luis@correo.es")).toBe("sinEnviar");
    expect(textoFamilia(e)).toBe("1 falló");
    expect(textoFamilia(entregaDeInvitacion([inv("luis@corero.es", "bounced", "2026-12-03T10:00")], ["luis@correo.es"]))).toBe("Sin reenviar");
    expect(grupoEntrega("sinEnviar")).toBe("noLlego");
  });
});

// v110.5 (él: «por qué no pasa»): el porqué, en la pastilla de la familia.
it("la pastilla de la familia dice el porqué", () => {
  const inv = (para, entrega, exito = true) => ({ destinatario: para, entrega, exito, tipo: "invitacion", creadoEn: "2026-12-03T10:00" });
  const de = (avisos, correos) => textoFamilia(entregaDeInvitacion(avisos, correos));
  expect(de([inv("a@x.es", "bounced")], ["a@x.es"])).toBe("Rebotó");
  expect(de([inv("a@x.es", null, false)], ["a@x.es"])).toBe("No salió");
  expect(de([inv("a@x.es", "bounced"), inv("b@x.es", null, false)], ["a@x.es", "b@x.es"])).toBe("No llegó");
  expect(de([inv("a@x.es", "bounced"), inv("b@x.es", "delivered")], ["a@x.es", "b@x.es"])).toBe("1 falló");
  expect(de([inv("a@x.es", "delivered")], ["a@x.es"])).toBe("Llegó");
  expect(de([inv("a@x.es", "sent")], ["a@x.es"])).toBe("Enviada");
  expect(textoFamilia(null)).toBe("Enviada");
});
