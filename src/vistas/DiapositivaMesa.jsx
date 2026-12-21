// Una diapositiva de la llamada a las mesas (v114, lib/llamadaMesas.js), el
// boceto que él aprobó: a la izquierda, en verde, «MESA», el número en el
// círculo dorado de la tarjeta QR de la mesa (CIRCULO_MESA, theme.js) y la
// mesa con todas sus sillas y «los de aquí / sitios», como en la lista para
// acomodadores; a la derecha, en champán, las familias: el apellido en
// negrita y los nombres en letra normal (él: «apellido negrita, nombre»),
// con los dos puntos de la invitación (él: «:, OK»). El logo, en la esquina.
// La del EQUIPO, igual, con el número de su mesa delante de cada familia.
//
// Se dibuja en un lienzo fijo de 1600 × 900 (16:9, la tele) que se escala
// entero a la pantalla: así sale igual en cualquier ordenador. Si las
// familias no caben, la letra baja hasta que caben, siempre en una línea.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { C, R, CIRCULO_MESA } from "../theme";
import { textoOtras } from "../lib/llamadaMesas";
import { SillasMesa } from "../components/SillasMesa";

// escala-libre: el lienzo de la tele y las medidas del boceto aprobado, en
// sus puntos (1600 × 900); no son medidas de la app.
const ANCHO = 1600;
const ALTO = 900;
const PANEL = 560; // el verde de la izquierda
const LETRA = { mesa: 52, maxima: 56, minima: 26, paso: 2, interlineado: 1.6, equipo: 64, alFinal: 60 };
// El círculo de la tarjeta QR, a 2,5 veces; su centro, a 335 del borde.
const VECES = 2.5;
const CIRCULO = { centro: 335, radio: CIRCULO_MESA.radio * VECES, canto: CIRCULO_MESA.canto * VECES, letra: CIRCULO_MESA.letra * VECES };
// En la lista del EQUIPO, delante de cada familia: del alto de la línea, y
// la cifra algo menor que en la tarjeta, para que quepan dos («13»).
const CIRCULO_EQUIPO = { diametro: "1.2em", letra: "0.6em" };
const MESA_DIBUJO = { centro: 650, diametro: 220, silla: 0.075, letra: 0.22 };
const LISTA = { izquierda: 640, derecha: 80, arriba: 80, abajo: 140 };
const LOGO = { ancho: 120, derecha: 30, abajo: 34 };
const OTRAS = "0.6em"; // «también mesa 10», más pequeño
const FUNDIDO = 500;
const SERIF = "'Fraunces', serif";

// Lo que cabe en la ventana sin deformar: el lienzo entero, centrado.
function medirEscala() {
  return Math.min(window.innerWidth / ANCHO, window.innerHeight / ALTO) || 1;
}
function useEscala() {
  const [escala, setEscala] = useState(medirEscala);
  useEffect(() => {
    const alCambiar = () => setEscala(medirEscala());
    window.addEventListener("resize", alCambiar);
    return () => window.removeEventListener("resize", alCambiar);
  }, []);
  return escala;
}

// La letra más grande con la que caben todas las familias, cada una en su
// línea: empieza en la del boceto y baja de 2 en 2 mientras sobre algo. Se
// vuelve a medir cuando terminan de llegar las letras (Fraunces).
function useLetraQueCabe(caja, clave) {
  const [letra, setLetra] = useState(LETRA.maxima);
  const [letrasListas, setLetrasListas] = useState(0);
  useEffect(() => {
    let vivo = true;
    document.fonts?.ready?.then(() => vivo && setLetrasListas((n) => n + 1)).catch(() => {});
    return () => {
      vivo = false;
    };
  }, []);
  useLayoutEffect(() => setLetra(LETRA.maxima), [clave, letrasListas]);
  useLayoutEffect(() => {
    const el = caja.current;
    if (!el || letra <= LETRA.minima) return;
    const sobra = el.scrollHeight > el.clientHeight + 1 || [...el.children].some((l) => l.scrollWidth > el.clientWidth + 1);
    if (sobra) setLetra((l) => Math.max(LETRA.minima, l - LETRA.paso));
  }, [caja, letra, clave, letrasListas]);
  return letra;
}

// El número de una mesa en el círculo dorado de la tarjeta QR.
function Circulo({ numero, diametro, canto, letra }) {
  return (
    <span
      className="flex items-center justify-center shrink-0"
      style={{
        width: diametro,
        height: diametro,
        borderRadius: R.redondo,
        background: C.goldClaro,
        border: `${canto}px solid ${C.gold}`,
        color: C.ink,
        fontFamily: SERIF,
        fontWeight: 600,
        fontSize: letra,
        lineHeight: 1,
        boxSizing: "border-box",
      }}
    >
      {numero}
    </span>
  );
}

