// «Encuesta del evento» (él, v104): las preguntas de «Tu opinión del evento»
// del tablón, aquí con el resto del texto de la app (él: «en vez de estar
// recurriendo a ti para programarlo todo»). Una pregunta por línea: su
// texto, si va con estrellas o con Sí / No, y quitarla. Los pasos del
// programa no están aquí: salen del Cronograma (v108). «El evento en
// general» no se quita ni cambia de tipo: es la del recuadro que se publica.
// Cada texto se guarda al salir del campo (trampa 2.4). Solo el anfitrión:
// la base no deja guardarlo a nadie más (guardar_evento).
import { useState, useRef } from "react";
import { ClipboardList, Plus } from "lucide-react";
import { C, OP, inputStyle } from "../theme";
import { useAltoAutomatico } from "../lib/useAltoAutomatico";
import { SeccionPlegable } from "./SeccionPlegable";
import { Desplegable } from "./Formulario";
import { Boton } from "./Boton";
import { BotonQuitar, TAMANO_BOTON_QUITAR } from "./PreguntaSeguridad";
import { LineaAviso } from "./LineaAviso";
import { TIPOS_PREGUNTA, ID_GENERAL, MAX_COMENTARIO, preguntasParaEditar, cambiarPregunta, quitarPregunta, anadirPregunta } from "../lib/encuesta";
import { useGuardarAlCerrar } from "../lib/useGuardarAlCerrar";

const ANCHO_TIPO = 112;

// El texto crece con la pregunta: las largas («¿Te gustó recibir la
// invitación…?») se leen enteras mientras se editan, en la misma fila.
function FilaPregunta({ pregunta, onCambiar, onQuitar }) {
  const [texto, setTexto] = useState(pregunta.texto);
  const ref = useRef(null);
  useAltoAutomatico(ref, texto);
  const guardarSiCambio = () => texto.trim() !== pregunta.texto && onCambiar({ texto: texto.trim() });
  useGuardarAlCerrar(guardarSiCambio);
  const general = pregunta.id === ID_GENERAL;
  return (
    <div className="flex items-start gap-1.5" data-editar-pregunta={pregunta.id}>
      <textarea
        ref={ref}
        rows={1}
        value={texto}
        placeholder="Escribe la pregunta"
        aria-label="Pregunta"
        onChange={(e) => setTexto(e.target.value.replace(/\n/g, " "))}
        onBlur={guardarSiCambio}
        className="flex-1 min-w-0"
        style={{ ...inputStyle, resize: "none", overflow: "hidden" }}
      />
      <Desplegable
        value={pregunta.tipo}
        disabled={general}
        aria-label="Tipo de respuesta"
        onChange={(e) => onCambiar({ tipo: e.target.value })}
        style={{ width: ANCHO_TIPO, flex: "none", opacity: general ? OP.secundario : 1 }}
      >
        {TIPOS_PREGUNTA.map((t) => (
          <option key={t.tipo} value={t.tipo}>
            {t.nombre}
          </option>
        ))}
      </Desplegable>
      {general ? (
        <span aria-hidden style={{ width: TAMANO_BOTON_QUITAR, flexShrink: 0 }} />
      ) : (
        <BotonQuitar
          className="mt-2"
          titulo="Quitar esta pregunta"
          pregunta={{ titulo: "¿Quitar esta pregunta?", texto: pregunta.texto || "(sin texto)" }}
          onClick={onQuitar}
        />
      )}
    </div>
  );
}

export function EditorEncuesta({ data }) {
  const { evento, persistEvento } = data;
  const [aviso, setAviso] = useState("");
  const lista = preguntasParaEditar(evento);
  const guardar = ({ lista: nueva, aviso: motivo }) => {
    setAviso(motivo);
    if (!motivo) persistEvento({ ...evento, encuestaPreguntas: nueva });
  };
  const conTexto = lista.filter((p) => String(p.texto || "").trim()).length;
  return (
    <SeccionPlegable icono={ClipboardList} titulo="Encuesta del evento" resumen={`${conTexto} preguntas`}>
      {"encuestaPreguntas" in evento ? (
        <div className="flex flex-col gap-1.5">
          <p className="text-xs" style={{ color: C.charcoal, opacity: OP.secundario }}>
            Las preguntas de «Tu opinión del evento», en el tablón: salen con las fotos (Día del evento) y son
            anónimas. Arriba van solos los pasos del Cronograma, en su orden y con estrellas; aquí, las demás. Con estrellas (de 1 a 5) o con Sí / No; al final, un comentario de {MAX_COMENTARIO} caracteres como mucho.
            «El evento en general» no se quita: es la del recuadro que publicas al cerrar. Se guarda al salir del campo.
          </p>
          {lista.map((p) => (
            <FilaPregunta
              key={p.id}
              pregunta={p}
              onCambiar={(cambios) => guardar(cambiarPregunta(lista, p.id, cambios))}
              onQuitar={() => guardar(quitarPregunta(lista, p.id))}
            />
          ))}
          {aviso && <LineaAviso>{aviso}</LineaAviso>}
          <div className="flex justify-end zurdo:justify-start">
            <Boton icono={Plus} onClick={() => guardar(anadirPregunta(lista))}>
              Añadir pregunta
            </Boton>
          </div>
        </div>
      ) : (
        <LineaAviso className="text-xs">Falta subir el SQL de la versión 104.</LineaAviso>
      )}
    </SeccionPlegable>
  );
}
