// Tiempo real y la pantalla de la tele. Desde la v125.5, marcar un paso
// manda a las pantallas lo mismo que tocarlo en el mando
// (lib/mandoTiempos.js, ordenAlMarcar). Aquí queda cómo se encuentra la
// Acreditación, que la Programación usa para lo que se ve si aún no se ha
// elegido (el marcador).
import { pasoQueSeLlama } from "./horasCronograma";

export const pasoAcreditacion = (bloques) => pasoQueSeLlama(bloques, "acredit");
