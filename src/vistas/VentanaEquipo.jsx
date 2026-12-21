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
// acomodadores y para todos; se ve una u otra. Arriba, la franja de
// «Mostrar / Ocultar» con «Cambiar ⇄» (él, v106.1, tono A): dice las dos,
// la elegida marcada, y un toque pasa a la otra. Cuántos hay, en la
// cabecera de la tabla. En la de acomodadores, el capitán marcado. Quien es
// las dos cosas sale en las dos (norma 16).
//
// Llamar a los acomodadores (v112.7, él): con el permiso «Llamar a los
// acomodadores» (el anfitrión, siempre en su inicio), el auricular del
// Formulario al final de cada fila; un toque llama. Los teléfonos, solo
// para quien tiene el permiso: la base no se los da a nadie más.
import { Fragment, useEffect, useState } from "react";
import { ArrowLeftRight } from "lucide-react";
import { C, OP, T } from "../theme";
import { supabase } from "../supabaseClient";
import { VentanaFlotante } from "../components/VentanaFlotante";
import { Cargando } from "../components/Cargando";
import { LineaAviso } from "../components/LineaAviso";
import { Franja } from "../components/SeccionPlegable";
import { BotonLlamar } from "../components/Contacto";
import { nombreCompleto } from "../lib/formato";
import {
  ordenarEquipo,
  equipoDesdeDatos,
  leerEquipo,
  equipoSinDj,
  acomodadoresDesdeDatos,
  leerAcomodadores,
  leerTelefonosAcomodadores,
  telefonosDesdeDatos,
} from "../lib/equipoColaboradores";

export const NOTA_EQUIPO =
  "Este es el equipo al completo: todos somos compañeros con las mismas tareas, para consultarles cuando lo necesites.";

// Los anchos de las columnas, una sola vez (norma 6); con teléfonos, una
// más al final, la del auricular, del alto del de la fila del Formulario.
const COLUMNAS = "minmax(0, 1fr) 7rem";
const LADO_LLAMAR = 32;
const COLUMNAS_LLAMAR = `${COLUMNAS} 2.5rem`;

// Las dos listas: su nombre (en singular en la franja, como él lo dijo:
// «colaborador barra acomodador»; así cabe en el móvil) y cómo se dice
// cuando son varios.
const LISTAS = {
  colaboradores: { columna: "Colaborador", varios: "colaboradores" },
  acomodadores: { columna: "Acomodador", varios: "acomodadores" },
};

