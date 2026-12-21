// El marcador de la entrada (v115, lib/marcadorPantalla.js), el boceto que
// él eligió (D4 y D5, «las dos opciones disponibles… un selector para
// elegir»): a la izquierda, uno encima del otro, «Ya están» y «Faltan»
// cada uno en su recuadro, con relleno (D4) o solo el borde (D5); a la
// derecha, en tres columnas, una pastilla por familia, de la A a la Z, que
// se rellena de verde según llega la familia, con «1/4» (v122.3), y entera
// cuando están todos.
//
// Se dibuja en un lienzo fijo de 1920 × 1080 (la tele) que se escala
// entero a la pantalla. En vertical, solo los dos números: las pastillas
// no se leerían. Se pone y se quita desde Multimedia → Vídeo (v115.2).
import { useEffect, useRef, useState } from "react";
import { C, R } from "../theme";
import { cuentaLlegadas } from "../lib/invitados";
import { familiasEnLaEntrada, llegadaFamilia, cifraLlegada, estiloValido, ESTILOS_MARCADOR } from "../lib/marcadorPantalla";

// escala-libre: el lienzo de la tele y las medidas del boceto aprobado, en
// sus puntos (1920 × 1080); no son medidas de la app. Las pastillas, en la
// esquina de la derecha, para que los números crezcan (él, v115.1: «alinea
// a la esquina para agrandar más los números»).
const ANCHO = 1920;
const ALTO = 1080;
const NUMEROS = 760; // el ancho de la columna de los números
const CAJA = { ancho: 680, aire: 60, rotulo: 64, numero: 320, arriba: 26, abajo: 34, hueco: 14, canto: 3, espacio: 5 };
const LISTA = { columnas: 3, margen: 12, derecha: 12, fila: 8, columna: 12, letra: 24, alto: 0.62, canto: 2, relleno: 12 };
const CAMBIO = "border-color .6s ease";
const RELLENO = "clip-path .6s ease";
const MONO = "'IBM Plex Mono', monospace";
const SERIF = "'Fraunces', serif";

// Lo que mide la pantalla.
function useMedida(ref) {
  const [medida, setMedida] = useState({ ancho: 0, alto: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const medir = () => setMedida({ ancho: el.clientWidth, alto: el.clientHeight });
    medir();
    const win = el.ownerDocument?.defaultView || window;
    if (win.ResizeObserver) {
      const vigia = new win.ResizeObserver(medir);
      vigia.observe(el);
      return () => vigia.disconnect();
    }
    win.addEventListener("resize", medir);
    return () => win.removeEventListener("resize", medir);
  }, [ref]);
  return medida;
}

// Un número en su recuadro.
function Contador({ etiqueta, valor, color, relleno }) {
  return (
    <div
      className="flex flex-col items-center"
      style={{
        width: CAJA.ancho,
        padding: `${CAJA.arriba}px 0 ${CAJA.abajo}px`,
        gap: CAJA.hueco,
        border: `${CAJA.canto}px solid ${color}`,
        borderRadius: R.caja,
        background: relleno ? color : C.champanPastel,
        boxSizing: "border-box",
      }}
    >
      <span style={{ fontFamily: MONO, fontSize: CAJA.rotulo, letterSpacing: CAJA.espacio, textTransform: "uppercase", lineHeight: 1.2, color: relleno ? C.champanPastel : color }}>
        {etiqueta}
      </span>
      <span data-marcador={etiqueta} style={{ fontFamily: SERIF, fontWeight: 700, fontSize: CAJA.numero, lineHeight: 1, color: relleno ? C.champanPastel : color }}>
        {valor}
      </span>
    </div>
  );
}

function Numeros({ yaEstan, faltan, relleno }) {
  return (
    <div className="absolute left-0 top-0 bottom-0 flex flex-col items-center justify-center" style={{ width: NUMEROS, gap: CAJA.aire }}>
      <Contador etiqueta="Ya están" valor={yaEstan} color={C.ink} relleno={relleno} />
      <Contador etiqueta="Faltan" valor={faltan} color={C.peligro} relleno={relleno} />
    </div>
  );
}

