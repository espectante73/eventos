// El fondo de la app, el que elige cada dispositivo en Mi cuenta →
// Apariencia (v132.1): el papel de siempre con sus renglones, liso, o una
// foto suya con un velo del color del fondo encima, para que se lea.
// Una sola definición para la app y para las casillas de la ventana.
import { useEffect, useState } from "react";
import { C, conAlfa } from "../theme";
import { leerImagenFondo } from "../lib/fondoApariencia";

export const RENGLONES = `repeating-linear-gradient(to bottom, transparent, transparent 27px, ${conAlfa(C.ink, 0.05)} 28px)`;

// Lo bastante para que el texto se lea sobre cualquier foto.
export const VELO_IMAGEN = 0.78;

export function estiloFondo(tipo) {
  if (tipo === "papel") return { background: C.paper, backgroundImage: RENGLONES };
  // Con imagen, la pantalla es transparente: la foto va detrás (CapaImagenFondo).
  if (tipo === "imagen") return { background: "transparent" };
  return { background: C.paper };
}

export function fondoConImagen(url) {
  const velo = conAlfa(C.paper, VELO_IMAGEN);
  return `linear-gradient(${velo}, ${velo}), url("${url}") center / cover no-repeat, ${C.paper}`;
}

// La foto guardada, como dirección que se puede pintar (o null).
export function useImagenFondo(activa = true, leer = leerImagenFondo) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    if (!activa) return undefined;
    let sigue = true;
    let creada = null;
    leer().then((blob) => {
      if (!sigue || !blob) return;
      creada = URL.createObjectURL(blob);
      setUrl(creada);
    });
    return () => {
      sigue = false;
      if (creada) URL.revokeObjectURL(creada);
    };
  }, [activa, leer]);
  return url;
}

// Fija detrás de todo (no se mueve al bajar por la pantalla) y por debajo de
// lo demás: va ANTES que la pantalla y con z-index -1. Mientras la foto
// carga, o si no hay, el color del fondo.
export function CapaImagenFondo({ leer }) {
  const url = useImagenFondo(true, leer);
  return (
    <div
      aria-hidden
      data-fondo-imagen
      style={{ position: "fixed", inset: 0, zIndex: -1, pointerEvents: "none", background: url ? fondoConImagen(url) : C.paper }}
    />
  );
}
