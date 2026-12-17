// La barra de ventanas del móvil (él, v57, con su propio boceto): abajo,
// del lado del pulgar, un cuadradito con el icono de cada ventana abierta
// y una casita para volver al inicio. Se ve una sola a la vez; tocar un
// cuadradito la pone delante. Sin palabras: solo iconos.
//
// Encima de cada cuadradito, su X para cerrarla (la de toda la app,
// BotonQuitar: se ve pequeña y el dedo acierta en 44px). Va ENCIMA y
// separada, no en la esquina: así tocar el icono nunca le da a la X sin
// querer. Y si se le da, pregunta antes.
//
// Si no caben (él, v90.4: todas las ventanas van a la barra), la fila se
// desliza de lado con el dedo. En el lado que esconde alguna, una flecha
// dorada con cuántas (v116.1, él: «‹ 2»; sustituye al difuminado del
// borde): tocarla desliza la fila hasta ellas. La casita, quieta en la
// esquina del pulgar (él, v90.5: «el icono inicio no debería moverse»).
// Tocar el cuadradito de la ventana que ya está delante la minimiza
// (v116.1): se va al inicio, como con la casita, sin cerrarla.
//
// Los iconos, ESCONDIDOS (v116.4, él: «esconder los iconos y que solo
// aparezcan cuando yo pincho esa flecha… un submenú que está ahí
// escondido»): con ventanas abiertas, en la esquina del pulgar solo se ve
// la flecha «« 3» (cuántas hay). Tocarla saca las ventanas y la casita; la
// flecha se queda quieta y pasa a «»», que las vuelve a esconder. Al elegir
// una (o la casita), se esconden solas, como un submenú. Equipo, también
// dentro (v116.6, él: «el icono de acomodador colaborador es otro icono
// más»), haya ventanas o no; y la cuenta es de todos los iconos que salen.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Home } from "lucide-react";
import { Boton } from "./Boton";
import { BotonQuitar, TAMANO_BOTON_QUITAR } from "./PreguntaSeguridad";
import { C, T } from "../theme";
import { ICONOS_VENTANAS } from "../lib/iconosVentanas";
import { useSinGuardar, PREGUNTA_DESCARTAR } from "../lib/cambiosSinGuardar";
import { ContextoCapaBarra } from "../lib/capaBarra";

// Al menos 44, el mínimo del dedo; algo más, que se usa de pie y deprisa.
export const TAM_CUADRITO = 52;
const CONTORNO_CUADRITO = 2;
const SEPARACION_ABAJO = 16;
// De la X al cuadradito: la zona de toque de la X (44) no llega al icono.
const HUECO_X = 14;
// Entre cuadradito y cuadradito.
const GAP = 12;
// Lo que la barra tapa por abajo: el contenido de detrás deja ese hueco.
export const ALTO_BARRA = SEPARACION_ABAJO + TAM_CUADRITO + HUECO_X + TAMANO_BOTON_QUITAR + 12;
// Las capas (él, v74.5: «el sello y el botón son para verlos al abrir; con
// una ventana abierta no son útiles, y ella tiene que poder agrandarse»):
// - con ventanas de la barra abiertas (el móvil), la barra va por encima de
//   todo, para poder cambiar de una a otra, y deja su hueco abajo;
// - sin ellas, la barra (solo Equipo) y el sello de los días van en la capa
//   del inicio: por encima del formulario a pantalla entera (CapaBarra, 40)
//   y DEBAJO de las ventanas flotantes (desde 51), que pueden taparlos y
//   bajar hasta abajo del todo.
export const Z_BARRA = 10000;
export const Z_INICIO = 45;

