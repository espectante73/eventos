// Ordenar paneles arrastrándolos (v117, él: «el mover paneles no es
// fluido, no está bien hecho, tropieza mucho, tiene muchas limitaciones»).
//
// Antes era el arrastre nativo del navegador (`draggable`): había que
// soltar justo encima de otro panel, no se veía dónde iba a caer hasta
// soltar, una imagen fantasma tapaba lo de debajo y en el iPhone no existe.
// Ahora, con el ratón o con el dedo (pointer events):
// - el panel sigue al puntero desde donde se cogió;
// - los demás se apartan deslizándose en cuanto el centro del que se
//   arrastra pasa la mitad de uno (y no vuelven hasta que se vuelve a
//   pasar: sin temblores entre dos sitios);
// - cerca del borde de arriba o de abajo, la ventana se desplaza sola;
// - al soltar, el panel se asienta en su hueco sin saltos.
//
// Uso: `nodo(clave)` va en el `ref` del panel; `asa(clave)`, en la pieza
// por la que se coge (los botones de dentro no arrastran). `alCambiar`
// recibe el orden nuevo de los que se ven, en cuanto cambia. El panel no
// debe llevar `transition` en `transform` (iría a tirones detrás del
// puntero) y, para quedar por encima de los demás, `position: relative`
// o ser hijo de un flex.
import { useCallback, useLayoutEffect, useRef, useState } from "react";

const BORDE = 56; // a cuántos px del borde empieza a desplazarse sola
const VELOCIDAD = 16; // px por fotograma, como mucho
const DURACION = 200; // lo que tardan los demás en apartarse
const CURVA = "cubic-bezier(.2, .8, .2, 1)";

// Cuántos de los `otros` (en su orden) quedan antes del centro del que se
// arrastra: ese es su sitio nuevo. En columna cuenta la altura; en fila
// (los paneles uno al lado de otro, que bajan de fila si no caben), lo que
// está en una fila de más arriba y, en la misma, lo que queda a la izquierda.
export function posicionDestino(centro, otros, enFila = false) {
  let antes = 0;
  for (const r of otros) {
    if (!enFila) {
      if (centro.y > r.top + r.height / 2) antes++;
      continue;
    }
    const pasado = centro.y > r.top + r.height;
    const enSuFila = centro.y >= r.top && !pasado;
    if (pasado || (enSuFila && centro.x > r.left + r.width / 2)) antes++;
  }
  return antes;
}

