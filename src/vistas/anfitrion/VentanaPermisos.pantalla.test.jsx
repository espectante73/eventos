// La ventana Permisos, DIBUJADA (v91.7, él: «deberían estar ordenados por
// secciones, música y multimedia no están juntos»): un título por zona de
// la app y, debajo, sus casillas; plegadas, una zona abierta a la vez
// (v91.8, él: «plegada, que es la filosofía de la app»).
import { useState } from "react";
import { it, expect } from "vitest";
import { montar } from "../../pruebas/dibujar";
import { PERMISOS, ETIQUETAS_PERMISOS, GRUPOS_PERMISOS } from "../../lib/permisos";
import { VentanaPermisos } from "./VentanaPermisos";

const evento = { cronogramaBloques: [{ texto: "Acreditación", programa: { clave: "0" } }, { texto: "Acomodación" }], botonesVideo: [{ clave: "logo", titulo: "Logo" }, { clave: "fotos1", titulo: "Fotos 1" }] };
// Como la app: lo que se guarda vuelve a la ventana.
function dibujar(iniciales) {
  const guardados = [];
  const eventos = [];
  function Ventana() {
    const [colaboradores, setColaboradores] = useState(iniciales);
    const persistColaboradores = (l) => {
      guardados.push(l);
      setColaboradores(l);
    };
    return <VentanaPermisos data={{ colaboradores, persistColaboradores, evento, persistEvento: (e) => eventos.push(e) }} onCerrar={() => {}} />;
  }
  return { vista: montar(<Ventana />), guardados, eventos };
}
const grupo = (titulo) => document.body.querySelector(`[role="group"][aria-label="${titulo}"]`);
const abrir = (vista, titulo) => vista.pulsar(grupo(titulo).querySelector("button[aria-expanded]"));
const casillas = () => document.body.querySelectorAll('input[type="checkbox"]');

it("todo plegado al abrir; cada zona, con su título y cuántos tiene marcados", () => {
  const { vista } = dibujar([{ id: "c1", nombre: "Brown, Julien", permisos: [PERMISOS.MULTIMEDIA] }]);
  expect(casillas().length).toBe(0);
  for (const g of GRUPOS_PERMISOS) expect(grupo(g.titulo), g.titulo).not.toBeNull();
  expect(grupo("Música").textContent).toContain("1 de 2");
  expect(grupo("Textos del evento").textContent).toContain("0 de 2");
  vista.desmontar();
});

it("una zona abierta a la vez; Multimedia y Canciones para bailar, juntas en «Música»", () => {
  const { vista } = dibujar([{ id: "c1", nombre: "Brown, Julien", permisos: [] }]);
  for (const g of GRUPOS_PERMISOS) {
    abrir(vista, g.titulo);
    expect(casillas().length, g.titulo).toBe(g.claves.length);
    expect(grupo(g.titulo).querySelectorAll('input[type="checkbox"]').length).toBe(g.claves.length);
  }
  abrir(vista, "Música");
  expect(grupo("Música").textContent).toContain(ETIQUETAS_PERMISOS[PERMISOS.MULTIMEDIA]);
  expect(grupo("Música").textContent).toContain(ETIQUETAS_PERMISOS[PERMISOS.CANCIONES_DJ]);
  abrir(vista, "Música");
  expect(casillas().length).toBe(0);
  vista.desmontar();
});

it("marcar una casilla guarda ese permiso al colaborador elegido", () => {
  const { vista, guardados } = dibujar([{ id: "c1", nombre: "Brown, Julien", permisos: [PERMISOS.MULTIMEDIA] }]);
  abrir(vista, "Música");
  vista.pulsar(grupo("Música").querySelectorAll('input[type="checkbox"]')[1]);
  expect(guardados.at(-1)[0].permisos).toEqual([PERMISOS.MULTIMEDIA, PERMISOS.CANCIONES_DJ]);
  vista.desmontar();
});

