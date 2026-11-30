// La ventana «Equipo» del colaborador (él, v73.1): quiénes son todos los
// colaboradores, para saber a quién consultar. Una fila por persona
// («Apellido, Nombre» y su zona, norma 6), como en la Lista de invitados,
// y la suya marcada «(tú)». Es dinámica: el colaborador la pide al servidor
// al abrirla y cada minuto mientras está abierta (quien deja de ser
// colaborador desaparece; quien entra, aparece). El anfitrión, viendo el
// panel de un colaborador, la saca de sus propios datos.
//
// Dos listas (él, v106: «que esa tabla la pueda filtrar por colaborador o
// por acomodador y que se muestre una cosa u otra»), para el capitán de
// acomodadores y para todos: arriba, «Colaboradores» y «Acomodadores», dos
// botones iguales; se ve una u otra. En la de acomodadores, el capitán
// marcado. Quien es las dos cosas sale en las dos (norma 16).
import { useEffect, useState } from "react";
import { C, OP, T, DEDO } from "../theme";
import { supabase } from "../supabaseClient";
import { VentanaFlotante } from "../components/VentanaFlotante";
import { Cargando } from "../components/Cargando";
import { LineaAviso } from "../components/LineaAviso";
import { Boton } from "../components/Boton";
import { nombreCompleto } from "../lib/formato";
import { ordenarEquipo, equipoDesdeDatos, leerEquipo, equipoSinDj, acomodadoresDesdeDatos, leerAcomodadores } from "../lib/equipoColaboradores";

export const NOTA_EQUIPO =
  "Este es el equipo al completo: todos somos compañeros con las mismas tareas, para consultarles cuando lo necesites.";

// Los anchos de las dos columnas, una sola vez (norma 6).
const COLUMNAS = "minmax(0, 1fr) 7rem";

// Las dos listas: su rótulo de botón, el de la columna y cómo se dice.
const LISTAS = {
  colaboradores: { boton: "Colaboradores", columna: "Colaborador", varios: "colaboradores" },
  acomodadores: { boton: "Acomodadores", columna: "Acomodador", varios: "acomodadores" },
};

export function VentanaEquipo({ data, colaboradorId, onCerrar }) {
  const delAnfitrion = Boolean(data.esAnfitrion);
  const [delServidor, setDelServidor] = useState(null);
  const [acomodadoresServidor, setAcomodadoresServidor] = useState(null);
  const [avisoEquipo, setAvisoEquipo] = useState("");
  const [avisoAcomodadores, setAvisoAcomodadores] = useState("");
  const [lista, setLista] = useState("colaboradores");

  useEffect(() => {
    if (delAnfitrion) return undefined;
    let vivo = true;
    const leer = async () => {
      const [{ equipo, aviso: motivo }, { acomodadores, aviso: motivoAcomodadores }] = await Promise.all([
        leerEquipo(supabase, colaboradorId),
        leerAcomodadores(supabase, colaboradorId),
      ]);
      if (!vivo) return;
      if (equipo) setDelServidor(equipo);
      if (acomodadores) setAcomodadoresServidor(acomodadores);
      setAvisoEquipo(motivo);
      setAvisoAcomodadores(motivoAcomodadores);
    };
    leer();
    const temporizador = setInterval(leer, 60 * 1000);
    return () => {
      vivo = false;
      clearInterval(temporizador);
    };
  }, [delAnfitrion, colaboradorId]);

  const equipo = delAnfitrion ? equipoDesdeDatos(data.colaboradores, data.invitados, colaboradorId) : delServidor;
  const colaboradores = equipo ? ordenarEquipo(equipoSinDj(equipo)) : null;
  const yoInvitadoId = (data.colaboradores || []).find((c) => c.id === colaboradorId)?.invitadoId || null;
  const acomodadoresLeidos = delAnfitrion
    ? acomodadoresDesdeDatos(data.invitados, data.evento?.rolesTrabajoResponsables, yoInvitadoId)
    : acomodadoresServidor;
  const acomodadores = acomodadoresLeidos ? ordenarEquipo(acomodadoresLeidos) : null;
  const ordenado = lista === "acomodadores" ? acomodadores : colaboradores;
  const rotulos = LISTAS[lista];
  const cuantos = { colaboradores: colaboradores?.length, acomodadores: acomodadores?.length };
  // El aviso, el de la lista que se ve.
  const aviso = lista === "acomodadores" ? avisoAcomodadores : avisoEquipo;

  return (
    <VentanaFlotante clave="equipo" titulo="Equipo" onCerrar={onCerrar} ancho="min(420px, calc(100vw - 48px))">
      {/* Una u otra (v106): dos botones iguales, del mismo ancho, con su
          cuenta; el de la lista que se ve, marcado. Siempre a la vista: si
          una lista no llega, se puede volver a la otra. */}
      <div className="flex gap-2 mb-2" role="group" aria-label="Qué lista ver" data-listas-equipo>
        {Object.entries(LISTAS).map(([clave, l]) => (
          <Boton
            key={clave}
            variante={lista === clave ? "principal" : "secundario"}
            aria-pressed={lista === clave}
            onClick={() => setLista(clave)}
            className="flex-1"
            style={{ minHeight: DEDO }}
          >
            {l.boton}
            {Number.isInteger(cuantos[clave]) ? ` · ${cuantos[clave]}` : ""}
          </Boton>
        ))}
      </div>
      {aviso && <LineaAviso className="text-xs mb-2">{aviso}</LineaAviso>}
      {!ordenado ? (
        !aviso && <Cargando />
      ) : (
        <>
          {ordenado.length === 0 && (
            <p className="text-sm mb-2" style={{ color: C.charcoal, opacity: OP.secundario }}>
              Todavía no hay {rotulos.varios}.
            </p>
          )}
          <div className="rounded overflow-hidden" style={{ border: `1px solid ${C.line}`, background: C.blanco }}>
            <div
              className="grid uppercase"
              style={{ gridTemplateColumns: COLUMNAS, background: C.ink, color: C.goldClaro, fontFamily: "'IBM Plex Mono', monospace", fontSize: T.pequeno, letterSpacing: 1 }}
            >
              <div className="px-3 py-1.5">{rotulos.columna}</div>
              <div className="px-3 py-1.5">Zona</div>
            </div>
            {ordenado.map((p, i) => (
              <div
                key={p.id}
                data-equipo={nombreCompleto(p)}
                className="grid text-sm"
                style={{ gridTemplateColumns: COLUMNAS, background: i % 2 === 1 ? C.paperDark : C.blanco }}
              >
                <div className="px-3 py-2 truncate" style={{ color: C.ink, fontWeight: 600 }}>
                  {nombreCompleto(p)}
                  {p.esYo && <span style={{ fontWeight: 400, opacity: OP.secundario }}> (tú)</span>}
                  {lista === "acomodadores" && p.esCapitan && (
                    <span data-capitan style={{ fontWeight: 400, color: C.gold }}>
                      {" "}
                      (capitán)
                    </span>
                  )}
                </div>
                <div className="px-3 py-2 truncate" style={{ color: C.charcoal, borderLeft: `1px solid ${C.paper}` }}>
                  {p.zona || "—"}
                </div>
              </div>
            ))}
          </div>
          {/* Su frase, tal cual (él, v73.2), al pie y en pequeño como las
              demás notas. Es de los colaboradores. */}
          {lista === "colaboradores" && (
            <p className="text-xs mt-3" style={{ color: C.charcoal, opacity: OP.secundario }}>
              {NOTA_EQUIPO}
            </p>
          )}
        </>
      )}
    </VentanaFlotante>
  );
}