export function VentanaEquipo({ data, colaboradorId, puedeLlamar = false, onCerrar }) {
  const delAnfitrion = Boolean(data.esAnfitrion);
  const [delServidor, setDelServidor] = useState(null);
  const [acomodadoresServidor, setAcomodadoresServidor] = useState(null);
  const [avisoEquipo, setAvisoEquipo] = useState("");
  const [avisoAcomodadores, setAvisoAcomodadores] = useState("");
  const [telefonosServidor, setTelefonosServidor] = useState(null);
  const [avisoTelefonos, setAvisoTelefonos] = useState("");
  const [lista, setLista] = useState("colaboradores");

  useEffect(() => {
    if (delAnfitrion) return undefined;
    let vivo = true;
    const leer = async () => {
      const [{ equipo, aviso: motivo }, { acomodadores, aviso: motivoAcomodadores }, { telefonos, aviso: motivoTelefonos }] = await Promise.all([
        leerEquipo(supabase, colaboradorId),
        leerAcomodadores(supabase, colaboradorId),
        puedeLlamar ? leerTelefonosAcomodadores(supabase, colaboradorId) : { telefonos: null, aviso: "" },
      ]);
      if (!vivo) return;
      if (equipo) setDelServidor(equipo);
      if (acomodadores) setAcomodadoresServidor(acomodadores);
      if (telefonos) setTelefonosServidor(telefonos);
      setAvisoEquipo(motivo);
      setAvisoAcomodadores(motivoAcomodadores);
      setAvisoTelefonos(motivoTelefonos);
    };
    leer();
    const temporizador = setInterval(leer, 60 * 1000);
    return () => {
      vivo = false;
      clearInterval(temporizador);
    };
  }, [delAnfitrion, colaboradorId, puedeLlamar]);

  const equipo = delAnfitrion ? equipoDesdeDatos(data.colaboradores, data.invitados, colaboradorId) : delServidor;
  const colaboradores = equipo ? ordenarEquipo(equipoSinDj(equipo)) : null;
  const yoInvitadoId = (data.colaboradores || []).find((c) => c.id === colaboradorId)?.invitadoId || null;
  const acomodadoresLeidos = delAnfitrion
    ? acomodadoresDesdeDatos(data.invitados, data.evento?.rolesTrabajoResponsables, yoInvitadoId)
    : acomodadoresServidor;
  const acomodadores = acomodadoresLeidos ? ordenarEquipo(acomodadoresLeidos) : null;
  const ordenado = lista === "acomodadores" ? acomodadores : colaboradores;
  // El auricular, solo en la de acomodadores y con el permiso; nunca en la
  // fila de quien mira.
  const conLlamada = puedeLlamar && lista === "acomodadores";
  const telefonos = !conLlamada ? null : delAnfitrion ? telefonosDesdeDatos(data.invitados) : telefonosServidor;
  const columnas = conLlamada ? COLUMNAS_LLAMAR : COLUMNAS;
  const rotulos = LISTAS[lista];
  const otra = lista === "acomodadores" ? "colaboradores" : "acomodadores";
  // El aviso, el de la lista que se ve.
  const aviso = lista === "acomodadores" ? avisoAcomodadores || (conLlamada ? avisoTelefonos : "") : avisoEquipo;

  return (
    <VentanaFlotante clave="equipo" titulo="Equipo" onCerrar={onCerrar} ancho="min(420px, calc(100vw - 32px))">
      {/* Una u otra (v106.1): la franja dice las dos, la que se ve en
          fuerte, y un toque pasa a la otra. Siempre a la vista: si una
          lista no llega, se puede volver a la otra. */}
      <div className="mb-2">
        <Franja
          clara
          rotulo={Object.entries(LISTAS).map(([clave, l], i) => (
            // Sin aire entre letras ni junto a la barra: con «Cambiar», las
            // dos caben enteras en la franja de un móvil.
            <Fragment key={clave}>
              {i > 0 && <span className="mx-1">/</span>}
              <span data-lista-equipo={clave} style={{ letterSpacing: 0, ...(lista === clave ? { fontWeight: 700 } : { opacity: OP.tenue }) }}>
                {l.columna}
              </span>
            </Fragment>
          ))}
          accion={
            <>
              Cambiar
              <ArrowLeftRight size={20} strokeWidth={2.5} aria-hidden />
            </>
          }
          onClick={() => setLista(otra)}
          aria-label={`Cambiar a ${LISTAS[otra].varios}`}
          data-franja-equipo
        />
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
          <div className="rounded overflow-hidden" style={{ border: `1px solid ${C.line}`, background: C.tarjeta }}>
            <div
              className="grid uppercase"
              style={{ gridTemplateColumns: columnas, background: C.relleno, color: C.goldClaro, fontFamily: "'IBM Plex Mono', monospace", fontSize: T.pequeno, letterSpacing: 1 }}
            >
              {/* Cuántos hay, aquí (v106.1): en la franja no caben en el móvil. */}
              <div className="px-3 py-1.5" data-cuantos-equipo>
                {ordenado.length === 1 ? `1 ${rotulos.columna}` : `${ordenado.length} ${rotulos.varios}`}
              </div>
              <div className="px-3 py-1.5">Zona</div>
              {conLlamada && <div aria-hidden />}
            </div>
            {ordenado.map((p, i) => (
              <div
                key={p.id}
                data-equipo={nombreCompleto(p)}
                className="grid text-sm"
                style={{ gridTemplateColumns: columnas, background: i % 2 === 1 ? C.paperDark : C.tarjeta }}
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
                {conLlamada && (
                  <div className="flex items-center justify-center">
                    {!p.esYo && telefonos?.get(p.id) && <BotonLlamar telefono={telefonos.get(p.id)} nombre={nombreCompleto(p)} lado={LADO_LLAMAR} />}
                  </div>
                )}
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
