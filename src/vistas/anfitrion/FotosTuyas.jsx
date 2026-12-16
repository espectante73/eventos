// «Tuyas · 88» (v127): las fotos (y vídeos, v128) que añadió el anfitrión al álbum, plegadas
// bajo «Elegidas» en «Día del evento». Solo están para poder quitar una: las
// de los invitados siguen eligiéndose fuera de la app (él, v67.6).
//
// Las miniaturas se piden al desplegar, no antes (el plan gratis descarga
// 5 GB al mes): el cajón está cerrado, así que van con un enlace temporal.
import { useEffect, useState } from "react";
import { Play } from "lucide-react";
import { C, conAlfa } from "../../theme";
import { SeccionPlegable } from "../../components/SeccionPlegable";
import { BotonQuitar } from "../../components/PreguntaSeguridad";
import { supabase } from "../../supabaseClient";
import { CUBO_FOTOS_FIESTA } from "../../lib/fotosFiesta";
import { rutaMini, preguntaQuitar, esVideo } from "../../lib/albumFiesta";

const SEGUNDOS_ENLACE = 3600;
// Cuatro por fila en el móvil; más, si la ventana se ensancha.
const ANCHO_MINIATURA = 68;
const ALTO_LISTA = 300;

function Cuadricula({ fotos, onQuitar }) {
  const [enlaces, setEnlaces] = useState({});
  // Solo las que aún no tienen enlace: al añadir más no se piden todas otra vez.
  const faltan = fotos.map((f) => rutaMini(f.id)).filter((r) => !(r in enlaces));
  const clave = faltan.join();
  useEffect(() => {
    if (!clave) return undefined;
    const rutas = clave.split(",");
    let vigente = true;
    supabase.storage
      .from(CUBO_FOTOS_FIESTA)
      .createSignedUrls(rutas, SEGUNDOS_ENLACE)
      .then(({ data }) => {
        if (!vigente) return;
        const leidos = Object.fromEntries((data || []).map((d) => [d.path, d.signedUrl || ""]));
        setEnlaces((antes) => ({ ...antes, ...Object.fromEntries(rutas.map((r) => [r, leidos[r] || ""])) }));
      });
    return () => {
      vigente = false;
    };
  }, [clave]);
  return (
    // La altura va FUERA de la rejilla (v127.2): puesta en ella, con muchas
    // fotos encogía las filas hasta aplastarlas en vez de deslizarse.
    <div className="overflow-y-auto" style={{ maxHeight: ALTO_LISTA }}>
      <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${ANCHO_MINIATURA}px, 1fr))` }}>
        {fotos.map((f, i) => (
          <div key={f.id} data-foto-tuya={f.id} className="relative overflow-hidden rounded" style={{ aspectRatio: "1", background: C.paperDark }}>
            {enlaces[rutaMini(f.id)] && <img src={enlaces[rutaMini(f.id)]} alt={`${esVideo(f) ? "Vídeo tuyo" : "Foto tuya"} ${i + 1}`} loading="lazy" className="block w-full h-full" style={{ objectFit: "cover", objectPosition: "50% 25%" }} />}
            {esVideo(f) && (
              <span className="absolute bottom-1 left-1 flex items-center justify-center rounded-full" style={{ width: 22, height: 22, background: conAlfa(C.charcoal, 0.55), color: C.blanco }} aria-hidden>
                <Play size={12} fill="currentColor" />
              </span>
            )}
            <div className="absolute top-1 right-1 zurdo:right-auto zurdo:left-1">
              <BotonQuitar
                borrar
                titulo={`Eliminar ${esVideo(f) ? "el vídeo tuyo" : "la foto tuya"} ${i + 1}`}
                pregunta={preguntaQuitar(f)}
                onClick={() => onQuitar(f)}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function FotosTuyas({ fotos, onQuitar }) {
  return (
    <SeccionPlegable franja clara titulo={`Tuyas · ${fotos.length}`}>
      <Cuadricula fotos={fotos} onQuitar={onQuitar} />
    </SeccionPlegable>
  );
}
