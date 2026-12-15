// El álbum del evento en el tablón (v111, boceto B aprobado por él).
//
// Solo lo ve quien tiene email y entra con su enlace personal, con el
// álbum abierto (lib/albumFiesta.js lo pide a la base). La tarjeta, arriba
// del tablón, con cuatro fotos y «Ver álbum». El álbum, a pantalla entera:
// arriba las fotos de familia (dos por fila, 16:9, como se verán en una
// pantalla) y debajo los momentos (tres por fila). Tocar una la abre en
// grande en la MISMA ventana: «12 de 52», flechas sobre la foto (o
// deslizar el dedo, o las flechas del teclado) y «Descargar» del lado del
// pulgar; la X vuelve a la cuadrícula.
//
// ⚠️ Ninguna foto dice de quién es (él: «que la foto no identifique a nadie
// por nombre»): ni apellidos bajo las de familia ni quién la subió. No
// proponerlo otra vez.
//
// v127.3: el anfitrión lo revisa antes de abrirlo en esta MISMA ventana
// (anfitrion/VentanaRevisarAlbum.jsx), con `edicion`: en cada foto grande,
// quitarla o cambiarla de apartado.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Images, Download, ChevronLeft, ChevronRight } from "lucide-react";
import { C, OP, T, DEDO, conAlfa } from "../theme";
import { ModalFlotante } from "../components/VentanaFlotante";
import { Boton } from "../components/Boton";
import { usePreguntaSeguridad, BotonQuitar } from "../components/PreguntaSeguridad";
import { realmDe } from "../lib/realm";
import { archivoFotoAlbum, guardarFotoAlbum } from "../lib/albumFiesta";

const estiloAyuda = { color: C.charcoal, opacity: OP.secundario };
const estiloRotulo = { color: C.gold, fontFamily: "'IBM Plex Mono', monospace", letterSpacing: "0.08em" };
const cuantas = (n) => `${n} ${n === 1 ? "foto" : "fotos"}`;

// Una foto de la cuadrícula: un botón sin relieve (es la foto la que se toca).
function Miniatura({ foto, numero, proporcion, onAbrir, redonda }) {
  return (
    <button type="button" onClick={onAbrir} aria-label={`Ver la foto ${numero}`} data-foto-album={foto.id} className={`block w-full overflow-hidden${redonda ? " rounded" : ""}`} style={{ aspectRatio: proporcion, background: C.paperDark }}>
      <img src={foto.mini} alt="" loading="lazy" className="block w-full h-full" style={{ objectFit: "cover" }} />
    </button>
  );
}

export function TarjetaAlbum({ album, onAbrir }) {
  const muestra = album.fotos.slice(0, 4);
  return (
    <div className="rounded-lg px-5 py-4 mb-6 flex items-start gap-3" data-tarjeta-album style={{ background: C.blanco, border: `1px solid ${C.line}`, color: C.ink }}>
      <Images size={28} className="mt-1" style={{ flexShrink: 0, color: C.gold }} aria-hidden />
      <div className="min-w-0 flex-1">
        <div className="text-xs uppercase" style={{ fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 1 }}>
          Álbum del evento
        </div>
        <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: T.destacado }}>{cuantas(album.fotos.length)} de la fiesta</div>
        <div className="grid grid-cols-4 gap-0.5 mt-2 rounded overflow-hidden" aria-hidden>
          {muestra.map((f) => (
            <img key={f.id} src={f.mini} alt="" className="block w-full" style={{ aspectRatio: "1", objectFit: "cover", background: C.paperDark }} />
          ))}
        </div>
        <div className="flex justify-end zurdo:justify-start mt-3">
          <Boton variante="principal" onClick={onAbrir} style={{ minHeight: DEDO }}>
            Ver álbum
          </Boton>
        </div>
      </div>
    </div>
  );
}

