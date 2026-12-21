// «Tu opinión del evento» en el tablón (él, v104): sale con las fotos de la
// fiesta, abiertas desde Día del evento y hasta su fecha de cierre. Es
// ANÓNIMA: la base guarda cada opinión sin su autor (lib/encuesta.js).
//
// La tarjeta abre una ventana a pantalla entera (él: «que ocupe toda la
// pantalla del móvil, con su X para cerrar y su botón para guardar»).
// Arriba, el programa (v108): los pasos del Cronograma como una línea de
// tiempo; tocar uno abre sus estrellas (uno abierto cada vez, norma 5).
// Luego «Y además»: el resto de preguntas, con estrellas (de 1 a 5) o con
// Sí / No, y un comentario de 500 caracteres como mucho. Acaba en «Guardar» y «Cancelar» (norma 5); con
// cambios sin guardar, cerrar pregunta antes (norma 9). Para guardar, solo
// «El evento en general» es obligatoria.
//
// El recuadro del resultado (ResultadoEncuesta) es el que él publica al
// cerrar: participación y opinión general. Una sola pieza para el tablón y
// para la vista previa de Día del evento (norma 7).
import { useState } from "react";
import { MessageSquareHeart, Star, EyeOff, ChevronDown } from "lucide-react";
import { C, OP, T, R, DEDO, inputStyle } from "../theme";
import { ModalFlotante } from "../components/VentanaFlotante";
import { Boton } from "../components/Boton";
import { ElegirSiNo } from "../components/Formulario";
import { LineaAviso } from "../components/LineaAviso";
import { usePreguntaSeguridad } from "../components/PreguntaSeguridad";
import { PREGUNTA_DESCARTAR } from "../lib/cambiosSinGuardar";
import { MAX_COMENTARIO, ID_GENERAL, limpiarRespuestas, valorValido, mediaTexto, esPaso } from "../lib/encuesta";

const estiloAyuda = { color: C.charcoal, opacity: OP.secundario };
export const FRASE_ANONIMA = "Es anónima: nadie, tampoco el anfitrión, sabe quién la escribe.";

// Arriba de la ventana, en rojo y quieta al desplazarse (v107.3, él: «un
// banner rojo que no se mueva al hacer scroll que … destaque que su opinión
// es anónima: ni tu colaborador, ni tu anfitrión, ni nadie de tu familia o
// amigos podrá ver las respuestas de ningún invitado»; «no cabrá en una
// línea, pero en dos sí»). El rojo y el aire, los del aviso del tablón
// (AvisoNoCompartir, VistaTablon.jsx).
export const AVISO_ANONIMA = "ni tu colaborador, ni el anfitrión, ni familia o amigos verán tus respuestas.";
export function AvisoAnonima() {
  return (
    <div data-aviso-anonima className="flex items-start gap-2 px-3 py-2.5 text-sm" style={{ background: C.peligro, color: C.blanco, lineHeight: 1.4 }}>
      <EyeOff size={17} style={{ flexShrink: 0, marginTop: 1 }} aria-hidden />
      <p>
        <b style={{ letterSpacing: "0.01em" }}>ES ANÓNIMA:</b> {AVISO_ANONIMA}
      </p>
    </div>
  );
}

// Cinco estrellas para tocar, en una sola pieza (como ElegirSiNo). Tocar la
// que ya está elegida la quita (queda «sin valorar»: no cuenta en la media).
// Cada una, del alto del dedo (DEDO) y de su ancho menos una cuarta parte:
// las cinco caben junto a la pregunta en un móvil.
const ANCHO_ESTRELLA = DEDO * 0.75;
export function EstrellasOpinion({ valor, onCambiar, etiqueta }) {
  return (
    <div role="radiogroup" aria-label={etiqueta} className="flex items-center flex-shrink-0">
      {[1, 2, 3, 4, 5].map((n) => {
        const llena = Number.isInteger(valor) && n <= valor;
        return (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={valor === n}
            aria-label={`${n} ${n === 1 ? "estrella" : "estrellas"}`}
            onClick={() => onCambiar(valor === n ? null : n)}
            className="flex items-center justify-center"
            style={{ width: ANCHO_ESTRELLA, height: DEDO }}
          >
            <Star size={ANCHO_ESTRELLA * 0.8} fill={llena ? C.gold : "none"} style={{ color: C.gold }} aria-hidden />
          </button>
        );
      })}
    </div>
  );
}

