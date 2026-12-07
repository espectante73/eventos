// Multimedia → Vídeo (v58): el mando de la pantalla de la tele. Tres
// botones (Logo, Fotos 1, Fotos 2) y, en el ordenador, cargar los tres
// vídeos y abrir la pantalla (PaginaPantalla.jsx). Mismo lenguaje que el
// mando de la música, ya aprobado: recibe sus materiales (paleta, tecla,
// tarjeta y medidas) de VentanaMusicaEvento en vez de copiarlos.
//
// Varias pantallas (v113, lib/pantallas.js): las cuenta, dice lo que le
// falta a cada una y elige cuál suena («Sonido del vídeo»: por defecto,
// ninguna). Al poner un vídeo, todas arrancan a la vez.
import { useEffect, useState } from "react";
import { Monitor, MonitorOff, Upload } from "lucide-react";
import { useMandoMusica, CANAL_VIDEO } from "../../lib/useMandoMusica";
import { guardarVideo, leerTodosLosVideos } from "../../lib/almacenPistas";
import { VIDEOS, abrirVentanaPantalla } from "../../lib/ventanaMusica";
import { apuntarEstado, vigentes, resumenPantallas, textoFalta, textoPantallas, horaDeArranque } from "../../lib/pantallas";

const REPASO_PANTALLAS = 3000; // cada cuánto se olvidan las que se cerraron

