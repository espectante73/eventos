// Ventana "Día del evento" (él, v66): lo que se abre o se usa ese día, una
// cosa por fila, solo para el anfitrión. Las llegadas vivían en Datos
// Colab.; se TRASLADAN aquí, no se copian: un interruptor en dos sitios
// acaba diciendo cosas distintas (norma 7). Las fotos de la fiesta (v67),
// con su propia fila igual.
//
// Cada fila separa el estado de la acción (él, v66.1: a todo lo ancho y
// diciendo «Llegadas: abiertas» parecía un cartel, no un botón): el estado
// en texto y, del lado del pulgar, el botón de la app con lo que hace.
// Debajo, una línea que dice para qué es el botón, nada más (él, v67.1).
// Las filas comparten UNA rejilla: la columna de los botones mide lo que
// el más largo, y así todos son iguales (norma 4) sin medir nada.
//
// Las fotos se eligen FUERA de la app (él, v67.6): aquí solo se descargan
// todas en un ZIP, en una sola carpeta (v85.5). Sin ventana para verlas.
//
// Las opiniones (v104) se abren y se cierran con las fotos, y las dos con
// su fecha de cierre (él: «un par de días después del evento»): pasado ese
// día, se cierran solas (fotosAbiertasAhora, igual que la base).
import { useEffect, useState } from "react";
import { DoorOpen, DoorClosed, Camera, CameraOff, Download, QrCode, Contact, Mail, MessageSquareText } from "lucide-react";
import { C, OP, T, conAlfa, inputStyle } from "../../theme";
import { VentanaFlotante } from "../../components/VentanaFlotante";
import { Boton, EnlaceTexto } from "../../components/Boton";
import { usePreguntaSeguridad } from "../../components/PreguntaSeguridad";
import { supabase } from "../../supabaseClient";
import { crearZip } from "../../lib/zip";
import { descargarBlob } from "../../lib/descargas";
import { bajarFotosFiesta, archivoFotosEvento } from "../../lib/fotosFiesta";
import { tarjetasDeMesas } from "../../lib/pdfTarjetasQr";
import { fechaImpresa } from "../../lib/formato";
import { construirEnlaceTablon, construirEnlaceMesa } from "../../lib/url";
import { ENVIO_BLOQUEADO } from "../../lib/invitados";
import { VentanaTarjetasAcomodacion } from "./VentanaTarjetasAcomodacion";
import { VentanaSobresMatrimonios } from "./VentanaSobresMatrimonios";
import { VentanaTarjetasQr } from "./VentanaTarjetasQr";
import { VentanaOpiniones } from "./VentanaOpiniones";
import { useSeccion } from "../../lib/useSeccion";
import { contarTablon } from "../../lib/entradasTablon";
import { fotosAbiertasAhora, fechaCierrePasada, participacion } from "../../lib/encuesta";

// «12 fotos» y «De 5 familias, en un ZIP.», contando cada familia una vez.
// En dos líneas, como las demás filas: en una no cabía junto al botón.
const cuantas = (n, una, varias) => `${n} ${n === 1 ? una : varias}`;
export function cuentaFotosFiesta(fotos) {
  const familias = new Set(fotos.map((f) => f.familia)).size;
  return { titulo: cuantas(fotos.length, "foto", "fotos"), detalle: `De ${cuantas(familias, "familia", "familias")}, en un ZIP.` };
}

// Las dos celdas de cada fila de la rejilla, con su espejo para zurdos.
const CELDA_TEXTO = "col-start-1 zurdo:col-start-2 min-w-0";
const CELDA_BOTON = "col-start-2 zurdo:col-start-1";

// Entre sección y sección, una línea dorada fina, a todo el ancho (él,
// v70.6): con el hueco de la rejilla por encima y por debajo, más aire.
function Separador({ fila }) {
  return <div aria-hidden style={{ gridRow: fila, gridColumn: "1 / -1", borderTop: `1px solid ${conAlfa(C.gold, 0.4)}` }} />;
}

// La celda del texto: icono y rótulo en una línea; debajo, en pequeño, para
// qué es el botón.
function CeldaTexto({ fila, Icono, titulo, children }) {
  return (
    <div className={CELDA_TEXTO} style={{ gridRow: fila }}>
      <span className="flex items-center gap-2 text-sm min-w-0" style={{ color: C.ink }}>
        <Icono size={16} style={{ flexShrink: 0 }} />
        <span className="truncate">{titulo}</span>
      </span>
      <div className="text-xs" style={{ color: C.charcoal, opacity: OP.secundario }}>
        {children}
      </div>
    </div>
  );
}