it("«Permisos concedidos» los cuenta en el orden de los grupos", () => {
  const { vista } = dibujar([{ id: "c1", nombre: "Brown, Julien", permisos: [PERMISOS.CANCIONES_DJ, PERMISOS.NOVEDADES_EDITAR] }]);
  const resumen = [...document.body.querySelectorAll("button")].find((b) => b.textContent.includes("Permisos concedidos"));
  vista.pulsar(resumen);
  const texto = document.body.textContent;
  expect(texto.indexOf(ETIQUETAS_PERMISOS[PERMISOS.NOVEDADES_EDITAR], texto.indexOf("Brown, Julien:"))).toBeLessThan(
    texto.indexOf(ETIQUETAS_PERMISOS[PERMISOS.CANCIONES_DJ], texto.indexOf("Brown, Julien:"))
  );
  vista.desmontar();
});

// v126.2 (aprobado por él): Multimedia es un solo permiso; todo el mando, o
// solo los tiempos y las sorpresas que se marquen.
const fila = (texto) => [...document.body.querySelectorAll("label")].find((l) => l.textContent.trim() === texto);
const sueltos = () => [...document.body.querySelectorAll("button[aria-expanded]")].find((b) => b.textContent.includes("O solo algunos botones"));

it("Multimedia: solo algunos botones, plegados con su cuenta; marcarlos guarda solo esos", () => {
  const { vista, guardados, eventos } = dibujar([{ id: "c1", nombre: "Ruiz, Ana", permisos: ["canciones_dj"] }]);
  abrir(vista, "Música");
  expect(sueltos().textContent).toContain("0 de 3");
  expect(fila("2 · Acomodación")).toBeUndefined();
  vista.pulsar(sueltos());
  expect([...document.body.querySelectorAll("[data-botones-multimedia] label")].map((l) => l.textContent.trim())).toEqual(["1 · Acreditación", "2 · Acomodación", "Fotos 1"]);
  vista.pulsar(fila("2 · Acomodación").querySelector("input"));
  expect(guardados.at(-1)[0].permisos).toEqual(["canciones_dj", "multimedia:tiempo:1"]);
  // El paso se queda con su clave: moverlo en el Cronograma no le cambia el permiso.
  expect(eventos.at(-1).cronogramaBloques[1].programa.clave).toBe("1");
  expect(fila("2 · Acomodación").querySelector("input").checked).toBe(true);
  expect(sueltos().textContent).toContain("1 de 3");
  expect(grupo("Música").textContent).toContain("2 de 2");
  expect(fila(ETIQUETAS_PERMISOS[PERMISOS.MULTIMEDIA]).querySelector("input").checked).toBe(false);
  vista.desmontar();
});

it("Multimedia: con todo el mando, los botones sueltos sobran; y al quitarlo no queda nada", () => {
  const { vista, guardados } = dibujar([{ id: "c1", nombre: "Ruiz, Ana", permisos: ["llamar_mesas"] }]);
  abrir(vista, "Música");
  expect(sueltos().textContent, "lo de antes, ya con lo de ahora").toContain("1 de 3");
  const todo = () => fila(ETIQUETAS_PERMISOS[PERMISOS.MULTIMEDIA]).querySelector("input");
  vista.pulsar(todo());
  expect(guardados.at(-1)[0].permisos).toEqual(["multimedia"]);
  expect(sueltos()).toBeUndefined();
  vista.pulsar(todo());
  expect(guardados.at(-1)[0].permisos).toEqual([]);
  expect(sueltos().textContent).toContain("0 de 3");
  vista.desmontar();
});

it("«Permisos concedidos» dice qué botones lleva cada uno", () => {
  const { vista } = dibujar([{ id: "c1", nombre: "Ruiz, Ana", permisos: ["multimedia:tiempo:1"] }]);
  vista.pulsar([...document.body.querySelectorAll("button")].find((b) => b.textContent.includes("Permisos concedidos")));
  expect(document.body.textContent).toContain("Ruiz, Ana: Multimedia (solo «2 · Acomodación»)");
  vista.desmontar();
});
