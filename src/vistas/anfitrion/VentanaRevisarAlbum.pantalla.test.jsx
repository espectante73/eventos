// Revisar el álbum antes de abrirlo (v127.3), DIBUJADO de verdad: la misma
// ventana del tablón, con quitar y cambiar de apartado.
import { it, expect, vi } from "vitest";
import { act, useState } from "react";
import { montar } from "../../pruebas/dibujar";

const pedidas = vi.hoisted(() => []);
vi.mock("../../supabaseClient", () => ({
  supabase: { storage: { from: () => ({ createSignedUrls: async (rutas) => (pedidas.push(rutas), { data: rutas.map((path) => ({ path, signedUrl: `u:${path}` })) }) }) } },
}));
import { VentanaRevisarAlbum } from "./VentanaRevisarAlbum";

const foto = (id, extra = {}) => ({ id, ruta: `fiesta/${id}.jpg`, quien: "Ruiz, Ana", familia: "ruiz", creadaEn: `2026-12-11T22:0${id.length}:00`, elegida: true, deFamilia: false, archivo: null, albumFamilia: null, ...extra });
const INICIO = [foto("a"), foto("bb"), foto("ccc", { deFamilia: true }), foto("dddd", { archivo: "IMG_1.jpg|9" }), foto("eeeee", { elegida: false })];
const boton = (texto) => [...document.body.querySelectorAll("button")].find((b) => b.textContent.trim() === texto);
const titulo = () => document.body.querySelector("h3").textContent;
const enLaRejilla = () => [...document.body.querySelectorAll("[data-apartado-album]")].map((a) => [...a.querySelectorAll("[data-foto-album]")].map((b) => b.dataset.fotoAlbum));
const grande = () => document.body.querySelector("[data-foto-grande] img").getAttribute("src");

function Prueba({ falla = false, hecho = [] }) {
  const [fotos, setFotos] = useState(INICIO);
  return (
    <VentanaRevisarAlbum
      fotos={fotos}
      evento={{}}
      onCerrar={() => {}}
      onQuitar={async (f) => {
        hecho.push(["quitar", f.id]);
        if (falla) return { aviso: "No se pudo quitar la foto." };
        setFotos((antes) => (f.archivo ? antes.filter((x) => x.id !== f.id) : antes.map((x) => (x.id === f.id ? { ...x, elegida: false } : x))));
        return { aviso: "" };
      }}
      onMover={async (f, deFamilia) => {
        hecho.push(["mover", f.id, deFamilia]);
        setFotos((antes) => antes.map((x) => (x.id === f.id ? { ...x, albumFamilia: deFamilia } : x)));
        return { aviso: "" };
      }}
    />
  );
}
const abrir = async (props) => {
  pedidas.length = 0;
  const vista = montar(<Prueba {...props} />);
  await act(async () => {});
  return vista;
};
const pulsar = async (vista, el) => {
  vista.pulsar(el);
  await act(async () => {});
};

it("solo las elegidas, en sus apartados, y sin el nombre de nadie", async () => {
  const vista = await abrir();
  expect(enLaRejilla()).toEqual([["ccc"], ["a", "bb", "dddd"]]);
  expect(document.body.textContent).toContain("4 fotos · así se verá.");
  expect(document.body.textContent).not.toContain("Ruiz");
  vista.desmontar();
});

it("cambiar de apartado: se sigue por donde se iba, y al volver está en el otro", async () => {
  const hecho = [];
  const vista = await abrir({ hecho });
  await pulsar(vista, document.body.querySelector('[data-foto-album="bb"]'));
  expect(titulo()).toBe("3 de 4");
  await pulsar(vista, boton("A Familia"));
  expect(hecho).toEqual([["mover", "bb", true]]);
  expect([titulo(), grande()]).toEqual(["3 de 4", "u:album/bb-medio.jpg"]);
  expect(boton("A Momentos")).toBeTruthy();
  await pulsar(vista, document.body.querySelector('[aria-label="Siguiente"]'));
  expect(grande()).toBe("u:album/dddd-medio.jpg");
  await pulsar(vista, document.body.querySelector('[aria-label="Cerrar"]'));
  expect(enLaRejilla()).toEqual([["bb", "ccc"], ["a", "dddd"]]);
  // Los enlaces, una sola vez.
  expect(pedidas).toHaveLength(1);
  vista.desmontar();
});

it("quitar pregunta antes; la de un invitado dice que no se borra; después, la siguiente", async () => {
  const hecho = [];
  const vista = await abrir({ hecho });
  await pulsar(vista, document.body.querySelector('[data-foto-album="bb"]'));
  await pulsar(vista, document.body.querySelector(".boton-quitar"));
  expect(document.body.textContent).toContain("¿Quitar esta foto del álbum?");
  expect(document.body.textContent).toContain("no se borra");
  expect(hecho).toEqual([]);
  await pulsar(vista, boton("Sí"));
  expect(hecho).toEqual([["quitar", "bb"]]);
  expect([titulo(), grande()]).toEqual(["3 de 3", "u:album/dddd-medio.jpg"]);
  // La última, tuya: se borra para siempre y se queda en la anterior.
  await pulsar(vista, document.body.querySelector(".boton-quitar"));
  expect(document.body.textContent).toContain("se borra para siempre de la app");
  await pulsar(vista, boton("Sí, eliminar"));
  expect([titulo(), grande()]).toEqual(["2 de 2", "u:album/a-medio.jpg"]);
  vista.desmontar();
});

it("si no se pudo, lo dice y la foto sigue", async () => {
  const vista = await abrir({ falla: true });
  await pulsar(vista, document.body.querySelector('[data-foto-album="a"]'));
  await pulsar(vista, document.body.querySelector(".boton-quitar"));
  await pulsar(vista, boton("Sí"));
  expect(document.body.textContent).toContain("No se pudo quitar la foto.");
  expect(grande()).toBe("u:album/a-medio.jpg");
  vista.desmontar();
});
