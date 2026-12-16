// Revisar el álbum antes de abrirlo (v127.3), DIBUJADO de verdad: la misma
// ventana del tablón, con quitar y cambiar de apartado; y debajo (v127.4), las
// de los invitados sin elegir, para aprobarlas una a una.
import { it, expect, vi } from "vitest";
import { act, useState } from "react";
import { montar } from "../../pruebas/dibujar";

const { pedidas, sinCopias, subidas, bajadas } = vi.hoisted(() => ({ pedidas: [], sinCopias: new Set(), subidas: [], bajadas: [] }));
const tiene = (path) => ![...sinCopias].some((id) => path.startsWith(`album/${id}-`));
vi.mock("../../supabaseClient", () => ({
  supabase: {
    storage: {
      from: () => ({
        createSignedUrls: async (rutas) => (pedidas.push(rutas), { data: rutas.map((path) => ({ path, signedUrl: tiene(path) ? `u:${path}` : null })) }),
        download: async (ruta) => (bajadas.push(ruta), ruta.includes("roto") ? { error: {} } : { data: { de: ruta } }),
        upload: async (ruta) => (subidas.push(ruta), {}),
      }),
    },
  },
}));
vi.mock("../../lib/fotosAlmacen", async (original) => ({ ...(await original()), reducirImagen: async (_, lado) => ({ lado }) }));
import { VentanaRevisarAlbum } from "./VentanaRevisarAlbum";

const foto = (id, extra = {}) => ({ id, ruta: `fiesta/${id}.jpg`, quien: "Ruiz, Ana", familia: "ruiz", creadaEn: `2026-12-11T22:0${id.length}:00`, elegida: true, deFamilia: false, archivo: null, albumFamilia: null, ...extra });
const SIN = "Sin elegir";
const INICIO = [foto("a"), foto("bb"), foto("ccc", { deFamilia: true }), foto("dddd", { archivo: "IMG_1.jpg|9" }), foto("eeeee", { elegida: false })];
const boton = (texto) => [...document.body.querySelectorAll("button")].find((b) => b.textContent.trim() === texto);
const titulo = () => document.body.querySelector("h3").textContent;
const fotosDe = (apartado) => [...apartado.querySelectorAll("[data-foto-album]")].map((b) => b.dataset.fotoAlbum);
const apartados = () => [...document.body.querySelectorAll("[data-apartado-album]")];
const enLaRejilla = () => apartados().filter((a) => a.dataset.apartadoAlbum !== SIN).map(fotosDe);
const sinElegir = () => apartados().find((a) => a.dataset.apartadoAlbum === SIN);
const grande = () => document.body.querySelector("[data-foto-grande] img").getAttribute("src");

