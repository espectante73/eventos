// Las plantillas de email automático, cada una en su propia sección
// plegable (la del álbum, v111.1, aparte: tiene su texto por defecto).
//
// Vivía en su propia ventana del menú (VentanaConfigPlantillasEmail.jsx)
// hasta el 2026-09-06, cuando el usuario pidió juntarlo con Datos del
// evento: "es parte del texto que hay que editar o manipular, y así está
// todo el texto de la aplicación concentrado en un solo lugar".
//
// ⚠️ Sigue existiendo la ventana suelta, pero SOLO para el colaborador
// con el permiso "Editar el texto de los emails" (ver lib/permisos.js y
// VistaColaborador.jsx): a ese no se le puede abrir "Datos del evento"
// entera, que es otro permiso distinto. Por eso el contenido vive aquí,
// compartido, en vez de duplicarse en los dos sitios.
import { useRef } from "react";
import { useAltoAutomatico } from "../lib/useAltoAutomatico";
import { useGuardarAlCerrar } from "../lib/useGuardarAlCerrar";
import { Bold, Italic, Underline, Undo2, Mail } from "lucide-react";
import { C, inputStyle, T, OP } from "../theme";
import { Field } from "./Formulario";
import { SeccionPlegable } from "./SeccionPlegable";
import { envolverSeleccion } from "../lib/textoEnriquecido";
import { useDeshacer } from "../lib/useDeshacer";
import { BotonHistorial } from "./HistorialTexto";
import { Boton } from "./Boton";
import { IconoWhatsApp } from "./Contacto";
import { PLANTILLAS_WHATSAPP, HUECOS_WHATSAPP } from "../lib/mensajesWhatsapp";
import { AVISO_PAGO, CAMPO_AVISO_PAGO, HUECOS_AVISO_PAGO } from "../lib/avisoPago";
import { RECORDATORIO_TABLON, CAMPO_RECORDATORIO_TABLON, HUECOS_RECORDATORIO_TABLON } from "../lib/recordatorioTablon";
import { LineaAviso } from "./LineaAviso";
import { CAMPO_PLANTILLA_ALBUM, PLANTILLA_ALBUM } from "../lib/albumFiesta";
import { CAMPO_PLANTILLA_OPINION, PLANTILLA_OPINION } from "../lib/emailOpinion";
import { CAMPO_PLANTILLA_ANIVERSARIO, PLANTILLA_ANIVERSARIO } from "../lib/emailAniversario";

// Las cuatro, con un título corto para la fila plegada (el largo de
// antes no cabía) y el de siempre como explicación dentro.
const PLANTILLAS = [
  {
    campo: "plantillaAsignacion",
    titulo: "Aviso al colaborador",
    label: "Tiene invitados nuevos o cambiados asignados",
  },
  {
    campo: "plantillaDatosCompletados",
    titulo: "Aviso a ti: datos completos",
    label: "Un colaborador completó todos los datos de sus invitados",
  },
  {
    campo: "plantillaPagoRegistrado",
    titulo: "Aviso a ti: pagos completos",
    label: "Un colaborador completó todos sus pagos",
  },
  {
    campo: "plantillaInvitacionFamilia",
    titulo: "Invitación a la familia",
    label: "Email con el que se envía la invitación",
  },
];

