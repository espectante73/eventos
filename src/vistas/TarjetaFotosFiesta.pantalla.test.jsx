// La tarjeta de las fotos de la fiesta en el tablón (v67.4-68): personal,
// 2 por persona, la papelera solo en el móvil que la subió, y lo que ven
// los menores.
import { describe, it, expect } from "vitest";
import { act } from "react";
import { montar } from "../pruebas/dibujar";
import { TarjetaFotosFiesta } from "./TarjetaFotosFiesta";
import { opcionesAnios } from "../lib/formato";
import { FRASE_HORIZONTAL, FRASE_PERMISO_PADRES, ESCANEA_QR_MESA, COMPROBANDO_QR_MESA, FRASE_INVITACION, SIN_QR_EN_IMAGEN } from "../lib/fotosFiesta";

const nada = async () => ({ aviso: "" });
const foto = (id, mia) => ({ id, quien: "Medina, Ana", mia, creadaEn: "2026-11-13T22:47:00" });
const papeleras = () => document.body.querySelectorAll('button[aria-label="Eliminar esta foto"]');
const campoFoto = () => document.body.querySelector('input[type="file"]');
const tarjeta = (estado, extra = {}) => (
  <TarjetaFotosFiesta estado={{ maximo: 2, menor: false, conPermiso: false, ...estado }} onSubir={nada} onEliminar={nada} {...extra} />
);

it("con sitio: «Tus fotos · 1 de 2», su línea, «Elegir foto» a la galería y su frase", () => {
  const vista = montar(tarjeta({ fotos: [foto("1", true)] }));
  const texto = document.body.textContent;
  expect(texto).toContain("Tus fotos · 1 de 2");
  expect(texto).toContain("Subida a las 22:47");
  expect(papeleras()).toHaveLength(1);
  expect(texto).toContain("Elegir foto");
  expect(texto).toContain(FRASE_HORIZONTAL);
  expect(texto).not.toContain(FRASE_PERMISO_PADRES);
  // La galería, no la cámara (él): sin `capture`.
  expect(campoFoto().getAttribute("accept")).toBe("image/*");
  expect(campoFoto().hasAttribute("capture")).toBe(false);
  vista.desmontar();
});

it("la papelera, solo en el móvil que la subió", () => {
  const vista = montar(tarjeta({ fotos: [foto("1", true), foto("2", false)] }));
  expect(papeleras()).toHaveLength(1);
  vista.desmontar();
});

it("con las 2: sin botón, y dice cómo cambiar una", () => {
  const vista = montar(tarjeta({ fotos: [foto("1", true), foto("2", false)] }));
  expect(document.body.textContent).toContain("Ya tienes tus 2 fotos.");
  expect(document.body.textContent).not.toContain("Para cambiar una");
  expect(campoFoto()).toBeNull();
  vista.desmontar();
});

it("con 15 a 17 años, además, su frase del permiso de los padres", () => {
  const vista = montar(tarjeta({ fotos: [], conPermiso: true }));
  expect(document.body.textContent).toContain(FRASE_PERMISO_PADRES);
  vista.desmontar();
});

it("un menor de 15: solo desde qué edad se suben, sin botón", () => {
  const vista = montar(tarjeta({ fotos: [], menor: true }));
  expect(document.body.textContent).toContain("Las fotos se suben a partir de los 15 años.");
  expect(document.body.textContent).not.toContain("Tus fotos");
  expect(campoFoto()).toBeNull();
  vista.desmontar();
});

it("eliminar pregunta antes, y con «Sí, eliminar» la elimina", () => {
  const eliminadas = [];
  const vista = montar(
    tarjeta(
      { fotos: [foto("1", true)] },
      {
        onEliminar: async (id) => {
          eliminadas.push(id);
          return { aviso: "" };
        },
      }
    )
  );
  vista.pulsar(papeleras()[0]);
  expect(document.body.textContent).toContain("¿Eliminar esta foto?");
  expect(eliminadas).toEqual([]);
  vista.pulsar([...document.body.querySelectorAll("button")].find((b) => b.textContent.trim() === "Sí, eliminar"));
  expect(eliminadas).toEqual(["1"]);
  vista.desmontar();
});

