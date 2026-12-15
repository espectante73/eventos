// Música del evento como página propia (?musica, v56): ver lib/ventanaMusica.js.
// Es la app entera enseñando solo Música, así que trae su sesión, su
// conexión del mando y la mano que haya elegido cada uno (main.jsx).
import { useEffect, useState } from "react";
import { C, OP } from "../theme";
import { VentanaMusicaEvento } from "./anfitrion/VentanaMusicaEvento";
import { ErrorBoundary } from "../components/ErrorBoundary";
import { PantallaCargando } from "../components/PantallaCargando";
import { Boton } from "../components/Boton";
import { guardarAspecto, ASPECTO_VIDEO_POR_DEFECTO } from "../lib/temasMusica";
import { cogerCerrojoMusica } from "../lib/ventanaMusica";
import { useSesionSiempreViva } from "../lib/sesionViva";
import { botonesDelVideo } from "../lib/permisos";

// `comoPagina`: abierta como página propia (?musica) cambia el título de la
// pestaña; dentro de la app (el móvil, con la barra de ventanas), no.
// `botones`: lo que ve en Vídeo (botonesDelVideo, lib/permisos.js); sin
// ellos, los del anfitrión o los de nadie, según la cuenta.
export function PaginaMusica({ data, comoPagina = true, botones = botonesDelVideo({ esAnfitrion: data.esAnfitrion }) }) {
  // Como página propia suena por detrás de otras ventanas (lib/sesionViva.js).
  useSesionSiempreViva(comoPagina);
  // null mientras se comprueba; false si ya hay otra Música abierta aquí.
  const [libre, setLibre] = useState(null);
  useEffect(() => cogerCerrojoMusica(setLibre), []);
  useEffect(() => {
    if (comoPagina) document.title = "Multimedia del evento";
  }, [comoPagina]);

  if (libre === null) return <PantallaCargando />;

  // Mismo aspecto que la pantalla de "Modo pruebas" de App.jsx.
  if (!libre)
    return (
      <div
        className="min-h-screen flex items-center justify-center px-4"
        style={{ background: C.paper, color: C.ink, fontFamily: "'Inter', sans-serif" }}
      >
        <div className="max-w-md w-full p-6 rounded-lg text-center" style={{ background: C.blanco, border: `1px solid ${C.line}` }}>
          <h1 className="text-xl mb-2" style={{ fontFamily: "'Fraunces', serif", color: C.wax, fontWeight: 700 }}>
            Multimedia ya está abierta
          </h1>
          <p className="text-sm mb-4" style={{ color: C.charcoal, opacity: OP.secundario }}>
            En otra ventana de este dispositivo. Usa esa: dos a la vez sonarían a destiempo.
          </p>
          <div className="flex justify-center">
            <Boton variante="principal" onClick={() => window.close()}>
              Cerrar esta
            </Boton>
          </div>
        </div>
      </div>
    );

  return (
    <div style={{ height: "100%" }}>
      <ErrorBoundary alReiniciar={() => guardarAspecto(ASPECTO_VIDEO_POR_DEFECTO, "video")}>
        <VentanaMusicaEvento data={data} ventana={window} botones={botones} />
      </ErrorBoundary>
    </div>
  );
}
