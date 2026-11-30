// Las piezas de una noticia del tablón (v84), DIBUJADAS de verdad.
import { it, expect, vi } from "vitest";
import { montar } from "../pruebas/dibujar";
import { TarjetaNoticia, CabeceraNoticia, CuerpoZonas, ImagenNoticia } from "./NoticiaTablon";

it("una novedad lleva su etiqueta en verde; una pregunta, «FAQ» sin relleno", () => {
  const novedad = montar(<CabeceraNoticia titulo="De dónde venimos" esNovedad abierta />);
  expect(novedad.contenedor.textContent).toContain("De dónde venimos");
  expect(novedad.contenedor.textContent).toContain("NOVEDADES");
  novedad.desmontar();
  const faq = montar(<CabeceraNoticia titulo="" esNovedad={false} abierta={false} />);
  expect(faq.contenedor.textContent).toContain("(sin título)");
  expect(faq.contenedor.textContent).toContain("FAQ");
  faq.desmontar();
});

it("la tarjeta envuelve lo suyo y el cuerpo enseña las zonas", () => {
  const vista = montar(
    <TarjetaNoticia>
      <CuerpoZonas datos={{ miZona: "Icod", zonas: [{ zona: "Icod", confirmados: 34 }] }} />
    </TarjetaNoticia>
  );
  expect(vista.contenedor.querySelector('[data-zona="Icod"]')).toBeTruthy();
  vista.desmontar();
});

// v103.5 (él): la fecha de publicación, corta, debajo de la etiqueta.
it("la fecha de publicación va debajo de «NOVEDADES» o «FAQ»; sin fecha, nada", () => {
  const conFecha = montar(<CabeceraNoticia titulo="El autobús" esNovedad abierta={false} fecha="2026-11-28T10:00:00Z" />);
  const fecha = conFecha.contenedor.querySelector("[data-fecha-noticia]");
  expect(fecha.textContent).toBe("28 nov");
  expect(fecha.previousElementSibling.textContent).toBe("NOVEDADES");
  conFecha.desmontar();
  const faq = montar(<CabeceraNoticia titulo="¿Hay autobús?" esNovedad={false} abierta={false} fecha="2026-09-01" />);
  expect(faq.contenedor.querySelector("[data-fecha-noticia]").previousElementSibling.textContent).toBe("FAQ");
  faq.desmontar();
  const sinFecha = montar(<CabeceraNoticia titulo="De dónde venimos" esNovedad abierta />);
  expect(sinFecha.contenedor.querySelector("[data-fecha-noticia]")).toBeNull();
  sinFecha.desmontar();
});

// v107.2 (él: «ahora se puede mover lo que hay detrás, lo ideal es que ocupe
// toda la ventana del móvil»).
it("en el móvil, la imagen ocupa toda la pantalla y lo de detrás no se mueve hasta cerrarla", () => {
  const antes = window.matchMedia;
  window.matchMedia = vi.fn((consulta) => ({ matches: consulta.includes("coarse"), media: consulta, addEventListener() {}, removeEventListener() {} }));
  try {
    const vista = montar(<ImagenNoticia titulo="Programa del evento" imagen="https://x.test/p.jpg" onCerrar={() => {}} />);
    expect(document.documentElement.style.overflow).toBe("hidden");
    const caja = document.body.querySelector(".modal-flotante-caja");
    expect(caja.className).not.toContain("rounded-lg");
    expect(caja.style.height).toContain("100dvh");
    // Metida en la lista de la FAQ (space-y-2), su margen bajaba el velo 8 px.
    expect(caja.parentElement.style.margin).toBe("0px");
    expect(document.body.querySelector("[data-imagen-noticia]").style.objectFit).toBe("contain");
    vista.desmontar();
    expect(document.documentElement.style.overflow).toBe("");
  } finally {
    window.matchMedia = antes;
  }
});

it("en el ordenador, la ventana mide lo que la imagen y la página no se toca", () => {
  const vista = montar(<ImagenNoticia titulo="Programa del evento" imagen="https://x.test/p.jpg" onCerrar={() => {}} />);
  expect(document.documentElement.style.overflow).toBe("");
  expect(document.body.querySelector(".modal-flotante-caja").className).toContain("rounded-lg");
  vista.desmontar();
});
