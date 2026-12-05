// v94 (él: «ordenarla en el plano teniendo en cuenta cómo estarán las mesas
// en el local»): el dibujo del local va de fondo, y la mesa mide un tanto
// por ciento del plano, no unos píxeles fijos: si no, al agrandar la ventana
// el local crecía y la mesa no, y el plano engañaba.
import { it, expect } from "vitest";
import { useState } from "react";
import { montar } from "../pruebas/dibujar";
import { PlanoMesas } from "./PlanoMesas";
import { readFileSync } from "node:fs";
import { ANCHO_MESA_PLANO } from "../lib/planoMesas";

// Con las columnas del evento como vienen de la base (vacías: null).
const datos = (evento) => ({
  mesas: [{ numero: 1, capacidad: 10, posX: 50, posY: 50 }],
  persistMesas: () => {},
  evento: { planoLocal: null, tamanoMesasPlano: null, ...evento },
  persistEvento: () => {},
});
const QUITAR = '[title="Quitar el plano del local"]';

it("con el dibujo del local, sale de fondo y se puede quitar", () => {
  const vista = montar(<PlanoMesas data={datos({ planoLocal: "https://x/plano-local.jpg?v=1" })} ocupacionMesa={() => 4} />);
  const img = vista.contenedor.querySelector('#zona-imprimible-plano img[alt="Plano del local"]');
  expect(img?.getAttribute("src")).toBe("https://x/plano-local.jpg?v=1");
  expect(vista.contenedor.querySelector(QUITAR)).not.toBeNull();
  vista.desmontar();
});

it("sin dibujo, ni fondo ni botón de quitar", () => {
  const vista = montar(<PlanoMesas data={datos({})} ocupacionMesa={() => 0} />);
  expect(vista.contenedor.querySelector("#zona-imprimible-plano img")).toBeNull();
  expect(vista.contenedor.querySelector(QUITAR)).toBeNull();
  vista.desmontar();
});

it("la mesa mide un tanto por ciento del plano: crece y encoge con él", () => {
  const vista = montar(<PlanoMesas data={datos({})} ocupacionMesa={() => 4} />);
  const mesa = vista.contenedor.querySelector('[title^="Mesa 1"]');
  expect(mesa.style.width).toBe(`${ANCHO_MESA_PLANO}%`);
  expect(mesa.querySelector("svg").getAttribute("viewBox")).toBe("0 0 60 60");
  vista.desmontar();
});

// v94.1 (él: «falta que se pueda hacer zoom o reducir» y «también zoom en las
// mesas»): el zoom es solo para mirar; el tamaño de las mesas se guarda.
it("el tamaño de las mesas se guarda en el evento y cambia lo que miden", () => {
  let guardado = null;
  const vista = montar(
    <PlanoMesas data={{ ...datos({ tamanoMesasPlano: 120 }), persistEvento: (e) => (guardado = e) }} ocupacionMesa={() => 4} />
  );
  expect(vista.contenedor.querySelector('[title^="Mesa 1"]').style.width).toBe(`${ANCHO_MESA_PLANO * 1.2}%`);
  vista.pulsar(vista.contenedor.querySelector('[title="Mesas más grandes"]'));
  expect(guardado.tamanoMesasPlano).toBe(130);
  vista.desmontar();
});

it("el zoom ensancha el plano en pantalla, sin guardar nada", () => {
  let guardado = null;
  const vista = montar(<PlanoMesas data={{ ...datos({}), persistEvento: (e) => (guardado = e) }} ocupacionMesa={() => 4} />);
  const zona = vista.contenedor.querySelector("#zona-imprimible-plano");
  expect(zona.style.width).toBe("100%");
  vista.pulsar(vista.contenedor.querySelector('[title="Acercar el plano"]'));
  expect(zona.style.width).toBe("110%");
  vista.pulsar(vista.contenedor.querySelector('[title="Alejar el plano"]'));
  expect(zona.style.width).toBe("100%");
  expect(guardado).toBeNull();
  vista.desmontar();
});