function Prueba({ falla = false, hecho = [], inicio = INICIO, evento = {} }) {
  const [fotos, setFotos] = useState(inicio);
  return (
    <VentanaRevisarAlbum
      fotos={fotos}
      evento={evento}
      onCerrar={() => {}}
      onElegir={async (f) => {
        hecho.push(["elegir", f.id]);
        if (falla) return { aviso: "No se pudo añadir la foto." };
        setFotos((antes) => antes.map((x) => (x.id === f.id ? { ...x, elegida: true } : x)));
        return { aviso: "" };
      }}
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
  for (const l of [pedidas, subidas, bajadas]) l.length = 0;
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

it("«Sin elegir»: se ven en grande aparte, «Al álbum» la mete y sale la siguiente", async () => {
  const hecho = [];
  const inicio = [...INICIO, foto("ffffff", { elegida: false, deFamilia: true }), foto("ggggggg", { elegida: false })];
  const vista = await abrir({ hecho, inicio });
  expect(fotosDe(sinElegir())).toEqual(["ggggggg", "ffffff", "eeeee"]);
  expect(sinElegir().textContent).toContain("Solo las ves tú. Toca una para verla y decidir.");
  expect(document.body.querySelector("[data-fin-album]").textContent).toBe("Hasta aquí, lo que verán los invitados.");
  // Arriba, un enlace que baja hasta ellas: el álbum puede ser muy largo.
  const enlace = document.body.querySelector("[data-ir-sin-elegir]");
  expect(enlace.textContent).toBe("Ir a «Sin elegir» · 3");
  const bajado = [];
  sinElegir().scrollIntoView = () => bajado.push(1);
  await pulsar(vista, enlace);
  expect(bajado).toEqual([1]);
  await pulsar(vista, document.body.querySelector('[data-foto-album="ffffff"]'));
  expect([titulo(), grande()]).toEqual(["2 de 3 sin elegir", "u:album/ffffff-medio.jpg"]);
  // Aquí solo se decide: ni quitar, ni cambiar de sitio, ni descargar.
  for (const s of [".boton-quitar", "[data-mover-foto]"]) expect(document.body.querySelector(s)).toBeNull();
  expect(boton("Descargar")).toBeUndefined();
  await pulsar(vista, boton("Al álbum"));
  expect(hecho).toEqual([["elegir", "ffffff"]]);
  expect([titulo(), grande()]).toEqual(["2 de 2 sin elegir", "u:album/eeeee-medio.jpg"]);
  // Pasar a otra sin elegirla no hace nada.
  await pulsar(vista, document.body.querySelector('[aria-label="Anterior"]'));
  await pulsar(vista, document.body.querySelector('[aria-label="Cerrar"]'));
  expect(hecho).toHaveLength(1);
  expect(fotosDe(sinElegir())).toEqual(["ggggggg", "eeeee"]);
  expect(enLaRejilla()[0]).toEqual(["ccc", "ffffff"]);
  expect([bajadas, subidas]).toEqual([[], []]);
  vista.desmontar();
});

it("la última sin elegir: al meterla se vuelve a la cuadrícula y el apartado desaparece", async () => {
  const vista = await abrir();
  await pulsar(vista, sinElegir().querySelector("[data-foto-album]"));
  await pulsar(vista, boton("Al álbum"));
  expect(titulo()).toBe("Álbum del evento");
  expect(sinElegir()).toBeUndefined();
  expect(enLaRejilla()[1]).toEqual(["a", "bb", "dddd", "eeeee"]);
  vista.desmontar();
});

it("si no se pudo meter, lo dice y sigue sin elegir", async () => {
  const vista = await abrir({ falla: true });
  await pulsar(vista, sinElegir().querySelector("[data-foto-album]"));
  await pulsar(vista, boton("Al álbum"));
  expect(document.body.textContent).toContain("No se pudo añadir la foto.");
  expect(titulo()).toBe("1 de 1 sin elegir");
  vista.desmontar();
});

it("sin copias pequeñas se preparan al abrir, solo las que faltan; la que falla se dice", async () => {
  const url = [URL.createObjectURL, URL.revokeObjectURL];
  const soltadas = [];
  URL.createObjectURL = (b) => `local:${b.lado}`;
  URL.revokeObjectURL = (u) => soltadas.push(u);
  sinCopias.add("eeeee").add("roto");
  const vista = await abrir({ inicio: [foto("eeeee", { elegida: false }), foto("roto", { elegida: false }), foto("ffffff", { elegida: false })], evento: { albumAbierto: true } });
  for (let i = 0; i < 5; i++) await act(async () => {});
  expect(bajadas.sort()).toEqual(["fiesta/eeeee.jpg", "fiesta/roto.jpg"]);
  expect(subidas).toEqual(["album/eeeee-medio.jpg", "album/eeeee-mini.jpg"]);
  expect(document.body.querySelector('[data-foto-album="eeeee"] img').getAttribute("src")).toBe("local:640");
  expect(document.body.querySelector('[data-foto-album="roto"]').disabled).toBe(true);
  expect(sinElegir().textContent).toContain("1 no se pudo preparar: cierra y vuelve a abrir.");
  expect(document.body.textContent).toContain("0 fotos · el álbum está vacío.");
  // Al pasar por ella no se puede meter: no tiene con qué verse.
  await pulsar(vista, document.body.querySelector('[data-foto-album="ffffff"]'));
  expect(boton("Al álbum").disabled).toBe(false);
  await pulsar(vista, document.body.querySelector('[aria-label="Siguiente"]'));
  await pulsar(vista, document.body.querySelector('[aria-label="Siguiente"]'));
  expect(document.body.querySelector("[data-al-album]").disabled).toBe(true);
  vista.desmontar();
  expect(soltadas).toEqual(["local:1600", "local:640"]);
  sinCopias.clear();
  [URL.createObjectURL, URL.revokeObjectURL] = url;
});

it("con el álbum abierto, avisa de que la que se añada se verá", async () => {
  const vista = await abrir({ evento: { albumAbierto: true } });
  expect(sinElegir().textContent).toContain("El álbum está abierto: la que añadas se verá.");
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
  await pulsar(vista, document.body.querySelector('[aria-label="Cerrar"]'));
  expect(fotosDe(sinElegir())).toEqual(["eeeee", "bb"]);
  await pulsar(vista, document.body.querySelector('[data-foto-album="dddd"]'));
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