// Un vistazo al contenido sin desplegar: se quitan las etiquetas HTML
// para que el resumen no salga lleno de <b> y <br>.
function resumenDe(texto) {
  const limpio = String(texto || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  if (!limpio) return "sin texto";
  return limpio.length > 38 ? `${limpio.slice(0, 38)}…` : limpio;
}

// Un campo de plantilla con su propia mini barra de negrita/cursiva/
// subrayado -- mismos botones y misma utilidad compartida que ya usa
// Novedades (lib/textoEnriquecido.js), a petición del usuario, 2026-08-27,
// para no tener que escribir <b>/<i>/<u> a mano tampoco aquí.
//
// 2026-08-29: pasa a guardar solo al SALIR del campo (onBlur), no en
// cada pulsación como antes -- necesario para que "Deshacer" (vuelve al
// texto de antes de tu último cambio, SIN guardar) tenga sentido, y
// para que el historial de guardado (ver HistorialTexto.jsx) recoja
// versiones reales, no una fila por cada letra tecleada. Mismo patrón
// ya usado en Novedades (NovedadCard: estado local + onBlur).
// Exportado (2026-09-21): lo reutiliza la nota de privacidad del tablón,
// que es otro texto largo de `evento` con las mismas necesidades —
// formato, deshacer e historial. Un segundo editor sería un editor de
// más que mantener.
// `sinFormato` (v82.4): sin negrita/cursiva/subrayado, para texto que no es
// HTML (los mensajes de WhatsApp).
export function TextoEditableEvento({ label, valor, onCambio, campo, obtenerHistorialTexto, filas = 3, tipoHistorial = "plantilla", sinFormato = false }) {
  const { valor: texto, cambiar: setTexto, deshacer, puedeDeshacer, fijarValor: fijarTexto } = useDeshacer(valor || "");
  const ref = useRef(null);
  useAltoAutomatico(ref, texto);
  // Al salir del campo y también al cerrar (v109.5): en el móvil, cerrar
  // la ventana no saca al campo de la escritura.
  const guardarSiCambio = () => texto !== (valor || "") && onCambio(texto);
  useGuardarAlCerrar(guardarSiCambio);

  // onMouseDown con preventDefault: sin esto, pulsar el botón le quita el
  // foco al textarea ANTES de que se dispare el click (se pierde la
  // selección de texto) -- mismo gotcha ya resuelto en Novedades.
  const botonFormato = (Icono, tag, etiqueta) => (
    <Boton variante="secundario" type="button" titulo={etiqueta} onMouseDown={(e) => e.preventDefault()} onClick={() => ref.current && envolverSeleccion(ref.current, texto, tag, setTexto)}>
      <Icono size={12} />
    </Boton>
  );

  return (
    <Field label={label}>
      <div className="flex items-center gap-1 mb-1">
        {!sinFormato && (
          <>
            {botonFormato(Bold, "b", "Negrita")}
            {botonFormato(Italic, "i", "Cursiva")}
            {botonFormato(Underline, "u", "Subrayado")}
            <div style={{ width: 1, alignSelf: "stretch", background: C.line }} />
          </>
        )}
        <Boton variante="secundario" type="button" titulo="Deshacer (vuelve a como estaba antes de tu último cambio, sin guardar)" aria-label="Deshacer (vuelve a como estaba antes de tu último cambio, sin guardar)" onMouseDown={(e) => e.preventDefault()} onClick={deshacer} disabled={!puedeDeshacer}>
          <Undo2 size={12} />
        </Boton>
        <BotonHistorial
          obtenerHistorial={() => obtenerHistorialTexto(tipoHistorial, null, campo)}
          onRestaurar={(valorAnterior) => {
            fijarTexto(valorAnterior);
            onCambio(valorAnterior);
          }}
        />
      </div>
      <textarea
        ref={ref}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        onBlur={guardarSiCambio}
        rows={filas}
        className="w-full"
        style={{
          ...inputStyle,
          fontFamily: "'IBM Plex Mono', monospace",
          fontSize: T.pequeno,
          resize: "vertical",
        }}
      />
    </Field>
  );
}

export function PlantillasEmail({ data }) {
  const { evento, persistEvento, obtenerHistorialTexto } = data;
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs" style={{ color: C.charcoal, opacity: OP.secundario }}>
        Texto de los avisos automáticos por email. Usa <code>{"{colaborador}"}</code> donde
        quieras que aparezca ese nombre — se rellena solo al enviar. Cada Intro es un salto de
        línea. Admite HTML sencillo, o usa los botones de formato de cada campo. Se guarda al
        salir del campo, no mientras escribes.
      </p>
      {PLANTILLAS.map((p) => (
        <SeccionPlegable key={p.campo} icono={Mail} titulo={p.titulo} resumen={resumenDe(evento[p.campo])}>
          <TextoEditableEvento
            label={p.label}
            valor={evento[p.campo]}
            campo={p.campo}
            obtenerHistorialTexto={obtenerHistorialTexto}
            onCambio={(v) => persistEvento({ ...evento, [p.campo]: v })}
          />
        </SeccionPlegable>
      ))}
      {/* El del álbum (v111.1): vacío, vale el de lib/albumFiesta.js, que es
          el que se ve al abrirla. */}
      <SeccionPlegable icono={Mail} titulo="Álbum del evento" resumen={resumenDe(evento[CAMPO_PLANTILLA_ALBUM] || PLANTILLA_ALBUM)}>
        {CAMPO_PLANTILLA_ALBUM in evento ? (
          <>
            <TextoEditableEvento
              label="Email con el que se avisa del álbum"
              valor={evento[CAMPO_PLANTILLA_ALBUM] || PLANTILLA_ALBUM}
              campo={CAMPO_PLANTILLA_ALBUM}
              filas={8}
              obtenerHistorialTexto={obtenerHistorialTexto}
              onCambio={(v) => persistEvento({ ...evento, [CAMPO_PLANTILLA_ALBUM]: v })}
            />
            <p className="text-xs" style={{ color: C.charcoal, opacity: OP.secundario }}>
              Sale en Día del evento → «Email del álbum», uno a cada persona con email. El asunto («Álbum del evento — …») y el botón «Ver el álbum», con el enlace de cada uno,
              los pone la app.
            </p>
          </>
        ) : (
          <LineaAviso className="text-xs">Falta subir el SQL de la versión 111.1.</LineaAviso>
        )}
      </SeccionPlegable>
      {/* El de opinión y fotos (v124), igual: vacío, vale el de
          lib/emailOpinion.js. */}
      <SeccionPlegable icono={Mail} titulo="Opinión y fotos" resumen={resumenDe(evento[CAMPO_PLANTILLA_OPINION] || PLANTILLA_OPINION)}>
        {CAMPO_PLANTILLA_OPINION in evento ? (
          <>
            <TextoEditableEvento
              label="Email con el que se pide la opinión y las fotos"
              valor={evento[CAMPO_PLANTILLA_OPINION] || PLANTILLA_OPINION}
              campo={CAMPO_PLANTILLA_OPINION}
              filas={8}
              obtenerHistorialTexto={obtenerHistorialTexto}
              onCambio={(v) => persistEvento({ ...evento, [CAMPO_PLANTILLA_OPINION]: v })}
            />
            <p className="text-xs" style={{ color: C.charcoal, opacity: OP.secundario }}>
              Sale en Día del evento → «Email de opinión y fotos», uno a cada persona con email. El asunto («Tu opinión y tus fotos — …»), la pregunta «El evento en
              general» con sus cinco estrellas y los botones «Danos tu opinión» y «Sube tu foto», con el enlace de cada uno, los pone la app.
            </p>
          </>
        ) : (
          <LineaAviso className="text-xs">Falta subir el SQL de la versión 124.</LineaAviso>
        )}
      </SeccionPlegable>
      {/* El de aniversario (v131.2), igual: vacío, vale el de
          lib/emailAniversario.js. */}
      <SeccionPlegable icono={Mail} titulo="Fotos de aniversario" resumen={resumenDe(evento[CAMPO_PLANTILLA_ANIVERSARIO] || PLANTILLA_ANIVERSARIO)}>
        {CAMPO_PLANTILLA_ANIVERSARIO in evento ? (
          <>
            <TextoEditableEvento
              label="Email con el que cada matrimonio recibe sus fotos"
              valor={evento[CAMPO_PLANTILLA_ANIVERSARIO] || PLANTILLA_ANIVERSARIO}
              campo={CAMPO_PLANTILLA_ANIVERSARIO}
              filas={8}
              obtenerHistorialTexto={obtenerHistorialTexto}
              onCambio={(v) => persistEvento({ ...evento, [CAMPO_PLANTILLA_ANIVERSARIO]: v })}
            />
            <p className="text-xs" style={{ color: C.charcoal, opacity: OP.secundario }}>
              Sale en Día del evento → «Email de aniversario», a cada esposo y esposa con su foto de aniversario. El asunto («Sus fotos de aniversario — …») y el botón
              «Ver las fotos», con el enlace de cada uno, los pone la app.
            </p>
          </>
        ) : (
          <LineaAviso className="text-xs">Falta subir el SQL de la versión 131.2.</LineaAviso>
        )}
      </SeccionPlegable>
    </div>
  );
}