// La pastilla de una familia: champán como en Acomodación; se va
// rellenando de verde según llega la familia (v122.3, él: «los números son
// instantáneos, los nombres no»: a medias solo cambiaba el borde y «2/3», y
// en la tele parecía quieta), y entera en verde cuando están todos. Dos
// capas con el mismo texto: encima, la verde, recortada a lo que ha
// llegado; el nombre se lee igual sobre las dos partes.
function Pastilla({ familia, letra }) {
  const llegada = llegadaFamilia(familia);
  const parte = familia.cuantos > 0 ? Math.min(1, familia.llegados / familia.cuantos) : 0;
  const contenido = (
    <>
      <span className="truncate min-w-0">{familia.nombre}</span>
      <b style={{ fontFamily: SERIF, fontWeight: 700, flexShrink: 0 }}>{cifraLlegada(familia)}</b>
    </>
  );
  const capa = { position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "space-between", gap: LISTA.columna, padding: `0 ${LISTA.relleno}px` };
  return (
    <div
      data-pastilla-llegada={llegada}
      data-familia-marcador={familia.nombre}
      className="relative min-w-0"
      style={{
        borderRadius: R.caja,
        border: `${LISTA.canto}px solid ${llegada === "fuera" ? C.gold : C.ink}`,
        background: C.goldClaro,
        color: C.ink,
        fontFamily: "'Inter', sans-serif",
        fontSize: letra,
        fontWeight: llegada === "dentro" ? 600 : 500,
        whiteSpace: "nowrap",
        overflow: "hidden",
        boxSizing: "border-box",
        transition: CAMBIO,
      }}
    >
      <div data-capa-pastilla style={capa}>
        {contenido}
      </div>
      <div
        aria-hidden
        data-relleno-llegada={Math.round(parte * 100)}
        style={{ ...capa, background: C.relleno, color: C.goldClaro, clipPath: `inset(0 ${100 - parte * 100}% 0 0)`, transition: RELLENO }}
      >
        {contenido}
      </div>
    </div>
  );
}

function Pastillas({ familias }) {
  const filas = Math.max(1, Math.ceil(familias.length / LISTA.columnas));
  // La letra, la del boceto si caben; con más familias, más pequeña.
  const altoFila = (ALTO - 2 * LISTA.margen - (filas - 1) * LISTA.fila) / filas;
  const letra = Math.min(LISTA.letra, Math.floor(altoFila * LISTA.alto));
  return (
    <div
      className="absolute top-0 bottom-0 grid"
      style={{
        left: NUMEROS,
        right: 0,
        padding: `${LISTA.margen}px ${LISTA.derecha}px ${LISTA.margen}px 0`,
        gridTemplateColumns: `repeat(${LISTA.columnas}, minmax(0, 1fr))`,
        gridTemplateRows: `repeat(${filas}, minmax(0, 1fr))`,
        gridAutoFlow: "column",
        gap: `${LISTA.fila}px ${LISTA.columna}px`,
      }}
    >
      {familias.map((f) => (
        <Pastilla key={f.clave} familia={f} letra={letra} />
      ))}
    </div>
  );
}

// `estilo`: ESTILOS_MARCADOR (con relleno o solo el borde).
export function MarcadorEntrada({ invitados, evento, estilo }) {
  const caja = useRef(null);
  const { ancho, alto } = useMedida(caja);
  const { yaEstan, faltan } = cuentaLlegadas(invitados, evento);
  const familias = familiasEnLaEntrada(invitados, evento);
  const relleno = estiloValido(estilo) === ESTILOS_MARCADOR.RELLENO;
  const vertical = alto > ancho;
  const lienzo = vertical ? { ancho: NUMEROS, alto: ALTO } : { ancho: ANCHO, alto: ALTO };
  const escala = ancho && alto ? Math.min(ancho / lienzo.ancho, alto / lienzo.alto) : 1;

  return (
    <div ref={caja} className="absolute inset-0 overflow-hidden" style={{ background: C.paper }} data-marcador-entrada={relleno ? "relleno" : "borde"}>
      <div
        className="absolute"
        style={{ left: "50%", top: "50%", width: lienzo.ancho, height: lienzo.alto, transform: `translate(-50%, -50%) scale(${escala})` }}
      >
        <Numeros yaEstan={yaEstan} faltan={faltan} relleno={relleno} />
        {!vertical && <Pastillas familias={familias} />}
      </div>
    </div>
  );
}