// Los rótulos de los dos grupos («El programa», «Y además»).
const estiloRotulo = { color: C.gold, fontFamily: "'IBM Plex Mono', monospace", letterSpacing: "0.08em" };

// Las estrellas ya puestas, en pequeño, en la fila del paso cerrado.
function EstrellasPuestas({ valor }) {
  return (
    <span className="flex items-center gap-0.5 flex-shrink-0" aria-label={`${valor} de 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={13} fill={n <= valor ? C.gold : "none"} style={{ color: C.gold }} aria-hidden />
      ))}
    </span>
  );
}

// El programa (v108, boceto aprobado por él): cada paso, su número en un
// círculo oscuro con aro dorado, unidos por una línea dorada; el nombre en
// Fraunces; a la derecha, sus estrellas o «Puntuar».
const CIRCULO = 30;
function ProgramaOpinion({ pasos, respuestas, onResponder }) {
  const [abierto, setAbierto] = useState(null);
  return (
    <div data-programa-opinion>
      <p className="uppercase text-xs mb-2" style={estiloRotulo}>
        El programa · toca cada paso
      </p>
      {pasos.map((p, i) => {
        const valor = respuestas[p.id];
        const esAbierto = abierto === p.id;
        return (
          <div key={p.id} data-pregunta={p.id} className="relative">
            {i < pasos.length - 1 && (
              <span
                aria-hidden
                className="absolute"
                style={{ left: CIRCULO / 2 - 1, top: DEDO / 2 + CIRCULO / 2, bottom: CIRCULO / 2 - DEDO / 2, width: 2, background: C.gold, opacity: OP.secundario }}
              />
            )}
            <button
              type="button"
              aria-expanded={esAbierto}
              onClick={() => setAbierto(esAbierto ? null : p.id)}
              className="w-full flex items-center gap-3 text-left relative"
              style={{ minHeight: DEDO }}
            >
              <span
                className="flex items-center justify-center flex-shrink-0"
                style={{ width: CIRCULO, height: CIRCULO, borderRadius: R.redondo, background: C.relleno, color: C.letraClara, border: `2px solid ${C.gold}`, fontFamily: "'Fraunces', serif", fontWeight: 600, fontSize: T.normal }}
              >
                {i + 1}
              </span>
              <span className="flex-1 min-w-0" style={{ fontFamily: "'Fraunces', serif", fontSize: T.destacado, color: C.ink, fontWeight: esAbierto ? 600 : 500 }}>
                {p.texto}
              </span>
              {valorValido(p, valor) ? (
                <EstrellasPuestas valor={valor} />
              ) : (
                !esAbierto && <span style={{ fontSize: T.pequeno, color: C.gold }}>Puntuar</span>
              )}
              <ChevronDown size={16} aria-hidden style={{ color: C.gold, flexShrink: 0, transform: esAbierto ? "rotate(180deg)" : "none" }} />
            </button>
            {esAbierto && (
              <div className="flex justify-center pb-1" style={{ paddingLeft: CIRCULO + 12 }}>
                <EstrellasOpinion valor={valor} onCambiar={(v) => onResponder(p.id, v)} etiqueta={p.texto} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// La tarjeta del tablón. `estado`: lo que da tablon_mi_opinion ({ yaOpino,
// mia }). Desde otro móvil no se cambia: la base no sabe de quién es cada una.
export function TarjetaOpinion({ estado, onAbrir }) {
  const mia = Boolean(estado.mia);
  const desdeOtro = estado.yaOpino && !mia;
  return (
    <div className="rounded-lg px-5 py-4 mb-6 flex items-start gap-3" data-tarjeta-opinion style={{ background: C.tarjeta, border: `1px solid ${C.line}`, color: C.ink }}>
      <MessageSquareHeart size={28} className="mt-1" style={{ flexShrink: 0, color: C.gold }} aria-hidden />
      <div className="min-w-0 flex-1">
        <div className="text-xs uppercase" style={{ fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 1 }}>
          Tu opinión del evento
        </div>
        <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: T.destacado }}>
          {mia || desdeOtro ? "Gracias por tu opinión" : "¿Qué te ha parecido?"}
        </div>
        <p className="text-sm mt-1" style={estiloAyuda}>
          {desdeOtro ? "Ya se envió desde otro móvil." : mia ? "Puedes cambiarla mientras siga abierta." : FRASE_ANONIMA}
        </p>
        {!desdeOtro && (
          <div className="flex justify-end zurdo:justify-start mt-2">
            <Boton variante={mia ? "secundario" : "principal"} onClick={onAbrir} style={{ minHeight: DEDO }}>
              {mia ? "Cambiar" : "Opinar"}
            </Boton>
          </div>
        )}
      </div>
    </div>
  );
}

// La ventana, a pantalla entera. `onGuardar({ respuestas, comentario })`
// devuelve { aviso }: vacío si se guardó.
// `notaInicial` (v124): la estrella que tocó en el email de opinión y fotos,
// ya puesta en «El evento en general» (también sobre la que tenía: es lo que
// acaba de decir). Hasta «Guardar», no cuenta.
export function VentanaOpinion({ preguntas, mia, notaInicial = null, onGuardar, onCerrar }) {
  const conNota = (r) => (notaInicial && preguntas.some((p) => p.id === ID_GENERAL) ? { ...r, [ID_GENERAL]: notaInicial } : r);
  const [respuestas, setRespuestas] = useState(() => conNota(limpiarRespuestas(preguntas, mia?.respuestas)));
  const [comentario, setComentario] = useState(() => String(mia?.comentario || ""));
  const [cambiada, setCambiada] = useState(() => Boolean(notaInicial) && limpiarRespuestas(preguntas, mia?.respuestas)?.[ID_GENERAL] !== notaInicial);
  const [guardando, setGuardando] = useState(false);
  const [aviso, setAviso] = useState("");
  const { preguntar, ventanaPregunta } = usePreguntaSeguridad();
  const pasos = preguntas.filter(esPaso);
  const resto = preguntas.filter((p) => !esPaso(p));

  const responder = (id, v) => {
    setCambiada(true);
    setAviso("");
    setRespuestas((r) => {
      const nuevas = { ...r };
      if (v === null || v === undefined) delete nuevas[id];
      else nuevas[id] = v;
      return nuevas;
    });
  };
  const cerrar = () => (cambiada ? preguntar({ ...PREGUNTA_DESCARTAR, alConfirmar: onCerrar }) : onCerrar());
  const guardar = async () => {
    const general = preguntas.find((p) => p.id === ID_GENERAL);
    if (general && !valorValido(general, respuestas[ID_GENERAL])) {
      setAviso(`Falta «${general.texto}»: es la única obligatoria.`);
      return;
    }
    setGuardando(true);
    const { aviso: motivo } = await onGuardar({ respuestas: limpiarRespuestas(preguntas, respuestas), comentario: comentario.trim() });
    setGuardando(false);
    if (motivo) setAviso(motivo);
    else onCerrar();
  };

  return (
    <ModalFlotante
      titulo="Tu opinión del evento"
      pantallaEntera
      fijoArriba={<AvisoAnonima />}
      onCerrar={cerrar}
      acciones={
        // El aviso, encima de los botones: abajo, en el cuerpo, quedaba
        // fuera de la vista con la ventana desplazada.
        <div className="w-full">
          {aviso && <LineaAviso className="text-sm mb-2">{aviso}</LineaAviso>}
          <div className="flex gap-2 w-full zurdo:flex-row-reverse">
            <Boton onClick={cerrar} className="flex-1" style={{ minHeight: DEDO }}>
              Cancelar
            </Boton>
            <Boton variante="principal" onClick={guardar} disabled={guardando} className="flex-1" style={{ minHeight: DEDO }}>
              {guardando ? "Guardando…" : "Guardar"}
            </Boton>
          </div>
        </div>
      }
    >
      <div className="max-w-lg w-full mx-auto" style={{ color: C.ink }}>
        {pasos.length > 0 && (
          <>
            <ProgramaOpinion pasos={pasos} respuestas={respuestas} onResponder={responder} />
            <p className="uppercase text-xs mt-4 mb-1" style={estiloRotulo}>
              Y además
            </p>
          </>
        )}
        {/* La primera, sin raya arriba: encima ya está el aviso rojo (o el
            rótulo «Y además»). */}
        {resto.map((p, i) =>
          p.tipo === "sino" ? (
            <div key={p.id} data-pregunta={p.id} className="py-2.5" style={{ borderTop: i ? `1px solid ${C.line}` : "none" }}>
              <p className="text-sm mb-1.5">{p.texto}</p>
              <ElegirSiNo valor={respuestas[p.id]} onCambiar={(v) => responder(p.id, v)} etiqueta={p.texto} alto={DEDO} />
            </div>
          ) : (
            <div key={p.id} data-pregunta={p.id} className="flex items-center justify-between gap-2 py-1" style={{ borderTop: i ? `1px solid ${C.line}` : "none" }}>
              <span className="text-sm min-w-0" style={p.id === ID_GENERAL ? { fontWeight: 600 } : undefined}>
                {p.texto}
              </span>
              <EstrellasOpinion valor={respuestas[p.id]} onCambiar={(v) => responder(p.id, v)} etiqueta={p.texto} />
            </div>
          )
        )}
        <div className="pt-2.5" style={{ borderTop: `1px solid ${C.line}` }}>
          <label className="text-sm block mb-1.5" htmlFor="opinion-comentario">
            Comentario, si quieres
          </label>
          <textarea
            id="opinion-comentario"
            value={comentario}
            maxLength={MAX_COMENTARIO}
            rows={4}
            onChange={(e) => {
              setCambiada(true);
              setAviso("");
              setComentario(e.target.value.slice(0, MAX_COMENTARIO));
            }}
            className="w-full"
            style={{ ...inputStyle, resize: "vertical" }}
          />
          <p className="text-xs text-right zurdo:text-left" style={estiloAyuda} data-cuenta-comentario>
            {comentario.length} / {MAX_COMENTARIO}
          </p>
        </div>
      </div>
      {ventanaPregunta}
    </ModalFlotante>
  );
}

// El recuadro que él publica al cerrar (v104): cuántos participaron, de los
// que entraron al tablón, y la opinión general.
export function Cifra({ children }) {
  return <b style={{ color: C.ink }}>{children}</b>;
}

// Una pregunta y lo que se opinó, la misma fila en su ventana «Opiniones» y
// en el tablón. La pregunta, entera: cortada, la respuesta no se entiende
// (él, v131.1); por eso aquí sí puede ocupar dos líneas.
export function FilaOpinion({ fila }) {
  return (
    <div data-resumen={fila.id} className="flex items-start justify-between gap-3 py-1" style={{ borderTop: `1px solid ${C.line}` }}>
      <span className="min-w-0 break-words">{fila.texto}</span>
      <span className="whitespace-nowrap flex items-center gap-1 flex-shrink-0 tabular-nums">
        {fila.tipo === "sino" ? (
          <>
            Sí <Cifra>{fila.si}</Cifra> · No <Cifra>{fila.no}</Cifra>
          </>
        ) : (
          <>
            <Star size={14} fill={C.gold} style={{ color: C.gold }} aria-hidden />
            <Cifra>{mediaTexto(fila.media)}</Cifra>
            <span style={estiloAyuda}>· {fila.cuantos}</span>
          </>
        )}
      </span>
    </div>
  );
}

export function ResultadoEncuesta({ resultado }) {
  const { participan, de, porcentaje, media, estrellas = [] } = resultado;
  return (
    <div className="rounded-lg px-5 py-3 mb-6" data-resultado-encuesta style={{ background: C.tarjeta, border: `1px solid ${C.line}`, color: C.ink }}>
      <div className="text-xs uppercase mb-1" style={{ fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 1 }}>
        La opinión del evento
      </div>
      <div className="flex items-center justify-between gap-3 text-sm">
        <span>Participación</span>
        <span className="whitespace-nowrap">
          <b style={{ fontSize: T.destacado }}>{porcentaje} %</b> <span style={estiloAyuda}>· {participan} de {de}</span>
        </span>
      </div>
      {media !== null && media !== undefined && (
        <div className="flex items-center justify-between gap-3 text-sm">
          <span>Opinión general</span>
          <span className="whitespace-nowrap flex items-center gap-1">
            <Star size={18} fill={C.gold} style={{ color: C.gold }} aria-hidden />
            <b style={{ fontSize: T.destacado }}>{mediaTexto(media)}</b> <span style={estiloAyuda}>de 5</span>
          </span>
        </div>
      )}
      {/* Cada parte, de más a menos estrellas (v131.1), ya ordenadas al publicar. */}
      {estrellas.length > 0 && (
        <div className="mt-3 text-sm" data-por-estrellas>
          <div className="text-xs mb-1" style={estiloAyuda}>
            De más a menos estrellas
          </div>
          {estrellas.map((f) => (
            <FilaOpinion key={f.id} fila={f} />
          ))}
        </div>
      )}
    </div>
  );
}
