// Revisar el álbum antes de abrirlo (v127.3, él: «cómo puedo yo editar el
// álbum antes de mostrarlo»). Es la MISMA ventana que verán los invitados
// (VentanaAlbum, norma 7): lo que se ve aquí es lo que sale. Al tocar una
// foto, además de «Descargar», quitarla o pasarla a Familia o a Momentos.
//
// v127.4 (él: «incluso las que suben los invitados, quiero tener en cuenta la
// sensibilidad de los demás»): debajo, «Sin elegir», las de los invitados que
// no están en el álbum, para verlas una a una y decidir.
//
// `fotos`, las de «Día del evento»; onQuitar(foto), onMover(foto, deFamilia) y
// onElegir(foto) devuelven { aviso }. Los enlaces se piden una vez al abrir:
// el cajón está cerrado y el anfitrión lo puede leer. Las «Sin elegir» que
// aún no tienen copias pequeñas se preparan al abrir, y quedan hechas.
import { useEffect, useState } from "react";
import { Images } from "lucide-react";
import { C, OP } from "../../theme";
import { ModalFlotante } from "../../components/VentanaFlotante";
import { supabase } from "../../supabaseClient";
import { CUBO_FOTOS_FIESTA } from "../../lib/fotosFiesta";
import { rutaMini, rutaMedio, esTuya, elegidasEnOrden, sinElegir, albumDeRevision, prepararCopias, cajonAlbum, preguntaQuitar, HORAS_PASE } from "../../lib/albumFiesta";
import { VentanaAlbum } from "../AlbumTablon";

const { bajar, subir } = cajonAlbum(supabase);

export function VentanaRevisarAlbum({ fotos, evento, onQuitar, onMover, onElegir, onCerrar }) {
  const [enlaces, setEnlaces] = useState(null);
  const [fallidas, setFallidas] = useState(0);
  // Las que había al abrir: quitar, mover o elegir una no los pide otra vez.
  const [alAbrir] = useState(() => ({ elegidas: elegidasEnOrden(fotos), pendientes: sinElegir(fotos) }));
  useEffect(() => {
    let vigente = true;
    const propios = [];
    const preparar = async () => {
      const rutas = [...alAbrir.elegidas, ...alAbrir.pendientes].flatMap((f) => [rutaMini(f.id), rutaMedio(f.id), f.ruta]);
      const { data } = await supabase.storage.from(CUBO_FOTOS_FIESTA).createSignedUrls(rutas, HORAS_PASE * 3600);
      if (!vigente) return;
      const firmados = Object.fromEntries((data || []).filter((d) => d.path && d.signedUrl).map((d) => [d.path, d.signedUrl]));
      setEnlaces(firmados);
      // Sin respuesta no se sabe cuáles tienen copias: no se preparan.
      if (!data) return;
      const fallaron = await prepararCopias({
        fotos: alAbrir.pendientes.filter((f) => !firmados[rutaMini(f.id)] || !firmados[rutaMedio(f.id)]),
        bajar,
        subir,
        sigue: () => vigente,
        alTener: (copias) => {
          const nuevos = copias.map(([ruta, blob]) => [ruta, URL.createObjectURL(blob)]);
          propios.push(...nuevos.map(([, url]) => url));
          setEnlaces((antes) => ({ ...antes, ...Object.fromEntries(nuevos) }));
        },
      });
      if (vigente) setFallidas(fallaron);
    };
    preparar();
    return () => {
      vigente = false;
      propios.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [alAbrir]);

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
  const album = albumDeRevision(fotos, enlaces);
  const faltan = album.sinElegir.filter((f) => !f.mini).length;
  return (
    <VentanaAlbum
      album={album}
      evento={evento}
      onCerrar={onCerrar}
      edicion={{
        ayuda: album.fotos.length ? "así se verá. Toca una para quitarla o cambiarla de sitio." : "el álbum está vacío.",
        sinElegir: album.sinElegir,
        ayudaSinElegir: `Solo las ves tú. ${
          fallidas && faltan ? `${faltan} no se ${faltan === 1 ? "pudo" : "pudieron"} preparar: cierra y vuelve a abrir.` : faltan ? `Preparándolas: ${faltan === 1 ? "falta" : "faltan"} ${faltan}.` : evento?.albumAbierto ? "El álbum está abierto: la que añadas se verá." : "Toca una para verla y decidir."
        }`,
        elegir: (f) => onElegir(deId(f.id)),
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