it("su miniatura, guardada en su móvil; sin ella, el marco vacío", () => {
  window.localStorage.setItem("fotos-fiesta-miniatura-1", "data:image/jpeg;base64,eA==");
  const vista = montar(tarjeta({ fotos: [foto("1", true), foto("2", false)] }));
  const imagenes = document.body.querySelectorAll("img");
  expect(imagenes).toHaveLength(1);
  expect(imagenes[0].getAttribute("alt")).toBe("Tu foto");
  // Sin `onVer`, la miniatura no se pinta como botón.
  expect(imagenes[0].closest("button")).toBeNull();
  vista.desmontar();
  window.localStorage.removeItem("fotos-fiesta-miniatura-1");
});

it("sin confirmar el móvil, con el QR de su mesa leído: se comprueba solo, sin elegir nada (v93)", async () => {
  const enviados = [];
  let responder;
  const vista = montar(
    tarjeta(
      { fotos: [], verificado: false },
      {
        qrMesa: { mesa: 15, codigo: "a1b2c3d4e5f6" },
        onVerificar: (qr) => {
          enviados.push(qr);
          return new Promise((r) => (responder = r));
        },
      }
    )
  );
  expect(enviados).toEqual([{ mesa: 15, codigo: "a1b2c3d4e5f6" }]);
  expect(document.body.textContent).toContain(COMPROBANDO_QR_MESA);
  expect(document.body.querySelectorAll("select, input")).toHaveLength(0);
  await act(async () => responder({ aviso: "Ese QR es de otra mesa: escanea el de la tuya." }));
  expect(document.body.textContent).toContain("Ese QR es de otra mesa: escanea el de la tuya.");
  expect(enviados).toHaveLength(1);
  vista.desmontar();
});

it("sin confirmar el móvil y sin QR leído: que escanee el de su mesa", () => {
  const vista = montar(tarjeta({ fotos: [], verificado: false }, { onVerificar: nada }));
  expect(document.body.textContent).toContain(ESCANEA_QR_MESA);
  expect(document.body.querySelectorAll("select, input")).toHaveLength(0);
  vista.desmontar();
});

// v111.4 (él): sin la tarjeta de la mesa, con el QR de su invitación.
const elegirImagen = (campo) =>
  act(async () => {
    Object.defineProperty(campo, "files", { configurable: true, value: [new File(["x"], "invitacion.png", { type: "image/png" })] });
    campo.dispatchEvent(new Event("change", { bubbles: true }));
  });

it("sin la tarjeta de la mesa: «Usar mi invitación» lee su QR y confirma con su código", async () => {
  const codigos = [];
  const vista = montar(
    tarjeta(
      { fotos: [], verificado: false },
      {
        onVerificar: nada,
        onVerificarInvitacion: async (c) => (codigos.push(c), { aviso: "No consta que llegaras al evento. Pregúntale a tu colaborador." }),
        leerQr: async () => "https://nexuspoint.rsvp?acreditar=a1b2c3d4e5f6",
      }
    )
  );
  expect(document.body.textContent).toContain(ESCANEA_QR_MESA);
  expect(document.body.textContent).toContain(FRASE_INVITACION);
  expect(document.body.textContent).toContain("Usar mi invitación");
  // La galería o la cámara, a su elección: sin `capture`.
  expect(campoFoto().getAttribute("accept")).toBe("image/*");
  expect(campoFoto().hasAttribute("capture")).toBe(false);
  await elegirImagen(campoFoto());
  expect(codigos).toEqual(["a1b2c3d4e5f6"]);
  expect(document.body.textContent).toContain("No consta que llegaras al evento");
  vista.desmontar();
});