// Las ventanas que pueden ir en la barra. El icono, el del menú; el
// nombre, para su X («¿Cerrar Contabilidad?») y para quien no ve el icono.
// Las del anfitrión viven en VistaAnfitrion: Contabilidad e Invitaciones
// desde v90.3 (él: «no hay un icono en el pie como sí pasa con otras
// ventanas») y todas las demás desde v90.4 (él, opción A: todas, y la
// barra se desliza si no caben).
const NOMBRES_DEL_ANFITRION = {
  aniversarios: "Aniversarios",
  "avisar-equipo": "Avisar al equipo",
  "colaboradores-datos": "Datos de colaboradores",
  cuentas: "Contabilidad",
  diaEvento: "Día del evento",
  invitaciones: "Invitaciones",
  invitados: "Lista de invitados",
  mesas: "Acomodación",
  "nuevo-invitado": "Nuevo invitado",
  permisos: "Permisos",
  progreso: "Progreso",
  // Se abre desde «Día del evento» (v109.2).
  tiempoReal: "Tiempo real",
  versiones: "Versiones",
  "config-datos-evento": "Datos del evento",
  "config-modo-local": "Modo local",
  "config-modo-pruebas": "Modo pruebas",
  "config-zona-reinicio": "Reinicios",
  "config-zona-peligro": "Borrado total",
};
export const VENTANAS_DEL_ANFITRION = Object.keys(NOMBRES_DEL_ANFITRION);
export const VENTANAS_MOVIL = {
  formulario: { clave: "formulario", titulo: "Formulario", icono: ICONOS_VENTANAS.formulario },
  musica: { clave: "musica", titulo: "Multimedia", icono: ICONOS_VENTANAS.musicaEvento },
  ...Object.fromEntries(
    Object.entries(NOMBRES_DEL_ANFITRION).map(([clave, titulo]) => [clave, { clave, titulo, icono: ICONOS_VENTANAS[clave] }])
  ),
};
const INICIO = { clave: "inicio", titulo: "Inicio", icono: Home };
// Lo que la fila deslizante deja alrededor de los cuadraditos: arriba, la
// zona de toque de la X (44 px aunque se vea de 24, index.css); a los lados
// y abajo, su sombra. Sin ello, el deslizamiento los recortaría.
const RELLENO_FILA = { arriba: 10, lado: 4, abajo: 4 };
// La flecha de las escondidas: estrecha, del alto del cuadradito.
const ANCHO_FLECHA = 30;

// Cuántos cuadraditos esconde cada lado de la fila: los que tienen el
// centro fuera de lo que se ve. `fila` y cada pieza, sus rectángulos.
export function contarEscondidas(fila, piezas) {
  let antes = 0;
  let despues = 0;
  for (const p of piezas) {
    const centro = (p.left + p.right) / 2;
    if (centro < fila.left) antes++;
    else if (centro > fila.right) despues++;
  }
  return { antes, despues };
}
const IconoEquipo = ICONOS_VENTANAS.equipo;

