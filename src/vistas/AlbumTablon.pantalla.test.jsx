// El álbum del evento en el tablón (v111, boceto B), DIBUJADO de verdad.
import { it, expect } from "vitest";
import { act } from "react";
import { montar } from "../pruebas/dibujar";
import { TarjetaAlbum, VentanaAlbum } from "./AlbumTablon";

const botones = (texto) => [...document.body.querySelectorAll("button")].filter((b) => b.textContent.trim() === texto);
const boton = (texto) => botones(texto)[0];
const foto = (id, deFamilia = false) => ({ id, deFamilia, mini: `mini:${id}`, medio: `medio:${id}`, original: `orig:${id}` });
// Desordenadas a propósito: el álbum pone primero las de familia.
const ALBUM = { fotos: [foto("m1"), foto("f1", true), foto("m2"), foto("f2", true), foto("m3")] };
const titulo = () => document.body.querySelector("h3").textContent;

it("la tarjeta: cuántas, cuatro de muestra y «Ver álbum»", () => {
  let abierto = 0;
  const vista = montar(<TarjetaAlbum album={ALBUM} onAbrir={() => (abierto += 1)} />);
  expect(vista.contenedor.textContent).toContain("5 fotos de la fiesta");
  expect(vista.contenedor.querySelectorAll("img")).toHaveLength(4);
  vista.pulsar(boton("Ver álbum"));
  expect(abierto).toBe(1);
  vista.desmontar();
});

it("el álbum: primero las de familia, luego los momentos, con su cifra; ningún nombre", () => {
  const vista = montar(<VentanaAlbum album={ALBUM} evento={{ nombre: "Las Bodas de todos" }} onCerrar={() => {}} />);
  const apartados = [...document.body.querySelectorAll("[data-apartado-album]")];
  expect(apartados.map((a) => a.textContent.replace(/\s+/g, " ").trim().slice(0, 20))).toEqual(["Fotos de familia2", "Momentos3"]);
  expect([...apartados[0].querySelectorAll("[data-foto-album]")].map((b) => b.dataset.fotoAlbum)).toEqual(["f1", "f2"]);
  expect(document.body.textContent).toContain("5 fotos · toca una para verla en grande.");
  expect(document.body.textContent).not.toMatch(/Familia [A-ZÁÉÍÓÚ]/);
  vista.desmontar();
});

it("tocar una la abre en grande: «N de 5», flechas que paran en los extremos y la X vuelve a la cuadrícula", () => {
  let cerrado = false;
  const vista = montar(<VentanaAlbum album={ALBUM} evento={{ nombre: "Las Bodas de todos" }} onCerrar={() => (cerrado = true)} />);
  vista.pulsar(document.body.querySelector('[data-foto-album="f2"]'));
  expect(titulo()).toBe("2 de 5");
  expect(document.body.querySelector("[data-foto-grande] img").getAttribute("src")).toBe("medio:f2");
  vista.pulsar(document.body.querySelector('[aria-label="Siguiente"]'));
  expect(titulo()).toBe("3 de 5");
  expect(document.body.querySelector("[data-foto-grande] img").getAttribute("src")).toBe("medio:m1");
  vista.pulsar(document.body.querySelector('[aria-label="Anterior"]'));
  vista.pulsar(document.body.querySelector('[aria-label="Anterior"]'));
  expect(titulo()).toBe("1 de 5");
  expect(document.body.querySelector('[aria-label="Anterior"]').disabled).toBe(true);
  expect(boton("Descargar")).toBeTruthy();
  vista.pulsar(document.body.querySelector('[aria-label="Cerrar"]'));
  expect(cerrado).toBe(false);
  expect(titulo()).toBe("Álbum del evento");
  vista.desmontar();
});