// El apartado de la cuadrícula: su rótulo con la cifra y sus fotos.
function Apartado({ titulo, fotos, desde, columnas, proporcion, onAbrir }) {
  if (!fotos.length) return null;
  return (
    <section data-apartado-album={titulo}>
      <p className="uppercase text-xs mt-4 mb-2 flex justify-between" style={estiloRotulo}>
        <span>{titulo}</span>
        <span>{fotos.length}</span>
      </p>
      <div className={`grid ${columnas === 2 ? "grid-cols-2 gap-2" : "grid-cols-3 gap-0.5"}`}>
        {fotos.map((f, k) => (
          <Miniatura key={f.id} foto={f} numero={desde + k + 1} proporcion={proporcion} redonda={columnas === 2} onAbrir={() => onAbrir(desde + k)} />
        ))}
      </div>
    </section>
  );
}

// La flecha sobre la foto, a cada lado (no se invierte con la mano: es ir
// atrás y adelante).
function Flecha({ lado, onClick, disabled, children, etiqueta }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={etiqueta}
      className="absolute flex items-center justify-center rounded-full"
      style={{ top: "50%", [lado]: 8, transform: "translateY(-50%)", width: DEDO, height: DEDO, background: conAlfa(C.charcoal, 0.55), color: C.blanco, opacity: disabled ? OP.apagado : 1 }}
    >
      {children}
    </button>
  );
}

