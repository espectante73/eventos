// El confeti y los fuegos artificiales del día del evento (v121), encima
// de toda la pantalla y sin estorbar: los toques pasan a lo de debajo. Sale
// del sello «¡Es hoy!» (`selloRef`) y va al ritmo de su latido. La física,
// en lib/celebracion.js; aquí solo se dibuja.
// En la capa del sello (Z_INICIO): las ventanas flotantes y las preguntas
// quedan por encima, sin confeti delante.
// Con «Reducir movimiento» (Ajustes del móvil), no sale.
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { C, conAlfa } from "../theme";
import { Z_INICIO } from "./BarraVentanas";
import { crearCelebracion, avanzar, alfaPapel, alfaChispa } from "../lib/celebracion";

const sinMovimiento = () => Boolean(globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);

function dibujar(ctx, estado) {
  for (const c of estado.cohetes) {
    ctx.lineCap = "round";
    for (let k = 1; k < c.rastro.length; k++) {
      const t = k / c.rastro.length;
      ctx.strokeStyle = conAlfa(C.goldClaro, t * 0.8);
      ctx.lineWidth = 2.6 * t;
      ctx.beginPath();
      ctx.moveTo(c.rastro[k - 1].x, c.rastro[k - 1].y);
      ctx.lineTo(c.rastro[k].x, c.rastro[k].y);
      ctx.stroke();
    }
    ctx.fillStyle = C.champanPastel;
    ctx.beginPath();
    ctx.arc(c.x, c.y, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const d of estado.destellos) {
    const t = d.vida / d.dura;
    const radio = 10 + 40 * t;
    const alfa = 0.9 * (1 - t);
    const luz = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, radio);
    luz.addColorStop(0, conAlfa(C.champanPastel, alfa));
    luz.addColorStop(0.4, conAlfa(C.goldClaro, alfa * 0.6));
    luz.addColorStop(1, conAlfa(C.goldClaro, 0));
    ctx.fillStyle = luz;
    ctx.beginPath();
    ctx.arc(d.x, d.y, radio, 0, Math.PI * 2);
    ctx.fill();
  }
  estado.chispas.forEach((s, i) => {
    // Parpadean un poco mientras se apagan.
    ctx.globalAlpha = alfaChispa(s) * (0.75 + 0.25 * Math.sin(s.vida * 40 + i));
    ctx.strokeStyle = s.color;
    ctx.lineWidth = s.grueso;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(s.x - s.vx * 0.05, s.y - s.vy * 0.05);
    ctx.lineTo(s.x, s.y);
    ctx.stroke();
  });
  ctx.globalAlpha = 1;
  for (const p of estado.papeles) {
    ctx.save();
    ctx.globalAlpha = alfaPapel(p);
    ctx.translate(p.x, p.y);
    ctx.rotate(p.giro);
    // Se da la vuelta como un papel.
    ctx.scale(1, Math.cos(p.vuelta));
    ctx.fillStyle = p.color;
    if (p.redondo) {
      ctx.beginPath();
      ctx.arc(0, 0, p.ancho / 2, 0, Math.PI * 2);
      ctx.fill();
    } else ctx.fillRect(-p.ancho / 2, -p.alto / 2, p.ancho, p.alto);
    if (p.color === C.blanco) {
      // El blanco, con un canto finito: sobre el papel de la app no se vería.
      ctx.strokeStyle = conAlfa(C.negro, 0.12);
      ctx.lineWidth = 0.6;
      ctx.strokeRect(-p.ancho / 2, -p.alto / 2, p.ancho, p.alto);
    }
    ctx.restore();
  }
}

export function CelebracionEsHoy({ selloRef }) {
  const lienzoRef = useRef(null);
  const quieta = sinMovimiento();

  useEffect(() => {
    const lienzo = lienzoRef.current;
    const win = lienzo?.ownerDocument?.defaultView;
    let ctx = null;
    try {
      ctx = lienzo?.getContext?.("2d") || null;
    } catch {
      ctx = null;
    }
    if (!ctx || !win?.requestAnimationFrame) return undefined;
    const estado = crearCelebracion();
    let ancho = 0;
    let alto = 0;
    const medir = () => {
      const ppp = win.devicePixelRatio || 1;
      ancho = win.innerWidth;
      alto = win.innerHeight;
      lienzo.width = Math.round(ancho * ppp);
      lienzo.height = Math.round(alto * ppp);
      ctx.setTransform(ppp, 0, 0, ppp, 0, 0);
    };
    medir();
    win.addEventListener("resize", medir);
    // El centro del sello en la pantalla, donde esté ahora (en el tablón se
    // mueve al desplazar la página).
    const sello = () => {
      const caja = selloRef?.current?.getBoundingClientRect?.();
      return caja ? { x: caja.left + caja.width / 2, y: caja.top + caja.height / 2 } : null;
    };
    let antes = null;
    let pedido = 0;
    const imagen = (ms) => {
      const ahora = ms / 1000;
      // Con la pestaña escondida no hay imágenes: al volver, sin saltos.
      const dt = antes == null ? 1 / 60 : Math.min(1 / 30, Math.max(0, ahora - antes));
      antes = ahora;
      avanzar(estado, ahora, dt, { ancho, alto, sello });
      ctx.clearRect(0, 0, ancho, alto);
      dibujar(ctx, estado);
      pedido = win.requestAnimationFrame(imagen);
    };
    pedido = win.requestAnimationFrame(imagen);
    return () => {
      win.cancelAnimationFrame(pedido);
      win.removeEventListener("resize", medir);
    };
  }, [selloRef]);

  if (quieta || typeof document === "undefined") return null;
  return createPortal(
    <canvas
      ref={lienzoRef}
      data-celebracion-es-hoy
      aria-hidden
      className="fixed inset-0 pointer-events-none"
      style={{ width: "100%", height: "100%", zIndex: Z_INICIO }}
    />,
    document.body
  );
}