// v127.4 (él): las verticales, recortadas a 16:9, salían sin cabeza.
it("las de familia, enteras: la fila se reparte según la forma de cada una, y se recuerda", () => {
  const ancho = window.innerWidth;
  window.innerWidth = 390;
  const vista = montar(<VentanaAlbum album={{ fotos: [1, 2, 3].map((n) => ({ id: `v${n}`, deFamilia: true, mini: `${n}`, medio: `${n}` })) }} evento={{}} onCerrar={() => {}} />);
  const tarjeta = (n) => document.body.querySelector(`[data-foto-album="v${n}"]`);
  const cargar = (n, ancho, alto) => {
    const img = tarjeta(n).querySelector("img");
    Object.defineProperties(img, { naturalWidth: { value: ancho }, naturalHeight: { value: alto } });
    act(() => img.dispatchEvent(new Event("load")));
  };
  cargar(1, 900, 1600);
  cargar(2, 1600, 900);
  const formas = () => [1, 2, 3].map((n) => Number(tarjeta(n).style.aspectRatio.split("/")[0]));
  expect(formas()).toEqual([900 / 1600, 1600 / 900, 1]);
  expect([1, 2].map((n) => parseFloat(tarjeta(n).style.flexGrow))).toEqual([900 / 1600, 1600 / 900]);
  expect([...document.body.querySelectorAll("[data-fila-album]")].map((f) => f.children.length)).toEqual([2, 2]);
  vista.pulsar(tarjeta(1));
  vista.pulsar(document.body.querySelector('[aria-label="Cerrar"]'));
  expect(formas()).toEqual([900 / 1600, 1600 / 900, 1]);
  vista.desmontar();
  // En una pantalla ancha, tres por fila.
  window.innerWidth = 1200;
  const ancha = montar(<VentanaAlbum album={{ fotos: [1, 2, 3, 4].map((n) => ({ id: `v${n}`, deFamilia: true, mini: `${n}`, medio: `${n}` })) }} evento={{}} onCerrar={() => {}} />);
  expect([...document.body.querySelectorAll("[data-fila-album]")].map((f) => f.querySelectorAll("button").length)).toEqual([3, 1]);
  ancha.desmontar();
  window.innerWidth = ancho;
});

// v128: los vídeos, arriba; no se baja nada hasta darle a ▶.
it("los vídeos, primero y con su apartado; al tocarlo empieza, con las flechas no", () => {
  const empezados = [];
  const play = window.HTMLMediaElement.prototype.play;
  window.HTMLMediaElement.prototype.play = function () {
    empezados.push(this.getAttribute("src"));
    return Promise.reject(new Error("bloqueado"));
  };
  const album = { fotos: [{ id: "a", deFamilia: true, mini: "a", medio: "A", original: "AA" }, { id: "v", deFamilia: false, video: true, mini: "v", medio: "V", original: "v.mp4" }, { id: "w", deFamilia: false, video: true, mini: "w", medio: "W", original: "w.mp4" }] };
  const tarjeta = montar(<TarjetaAlbum album={album} onAbrir={() => {}} />);
  expect(document.body.textContent).toContain("1 foto y 2 vídeos de la fiesta");
  tarjeta.desmontar();
  const vista = montar(<VentanaAlbum album={album} evento={{}} onCerrar={() => {}} />);
  expect([...document.body.querySelectorAll("[data-apartado-album]")].map((a) => a.dataset.apartadoAlbum)).toEqual(["Vídeos", "Fotos de familia"]);
  expect(document.body.querySelector("video")).toBeNull();
  vista.pulsar(document.body.querySelector('[aria-label="Ver el vídeo 1"]'));
  const video = () => document.body.querySelector("video");
  expect([video().getAttribute("src"), video().getAttribute("poster"), video().getAttribute("preload"), video().controls]).toEqual(["v.mp4", "V", "none", true]);
  expect(empezados).toEqual(["v.mp4"]);
  vista.pulsar(document.body.querySelector('[aria-label="Siguiente"]'));
  expect(video().getAttribute("src")).toBe("w.mp4");
  expect(empezados).toHaveLength(1);
  vista.pulsar(document.body.querySelector('[aria-label="Siguiente"]'));
  expect(video()).toBeNull();
  vista.desmontar();
  window.HTMLMediaElement.prototype.play = play;
});

it("un invitado no puede quitar ni mover nada", () => {
  const vista = montar(<VentanaAlbum album={ALBUM} evento={{}} onCerrar={() => {}} />);
  vista.pulsar(document.body.querySelector('[data-foto-album="f1"]'));
  expect(document.body.querySelector("[data-mover-foto]")).toBeNull();
  expect(document.body.querySelector(".boton-quitar")).toBeNull();
  expect(document.body.querySelector("[data-al-album]")).toBeNull();
  vista.pulsar(document.body.querySelector('[aria-label="Cerrar"]'));
  expect(document.body.textContent).not.toContain("Sin elegir");
  vista.desmontar();
});

it("las flechas del teclado también pasan de foto", async () => {
  const vista = montar(<VentanaAlbum album={ALBUM} evento={{}} onCerrar={() => {}} />);
  vista.pulsar(document.body.querySelector('[data-foto-album="f1"]'));
  await act(async () => window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" })));
  expect(titulo()).toBe("2 de 5");
  vista.desmontar();
});
