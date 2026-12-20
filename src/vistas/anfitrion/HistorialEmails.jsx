// «Emails enviados» (Datos de colaboradores): el registro de todo lo que ha
// salido por email, plegado. Vivía dentro de VentanaColaboradoresDatos.jsx;
// sale aquí en v110.4, con el filtro por si llegó (él: «necesito 3 colores
// y poder filtrar»).
//
// En una sola línea (norma 6): el tipo, en un desplegable (cuatro botones y
// tres cifras no caben en el móvil); a su lado, del lado del pulgar, las
// tres cifras con su color. Tocar una deja solo esos; otra vez, todos. Se
// combinan: «Invitación» + rojo = las invitaciones que no llegaron.
import { useState } from "react";
import { Mail, CircleHelp } from "lucide-react";
import { C, OP } from "../../theme";
import { SeccionPlegable } from "../../components/SeccionPlegable";
import { EncabezadoOrdenable } from "../../components/Widgets";
import { Boton } from "../../components/Boton";
import { Desplegable } from "../../components/Formulario";
import { Cargando } from "../../components/Cargando";
import { LineaAviso } from "../../components/LineaAviso";
import { MarcaEntrega, COLOR_GRUPO, ICONO_GRUPO } from "../../components/MarcaEntrega";
import { AVISO_LLAVE, GRUPOS_ENTREGA, TEXTO_GRUPO, estadoEntrega, grupoEntrega } from "../../lib/entregaEmail";

const TIPOS = [
  { clave: "todos", etiqueta: "Todos" },
  { clave: "asignados", etiqueta: "Asignados" },
  { clave: "datos", etiqueta: "Datos" },
  { clave: "invitacion", etiqueta: "Invitación" },
  { clave: "album", etiqueta: "Álbum" },
  { clave: "opinion", etiqueta: "Opinión" },
  { clave: "aniversario", etiqueta: "Aniversario" },
];
const ETIQUETA_TIPO_AVISO = Object.fromEntries(TIPOS.map((t) => [t.clave, t.etiqueta]));
const COLUMNAS = "110px 28px 80px 1fr 1fr";

// `listos`: el historial llega al abrir la ventana (v72.3). `consultaEntregas`,
// lo que dijo la base al preguntar a Resend ('llave': no deja saberlo).
// `abierta` + `onAlternar`: la ventana lleva un apartado abierto a la vez.
export function HistorialEmails({ avisosEnviados, listos, consultaEntregas, abierta, onAlternar }) {
  const [tipo, setTipo] = useState("todos");
  const [grupo, setGrupo] = useState("");
  const [orden, setOrden] = useState({ columna: "fecha", direccion: "desc" });
  const cambiarOrden = (columna) =>
    setOrden((o) => (o.columna === columna ? { columna, direccion: o.direccion === "asc" ? "desc" : "asc" } : { columna, direccion: "asc" }));

  const delTipo = avisosEnviados.filter((a) => tipo === "todos" || a.tipo === tipo);
  const grupoDe = (a) => grupoEntrega(estadoEntrega(a));
  // Las cifras, de lo que deja el tipo: así cuadran con lo que se ve.
  const cuenta = Object.fromEntries(GRUPOS_ENTREGA.map((g) => [g, delTipo.filter((a) => grupoDe(a) === g).length]));
  const ordenados = delTipo
    .filter((a) => !grupo || grupoDe(a) === grupo)
    .sort((a, b) => {
      let cmp = 0;
      if (orden.columna === "fecha") cmp = new Date(a.creadoEn) - new Date(b.creadoEn);
      else if (orden.columna === "email") cmp = (a.destinatario || "").localeCompare(b.destinatario || "");
      else if (orden.columna === "tipo") cmp = (a.tipo || "").localeCompare(b.tipo || "");
      return orden.direccion === "asc" ? cmp : -cmp;
    });

  return (
    <SeccionPlegable icono={Mail} titulo="Emails enviados" resumen={listos ? `${avisosEnviados.length} en total` : "Cargando…"} abierta={abierta} onAlternar={onAlternar}>
      {!listos ? (
        <Cargando />
      ) : (
        <>
          <div className="flex items-center gap-1.5 mb-2 zurdo:flex-row-reverse">
            <Desplegable value={tipo} aria-label="Tipo de email" onChange={(e) => setTipo(e.target.value)}>
              {TIPOS.map((t) => (
                <option key={t.clave} value={t.clave}>
                  {t.etiqueta}
                </option>
              ))}
            </Desplegable>
            {GRUPOS_ENTREGA.map((g) => {
              const puesto = grupo === g;
              const color = COLOR_GRUPO[g];
              return (
                <Boton
                  key={g}
                  tamano="pequeno"
                  icono={ICONO_GRUPO[g]}
                  titulo={puesto ? "Ver todos" : `Ver solo: ${TEXTO_GRUPO[g].toLowerCase()}`}
                  aria-pressed={puesto}
                  data-filtro-entrega={g}
                  onClick={() => setGrupo(puesto ? "" : g)}
                  style={puesto ? { background: color, color: C.blanco, borderColor: color } : { color, borderColor: color }}
                >
                  {cuenta[g]}
                </Boton>
              );
            })}
          </div>
          {consultaEntregas === "llave" && <LineaAviso className="text-xs mb-2">{AVISO_LLAVE}</LineaAviso>}
          {ordenados.length === 0 ? (
            <p className="text-sm italic" style={{ color: C.charcoal, opacity: OP.secundario }}>
              {avisosEnviados.length === 0 ? "Todavía no se ha enviado ningún aviso." : "Ninguno así todavía."}
            </p>
          ) : (
            <div style={{ maxHeight: 320, overflowY: "auto" }}>
              <div className="grid text-xs mb-1 pb-1" style={{ gridTemplateColumns: COLUMNAS, borderBottom: `1px solid ${C.line}` }}>
                <EncabezadoOrdenable columna="fecha" orden={orden} onClick={cambiarOrden}>
                  Fecha
                </EncabezadoOrdenable>
                <span title="¿Llegó? Verde: llegó; dorado: aún sin saber; rojo: no llegó (toca la marca)" className="flex" style={{ color: C.gold }}>
                  <CircleHelp size={14} aria-label="¿Llegó?" />
                </span>
                <EncabezadoOrdenable columna="tipo" orden={orden} onClick={cambiarOrden}>
                  Tipo
                </EncabezadoOrdenable>
                <EncabezadoOrdenable columna="email" orden={orden} onClick={cambiarOrden}>
                  Email
                </EncabezadoOrdenable>
                <span className="text-center" style={{ color: C.gold }}>
                  Asunto
                </span>
              </div>
              <div className="space-y-1">
                {ordenados.map((a) => (
                  <div key={a.id} className="grid items-center text-xs py-1" style={{ gridTemplateColumns: COLUMNAS, borderBottom: `1px solid ${C.line}` }}>
                    <span style={{ color: C.charcoal, opacity: OP.tenue }} className="whitespace-nowrap">
                      {new Date(a.creadoEn).toLocaleString("es-ES")}
                    </span>
                    {/* ¿Llegó? (v110): lo que dijo Resend, o si lo aceptó. */}
                    <MarcaEntrega aviso={a} />
                    <span style={{ color: C.charcoal, opacity: OP.secundario }}>{ETIQUETA_TIPO_AVISO[a.tipo] || a.tipo}</span>
                    <span style={{ color: C.charcoal, opacity: OP.secundario }} className="truncate">
                      {a.destinatario}
                    </span>
                    <span style={{ color: C.ink }} className="truncate">
                      {a.asunto}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </SeccionPlegable>
  );
}
