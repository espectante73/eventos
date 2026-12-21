// Configuración → Modo local (local/LEEME.md): para un evento en un sitio sin
// Internet, la lista la lleva un Mac de allí. Aquí se crea su llave, se ve
// quién manda (la nube o el Mac), se abre la nube si el Mac se rompe y se
// decide lo que cambió en los dos sitios. Preparar, activar y terminar se
// hacen en el Mac: es el que tiene que tener los datos.
//
// En la web que sirve el propio Mac, esta ventana solo lleva a su panel.
import { useCallback, useEffect, useState } from "react";
import { Check, Copy, KeyRound } from "lucide-react";
import { C, OP, R } from "../../theme";
import { VentanaFlotante } from "../../components/VentanaFlotante";
import { SeccionPlegable } from "../../components/SeccionPlegable";
import { Boton, EnlaceTexto } from "../../components/Boton";
import { LineaAviso } from "../../components/LineaAviso";
import { usePreguntaSeguridad } from "../../components/PreguntaSeguridad";
import { EN_EL_MAC, llaveParaElMac, nombreCampo, situacion, valorLegible } from "../../lib/modoLocal";
import { realmDe } from "../../lib/realm";

const texto = { color: C.charcoal, opacity: OP.secundario };

// Uno que cambió en los dos sitios: qué había, qué dice cada uno, y elegir.
function Choque({ choque, decidir, ocupado }) {
  return (
    <li className="py-2 space-y-2" style={{ borderTop: `1px solid ${C.line}` }}>
      <p style={{ color: C.ink, fontWeight: 600 }}>{choque.nombre}</p>
      <table className="w-full text-xs">
        <thead>
          <tr style={texto}>
            <th className="text-left font-normal">Dato</th>
            <th className="text-left font-normal">Antes</th>
            <th className="text-left font-normal">En el Mac</th>
            <th className="text-left font-normal">En la nube</th>
          </tr>
        </thead>
        <tbody>
          {choque.campos.map((c) => (
            <tr key={c.campo} style={{ color: C.ink }}>
              <td className="pr-2">{nombreCampo(c.campo)}</td>
              <td className="pr-2 whitespace-nowrap">{valorLegible(c.inicial)}</td>
              <td className="pr-2 whitespace-nowrap font-semibold">{valorLegible(c.mac)}</td>
              <td className="whitespace-nowrap font-semibold">{choque.esta ? valorLegible(c.nube) : "borrado"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex justify-end zurdo:justify-start gap-2">
        {choque.esta && (
          <Boton variante="secundario" tamano="pequeno" disabled={ocupado} onClick={() => decidir(choque, "mac")}>
            Vale el Mac
          </Boton>
        )}
        <Boton variante="secundario" tamano="pequeno" disabled={ocupado} onClick={() => decidir(choque, "nube")}>
          Vale la nube
        </Boton>
      </div>
    </li>
  );
}

export function VentanaConfigModoLocal({ data, onCerrar, enElMac = EN_EL_MAC }) {
  const { leerModoLocal, crearLlaveModoLocal, abrirModoLocal, decidirModoLocal } = data;
  const { preguntar, ventanaPregunta } = usePreguntaSeguridad();
  // undefined: leyendo.
  const [visto, setVisto] = useState(undefined);
  const [llave, setLlave] = useState("");
  const [copiada, setCopiada] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState("");

  const leer = useCallback(async () => {
    const r = await leerModoLocal();
    if (r.error) setAviso(`No se pudo leer: ${r.error}`);
    setVisto(r.error ? null : r);
  }, [leerModoLocal]);
  useEffect(() => {
    if (!enElMac) leer();
  }, [enElMac, leer]);

  const hacer = async (accion) => {
    setAviso("");
    setOcupado(true);
    const r = await accion();
    setOcupado(false);
    if (r.error) setAviso(r.error);
    await leer();
    return r;
  };

  const crear = () =>
    hacer(async () => {
      const r = await crearLlaveModoLocal();
      if (r.error) return { error: `No se pudo crear la llave: ${r.error}` };
      setLlave(llaveParaElMac({ url: import.meta.env.VITE_SUPABASE_URL, anon: import.meta.env.VITE_SUPABASE_ANON_KEY, llave: r.llave }));
      setCopiada(false);
      return r;
    });
  const pedirLlave = () =>
    visto?.estado
      ? preguntar({
          titulo: "¿Crear una llave nueva?",
          texto: "La de antes dejará de valer: habrá que pegar esta en el Mac.",
          rotulo: "Sí",
          peligro: false,
          alConfirmar: crear,
        })
      : crear();

  // Dentro del clic y con su ventana (CLAUDE.md 2.2).
  const copiar = (e) => {
    const { win } = realmDe(e.currentTarget);
    win.navigator.clipboard.writeText(llave).then(
      () => setCopiada(true),
      () => setAviso("No se pudo copiar: selecciona la llave y cópiala a mano.")
    );
  };

  const emergencia = () =>
    preguntar({
      titulo: "¿Abrir la nube sin el Mac?",
      texto: "Solo si el Mac se ha roto o no está. La lista vuelve a cambiarse aquí, como siempre. Lo que el Mac tenga sin subir no se pierde: si vuelve a funcionar, lo sube, y lo que choque se te pregunta.",
      rotulo: "Sí",
      alConfirmar: () => hacer(abrirModoLocal),
    });

  const decidir = (choque, vale) =>
    hacer(async () => {
      const r = await decidirModoLocal(choque, vale);
      if (r.cambiado) return { error: "Ha cambiado mientras lo mirabas: compruébalo otra vez." };
      return r;
    });

  if (enElMac) {
    return (
      <VentanaFlotante clave="configModoLocal" titulo="Modo local" onCerrar={onCerrar} ancho="min(400px, calc(100vw - 48px))">
        <p className="text-sm" style={texto}>
          Estás en la aplicación del Mac del evento. Activar, subir y terminar se hace en su panel.
        </p>
        <div className="flex justify-end zurdo:justify-start">
          <EnlaceTexto href="/local/panel" className="py-2">
            Abrir el panel del Mac
          </EnlaceTexto>
        </div>
      </VentanaFlotante>
    );
  }

  const ahora = situacion(visto?.estado);
  const choques = visto?.conflictos || [];
  return (
    <VentanaFlotante clave="configModoLocal" titulo="Modo local" onCerrar={onCerrar} ancho="min(440px, calc(100vw - 48px))">
      <div className="space-y-3 text-sm">
        {visto === undefined && <p style={texto}>Leyendo…</p>}
        {visto && (
          <>
            <div className="p-3" style={{ background: ahora.manda === "mac" ? C.avisoFondo : C.infoFondo, borderRadius: R.caja }}>
              <p style={{ color: ahora.manda === "mac" ? C.peligro : C.ink, fontWeight: 700 }}>{ahora.titulo}</p>
              <p style={texto}>{ahora.texto}</p>
            </div>

            {choques.length > 0 && (
              <div>
                <LineaAviso className="text-sm">
                  {choques.length === 1 ? "Cambió en los dos sitios: elige cuál vale." : `${choques.length} cambiaron en los dos sitios: elige cuál vale.`}
                </LineaAviso>
                <ul>
                  {choques.map((c) => (
                    <Choque key={`${c.tabla}-${c.fila}`} choque={c} decidir={decidir} ocupado={ocupado} />
                  ))}
                </ul>
              </div>
            )}

            {llave ? (
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="flex-1 min-w-0 truncate px-2 py-1.5 text-xs" style={{ fontFamily: "'IBM Plex Mono', monospace", border: `1px solid ${C.line}`, borderRadius: R.caja, background: C.tarjeta }}>
                    {llave}
                  </span>
                  <Boton variante="principal" tamano="pequeno" icono={copiada ? Check : Copy} onClick={copiar}>
                    {copiada ? "Copiada" : "Copiar"}
                  </Boton>
                </div>
                <p style={texto}>Pégala en el panel del Mac. Solo se ve ahora y deja leer la lista: no la mandes a nadie.</p>
              </div>
            ) : (
              <div className="flex justify-end zurdo:justify-start">
                {/* Con una en marcha, sin destacar: cambiarla obliga a volver al Mac. */}
                <Boton variante={visto.estado && !visto.estado.terminadoEn ? "secundario" : "principal"} icono={KeyRound} disabled={ocupado} onClick={pedirLlave}>
                  {visto.estado ? "Crear otra llave" : "Crear la llave del Mac"}
                </Boton>
              </div>
            )}

            {visto.estado?.activo && (
              <SeccionPlegable titulo="Si el Mac se rompe" sencilla>
                <p style={texto}>La nube vuelve a abrirse y se sigue desde aquí, con Internet.</p>
                <div className="flex justify-end zurdo:justify-start pt-2">
                  <Boton variante="peligro" disabled={ocupado} onClick={emergencia}>
                    Abrir la nube sin el Mac
                  </Boton>
                </div>
              </SeccionPlegable>
            )}
          </>
        )}
        {aviso && <LineaAviso className="text-sm">{aviso}</LineaAviso>}
      </div>
      {ventanaPregunta}
    </VentanaFlotante>
  );
}
