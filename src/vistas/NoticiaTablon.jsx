// Las piezas de una noticia del tablón (v84, él: la vista previa tenía otros
// colores). Las usan el tablón y la vista previa de Novedades, para que se
// vean siempre igual.
import { useState } from "react";
import { ChevronDown, Image as IconoImagen } from "lucide-react";
import { C, OP } from "../theme";
import { ModalFlotante } from "../components/VentanaFlotante";
import { fechaCorta } from "../lib/formato";
import { esAparatoTactil } from "../lib/mano";
import { ZonasTablon } from "./ZonasTablon";

export function TarjetaNoticia({ children }) {
  return (
    <div className="rounded-lg overflow-hidden" style={{ background: C.tarjeta, border: `1px solid ${C.line}` }}>
      {children}
    </div>
  );
}

// El título se queda con toda la línea y la etiqueta va a la derecha: con la
// letra del móvil aumentada, el título salía cortado (2026-09-14). La regla
// de «una sola línea por fila» es para las tablas, no para esto.
// La fecha de publicación, corta («28 nov»), DEBAJO de la etiqueta (él,
// v103.5): se ve sin abrir la noticia. Sin fecha (las zonas), solo la etiqueta.
// `conImagen` (v107): la entrada es una imagen y tocarla la abre a pantalla
// entera; en vez de la flecha de desplegar, el dibujo de una imagen.
export function CabeceraNoticia({ titulo, esNovedad, abierta, fecha, conImagen = false }) {
  return (
    <>
      <span className="min-w-0 flex-1" style={{ fontFamily: "'Fraunces', serif", color: C.ink, fontWeight: 600, lineHeight: 1.3 }}>
        {titulo || "(sin título)"}
      </span>
      <span className="flex items-start gap-2 flex-shrink-0">
        <span className="flex flex-col items-center gap-0.5">
          <span
            className="text-xs px-1.5 py-0.5 rounded whitespace-nowrap font-medium"
            style={esNovedad ? { background: C.relleno, color: C.letraClara } : { border: `1px solid ${C.line}`, color: C.charcoal, opacity: OP.secundario }}
          >
            {esNovedad ? "NOVEDADES" : "FAQ"}
          </span>
          {fecha && (
            <span data-fecha-noticia className="text-xs whitespace-nowrap" style={{ color: C.charcoal, opacity: OP.tenue }}>
              {fechaCorta(String(fecha).slice(0, 10))}
            </span>
          )}
        </span>
        {conImagen ? (
          <IconoImagen size={16} className="mt-0.5" style={{ color: C.gold }} aria-hidden data-icono-imagen />
        ) : (
          <ChevronDown size={16} className="mt-0.5" style={{ color: C.gold, transform: abierta ? "rotate(180deg)" : "none", transition: "transform 0.15s" }} />
        )}
      </span>
    </>
  );
}

export function CuerpoZonas({ datos }) {
  return (
    <div className="px-4 pt-3 pb-4" style={{ borderTop: `1px solid ${C.line}` }}>
      <ZonasTablon datos={datos} />
    </div>
  );
}

// La imagen de una entrada, a pantalla entera (v107, él: «que se abra
// directamente la imagen completa en la pantalla … Luego con su X para
// cerrar y que se quede otra vez en el tablón»). Entera y sin recortar.
// - En el móvil (v107.2, él: «ahora se puede mover lo que hay detrás, lo
//   ideal es que ocupe toda la ventana del móvil»): `llena`, toda la
//   pantalla y lo de detrás quieto; la imagen, a lo ancho.
// - En el ordenador (v107.1): la ventana mide lo que la imagen, hasta el
//   borde (norma 2); a pantalla entera dejaba dos franjas vacías enormes.
//   El ancho, el de la pantalla menos el margen del fondo (p-4); el alto,
//   el máximo de la ventana menos su cabecera.
// Móvil = aparato táctil, como la Lista (`enteraEnMovil`). La misma pieza
// en el tablón y en Novedades (norma 7).
export function ImagenNoticia({ titulo, imagen, onCerrar }) {
  const [enMovil] = useState(() => esAparatoTactil());
  return (
    <ModalFlotante titulo={titulo || "(sin título)"} llena={enMovil} ajustado={!enMovil} sinMargen onCerrar={onCerrar}>
      <img
        src={imagen}
        alt={titulo || "Imagen"}
        data-imagen-noticia
        className={`block${enMovil ? "" : " rounded-b-lg"}`}
        style={
          enMovil
            ? { flex: 1, minHeight: 0, width: "100%", objectFit: "contain" }
            : {
                width: "auto",
                height: "auto",
                maxWidth: "calc(100vw - 2rem)",
                maxHeight: "calc(88dvh - 4rem - var(--hueco-barra-ventanas, 0px))",
              }
        }
      />
    </ModalFlotante>
  );
}
