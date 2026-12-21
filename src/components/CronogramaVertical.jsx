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
//
// «Tiempo real» (v109, boceto aprobado por él): quien puede marcar
// (`puedeMarcar`: el que lleva algún tiempo en Multimedia,
// lib/permisoMultimedia.js) tiene el botón en la cabecera. El anfitrión marca SOLO en Día del evento → Tiempo real
// (`soloReal`, v121.1, él: «solo en un lugar»), no en Configuración. Con él puesto, el círculo de cada paso se toca
// cuando ese paso empieza de verdad y apunta la hora del móvil
// (lib/tiemposReales.js); a la derecha, la hora real y cuánto se desvía; bajo
// la sombra verde, una línea dorada con lo que duró. Al final, «Fin real».
import { useState } from "react";
import { DoorOpen, Martini, CakeSlice, Music, Camera, Wine, Gift, Sparkles, Check, Timer } from "lucide-react";
import { C, OP, T, R, DEDO } from "../theme";
import { calcularHorasAbsolutas, horaFinCronograma, duracionCorta, idsDePasos, ID_FIN } from "../lib/horasCronograma";
import { horaDeReal, diferenciaMin, textoDiferencia, duracionRealMin, turnoDeMarcas, horaAnteriorALaPrevia, AVISOS_TIEMPO_REAL } from "../lib/tiemposReales";
import { Boton } from "./Boton";
import { LineaAviso } from "./LineaAviso";
import { usePreguntaSeguridad } from "./PreguntaSeguridad";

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
// La barra de lo que dura cada paso es una marca, como la letra: de noche, clara.
const COLOR_BARRA = C.ink;
const estiloHora = { width: HORA, color: C.gold, fontFamily: "'Fraunces', serif", fontWeight: 600, fontSize: T.normal };
const estiloNumero = { fontFamily: "'Fraunces', serif", fontWeight: 600, fontSize: T.normal };

// El círculo de un paso con «Tiempo real» puesto: discontinuo sin marcar,
// dorado y con su ✓ marcado. Se ve de 30 y se acierta en 44 (DEDO). Solo se
// toca el que toca (v109.1): el siguiente sin marcar, o la última marca para
// quitarla; los demás, quietos, y los que aún no tocan, apagados.
function CirculoMarca({ marcado, tocable, nombre, ocupado, onTocar }) {
  return (
    <button
      type="button"
      data-marca-real={marcado ? "si" : "no"}
      aria-pressed={marcado}
      aria-label={marcado ? `Quitar la hora real de ${nombre}` : `Empieza ahora: ${nombre}`}
      disabled={ocupado || !tocable}
      onClick={onTocar}
      className="flex items-center justify-center flex-shrink-0"
      style={{ width: DEDO, height: DEDO, margin: -(DEDO - CIRCULO) / 2 }}
    >
      <span
        className="flex items-center justify-center"
        style={{ width: CIRCULO, height: CIRCULO, borderRadius: R.redondo, background: marcado ? C.gold : C.blanco, border: `2px ${marcado ? "solid" : "dashed"} ${C.gold}`, color: C.blanco, opacity: ocupado ? OP.tenue : !marcado && !tocable ? OP.apagado : 1 }}
      >
        {marcado && <Check size={18} strokeWidth={3} aria-hidden />}
      </span>
    </button>
  );
}

// A la derecha de un paso marcado: la hora real y cuánto se desvía de la
// estimada (en rojo si va tarde).
function HoraReal({ iso, estimada }) {
  const hora = horaDeReal(iso);
  if (!hora) return null;
  const d = diferenciaMin(hora, estimada);
  return (
    <span data-hora-real className="flex flex-col items-end flex-shrink-0 ml-auto pl-2" style={{ lineHeight: 1.15 }}>
      <b className="tabular-nums" style={{ fontSize: T.normal, color: C.ink }}>
        {hora}
      </b>
      <span className="whitespace-nowrap" style={{ fontSize: T.micro, color: d > 0 ? C.peligro : C.ink }}>
        {textoDiferencia(d)}
      </span>
    </span>
  );
}

