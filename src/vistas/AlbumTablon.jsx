// El álbum del evento en el tablón (v111, boceto B aprobado por él).
//
// Solo lo ve quien tiene email y entra con su enlace personal, con el
// álbum abierto (lib/albumFiesta.js lo pide a la base). La tarjeta, arriba
// del tablón, con cuatro fotos y «Ver álbum». El álbum, a pantalla entera:
// arriba las fotos de familia (dos por fila, o tres en pantalla ancha; enteras) y debajo los momentos
// (tres por fila, cuadrados). Tocar una la abre en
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
// quitarla o cambiarla de apartado. v127.4: y debajo, «Sin elegir», las de
// los invitados que no están en el álbum; en grande, «Al álbum».
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Images, ImagePlus, Download, ChevronLeft, ChevronRight } from "lucide-react";
import { C, OP, T, DEDO, conAlfa } from "../theme";
import { ModalFlotante } from "../components/VentanaFlotante";
import { Boton, EnlaceTexto } from "../components/Boton";
import { usePreguntaSeguridad, BotonQuitar } from "../components/PreguntaSeguridad";
import { realmDe } from "../lib/realm";
import { archivoFotoAlbum, guardarFotoAlbum } from "../lib/albumFiesta";

const estiloAyuda = { color: C.charcoal, opacity: OP.secundario };
const estiloRotulo = { color: C.gold, fontFamily: "'IBM Plex Mono', monospace", letterSpacing: "0.08em" };
// En cuadrado, a una vertical se le corta más por abajo que por arriba: ahí
// están las caras.
const RECORTE = { objectFit: "cover", objectPosition: "50% 25%" };
const cuantas = (n) => `${n} ${n === 1 ? "foto" : "fotos"}`;