// Los mensajes de WhatsApp a los invitados (él, v82.4-82.6): una plantilla
// por caso, aquí con el resto del texto de la app. Vacía, vale la de
// lib/mensajesWhatsapp.js (la de familia), que es la que se ve al abrirla. Solo el
// anfitrión: la base no deja guardarlas a nadie más (guardar_evento).
export function PlantillasWhatsapp({ data }) {
  const { evento, persistEvento, obtenerHistorialTexto } = data;
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs" style={{ color: C.charcoal, opacity: OP.secundario }}>
        Mensajes de WhatsApp a los invitados, desde su ficha: cada uno sale si le toca a alguien de
        su familia, y es el mismo para toda ella. El saludo («PACHECO, Omar:») lo pone la app; aquí va
        lo que sigue. Los huecos {HUECOS_WHATSAPP.join(" ")} se rellenan solos.
      </p>
      {PLANTILLAS_WHATSAPP.map((p) => (
        <SeccionPlegable key={p.campo} icono={IconoWhatsApp} titulo={p.titulo} resumen={resumenDe(evento[p.campo] || p.porDefecto)}>
          <TextoEditableEvento
            label="Mensaje de WhatsApp"
            valor={evento[p.campo] || p.porDefecto}
            campo={p.campo}
            sinFormato
            obtenerHistorialTexto={obtenerHistorialTexto}
            onCambio={(v) => persistEvento({ ...evento, [p.campo]: v })}
          />
        </SeccionPlegable>
      ))}
      {/* El «Aviso de pago» del anfitrión (v89.1): sale en Lista → Acciones,
          no en la ficha, y lleva sus propios huecos. */}
      <SeccionPlegable icono={IconoWhatsApp} titulo="Aviso de pago" resumen={resumenDe(evento[CAMPO_AVISO_PAGO] || AVISO_PAGO.porDefecto)}>
        {CAMPO_AVISO_PAGO in evento ? (
          <>
            <TextoEditableEvento
              label="Mensaje de WhatsApp"
              valor={evento[CAMPO_AVISO_PAGO] || AVISO_PAGO.porDefecto}
              campo={CAMPO_AVISO_PAGO}
              sinFormato
              filas={8}
              obtenerHistorialTexto={obtenerHistorialTexto}
              onCambio={(v) => persistEvento({ ...evento, [CAMPO_AVISO_PAGO]: v })}
            />
            <p className="text-xs" style={{ color: C.charcoal, opacity: OP.secundario }}>
              Del anfitrión a quien no ha pagado: sale en Lista de invitados → Acciones → «Aviso de pago». Los huecos {HUECOS_AVISO_PAGO.join(" ")} se rellenan solos. Mientras no lo
              cambies, a quien viene solo le sale en singular; el tuyo vale para todos.
            </p>
          </>
        ) : (
          <LineaAviso className="text-xs">Falta subir el SQL de la versión 89.1.</LineaAviso>
        )}
      </SeccionPlegable>
      {/* El «Recordatorio del tablón» del anfitrión (v105): sale en la Lista
          con el número rojo puesto, en la fila de cada uno. */}
      <SeccionPlegable icono={IconoWhatsApp} titulo="Recordatorio del tablón" resumen={resumenDe(evento[CAMPO_RECORDATORIO_TABLON] || RECORDATORIO_TABLON)}>
        {CAMPO_RECORDATORIO_TABLON in evento ? (
          <>
            <TextoEditableEvento
              label="Mensaje de WhatsApp"
              valor={evento[CAMPO_RECORDATORIO_TABLON] || RECORDATORIO_TABLON}
              campo={CAMPO_RECORDATORIO_TABLON}
              sinFormato
              filas={8}
              obtenerHistorialTexto={obtenerHistorialTexto}
              onCambio={(v) => persistEvento({ ...evento, [CAMPO_RECORDATORIO_TABLON]: v })}
            />
            <p className="text-xs" style={{ color: C.charcoal, opacity: OP.secundario }}>
              Del anfitrión a quien aún no ha entrado al tablón: en la Lista de invitados, tocando el número rojo de la cabecera, sale el WhatsApp en
              la fila de cada uno. Los huecos {HUECOS_RECORDATORIO_TABLON.join(" ")} se rellenan solos; si borras {"{enlace}"}, el enlace va al final.
            </p>
          </>
        ) : (
          <LineaAviso className="text-xs">Falta subir el SQL de la versión 105.</LineaAviso>
        )}
      </SeccionPlegable>
    </div>
  );
}