// `onEquipo` (él, v73.3): el cuadradito de Equipo. Así la barra está
// siempre (en el inicio del anfitrión y en el del colaborador), y frente a
// ella, del otro lado, el sello de los días. Desde v116.6, dentro del
// submenú, junto a la casita, haya ventanas o no.
export function BarraVentanas({ abiertas, delante, onElegir, onCerrar, onEquipo }) {
  // Con algo escrito sin guardar, su X pregunta si se descarta (v61.2).
  const haySinGuardar = useSinGuardar();
  const conVentanas = abiertas.length > 0;
  // Mientras se ve, las ventanas flotantes dejan su hueco abajo.
  // Solo con ventanas de la barra: con Equipo solo, las ventanas flotantes
  // pueden bajar hasta abajo y taparlo (Z_INICIO).
  useEffect(() => {
    if (!conVentanas) return undefined;
    const raiz = document.documentElement;
    raiz.style.setProperty("--hueco-barra-ventanas", `${ALTO_BARRA}px`);
    return () => raiz.style.removeProperty("--hueco-barra-ventanas");
  }, [conVentanas]);
  const ventanas = abiertas.map((clave) => VENTANAS_MOVIL[clave]).filter(Boolean);
  // El submenú: escondido salvo al tocar la flecha (v116.4).
  const [desplegada, setDesplegada] = useState(false);
  // Al cerrar la última ventana, el submenú se recoge.
  useEffect(() => {
    if (!conVentanas) setDesplegada(false);
  }, [conVentanas]);
  // Todos los iconos que esconde: las ventanas, la casita (con ventanas) y
  // Equipo (v116.6).
  const cuantos = ventanas.length + (conVentanas ? 1 : 0) + (onEquipo ? 1 : 0);
  const abrirEquipo = () => {
    setDesplegada(false);
    onEquipo();
  };
  // Elegir una ventana (o la casita) la pone delante y esconde el submenú.
  const elegir = (clave) => {
    setDesplegada(false);
    onElegir(clave);
  };

  // La fila que se desliza: qué lado esconde algún cuadradito.
  const fila = useRef(null);
  const [escondidas, setEscondidas] = useState({ antes: 0, despues: 0 });
  const medir = () => {
    const el = fila.current;
    if (!el) return setEscondidas((e) => (e.antes || e.despues ? { antes: 0, despues: 0 } : e));
    const { antes, despues } = contarEscondidas(el.getBoundingClientRect(), [...el.children].map((h) => h.getBoundingClientRect()));
    setEscondidas((e) => (e.antes === antes && e.despues === despues ? e : { antes, despues }));
  };
  // Al salir o irse una flecha, la fila cambia de ancho: se vuelve a contar.
  useLayoutEffect(medir, [escondidas.antes > 0, escondidas.despues > 0]);
  // La flecha desliza la fila casi un ancho entero hacia ese lado.
  const deslizar = (lado) => {
    const el = fila.current;
    if (!el) return;
    const destino = el.scrollLeft + lado * Math.max(TAM_CUADRITO, el.clientWidth - TAM_CUADRITO);
    if (typeof el.scrollTo === "function") el.scrollTo({ left: destino, behavior: "smooth" });
    else el.scrollLeft = destino;
    medir();
  };
  // La que se pone delante (la recién abierta, sobre todo), siempre a la
  // vista: si quedaba escondida, la fila se desliza hasta ella.
  useLayoutEffect(() => {
    const el = fila.current;
    const pieza = el?.querySelector('[aria-pressed="true"]')?.parentElement;
    if (pieza) {
      const f = el.getBoundingClientRect();
      const p = pieza.getBoundingClientRect();
      if (p.left < f.left) el.scrollLeft -= f.left - p.left + RELLENO_FILA.lado;
      else if (p.right > f.right) el.scrollLeft += p.right - f.right + RELLENO_FILA.lado;
    }
    medir();
  }, [delante, abiertas.length, desplegada]);
  useEffect(() => {
    window.addEventListener("resize", medir);
    return () => window.removeEventListener("resize", medir);
  }, []);

  return (
    <div
      className="fixed left-0 right-0 flex justify-end zurdo:justify-start px-4 pointer-events-none"
      // Por encima de todo, también de las ventanas flotantes: tiene que
      // poder tocarse con una abierta. Ellas se acortan para no quedar
      // debajo (--hueco-barra-ventanas, en VentanaFlotante.jsx).
      style={{ bottom: SEPARACION_ABAJO - RELLENO_FILA.abajo, zIndex: conVentanas ? Z_BARRA : Z_INICIO }}
    >
      <div className="relative flex items-end min-w-0" style={{ gap: GAP - RELLENO_FILA.lado }}>
        {/* Sin halo detrás (v115.6, él: el difuminado «es excesivo… quitar
            difuminado y poner contorno dorado más grueso»): sobre Multimedia,
            oscura, era una mancha blanca. Se leen por su contorno. */}
        {conVentanas && desplegada && escondidas.antes > 0 && <Flecha lado={-1} cuantas={escondidas.antes} onClick={() => deslizar(-1)} />}
        {conVentanas && desplegada && (
          <div
            ref={fila}
            data-fila-ventanas
            onScroll={medir}
            className="relative flex items-end min-w-0 overflow-x-auto pointer-events-auto"
            style={{
              gap: GAP,
              padding: `${RELLENO_FILA.arriba}px ${RELLENO_FILA.lado}px ${RELLENO_FILA.abajo}px`,
              scrollbarWidth: "none",
              overscrollBehavior: "contain",
            }}
          >
            {ventanas.map(({ clave, titulo, icono }) => (
              <div key={clave} className="flex flex-col items-center flex-shrink-0" style={{ gap: HUECO_X }}>
                <BotonQuitar
                  titulo={`Cerrar ${titulo}`}
                  pregunta={haySinGuardar(clave) ? PREGUNTA_DESCARTAR : { titulo: `¿Cerrar ${titulo}?`, rotulo: "Sí", peligro: false }}
                  onClick={() => onCerrar(clave)}
                />
                {/* La de delante, tocada otra vez, se minimiza (v116.1). */}
                <Cuadradito
                  titulo={titulo}
                  icono={icono}
                  delante={clave === delante}
                  onClick={() => elegir(clave === delante ? INICIO.clave : clave)}
                />
              </div>
            ))}
          </div>
        )}
        {conVentanas && desplegada && escondidas.despues > 0 && <Flecha lado={1} cuantas={escondidas.despues} onClick={() => deslizar(1)} />}
        {/* En la esquina del pulgar, quieto, fuera de la fila que se
            desliza: el último (derecha) y, para el zurdo, el primero
            (izquierda). Con ventanas, la casita para volver al inicio (sin
            X); sin ellas, Equipo (él, v90.5: «solo visible si no hay
            ventanas abiertas»). */}
        {/* La flecha del submenú, en la misma esquina y quieta: abierto,
            la casita va a su lado, por dentro (zurdo: en espejo). */}
        {(conVentanas || onEquipo) && (
          <div
            className="relative flex items-end flex-shrink-0 pointer-events-auto order-last zurdo:order-first zurdo:flex-row-reverse"
            style={{ gap: GAP, padding: `0 ${RELLENO_FILA.lado}px ${RELLENO_FILA.abajo}px` }}
          >
            {desplegada && onEquipo && <Cuadradito titulo="Equipo" icono={IconoEquipo} onClick={abrirEquipo} />}
            {desplegada && conVentanas && (
              <Cuadradito titulo={INICIO.titulo} icono={INICIO.icono} delante={delante === INICIO.clave} onClick={() => elegir(INICIO.clave)} />
            )}
            <FlechaSubmenu abierta={desplegada} cuantas={cuantos} onClick={() => setDesplegada((d) => !d)} />
          </div>
        )}
      </div>
    </div>
  );
}

