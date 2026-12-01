// «Tu opinión del evento» en el tablón (v104), DIBUJADA de verdad.
import { it, expect } from "vitest";
import { act } from "react";
import { montar } from "../pruebas/dibujar";
import { TarjetaOpinion, VentanaOpinion, ResultadoEncuesta, AVISO_ANONIMA } from "./OpinionTablon";
import { preguntasDe, MAX_COMENTARIO } from "../lib/encuesta";

const botones = (texto) => [...document.body.querySelectorAll("button")].filter((b) => b.textContent.trim() === texto);
const boton = (texto) => botones(texto)[0];
const estrella = (pregunta, n) => document.body.querySelector(`[data-pregunta="${pregunta}"] [aria-label^="${n} estrella"]`);

it("la tarjeta: «Opinar», «Cambiar» o, desde otro móvil, solo las gracias", () => {
  const nueva = montar(<TarjetaOpinion estado={{ yaOpino: false, mia: null }} onAbrir={() => {}} />);
  expect(nueva.contenedor.textContent).toContain("anónima");
  expect(boton("Opinar")).toBeTruthy();
  nueva.desmontar();
  const suya = montar(<TarjetaOpinion estado={{ yaOpino: true, mia: { respuestas: {}, comentario: "" } }} onAbrir={() => {}} />);
  expect(boton("Cambiar")).toBeTruthy();
  suya.desmontar();
  const otro = montar(<TarjetaOpinion estado={{ yaOpino: true, mia: null }} onAbrir={() => {}} />);
  expect(otro.contenedor.textContent).toContain("otro móvil");
  expect(otro.contenedor.querySelector("button")).toBeNull();
  otro.desmontar();
});

it("la ventana: sin «El evento en general» no guarda; con ella, manda solo lo válido y cierra", async () => {
  const guardadas = [];
  let cerrada = false;
  const vista = montar(
    <VentanaOpinion
      preguntas={preguntasDe({})}
      mia={null}
      onGuardar={async (o) => {
        guardadas.push(o);
        return { aviso: "" };
      }}
      onCerrar={() => (cerrada = true)}
    />
  );
  vista.pulsar(estrella("cena", 4));
  expect(estrella("cena", 4).getAttribute("aria-checked")).toBe("true");
  // Tocar la elegida la quita.
  vista.pulsar(estrella("cena", 4));
  expect(estrella("cena", 4).getAttribute("aria-checked")).toBe("false");
  vista.pulsar(estrella("cena", 5));
  // Sí / No, con la pieza de la app.
  vista.pulsar(document.body.querySelector('[data-pregunta="invitacion"] [role="radio"]'));
  await act(async () => boton("Guardar").dispatchEvent(new MouseEvent("click", { bubbles: true })));
  expect(guardadas).toEqual([]);
  expect(document.body.textContent).toContain("Falta «El evento en general»");

  vista.pulsar(estrella("general", 5));
  await act(async () => boton("Guardar").dispatchEvent(new MouseEvent("click", { bubbles: true })));
  expect(guardadas).toEqual([{ respuestas: { cena: 5, invitacion: true, general: 5 }, comentario: "" }]);
  expect(cerrada).toBe(true);
  expect(document.body.querySelector("[data-cuenta-comentario]").textContent).toBe(`0 / ${MAX_COMENTARIO}`);
  vista.desmontar();
});

it("la ventana: con cambios, cerrar pregunta antes; el aviso de la base se queda a la vista", async () => {
  let cerrada = false;
  const vista = montar(
    <VentanaOpinion
      preguntas={preguntasDe({})}
      mia={{ respuestas: { general: 3 }, comentario: "Bien" }}
      onGuardar={async () => ({ aviso: "Las opiniones ya están cerradas." })}
      onCerrar={() => (cerrada = true)}
    />
  );
  expect(estrella("general", 3).getAttribute("aria-checked")).toBe("true");
  expect(document.body.querySelector("#opinion-comentario").value).toBe("Bien");
  await act(async () => boton("Guardar").dispatchEvent(new MouseEvent("click", { bubbles: true })));
  expect(document.body.textContent).toContain("Las opiniones ya están cerradas.");
  expect(cerrada).toBe(false);

  vista.pulsar(estrella("baile", 2));
  vista.pulsar(boton("Cancelar"));
  expect(document.body.textContent).toContain("¿Descartar los cambios?");
  expect(cerrada).toBe(false);
  vista.pulsar(boton("Sí, descartar"));
  expect(cerrada).toBe(true);
  vista.desmontar();
});

it("el recuadro publicado: participación y opinión general", () => {
  const vista = montar(<ResultadoEncuesta resultado={{ participan: 58, de: 80, porcentaje: 73, media: 4.6 }} />);
  expect(vista.contenedor.textContent).toContain("73 %");
  expect(vista.contenedor.textContent).toContain("58 de 80");
  expect(vista.contenedor.textContent).toContain("4,6");
  vista.desmontar();
});

// v107.3 (él: «un banner rojo que no se mueva al hacer scroll»).
it("la ventana lleva arriba, fuera de lo que se desplaza, el aviso rojo de que es anónima", () => {
  const vista = montar(<VentanaOpinion preguntas={preguntasDe({})} mia={null} onGuardar={async () => ({ aviso: "" })} onCerrar={() => {}} />);
  const aviso = document.body.querySelector("[data-aviso-anonima]");
  expect(aviso.textContent).toBe(`ES ANÓNIMA: ${AVISO_ANONIMA}`);
  expect(aviso.closest("[data-fijo-arriba]")).toBeTruthy();
  expect(aviso.closest(".modal-flotante-cuerpo")).toBeNull();
  vista.desmontar();
});
