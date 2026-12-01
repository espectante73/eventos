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
import { DoorOpen, Martini, CakeSlice, Music, Camera, Wine, Gift, Sparkles } from "lucide-react";
import { C, OP, T, R } from "../theme";
import { calcularHorasAbsolutas, horaFinCronograma, duracionCorta } from "../lib/horasCronograma";

// Tenedor, plato y cuchillo (v108.2, él: «me gustaba el anterior, dos
// cubiertos con el plato en el centro», el de su programa). La colección de
// iconos no lo trae: dibujado con su mismo trazo, algo más ancho que alto.
export function PlatoConCubiertos({ size = 24, strokeWidth = 1.5, ...resto }) {
  return (
    <svg width={size * 1.25} height={size} viewBox="0 0 30 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" {...resto}>
      <path d="M3 3v4.5a1.75 1.75 0 0 0 3.5 0V3M4.75 3v4M4.75 9.25V21" />
      <circle cx="15" cy="12" r="7.5" />
      <circle cx="15" cy="12" r="5" />
      <path d="M27 3c-1.6 1.2-2.5 3.5-2.5 6.5V12H27M27 3v18" />
    </svg>
  );
}

// Una silla de respaldo ovalado (v108.3, él: «Acomodación mejor una silla
// que un sillón de un sofá», la de su programa). Tampoco la trae la
// colección: mismo trazo.
export function Silla({ size = 24, strokeWidth = 1.5, ...resto }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" {...resto}>
      <ellipse cx="12" cy="6.5" rx="4.25" ry="5" />
      <path d="M8.6 9.5 8.2 13.5M15.4 9.5l.4 4" />
      <rect x="5.5" y="13.5" width="13" height="3" rx="1.2" />
      <path d="M7 16.5c0 2-.5 3.8-1.2 5.5M17 16.5c0 2 .5 3.8 1.2 5.5M10 16.5V20M14 16.5V20" />
    </svg>
  );
}

// Una mano que dice adiós, fina, con su movimiento y un corazón (v108.4,
// él: «la mano de despedida es muy gruesa o bruta, mejor algo más dulce que
// transmita cariño», la de su programa). Ancha como el plato.
export function ManoAdios({ size = 24, strokeWidth = 1.5, ...resto }) {
  return (
    <svg width={size * 1.25} height={size} viewBox="0 0 30 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" {...resto}>
      <g transform="translate(4 0.6) rotate(15 12 12)">
        <path d="M8.4 21.5C7.6 20 7 19 6.5 17.6L3.4 12.2a1.2 1.2 0 0 1 2-1.3l1.2 1.7V4.5a1 1 0 0 1 2 0V11h.6V3.2a1 1 0 0 1 2 0V11h.6V4.2a1 1 0 0 1 2 0V11h.6V7a1 1 0 0 1 2 0v8.5c0 2.6-.5 4.4-1 6" />
      </g>
      <path d="M6.6 5.2c-1.1.9-1.7 2.1-1.8 3.5M4.6 3.4c-1.7 1.4-2.6 3.3-2.8 5.3M24.6 14.4c.2 1.4-.2 2.7-1 3.7M26.9 13.8c.3 2-.3 3.9-1.5 5.3" />
      <path d="M26.3 7c-1.9-1.3-2.6-2.3-2.6-3.2a1.3 1.3 0 0 1 2.6-.3 1.3 1.3 0 0 1 2.6.3c0 .9-.7 1.9-2.6 3.2z" fill="currentColor" strokeWidth={strokeWidth * 0.6} />
    </svg>
  );
}

// Un móvil en la mano con un QR en la pantalla (v108.5, él: «el QR no lo
// parece, tal vez le falta un recuadro alrededor y los recuadritos
// sólidos»): los tres recuadros del QR con su cuadrito sólido dentro. Se
// acredita así, con el QR de la invitación en el móvil. Ancho como el plato.
const PUNTOS_QR = [
  [8.8, 5], [13.4, 5], [8.8, 9.6], [11.2, 5.2], [11.2, 7.4], [12.6, 8.8],
  [14.4, 9.4], [11.2, 10.2], [13.4, 10.6], [14.6, 12.2], [11.8, 12.4], [8.4, 12.6],
];
export function MovilQr({ size = 24, strokeWidth = 1.5, ...resto }) {
  return (
    <svg width={size * 1.25} height={size} viewBox="0 0 30 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" {...resto}>
      <rect x="6" y="1.5" width="11" height="21" rx="2" />
      <g strokeWidth={0.8}>
        <rect x="8" y="4.2" width="2.6" height="2.6" rx=".3" />
        <rect x="12.6" y="4.2" width="2.6" height="2.6" rx=".3" />
        <rect x="8" y="8.8" width="2.6" height="2.6" rx=".3" />
      </g>
      <g fill="currentColor" stroke="none">
        {PUNTOS_QR.map(([x, y]) => (
          <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />
        ))}
      </g>
      <path d="M10.2 19.8h2.6" />
      <path d="M6 7H4.7a1.3 1.3 0 0 0 0 2.6H6M6 9.6H4.7a1.3 1.3 0 0 0 0 2.6H6M6 12.2H4.7a1.3 1.3 0 0 0 0 2.6H6M6 14.8H4.7a1.3 1.3 0 0 0 0 2.6H6" />
      <path d="M17 8c1.6.1 2.6 1.3 2.8 2.9l.4 2.6H28.5M17 20.5h11.5" />
    </svg>
  );
}

// El icono sale solo del nombre del paso (sin mayúsculas ni tildes); si
// ninguno encaja, unos destellos.
const ICONOS = [
  // v108.3 (él: «Acreditación, un QR mejor que una puerta»): se acredita
  // con el QR de la invitación.
  [/acredit/, MovilQr],
  [/recep|bienven|llegad|entrad/, DoorOpen],
  [/coctel|aperitiv/, Martini],
  [/acomod|mesa|sentar/, Silla],
  [/picoteo|cena|comida|almuerzo/, PlatoConCubiertos],
  [/postre|tarta/, CakeSlice],
  [/baile|musica|disco/, Music],
  [/despedida|final|adios/, ManoAdios],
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
// El hueco del icono, del ancho del plato con cubiertos: así los nombres
// empiezan todos a la misma altura.
const ICONO = 30;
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
                <span className="flex items-center justify-center flex-shrink-0" style={{ width: ICONO, marginLeft: 10 }}>
                  <Icono size={24} strokeWidth={1.5} style={{ color: C.gold }} aria-hidden />
                </span>
                <span className="min-w-0 truncate" style={{ marginLeft: 10, fontFamily: "'Fraunces', serif", fontSize: T.destacado }}>
                  {b.texto}
                </span>
              </div>
              {/* La sombra verde: lo que dura, a escala con el paso más largo. */}
              <div className="flex items-center" style={{ height: SOMBRA + 2 }}>
                <span className="text-right flex-shrink-0 whitespace-nowrap" style={{ width: HORA, fontSize: T.pequeno, color: C.charcoal, opacity: OP.secundario }}>
                  {duracionCorta(minutos[i])}
                </span>
                <span className="flex-1 min-w-0" style={{ marginLeft: HUECO + CIRCULO + 10 + (ICONO - 24) / 2 }}>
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