export function useOrdenArrastrable({ alCambiar, desplazable, enFila = false }) {
  const nodos = useRef({});
  const arrastre = useRef(null);
  const [arrastrando, setArrastrando] = useState(null);
  const alCambiarRef = useRef(alCambiar);
  alCambiarRef.current = alCambiar;
  const enFilaRef = useRef(enFila);
  enFilaRef.current = enFila;

  const desplazado = () => desplazable?.current?.scrollTop || 0;
  // Las medidas van «en el contenido» (con lo desplazado sumado): así no
  // se quedan viejas cuando la ventana se desplaza sola.
  const enContenido = (r) => ({ left: r.left, top: r.top + desplazado(), width: r.width, height: r.height });
  // El orden en que están pintados ahora mismo.
  const ordenPintado = () =>
    Object.entries(nodos.current)
      .filter(([, el]) => el?.isConnected)
      .sort(([, a], [, b]) => (a.compareDocumentPosition(b) & 4 ? -1 : 1))
      .map(([clave]) => clave);

  const colocar = () => {
    const a = arrastre.current;
    if (!a) return;
    const el = nodos.current[a.clave];
    const r = a.medidas[a.clave];
    if (!el || !r) return;
    const izquierda = a.x - a.agarre.x;
    const arriba = a.y + desplazado() - a.agarre.y;
    a.dx = izquierda - r.left;
    a.dy = arriba - r.top;
    el.style.transform = `translate3d(${a.dx}px, ${a.dy}px, 0)`;
    // Mientras React pinta el cambio anterior, no se decide otro.
    if (a.esperando && Date.now() - a.esperandoDesde < 400) return;
    a.esperando = null;
    const orden = ordenPintado();
    const otros = orden.filter((k) => k !== a.clave && a.medidas[k]);
    const centro = { x: izquierda + r.width / 2, y: arriba + r.height / 2 };
    const destino = posicionDestino(centro, otros.map((k) => a.medidas[k]), enFilaRef.current);
    if (destino === orden.indexOf(a.clave)) return;
    const nuevo = [...otros];
    nuevo.splice(destino, 0, a.clave);
    // Dónde se VE cada uno ahora (con lo que le quede de deslizarse): de
    // ahí sale cuando se aparte.
    a.vistos = Object.fromEntries(otros.map((k) => [k, nodos.current[k]?.getBoundingClientRect()]));
    a.esperando = nuevo.join("|");
    a.esperandoDesde = Date.now();
    alCambiarRef.current?.(nuevo);
  };

  // Tras pintar el orden nuevo: se mide dónde ha quedado cada uno y los
  // demás se deslizan desde donde se veían hasta su sitio.
  useLayoutEffect(() => {
    const a = arrastre.current;
    if (!a?.esperando || ordenPintado().join("|") !== a.esperando) return;
    for (const [clave, el] of Object.entries(nodos.current)) {
      if (!el?.isConnected) continue;
      if (clave === a.clave) {
        const puesto = el.style.transform;
        el.style.transform = "none";
        a.medidas[clave] = enContenido(el.getBoundingClientRect());
        el.style.transform = puesto;
        continue;
      }
      el.getAnimations?.().forEach((anim) => anim.cancel());
      const r = el.getBoundingClientRect();
      a.medidas[clave] = enContenido(r);
      const visto = a.vistos?.[clave];
      const dx = visto ? visto.left - r.left : 0;
      const dy = visto ? visto.top - r.top : 0;
      if ((dx || dy) && el.animate) {
        el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], { duration: DURACION, easing: CURVA });
      }
    }
    a.vistos = null;
    a.esperando = null;
    colocar();
  });

  const terminar = useCallback(() => {
    const a = arrastre.current;
    if (!a) return;
    arrastre.current = null;
    (a.win.cancelAnimationFrame || a.win.clearTimeout).call(a.win, a.bucle);
    a.win.removeEventListener("pointermove", a.alMover);
    a.win.removeEventListener("pointerup", terminar);
    a.win.removeEventListener("pointercancel", terminar);
    a.win.document.body.style.cursor = a.cursorAntes;
    const el = nodos.current[a.clave];
    if (el) {
      const desde = `translate3d(${a.dx}px, ${a.dy}px, 0)`;
      el.style.transform = "";
      el.style.willChange = "";
      const soltar = () => {
        el.style.zIndex = "";
      };
      if ((a.dx || a.dy) && el.animate) {
        const anim = el.animate([{ transform: desde }, { transform: "none" }], { duration: DURACION, easing: CURVA });
        anim.onfinish = soltar;
        anim.oncancel = soltar;
      } else soltar();
    }
    setArrastrando(null);
  }, []);

  const empezar = (clave) => (e) => {
    if (e.button != null && e.button !== 0) return;
    // Las flechas y demás botones del asa hacen lo suyo, no arrastran.
    if (e.target?.closest?.("button, input, select, textarea, a, label")) return;
    const el = nodos.current[clave];
    if (!el || arrastre.current) return;
    e.preventDefault();
    const win = el.ownerDocument.defaultView;
    const siguienteFotograma = (hacer) => (win.requestAnimationFrame ? win.requestAnimationFrame(hacer) : win.setTimeout(hacer, 16));
    const medidas = {};
    for (const [k, nodo] of Object.entries(nodos.current)) if (nodo?.isConnected) medidas[k] = enContenido(nodo.getBoundingClientRect());
    const r = medidas[clave];
    const a = {
      clave,
      win,
      medidas,
      x: e.clientX,
      y: e.clientY,
      dx: 0,
      dy: 0,
      agarre: { x: e.clientX - r.left, y: e.clientY + desplazado() - r.top },
      cursorAntes: win.document.body.style.cursor,
    };
    a.alMover = (ev) => {
      a.x = ev.clientX;
      a.y = ev.clientY;
      colocar();
    };
    // Cerca del borde, la ventana se desplaza sola (más deprisa cuanto
    // más cerca), y el panel sigue pegado al puntero.
    const desplazarSola = () => {
      const caja = desplazable?.current;
      if (caja && arrastre.current === a) {
        const borde = caja.getBoundingClientRect();
        let paso = 0;
        if (a.y < borde.top + BORDE) paso = -VELOCIDAD * Math.min(1, (borde.top + BORDE - a.y) / BORDE);
        else if (a.y > borde.bottom - BORDE) paso = VELOCIDAD * Math.min(1, (a.y - (borde.bottom - BORDE)) / BORDE);
        if (paso) {
          const antes = caja.scrollTop;
          caja.scrollTop = antes + paso;
          if (caja.scrollTop !== antes) colocar();
        }
      }
      if (arrastre.current === a) a.bucle = siguienteFotograma(desplazarSola);
    };
    arrastre.current = a;
    el.style.zIndex = "20";
    el.style.willChange = "transform";
    win.document.body.style.cursor = "grabbing";
    win.addEventListener("pointermove", a.alMover);
    win.addEventListener("pointerup", terminar);
    win.addEventListener("pointercancel", terminar);
    a.bucle = siguienteFotograma(desplazarSola);
    setArrastrando(clave);
  };

  const nodo = (clave) => (el) => {
    if (el) nodos.current[clave] = el;
    else if (nodos.current[clave] && !nodos.current[clave].isConnected) delete nodos.current[clave];
  };

  return { arrastrando, nodo, asa: (clave) => ({ onPointerDown: empezar(clave) }) };
}