export function PanelVideo({ P, tecla, tarjeta, M, SUAVE, esTactil, preguntar }) {
  // Lo último que ha contado cada pantalla, por aparato.
  const [pantallas, setPantallas] = useState({});
  const { hayPantalla: hayPresente, enviarOrden } = useMandoMusica({
    canal: CANAL_VIDEO,
    rol: "mando",
    onEstado: (e) => e && setPantallas((p) => apuntarEstado(p, e)),
  });
  useEffect(() => {
    const repaso = setInterval(() => setPantallas((p) => vigentes(p)), REPASO_PANTALLAS);
    return () => clearInterval(repaso);
  }, []);
  const r = resumenPantallas(pantallas, VIDEOS);
  const hayPantalla = hayPresente || r.cuantas > 0;
  // Recién conectado, el mando no sabe nada: se lo pide a la pantalla.
  useEffect(() => {
    if (hayPantalla) enviarOrden("pedirEstado");
  }, [hayPantalla, enviarOrden]);

  // Los vídeos guardados en ESTE ordenador (solo sus nombres).
  const [guardados, setGuardados] = useState({});
  const leerGuardados = () =>
    leerTodosLosVideos()
      .then((t) => setGuardados(Object.fromEntries(Object.entries(t).map(([c, v]) => [c, v.nombre]))))
      .catch(() => setGuardados({}));
  useEffect(() => {
    if (!esTactil) leerGuardados();
  }, [esTactil]);

  const aviso = (titulo, texto) => preguntar({ titulo, texto, soloAviso: true });

  const poner = (clave, titulo) => {
    if (!hayPantalla) {
      aviso("La pantalla no está abierta", "Ábrela en el ordenador de la tele: Multimedia → Vídeo → «Abrir la pantalla».");
      return;
    }
    // Si falta solo en alguna, se pone en las demás (el aviso sigue arriba).
    if (r.faltaEnTodas(clave)) {
      aviso(`Falta «${titulo}»`, "Cárgalo en Multimedia → Vídeo, en el ordenador de cada pantalla.");
      return;
    }
    enviarOrden("poner", clave, { a: horaDeArranque() });
  };

  // El sonido, en una sola pantalla o en ninguna (`numero` null).
  const elegirSonido = ({ numero, puedeSonar }) => {
    if (!puedeSonar) {
      aviso(`La pantalla ${numero} aún no puede sonar`, "El navegador no deja sonar nada sin un toque: toca esa pantalla una vez (por ejemplo, «Pantalla completa») y vuelve a elegirla.");
      return;
    }
    enviarOrden("sonido", numero);
  };
  const avisos = [
    ...r.repetidos.map((n) => `Dos pantallas son la ${n}: cambia el número en una de ellas.`),
    ...r.faltas.map(textoFalta),
  ];
  const etiqueta = { fontSize: M.etiqueta, letterSpacing: "0.12em", textTransform: "uppercase", color: P.tenue, fontWeight: 600 };

  const cargar = async (clave, archivo) => {
    if (!archivo) return;
    try {
      await guardarVideo(clave, archivo);
      await leerGuardados();
      // La pantalla de este mismo ordenador lo lee al momento.
      enviarOrden("recargar");
    } catch (error) {
      preguntar({ titulo: "No se pudo guardar el vídeo", texto: "Puede que el navegador no tenga sitio para un archivo tan grande.", detalle: error?.message, soloAviso: true });
    }
  };

  return (
    <div className="flex flex-col gap-3" style={{ maxWidth: M.ancho, margin: "0 auto" }}>
      <div className="flex items-center gap-2 px-4 py-3" style={{ ...tarjeta, color: hayPantalla ? P.texto : P.tenue, fontSize: M.texto }}>
        {hayPantalla ? <Monitor size={18} /> : <MonitorOff size={18} />}
        <span data-resumen-pantallas>
          {hayPantalla
            ? `En pantalla: ${VIDEOS.find((v) => v.clave === r.poniendo)?.titulo || "nada todavía"}${r.cuantas > 0 ? ` · ${textoPantallas(r.cuantas)}` : ""}`
            : "La pantalla no está abierta"}
        </span>
      </div>
      {avisos.length > 0 && (
        <div data-avisos-pantallas className="flex flex-col gap-1 px-4 py-2" style={{ ...tarjeta, color: P.oro, fontSize: M.texto }}>
          {avisos.map((a) => (
            <span key={a}>{a}</span>
          ))}
        </div>
      )}

      <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
        {VIDEOS.map(({ clave, titulo }) => {
          const enPantalla = r.poniendo === clave;
          const falta = r.faltaEnTodas(clave);
          return (
            <button
              key={clave}
              onClick={() => poner(clave, titulo)}
              className="relative flex flex-col items-center justify-center gap-1 p-2"
              style={{
                minHeight: M.bloque + 14,
                borderRadius: 14,
                transition: SUAVE,
                ...tecla(enPantalla),
                opacity: falta ? 0.45 : 1,
              }}
              aria-pressed={enPantalla}
            >
              <span style={{ fontSize: M.nombre, fontWeight: 600, color: enPantalla ? P.texto : P.tenue }}>{titulo}</span>
              {enPantalla && <span className="rounded-full" style={{ width: 8, height: 8, background: P.oro }} />}
            </button>
          );
        })}
      </div>

      {/* El sonido (v113, él: «que haya que elegirla expresamente»): por
          defecto, ninguna. Apagada, la que aún no ha tenido su toque. */}
      {r.cuantas > 0 && (
        <div className="flex flex-col gap-2 px-4 py-3" style={tarjeta}>
          <span style={etiqueta}>Sonido del vídeo</span>
          <div className="flex flex-wrap gap-2">
            {[{ numero: null, puedeSonar: true }, ...r.numeradas].map((p) => {
              const activa = p.numero == null ? r.suena.length === 0 : r.suena.includes(p.numero);
              return (
                <button
                  key={p.numero ?? "ninguna"}
                  data-sonido-pantalla={p.numero ?? "ninguna"}
                  onClick={() => elegirSonido(p)}
                  aria-pressed={activa}
                  className="flex items-center justify-center gap-2"
                  style={{
                    minHeight: 44,
                    minWidth: 56,
                    padding: "0 14px",
                    borderRadius: 12,
                    transition: SUAVE,
                    ...tecla(activa),
                    color: activa ? P.texto : P.tenue,
                    fontWeight: 600,
                    fontSize: M.texto,
                    opacity: p.puedeSonar ? 1 : 0.45,
                  }}
                >
                  {p.numero == null ? "Ninguna" : p.numero}
                  {activa && <span className="rounded-full" style={{ width: 8, height: 8, background: P.oro }} />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {!esTactil && (
        <div className="flex flex-col gap-2 px-4 py-3" style={tarjeta}>
          <span style={etiqueta}>Vídeos de este ordenador</span>
          {VIDEOS.map(({ clave, titulo }) => (
            <label key={clave} className="flex items-center gap-3" style={{ fontSize: M.texto, color: P.texto, cursor: "pointer" }}>
              <span style={{ width: 70, flexShrink: 0, fontWeight: 600 }}>{titulo}</span>
              <span className="truncate flex-1" style={{ color: guardados[clave] ? P.texto : P.tenue }}>
                {guardados[clave] || "Sin cargar"}
              </span>
              <span className="flex items-center gap-1 px-3 py-1.5" style={{ borderRadius: 10, ...tecla(false), color: P.texto }}>
                <Upload size={14} /> Elegir
              </span>
              <input type="file" accept="video/*" className="hidden" onChange={(e) => cargar(clave, e.target.files?.[0])} />
            </label>
          ))}
          <button
            onClick={() => {
              if (!abrirVentanaPantalla()) aviso("El navegador no deja abrir la pantalla", "Permite las ventanas emergentes para esta web y vuelve a pulsar.");
            }}
            className="flex items-center justify-center gap-2 mt-1"
            style={{ minHeight: 44, borderRadius: 12, ...tecla(true), color: P.texto, fontWeight: 600, fontSize: M.texto }}
          >
            <Monitor size={16} /> Abrir la pantalla
          </button>
        </div>
      )}
    </div>
  );
}
