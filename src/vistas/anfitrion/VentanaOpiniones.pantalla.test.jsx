// «Opiniones» (v104): solo cifras y comentarios, sin nombres; con las fotos
// cerradas, publica el recuadro en el tablón.
import { it, expect } from "vitest";
import { montar } from "../../pruebas/dibujar";
import { VentanaOpiniones } from "./VentanaOpiniones";
import { idDePaso } from "../../lib/encuesta";

const boton = (texto) => [...document.body.querySelectorAll("button")].find((b) => b.textContent.trim() === texto);
// Los pasos del programa salen del Cronograma (v108) y van los primeros.
// Desde v131.1, las de estrellas de más a menos: el Baile, aunque va
// después en el programa, sale antes.
const CENA = idDePaso("Picoteo Cena");
const BAILE = idDePaso("Baile");
const evento = { cronogramaBloques: [{ texto: "Picoteo Cena", duracionMin: 90 }, { texto: "Baile", duracionMin: 120 }] };
const opiniones = [
  { respuestas: { [CENA]: 5, [BAILE]: 5, invitacion: true, general: 5 }, comentario: "Precioso" },
  { respuestas: { [CENA]: 3, [BAILE]: 4, invitacion: false, general: 4 }, comentario: "" },
];
const recuento = { entraron: 8, sinEntrar: 5, sinTablon: 3 };

it("las cifras: de los que entraron, aparte los que nunca entraron y los que no tienen tablón", () => {
  const vista = montar(<VentanaOpiniones evento={evento} persistEvento={() => {}} opiniones={opiniones} recuento={recuento} abiertas onCerrar={() => {}} />);
  const texto = document.body.textContent;
  expect(document.body.querySelector("[data-participacion]").textContent).toContain("Han opinado 2 de 8 que entraron al tablón: 25 %");
  expect(texto).toContain("Nunca entraron al tablón: 5");
  expect(texto).toContain("Sin tablón (sin teléfono): 3");
  const filas = [...document.body.querySelectorAll("[data-resumen]")];
  expect(filas.map((f) => f.dataset.resumen).slice(0, 2)).toEqual([BAILE, CENA]);
  expect(filas[1].textContent).toContain("Picoteo Cena");
  expect(filas[1].textContent).toContain("4,0");
  expect(document.body.querySelector('[data-resumen="invitacion"]').textContent).toContain("Sí 1 · No 1");
  expect([...document.body.querySelectorAll("[data-comentario]")].map((c) => c.textContent)).toEqual(["Precioso"]);
  // Abiertas, todavía no se publica.
  expect(boton("Publicar en el tablón")).toBeUndefined();
  vista.desmontar();
});

it("cerradas: «Publicar en el tablón» guarda el recuadro; «Quitar del tablón» pregunta antes", () => {
  const guardados = [];
  const vista = montar(
    <VentanaOpiniones evento={evento} persistEvento={(e) => guardados.push(e)} opiniones={opiniones} recuento={recuento} abiertas={false} onCerrar={() => {}} />
  );
  vista.pulsar(boton("Publicar en el tablón"));
  expect(guardados.map((e) => e.encuestaResultado)).toEqual([
    {
      participan: 2, de: 8, porcentaje: 25, media: 4.5,
      estrellas: [
        { id: BAILE, texto: "Baile", media: 4.5, cuantos: 2 },
        { id: CENA, texto: "Picoteo Cena", media: 4, cuantos: 2 },
      ],
    },
  ]);
  vista.desmontar();

  const publicado = montar(
    <VentanaOpiniones
      evento={{ encuestaResultado: { participan: 2, de: 8, porcentaje: 25, media: 4.5 } }}
      persistEvento={(e) => guardados.push(e)}
      opiniones={opiniones}
      recuento={recuento}
      abiertas={false}
      onCerrar={() => {}}
    />
  );
  expect(document.body.querySelector("[data-resultado-encuesta]").textContent).toContain("25 %");
  publicado.pulsar(boton("Quitar del tablón"));
  expect(document.body.textContent).toContain("¿Quitar el resultado del tablón?");
  publicado.pulsar(boton("Sí"));
  expect(guardados.at(-1)).toEqual({ encuestaResultado: null });
  publicado.desmontar();
});