// La mesa con todas sus sillas y «los de aquí / sitios» en medio (como en
// la lista para acomodadores, lib/pdfAcomodadores.js). Las sillas, como
// en el Plano de Acomodación (v119.3, él: antes eran puntos): la misma
// pieza, SillasMesa, en dorado sobre el verde.
function MesaConSillas({ aqui, sitios }) {
  const d = MESA_DIBUJO.diametro;
  const silla = d * MESA_DIBUJO.silla;
  const lado = d + 2 * silla;
  const c = lado / 2;
  const radioMesa = d / 2 - silla * 2.2;
  return (
    <svg width={lado} height={lado} viewBox={`0 0 ${lado} ${lado}`} aria-hidden data-mesa-sillas={`${aqui}/${sitios}`}>
      <SillasMesa centro={c} radioMesa={radioMesa} sillas={sitios} relleno={C.goldClaro} borde={C.gold} grueso={radioMesa / 21} />
      <circle cx={c} cy={c} r={radioMesa} fill={C.champanPastel} />
      <text x={c} y={c} textAnchor="middle" dominantBaseline="central" fill={C.ink} style={{ font: `700 ${d * MESA_DIBUJO.letra}px Helvetica, Arial, sans-serif` }}>
        {`${aqui}/${sitios}`}
      </text>
    </svg>
  );
}

function PanelMesa({ d }) {
  const lado = MESA_DIBUJO.diametro * (1 + 2 * MESA_DIBUJO.silla);
  return (
    <>
      <span className="absolute left-0 right-0 text-center" style={{ top: 150 - LETRA.mesa * 0.78, fontFamily: SERIF, fontWeight: 600, fontSize: LETRA.mesa, color: C.champan, lineHeight: 1 }}>
        MESA
      </span>
      <span className="absolute" style={{ left: PANEL / 2 - CIRCULO.radio, top: CIRCULO.centro - CIRCULO.radio }} data-numero-mesa={d.numero}>
        <Circulo numero={d.numero} diametro={2 * CIRCULO.radio} canto={CIRCULO.canto} letra={CIRCULO.letra} />
      </span>
      <span className="absolute left-0 right-0 flex justify-center" style={{ top: MESA_DIBUJO.centro - lado / 2 }}>
        <MesaConSillas {...d.cuenta} />
      </span>
    </>
  );
}

function PanelEquipo() {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center" style={{ gap: LETRA.mesa / 2 }}>
      <span style={{ fontFamily: SERIF, fontWeight: 600, fontSize: LETRA.equipo, letterSpacing: "0.06em", color: C.champan, lineHeight: 1 }}>EQUIPO</span>
      <span style={{ fontFamily: "'Alex Brush', cursive", fontSize: LETRA.alFinal, color: C.goldClaro, lineHeight: 1.2 }}>se sientan al final</span>
    </div>
  );
}

export function DiapositivaMesa({ d }) {
  const escala = useEscala();
  const lienzo = useRef(null);
  const caja = useRef(null);
  const clave = d.equipo ? "equipo" : `mesa-${d.numero}`;
  const letra = useLetraQueCabe(caja, `${clave}-${d.familias.map((f) => f.clave).join()}`);
  // Cada diapositiva entra con un fundido.
  useEffect(() => {
    lienzo.current?.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: FUNDIDO, easing: "ease" });
  }, [clave]);

  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: C.negro }} data-diapositiva={clave}>
      <div
        ref={lienzo}
        className="absolute"
        style={{ left: "50%", top: "50%", width: ANCHO, height: ALTO, transform: `translate(-50%, -50%) scale(${escala})`, background: C.champanPastel }}
      >
        <div className="absolute left-0 top-0 bottom-0" style={{ width: PANEL, background: C.relleno }}>
          {d.equipo ? <PanelEquipo /> : <PanelMesa d={d} />}
        </div>

        <div
          ref={caja}
          className="absolute flex flex-col justify-center"
          style={{ left: LISTA.izquierda, right: LISTA.derecha, top: LISTA.arriba, bottom: LISTA.abajo, fontFamily: SERIF, fontSize: letra, lineHeight: LETRA.interlineado, color: C.ink, overflow: "hidden" }}
        >
          {d.familias.map((f) => (
            <p key={f.clave} className="flex items-center" style={{ whiteSpace: "nowrap", gap: "0.3em" }} data-familia-pantalla>
              {d.equipo && <Circulo numero={f.mesa} diametro={CIRCULO_EQUIPO.diametro} canto={Math.max(2, letra * 0.045)} letra={CIRCULO_EQUIPO.letra} />}
              <span>
                <span style={{ fontWeight: 700 }}>{f.apellido}</span> <span style={{ fontWeight: 400 }}>{f.nombres}</span>
                {f.otras.length > 0 && <span style={{ fontWeight: 400, color: C.champanTinta, fontSize: OTRAS }}> · {textoOtras(f.otras)}</span>}
              </span>
            </p>
          ))}
        </div>

        <img src="/logo-evento.png" alt="" className="absolute" style={{ width: LOGO.ancho, right: LOGO.derecha, bottom: LOGO.abajo }} />
      </div>
    </div>
  );
}