// Una foto de la cuadrícula: un botón sin relieve (es la foto la que se
// toca). Sin `mini` (se está preparando), su hueco, para que no se muevan.
function Miniatura({ foto, numero, onAbrir, onCargar, className = "w-full", style }) {
  return (
    <button type="button" onClick={onAbrir} aria-label={`Ver la foto ${numero}`} data-foto-album={foto.id} disabled={!foto.mini} className={`block overflow-hidden ${className}`} style={{ aspectRatio: "1", background: C.paperDark, ...style }}>
      {foto.mini && <img src={foto.mini} alt="" loading="lazy" onLoad={onCargar} className="block w-full h-full" style={RECORTE} />}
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
            <img key={f.id} src={f.mini} alt="" className="block w-full" style={{ ...RECORTE, aspectRatio: "1", background: C.paperDark }} />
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

// Las de familia, por filas y ENTERAS (v127.4, él: «las que subí en
// vertical se ven mal en 16:9», con las cabezas cortadas). La fila se
// reparte el ancho según la forma de cada foto: quedan igual de altas sin
// recortar ninguna. La forma se sabe al cargar cada una; se guarda
// en `formas` para que, al volver de verla en grande, nada se mueva.
function FilasEnteras({ fotos, desde, onAbrir, formas, onForma }) {
  const forma = (f) => formas[f.id] || 1;
  // En un ordenador, dos verticales llenarían la pantalla.
  const porFila = window.innerWidth >= 700 ? 3 : 2;
  return (
    <div className="flex flex-col gap-2">
      {fotos.map((primera, k) => {
        if (k % porFila) return null;
        const fila = fotos.slice(k, k + porFila);
        return (
          <div key={primera.id} className="flex items-start gap-2" data-fila-album>
            {fila.map((f, j) => (
              <Miniatura
                key={f.id}
                foto={f}
                numero={desde + k + j + 1}
                onAbrir={() => onAbrir(desde + k + j)}
                onCargar={(e) => onForma(f.id, e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)}
                className="rounded min-w-0"
                style={{ flex: `${forma(f)} 1 0px`, aspectRatio: String(forma(f)) }}
              />
            ))}
            {/* La última fila, si no se llena: los huecos, para que las que
                quedan no crezcan a todo el ancho. */}
            {Array.from({ length: porFila - fila.length }, (_, j) => (
              <span key={j} style={{ flex: `${forma(primera)} 1 0px` }} aria-hidden />
            ))}
          </div>
        );
      })}
    </div>
  );
}

// El apartado de la cuadrícula: su rótulo con la cifra y sus fotos, de tres
// en tres o, con `enteras` ({ formas, onForma }), sin recortar.
function Apartado({ titulo, fotos, desde, enteras, onAbrir, ayuda, ...resto }) {
  if (!fotos.length) return null;
  return (
    <section data-apartado-album={titulo} {...resto}>
      <p className="uppercase text-xs mt-4 mb-2 flex justify-between" style={estiloRotulo}>
        <span>{titulo}</span>
        <span>{fotos.length}</span>
      </p>
      {ayuda && (
        <p className="text-sm mb-2" style={estiloAyuda}>
          {ayuda}
        </p>
      )}
      {enteras ? (
        <FilasEnteras fotos={fotos} desde={desde} onAbrir={onAbrir} {...enteras} />
      ) : (
        <div className="grid grid-cols-3 gap-0.5">
          {fotos.map((f, k) => (
            <Miniatura key={f.id} foto={f} numero={desde + k + 1} onAbrir={() => onAbrir(desde + k)} />
          ))}
        </div>
      )}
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
// botonQuitar(foto) → { borrar, titulo, pregunta }, sinElegir, ayudaSinElegir,
// elegir(foto) }; quitar, mover y elegir devuelven { aviso }.
export function VentanaAlbum({ album, evento, onCerrar, edicion = null }) {
  const familia = album.fotos.filter((f) => f.deFamilia);
  const momentos = album.fotos.filter((f) => !f.deFamilia);
  // El orden de «12 de 52»: el de la cuadrícula, familia primero.
  const todas = [...familia, ...momentos];
  const [abierta, setAbierta] = useState(null);
  // En grande se va por el orden que había al abrirla: si al revisar se
  // cambia una de apartado, se sigue por donde se iba. Las quitadas, fuera.
  const [orden, setOrden] = useState([]);
  // Las de «Sin elegir» se pasan aparte: «3 de 53 sin elegir». Al meter una
  // en el álbum deja de estar entre ellas y sale la siguiente.
  const sinElegir = edicion?.sinElegir || [];
  const [enSinElegir, setEnSinElegir] = useState(false);
  const porId = new Map((enSinElegir ? sinElegir : todas).map((f) => [f.id, f]));
  const enGrande = orden.map((id) => porId.get(id)).filter(Boolean);
  const actual = abierta === null ? -1 : Math.min(abierta, enGrande.length - 1);
  const [guardando, setGuardando] = useState(false);
  const [bajando, setBajando] = useState(false);
  const { preguntar, ventanaPregunta } = usePreguntaSeguridad();
  // Ancho entre alto de las de familia, según se cargan.
  const [formas, setFormas] = useState({});
  const onForma = (id, forma) => forma > 0 && setFormas((antes) => (antes[id] ? antes : { ...antes, [id]: forma }));
  const cajaRef = useRef(null);
  const toque = useRef(null);
  // Al volver de una foto, la cuadrícula donde estaba (norma 5: salir deja
  // la pantalla como estaba). Se desplaza el cuerpo de la ventana.
  const posicion = useRef(0);
  const abrirDe = (fotos, deSinElegir) => (i) => {
    posicion.current = cajaRef.current?.parentElement?.scrollTop || 0;
    setEnSinElegir(deSinElegir);
    setOrden(fotos.map((f) => f.id));
    setAbierta(i);
  };
  const abrir = abrirDe(todas, false);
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
      <ModalFlotante titulo={`${actual + 1} de ${cuantasGrande}${enSinElegir ? " sin elegir" : ""}`} iconoTitulo={Images} llena sinMargen onCerrar={() => setAbierta(null)}>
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
          {foto.medio && <img key={foto.id} src={foto.medio} alt={`Foto ${actual + 1} de ${cuantasGrande}`} className="flex-1 min-h-0 w-full" style={{ objectFit: "contain" }} />}
          <Flecha lado="left" etiqueta="Anterior" onClick={() => ir(-1)} disabled={actual === 0}>
            <ChevronLeft size={26} aria-hidden />
          </Flecha>
          <Flecha lado="right" etiqueta="Siguiente" onClick={() => ir(1)} disabled={actual === cuantasGrande - 1}>
            <ChevronRight size={26} aria-hidden />
          </Flecha>
        </div>
        <div className="px-4 py-3 flex items-center gap-2 justify-end zurdo:flex-row-reverse" style={{ background: C.paper, borderTop: `1px solid ${C.line}` }}>
          {/* Quitar, en la otra punta: lejos de lo que se pulsa seguido. */}
          {enSinElegir && (
            <Boton variante="principal" icono={ImagePlus} onClick={() => editar(() => edicion.elegir(foto))} disabled={guardando || !foto.medio} data-al-album style={{ minHeight: DEDO }}>
              {!foto.medio ? "Preparando…" : guardando ? "Guardando…" : "Al álbum"}
            </Boton>
          )}
          {edicion && !enSinElegir && (
            <>
              <div className="mr-auto zurdo:mr-0 zurdo:ml-auto px-2">
                <BotonQuitar key={foto.id} {...edicion.botonQuitar(foto)} disabled={guardando} onClick={() => editar(() => edicion.quitar(foto))} />
              </div>
              <Boton onClick={() => editar(() => edicion.mover(foto, !foto.deFamilia))} disabled={guardando} data-mover-foto style={{ minHeight: DEDO }}>
                {foto.deFamilia ? "A Momentos" : "A Familia"}
              </Boton>
            </>
          )}
          {!enSinElegir && (
            <Boton variante="principal" icono={Download} onClick={descargar} disabled={bajando} style={{ minHeight: DEDO }}>
              {bajando ? "Preparando…" : "Descargar"}
            </Boton>
          )}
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
        {/* Quedan al final, bajo todo el álbum: se va de un toque. */}
        {todas.length > 0 && sinElegir.length > 0 && (
          <EnlaceTexto onClick={() => cajaRef.current.querySelector('[data-apartado-album="Sin elegir"]').scrollIntoView({ block: "start" })} data-ir-sin-elegir>
            Ir a «Sin elegir» · {sinElegir.length}
          </EnlaceTexto>
        )}
        <Apartado titulo="Fotos de familia" fotos={familia} desde={0} enteras={{ formas, onForma }} onAbrir={abrir} />
        <Apartado titulo="Momentos" fotos={momentos} desde={familia.length} onAbrir={abrir} />
        {/* Fuera del álbum: la raya separa lo que se verá de lo que no. */}
        <Apartado titulo="Sin elegir" fotos={sinElegir} desde={0} onAbrir={abrirDe(sinElegir, true)} ayuda={edicion?.ayudaSinElegir} className="mt-6" style={{ borderTop: `2px solid ${C.gold}` }} />
      </div>
    </ModalFlotante>
  );
}
