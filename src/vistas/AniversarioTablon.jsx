// «Sus fotos de aniversario» en el tablón (v131.2, él: que cada matrimonio
// reciba su foto de boda original y la de aniversario). Solo la ve el
// esposo o la esposa que entra con su enlace personal, con el álbum abierto
// (lib/emailAniversario.js). Arriba del tablón: el botón del email lleva
// aquí. Cada foto, entera en el marco de las fotos de matrimonio
// (estiloMarcoFoto, 16:9) y con «Descargar» debajo: la original, no la
// miniatura que se ve. Sin la de boda (la familia no la dio), solo la de
// aniversario.
import { useState } from "react";
import { Heart, Download } from "lucide-react";
import { C, DEDO } from "../theme";
import { Boton } from "../components/Boton";
import { usePreguntaSeguridad } from "../components/PreguntaSeguridad";
import { estiloMarcoFoto, CHAMPAN } from "../components/HuecoFoto";
import { guardarFotoAlbum } from "../lib/albumFiesta";
import { archivoFotoAniversario } from "../lib/emailAniversario";

const estiloRotulo = { color: C.gold, fontFamily: "'IBM Plex Mono', monospace", letterSpacing: "0.08em" };

// `fotos`: lo que da leerFotosAniversario ({ aniversario, boda }).
export function TarjetaAniversario({ fotos, evento }) {
  const { preguntar, ventanaPregunta } = usePreguntaSeguridad();
  const [bajando, setBajando] = useState(null);
  const lista = [fotos.boda && { cual: "boda", rotulo: "Boda", ...fotos.boda }, { cual: "aniversario", rotulo: "Aniversario", ...fotos.aniversario }].filter(Boolean);

  const descargar = async (foto) => {
    const nombre = archivoFotoAniversario(evento, foto.cual);
    setBajando(foto.cual);
    const r = await guardarFotoAlbum(foto.original, nombre);
    setBajando(null);
    if (r.aviso) preguntar({ titulo: "No se pudo", texto: r.aviso, soloAviso: true });
    else if (r.enDescargas) preguntar({ titulo: "Foto descargada", texto: `${nombre}\nLa tienes en tu carpeta de Descargas.`, soloAviso: true });
  };

  return (
    <div className="rounded-lg px-5 py-4 mb-6" data-tarjeta-aniversario style={{ background: C.tarjeta, border: `1px solid ${C.line}`, color: C.ink }}>
      <div className="flex items-center gap-3 mb-3">
        <Heart size={28} style={{ flexShrink: 0, color: C.gold }} aria-hidden />
        <div className="text-xs uppercase" style={{ fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 1 }}>
          Sus fotos de aniversario
        </div>
      </div>
      <div className={`grid ${lista.length > 1 ? "grid-cols-2" : "grid-cols-1"} gap-3`}>
        {lista.map((foto) => (
          <figure key={foto.cual} className="min-w-0 flex flex-col gap-2" data-foto-aniversario={foto.cual}>
            <figcaption className="text-xs uppercase text-center" style={estiloRotulo}>
              {foto.rotulo}
            </figcaption>
            <div className="rounded overflow-hidden" style={{ ...estiloMarcoFoto(5), aspectRatio: "16 / 9" }}>
              <img src={foto.ver} alt={`Foto de ${foto.rotulo.toLowerCase()}`} className="block w-full h-full" style={{ objectFit: "contain", background: CHAMPAN }} />
            </div>
            <Boton variante="principal" icono={Download} onClick={() => descargar(foto)} disabled={Boolean(bajando)} className="w-full" style={{ minHeight: DEDO }}>
              {bajando === foto.cual ? "Bajando…" : "Descargar"}
            </Boton>
          </figure>
        ))}
      </div>
      {ventanaPregunta}
    </div>
  );
}
