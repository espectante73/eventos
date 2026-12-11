// Tiempo real mueve la pantalla de la tele (v122, él, el día del evento:
// «si yo en tiempo real marco acreditación, en pantalla debería de ponerse
// el marcador. Luego, si activo cóctel, debería otra vez de volver al
// logo. Si activo acomodación… los paneles de los invitados»).
//
// Al marcar uno de esos tres pasos, se mandan a las pantallas las MISMAS
// órdenes que mandaría el mando (PanelVideo): una sola forma de hablarles.
// Solo al marcar: desmarcar no toca la pantalla, y lo que se ponga después
// a mano desde el mando manda.
import { pasoQueSeLlama } from "./horasCronograma";
import { pasoCoctel, estiloValido } from "./marcadorPantalla";
import { pasoAcomodacion } from "./llamadaMesas";
import { horaDeArranque, resumenPantallas } from "./pantallas";
import { VIDEO_REPOSO } from "./ventanaMusica";

export const pasoAcreditacion = (bloques) => pasoQueSeLlama(bloques, "acredit");

// `pantallas`: lo último que ha contado cada una (lib/pantallas.js). Devuelve
// las órdenes como las manda el mando: [accion, valor, extra].
export function ordenesAlMarcar(bloques, id, pantallas = {}, ahora = Date.now()) {
  if (!id) return [];
  const a = horaDeArranque(ahora);
  const r = resumenPantallas(pantallas);
  const estilo = estiloValido(r.marcador?.estilo);
  if (id === pasoAcreditacion(bloques)) {
    // En la que ya lo tenía; si no, la primera con número; sin noticias de
    // ninguna, la 1.
    const en = r.marcador?.en ?? r.numeradas[0]?.numero ?? 1;
    return [["marcador", en, { estilo, a }]];
  }
  if (id === pasoCoctel(bloques)) {
    const ordenes = [["marcador", null, { estilo, a }]];
    // Con el marcador, debajo ya estaba el Logo: solo si se ve otro vídeo
    // se vuelve a él (ponerlo encima de sí mismo lo haría saltar).
    if (r.poniendo && r.poniendo !== VIDEO_REPOSO) ordenes.push(["poner", VIDEO_REPOSO, { a }]);
    return ordenes;
  }
  if (id === pasoAcomodacion(bloques)) return [["mesas", 0, { a }]];
  return [];
}