it("en el papel, el plano siempre entero: la impresión pisa el zoom", () => {
  const css = readFileSync("src/index.css", "utf-8");
  const regla = css.match(/#zona-imprimible-plano\s*\{[^}]*\}/)[0];
  expect(regla).toMatch(/width:\s*100%\s*!important/);
});

// v94.2 (él: «rompes la regla de todo en una línea; al mover se esconden los
// botones»): todos los mandos en una sola línea, que no se parte y que queda
// fuera de lo que se desliza (el marco del plano).
it("todos los mandos en una sola línea, quieta: lo que se desliza es solo el plano", () => {
  const vista = montar(<PlanoMesas data={datos({ planoLocal: "https://x/p.jpg" })} ocupacionMesa={() => 4} />);
  const linea = vista.contenedor.querySelector("[data-linea-mandos]");
  const titulos = ["Quitar el plano del local", "Cambiar el dibujo del local", "Imprimir el plano entero: elige papel A2", "Mesas más pequeñas", "Mesas más grandes", "Alejar el plano", "Acercar el plano"];
  for (const t of titulos) expect(linea.querySelector(`[title="${t}"]`), t).not.toBeNull();
  expect(linea.className).not.toMatch(/flex-wrap/);
  const marco = vista.contenedor.querySelector("#zona-imprimible-plano").parentElement;
  expect(marco.contains(linea)).toBe(false);
  expect(marco.style.flex).toMatch(/^1/);
  vista.desmontar();
});

// v94.2 (él: «salta solo de 70 % a 100 %»): sin el SQL de la v94.1 la base
// no guarda el tamaño y, al releer, vuelve al 100 %. La app lo dice.
it("sin la columna del tamaño en la base, sus botones avisan de que falta el SQL", () => {
  const vista = montar(
    <PlanoMesas data={{ ...datos({}), evento: { planoLocal: null } }} ocupacionMesa={() => 4} />
  );
  const botones = vista.contenedor.querySelectorAll('[title="Falta subir el SQL de la versión 94.1"]');
  expect(botones.length).toBe(2);
  for (const b of botones) expect(b.disabled).toBe(true);
  vista.desmontar();
});

// v111.7 (él: «en la distribución del local las más lejos quiero las
// primeras de sentar»; «el número solo dice el orden»): con «Orden para
// sentar», tocar una mesa le da su turno, que sale en una pastilla en la
// esquina (no se confunde con su número) y solo con el botón puesto.
it("«Orden para sentar»: tocar las mesas les da su turno, en la esquina; otra vez, se lo quita", () => {
  function ConEstado() {
    const [mesas, setMesas] = useState([
      { numero: 1, capacidad: 10, posX: 20, posY: 50, turnoSentar: null },
      { numero: 2, capacidad: 10, posX: 80, posY: 50, turnoSentar: null },
    ]);
    return <PlanoMesas data={{ ...datos({}), mesas, persistMesas: setMesas }} ocupacionMesa={() => 4} />;
  }
  const vista = montar(<ConEstado />);
  const mesa = (n) => vista.contenedor.querySelector(`[title^="Mesa ${n} "]`);
  const boton = () => vista.contenedor.querySelector('[aria-pressed]');
  expect(boton().getAttribute("title")).toBe("Toca las mesas en el orden en que se sientan");
  // Sin el botón puesto, tocar no da turno.
  vista.pulsar(mesa(2));
  expect(vista.contenedor.querySelector("[data-turno]")).toBeNull();
  vista.pulsar(boton());
  expect(boton().getAttribute("aria-pressed")).toBe("true");
  vista.pulsar(mesa(2));
  vista.pulsar(mesa(1));
  expect(mesa(2).getAttribute("data-turno")).toBe("1");
  expect(mesa(1).getAttribute("data-turno")).toBe("2");
  expect(mesa(1).textContent).toContain("2.º");
  vista.pulsar(mesa(2));
  expect(mesa(2).getAttribute("data-turno")).toBeNull();
  expect(mesa(1).getAttribute("data-turno")).toBe("1");
  // Se borra todo con su X; al quitar el botón, la pastilla no se ve.
  expect(vista.contenedor.querySelector('[title="Borrar el orden para sentar"]')).not.toBeNull();
  vista.pulsar(boton());
  expect(vista.contenedor.querySelector("[data-turno]")).toBeNull();
  vista.desmontar();
});

it("sin la columna del turno en la base, «Orden para sentar» avisa de que falta el SQL", () => {
  const vista = montar(<PlanoMesas data={datos({})} ocupacionMesa={() => 4} />);
  const boton = vista.contenedor.querySelector('[title="Falta subir el SQL de la versión 111.7"]');
  expect(boton.disabled).toBe(true);
  vista.desmontar();
});