// La flecha del lado que esconde ventanas, con cuántas (v116.1): del alto
// del cuadradito, más estrecha, con el mismo contorno dorado.
function Flecha({ lado, cuantas, onClick }) {
  const Icono = lado < 0 ? ChevronLeft : ChevronRight;
  const titulo = `${cuantas === 1 ? "1 ventana más" : `${cuantas} ventanas más`} a la ${lado < 0 ? "izquierda" : "derecha"}`;
  return (
    <div className="flex-shrink-0 pointer-events-auto" style={{ paddingBottom: RELLENO_FILA.abajo }}>
      <Boton
        variante="secundario"
        titulo={titulo}
        aria-label={titulo}
        data-flecha-ventanas={lado < 0 ? "antes" : "despues"}
        onClick={onClick}
        style={{ width: ANCHO_FLECHA, height: TAM_CUADRITO, padding: 0, gap: 0, flexDirection: "column", border: `${CONTORNO_CUADRITO}px solid ${C.gold}`, background: C.paper }}
      >
        <Icono size={20} strokeWidth={2.6} />
        <span style={{ fontSize: T.pequeno, fontWeight: 700, lineHeight: 1 }}>{cuantas}</span>
      </Boton>
    </div>
  );
}

// La flecha del submenú (v116.4): cerrado, «« 4» (los iconos que esconde);
// abierto, «»», para esconderlos. Para el zurdo, en espejo.
function FlechaSubmenu({ abierta, cuantas, onClick }) {
  const Icono = abierta ? ChevronsRight : ChevronsLeft;
  const titulo = abierta ? "Esconder los iconos" : cuantas === 1 ? "Ver el icono escondido" : `Ver los ${cuantas} iconos escondidos`;
  return (
    <Boton
      variante="secundario"
      titulo={titulo}
      aria-label={titulo}
      aria-expanded={abierta}
      data-flecha-submenu
      onClick={onClick}
      style={{ width: ANCHO_FLECHA, height: TAM_CUADRITO, padding: 0, gap: 0, flexDirection: "column", border: `${CONTORNO_CUADRITO}px solid ${C.gold}`, background: C.paper }}
    >
      <Icono size={20} strokeWidth={2.6} className="zurdo:rotate-180" />
      {!abierta && <span style={{ fontSize: T.pequeno, fontWeight: 700, lineHeight: 1 }}>{cuantas}</span>}
    </Boton>
  );
}

// Un cuadradito de la barra: el que está delante, en verde (principal); los
// demás, sobre fondo opaco, que la barra flota encima del contenido. Todos
// con su contorno dorado grueso, que los despega de lo que haya detrás,
// claro u oscuro (v115.6).
// `delante` undefined (Equipo): no es una ventana, no lleva aria-pressed.
function Cuadradito({ titulo, icono: Icono, delante, onClick }) {
  return (
    <Boton
      variante={delante ? "principal" : "secundario"}
      titulo={titulo}
      aria-label={titulo}
      aria-pressed={delante}
      onClick={onClick}
      style={{ width: TAM_CUADRITO, height: TAM_CUADRITO, padding: 0, border: `${CONTORNO_CUADRITO}px solid ${C.gold}`, ...(delante ? {} : { background: C.paper }) }}
    >
      <Icono size={26} />
    </Boton>
  );
}

// Una ventana de la barra, a pantalla entera: de arriba hasta la barra.
// Fuera de la barra (el ordenador) no envuelve nada. La que no está
// delante se oculta sin desmontarse: no pierde lo escrito ni la conexión.
// `marco`: una ventana de la app (el formulario) llega hasta abajo del todo,
// con un poco de margen a los lados para que se vean sus bordes; la barra
// flota encima y la ventana le deja el hueco dentro (VentanaFlotante
// pantallaEntera). Multimedia, sin marco y también hasta abajo
// (`hastaAbajo`, v115.6, él: «la barra blanca del fondo hay que quitarla»):
// la barra flota sobre su fondo y ella deja el hueco dentro, al final de lo
// que se desliza (--hueco-barra-ventanas).
// `clave`: la ventana que va en ella; esa VentanaFlotante se pone a
// pantalla entera sola (lib/capaBarra.js).
export function CapaBarra({ activa, delante, arriba = 0, marco = false, hastaAbajo = false, clave = null, children }) {
  if (!activa) return children;
  return (
    <ContextoCapaBarra.Provider value={clave}>
      <div
        className="fixed left-0 right-0"
        style={{
          top: arriba,
          bottom: marco || hastaAbajo ? 0 : ALTO_BARRA,
          ...(marco ? { padding: "6px 6px 0" } : {}),
          zIndex: 40,
          display: delante ? undefined : "none",
        }}
      >
        {children}
      </div>
    </ContextoCapaBarra.Provider>
  );
}