// `edicion` (solo el anfitrión): { ayuda, quitar(foto), mover(foto, deFamilia),
// botonQuitar(foto) → { borrar, titulo, pregunta } }; las dos primeras
// devuelven { aviso }.
export function VentanaAlbum({ album, evento, onCerrar, edicion = null }) {
  const familia = album.fotos.filter((f) => f.deFamilia);
  const momentos = album.fotos.filter((f) => !f.deFamilia);
  // El orden de «12 de 52»: el de la cuadrícula, familia primero.
  const todas = [...familia, ...momentos];
  const [abierta, setAbierta] = useState(null);
  // En grande se va por el orden que había al abrirla: si al revisar se
  // cambia una de apartado, se sigue por donde se iba. Las quitadas, fuera.
  const [orden, setOrden] = useState([]);
  const porId = new Map(todas.map((f) => [f.id, f]));
  const enGrande = orden.map((id) => porId.get(id)).filter(Boolean);
  const actual = abierta === null ? -1 : Math.min(abierta, enGrande.length - 1);
  const [guardando, setGuardando] = useState(false);
  const [bajando, setBajando] = useState(false);
  const { preguntar, ventanaPregunta } = usePreguntaSeguridad();
  const cajaRef = useRef(null);
  const toque = useRef(null);
  // Al volver de una foto, la cuadrícula donde estaba (norma 5: salir deja
  // la pantalla como estaba). Se desplaza el cuerpo de la ventana.
  const posicion = useRef(0);
  const abrir = (i) => {
    posicion.current = cajaRef.current?.parentElement?.scrollTop || 0;
    setOrden(todas.map((f) => f.id));
    setAbierta(i);
  };
  useLayoutEffect(() => {
    if (actual < 0 && cajaRef.current?.parentElement) cajaRef.current.parentElement.scrollTop = posicion.current;
  }, [actual]);

  const cuantasGrande = enGrande.length;
  const ir = (paso) => setAbierta(Math.min(cuantasGrande - 1, Math.max(0, actual + paso)));
  useEffect(() => {
    if (actual < 0) return undefined;
    const { win } = realmDe(cajaRef.current);
    const tecla = (e) => {
      if (e.key === "ArrowLeft") setAbierta(Math.max(0, actual - 1));
      if (e.key === "ArrowRight") setAbierta(Math.min(cuantasGrande - 1, actual + 1));
    };
    win.addEventListener("keydown", tecla);
    return () => win.removeEventListener("keydown", tecla);
  }, [actual, cuantasGrande]);

  const editar = async (hacer) => {
    setGuardando(true);
    const { aviso } = await hacer();
    setGuardando(false);
    if (aviso) preguntar({ titulo: "No se pudo", texto: aviso, soloAviso: true });
  };

  const descargar = async () => {
    const foto = enGrande[actual];
    setBajando(true);
    const r = await guardarFotoAlbum(foto.original || foto.medio, archivoFotoAlbum(evento, actual + 1));
    setBajando(false);
    if (r.aviso) preguntar({ titulo: "No se pudo", texto: r.aviso, soloAviso: true });
    else if (r.enDescargas) preguntar({ titulo: "Foto descargada", texto: `${archivoFotoAlbum(evento, actual + 1)}\nLa tienes en tu carpeta de Descargas.`, soloAviso: true });
  };

  if (actual >= 0) {
    const foto = enGrande[actual];
    return (
      <ModalFlotante titulo={`${actual + 1} de ${cuantasGrande}`} iconoTitulo={Images} llena sinMargen onCerrar={() => setAbierta(null)}>
        <div
          ref={cajaRef}
          data-foto-grande
          className="flex-1 min-h-0 relative flex"
          style={{ background: C.charcoal }}
          onTouchStart={(e) => {
            toque.current = e.touches[0].clientX;
          }}
          onTouchEnd={(e) => {
            const dx = e.changedTouches[0].clientX - (toque.current ?? e.changedTouches[0].clientX);
            if (Math.abs(dx) > 50) ir(dx < 0 ? 1 : -1);
            toque.current = null;
          }}
        >
          <img key={foto.id} src={foto.medio} alt={`Foto ${actual + 1} de ${cuantasGrande}`} className="flex-1 min-h-0 w-full" style={{ objectFit: "contain" }} />
          <Flecha lado="left" etiqueta="Anterior" onClick={() => ir(-1)} disabled={actual === 0}>
            <ChevronLeft size={26} aria-hidden />
          </Flecha>
          <Flecha lado="right" etiqueta="Siguiente" onClick={() => ir(1)} disabled={actual === cuantasGrande - 1}>
            <ChevronRight size={26} aria-hidden />
          </Flecha>
        </div>
        <div className="px-4 py-3 flex items-center gap-2 justify-end zurdo:flex-row-reverse" style={{ background: C.paper, borderTop: `1px solid ${C.line}` }}>
          {/* Quitar, en la otra punta: lejos de lo que se pulsa seguido. */}
          {edicion && (
            <>
              <div className="mr-auto zurdo:mr-0 zurdo:ml-auto px-2">
                <BotonQuitar key={foto.id} {...edicion.botonQuitar(foto)} disabled={guardando} onClick={() => editar(() => edicion.quitar(foto))} />
              </div>
              <Boton onClick={() => editar(() => edicion.mover(foto, !foto.deFamilia))} disabled={guardando} data-mover-foto style={{ minHeight: DEDO }}>
                {foto.deFamilia ? "A Momentos" : "A Familia"}
              </Boton>
            </>
          )}
          <Boton variante="principal" icono={Download} onClick={descargar} disabled={bajando} style={{ minHeight: DEDO }}>
            {bajando ? "Preparando…" : "Descargar"}
          </Boton>
        </div>
        {ventanaPregunta}
      </ModalFlotante>
    );
  }

  return (
    <ModalFlotante titulo="Álbum del evento" iconoTitulo={Images} llena sinMargen onCerrar={onCerrar}>
      <div ref={cajaRef} className="w-full max-w-2xl mx-auto px-3 pb-6" data-album>
        <p className="text-sm mt-3" style={estiloAyuda}>
          {cuantas(todas.length)} · {edicion?.ayuda || "toca una para verla en grande."}
        </p>
        <Apartado titulo="Fotos de familia" fotos={familia} desde={0} columnas={2} proporcion="16 / 9" onAbrir={abrir} />
        <Apartado titulo="Momentos" fotos={momentos} desde={familia.length} columnas={3} proporcion="1" onAbrir={abrir} />
      </div>
    </ModalFlotante>
  );
}