// `reales`: evento.cronogramaReales. `onMarcar(id, horaIso | null,
// anterior)` devuelve { aviso } (vacío si se guardó). `abierto`: si hoy se
// puede marcar (marcasAbiertas: el día del evento o en Modo Pruebas).
// `soloReal` (v109.2, la ventana «Tiempo real» de «Día del evento»): ya
// marcando, sin el botón para apagarlo.
// `soloPasos` (v126.2): los ids que puede marcar quien no lleva todo el
// mando; los demás, quietos. Sin él, todos.
export function CronogramaVertical({ horaInicio, bloques, reales, puedeMarcar = false, soloPasos = null, abierto = true, soloReal = false, onMarcar }) {
  const [activo, setActivo] = useState(false);
  const [aviso, setAviso] = useState("");
  const [guardando, setGuardando] = useState(null);
  const { preguntar, ventanaPregunta } = usePreguntaSeguridad();
  const lista = Array.isArray(bloques) ? bloques : [];
  if (!lista.length) return null;
  const minutos = lista.map((b) => Math.max(0, Number(b.duracionMin) || 0));
  const horas = calcularHorasAbsolutas(horaInicio, lista);
  const fin = horaFinCronograma(horaInicio, lista);
  const mayor = Math.max(1, ...minutos);
  const total = minutos.reduce((s, m) => s + m, 0);
  const ids = idsDePasos(lista);
  const marcas = reales && typeof reales === "object" ? reales : {};
  const enReal = puedeMarcar && (activo || soloReal);
  const todos = [...ids, ID_FIN];
  const { ultimo, siguiente } = turnoDeMarcas(todos, marcas);
  const tocable = (k) => abierto && (!soloPasos || soloPasos.includes(todos[k])) && (marcas[todos[k]] ? k === ultimo : k === siguiente);

  const marcar = async (id, hora) => {
    setGuardando(id);
    setAviso("");
    const { aviso: motivo } = (await onMarcar?.(id, hora, ultimo >= 0 ? todos[ultimo] : null)) || {};
    setGuardando(null);
    if (motivo) setAviso(motivo);
  };
  // Marcar, sin preguntar: en pleno evento, un toque. Quitar, preguntando.
  // Solo el que toca (turnoDeMarcas), y nunca antes que la marca de antes.
  const tocar = (k, nombre) => {
    const id = todos[k];
    if (guardando || !tocable(k)) return;
    if (marcas[id]) {
      preguntar({ titulo: "¿Quitar la hora real?", texto: `${nombre}: ${horaDeReal(marcas[id])}`, alConfirmar: () => marcar(id, null) });
      return;
    }
    const hora = new Date().toISOString();
    const previa = ultimo >= 0 ? marcas[todos[ultimo]] : null;
    if (horaAnteriorALaPrevia(hora, previa)) {
      setAviso(AVISOS_TIEMPO_REAL.antes(horaDeReal(previa)));
      return;
    }
    marcar(id, hora);
  };

  return (
    <div data-cronograma-vertical className="rounded-lg px-4 pt-3 pb-4" style={{ background: C.tarjeta, border: `1px solid ${C.line}`, color: C.ink }}>
      <div className="flex items-center justify-between gap-3 mb-2 zurdo:flex-row-reverse">
        <span style={{ fontFamily: "'Fraunces', serif", fontSize: T.titulo, fontWeight: 600 }}>Cronograma</span>
        {puedeMarcar && !soloReal ? (
          <Boton variante={activo ? "principal" : "secundario"} tamano="pequeno" icono={Timer} aria-pressed={activo} onClick={() => setActivo(!activo)}>
            Tiempo real
          </Boton>
        ) : (
          <span className="uppercase text-xs whitespace-nowrap" style={{ color: C.gold, fontFamily: "'IBM Plex Mono', monospace", letterSpacing: "0.06em" }}>
            {duracionCorta(total)} en total
          </span>
        )}
      </div>
      <div className="relative">
        {/* La línea dorada que une los pasos, hasta el fin. */}
        <span aria-hidden className="absolute" style={{ left: HORA + HUECO + CIRCULO / 2 - 1, top: FILA / 2, bottom: enReal ? FILA / 2 : SOMBRA / 2 + 4, width: 2, background: C.gold, opacity: OP.secundario }} />
        {lista.map((b, i) => {
          const Icono = iconoDePaso(b.texto);
          const siguiente = i < lista.length - 1 ? ids[i + 1] : ID_FIN;
          const duro = enReal ? duracionRealMin(marcas[ids[i]], marcas[siguiente]) : null;
          return (
            <div key={i} data-paso-cronograma={i} className="relative" style={{ paddingBottom: 10 }}>
              <div className="flex items-center" style={{ minHeight: FILA }}>
                <span className="tabular-nums text-right flex-shrink-0" style={estiloHora}>
                  {horas[i]}
                </span>
                <span className="flex items-center justify-center flex-shrink-0" style={{ marginLeft: HUECO, width: CIRCULO }}>
                  {enReal ? (
                    <CirculoMarca marcado={Boolean(marcas[ids[i]])} tocable={tocable(i)} nombre={b.texto} ocupado={guardando === ids[i]} onTocar={() => tocar(i, b.texto)} />
                  ) : (
                    <span
                      className="flex items-center justify-center flex-shrink-0"
                      style={{ width: CIRCULO, height: CIRCULO, borderRadius: R.redondo, background: C.relleno, color: C.letraClara, border: `2px solid ${C.gold}`, ...estiloNumero }}
                    >
                      {i + 1}
                    </span>
                  )}
                </span>
                <span className="flex items-center justify-center flex-shrink-0" style={{ width: ICONO, marginLeft: 10 }}>
                  <Icono size={24} strokeWidth={1.5} style={{ color: C.gold }} aria-hidden />
                </span>
                <span className="min-w-0 truncate" style={{ marginLeft: 10, fontFamily: "'Fraunces', serif", fontSize: T.destacado }}>
                  {b.texto}
                </span>
                {enReal && marcas[ids[i]] && <HoraReal iso={marcas[ids[i]]} estimada={horas[i]} />}
              </div>
              {/* La sombra verde: lo que dura, a escala con el paso más largo. */}
              <div className="flex items-center" style={{ minHeight: SOMBRA + 2 }}>
                <span className="text-right flex-shrink-0 whitespace-nowrap self-start" style={{ width: HORA, fontSize: T.pequeno, color: C.charcoal, opacity: OP.secundario }}>
                  {duracionCorta(minutos[i])}
                </span>
                <span className="flex-1 min-w-0" style={{ marginLeft: HUECO + CIRCULO + 10 + (ICONO - 24) / 2 }}>
                  <span
                    data-sombra
                    className="block"
                    style={{ width: `${(100 * minutos[i]) / mayor}%`, minWidth: 6, height: SOMBRA, borderRadius: R.caja, background: COLOR_BARRA, opacity: OP.tenue }}
                  />
                  {/* Lo que duró de verdad, a la misma escala (sin pasar del ancho). */}
                  {duro !== null && (
                    <span data-duracion-real className="flex items-center gap-1.5 mt-1">
                      <span className="block flex-shrink-0" style={{ width: `${Math.min(100, (100 * duro) / mayor)}%`, maxWidth: "75%", minWidth: 6, height: 4, borderRadius: R.caja, background: C.gold }} />
                      <span className="whitespace-nowrap" style={{ fontSize: T.micro, color: C.gold }}>
                        real {duracionCorta(duro)}
                      </span>
                    </span>
                  )}
                </span>
              </div>
            </div>
          );
        })}
        {/* El fin: estimado; con «Tiempo real», también el de verdad. */}
        <div className="flex items-center" style={{ minHeight: enReal ? FILA : 20 }} data-fin-cronograma>
          <span className="tabular-nums text-right flex-shrink-0" style={estiloHora}>
            {fin}
          </span>
          {enReal ? (
            <>
              <span className="flex items-center justify-center flex-shrink-0" style={{ marginLeft: HUECO, width: CIRCULO }}>
                <CirculoMarca marcado={Boolean(marcas[ID_FIN])} tocable={tocable(todos.length - 1)} nombre="el fin" ocupado={guardando === ID_FIN} onTocar={() => tocar(todos.length - 1, "Fin")} />
              </span>
              <span style={{ marginLeft: 10, fontSize: T.normal, fontStyle: "italic", color: C.charcoal, opacity: OP.secundario }}>Fin real</span>
              {marcas[ID_FIN] && <HoraReal iso={marcas[ID_FIN]} estimada={fin} />}
            </>
          ) : (
            <>
              <span aria-hidden className="flex-shrink-0" style={{ marginLeft: HUECO + CIRCULO / 2 - 6, width: 12, height: 12, borderRadius: R.redondo, background: C.gold }} />
              <span style={{ marginLeft: CIRCULO / 2 + 6, fontSize: T.normal, fontStyle: "italic", color: C.charcoal, opacity: OP.secundario }}>Fin estimado</span>
            </>
          )}
        </div>
      </div>
      {enReal && (
        <>
          {!abierto && (
            <p data-marcas-cerradas className="text-sm mt-2" style={{ color: C.charcoal }}>
              {AVISOS_TIEMPO_REAL.fueraDeDia}
            </p>
          )}
          {aviso && <LineaAviso className="text-sm mt-2">{aviso}</LineaAviso>}
          <details className="mt-3 text-xs" style={{ color: C.charcoal }}>
            <summary className="cursor-pointer" style={{ opacity: OP.secundario }}>
              Cómo se marca
            </summary>
            <p className="mt-1" style={{ opacity: OP.secundario }}>
              Toca el círculo de cada paso cuando empiece de verdad: se apunta la hora de tu móvil. Van en orden: solo se puede marcar el siguiente
              (si un paso no se hizo, márcalo justo antes del siguiente). Para corregir, se quita la última marca (pregunta antes). Al final, «Fin
              real», para saber lo que duró el último paso. La línea dorada es lo que duró de verdad; la sombra verde, lo que se estimó. Se marca
              solo el día del evento (hasta las 12 del día siguiente) o en Modo Pruebas; si dos personas marcan a la vez, vale la primera.
            </p>
          </details>
        </>
      )}
      {ventanaPregunta}
    </div>
  );
}