// `estados`: cómo se dice abierta y cerrada (Fotos, en plural; Acreditación, en singular).
function FilaAbrirCerrar({ fila, abierta, Icono, IconoCerrada, rotulo, estados = ["abiertas", "cerradas"], onAlternar, children }) {
  return (
    <>
      <CeldaTexto
        fila={fila}
        Icono={abierta ? Icono : IconoCerrada}
        titulo={
          <>
            <b>{rotulo}</b>
            <span style={{ color: abierta ? C.ink : C.peligro, fontWeight: 600 }}>
              {" · "}
              {abierta ? estados[0] : estados[1]}
            </span>
          </>
        }
      >
        {children}
      </CeldaTexto>
      <Boton
        variante={abierta ? "secundario" : "principal"}
        onClick={onAlternar}
        className={CELDA_BOTON}
        style={{ gridRow: fila }}
      >
        {abierta ? "Cerrar" : "Abrir"}
      </Boton>
    </>
  );
}

// `marcador` (desde VistaAnfitrion): { abierto, abrir, abrirAlAcreditar, cerrar }.
export function VentanaDiaEvento({ data, onCerrar, marcador = {} }) {
  const { evento, invitados, persistEvento, obtenerFotosFiesta, obtenerOpiniones, obtenerQrMesas, tokenTablon } = data;
  const { preguntar, ventanaPregunta } = usePreguntaSeguridad();

  // La acreditación (él, v70.8): las llegadas y el marcador grande, que
  // siempre van juntos, en UNA fila. Abrir deja acreditar y, en el Mac,
  // abre el marcador (dentro del propio clic, o Safari lo bloquea). Cerrar
  // pregunta antes (en pleno evento, los acomodadores dejarían de poder
  // acreditar con el QR) y cierra los dos.
  const llegadasAbiertas = Boolean(evento.asistenciaAbierta);
  const fijarLlegadas = (abiertas) => persistEvento({ ...evento, asistenciaAbierta: abiertas });
  const alternarLlegadas = () => {
    if (llegadasAbiertas) {
      preguntar({
        titulo: "¿Cerrar la acreditación?",
        texto: "Los acomodadores de la entrada dejarán de poder acreditar con el QR, y se cierra el marcador.",
        peligro: false,
        alConfirmar: () => {
          fijarLlegadas(false);
          marcador.cerrar?.();
        },
      });
      return;
    }
    marcador.abrirAlAcreditar?.();
    fijarLlegadas(true);
  };

  // Abiertas: el botón y, si tiene fecha, hasta ese día. Reabrir con la
  // fecha ya pasada la quita: si no, se volverían a cerrar en el acto.
  const fotosAbiertas = fotosAbiertasAhora(evento);
  const fijarFotos = (abiertas) =>
    persistEvento({ ...evento, fotosFiestaAbierta: abiertas, ...(abiertas && fechaCierrePasada(evento) ? { fotosFiestaHasta: "" } : {}) });
  const alternarFotos = () =>
    fotosAbiertas
      ? preguntar({
          titulo: "¿Cerrar las fotos?",
          texto: "Los invitados dejarán de poder subir fotos y opinar desde su tablón.",
          peligro: false,
          alConfirmar: () => fijarFotos(false),
        })
      : fijarFotos(true);

  // La cuenta se lee al abrir la ventana y al abrir o cerrar las fotos.
  const [fotos, setFotos] = useState(null);
  useEffect(() => {
    let vigente = true;
    obtenerFotosFiesta().then((lista) => vigente && setFotos(lista));
    return () => {
      vigente = false;
    };
  }, [obtenerFotosFiesta, fotosAbiertas]);

  // Las opiniones (v104): solo cuántas y, en su ventana, sin nombres. null
  // sin el SQL de la v104. El recuento, el de los circulitos de la Lista.
  useSeccion(data, "entradasTablon");
  const recuento = contarTablon(invitados || [], data.entradasTablon, evento);
  const [opiniones, setOpiniones] = useState(undefined);
  const [verOpiniones, setVerOpiniones] = useState(false);
  useEffect(() => {
    let vigente = true;
    obtenerOpiniones?.().then((lista) => vigente && setOpiniones(lista));
    return () => {
      vigente = false;
    };
  }, [obtenerOpiniones, fotosAbiertas, verOpiniones]);
  const sinSql = opiniones === null || !("fotosFiestaHasta" in evento);
  const cuentaOpiniones = participacion(opiniones?.length || 0, recuento?.entraron || 0);

  // Las tarjetas QR de las mesas (v67.7): una por mesa, con su número
  // (v92.9) y el QR de SU mesa: el enlace del tablón con el código secreto
  // de la mesa (v93). Solo con «Acomodación terminada» (él, v93: las mesas
  // aún pueden cambiar). «Ver» abre la vista previa, y desde ella se
  // descarga (él, v99.3: «primero ver, después descargar», como las de
  // debajo); si falta algo, lo dice aquí, antes de abrirla.
  const tarjetasBloqueadas = !evento.acomodacionTerminada;
  const [tarjetasQr, setTarjetasQr] = useState(null);
  const verTarjetasQr = async () => {
    if (!construirEnlaceTablon(evento.urlPublica, tokenTablon)) {
      preguntar({ titulo: "Todavía no", texto: "Falta la dirección pública de la app, en Configuración.", soloAviso: true });
      return;
    }
    const codigos = await obtenerQrMesas();
    if (!codigos) {
      preguntar({ titulo: "No se pudo", texto: "No se pudieron leer los códigos de las mesas. Prueba otra vez.", soloAviso: true });
      return;
    }
    const tarjetas = tarjetasDeMesas(codigos, (numero, codigo) => construirEnlaceMesa(evento.urlPublica, tokenTablon, numero, codigo));
    if (!tarjetas.length) {
      preguntar({ titulo: "Todavía no", texto: "No hay ninguna mesa: créalas primero en Acomodación.", soloAviso: true });
      return;
    }
    setTarjetasQr(tarjetas);
  };

  // Las tarjetas de acomodación (v97): una por invitado, con su mesa. Como las QR,
  // con la acomodación terminada: antes, las mesas aún pueden cambiar.
  const [verTarjetasAcomodacion, setVerTarjetasAcomodacion] = useState(false);
  // Los sobres de los matrimonios (v98): también con el número de su mesa.
  const [verSobres, setVerSobres] = useState(false);

  // Todas en un ZIP, y avisa al terminar (norma 9: pasa fuera de la pantalla).
  const [descargando, setDescargando] = useState(false);
  const descargarFotos = async () => {
    setDescargando(true);
    const lista = await obtenerFotosFiesta();
    const { archivos, fallidas } = await bajarFotosFiesta(supabase, lista);
    if (archivos.length) descargarBlob(archivoFotosEvento(evento), new Blob([crearZip(archivos)], { type: "application/zip" }));
    setFotos(lista);
    setDescargando(false);
    preguntar({
      titulo: archivos.length ? "Fotos descargadas" : "No se pudo",
      texto: [
        archivos.length && `${archivoFotosEvento(evento)}\nLo tienes en tu carpeta de Descargas.`,
        fallidas && `No se pudieron bajar ${fallidas} de ${lista.length}: vuelve a intentarlo.`,
        !lista.length && "Todavía no hay fotos.",
      ]
        .filter(Boolean)
        .join("\n"),
      soloAviso: true,
    });
  };

  return (
    <VentanaFlotante clave="diaEvento" titulo="Día del evento" onCerrar={onCerrar} ancho="min(340px, calc(100vw - 48px))">
      <div className="grid grid-cols-[1fr_auto] zurdo:grid-cols-[auto_1fr] items-center gap-x-2 gap-y-3">
        <FilaAbrirCerrar
          fila={1}
          abierta={llegadasAbiertas}
          Icono={DoorOpen}
          IconoCerrada={DoorClosed}
          rotulo="Acreditación"
          estados={["abierta", "cerrada"]}
          onAlternar={alternarLlegadas}
        >
          {llegadasAbiertas ? "Dejar de permitir acreditar invitados." : "Permitir acreditar invitados."}
          {/* Si el marcador se cerró aparte (o en el móvil, que no lo abre
              solo), se vuelve a abrir sin tocar la acreditación. */}
          {llegadasAbiertas && !marcador.abierto && (
            <div>
              <EnlaceTexto onClick={() => marcador.abrir?.()}>Ver marcador</EnlaceTexto>
            </div>
          )}
        </FilaAbrirCerrar>
        <Separador fila={2} />
        <FilaAbrirCerrar
          fila={3}
          abierta={fotosAbiertas}
          Icono={Camera}
          IconoCerrada={CameraOff}
          rotulo="Fotos"
          onAlternar={alternarFotos}
        >
          {fotosAbiertas ? "Dejar de permitir subir fotos y opinar." : "Permitir subir fotos y opinar."}
          {/* Su fecha de cierre (v104): vacía, hasta cerrarlas a mano. */}
          {!sinSql && (
            <label className="flex items-center gap-1.5 mt-1">
              <span className="whitespace-nowrap">Se cierran solas el</span>
              <input
                type="date"
                data-fotos-hasta
                value={evento.fotosFiestaHasta || ""}
                onChange={(e) => persistEvento({ ...evento, fotosFiestaHasta: e.target.value })}
                className="min-w-0"
                style={{ ...inputStyle, fontSize: T.pequeno }}
              />
            </label>
          )}
        </FilaAbrirCerrar>
        <Separador fila={4} />
        <CeldaTexto fila={5} Icono={MessageSquareText} titulo={<b>Opiniones{sinSql ? "" : ` · ${cuentaOpiniones.cuantos}`}</b>}>
          {sinSql
            ? "Falta subir el SQL de la versión 104."
            : recuento
              ? `De ${cuentaOpiniones.de} que entraron al tablón (${cuentaOpiniones.porcentaje} %). Sin nombres.`
              : "Sin nombres."}
          {/* v104.1 (él): para probar, con el Modo Pruebas; al salir, se borran. */}
          {!sinSql && evento.modoPruebasActivo && <div data-opiniones-prueba>Modo Pruebas: las de ahora se borran al salir de él.</div>}
        </CeldaTexto>
        <Boton onClick={() => setVerOpiniones(true)} disabled={sinSql || !opiniones} className={CELDA_BOTON} style={{ gridRow: 5 }}>
          Ver
        </Boton>
        <Separador fila={6} />
        <CeldaTexto fila={7} Icono={QrCode} titulo={<b>Tarjetas QR</b>}>
          {tarjetasBloqueadas ? ENVIO_BLOQUEADO : "Una por mesa, con su número: 2 por folio."}
        </CeldaTexto>
        <Boton onClick={verTarjetasQr} disabled={tarjetasBloqueadas} className={CELDA_BOTON} style={{ gridRow: 7 }}>
          Ver
        </Boton>
        <Separador fila={8} />
        <CeldaTexto fila={9} Icono={Contact} titulo={<b>Tarjetas de acomodación</b>}>
          {tarjetasBloqueadas ? ENVIO_BLOQUEADO : "Una por invitado, con su nombre y su mesa."}
        </CeldaTexto>
        <Boton onClick={() => setVerTarjetasAcomodacion(true)} disabled={tarjetasBloqueadas} className={CELDA_BOTON} style={{ gridRow: 9 }}>
          Ver
        </Boton>
        <Separador fila={10} />
        <CeldaTexto fila={11} Icono={Mail} titulo={<b>Sobres de matrimonios</b>}>
          {tarjetasBloqueadas ? ENVIO_BLOQUEADO : "Uno por matrimonio, con sus nombres, su mesa y el logo."}
        </CeldaTexto>
        <Boton onClick={() => setVerSobres(true)} disabled={tarjetasBloqueadas} className={CELDA_BOTON} style={{ gridRow: 11 }}>
          Ver
        </Boton>
        {fotos?.length > 0 && (
          <>
            <Separador fila={12} />
            <CeldaTexto fila={13} Icono={Download} titulo={<b>{cuentaFotosFiesta(fotos).titulo}</b>}>
              {cuentaFotosFiesta(fotos).detalle}
            </CeldaTexto>
            <Boton onClick={descargarFotos} disabled={descargando} className={CELDA_BOTON} style={{ gridRow: 13 }}>
              {descargando ? "Preparando…" : "Descargar"}
            </Boton>
          </>
        )}
      </div>
      {verOpiniones && opiniones && (
        <VentanaOpiniones
          evento={evento}
          persistEvento={persistEvento}
          opiniones={opiniones}
          recuento={recuento}
          abiertas={fotosAbiertas}
          onCerrar={() => setVerOpiniones(false)}
        />
      )}
      {tarjetasQr && <VentanaTarjetasQr nombreEvento={evento.nombre} tarjetas={tarjetasQr} onCerrar={() => setTarjetasQr(null)} />}
      {verTarjetasAcomodacion && <VentanaTarjetasAcomodacion invitados={invitados || []} fecha={fechaImpresa(evento)} onCerrar={() => setVerTarjetasAcomodacion(false)} />}
      {verSobres && <VentanaSobresMatrimonios invitados={invitados || []} fechaEvento={evento.fecha} fecha={fechaImpresa(evento)} onCerrar={() => setVerSobres(false)} />}
      {ventanaPregunta}
    </VentanaFlotante>
  );
}
