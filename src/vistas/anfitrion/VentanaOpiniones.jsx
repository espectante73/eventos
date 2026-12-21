// «Opiniones» (él, v104), desde Día del evento: lo que han opinado los
// invitados en su tablón, SIN NOMBRES (él: «no quiero de ninguna forma poder
// ver esos nombres»). Solo cifras: cuántos han opinado de los que entraron
// al tablón, los que nunca entraron (aparte: no cuentan) y los que no tienen
// tablón (el circulito negro de la Lista: no pueden). Por pregunta, la media
// de estrellas o los Sí y los No, las de estrellas de más a menos (v131.1);
// y los comentarios, en desorden y sin hora.
//
// Con las fotos cerradas, publica en el tablón el recuadro del resultado
// (participación y opinión general): una foto de ese momento.
import { C, OP, T } from "../../theme";
import { ModalFlotante } from "../../components/VentanaFlotante";
import { Boton } from "../../components/Boton";
import { usePreguntaSeguridad } from "../../components/PreguntaSeguridad";
import { preguntasDe, resumirOpiniones, participacion, resultadoParaPublicar, ordenParaVer } from "../../lib/encuesta";
import { ResultadoEncuesta, FilaOpinion, Cifra } from "../OpinionTablon";

const estiloAyuda = { color: C.charcoal, opacity: OP.secundario };

// `opiniones`: [{ respuestas, comentario }]. `recuento`: el de la Lista
// (contarTablon: entraron, sinEntrar, sinTablon), o null mientras llega.
// `abiertas`: fotos y opiniones abiertas ahora (fotosAbiertasAhora).
export function VentanaOpiniones({ evento, persistEvento, opiniones, recuento, abiertas, onCerrar }) {
  const { preguntar, ventanaPregunta } = usePreguntaSeguridad();
  const preguntas = preguntasDe(evento);
  const { filas, comentarios } = resumirOpiniones(preguntas, opiniones);
  const p = participacion(opiniones.length, recuento?.entraron || 0);
  const publicado = Number.isInteger(evento.encuestaResultado?.participan) ? evento.encuestaResultado : null;
  const vistaPrevia = recuento ? resultadoParaPublicar(preguntas, opiniones, recuento.entraron) : null;

  const publicar = () => persistEvento({ ...evento, encuestaResultado: vistaPrevia });
  const quitar = () =>
    preguntar({
      titulo: "¿Quitar el resultado del tablón?",
      texto: "Los invitados dejarán de verlo. Puedes volver a publicarlo cuando quieras.",
      peligro: false,
      alConfirmar: () => persistEvento({ ...evento, encuestaResultado: null }),
    });

  return (
    <ModalFlotante titulo="Opiniones" ancho={420} onCerrar={onCerrar}>
      <div className="space-y-3 text-sm" style={{ color: C.charcoal }}>
        <div data-participacion>
          <p>
            Han opinado <Cifra>{p.cuantos}</Cifra> de <Cifra>{p.de}</Cifra> que entraron al tablón: <Cifra>{p.porcentaje} %</Cifra>.
          </p>
          {recuento && (
            <p style={estiloAyuda}>
              Nunca entraron al tablón: {recuento.sinEntrar}. Sin tablón (sin teléfono): {recuento.sinTablon}.
            </p>
          )}
        </div>

        <div>
          {ordenParaVer(filas).map((f) => (
            <FilaOpinion key={f.id} fila={f} />
          ))}
        </div>

        <div>
          <div className="text-xs uppercase mb-1" style={{ fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 1, color: C.gold }}>
            Comentarios ({comentarios.length})
          </div>
          {comentarios.length === 0 && <p style={estiloAyuda}>Todavía ninguno.</p>}
          <div className="space-y-1.5">
            {comentarios.map((c, i) => (
              <p key={i} data-comentario className="rounded px-3 py-2" style={{ background: C.tarjeta, border: `1px solid ${C.line}`, whiteSpace: "pre-wrap" }}>
                {c}
              </p>
            ))}
          </div>
        </div>

        <div style={{ borderTop: `1px solid ${C.line}` }} className="pt-3">
          <div className="text-xs uppercase mb-1" style={{ fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 1, color: C.gold }}>
            En el tablón
          </div>
          {publicado ? (
            <>
              <ResultadoEncuesta resultado={publicado} />
              <div className="flex justify-end zurdo:justify-start -mt-3">
                <Boton onClick={quitar}>Quitar del tablón</Boton>
              </div>
            </>
          ) : abiertas ? (
            <p style={estiloAyuda}>Al cerrar las fotos, podrás publicar aquí cuántos participaron y la opinión general.</p>
          ) : vistaPrevia ? (
            <>
              <p className="mb-2" style={{ ...estiloAyuda, fontSize: T.pequeno }}>
                Así se verá:
              </p>
              <ResultadoEncuesta resultado={vistaPrevia} />
              <div className="flex justify-end zurdo:justify-start -mt-3">
                <Boton variante="principal" onClick={publicar}>
                  Publicar en el tablón
                </Boton>
              </div>
            </>
          ) : (
            <p style={estiloAyuda}>Cargando…</p>
          )}
        </div>
      </div>
      {ventanaPregunta}
    </ModalFlotante>
  );
}
