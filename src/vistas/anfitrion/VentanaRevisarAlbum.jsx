// Revisar el álbum antes de abrirlo (v127.3, él: «cómo puedo yo editar el
// álbum antes de mostrarlo»). Es la MISMA ventana que verán los invitados
// (VentanaAlbum, norma 7): lo que se ve aquí es lo que sale. Al tocar una
// foto, además de «Descargar», quitarla o pasarla a Familia o a Momentos.
//
// `fotos`, las de «Día del evento»; onQuitar(foto) y onMover(foto, deFamilia)
// devuelven { aviso }. Los enlaces se piden una vez al abrir: el cajón está
// cerrado y el anfitrión lo puede leer.
import { useEffect, useState } from "react";
import { Images } from "lucide-react";
import { C, OP } from "../../theme";
import { ModalFlotante } from "../../components/VentanaFlotante";
import { supabase } from "../../supabaseClient";
import { CUBO_FOTOS_FIESTA } from "../../lib/fotosFiesta";
import { rutaMini, rutaMedio, esTuya, elegidasEnOrden, albumDeRevision, preguntaQuitar, HORAS_PASE } from "../../lib/albumFiesta";
import { VentanaAlbum } from "../AlbumTablon";

export function VentanaRevisarAlbum({ fotos, evento, onQuitar, onMover, onCerrar }) {
  const [enlaces, setEnlaces] = useState(null);
  // Las que había al abrir: quitar o mover una no los pide otra vez.
  const [rutas] = useState(() => elegidasEnOrden(fotos).flatMap((f) => [rutaMini(f.id), rutaMedio(f.id), f.ruta]));
  useEffect(() => {
    let vigente = true;
    supabase.storage
      .from(CUBO_FOTOS_FIESTA)
      .createSignedUrls(rutas, HORAS_PASE * 3600)
      .then(({ data }) => vigente && setEnlaces(Object.fromEntries((data || []).filter((d) => d.path && d.signedUrl).map((d) => [d.path, d.signedUrl]))));
    return () => {
      vigente = false;
    };
  }, [rutas]);

  if (!enlaces) {
    return (
      <ModalFlotante titulo="Álbum del evento" iconoTitulo={Images} llena onCerrar={onCerrar}>
        <p className="text-sm" style={{ color: C.charcoal, opacity: OP.secundario }}>
          Preparando el álbum…
        </p>
      </ModalFlotante>
    );
  }
  const deId = (id) => fotos.find((f) => f.id === id);
  return (
    <VentanaAlbum
      album={albumDeRevision(fotos, enlaces)}
      evento={evento}
      onCerrar={onCerrar}
      edicion={{
        ayuda: "así se verá. Toca una para quitarla o cambiarla de sitio.",
        quitar: (f) => onQuitar(deId(f.id)),
        mover: (f, deFamilia) => onMover(deId(f.id), deFamilia),
        botonQuitar: (f) => {
          const pregunta = preguntaQuitar(deId(f.id));
          return { borrar: esTuya(deId(f.id)), titulo: pregunta.titulo.replace(/[¿?]/g, ""), pregunta };
        },
      }}
    />
  );
}