it("una imagen sin el QR de una invitación: lo dice y no pregunta a la base", async () => {
  const codigos = [];
  const vista = montar(
    tarjeta(
      { fotos: [], verificado: false },
      { onVerificar: nada, onVerificarInvitacion: async (c) => (codigos.push(c), { aviso: "" }), leerQr: async () => "https://otra-cosa.com/menu" }
    )
  );
  await elegirImagen(campoFoto());
  expect(codigos).toEqual([]);
  expect(document.body.textContent).toContain(SIN_QR_EN_IMAGEN);
  vista.desmontar();
});

it("si el QR de la mesa no valió, sigue a mano lo de la invitación", async () => {
  const vista = montar(
    tarjeta(
      { fotos: [], verificado: false },
      { qrMesa: { mesa: 3, codigo: "x" }, onVerificar: async () => ({ aviso: "Ese QR es de otra mesa: escanea el de la tuya." }), onVerificarInvitacion: nada }
    )
  );
  await act(async () => {});
  expect(document.body.textContent).toContain("Ese QR es de otra mesa");
  expect(document.body.textContent).toContain(FRASE_INVITACION);
  vista.desmontar();
});

it("si a su ficha le falta la mesa: no se comprueba nada, y a quién preguntar", () => {
  const vista = montar(tarjeta({ fotos: [], verificado: false, faltanDatos: true }, { qrMesa: { mesa: 1, codigo: "a1b2c3d4e5f6" } }));
  expect(document.body.textContent).toContain("tu ficha tiene que tener tu mesa");
  expect(document.body.querySelectorAll("select")).toHaveLength(0);
  expect(campoFoto()).toBeNull();
  vista.desmontar();
});

it("sin años en la lista, ofrece los últimos 100", () => {
  expect(opcionesAnios(null, 2026)).toHaveLength(101);
  expect(opcionesAnios(null, 2026)[0]).toBe(2026);
});

// v85.5 (él): una foto de familia, que sube uno de ellos; las demás,
// personales. Y el día del evento, la tarjeta destacada.
describe("la foto de familia", () => {
  const marcadas = [];
  const conFamilia = (estado) =>
    tarjeta({ verificado: true, enFamilia: true, ...estado }, { onMarcarFamilia: async (id, marcar) => (marcadas.push([id, marcar]), { aviso: "" }) });

  it("en familia: las dos frases y la casilla «Familia» en su foto, que la marca", () => {
    const vista = montar(conFamilia({ fotos: [foto("1", true)] }));
    const texto = vista.contenedor.textContent;
    expect(texto).toContain("Si vienen en familia, una foto de toda la familia: que la suba solo uno de ustedes.");
    expect(texto).toContain("Las demás son personales: lo que para ti ha sido el evento.");
    const casilla = vista.contenedor.querySelector('input[aria-label="Es la foto de familia"]');
    expect(casilla).toBeTruthy();
    vista.pulsar(casilla);
    expect(marcadas.at(-1)).toEqual(["1", true]);
    vista.desmontar();
  });

  it("si ya la subió otro de la familia, se dice quién y no hay casilla", () => {
    const vista = montar(conFamilia({ fotos: [foto("1", true)], fotoFamilia: "Medina, Luis" }));
    expect(vista.contenedor.textContent).toContain("Foto de familia: ya la subió Medina, Luis.");
    expect(vista.contenedor.querySelector('input[aria-label="Es la foto de familia"]')).toBeNull();
    vista.desmontar();
  });

  it("quien viene solo: solo lo suyo, sin foto de familia", () => {
    const vista = montar(conFamilia({ fotos: [foto("1", true)], enFamilia: false }));
    expect(vista.contenedor.textContent).toContain("Son personales: lo que para ti ha sido el evento.");
    expect(vista.contenedor.textContent).not.toContain("toda la familia");
    expect(vista.contenedor.querySelector('input[aria-label="Es la foto de familia"]')).toBeNull();
    vista.desmontar();
  });

  it("destacada: dorada y latiendo", () => {
    const vista = montar(tarjeta({ fotos: [] }, { destacada: true }));
    const caja = vista.contenedor.querySelector("[data-destacada]");
    expect(caja.className).toContain("tarjeta-latido");
    vista.desmontar();
  });
});
