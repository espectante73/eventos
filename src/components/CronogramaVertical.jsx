// El Cronograma, en vertical (v108.1, él: «quiero cambiar el cronograma
// para que sea vertical y debajo de la imagen una sombra del color verde
// del evento indica la duración estimada»; boceto aprobado). Sustituye a la
// imagen horizontal que se dibujaba en un lienzo.
//
// Cada paso: su hora (a la izquierda, con lo que dura debajo), su número en
// el círculo de la encuesta (una sola forma de dibujar el programa), su
// icono y su nombre; debajo, la sombra verde, a escala con el paso más
// largo. Al final de la línea, el fin estimado (horaFinCronograma).
//
// Una sola pieza para la ventana Cronograma (y su impresión) y para lo que
// ven los colaboradores y el DJ.
import { DoorOpen, Martini, Armchair, UtensilsCrossed, CakeSlice, Music, Hand, Camera, Wine, Gift, Sparkles } from "lucide-react";
import { C, OP, T, R } from "../theme";
import { calcularHorasAbsolutas, horaFinCronograma, duracionCorta } from "../lib/horasCronograma";

// El icono sale solo del nombre del paso (sin mayúsculas ni tildes); si
// ninguno encaja, unos destellos.
const ICONOS = [
  [/acredit|recep|bienven|llegad|entrad/, DoorOpen],
  [/coctel|aperitiv/, Martini],
  [/acomod|mesa|sentar/, Armchair],
  [/picoteo|cena|comida|almuerzo/, UtensilsCrossed],
  [/postre|tarta/, CakeSlice],
  [/baile|musica|disco/, Music],
  [/despedida|final|adios/, Hand],
  [/foto/, Camera],
  [/brindis/, Wine],
  [/regalo/, Gift],
];
const sinTildes = (t) =>
  String(t || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
export function iconoDePaso(texto) {
  const t = sinTildes(texto);
  return (ICONOS.find(([re]) => re.test(t)) || [null, Sparkles])[1];
}

const HORA = 44;
const CIRCULO = 30;
const HUECO = 8;
const FILA = 40;
const SOMBRA = 12;
const estiloHora = { width: HORA, color: C.gold, fontFamily: "'Fraunces', serif", fontWeight: 600, fontSize: T.normal };

export function CronogramaVertical({ horaInicio, bloques }) {
  const lista = Array.isArray(bloques) ? bloques : [];
  if (!lista.length) return null;
  const minutos = lista.map((b) => Math.max(0, Number(b.duracionMin) || 0));
  const horas = calcularHorasAbsolutas(horaInicio, lista);
  const fin = horaFinCronograma(horaInicio, lista);
  const mayor = Math.max(1, ...minutos);
  const total = minutos.reduce((s, m) => s + m, 0);
  return (
    <div data-cronograma-vertical className="rounded-lg px-4 pt-3 pb-4" style={{ background: C.blanco, border: `1px solid ${C.line}`, color: C.ink }}>
      <div className="flex items-baseline justify-between gap-3 mb-2">
        <span style={{ fontFamily: "'Fraunces', serif", fontSize: T.titulo, fontWeight: 600 }}>Cronograma</span>
        <span className="uppercase text-xs whitespace-nowrap" style={{ color: C.gold, fontFamily: "'IBM Plex Mono', monospace", letterSpacing: "0.06em" }}>
          {duracionCorta(total)} en total
        </span>
      </div>
      <div className="relative">
        {/* La línea dorada que une los pasos, hasta el fin. */}
        <span aria-hidden className="absolute" style={{ left: HORA + HUECO + CIRCULO / 2 - 1, top: FILA / 2, bottom: SOMBRA / 2 + 4, width: 2, background: C.gold, opacity: OP.secundario }} />
        {lista.map((b, i) => {
          const Icono = iconoDePaso(b.texto);
          return (
            <div key={i} data-paso-cronograma={i} className="relative" style={{ paddingBottom: 10 }}>
              <div className="flex items-center" style={{ minHeight: FILA }}>
                <span className="tabular-nums text-right flex-shrink-0" style={estiloHora}>
                  {horas[i]}
                </span>
                <span
                  className="flex items-center justify-center flex-shrink-0"
                  style={{ marginLeft: HUECO, width: CIRCULO, height: CIRCULO, borderRadius: R.redondo, background: C.ink, color: C.paper, border: `2px solid ${C.gold}`, fontFamily: "'Fraunces', serif", fontWeight: 600, fontSize: T.normal }}
                >
                  {i + 1}
                </span>
                <Icono size={24} strokeWidth={1.5} style={{ color: C.gold, marginLeft: 12, flexShrink: 0 }} aria-hidden />
                <span className="min-w-0 truncate" style={{ marginLeft: 10, fontFamily: "'Fraunces', serif", fontSize: T.destacado }}>
                  {b.texto}
                </span>
              </div>
              {/* La sombra verde: lo que dura, a escala con el paso más largo. */}
              <div className="flex items-center" style={{ height: SOMBRA + 2 }}>
                <span className="text-right flex-shrink-0 whitespace-nowrap" style={{ width: HORA, fontSize: T.pequeno, color: C.charcoal, opacity: OP.secundario }}>
                  {duracionCorta(minutos[i])}
                </span>
                <span className="flex-1 min-w-0" style={{ marginLeft: HUECO + CIRCULO + 12 }}>
                  <span
                    data-sombra
                    className="block"
                    style={{ width: `${(100 * minutos[i]) / mayor}%`, minWidth: 6, height: SOMBRA, borderRadius: R.caja, background: C.ink, opacity: OP.tenue }}
                  />
                </span>
              </div>
            </div>
          );
        })}
        {/* El fin estimado, al final de la línea. */}
        <div className="flex items-center" style={{ minHeight: 20 }} data-fin-cronograma>
          <span className="tabular-nums text-right flex-shrink-0" style={estiloHora}>
            {fin}
          </span>
          <span aria-hidden className="flex-shrink-0" style={{ marginLeft: HUECO + CIRCULO / 2 - 6, width: 12, height: 12, borderRadius: R.redondo, background: C.gold }} />
          <span style={{ marginLeft: CIRCULO / 2 + 6, fontSize: T.normal, fontStyle: "italic", color: C.charcoal, opacity: OP.secundario }}>Fin estimado</span>
        </div>
      </div>
    </div>
  );
}
