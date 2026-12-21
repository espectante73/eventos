// Ventana "Lista de invitados": alta individual, importación masiva,
// filtros, la tabla editable fila a fila, el resumen de asignaciones
// pendientes de avisar al cerrarla, y el panel de imprimir/exportar CSV
// (tabla completa, solo canciones, o solo alergias). Extraída de
// VistaAnfitrion.jsx en el reparto del 2026-08-08 (Fase 4, Ronda 5);
// convertida en ventana flotante (como el resto) el 2026-08-09, con la
// fila de filtros fija arriba al hacer scroll por la lista.
//
// `asignarColaborador` y `ocupacionMesa` no viven aquí: los usan también
// otras ventanas (Colaboradores, Mesas, Plano), así que siguen en
// VistaAnfitrion y llegan como props. `panelFlotante`/`setPanelFlotante`
// tampoco son exclusivos de esta sección -Mesas también los usa, para su
// aviso de familias sin mesa- así que también llegan como props.
// `filtros`/`setFiltros` igual: el botón "Editar asignación" de la
// ventana Avisos necesita poder rellenar el filtro de colaborador de
// esta misma tabla, así que ese estado también vive en VistaAnfitrion.
import { useState, useRef, useEffect } from "react";
import {
  Check,
  Music,
  AlertTriangle,
  Plus,
  Pencil,
  Copy,
  LogIn,
  Printer,
  MoreHorizontal,
  Tag,
  Star,
  ShieldOff,
  Gift,
  ClipboardCheck,
  Download,
  ListChecks,
  Headphones,
  Ban,
  Lock,
  LockOpen,
  Wallet,
  Columns3,
  Square,
  SquareCheck,
  Undo2,
  LogOut,
  UserX,
} from "lucide-react";
import { C, inputStyle, filtroColumnaStyle, R, T, OP, conAlfa } from "../../theme";
import { contactosDeInvitados, notaDelEvento, ARCHIVO_CONTACTOS } from "../../lib/exportarContactos";
import { descargarBlob } from "../../lib/descargas";
import { datosCompletos, FALTAS_DATOS, tieneAlergiaReal, resolverColaborador, parseImport, calcularEdad, edadPromedio, dentroDelTramo, textoTramo, hayTramo, enLaLlegada, LLEGADA, comoColaborador, claveFamilia, cuentaLlegadas, cuentaConfirmacion, loInvitaElEvento, esBajaUltimaHora, textoConfirmacion } from "../../lib/invitados";
import { nombreCompleto, ordenarPorApellidoNombre, fechaYHora, contiene } from "../../lib/formato";
import { ROL_FAMILIAR, LETRA_ROL, NOMBRE_ROL } from "../../lib/rolFamiliar";
import { contarMatrimonios, conyugesSueltos, vieneSinPareja, anioDelEvento } from "../../lib/matrimonios";
import { descargarCSV } from "../../lib/descargas";
import { descargarListaAcomodadores, archivoAcomodadores, ORDEN as ORDEN_ACOMODADORES } from "../../lib/pdfAcomodadores";
import { turnosSentar } from "../../lib/ordenSentar";
import { TextInput, TextInputEnVentanaAparte, Desplegable } from "../../components/Formulario";
import { RecuadroSiNo } from "../../components/RecuadroSiNo";
import { EncabezadoOrdenable, GrupoFamiliarInput, RecuadroCifras, CifraTocable, Circulito, TINTA_COLUMNA_ACTIVA } from "../../components/Widgets";
import { VentanaFlotante, ModalFlotante } from "../../components/VentanaFlotante";
import { MenuFlotante } from "../../components/MenuFlotante";
import { InformeInvitados } from "../../components/InformeInvitados";
import { revisarConExcepciones, fotosDeLaFamilia } from "../../lib/revisionInvitados";
import { Boton, EnlaceTexto } from "../../components/Boton";
import { BotonQuitar, usePreguntaSeguridad } from "../../components/PreguntaSeguridad";
import { asignarMesaConSuFamilia, confirmarConSuFamilia, mesaFija, claveInvitacion } from "../../lib/mesas";
import { tieneCancion, cancionesPedidas, estrellas, ordenarCanciones, tocarOrdenCanciones, alternarFueraDj, ORDEN_CANCIONES_INICIAL } from "../../lib/canciones";
import { tocarTitulo, compararPorNiveles } from "../../lib/ordenNiveles";
import {
  COLUMNAS_LISTA,
  tituloColumna,
  filtroDeColumna,
  leerColumnasOcultas,
  guardarColumnasOcultas,
  plantillaColumnas,
  anchoMinimoLista,
  columnaSombreada,
  filtrosSinOcultas,
  SOLO_EL_NOMBRE,
  ordenSinOcultas,
  textoOcultas,
  alternarColumna,
} from "../../lib/columnasLista";
import { ResumenAvisosAsignacion } from "./ResumenAvisosAsignacion";
import {
  importarInvitados as importarFilas,
  eliminarInvitado as borrarInvitado,
  familiasQueSeQuedanSinNadie,
  PREGUNTA_ELIMINAR_COLABORADOR_DESDE_INVITADOS,
  cambiarCampo,
  preguntaCambioFamilia,
  cambiarTelefono,
  alternarRolTrabajo as alternarRol,
  alternarExcluidoTablon as alternarTablon,
  permitirExcepcion as marcarExcepcion,
  quitarExcepcion as desmarcarExcepcion,
  marcarResponsable as fijarResponsable,
} from "../../lib/edicionInvitados";
import { estadoTablon, contarTablon, enElFiltroTablon, SIN_ENTRAR } from "../../lib/entradasTablon";
import { mensajeRecordatorio, diaRecordatorio, marcarRecordatorio } from "../../lib/recordatorioTablon";
import { BotonWhatsapp } from "../../components/Contacto";
import { marcarInvitaEvento, preguntaInvitaEvento, faltaSqlInvitaEvento } from "../../lib/invitaEvento";
import { marcarBaja, quitarBaja, preguntaBaja, preguntaPagoBaja, faltaSqlBaja } from "../../lib/bajaUltimaHora";
import { VentanaNuevoInvitado } from "./VentanaNuevoInvitado";
import { FORMULARIO_INVITADO } from "../../lib/iconosVentanas";
import { VentanaImportarTelefonos } from "./VentanaImportarTelefonos";
import { VentanaAvisoPago } from "./VentanaAvisoPago";
import { VentanaCorregirCancion } from "./VentanaCorregirCancion";
import { VentanaRepasarCanciones } from "./VentanaRepasarCanciones";
import { VentanaCompartirDj } from "./VentanaCompartirDj";
import { MarcaDj } from "../../components/MarcaDj";
import { EscucharCancion } from "../../components/EscucharCancion";
import { consultaDeFila } from "../../lib/escuchar";
import { cancionesDistintas, duracionTotal, textoDuracion, noEncontrada, filasAppleMusic, pasarASpotify } from "../../lib/repasoCanciones";
import { LineaAviso } from "../../components/LineaAviso";
import { pideTelefono, telefonoParaVer } from "../../lib/telefono";
import { alergiasUniformes } from "../../lib/alergias";
import { useSeccion } from "../../lib/useSeccion";
import { colaboradoresSinDj } from "../../lib/equipoColaboradores";

// El circulito del tablón tras el nombre (él, v75.2): «estilo semáforo»,
// verde claro si ha entrado y rojo si nunca, sin columna nueva. Quién lo
// lleva, en lib/entradasTablon.js.
// La mesa en su celda de la Lista (él, v89.7, con su captura): el número
// grande y en negrita, la ocupación pequeña; sin la palabra «Mesa».
// Centrado en su hueco, a la izquierda de la flecha (él, v90.1).
// Las columnas de la lista de alergias, una sola vez (norma 6): la mesa,
// primero y estrecha.
const COLUMNAS_ALERGIAS = "0.5fr 1.5fr 2fr";
const CentroMesa = ({ children }) => <span className="flex items-center justify-center gap-1 w-full">{children}</span>;
function VistaMesa({ mesa, mesas, ocupacionMesa }) {
  if (!mesa)
    return (
      <CentroMesa>
        <span style={{ fontSize: T.pequeno, color: C.charcoal }}>Sin mesa</span>
      </CentroMesa>
    );
  const capacidad = mesas.find((m) => m.numero === Number(mesa))?.capacidad;
  return (
    <CentroMesa>
      <span style={{ fontSize: T.destacado, fontWeight: 700, color: C.ink, lineHeight: 1 }}>{mesa}</span>
      {capacidad != null && (
        <span style={{ fontSize: T.pequeno, color: C.charcoal, opacity: OP.secundario }}>
          ({ocupacionMesa(Number(mesa))}/{capacidad})
        </span>
      )}
    </CentroMesa>
  );
}

// La mesa en color invertido, primera columna de la lista de alergias (él,
// v112.1: «la misma lógica de 1ª columna mesa y color invertido» que la
// lista para acomodadores): blanco y negrita sobre un recuadro oscuro. Se
// imprime con su fondo (print-color-adjust): sin él, el navegador quita los
// fondos al imprimir y el número blanco desaparecería del papel.
function MesaInvertida({ mesa }) {
  if (mesa == null) return <span style={{ color: C.charcoal }}>—</span>;
  return (
    <span
      data-mesa-invertida
      className="inline-flex justify-center px-1.5 tabular-nums"
      style={{ minWidth: "2em", background: C.relleno, color: C.blanco, fontWeight: 700, borderRadius: R.caja, WebkitPrintColorAdjust: "exact", printColorAdjust: "exact" }}
    >
      {mesa}
    </span>
  );
}

function CirculoTablon({ estado }) {
  if (!estado) return null;
  // Negro (v101.5-101.6): no puede entrar, no tiene teléfono.
  const sinTablon = !estado.entro && estado.sinTablon;
  const titulo = estado.entro
    ? `Entró al tablón el ${fechaYHora(estado.cuando)}`
    : sinTablon
      ? "Sin tablón: no tiene teléfono, y su enlace personal se manda por WhatsApp"
      : estado.sinAnio
        ? "Aún no ha entrado al tablón: falta su año de nacimiento, y sin él la puerta no le deja"
        : "Aún no ha entrado al tablón";
  return (
    <span className="ml-1.5 flex items-center flex-shrink-0">
      <Circulito color={estado.entro ? C.enVivo : sinTablon ? C.negro : C.peligro} titulo={titulo} />
    </span>
  );
}

// Con el número rojo puesto como filtro (él, v105), en lugar del circulito:
// el WhatsApp con su enlace personal ya escrito, para mandárselo una última
// vez (lib/recordatorioTablon.js), y el día en que se le mandó, si ya se
// hizo («✓ 30 nov», corto como en el «Aviso de pago»). Sin enlace (sin la
// dirección de la app), el circulito de siempre.
function RecordatorioTablon({ g, evento, token, onAbrir }) {
  const mensaje = mensajeRecordatorio(g, evento, token);
  const dia = diaRecordatorio(g);
  if (!mensaje) return <CirculoTablon estado={{ entro: false, sinTablon: false }} />;
  return (
    // Todos en una columna, al borde de la Lista del lado del pulgar (él,
    // v105.3: «que los iconos quedaran alineados en vertical»); con la mano
    // izquierda, al otro borde, delante del nombre (1.4).
    <span
      className="ml-auto pl-1.5 flex items-center gap-1 flex-shrink-0 zurdo:order-first zurdo:ml-0 zurdo:pl-0 zurdo:pr-1.5 zurdo:flex-row-reverse"
      data-recordatorio-tablon
    >
      <BotonWhatsapp telefono={g.telefono} nombre={nombreCompleto(g)} mensaje={mensaje} lado={28} onAbrir={onAbrir} />
      {dia && (
        <span
          className="flex items-center gap-0.5 whitespace-nowrap"
          title={`Enlace mandado el ${dia}`}
          aria-label={`Enlace mandado el ${dia}`}
          style={{ fontSize: T.pequeno, opacity: OP.secundario }}
        >
          <Check size={12} aria-hidden />
          {dia}
        </span>
      )}
    </span>
  );
}

// Filete dorado pegado al borde izquierdo de la fila de quien, además de
// invitado, es colaborador (él, 2026-09-24). Antes era una ★ detrás del
// nombre: estaba, pero en dorado claro y de letra pequeña -- hubo que
// ampliar una foto tres veces para verla, así que no marcaba nada.
//
// ⚠️ Habla por el BORDE a propósito. El FONDO ya está ocupado: es el rojo
// que late cuando a un invitado le faltan datos. Dos señales en el mismo
// canal se pisan; en canales distintos, una fila puede ser las dos cosas
// y se leen las dos.
//
// Y lo llevan TODAS las filas, transparente cuando no toca, incluidas la
// cabecera y los filtros: si solo lo llevaran unas, sus columnas se
// correrían 4 px y dejarían de cuadrar con las de al lado (norma 6).
const FILETE_COLABORADOR = 4;
// Lo que queda sin rellenar alrededor de la pastilla verde de quien ya
// llegó (v89.6): así se siguen viendo las filas.
const MARGEN_PASTILLA = 4;
// El tramo de edad (v90): dos cifras grandes, del ancho de «100».
const ESTILO_EDAD_TRAMO = { width: 52, fontSize: T.destacado, fontWeight: 700, color: C.ink, textAlign: "center", padding: "4px 0" };
const soloEdad = (v) => String(v).replace(/\D/g, "").slice(0, 3);

// "Colaborador" entra en el filtro de Función como un papel más (él,
// 2026-09-24: el filete dorado se ve, pero no se puede filtrar por él).
// Es la norma 16: llevar 10-12 invitados es una función del día, igual
// que ser acomodador. Va con una clave propia y no con la palabra suelta
// para que no choque si algún día él crea un rol llamado "Colaborador".
const FILTRO_ES_COLABORADOR = "es-colaborador";

// ⚠️ Las dos van FUERA del componente. Dentro, la lista filtrada se
// calcula muchas líneas antes de llegar aquí, y una `const` leída antes
// de su declaración revienta la pantalla entera ("Cannot access ... before
// initialization"). Pasó el 2026-09-24 al filtrar por Acomodador: el lint
// y el build lo dieron por bueno, porque solo falla al ejecutarse.

// Las columnas (título, ancho y orden) viven en lib/columnasLista.js: el
// índice de cada una ahí es el de tintaColumna, fondoColumna y celda.

// «Canciones para bailar» (v79.5): estrellas · canción · edad · ▶ (v81.1).
// La canción, del ancho de la más larga (él, v81.2), y la ventana con ella:
// todas las filas comparten las columnas de la lista (subgrid), así que la
// más larga marca el ancho de todas. Si no cabe en la pantalla, se recorta.
const COLUMNAS_CANCIONES = "4.5rem minmax(0, max-content) 3.5rem 2.25rem 2.25rem";
const FILA_CANCIONES = { gridColumn: "1 / -1", gridTemplateColumns: "subgrid" };

export function SeccionInvitados({
  data,
  asignarColaborador,
  ocupacionMesa,
  panelFlotante,
  setPanelFlotante,
  colaboradoresPendientes,
  filtros,
  setFiltros,
  onCerrar,
  // Presentes solo cuando esta sección vive en una ventana de verdad
  // del sistema operativo (usePopupWindow.js): `ventana` es el objeto
  // window de ESA ventana y `fijo` quita el marco flotante, que ahí lo
  // pone el sistema. Ver la regla de CLAUDE.md sobre no usar nunca
  // `window`/`document`/`alert` a secas dentro de una emergente.
  ventana,
  fijo,
}) {
  const { evento, persistEvento, colaboradores, invitados, mesas, persistInvitados, avisarColaborador, asistenciaEnVivo, borrarFotosDeFamilias } = data;
  // A quién se pueden asignar invitados: todos menos el DJ (v91.1).
  const colaboradoresAsignables = colaboradoresSinDj(colaboradores, invitados);
  // Quién ha entrado al tablón: llega al abrir la Lista (sin esperar a
  // pintarla) y se pone al día con ella abierta.
  useSeccion(data, "entradasTablon");
  const { entradasTablon } = data;
  const recuentoTablon = contarTablon(invitados, entradasTablon, evento);

  const [textoImport, setTextoImport] = useState("");
  // Los avisos de las mesas salen en una ventanita en medio de la pantalla:
  // el aviso de arriba de la lista no se ve si se está en la fila 100.
  const { preguntar, ventanaPregunta } = usePreguntaSeguridad();

  // «Exportar contactos» (v93.4): el archivo para Contactos del Mac, que
  // une los repetidos al aceptar (v93.6). Avisa al terminar y dónde está
  // (norma 9). Las reglas, en lib/exportarContactos.js.
  const exportarContactos = () => {
    const { texto, cuantos } = contactosDeInvitados(invitados, colaboradores, evento);
    if (!cuantos) {
      preguntar({ titulo: "Nada que exportar", texto: "Ningún invitado tiene todavía teléfono ni email.", soloAviso: true });
      return;
    }
    descargarBlob(ARCHIVO_CONTACTOS, new Blob([texto], { type: "text/vcard;charset=utf-8" }));
    preguntar({
      titulo: "Contactos exportados",
      texto: `${ARCHIVO_CONTACTOS}: ${cuantos === 1 ? "1 contacto" : `${cuantos} contactos`}, con su teléfono, su email y en Notas «${notaDelEvento(evento)}».\nLo tienes en tu carpeta de Descargas.\nEn el Mac: Contactos › Archivo › Importar…; si avisa de repetidos, acepta: los une y guarda tu nota y la del evento. No pulses «Revisar»: Contactos se cierra.`,
      soloAviso: true,
    });
  };
  const avisarMesa = (texto) => texto && preguntar({ titulo: "Mesa sin cambiar", texto, soloAviso: true });
  // Los avisos de las operaciones de lib/edicionInvitados.js: si traen
  // texto, es que NO se ha hecho el cambio (o se hizo con una salvedad).
  const avisarLista = (texto) => texto && preguntar({ titulo: "Lista de invitados", texto, soloAviso: true });
  // El número rojo del tablón (v105): quitar su filtro, y apuntar a quién se
  // le acaba de abrir el chat con su enlace (lib/recordatorioTablon.js).
  const quitarFiltroTablon = () => setFiltros((f) => ({ ...f, tablon: "" }));
  const apuntarRecordatorio = (id) => {
    const r = marcarRecordatorio(invitados, id);
    if (r.aviso) avisarLista(r.aviso);
    else persistInvitados(r.invitados);
  };
  const [mostrarImport, setMostrarImport] = useState(false);
  const [mostrarImportarTel, setMostrarImportarTel] = useState(false);
  const [mostrarAvisoPago, setMostrarAvisoPago] = useState(false);
  // La Lista reducida (él, v89.3): las columnas ocultas en ESTE aparato.
  const [ocultas, setOcultas] = useState(() => leerColumnasOcultas());
  const [mostrarAnadir, setMostrarAnadir] = useState(false);
  // Por niveles (lib/ordenNiveles.js, v72.5): vacío = por «Apellido, Nombre».
  const [orden, setOrden] = useState([]);
  const [ordenCanciones, setOrdenCanciones] = useState(ORDEN_CANCIONES_INICIAL);
  // La canción que se está corrigiendo: { invitadoId, hueco } (v79.6).
  const [cancionACorregir, setCancionACorregir] = useState(null);
  const [repasandoCanciones, setRepasandoCanciones] = useState(false);
  const [compartiendoDj, setCompartiendoDj] = useState(false);
  // Lo que pasó al «Pasar a Spotify» (v102.1): { tipo, texto }.
  const [avisoSpotify, setAvisoSpotify] = useState(null);
  const [modoEdicion, setModoEdicion] = useState(false);

  // "avisoPendiente" vive en el servidor (columna en invitados), no solo
  // en memoria — así no se pierde el rastro si cancelas o cierras la
  // ventana. Al cerrarla, si queda alguien pendiente, se pregunta.
  const [mostrarResumenAsignacion, setMostrarResumenAsignacion] = useState(false);
  const [enviandoAvisosAsignacion, setEnviandoAvisosAsignacion] = useState(false);
  const [mostrarRevision, setMostrarRevision] = useState(false);
  // Los filtros de la lista tal como estaban al abrir la Revisión. Tocar un
  // nombre del informe filtra la lista; al cerrar el informe, la lista
  // vuelve a como estaba (usuario, 2026-09-19: "si veo la revisión y no
  // hago cambios, debe poder salir y volver a ver la lista normal").
  const [filtrosAntesDeRevision, setFiltrosAntesDeRevision] = useState(null);
  const abrirRevision = () => {
    setFiltrosAntesDeRevision(filtros);
    setMostrarRevision(true);
  };
  const cerrarRevision = () => {
    if (filtrosAntesDeRevision) setFiltros(filtrosAntesDeRevision);
    setFiltrosAntesDeRevision(null);
    setMostrarRevision(false);
  };
  // Y si se cierra la ventana entera con la Revisión abierta, igual: al
  // volver, la lista no puede seguir filtrada por un nombre del informe.
  const filtrosAntesRef = useRef(null);
  useEffect(() => {
    filtrosAntesRef.current = filtrosAntesDeRevision;
  }, [filtrosAntesDeRevision]);
  useEffect(
    () => () => {
      if (filtrosAntesRef.current) setFiltros(filtrosAntesRef.current);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  // Avisos de la propia interfaz, NUNCA `window.alert`: dentro de una
  // ventana emergente ese diálogo sale en la pestaña principal (o no
  // sale) y además bloquea. Ya nos costó una ronda de bugs en Novedades.
  const [aviso, setAviso] = useState("");

  // Cada título se suma debajo de los anteriores, como en una hoja de
  // cálculo (él, v72.5): el primero manda y el siguiente ordena dentro.
  const cambiarOrden = (columna) => setOrden((o) => tocarTitulo(o, columna));

  const intentarCerrarInvitados = () => {
    if (colaboradoresPendientes.length > 0) {
      setMostrarResumenAsignacion(true);
      return;
    }
    onCerrar();
  };

  const enviarAvisosAsignacion = async () => {
    setEnviandoAvisosAsignacion(true);
    for (const c of colaboradoresPendientes) {
      await avisarColaborador(c.id);
    }
    setEnviandoAvisosAsignacion(false);
    setMostrarResumenAsignacion(false);
    onCerrar();
  };

  const cancelarAvisosAsignacion = () => {
    setMostrarResumenAsignacion(false);
    onCerrar();
  };

  // Los cinco campos pasan por la misma función de lib/edicionInvitados.js
  // (antes era el mismo `map` copiado cinco veces). Cambiar el apellido o
  // el grupo familiar saca a esa persona de su familia: eso lo avisa la
  // propia función, con la cifra de cuántos se quedan atrás. Y si la
  // familia tiene fotos o la invitación enviada, antes se pregunta (v98.3);
  // con «No», `volver` deja el campo como estaba.
  const editarCampo = (id, campo) => (valor, volver) => {
    const { invitados: siguiente, aviso } = cambiarCampo(invitados, id, campo, valor);
    if (siguiente === invitados) return avisarLista(aviso);
    const pregunta = preguntaCambioFamilia(invitados, siguiente, id, data);
    if (!pregunta) {
      persistInvitados(siguiente);
      return avisarLista(aviso);
    }
    preguntar({ ...pregunta, rotulo: "Sí", peligro: false, alConfirmar: () => persistInvitados(siguiente), alCancelar: volver });
  };
  const asignarGrupoFamiliar = (id, v, volver) => editarCampo(id, "grupoFamiliar")(v, volver);
  const asignarApellido = (id, v, volver) => editarCampo(id, "apellido")(v, volver);
  const asignarNombre = (id, v) => editarCampo(id, "nombre")(v);
  const asignarZona = (id, v) => editarCampo(id, "zona")(v);
  const asignarRolFamiliar = (id, v) => editarCampo(id, "rolFamiliar")(v);
  // El teléfono, con sus reglas (lib/edicionInvitados.js, v78.1).
  const asignarTelefono = (id, v) => {
    const { invitados: siguiente, aviso } = cambiarTelefono(invitados, id, v, evento);
    if (siguiente !== invitados) persistInvitados(siguiente);
    avisarLista(aviso);
  };

  // REGLA INFLEXIBLE del usuario (2026-09-19): una familia no se separa.
  // Poner o quitar la mesa a uno la pone o la quita a toda su familia
  // confirmada; si no caben todos, no se sienta a nadie y se avisa. Solo
  // se sientan confirmados (la mesa es sitio real), y quitar la mesa se
  // permite siempre. Toda la regla vive en lib/mesas.js.
  const asignarMesa = (id, mesaValue) => {
    setAviso("");
    const numero = mesaValue ? Number(mesaValue) : null;
    const { invitados: siguiente, aviso: motivo } = asignarMesaConSuFamilia(invitados, id, numero, mesas, { ordenFamiliares: data.ordenFamiliares });
    if (motivo) {
      avisarMesa(motivo);
      return;
    }
    persistInvitados(siguiente);
  };

  const importarInvitados = () => {
    const { invitados: siguiente, aviso } = importarFilas(invitados, parseImport(textoImport, colaboradores));
    if (siguiente !== invitados) {
      persistInvitados(siguiente);
      setTextoImport("");
    }
    avisarLista(aviso);
  };

  // Al confirmar a alguien cuya familia ya tiene mesa, se sienta con ella
  // (misma regla: la familia no se separa).
  const toggleConfirmar = (id) => {
    const { invitados: siguiente, aviso: motivo } = confirmarConSuFamilia(invitados, id, mesas);
    persistInvitados(siguiente);
    avisarMesa(motivo);
  };

  // Si era la última de su familia, sus fotos se van con ella (v99.5, él:
  // se quedaban en «Fotos sin familia»); la pregunta ya lo ha dicho.
  const eliminarInvitado = async (id) => {
    const { invitados: siguiente, aviso } = borrarInvitado(invitados, id, colaboradores);
    avisarLista(aviso);
    if (siguiente === invitados) return;
    const sinNadie = familiasQueSeQuedanSinNadie(invitados, siguiente);
    const error = await persistInvitados(siguiente);
    if (!error && sinNadie.length) await borrarFotosDeFamilias(sinNadie);
  };
  // Lo que la pregunta de borrar añade si se lleva las fotos de su familia.
  const cuantosPorFamilia = new Map();
  for (const g of invitados) cuantosPorFamilia.set(claveInvitacion(g), (cuantosPorFamilia.get(claveInvitacion(g)) || 0) + 1);
  const fotosQueSeVanCon = (g) => {
    const familia = claveInvitacion(g);
    const que = cuantosPorFamilia.get(familia) === 1 ? fotosDeLaFamilia(familia, data) : [];
    return que.length ? ` Es la última persona de «${familia}»: también se borran la ${que.join(" y la ")}.` : "";
  };

  // ---------- Rol de trabajo (2026-08-27) ----------
  // Un invitado que además trabaja EL DÍA del evento (empezando por
  // "acomodador") -- distinto de "colaborador" a propósito: no da
  // ningún acceso a la app, es solo una etiqueta para poder asignarlo
  // a un bloque del cronograma. Catálogo ABIERTO: no hay ninguna lista
  // fija en el código -- el propio anfitrión escribe el nombre del rol
  // la primera vez que lo necesita, y a partir de ahí ya aparece como
  // opción para cualquier otro invitado (se calcula solo, mirando qué
  // roles ya se han usado -- ninguna tabla ni columna de catálogo
  // aparte que mantener).
  const [invitadoRolAbierto, setInvitadoRolAbierto] = useState(null);
  const [nuevoRolTexto, setNuevoRolTexto] = useState("");
  const rolesConocidos = [
    ...new Set(invitados.flatMap((g) => (Array.isArray(g.rolesTrabajo) ? g.rolesTrabajo : []))),
  ].sort();

  const alternarRolTrabajo = (id, rol) => persistInvitados(alternarRol(invitados, id, rol).invitados);

  // Excluir del acceso al tablón público (2026-08-29): nombres que
  // nunca deben servir como respuesta válida, aunque el invitado esté
  // confirmado -- empezando por el propio anfitrión, cuyo nombre es
  // información pública (ver schema.sql, "excluidoTablon").
  const alternarExcluidoTablon = (id) => persistInvitados(alternarTablon(invitados, id).invitados);

  // «Lo invita el evento» (v103), con su pregunta de la familia (norma 11):
  // «No» es solo a esa persona; la ✕, nada.
  const faltaSqlInvita = faltaSqlInvitaEvento(invitados);
  const pedirInvitaEvento = (g) => {
    const p = preguntaInvitaEvento(invitados, g.id);
    if (!p) return;
    const aplicar = (familia) => {
      const { invitados: siguiente, aviso } = marcarInvitaEvento(invitados, g.id, p.marcar, { familia, evento });
      if (siguiente !== invitados) persistInvitados(siguiente);
      avisarLista(aviso);
    };
    preguntar({
      titulo: p.titulo,
      texto: p.texto,
      rotulo: "Sí",
      peligro: !p.marcar,
      alConfirmar: () => aplicar(p.familia),
      ...(p.familia && { otra: { rotulo: "No", alConfirmar: () => aplicar(false) } }),
    });
  };

  // «Baja de última hora» (v123): primero, si hay más de su familia, si es
  // para toda (norma 11); al marcar, luego si se queda su entrada pagada.
  // La ✕ de cualquiera de las dos, nada.
  const faltaSqlDeBaja = faltaSqlBaja(invitados);
  const pedirBaja = (g) => {
    const p = preguntaBaja(invitados, g.id);
    if (!p) return;
    const guardar = ({ invitados: siguiente, aviso }) => {
      if (siguiente !== invitados) persistInvitados(siguiente);
      avisarLista(aviso);
    };
    const preguntarPago = (familia) => {
      const q = preguntaPagoBaja(invitados, g.id, familia);
      if (!q) return;
      preguntar({
        titulo: q.titulo,
        texto: q.texto,
        rotulo: "Sí",
        peligro: false,
        alConfirmar: () => guardar(marcarBaja(invitados, g.id, { familia, pagada: true })),
        otra: { rotulo: "No", alConfirmar: () => guardar(marcarBaja(invitados, g.id, { familia, pagada: false })) },
      });
    };
    if (p.marcar && !p.familia) return preguntarPago(false);
    const siguientePaso = (familia) => (p.marcar ? preguntarPago(familia) : guardar(quitarBaja(invitados, g.id, { familia })));
    preguntar({
      titulo: p.titulo,
      texto: p.texto,
      rotulo: "Sí",
      peligro: !p.marcar,
      alConfirmar: () => siguientePaso(p.familia),
      ...(p.familia && { otra: { rotulo: "No", alConfirmar: () => siguientePaso(false) } }),
    });
  };

  const anadirRolNuevo = (id) => {
    const rol = nuevoRolTexto.trim();
    if (!rol) return;
    alternarRolTrabajo(id, rol);
    setNuevoRolTexto("");
  };

  // Responsable de un rol -- UNO SOLO para todo el evento, sea cual sea
  // el bloque del cronograma donde trabaje ese rol (a petición del
  // usuario: "el capitán de acomodadores será el mismo durante todo el
  // evento"). Vive en evento.rolesTrabajoResponsables ({ rol: invitadoId }),
  // no en el invitado ni en el bloque -- un único mapa por rol, para
  // que sirva igual si "acomodador" apareciera en más de un bloque.
  const responsablesRol = evento.rolesTrabajoResponsables || {};
  const marcarResponsable = (rol, invitadoId) =>
    persistEvento({ ...evento, rolesTrabajoResponsables: fijarResponsable(responsablesRol, rol, invitadoId) });

  const fueraDelDj = evento.cancionesFueraDj || [];
  const filasCanciones = () =>
    ordenarCanciones(
      cancionesPedidas(invitados, (g) => calcularEdad(g.anioNacimiento, evento)),
      ordenCanciones
    );

  // Las cifras de «Canciones para bailar» (v80): cuántas peticiones, cuántas
  // canciones distintas y cuánto duran todas juntas (con Deezer; la que no
  // tiene la suya cuenta 3½ min, y entonces la cifra lleva «≈»).
  const cifrasCanciones = () => {
    // Las cifras son las de lo que le llega al DJ (v84.3).
    const pedidas = cancionesPedidas(invitados, () => null).filter((f) => !fueraDelDj.includes(f.clave));
    const distintas = cancionesDistintas(pedidas);
    const { segundos, estimadas } = duracionTotal(distintas, evento.catalogoCanciones);
    return [
      { label: "Peticiones", value: pedidas.length },
      { label: "Distintas", value: distintas.length },
      {
        label: "Duración",
        value: `${estimadas ? "≈ " : ""}${textoDuracion(segundos)}`,
        titulo: estimadas ? `${estimadas} sin su duración de Deezer: cuentan 3½ min cada una. Se completan en «Repasar».` : "Con la duración de Deezer de cada una",
      },
    ];
  };

  // Para pasarla a Apple Music con TuneMyMusic (v81): cada canción una vez,
  // canción y artista en columnas aparte, separadas por comas.
  const exportarAppleMusic = () =>
    descargarCSV(
      `apple-music-${evento.nombre || "evento"}.csv`,
      ["Track name", "Artist name"],
      filasAppleMusic(cancionesDistintas(cancionesPedidas(invitados, () => null)), evento.catalogoCanciones),
      ","
    );

  // «Pasar a Spotify» (v102.1): las mismas canciones que el CSV de Apple
  // Music, copiadas, y TuneMyMusic abierto aparte. Desde la ventana que
  // tiene el foco: la Lista puede ser una ventana del sistema (`ventana`).
  const pasarCancionesASpotify = async () =>
    setAvisoSpotify(await pasarASpotify(ventana || window, cancionesDistintas(cancionesPedidas(invitados, () => null)), evento.catalogoCanciones));

  const imprimirPanelActivo = () => {
    setTimeout(() => {
      try {
        (ventana || window).print();
      } catch (_) {
        // Bloqueado por el navegador: el usuario puede usar Cmd/Ctrl+P a mano.
      }
    }, 60);
  };

  const exportarPanelActivoCSV = () => {
    if (panelFlotante === "tabla") {
      const filas = invitadosOrdenados.map((g) => {
        const col = resolverColaborador(g, colaboradores);
        return [
          `${g.apellido}, ${g.nombre}`,
          g.grupoFamiliar || g.apellido || "",
          g.zona || "",
          col ? col.nombre : "",
          g.mesa ?? "",
          textoConfirmacion(g),
          g.confirmado || esBajaUltimaHora(g) ? (g.pagado ? "Sí" : "No") : "",
        ];
      });
      descargarCSV(
        `invitados-${evento.nombre || "evento"}.csv`,
        ["Invitado", "Familia", "Zona", "Colaborador", "Mesa", "Confirmado", "Pagado"],
        filas
      );
    } else if (panelFlotante === "canciones") {
      // Como se ve en la ventana (v79.5): una línea por petición, sin
      // nombres, en el orden elegido.
      // Sin las que no pasan al DJ: en un CSV no se vería que van tachadas.
      const filas = filasCanciones().filter((f) => !fueraDelDj.includes(f.clave)).map((f) => [f.veces, f.cancion, f.edad ?? ""]);
      descargarCSV(`canciones-${evento.nombre || "evento"}.csv`, ["Veces", "Canción", "Edad"], filas);
    } else if (panelFlotante === "alergias") {
      // Como en pantalla: la mesa, primero (v112.1).
      const filas = ordenarPorApellidoNombre(invitados.filter(tieneAlergiaReal)).map((g) => [
        g.mesa ?? "",
        `${g.apellido}, ${g.nombre}`,
        alergiasUniformes(g.alergias),
      ]);
      descargarCSV(`alergias-${evento.nombre || "evento"}.csv`, ["Mesa", "Invitado", "Alergia"], filas);
    }
  };

  // La lista para acomodadores (él, v54.1; desde la v63.4, un solo PDF por
  // familia con el equipo al final). Desde la v111.7, se elige el orden:
  // por mesas (el turno del Plano) o por apellido.
  const descargarAcomodadores = async (orden) => {
    try {
      const familias = await descargarListaAcomodadores({ invitados, ordenFamiliares: data.ordenFamiliares, colaboradores, mesas, orden });
      // Por mesas sin ningún turno marcado, van por su número: se dice.
      const sinTurnos = orden === ORDEN_ACOMODADORES.MESAS && turnosSentar(mesas).size === 0;
      // Avisa al terminar (norma 9): la descarga pasa fuera de la pantalla.
      preguntar(
        familias
          ? {
              titulo: "Lista descargada",
              texto: `${archivoAcomodadores(orden)}\nLa tienes en tu carpeta de Descargas.${
                sinTurnos ? "\nSin «Orden para sentar» en el Plano de mesas, van por su número." : ""
              }`,
              soloAviso: true,
            }
          : { titulo: "Todavía no", texto: "No hay ninguna familia confirmada.", soloAviso: true }
      );
    } catch (error) {
      preguntar({
        titulo: "No se pudo",
        texto: "No se pudo descargar la lista para acomodadores. Vuelve a intentarlo.",
        detalle: error?.message,
        soloAviso: true,
      });
    }
  };

  const zonasUnicas = [...new Set(invitados.map((g) => g.zona).filter(Boolean))].sort();
  // El "numerito" ya existe en el filtro de Rol; se aplica igual aquí,
  // a petición del usuario (2026-09-05).
  const porZona = invitados.reduce((cuenta, g) => {
    const clave = g.zona || "sin";
    cuenta[clave] = (cuenta[clave] || 0) + 1;
    return cuenta;
  }, {});
  // Mismo "numerito" que Zona/Rol, aplicado a Colaborador (2026-09-05):
  // cuántos invitados tiene asignados cada uno, y aparte los que están
  // sin asignar (calculado con `resolverColaborador`, que es lo mismo
  // que usa el propio filtro para decidir a quién pertenece cada uno).
  const porColaborador = invitados.reduce((cuenta, g) => {
    const col = resolverColaborador(g, colaboradores);
    const clave = col ? col.id : "sin";
    cuenta[clave] = (cuenta[clave] || 0) + 1;
    return cuenta;
  }, {});
  const gruposFamiliaresUnicos = [
    ...new Set(invitados.map((g) => g.grupoFamiliar).filter(Boolean)),
  ].sort();

  // Lo que vale cada fila en cada columna, para ordenar (lib/ordenNiveles.js).
  const valorColumna = (g, columna) => {
    switch (columna) {
      case "grupoFamiliar":
        return (g.grupoFamiliar || g.apellido || "").toLowerCase();
      case "zona":
        return (g.zona || "").toLowerCase();
      // Sin año, al final: lo que se busca al ordenar por aquí son
      // los que sí lo tienen.
      case "anioBoda":
        return parseInt(g.anioBoda, 10) || 9999;
      // Los cónyuges arriba y juntos por familia: es como se
      // repasan cuando lo que buscas son los matrimonios.
      case "rolFamiliar":
        return `${g.rolFamiliar ? "0" : "1"}${(g.grupoFamiliar || g.apellido || "").toLowerCase()}${g.rolFamiliar || ""}`;
      case "colaborador":
        return (resolverColaborador(g, colaboradores)?.nombre || "").toLowerCase();
      case "mesa":
        return g.mesa ? Number(g.mesa) : 9999;
      case "confirmado":
        return g.confirmado ? 1 : 0;
      case "datos":
        return g.confirmado && datosCompletos(g) ? 2 : g.confirmado ? 1 : 0;
      case "pagado":
        return g.pagado ? 1 : 0;
      // Los que tienen función, arriba y juntos por función; los que
      // no tienen, al final. Es como se repasa cuando buscas a los
      // acomodadores.
      case "rolTrabajo": {
        const suyos = Array.isArray(g.rolesTrabajo) ? [...g.rolesTrabajo] : [];
        if (comoColaborador(g, colaboradores)) suyos.push("Colaborador");
        suyos.sort();
        return suyos.length > 0 ? `0${suyos.join(",")}` : "1";
      }
      default:
        return `${(g.apellido || "").toLowerCase()} ${(g.nombre || "").toLowerCase()}`;
    }
  };
  // Sin niveles, como siempre: por «Apellido, Nombre». Con niveles, por
  // debajo de ellos las familias juntas y cada persona por su nombre (él,
  // v72.5: «no debería separarlas»).
  const porNombre = (a, b) => valorColumna(a, "invitado").localeCompare(valorColumna(b, "invitado"), "es");
  const desempateOrden =
    orden.length === 0
      ? porNombre
      : (a, b) => valorColumna(a, "grupoFamiliar").localeCompare(valorColumna(b, "grupoFamiliar"), "es") || porNombre(a, b);

  const totalPresentes = invitados.filter((g) => g.presente).length;
  // El marcador de llegada solo tiene sentido EL DÍA del evento: se
  // enseña ese día (aunque no haya llegado nadie todavía, que es justo
  // cuando se empieza a mirar) y, fuera de esa fecha, únicamente si hay
  // alguien marcado -- para poder probarlo antes sin que el resto del
  // año sea ruido en la cabecera.
  // Sin fecha cerrada no hay "día del evento" que valga, aunque la fecha
  // provisional caiga hoy (usuario, 2026-09-21).
  const hoyEsElEvento = !evento.fechaSinConfirmar && evento.fecha === new Date().toISOString().slice(0, 10);
  const mostrarLlegada = hoyEsElEvento || totalPresentes > 0;
  // Su filtro (v90.1) solo vale mientras se ve el marcador: si no, no
  // habría dónde quitarlo.
  const filtroLlegada = mostrarLlegada ? filtros.llegada : "";
  // El del número rojo del tablón (v105), igual: solo con el recuento a la
  // vista.
  const filtroTablon = recuentoTablon ? filtros.tablon : "";
  // Y con él puesto, solo la columna del nombre, con su WhatsApp (él,
  // v105.2: «no necesito nada más en ese momento»). De paso: lo guardado en
  // «Columnas» (`ocultas`) no se toca.
  const soloNombre = filtroTablon === SIN_ENTRAR;
  const ocultasVistas = soloNombre ? SOLO_EL_NOMBRE : ocultas;

  const invitadosOrdenados = invitados
    .filter((g) => {
      if (filtros.texto) {
        // Se busca contra las dos formas: "Gatell, Juan" (como se
        // nombra en toda la app) y el nombre suelto, para que escribir
        // solo "juan" siga valiendo. Sin tildes ni comillas (v78.3:
        // «N´gabu» no encontraba «N'gabu»).
        if (!contiene(`${nombreCompleto(g)} ${g.nombre} ${g.grupoFamiliar || ""}`, filtros.texto)) return false;
      }
      if (filtros.grupoFamiliar && g.grupoFamiliar !== filtros.grupoFamiliar) return false;
      // "matrimonio" = los dos cónyuges (O y A), sin los hijos: el
      // filtro se llama "Mat." y tiene que enseñar exactamente eso.
      // "sin" = SIN REVISAR (el vacío ya no significa "suelto": para
      // eso está la S, que dice que esa fila ya se ha mirado).
      if (
        filtros.rolFamiliar === "matrimonio" &&
        g.rolFamiliar !== ROL_FAMILIAR.ESPOSO &&
        g.rolFamiliar !== ROL_FAMILIAR.ESPOSA
      )
        return false;
      if (filtros.rolFamiliar === "sin" && g.rolFamiliar) return false;
      if (Object.values(ROL_FAMILIAR).includes(filtros.rolFamiliar) && g.rolFamiliar !== filtros.rolFamiliar)
        return false;
      // Rol de TRABAJO del día (acomodador, barra...), no confundir con
      // el rol familiar. "sin" = no tiene ninguno.
      if (filtros.rolTrabajo) {
        const suyos = Array.isArray(g.rolesTrabajo) ? g.rolesTrabajo : [];
        const esColaborador = comoColaborador(g, colaboradores);
        if (filtros.rolTrabajo === FILTRO_ES_COLABORADOR) {
          if (!esColaborador) return false;
        } else if (filtros.rolTrabajo === "sin") {
          // "Sin función" es sin NINGÚN papel del día, y llevar invitados
          // es uno: un colaborador nunca está sin función.
          if (suyos.length > 0 || esColaborador) return false;
        } else if (!suyos.includes(filtros.rolTrabajo)) {
          return false;
        }
      }
      if (filtros.zona && g.zona !== filtros.zona) return false;
      if (filtros.anioBoda === "con" && !g.anioBoda) return false;
      if (filtros.anioBoda === "sin" && g.anioBoda) return false;
      if (filtros.colaboradorId === "sin") {
        if (resolverColaborador(g, colaboradores)) return false;
      } else if (filtros.colaboradorId) {
        const col = resolverColaborador(g, colaboradores);
        if (!col || col.id !== filtros.colaboradorId) return false;
      }
      if (filtros.mesa === "sin" && g.mesa) return false;
      if (filtros.mesa && filtros.mesa !== "sin" && String(g.mesa || "") !== filtros.mesa) return false;
      if (filtros.confirmado === "confirmado" && !g.confirmado) return false;
      if (filtros.confirmado === "tentativa" && (g.confirmado || g.noAsiste)) return false;
      if (filtros.confirmado === "noAsiste" && !g.noAsiste) return false;
      if (filtros.datos === "completo" && !(g.confirmado && datosCompletos(g))) return false;
      if (filtros.datos === "pendiente" && (!g.confirmado || datosCompletos(g))) return false;
      // Lo que le falta (v85): se combina con «Confirmado».
      const falta = FALTAS_DATOS.find((f) => f.valor === filtros.datos);
      if (falta && !falta.falta(g, evento)) return false;
      if (filtros.pagado === "pagado" && !g.pagado) return false;
      if (filtros.pagado === "pendiente" && g.pagado) return false;
      // El tramo de edad (v90), sin columna: se elige tocando «Edad media».
      if (!dentroDelTramo(g.anioNacimiento, evento, filtros.edadDesde, filtros.edadHasta)) return false;
      // «Faltan» / «Ya están» del marcador (v90.1): los mismos que cuenta.
      if (!enLaLlegada(g, evento, filtroLlegada)) return false;
      // El número rojo del tablón (v105): los mismos que cuenta.
      if (!enElFiltroTablon(g, entradasTablon, evento, filtroTablon)) return false;
      return true;
    })
    .slice()
    .sort(compararPorNiveles(orden, valorColumna, desempateOrden));

  // Invitado 1.2fr->1.8fr, Zona 0.8fr->1.1fr, Colaborador 1fr->1.3fr y
  // Mesa 0.8fr->1.1fr->1.4fr (Mesa necesitó una segunda pasada: seguía
  // sin caber "Mesa X (n/cap)"): mismo motivo en las cuatro -- la fila
  // entera se estira a la altura de su celda más alta, así que una
  // columna estrecha con texto que no cabe (el nombre del colaborador
  // seleccionado, el texto de la mesa) dejaba esa fila más alta que el
  // resto, y además costaba leerlas. Las demás columnas se reparten el
  // resto igual que antes (mismos números de fr entre ellas), solo
  // ceden algo de su porcentaje relativo del ancho total -- a petición
  // del usuario, 2026-08-20.
  // Familia 1fr -> 1.3fr, Confirmado 0.9fr -> 1.2fr, Colaborador
  // 1.3fr -> 1.8fr (mismo ancho que Invitado): mismo motivo, a
  // petición del usuario, 2026-08-20.
  // Definición de columnas ÚNICA: la comparten la cabecera, los filtros
  // y las filas, que desde la v22.2 viven dentro del mismo contenedor
  // (ver `cabeceraTabla`). Antes había que medir en píxeles para que dos
  // rejillas separadas coincidieran -- el navegador redondea las
  // fracciones `fr` de forma independiente en cada una, así que a partir
  // de la 2ª o 3ª columna se descuadraban solas. Siendo una sola pieza,
  // ese problema no puede existir.
  // ⚠️ La última columna (los tres iconos de acción) mide 92px FIJOS, no
  // "auto". Con "auto" el navegador la ajusta a su contenido, y ese
  // contenido es distinto en cada rejilla: tres botones en las filas y
  // nada en la cabecera y en los filtros. Así que cada una le daba una
  // anchura distinta, el sobrante se repartía distinto entre las `fr`, y
  // las columnas se iban descuadrando cada vez más hacia la derecha --
  // lo vio el usuario el 2026-09-05 y dio con la causa: "tienen tres
  // iconos al final que no tienen encabezado, están ocupando espacio del
  // resto". Con una medida fija, las tres rejillas parten de lo mismo.
  // En «Editar», una columna más: el Teléfono, junto al nombre (él, v78.1:
  // «solo visible al editar y no visible en normal»).
  const ANCHO_TELEFONO = "120px";
  // Los anchos, en lib/columnasLista.js; solo las columnas que se ven (v89.3).
  // Con «Solo el nombre» (v105.2), tampoco el teléfono.
  const conTelefono = modoEdicion && !soloNombre;
  const anchoTelefono = conTelefono ? ANCHO_TELEFONO : "";
  const columnasTabla = plantillaColumnas(ocultasVistas, anchoTelefono);
  const oculta = (idx) => ocultasVistas.has(COLUMNAS_LISTA[idx].id);
  // Al ocultar una columna se van su filtro y su orden (lib/columnasLista.js).
  const cambiarOcultas = (nuevas) => {
    const limpias = guardarColumnasOcultas(nuevas);
    setOcultas(limpias);
    const sinFiltro = filtrosSinOcultas(filtros, limpias);
    if (sinFiltro !== filtros) setFiltros(sinFiltro);
    const sinOrden = ordenSinOcultas(orden, limpias);
    if (sinOrden !== orden) setOrden(sinOrden);
  };
  // Recuadro que diferencia cada columna en la barra verde (cabecera +
  // filtros), en vez de las pequeñas líneas divisorias de antes (ya
  // quitadas de EncabezadoOrdenable para `claro`) -- sombra suave y
  // TRANSPARENTE (blanco al 7%, no un color sólido: se sigue viendo el
  // verde de fondo) alternando por columna, igual que ya se hace en las
  // filas de datos de más abajo (pero ahí es oscuro sobre blanco; aquí
  // claro sobre verde oscuro). El mismo tono en la celda de cabecera y
  // en la de su filtro justo debajo (con las esquinas redondeadas solo
  // arriba/abajo respectivamente) hace que las dos lean como un único
  // recuadro que "incluye nombre y filtro" -- a petición del usuario,
  // 2026-08-20.
  // Una sí y otra no, contando solo las que se ven (v89.3).
  const tintaColumnaCabecera = (idx) => (columnaSombreada(ocultasVistas, COLUMNAS_LISTA[idx].id) ? conAlfa(C.blanco, 0.07) : "transparent");
  // Una columna con algo puesto -- un filtro o un nivel de orden -- queda
  // señalada, como en una hoja de cálculo (él, v72.5: que se vea «no estás
  // viendo más porque esto está filtrado»; ordenar también cuenta). Su
  // título y su filtro, con la misma tinta: se leen como un solo recuadro.
  const columnaActiva = (idx) => {
    const columna = COLUMNAS_LISTA[idx].id;
    return Boolean(filtros[filtroDeColumna(columna)]) || orden.some((n) => n.columna === columna);
  };
  const tintaColumna = (idx) => (columnaActiva(idx) ? TINTA_COLUMNA_ACTIVA : tintaColumnaCabecera(idx));
  // El recuadro de la cabecera y del filtro; oculta, no se dibuja (v89.3).
  const fondoColumna = (idx) => ({ background: tintaColumna(idx), ...(oculta(idx) && { display: "none" }) });
  const colorTextoColumna = (idx) => (columnaActiva(idx) ? C.sobreDorado : C.goldClaro);
  const estiloFiltroColumna = (idx) => ({ ...filtroColumnaStyle, color: colorTextoColumna(idx) });

  // Sin pareja, en rojo: solo los que siguen a medias. Quien viene sin su
  // pareja y él lo dio por bueno en la Revisión cuenta como matrimonio (v71).
  const idsSueltos = new Set(conyugesSueltos(invitados).filter((g) => !vieneSinPareja(g)).map((g) => g.id));
  // Los años que cumplen EL DÍA DEL EVENTO, no hoy: es el número que va
  // en el sello de la foto de cada pareja.
  const anioEvento = anioDelEvento(evento.fecha);
  const aniversarioDe = (g) => {
    const anio = parseInt(g.anioBoda, 10);
    return anioEvento && Number.isFinite(anio) && anio > 1900 ? anioEvento - anio : null;
  };
  // Informe de revisión: solo lee, no toca nada. Ver
  // lib/revisionInvitados.js para lo que comprueba y por qué.
  const { hallazgos, excepciones: excepcionesRevision } = revisarConExcepciones(invitados, evento, colaboradores, data);

  // Dar por bueno un caso concreto que la Revisión señala (usuario,
  // 2026-09-19): pregunta antes, y se guarda en el propio invitado.
  const permitirExcepcion = (g, h) =>
    preguntar({
      titulo: "¿Permitir esta excepción?",
      texto:
        `${nombreCompleto(g)}: «${h.titulo}».\n` +
        "La Revisión dejará de avisar de este caso; de los demás, no. Se puede deshacer abajo, en «Excepciones permitidas».",
      rotulo: "Sí",
      peligro: false,
      alConfirmar: () => persistInvitados(marcarExcepcion(invitados, g.id, h.clave).invitados),
    });
  const quitarExcepcion = (g, clave) =>
    persistInvitados(desmarcarExcepcion(invitados, g.id, clave).invitados);
  // El "numerito" que pidió el usuario, pero dentro del propio filtro:
  // así se ven los cinco papeles a la vez, en vez de tener que filtrar
  // uno por uno para saber cuántos hay de cada.
  const totalMatrimonios = contarMatrimonios(invitados);
  // Las unidades familiares (él, v65), confirmadas o no: los grupos, no los
  // apellidos (Abreu01 y Abreu02 son dos). La misma clave que el resto de la
  // app (claveFamilia).
  const totalFamilias = new Set(invitados.map(claveFamilia).filter(Boolean)).size;
  const porRol = invitados.reduce((cuenta, g) => {
    const clave = g.rolFamiliar || "sin";
    cuenta[clave] = (cuenta[clave] || 0) + 1;
    return cuenta;
  }, {});
  const conCuenta = (texto, clave) => `${texto} (${porRol[clave] || 0})`;
  const sinRevisar = invitados.filter((g) => !g.rolFamiliar).length;
  const llegadas = cuentaLlegadas(invitados, evento);
  // Los que dijeron que no van (él, v61: al cobrar a su familia, o sin
  // pagar a tiempo): ni confirmados ni por confirmar. La misma cuenta que
  // «Mesas y acomodación» (cuentaConfirmacion).
  const { previstos: totalInvitados, confirmados: confirmadosCount, noAsisten: noAsistenCount, sinConfirmar: sinConfirmarCount } =
    cuentaConfirmacion(invitados);
  const edadMedia = edadPromedio(invitadosOrdenados, evento);
  const textoEdadMedia = edadMedia === null ? "—" : `${edadMedia} años`;
  // "Lista global" -> "Previstos" y "Tentativa" -> "Sin confirmar":
  // nombres más precisos, a petición del usuario 2026-08-20 -- el
  // primero es el TOTAL (confirmados + sin confirmar), y "Lista global"
  // sonaba a lista ya cerrada/definitiva cuando en realidad la mayoría
  // de esas personas todavía no han respondido; el segundo es
  // exactamente eso, quien de ese total no ha confirmado todavía.
  // De dos en dos, cada pareja en su recuadro (él, 2026-08-20); la edad, en
  // el suyo (v90): se toca para filtrar por tramo, y con el tramo puesto,
  // el tramo y cuántos hay en él, al lado de la edad media de esos.
  const tramoPuesto = hayTramo(filtros.edadDesde, filtros.edadHasta);
  const recuadrosResumen = [
    [
      { label: "Previstos", value: totalInvitados },
      { label: "Sin confirmar", value: sinConfirmarCount },
    ],
    [
      { label: "Confirmados", value: confirmadosCount },
      ...(noAsistenCount ? [{ label: "No asisten", value: noAsistenCount }] : []),
    ],
  ];
  const resumen = [
    // Matrimonios: un esposO + una esposA dentro del mismo grupo
    // familiar (2026-09-03). Ver lib/matrimonios.js.
    { label: "Familias", value: totalFamilias },
    { label: "Matrimonios", value: totalMatrimonios },
    // Solo aparece si hay algo que corregir: en cuanto está todo
    // emparejado, deja de ocupar sitio.
    ...(idsSueltos.size ? [{ label: "Sin pareja", value: idsSueltos.size, alerta: true }] : []),
    // Cuánto queda por repasar: es lo que hace útil que el vacío
    // signifique "sin rol" y no "suelto" (la etiqueta pasó de "Sin
    // revisar" a "Sin rol" el 2026-09-14, a petición del usuario: dice
    // mejor lo que falta). Desaparece al terminar.
    ...(sinRevisar ? [{ label: "Sin rol", value: sinRevisar }] : []),
    // Solo con algún filtro puesto: si no, repetiría "Previstos".
    ...(invitadosOrdenados.length !== totalInvitados
      ? [{ label: "Mostrando", value: `${invitadosOrdenados.length}/${totalInvitados}` }]
      : []),
  ];

  // Los 6 botones de la cabecera (Imprimir/Canciones/Alergias/Formulario/
  // Editar/Importar) se esconden en un desplegable ("Acciones"), en vez
  // de ir todos sueltos en una fila -- a petición del usuario,
  // 2026-08-20. Mismo componente MenuFlotante que ya usa el resto de la
  // app (Abrir sección…, Modo pruebas...) en vez de un desplegable
  // nuevo. Formulario/Editar/Importar activan un panel que se queda abierto
  // debajo -- el "✓ " delante de la etiqueta cuando está activo es el
  // mismo convenio ya usado en DesplegableSecciones.jsx para señalar
  // "esto ya está abierto". Alergias conserva su fondo propio (la única
  // que avisa de algo), igual que llevaba suelta.
  const erroresRevision = hallazgos.filter((h) => h.tipo === "error").length;
  const opcionesMenuInvitados = [
    {
      id: "revision",
      // Escondido aquí a petición del usuario (2026-09-04): arriba de la
      // lista ocupaba sitio siempre. El número va en la etiqueta para
      // que un fallo se vea sin tener que abrir el menú -- si no, un
      // informe escondido es un informe que nadie mira.
      etiqueta: "Revisión" + (erroresRevision ? ` (${erroresRevision})` : ""),
      marcado: mostrarRevision,
      icono: ClipboardCheck,
      ...(erroresRevision ? { fondo: C.peligro, color: C.blanco } : {}),
      onClick: () => (mostrarRevision ? cerrarRevision() : abrirRevision()),
    },
    ...(invitados.length > 0
      ? [
          { id: "imprimir", etiqueta: "Imprimir", icono: Printer, onClick: () => setPanelFlotante("tabla") },
          { id: "canciones", etiqueta: "Canciones", icono: Music, onClick: () => setPanelFlotante("canciones") },
          {
            id: "alergias",
            etiqueta: "Alergias",
            icono: AlertTriangle,
            fondo: C.wax,
            color: C.blanco,
            onClick: () => setPanelFlotante("alergias"),
          },
        ]
      : []),
    {
      id: "anadir",
      ...FORMULARIO_INVITADO,
      marcado: mostrarAnadir,
      onClick: () => setMostrarAnadir((v) => !v),
    },
    {
      id: "editar",
      // «Edición» siempre (él, v93.7), dorada si está abierta y verde si no,
      // como Formulario o Importar: «Terminar edición» no cabía en el botón.
      etiqueta: "Edición",
      marcado: modoEdicion,
      icono: Pencil,
      onClick: () => setModoEdicion((v) => !v),
    },
    {
      id: "importar",
      etiqueta: "Importar",
      marcado: mostrarImport,
      icono: Copy,
      onClick: () => setMostrarImport((v) => !v),
    },
    // Las dos con la agenda, «Contactos» y un icono de entrada o de salida
    // (él, v93.7): «Exportar contactos» no cabía en el botón (norma 4).
    // Entran los teléfonos desde el archivo de Contactos (v78.2)…
    {
      id: "importarTelefonos",
      etiqueta: "Contactos",
      titulo: "Importar teléfonos desde Contactos",
      marcado: mostrarImportarTel,
      icono: LogIn,
      onClick: () => setMostrarImportarTel((v) => !v),
    },
    // …y salen sus datos a la agenda del teléfono (v93.4).
    {
      id: "exportarContactos",
      etiqueta: "Contactos",
      titulo: "Exportar a Contactos",
      icono: LogOut,
      onClick: () => exportarContactos(),
    },
    // El anfitrión escribe por WhatsApp a cada uno que no ha pagado (él, v89).
    {
      id: "avisoPago",
      etiqueta: "Aviso de pago",
      marcado: mostrarAvisoPago,
      icono: Wallet,
      onClick: () => setMostrarAvisoPago((v) => !v),
    },
    // Qué columnas se ven en este aparato (él, v89.3). Pegado al botón,
    // como «Abrir sección…», no una ventana aparte (él, v89.4): una fila
    // por columna con su casilla; el nombre no sale, se ve siempre.
    {
      id: "columnas",
      etiqueta: "Columnas",
      icono: Columns3,
      submenu: [
        ...COLUMNAS_LISTA.filter((c) => !c.fija).map((c) => ({
          id: `columna-${c.id}`,
          etiqueta: c.titulo,
          icono: ocultas.has(c.id) ? Square : SquareCheck,
          // Las que se ven, en dorado: se distingue de un vistazo.
          marcado: !ocultas.has(c.id),
          onClick: () => cambiarOcultas(alternarColumna(ocultas, c.id)),
        })),
        ...(ocultas.size ? [{ id: "columnas-todas", etiqueta: "Ver todas", icono: Undo2, onClick: () => cambiarOcultas(new Set()) }] : []),
      ],
    },
  ];

  // ---------- Cabecera de columnas + filtros ----------
  // ⚠️ Viven DENTRO del mismo contenedor que las filas, compartiendo la
  // MISMA definición de rejilla (`columnasTabla`). No es un detalle: son
  // una sola pieza, y por eso cuadran por construcción.
  //
  // Hasta la v22.1 vivían en la barra verde de la ventana, o sea en OTRO
  // sitio del documento, y se hacían coincidir midiendo en píxeles el
  // ancho de cada columna abajo para copiárselo arriba. De ahí salieron,
  // uno detrás de otro: la cabecera saliéndose del marco, una sola
  // columna ocupándolo todo, dos columnas gigantes, los filtros
  // recortados por abajo. Todos el mismo fallo -- una medida tomada en
  // mal momento. El usuario lo vio antes que yo: "en realidad la lista
  // debería ser todo una sola pieza".
  //
  // `sticky`: se quedan pegados arriba al desplazar la lista, así que se
  // siguen viendo como la cabecera de siempre.
  // Motivo por el que se ha rechazado una asignación de colaborador
  // (falta el rol familiar). Se enseña aquí dentro, no con un diálogo
  // del navegador: esta lista vive en una ventana aparte.
  const [avisoAsignacion, setAvisoAsignacion] = useState("");

  const cabeceraTabla = (
    <div
      style={{
        position: "sticky",
        top: 0,
        zIndex: 2,
        background: C.relleno,
        borderBottom: `1px solid ${C.gold}`,
      }}
    >
<div className="flex flex-col gap-1">
            {/* mt-3: separa la cabecera de columnas de los 4 recuadros
                informativos de arriba (Previstos/Sin confirmar/
                Confirmados/Edad media, en `extra`) -- antes quedaba
                pegada justo debajo, a petición del usuario, 2026-08-20,
                se baja para acercarla más a los filtros/la lista y
                diferenciarla mejor de los recuadros. */}
            {/* La línea de texto suelto "Edad media: X años" que iba
                aquí se quitó -- ahora es un recuadro más junto a Lista
                global/Tentativa/Confirmados, arriba en `extra` (a
                petición del usuario, 2026-08-20). */}
            {/* Sin `minWidth: 780` aquí (a diferencia de la tabla de
                abajo, que sí lo lleva dentro de su propio contenedor con
                scroll horizontal propio) -- en móvil vertical, la
                ventana se encoge (ancho = calc(100vw - 48px), ver el
                `ancho` de más arriba) y esta fila, al no tener scroll
                propio, se salía literalmente fuera del marco de la
                ventana en vez de encogerse con ella. Sigue coincidiendo
                con la tabla en horizontal/escritorio (ahí la ventana ya
                es más ancha que 780 de sobra) -- a petición del usuario,
                2026-08-18. */}
            <div className="rounded" onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()}>
              {/* Sin `px-3` aquí (a diferencia de como estaba antes): esos
                  12px a cada lado encogían el ancho de ESTE grid 24px por
                  debajo del de las filas de datos (que no llevan ningún
                  padding de fila, solo padding por celda) -- mismo
                  columnasTabla mismos números de fr, pero repartidos
                  sobre un ancho total distinto, así que los límites de
                  columna quedaban desplazados y el sombreado de la tabla
                  no coincidía con su filtro de aquí arriba. Quitado en
                  esta fila y en la de filtros de más abajo -- a petición
                  del usuario, 2026-08-18. */}
              <div
                // text-sm + font-bold + más letterSpacing (antes text-xs
                // normal): para que los títulos de columna resalten más
                // -- a petición del usuario, 2026-08-20.
                className="grid text-sm font-bold uppercase text-center"
                style={{
                  gridTemplateColumns: columnasTabla,
                  borderLeft: `${FILETE_COLABORADOR}px solid transparent`,
                  color: C.goldClaro,
                  fontFamily: "'IBM Plex Mono', monospace",
                  letterSpacing: "0.03em",
                }}
              >
                <span style={{ ...fondoColumna(0), borderRadius: `${R.caja}px ${R.caja}px 0 0` }}>
                  <EncabezadoOrdenable claro sinDivisor invertido={columnaActiva(0)} columna="invitado" orden={orden} onClick={cambiarOrden}>
                    {tituloColumna("invitado")}
                  </EncabezadoOrdenable>
                </span>
                {conTelefono && (
                  <span className="flex items-center justify-center" style={{ minWidth: 0 }}>
                    Teléfono
                  </span>
                )}
                <span style={{ ...fondoColumna(1), borderRadius: `${R.caja}px ${R.caja}px 0 0` }}>
                  <EncabezadoOrdenable claro sinDivisor invertido={columnaActiva(1)} columna="grupoFamiliar" orden={orden} onClick={cambiarOrden}>
                    {tituloColumna("grupoFamiliar")}
                  </EncabezadoOrdenable>
                </span>
                {/* Papel en la familia: O esposo, A esposa, H hijo, y en
                    blanco una unidad suelta (2026-09-04). Sirve
                    para contar los matrimonios y para la ventana
                    "Matrimonios" -- cada pareja tiene su foto de boda y
                    se les hará otra en el evento. */}
                <span style={{ ...fondoColumna(2), borderRadius: `${R.caja}px ${R.caja}px 0 0` }}>
                  <EncabezadoOrdenable claro sinDivisor invertido={columnaActiva(2)} columna="rolFamiliar" orden={orden} onClick={cambiarOrden}>
                    {tituloColumna("rolFamiliar")}
                  </EncabezadoOrdenable>
                </span>
                {/* Año de boda y los años que cumplen EN EL AÑO DEL
                    EVENTO -- el número del sello de "Las bodas de
                    todos". Vive aquí, y no en una ventana aparte, desde
                    que se quitó la de Matrimonios: filtrando por O sale
                    una fila por pareja, que es justo esa lista
                    (2026-09-04). */}
                <span style={{ ...fondoColumna(3), borderRadius: `${R.caja}px ${R.caja}px 0 0` }}>
                  <EncabezadoOrdenable claro sinDivisor invertido={columnaActiva(3)} columna="anioBoda" orden={orden} onClick={cambiarOrden}>
                    {tituloColumna("anioBoda")}
                  </EncabezadoOrdenable>
                </span>
                <span style={{ ...fondoColumna(4), borderRadius: `${R.caja}px ${R.caja}px 0 0` }}>
                  <EncabezadoOrdenable claro sinDivisor invertido={columnaActiva(4)} columna="zona" orden={orden} onClick={cambiarOrden}>
                    {tituloColumna("zona")}
                  </EncabezadoOrdenable>
                </span>
                <span style={{ ...fondoColumna(5), borderRadius: `${R.caja}px ${R.caja}px 0 0` }}>
                  <EncabezadoOrdenable claro sinDivisor invertido={columnaActiva(5)} columna="colaborador" orden={orden} onClick={cambiarOrden}>
                    {tituloColumna("colaborador")}
                  </EncabezadoOrdenable>
                </span>
                <span style={{ ...fondoColumna(6), borderRadius: `${R.caja}px ${R.caja}px 0 0` }}>
                  <EncabezadoOrdenable claro sinDivisor invertido={columnaActiva(6)} columna="mesa" orden={orden} onClick={cambiarOrden}>
                    {tituloColumna("mesa")}
                  </EncabezadoOrdenable>
                </span>
                <span style={{ ...fondoColumna(7), borderRadius: `${R.caja}px ${R.caja}px 0 0` }}>
                  <EncabezadoOrdenable claro sinDivisor invertido={columnaActiva(7)} columna="confirmado" orden={orden} onClick={cambiarOrden}>
                    {tituloColumna("confirmado")}
                  </EncabezadoOrdenable>
                </span>
                <span style={{ ...fondoColumna(8), borderRadius: `${R.caja}px ${R.caja}px 0 0` }}>
                  <EncabezadoOrdenable claro sinDivisor invertido={columnaActiva(8)} columna="datos" orden={orden} onClick={cambiarOrden}>
                    {tituloColumna("datos")}
                  </EncabezadoOrdenable>
                </span>
                <span style={{ ...fondoColumna(9), borderRadius: `${R.caja}px ${R.caja}px 0 0` }}>
                  <EncabezadoOrdenable claro sinDivisor invertido={columnaActiva(9)} columna="pagado" orden={orden} onClick={cambiarOrden}>
                    {tituloColumna("pagado")}
                  </EncabezadoOrdenable>
                </span>
                {/* El título va ARRIBA y el filtro abajo, como en todas
                    las demás columnas (usuario, 2026-09-23: lo tenía al
                    revés). "Función" es lo que hace esa persona el día
                    del evento — acomodador, barra… */}
                <span style={{ ...fondoColumna(10), borderRadius: `${R.caja}px ${R.caja}px 0 0` }}>
                  <EncabezadoOrdenable claro sinDivisor invertido={columnaActiva(10)} columna="rolTrabajo" orden={orden} onClick={cambiarOrden}>
                    {tituloColumna("rolTrabajo")}
                  </EncabezadoOrdenable>
                </span>
              </div>
              {/* Fila de filtros, subida aquí junto a la cabecera de
                  columnas (antes vivía sola en la caja blanca) -- a
                  petición del usuario, 2026-08-18: "quiero que los campos
                  que están debajo de los encabezados sean parte de la
                  cabecera de la lista invitados". Mismo `columnasTabla`
                  que la fila de arriba, sin ningún hueco entre columnas
                  (columna y filtro pegados, a petición del usuario) --
                  así que siguen coincidiendo columna a columna entre sí y
                  con la tabla de más abajo. */}
              <div
                className="grid pb-1"
                // marginBottom: -12 contrarresta el pb-3 (12px) que
                // VentanaFlotante.jsx aplica siempre al final de
                // `subtitulo` -- sin esto quedaba una franja verde
                // vacía entre los filtros y la lista blanca de abajo,
                // señalada por el usuario, 2026-08-20 (mismo tipo de
                // arreglo que el marginTop:-16 ya usado para el hueco
                // equivalente del lado del cuerpo).
                style={{
                  gridTemplateColumns: columnasTabla,
                  borderLeft: `${FILETE_COLABORADOR}px solid transparent`,
                }}
              >
                {/* Cada celda de filtro va envuelta en el mismo recuadro
                    (misma `tintaColumna(idx)`) que su cabecera
                    de arriba, con las esquinas redondeadas solo abajo --
                    juntas, cabecera+filtro se leen como un único
                    recuadro por columna, a petición del usuario,
                    2026-08-20. */}
                <span style={{ ...fondoColumna(0), borderRadius: `0 0 ${R.caja}px ${R.caja}px` }}>
                  <TextInputEnVentanaAparte
                    value={filtros.texto}
                    onCambio={(texto) => setFiltros({ ...filtros, texto })}
                    placeholder="Buscar..."
                    style={{
                      border: "none",
                      background: "transparent",
                      color: colorTextoColumna(0),
                      fontFamily: "'IBM Plex Mono', monospace",
                      padding: "2px 5px",
                      fontSize: T.pequeno,
                      width: "100%",
                      minWidth: 0,
                      boxSizing: "border-box",
                    }}
                  />
                </span>
                {conTelefono && <span />}
                <span style={{ ...fondoColumna(1), borderRadius: `0 0 ${R.caja}px ${R.caja}px` }}>
                  <select
                    value={filtros.grupoFamiliar}
                    onChange={(e) => setFiltros({ ...filtros, grupoFamiliar: e.target.value })}
                    style={estiloFiltroColumna(1)}
                  >
                    <option value="">Todos</option>
                    {gruposFamiliaresUnicos.map((gf) => (
                      <option key={gf} value={gf}>
                        {gf}
                      </option>
                    ))}
                  </select>
                </span>
                <span style={{ ...fondoColumna(2), borderRadius: `0 0 ${R.caja}px ${R.caja}px` }}>
                  <select
                    value={filtros.rolFamiliar}
                    onChange={(e) => setFiltros({ ...filtros, rolFamiliar: e.target.value })}
                    style={{
                      ...inputStyle,
                      border: "none",
                      background: "transparent",
                      color: colorTextoColumna(2),
                      fontFamily: "'IBM Plex Mono', monospace",
                      padding: "2px 0",
                      fontSize: T.pequeno,
                      width: "100%",
                      minWidth: 0,
                      // Misma razón que en la celda de datos: la flecha
                      // no cabe en una columna tan estrecha.
                      appearance: "none",
                      WebkitAppearance: "none",
                      MozAppearance: "none",
                      textAlign: "center",
                      textAlignLast: "center",
                      cursor: "pointer",
                      boxSizing: "border-box",
                    }}
                    title="Filtrar por papel en la familia"
                  >
                    <option value="">Todos</option>
                    {/* PAREJAS, no personas: 48 matrimonios, aunque al
                        elegirlo se vean sus 96 filas. Poner 96 aquí era
                        contar cónyuges y llamarlos matrimonios. */}
                    <option value="matrimonio">Mat. ({totalMatrimonios})</option>
                    <option value={ROL_FAMILIAR.ESPOSO}>{conCuenta("O", ROL_FAMILIAR.ESPOSO)}</option>
                    <option value={ROL_FAMILIAR.ESPOSA}>{conCuenta("A", ROL_FAMILIAR.ESPOSA)}</option>
                    <option value={ROL_FAMILIAR.HIJO}>{conCuenta("H", ROL_FAMILIAR.HIJO)}</option>
                    <option value={ROL_FAMILIAR.PADRE}>{conCuenta("P", ROL_FAMILIAR.PADRE)}</option>
                    <option value={ROL_FAMILIAR.SUELTO}>{conCuenta("S", ROL_FAMILIAR.SUELTO)}</option>
                    <option value="sin">{conCuenta("Sin rol", "sin")}</option>
                  </select>
                </span>
                <span style={{ ...fondoColumna(3), borderRadius: `0 0 ${R.caja}px ${R.caja}px` }}>
                  <select
                    value={filtros.anioBoda}
                    onChange={(e) => setFiltros({ ...filtros, anioBoda: e.target.value })}
                    style={estiloFiltroColumna(3)}
                    title="Filtrar por año de boda"
                  >
                    <option value="">Todos</option>
                    <option value="con">Con año</option>
                    <option value="sin">Sin año</option>
                  </select>
                </span>
                <span style={{ ...fondoColumna(4), borderRadius: `0 0 ${R.caja}px ${R.caja}px` }}>
                  <select
                    value={filtros.zona}
                    onChange={(e) => setFiltros({ ...filtros, zona: e.target.value })}
                    style={estiloFiltroColumna(4)}
                  >
                    <option value="">Todas</option>
                    {zonasUnicas.map((z) => (
                      <option key={z} value={z}>
                        {z} ({porZona[z] || 0})
                      </option>
                    ))}
                  </select>
                </span>
                <span style={{ ...fondoColumna(5), borderRadius: `0 0 ${R.caja}px ${R.caja}px` }}>
                  <select
                    value={filtros.colaboradorId}
                    onChange={(e) => setFiltros({ ...filtros, colaboradorId: e.target.value })}
                    style={estiloFiltroColumna(5)}
                  >
                    <option value="">Todos</option>
                    <option value="sin">Sin asignar ({porColaborador.sin || 0})</option>
                    {colaboradoresAsignables.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nombre} ({porColaborador[c.id] || 0})
                      </option>
                    ))}
                  </select>
                </span>
                <span style={{ ...fondoColumna(6), borderRadius: `0 0 ${R.caja}px ${R.caja}px` }}>
                  <select
                    value={filtros.mesa}
                    onChange={(e) => setFiltros({ ...filtros, mesa: e.target.value })}
                    style={estiloFiltroColumna(6)}
                  >
                    <option value="">Todas</option>
                    {/* "Sin mesa" vive aquí, en el filtro, y no en el
                        informe de revisión: la lista es la raíz y esto
                        se puede mirar columna a columna. */}
                    <option value="sin">Sin mesa</option>
                    {mesas.map((m) => (
                      <option key={m.numero} value={String(m.numero)}>
                        {m.numero}
                      </option>
                    ))}
                  </select>
                </span>
                <span style={{ ...fondoColumna(7), borderRadius: `0 0 ${R.caja}px ${R.caja}px` }}>
                  <select
                    value={filtros.confirmado}
                    onChange={(e) => setFiltros({ ...filtros, confirmado: e.target.value })}
                    style={estiloFiltroColumna(7)}
                  >
                    <option value="">Todos</option>
                    <option value="confirmado">Confirmado</option>
                    <option value="tentativa">Sin confirmar</option>
                    {noAsistenCount > 0 && <option value="noAsiste">No asiste</option>}
                  </select>
                </span>
                <span style={{ ...fondoColumna(8), borderRadius: `0 0 ${R.caja}px ${R.caja}px` }}>
                  <select
                    value={filtros.datos}
                    onChange={(e) => setFiltros({ ...filtros, datos: e.target.value })}
                    style={estiloFiltroColumna(8)}
                  >
                    <option value="">Todos</option>
                    <option value="completo">Completos</option>
                    <option value="pendiente">Por recopilar</option>
                    {FALTAS_DATOS.map((f) => (
                      <option key={f.valor} value={f.valor}>
                        {f.rotulo}
                      </option>
                    ))}
                  </select>
                </span>
                <span style={{ ...fondoColumna(9), borderRadius: `0 0 ${R.caja}px ${R.caja}px` }}>
                  <select
                    value={filtros.pagado}
                    onChange={(e) => setFiltros({ ...filtros, pagado: e.target.value })}
                    style={estiloFiltroColumna(9)}
                  >
                    <option value="">Todos</option>
                    <option value="pagado">Pagado</option>
                    <option value="pendiente">Pendiente</option>
                  </select>
                </span>
                {/* Filtro por rol de trabajo, en la misma columna que su
                    icono. Estrecho a propósito: la columna mide 100 px y
                    es la última (usuario, 2026-09-23: "de una letra o
                    dos, no más ancho"). Solo aparece si ya hay algún rol
                    creado — si no, sería un desplegable vacío. */}
                <span style={{ ...fondoColumna(10), borderRadius: `0 0 ${R.caja}px ${R.caja}px` }}>
                  {(rolesConocidos.length > 0 || colaboradores.length > 0) && (
                    <select
                      value={filtros.rolTrabajo || ""}
                      onChange={(e) => setFiltros({ ...filtros, rolTrabajo: e.target.value })}
                      title="Filtrar por la función del día (acomodador, barra…)"
                      // Mismo estilo EXACTO que el de «Pagado»: la flecha quitada y el texto centrado
                      // son solo de las columnas estrechísimas (rol
                      // familiar, datos), no del resto. Lo señaló el
                      // usuario, 2026-09-23.
                      style={estiloFiltroColumna(10)}
                    >
                      {/* ⚠️ Aquí NO vale "Todos", aunque sea lo que dicen
                          los demás: esta columna es la de los iconos y no
                          tiene título encima, así que el desplegable es lo
                          único que puede decir de qué filtra. Y ya hay otro
                          filtro de "rol" en la tabla (el familiar), así que
                          la palabra tiene que separarlos. Lo vio el usuario,
                          2026-09-23. */}
                      <option value="">Todos</option>
                      <option value={FILTRO_ES_COLABORADOR}>Colaborador</option>
                      {rolesConocidos.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                      <option value="sin">Sin función</option>
                    </select>
                  )}
                </span>
              </div>
            </div>
          </div>
    </div>
  );

  return (
    <>

      {/* ⚠️ Al imprimir desde el modal, la lista de detrás sigue
          OCUPANDO SITIO: la regla de impresión la vuelve invisible
          (`visibility: hidden`), pero eso no quita el hueco -- 140 filas
          de hueco, que son las cinco páginas y media en blanco que salían
          antes de empezar a imprimir de verdad (visto por el usuario,
          2026-09-05). Con `display: none` desaparece de la maquetación y
          el papel empieza donde tiene que empezar. */}
      <div className={panelFlotante ? "oculto-al-imprimir" : undefined}>
      <VentanaFlotante
        clave="invitados"
        titulo="Lista de invitados"
        fijo={fijo}
        onCerrar={intentarCerrarInvitados}
        // Lo bastante ancha para que las columnas Y sus filtros quepan
        // ENTEROS nada más abrirla, sin desplazamiento lateral: es una
        // ventana que se mira de un vistazo. 940px -> 1260px porque la
        // tabla pasó de 9 a 11 columnas y su ancho mínimo subió a 1180
        // (v21.7): la cabecera se salía por fuera del marco y parecía
        // sin terminar -- señalado por el usuario, 2026-09-04.
        // 1180 de tabla + 32 de padding del cuerpo + margen.
        ancho="min(1260px, calc(100vw - 48px))"
        llena
        // En el móvil, la pantalla entera (él, v89.5).
        enteraEnMovil
        extra={
          <div className="flex items-center gap-2">
            {/* Previstos/Sin confirmar/Confirmados/Edad media: mudados
                aquí desde "Progreso de recopilación" -- sitio libre en
                esta cabecera ahora que los 6 botones caben en un solo
                "Acciones", a petición del usuario, 2026-08-20.
                Agrupados de dos en dos dentro de su propio recuadro con
                borde dorado (Previstos+Sin confirmar por un lado,
                Confirmados+Edad media por otro) -- a petición del
                usuario, para diferenciarlos visualmente como dos
                bloques en vez de 4 sueltos. */}
            {/* Marcador de llegada: recuadro propio y con el número
                grande, para verlo de un vistazo desde lejos mientras
                entra la gente -- a petición del usuario, 2026-09-06. Va
                el primero de la fila y solo aparece el día del evento
                (o si ya hay alguien marcado). */}
            {mostrarLlegada && (
              <div
                className="flex items-center gap-4 rounded px-3 py-1"
                style={{ border: `2px solid ${C.goldClaro}`, background: conAlfa(C.negro, 0.12) }}
              >
                {[
                  // La misma cuenta que el marcador grande (v69.2). Tocar una
                  // cifra deja en la lista a quien cuenta (él, v90.1: «al
                  // acreditar, ver quién me queda»); otra vez, o su X, la quita.
                  { label: "Ya están", value: llegadas.yaEstan, color: C.ink, valor: LLEGADA.YA_ESTAN },
                  { label: "Faltan", value: llegadas.faltan, color: C.peligro, valor: LLEGADA.FALTAN },
                ].map(({ valor, ...m }) => {
                  const puesta = filtros.llegada === valor;
                  const quitar = () => setFiltros((f) => ({ ...f, llegada: "" }));
                  return (
                    <CifraTocable
                      key={m.label}
                      s={{
                        ...m,
                        grande: true,
                        resaltada: puesta,
                        onClick: puesta ? quitar : () => setFiltros((f) => ({ ...f, llegada: valor })),
                        titulo: puesta ? `Ver a todos` : `Ver solo a los que ${valor === LLEGADA.FALTAN ? "faltan" : "ya están"}`,
                        ...(puesta ? { onQuitar: quitar, tituloQuitar: `Quitar el filtro «${m.label}»` } : {}),
                      }}
                    />
                  );
                })}
                {/* En PALABRAS, no un puntito con su tooltip: si esto
                    tarda, lo primero que hay que poder decir es si el
                    canal estaba enganchado o no, sin tener que pasar el
                    ratón por encima ni suponerlo. */}
                <span
                  className="rounded px-1.5 py-0.5 text-[9px] uppercase self-center whitespace-nowrap"
                  style={{
                    background: asistenciaEnVivo ? C.enVivo : C.peligro,
                    color: asistenciaEnVivo ? C.sobreDorado : C.blanco,
                    fontFamily: "'IBM Plex Mono', monospace",
                    fontWeight: 700,
                    letterSpacing: "0.04em",
                  }}
                  title={
                    asistenciaEnVivo
                      ? "Canal en vivo enganchado: las llegadas aparecen al instante"
                      : "Sin canal en vivo: las llegadas tardarán hasta un minuto (refresco normal)"
                  }
                >
                  {asistenciaEnVivo ? "En vivo" : "Sin canal"}
                </span>
                {/* Si el marcado está cerrado, nadie puede marcar nada:
                    tiene que decirse aquí, donde se mira el recuento, y
                    no dejar que parezca que "no llega nadie". Se abre en
                    «Día del evento» (v66). */}
                {!evento.asistenciaAbierta && (
                  <span
                    className="rounded px-1.5 py-0.5 text-[9px] uppercase self-center whitespace-nowrap"
                    style={{
                      background: C.peligro,
                      color: C.blanco,
                      fontFamily: "'IBM Plex Mono', monospace",
                      fontWeight: 700,
                      letterSpacing: "0.04em",
                    }}
                    title="Los acomodadores no pueden acreditar con el QR. Se abre en «Día del evento»."
                  >
                    Marcado cerrado
                  </span>
                )}
              </div>
            )}

            {recuadrosResumen.map((grupo, i) => (
              <RecuadroCifras key={i} cifras={grupo} />
            ))}
            {/* El tramo de edad (él, v90): tocar la edad abre «De [ ] a
                [ ] años», pegado debajo; la lista se filtra al escribir. */}
            <MenuFlotante
              anchor="bottom-left"
              contenido={({ cerrar }) => (
                <div className="flex items-center gap-2 text-sm whitespace-nowrap" style={{ color: C.goldClaro }}>
                  De
                  <TextInputEnVentanaAparte
                    value={filtros.edadDesde}
                    onCambio={(v) => setFiltros((f) => ({ ...f, edadDesde: soloEdad(v) }))}
                    onKeyDown={(e) => e.key === "Enter" && cerrar()}
                    inputMode="numeric"
                    autoFocus
                    aria-label="Desde qué edad"
                    style={ESTILO_EDAD_TRAMO}
                  />
                  a
                  <TextInputEnVentanaAparte
                    value={filtros.edadHasta}
                    onCambio={(v) => setFiltros((f) => ({ ...f, edadHasta: soloEdad(v) }))}
                    onKeyDown={(e) => e.key === "Enter" && cerrar()}
                    inputMode="numeric"
                    aria-label="Hasta qué edad"
                    style={ESTILO_EDAD_TRAMO}
                  />
                  años
                </div>
              )}
              render={({ ref, toggle }) => (
                <RecuadroCifras
                  cifras={[
                    tramoPuesto
                      ? {
                          label: textoTramo(filtros.edadDesde, filtros.edadHasta),
                          value: invitados.filter((g) => dentroDelTramo(g.anioNacimiento, evento, filtros.edadDesde, filtros.edadHasta)).length,
                          ref,
                          onClick: toggle,
                          titulo: "Cambiar el tramo de edad",
                          resaltada: true,
                          onQuitar: () => setFiltros((f) => ({ ...f, edadDesde: "", edadHasta: "" })),
                          tituloQuitar: "Quitar el tramo de edad",
                        }
                      : { label: "Edad media", value: textoEdadMedia, ref, onClick: toggle, titulo: "Filtrar por tramo de edad" },
                    ...(tramoPuesto ? [{ label: "Edad media", value: textoEdadMedia }] : []),
                  ]}
                />
              )}
            />
            <RecuadroCifras cifras={resumen} />
            {/* Quién ha entrado al tablón, contado con sus circulitos y
                nada más (él, v75.3: «muy simplificado»). Sale cuando han
                llegado las entradas. El negro (v101.5-101.6), quien no puede
                entrar: no tiene teléfono, tenga la edad que tenga. */}
            {recuentoTablon && (
              <RecuadroCifras
                cifras={[
                  { value: recuentoTablon.entraron, punto: C.enVivo, titulo: "Han entrado al tablón" },
                  // El rojo, tocable (él, v105): deja en la Lista solo a
                  // quien cuenta, y desde ahí el anfitrión les manda su
                  // enlace una última vez (RecordatorioTablon).
                  filtroTablon === SIN_ENTRAR
                    ? {
                        value: recuentoTablon.sinEntrar,
                        punto: C.peligro,
                        titulo: "Aún no han entrado al tablón: tócalo para ver a todos",
                        resaltada: true,
                        onClick: quitarFiltroTablon,
                        onQuitar: quitarFiltroTablon,
                        tituloQuitar: "Quitar el filtro «Aún no han entrado al tablón»",
                      }
                    : {
                        value: recuentoTablon.sinEntrar,
                        punto: C.peligro,
                        titulo: "Aún no han entrado al tablón, y podrían: tócalo para ver solo a ellos",
                        // Las demás columnas se ocultan: sus filtros se quitan,
                        // como al ocultarlas en «Columnas» (v89.3), para que
                        // no falte nadie por algo que no se ve.
                        onClick: () => setFiltros((f) => ({ ...filtrosSinOcultas(f, SOLO_EL_NOMBRE), tablon: SIN_ENTRAR })),
                      },
                  { value: recuentoTablon.sinTablon, punto: C.negro, titulo: "Sin tablón: no tienen teléfono, así que no pueden entrar" },
                ]}
              />
            )}
            {/* Los 6 botones sueltos (Imprimir/Canciones/Alergias/Formulario/
                Editar/Importar) se esconden en un desplegable
                ("Acciones"), mismo MenuFlotante que usa el resto de la
                app -- a petición del usuario, 2026-08-20.
                `opcionesMenuInvitados` se construye más arriba, junto al
                resto de estado de esta ventana. */}
            {/* Persistente (él, v58.5): las opciones se quedan abiertas en
                su panel mientras se trabaja, y se puede apartar arrastrando. */}
            <MenuFlotante
              anchor="bottom-left"
              persistente={{ titulo: "Acciones", clave: "acciones-invitados" }}
              opciones={opcionesMenuInvitados}
              render={({ ref, toggle }) => (
                <Boton
                  variante="secundario"
                  tamano="pequeno"
                  // `oscuro`: este botón vive en la cabecera verde de la
                  // ventana. Sin esto saldría con contorno y letra en verde
                  // tinta, invisibles sobre ese fondo.
                  oscuro
                  ref={ref}
                  onClick={toggle}
                  titulo="Imprimir, canciones, alergias, formulario, editar o importar"
                >
                  <MoreHorizontal size={14} /> Acciones
                </Boton>
              )}
            />
          </div>
        }
      >
        {/* -16px: contrarresta el `p-4` (16px) de arriba del cuerpo de la
            ventana -- sin esto quedaba un hueco vacío entre la barra
            verde de filtros y la primera fila de la tabla (señalado en
            rojo por el usuario en una captura), del mismo color de fondo
            que el resto de la ventana (C.paper) y sin ningún elemento
            dentro. Solo se toca el margen SUPERIOR: los laterales y el
            inferior se quedan con el padding normal del cuerpo. */}
        <div
          style={{
            marginTop: -16,
            // Esta columna reparte el alto: lo que no ocupan los avisos y
            // los formularios se lo lleva la tabla, que pasa a ser QUIEN
            // DESPLAZA. Sin esto, quien desplazaba era el cuerpo de la
            // ventana y la cabecera pegajosa se iba hacia arriba con la
            // lista (2026-09-05). En ventana propia y en la flotante del
            // móvil (`llena`, v68.6), igual.
            flex: 1,
            minHeight: 0,
            display: "flex",
            flexDirection: "column",
          }}
        >
        {/* Se abre desde "Acciones" → Revisión; no está siempre a la
            vista. Tocar un nombre lo busca en la lista de abajo. */}
        {ventanaPregunta}
        {aviso && (
          <p
            className="rounded px-3 py-2 mb-3 text-sm flex items-start gap-2"
            style={{ background: C.avisoFondo, color: C.peligro }}
          >
            <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <span className="flex-1">{aviso}</span>
            <Boton tamano="pequeno" onClick={() => setAviso("")}>
              Cerrar
            </Boton>
          </p>
        )}

        {/* Con un tope y su propio desplazamiento: la tabla de debajo se
            queda el resto del alto, y en el móvil en horizontal una
            Revisión larga no la deja sin sitio ni se corta (v68.6). */}
        {mostrarRevision && (
          <div style={{ maxHeight: "40vh", overflowY: "auto", flexShrink: 0 }}>
          <InformeInvitados
            hallazgos={hallazgos}
            // Un hallazgo puede traer sus propios filtros (p. ej. "los de este
            // colaborador"); si no, se busca a la persona por su nombre.
            onBuscar={(g) => setFiltros({ ...filtros, ...(g.filtros || { texto: nombreCompleto(g) }) })}
            onCerrar={cerrarRevision}
            excepciones={excepcionesRevision}
            onExcepcion={permitirExcepcion}
            onQuitarExcepcion={quitarExcepcion}
            onBorrar={(g) => borrarFotosDeFamilias([g.familia])}
          />
          </div>
        )}
        {mostrarImport && (
          <div
            className="p-4 rounded mb-4"
            style={{ background: C.tarjeta, border: `1px dashed ${C.gold}` }}
          >
            <p className="text-xs mb-2" style={{ color: C.charcoal, opacity: OP.secundario }}>
              Pega tus filas en el orden Grupo familiar, Apellido, Nombre, Colaborador, Zona —
              directamente copiadas de tu hoja de cálculo (una fila por línea). Si el nombre
              del colaborador coincide con uno ya creado abajo, se enlaza automáticamente.
            </p>
            <textarea
              value={textoImport}
              onChange={(e) => setTextoImport(e.target.value)}
              placeholder={"Luis01\tLuis\tJavi\tBENITO\tIcod\nLuis02\tLuis\tDani\tDANIEL\tOrotava"}
              rows={4}
              className="w-full mb-2"
              style={{ ...inputStyle, fontFamily: "'IBM Plex Mono', monospace" }}
            />
            <Boton variante="principal" onClick={importarInvitados}>
              <Plus size={14} /> Importar filas
            </Boton>
          </div>
        )}

        {avisoAsignacion && (
          <div
            className="flex items-start gap-2 rounded px-3 py-2 mb-2"
            style={{ background: C.avisoFondo, border: `1px solid ${C.peligro}` }}
          >
            <p className="text-xs flex-1" style={{ color: C.peligro }}>
              {avisoAsignacion}
            </p>
            <Boton tamano="pequeno" onClick={() => setAvisoAsignacion("")}>
              Entendido
            </Boton>
          </div>
        )}

        {/* Que no se olvide que es la Lista recortada (v89.3), como con los
            filtros. A la derecha, con su espejo para zurdos (1.4). */}
        {ocultas.size > 0 && !soloNombre && (
          <div className="flex items-center justify-end zurdo:justify-start gap-1 text-xs pt-2 pb-1" style={{ color: C.charcoal, flexShrink: 0 }}>
            <span style={{ opacity: OP.secundario }}>{textoOcultas(ocultas.size)} ·</span>
            <EnlaceTexto onClick={() => cambiarOcultas(new Set())}>Ver todas</EnlaceTexto>
          </div>
        )}
        <div
          className="rounded"
          style={{
            border: `1px solid ${C.line}`,
            background: C.tarjeta,
            // Este contenedor es el que desplaza, en los dos ejes: por
            // eso la cabecera pegajosa de dentro funciona. Ocupa todo el
            // alto que quede en la ventana, también en la flotante del
            // móvil (`llena`, v68.6): antes ahí se quedaba en media
            // pantalla, y en horizontal eran 4 filas.
            overflow: "auto",
            flex: 1,
            minHeight: 0,
          }}
        >
          {/* 1180 -> 1080: Safari no da siempre el ancho pedido a una
              ventana nueva, y con 1180 se quedaban fuera "Pagado" y la
              columna de acciones (captura del usuario, 2026-09-05). Con
              1080 entran las once; si alguna queda justa, el texto se
              recorta con puntos suspensivos, que es la regla de la casa. */}
          {/* Reducida (v89.3), el de sus columnas: lib/columnasLista.js. */}
          <div style={{ minWidth: anchoMinimoLista(ocultasVistas, anchoTelefono) }}>
            {cabeceraTabla}
            {/* La cabecera de columnas Y la fila de filtros
                (Invitado/Familia/... y sus buscadores) viven ahora en la
                barra verde de la ventana (subtitulo, más arriba) -- a
                petición del usuario, 2026-08-18. Aquí solo quedan las
                filas de datos. */}
            <div>
            {invitadosOrdenados.map((g, i) => {
              // Zebra por FILA, de vuelta a como estaba (blanco/paperDark
              // en el propio fondo de la fila) -- el sombreado por
              // columna de la ronda anterior no lo sustituía, se quedaba
              // corto: era un AÑADIDO aparte, un verde muy suave por
              // encima. A petición del usuario, 2026-08-18: "quiero las
              // filas alternas como estaban antes, el sombreado alterno
              // para las columnas un verde muy muy suave, solo era
              // añadir esto último". `celda` sigue centrando el
              // contenido (coincide con la cabecera, ya centrada) y ahora
              // solo aporta el lavado verde translúcido de las columnas
              // impares -- las pares quedan transparentes, dejando ver el
              // zebra de la fila tal cual.
              const celda = (idx, extra) => ({
                background: columnaSombreada(ocultasVistas, COLUMNAS_LISTA[idx].id) ? conAlfa(C.ink, 0.07) : "transparent",
                display: "flex",
                alignItems: "center",
                // Datos alineados a la izquierda de su celda, con el
                // padding de 6px de siempre como margen -- antes
                // centrados (a petición del usuario, 2026-08-18), ahora
                // a la izquierda (a petición del usuario, 2026-08-20).
                // Solo afecta a las filas de datos; la cabecera de
                // columnas y los filtros se quedan centrados.
                justifyContent: "flex-start",
                textAlign: "left",
                padding: "0 6px",
                // Altura FIJA e idéntica en todas las filas: el texto va
                // en una sola línea (ver .fila-una-linea en index.css).
                height: 38,
                // Ver el mismo `minWidth: 0` en EncabezadoOrdenable
                // (Widgets.jsx) -- aquí hace falta por el mismo motivo:
                // sin él, un nombre largo o el texto de un <select>
                // puede ensanchar ESTA fila más que su `fr`, y esa
                // columna deja de coincidir con la cabecera/filtro de
                // arriba (que tienen su propio contenido, más corto o
                // más largo).
                minWidth: 0,
                ...extra,
                // Oculta en este aparato (v89.3): no se dibuja.
                ...(oculta(idx) && { display: "none" }),
              });
              return (
                <div
                  key={g.id}
                  className="grid text-sm fila-una-linea"
                  style={{
                    gridTemplateColumns: columnasTabla,
                    background: i % 2 ? C.paperDark : C.tarjeta,
                    borderLeft: `${FILETE_COLABORADOR}px solid ${
                      comoColaborador(g, colaboradores) ? C.gold : "transparent"
                    }`,
                    fontFamily: "'Inter', sans-serif",
                    color: C.charcoal,
                  }}
                >
                  <span style={celda(0, modoEdicion ? undefined : { padding: MARGEN_PASTILLA })}>
                    {modoEdicion ? (
                      <span className="flex gap-1 w-full">
                        <div className="flex-1 min-w-0">
                          <GrupoFamiliarInput
                            value={g.apellido ?? ""}
                            onCommit={(v, volver) => asignarApellido(g.id, v, volver)}
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <GrupoFamiliarInput
                            value={g.nombre ?? ""}
                            onCommit={(v) => asignarNombre(g.id, v)}
                          />
                        </div>
                      </span>
                    ) : (
                      // Quien ya llegó, en una pastilla verde con margen
                      // por los cuatro lados (él, v89.6, «B2 con margen»):
                      // rellena entera, dos seguidos se fundían en un solo
                      // bloque y dejaban de verse las filas. Sustituye a la
                      // columna «Llegó», que se quitó.
                      <span
                        data-llego={g.presente ? "" : undefined}
                        title={g.presente ? "Ya ha llegado" : undefined}
                        className="flex items-center w-full h-full min-w-0"
                        style={{
                          padding: "0 8px",
                          borderRadius: R.caja,
                          ...(g.presente ? { background: C.relleno, color: C.goldClaro, fontWeight: 600 } : {}),
                        }}
                      >
                        {/* El nombre se recorta con «…» si no cabe (v105.1): el
                            circulito o el WhatsApp de detrás, siempre entero
                            (él lo vio cortado en el móvil, con los nombres largos). */}
                        <span
                          className="min-w-0 truncate"
                          style={
                            comoColaborador(g, colaboradores)
                              ? { fontWeight: 600 }
                              : undefined
                          }
                          title={
                            comoColaborador(g, colaboradores)
                              ? "También es colaborador"
                              : undefined
                          }
                        >
                          <MarcaDj persona={g} />
                          {nombreCompleto(g)}
                        </span>
                        {filtroTablon === SIN_ENTRAR && data.esAnfitrion ? (
                          <RecordatorioTablon g={g} evento={evento} token={data.tokenTablon} onAbrir={() => apuntarRecordatorio(g.id)} />
                        ) : (
                          <CirculoTablon estado={estadoTablon(g, entradasTablon, evento)} />
                        )}
                      </span>
                    )}
                  </span>
                  {/* El teléfono, solo en «Editar» (v78.1); a un menor de 15, «—». */}
                  {conTelefono && (
                    <span style={celda(0)}>
                      {pideTelefono(g, evento) ? (
                        <GrupoFamiliarInput
                          value={telefonoParaVer(g.telefono || "")}
                          onCommit={(v) => asignarTelefono(g.id, v)}
                          aria-label={`Teléfono de ${nombreCompleto(g)}`}
                          // Sin número de ejemplo: en una lista larga, en gris,
                          // parecería el teléfono de alguien.
                          inputMode="tel"
                        />
                      ) : (
                        "—"
                      )}
                    </span>
                  )}
                  <span style={celda(1)}>
                    {modoEdicion ? (
                      <GrupoFamiliarInput
                        value={g.grupoFamiliar ?? g.apellido ?? ""}
                        onCommit={(v, volver) => asignarGrupoFamiliar(g.id, v, volver)}
                      />
                    ) : (
                      g.grupoFamiliar || g.apellido || "—"
                    )}
                  </span>
                  {/* O = esposO, A = esposA. En modo edición es un
                      desplegable de tres opciones; fuera de él, solo la
                      letra en dorado (o un guion). */}
                  <span style={celda(2, { justifyContent: "center", textAlign: "center" })}>
                    {modoEdicion ? (
                      <select
                        value={g.rolFamiliar || ""}
                        onChange={(e) => asignarRolFamiliar(g.id, e.target.value)}
                        style={{
                          ...inputStyle,
                          border: "none",
                          // ⚠️ Sin la flecha del <select>: esta columna es
                          // estrecha a propósito y la flecha se comía el
                          // ancho entero, dejando la letra fuera de la
                          // vista (2026-09-03). Sigue siendo un
                          // desplegable normal, solo que se ve la letra.
                          appearance: "none",
                          WebkitAppearance: "none",
                          MozAppearance: "none",
                          background: idsSueltos.has(g.id) ? C.avisoFondo : conAlfa(C.ink, 0.06),
                          borderRadius: R.caja,
                          padding: "2px 0",
                          fontSize: T.pequeno,
                          fontWeight: 700,
                          fontFamily: "'IBM Plex Mono', monospace",
                          color: idsSueltos.has(g.id) ? C.peligro : C.gold,
                          width: "100%",
                          minWidth: 0,
                          textAlign: "center",
                          textAlignLast: "center",
                          cursor: "pointer",
                          boxSizing: "border-box",
                        }}
                        title="Papel en la familia: O esposo, A esposa, H hijo, P padre/madre sin su cónyuge, S suelto. En blanco = sin rol"
                      >
                        <option value="">—</option>
                        <option value={ROL_FAMILIAR.ESPOSO}>O</option>
                        <option value={ROL_FAMILIAR.ESPOSA}>A</option>
                        <option value={ROL_FAMILIAR.HIJO}>H</option>
                        <option value={ROL_FAMILIAR.PADRE}>P</option>
                        <option value={ROL_FAMILIAR.SUELTO}>S</option>
                      </select>
                    ) : g.rolFamiliar ? (
                      <span
                        className="rounded px-1.5"
                        style={{
                          color: idsSueltos.has(g.id) ? C.peligro : C.gold,
                          background: idsSueltos.has(g.id) ? C.avisoFondo : "transparent",
                          fontFamily: "'IBM Plex Mono', monospace",
                          fontWeight: 700,
                        }}
                        title={
                          idsSueltos.has(g.id)
                            ? `${NOMBRE_ROL[g.rolFamiliar]} sin pareja: falta marcar al otro cónyuge de esta familia (o sobra esta marca)`
                            : NOMBRE_ROL[g.rolFamiliar]
                        }
                      >
                        {LETRA_ROL[g.rolFamiliar]}
                        {idsSueltos.has(g.id) ? "!" : ""}
                      </span>
                    ) : (
                      "—"
                    )}
                  </span>
                  {/* "2001 · 25": el año de boda y los años que cumplen
                      el día del evento. El año lo rellena el colaborador
                      en su formulario; aquí solo se lee. */}
                  <span style={celda(3, { justifyContent: "center", textAlign: "center" })}>
                    {g.anioBoda ? (
                      <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: T.pequeno }}>
                        {g.anioBoda}
                        {aniversarioDe(g) !== null && (
                          <>
                            {" · "}
                            <strong style={{ color: C.gold, fontWeight: 700 }}>{aniversarioDe(g)}</strong>
                          </>
                        )}
                      </span>
                    ) : (
                      "—"
                    )}
                  </span>
                  <span style={celda(4)}>
                    {modoEdicion ? (
                      <GrupoFamiliarInput
                        value={g.zona ?? ""}
                        onCommit={(v) => asignarZona(g.id, v)}
                      />
                    ) : (
                      g.zona || "—"
                    )}
                  </span>
                  <span className="text-xs gap-1" style={celda(5)}>
                    <select
                      value={g.colaboradorId || ""}
                      onChange={(e) => setAvisoAsignacion(asignarColaborador(g.id, e.target.value) || "")}
                      // Sin borde y sin el fondo blanco de inputStyle --
                      // transparente, para que se vea el fondo real de
                      // la celda (que alterna por fila y por columna)
                      // en vez de una caja blanca encima -- a petición
                      // del usuario, 2026-08-20.
                      style={{ ...inputStyle, border: "none", background: "transparent", padding: "3px 5px", fontSize: T.pequeno, width: "100%", minWidth: 0, minHeight: 28, borderRadius: R.caja }}
                    >
                      <option value="">Sin asignar</option>
                      {colaboradoresAsignables.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nombre}
                        </option>
                      ))}
                    </select>
                    {g.colaboradorId &&
                      !colaboradores.find((c) => c.id === g.colaboradorId)?.email && (
                        <span
                          title="Este colaborador no tiene email guardado — no recibirá el aviso de esta asignación"
                          className="flex"
                          style={{ color: C.wax, flexShrink: 0 }}
                        >
                          <AlertTriangle size={14} aria-label="Sin email" />
                        </span>
                      )}
                  </span>
                  <span className="text-xs flex items-center gap-1" style={celda(6)}>
                    {/* Con la invitación enviada, su mesa queda fija (v83.1):
                        se cambia en Acomodación, tocando la familia. */}
                    {mesaFija(g, data.ordenFamiliares) && <Lock size={12} className="flex-shrink-0" aria-label="Mesa fija: invitación enviada" />}
                    {/* El número de la mesa, grande y en negrita, y su ocupación
                        pequeña; sin la palabra «Mesa», que ya dice la columna
                        (él, v89.7). Al abrirlo, las opciones de siempre. */}
                    <Desplegable
                      vista={<VistaMesa mesa={g.mesa} mesas={mesas} ocupacionMesa={ocupacionMesa} />}
                      value={g.mesa || ""}
                      onChange={(e) => asignarMesa(g.id, e.target.value)}
                      // Deshabilitado hasta que el invitado esté
                      // confirmado -- la mesa es sitio real para quien
                      // va a venir de verdad, y el contador (X/N) solo
                      // cuenta confirmados; asignar antes de confirmar
                      // hacía que ese contador pareciera "no
                      // actualizarse" al añadir gente sin confirmar. A
                      // petición del usuario, 2026-08-20.
                      disabled={!g.confirmado || mesaFija(g, data.ordenFamiliares)}
                      title={mesaFija(g, data.ordenFamiliares) ? "Ya tiene su invitación con esta mesa: si hubiera que cambiarla, tócala en Acomodación" : g.confirmado ? undefined : "Confirma primero a este invitado para poder asignarle mesa"}
                      style={{
                        ...inputStyle,
                        // Sin borde y sin el fondo blanco de inputStyle
                        // -- transparente, para que se vea el fondo real
                        // de la celda (que alterna por fila y por
                        // columna) en vez de una caja blanca encima --
                        // a petición del usuario, 2026-08-20.
                        border: "none",
                        background: "transparent",
                        padding: "3px 5px",
                        fontSize: T.pequeno,
                        width: "100%",
                        minWidth: 0,
                        minHeight: 28,
                        borderRadius: R.caja,
                        opacity: g.confirmado ? 1 : OP.tenue,
                      }}
                    >
                      <option value="">Sin mesa</option>
                      {mesas.map((m) => {
                        const ocupados = ocupacionMesa(m.numero);
                        const llena = ocupados >= m.capacidad && g.mesa !== m.numero;
                        return (
                          <option key={m.numero} value={m.numero} disabled={llena}>
                            Mesa {m.numero} ({ocupados}/{m.capacidad}){llena ? " — llena" : ""}
                          </option>
                        );
                      })}
                    </Desplegable>
                  </span>
                  {/* Confirmado/Datos/Pagado comparten ahora el mismo
                      lenguaje visual: SÍ -> solo un check (centrado,
                      grande), NO -> solo "No" en mayúscula/cursiva/
                      negrita, centrado en la celda -- sin sellos ni
                      texto de más, a petición del usuario, 2026-08-20
                      ("solo tengan o check de ok y la palabra NO").
                      El "No" de Datos conserva el color de aviso
                      (C.wax) que ya tenía -- a diferencia de
                      Confirmado/Pagado, que no necesitan llamar la
                      atención tanto. */}
                  <span style={celda(7, { justifyContent: "center", textAlign: "center", gap: 4 })}>
                    {/* Con relieve como todo lo que se pulsa (norma del
                        2026-09-19): ya no ocupa la celda entera. */}
                    <button
                      onClick={() => toggleConfirmar(g.id)}
                      className="boton-3d rounded flex items-center justify-center px-2"
                      style={{ minHeight: 28, minWidth: 40 }}
                    >
                      {g.confirmado ? (
                        <Check size={20} style={{ color: C.ink }} />
                      ) : esBajaUltimaHora(g) ? (
                        // No fue a última hora (v123): un «No asiste» con
                        // su dinero y su cubierto si se quedó pagado.
                        <span className="text-xs font-bold italic uppercase whitespace-nowrap" style={{ color: C.peligro }} title="Baja de última hora">
                          Baja
                        </span>
                      ) : g.noAsiste ? (
                        // Dijo que no va (v61): se distingue del que aún no
                        // ha contestado. Tocarlo lo vuelve a confirmar.
                        <span className="text-xs font-bold italic uppercase whitespace-nowrap" style={{ color: C.peligro }}>
                          No asiste
                        </span>
                      ) : (
                        <span
                          className="text-xs font-bold italic uppercase"
                          style={{ color: C.charcoal, opacity: OP.secundario }}
                        >
                          No
                        </span>
                      )}
                    </button>
                    {/* «Baja de última hora» (v123): en «Editar», junto a lo
                        confirmado, como el regalo junto a lo pagado. */}
                    {modoEdicion && (g.confirmado || esBajaUltimaHora(g)) && (
                      <Boton
                        tamano="pequeno"
                        onClick={() => pedirBaja(g)}
                        disabled={faltaSqlDeBaja}
                        titulo={faltaSqlDeBaja ? "Falta subir el SQL de la versión 123" : esBajaUltimaHora(g) ? "Baja de última hora (quitar)" : "Baja de última hora"}
                        aria-label="Baja de última hora"
                        aria-pressed={esBajaUltimaHora(g)}
                        data-baja={g.id}
                        className="relative z-[1]"
                        style={{ padding: 5 }}
                      >
                        <UserX size={14} style={{ color: esBajaUltimaHora(g) ? C.peligro : C.charcoal, opacity: esBajaUltimaHora(g) ? 1 : OP.apagado }} />
                      </Boton>
                    )}
                  </span>
                  <span style={celda(8, { justifyContent: "center", textAlign: "center" })}>
                    {g.confirmado ? (
                      datosCompletos(g) ? (
                        <Check size={20} style={{ color: C.ink }} />
                      ) : (
                        <span
                          className="text-xs font-bold italic uppercase"
                          style={{ color: C.wax }}
                        >
                          No
                        </span>
                      )
                    ) : (
                      <span className="text-xs" style={{ opacity: OP.tenue }}>
                        —
                      </span>
                    )}
                  </span>
                  <span style={celda(9, { justifyContent: "center", textAlign: "center", gap: 4 })}>
                    {/* «Lo invita el evento» (v103): en «Editar», su botón
                        junto a lo pagado; fuera, el regalo en vez del visto. */}
                    {modoEdicion && (g.confirmado || loInvitaElEvento(g)) && (
                      <Boton
                        tamano="pequeno"
                        onClick={() => pedirInvitaEvento(g)}
                        disabled={faltaSqlInvita}
                        titulo={faltaSqlInvita ? "Falta subir el SQL de la versión 103" : loInvitaElEvento(g) ? "Lo invita el evento (quitar)" : "Lo invita el evento"}
                        aria-label="Lo invita el evento"
                        aria-pressed={loInvitaElEvento(g)}
                        data-invita-evento={g.id}
                        className="relative z-[1]"
                        style={{ padding: 5 }}
                      >
                        <Gift size={14} style={{ color: loInvitaElEvento(g) ? C.gold : C.charcoal, opacity: loInvitaElEvento(g) ? 1 : OP.apagado }} />
                      </Boton>
                    )}
                    {esBajaUltimaHora(g) ? (
                      // La baja (v123): pagada, su dinero sigue en las cuentas.
                      g.pagado ? (
                        <Check size={20} style={{ color: C.ink }} />
                      ) : (
                        <span className="text-xs font-bold italic uppercase" style={{ color: C.charcoal, opacity: OP.secundario }}>
                          No
                        </span>
                      )
                    ) : g.confirmado ? (
                      loInvitaElEvento(g) ? (
                        !modoEdicion && <Gift size={20} style={{ color: C.gold }} aria-label="Pagado: lo invita el evento" title="Pagado: lo invita el evento" />
                      ) : g.pagado ? (
                        <Check size={20} style={{ color: C.ink }} />
                      ) : (
                        <span
                          className="text-xs font-bold italic uppercase"
                          style={{ color: C.charcoal, opacity: OP.secundario }}
                          title="Se confirma desde la vista del colaborador"
                        >
                          No
                        </span>
                      )
                    ) : (
                      <span className="text-xs" style={{ opacity: OP.tenue }}>
                        —
                      </span>
                    )}
                  </span>
                  {/* Los tres, con la misma pieza Boton que el resto de la app
                      (relieve, se hunde al pulsar). 100px de columna: 92 ya
                      no daba para tres con caja. */}
                  <span style={{ ...celda(10), gap: 4 }}>
                    <Boton
                      tamano="pequeno"
                      onClick={() => setInvitadoRolAbierto(g.id)}
                      titulo="Rol de trabajo el día del evento (acomodador, etc.)"
                      aria-label="Rol de trabajo el día del evento (acomodador, etc.)"
                      className="relative z-[1]"
                      style={{ padding: 5 }}
                    >
                      <Tag
                        size={14}
                        style={{
                          color: Array.isArray(g.rolesTrabajo) && g.rolesTrabajo.length > 0 ? C.ink : C.charcoal,
                          opacity: Array.isArray(g.rolesTrabajo) && g.rolesTrabajo.length > 0 ? 1 : OP.apagado,
                        }}
                      />
                    </Boton>
                    <Boton
                      tamano="pequeno"
                      onClick={() => alternarExcluidoTablon(g.id)}
                      titulo={
                        g.excluidoTablon
                          ? "Excluido del acceso al tablón — su nombre nunca sirve como respuesta válida"
                          : "Excluir del acceso al tablón (nombre de conocimiento público, p.ej. el anfitrión)"
                      }
                      aria-label={g.excluidoTablon ? "Excluido del acceso al tablón" : "Excluir del acceso al tablón"}
                      // Por encima de la zona de toque (44px) de la papelera
                      // de al lado: un toque aquí nunca debe caer en borrar.
                      className="relative z-[1]"
                      style={{ padding: 5 }}
                    >
                      <ShieldOff
                        size={14}
                        style={{
                          color: g.excluidoTablon ? C.peligro : C.charcoal,
                          opacity: g.excluidoTablon ? 1 : OP.apagado,
                        }}
                      />
                    </Boton>
                    <BotonQuitar
                      borrar
                      titulo={`Eliminar a ${nombreCompleto(g)}`}
                      pregunta={{
                        titulo: "¿Eliminar de la lista?",
                        // Si es colaborador, se elimina del todo (v53.8).
                        texto:
                          (comoColaborador(g, colaboradores)
                            ? PREGUNTA_ELIMINAR_COLABORADOR_DESDE_INVITADOS
                            : nombreCompleto(g) + " se borra de la lista de invitados.") + fotosQueSeVanCon(g),
                        rotulo: "Sí, eliminar",
                      }}
                      onClick={() => eliminarInvitado(g.id)}
                    />
                  </span>
                </div>
              );
            })}
            {invitados.length === 0 && (
              <p className="text-sm italic p-3" style={{ color: C.charcoal, opacity: OP.secundario }}>
                Aún no hay invitados en la lista.
              </p>
            )}
            {invitados.length > 0 && invitadosOrdenados.length === 0 && (
              <p className="text-sm italic p-3" style={{ color: C.charcoal, opacity: OP.secundario }}>
                Ningún invitado coincide con los filtros aplicados.
              </p>
            )}
            </div>
          </div>
        </div>
        </div>
      </VentanaFlotante>
      </div>

      {mostrarResumenAsignacion && (
        <ResumenAvisosAsignacion
          colaboradores={colaboradoresPendientes}
          invitados={invitados}
          enviando={enviandoAvisosAsignacion}
          onEnviar={enviarAvisosAsignacion}
          onSeguirEditando={() => setMostrarResumenAsignacion(false)}
          onNoAvisar={cancelarAvisosAsignacion}
        />
      )}

      {panelFlotante && panelFlotante !== "avisosMesas" && (
        <ModalFlotante
          titulo={
            panelFlotante === "tabla"
              ? "Lista de invitados"
              : panelFlotante === "canciones"
              ? // Sin el nombre del evento (v81.2): así la ventana puede ser
                // del ancho de la canción más larga, con las cifras al lado.
                "Canciones para bailar"
              : `Alergias — ${evento.nombre || "Evento"}`
          }
          iconoTitulo={panelFlotante === "alergias" ? AlertTriangle : undefined}
          // El dorado de todas las cabeceras, también Alergias: en verde
          // oscuro (v80.2: «no tiene nombre») y en rojo (v88.9) no se leía.
          onCerrar={() => {
            setPanelFlotante(null);
            setAvisoSpotify(null);
          }}
          movible
          // Las cifras de las canciones, en la cabecera como las de la Lista
          // (él, v80.5: en una franja aparte se cortaban al desplazar). Más
          // ancha, para que quepan junto al título.
          extra={panelFlotante === "canciones" ? <RecuadroCifras cifras={cifrasCanciones()} /> : undefined}
          ajustado={panelFlotante === "canciones"}
          acciones={
            <>
              <Boton variante="principal" onClick={imprimirPanelActivo}>
                <Printer size={14} /> Imprimir
              </Boton>
              {panelFlotante === "canciones" ? (
                // Dos CSV (v81): la lista como se ve, y el de Apple Music
                // (cada canción una vez) para pasarla con TuneMyMusic.
                <MenuFlotante
                  anchor="bottom-left"
                  opciones={[
                    { id: "lista", etiqueta: "La lista", onClick: exportarPanelActivoCSV },
                    { id: "apple", etiqueta: "Para Apple Music", onClick: exportarAppleMusic },
                    { id: "spotify", etiqueta: "Pasar a Spotify", onClick: pasarCancionesASpotify },
                  ]}
                  render={({ ref, toggle }) => (
                    <Boton ref={ref} variante="secundario" icono={Copy} onClick={toggle}>
                      Exportar CSV
                    </Boton>
                  )}
                />
              ) : (
                <Boton variante="secundario" onClick={exportarPanelActivoCSV}>
                  <Copy size={14} /> Exportar CSV
                </Boton>
              )}
              {panelFlotante === "canciones" && (
                <>
                  <Boton variante="secundario" onClick={() => setRepasandoCanciones(true)}>
                    <ListChecks size={14} /> Repasar
                  </Boton>
                  <Boton variante="secundario" icono={Headphones} onClick={() => setCompartiendoDj(true)}>
                    DJ
                  </Boton>
                </>
              )}
              {panelFlotante === "tabla" && (
                // Dos órdenes (él, v111.7: «poder elegir»), como los CSV.
                <MenuFlotante
                  anchor="bottom-left"
                  opciones={[
                    { id: "mesas", etiqueta: "Por mesas", onClick: () => descargarAcomodadores(ORDEN_ACOMODADORES.MESAS) },
                    { id: "apellido", etiqueta: "Por apellido", onClick: () => descargarAcomodadores(ORDEN_ACOMODADORES.APELLIDO) },
                  ]}
                  render={({ ref, toggle }) => (
                    <Boton ref={ref} variante="secundario" icono={Download} onClick={toggle}>
                      Lista para acomodadores
                    </Boton>
                  )}
                />
              )}
              {/* Lo que pasó al «Pasar a Spotify», en el sitio de la nota de
                  imprimir: en la cabecera, sin una línea nueva encima. */}
              {panelFlotante === "canciones" && avisoSpotify ? (
                <LineaAviso tipo={avisoSpotify.tipo} className="text-xs ml-auto" style={{ maxWidth: "26rem" }}>
                  <span data-aviso-spotify>{avisoSpotify.texto}</span>
                </LineaAviso>
              ) : (
                <span className="text-xs ml-auto" style={{ color: C.charcoal, opacity: OP.secundario }}>
                  Si no se abre el diálogo de impresión, usa Cmd/Ctrl+P.
                </span>
              )}
            </>
          }
        >
          <div id="zona-imprimible">
            {panelFlotante === "tabla" && (
              <>
                <div
                  className="text-xs mb-2"
                  style={{ color: C.charcoal, fontFamily: "'IBM Plex Mono', monospace" }}
                >
                  Edad media de los asistentes:{" "}
                  <strong style={{ color: C.ink }}>
                    {edadPromedio(invitadosOrdenados, evento) ?? "— (faltan años de nacimiento)"}
                    {edadPromedio(invitadosOrdenados, evento) !== null && " años"}
                  </strong>
                </div>
                <div
                  className="grid text-xs uppercase px-2 py-2"
                  style={{
                    gridTemplateColumns: "1.3fr 1fr 0.8fr 0.8fr 1fr 0.6fr 0.9fr 0.8fr",
                    color: C.gold,
                    fontFamily: "'IBM Plex Mono', monospace",
                    borderBottom: `1px solid ${C.line}`,
                  }}
                >
                  <span>Invitado</span>
                  <span>Familia</span>
                  <span>Zona</span>
                  <span>Boda</span>
                  <span>Colaborador</span>
                  <span>Mesa</span>
                  <span>Confirmado</span>
                  <span>Pagado</span>
                </div>
                {invitadosOrdenados.map((g, i) => {
                  const col = resolverColaborador(g, colaboradores);
                  return (
                    <div
                      key={g.id}
                      className="grid px-2 py-1.5 text-sm fila-una-linea"
                      style={{
                        gridTemplateColumns: "1.3fr 1fr 0.8fr 0.8fr 1fr 0.6fr 0.9fr 0.8fr",
                        background: i % 2 ? C.paperDark : C.tarjeta,
                        color: C.charcoal,
                      }}
                    >
                      <span>
                        {g.apellido}, {g.nombre}
                      </span>
                      <span>{g.grupoFamiliar || g.apellido || "—"}</span>
                      <span>{g.zona || "—"}</span>
                      {/* Con el filtro puesto en "O" esta lista impresa
                          es, fila a fila, la de las parejas con sus
                          años -- para eso se quitó la ventana aparte. */}
                      <span>
                        {g.anioBoda || "—"}
                        {aniversarioDe(g) !== null && ` · ${aniversarioDe(g)}`}
                      </span>
                      <span>{col ? col.nombre : "—"}</span>
                      <span>{g.mesa ?? "—"}</span>
                      <span>{textoConfirmacion(g)}</span>
                      <span>{g.confirmado || esBajaUltimaHora(g) ? (g.pagado ? "Sí" : "No") : "—"}</span>
                    </div>
                  );
                })}
                {invitadosOrdenados.length === 0 && (
                  <p className="text-sm italic p-2" style={{ color: C.charcoal, opacity: OP.secundario }}>
                    Ningún invitado coincide con los filtros aplicados.
                  </p>
                )}
              </>
            )}

            {panelFlotante === "canciones" && (
              <>
                {/* «Canciones cerradas» (él, v92.1: «check para cerrar a
                    mano»): mientras diga «No», cada invitado cambia las suyas
                    en el tablón con su enlace personal. Del ancho de la lista,
                    sin ensancharla; y no sale al imprimir. */}
                <RecuadroSiNo
                  className="mb-2 oculto-al-imprimir"
                  style={{ width: 0, minWidth: "100%" }}
                  titulo="Canciones cerradas"
                  valor={Boolean(evento.cancionesCerradas)}
                  onCambiar={(si) => si !== Boolean(evento.cancionesCerradas) && persistEvento({ ...evento, cancionesCerradas: si })}
                  icono={evento.cancionesCerradas ? Lock : LockOpen}
                  nota={evento.cancionesCerradas ? "En el tablón ya solo se ven." : "Cada invitado puede cambiar las suyas en el tablón, con su enlace personal."}
                />
                <div style={{ display: "grid", gridTemplateColumns: COLUMNAS_CANCIONES, columnGap: 4 }}>
                <div
                  className="grid text-xs uppercase px-2 py-2"
                  style={{
                    ...FILA_CANCIONES,
                    fontFamily: "'IBM Plex Mono', monospace",
                    borderBottom: `1px solid ${C.line}`,
                  }}
                >
                  {[
                    ["veces", "★"],
                    ["cancion", "Canción"],
                    ["edad", "Edad"],
                  ].map(([columna, rotulo]) => (
                    <EncabezadoOrdenable
                      key={columna}
                      sinDivisor
                      columna={columna}
                      orden={ordenCanciones}
                      onClick={(c) => setOrdenCanciones((o) => tocarOrdenCanciones(o, c))}
                    >
                      {rotulo}
                    </EncabezadoOrdenable>
                  ))}
                  <span />
                  <span />
                </div>
                {/* Una fila por petición, sin nombres (él, v79.5): la misma
                    canción sale tantas veces como se pidió, con la edad de
                    quien la pidió; las estrellas, cuántas veces en total.
                    Todas las filas de la misma altura (norma 6). Tocar la
                    canción abre «Corregir canción» (v79.6). */}
                {filasCanciones().map((f, i) => {
                  const fuera = fueraDelDj.includes(f.clave);
                  return (
                  <div
                    key={`${f.invitadoId}-${f.hueco}`}
                    className="grid items-center px-2 py-1 text-sm"
                    style={{
                      ...FILA_CANCIONES,
                      background: i % 2 ? C.paperDark : C.tarjeta,
                      color: C.charcoal,
                    }}
                  >
                    <span className="text-center whitespace-nowrap" style={{ color: C.gold }}>
                      {estrellas(f.veces)}
                    </span>
                    {/* La que Deezer no encontró, en rojo y negrita (él, v80.1):
                        para saber cuáles corregir sin tener «Repasar» abierta. */}
                    <button
                      onClick={() => setCancionACorregir({ invitadoId: f.invitadoId, hueco: f.hueco })}
                      className="boton-3d rounded px-2 py-1 text-left truncate min-w-0"
                      style={{
                        ...(noEncontrada(evento.catalogoCanciones, f) ? { color: C.peligro, fontWeight: 600 } : {}),
                        ...(fuera ? { textDecoration: "line-through", opacity: OP.tenue } : {}),
                      }}
                      title={noEncontrada(evento.catalogoCanciones, f) ? "Deezer no la encuentra: tócala para corregirla" : "Corregir cómo está escrita"}
                    >
                      {f.cancion}
                    </button>
                    <span className="text-center">{f.edad ?? "—"}</span>
                    <span className="flex justify-center oculto-al-imprimir">
                      <EscucharCancion consulta={consultaDeFila(f, evento.catalogoCanciones)} buscar={data.buscarParaEscuchar} />
                    </span>
                    {/* No pasar al DJ (v84.3): por canción; nadie más lo ve. */}
                    <span className="flex justify-center oculto-al-imprimir">
                      <Boton
                        variante={fuera ? "principal" : "secundario"}
                        tamano="pequeno"
                        icono={Ban}
                        titulo={fuera ? "No pasa al DJ: toca para que vuelva a pasar" : "No pasar al DJ"}
                        aria-pressed={fuera}
                        onClick={() => data.persistCancionesFueraDj((lista) => alternarFueraDj(lista, f.clave))}
                      />
                    </span>
                  </div>
                  );
                })}
                </div>
                {invitados.filter(tieneCancion).length === 0 && (
                  <p className="text-sm italic p-2" style={{ color: C.charcoal, opacity: OP.secundario }}>
                    Todavía nadie ha indicado una canción.
                  </p>
                )}
              </>
            )}

            {panelFlotante === "alergias" && (
              <>
                <div
                  className="grid text-xs uppercase px-2 py-2"
                  style={{
                    gridTemplateColumns: COLUMNAS_ALERGIAS,
                    // Dorado y verde, como el resto (él, v88.9: el rojo no se veía bien).
                    color: C.gold,
                    fontFamily: "'IBM Plex Mono', monospace",
                    borderBottom: `1px solid ${C.line}`,
                  }}
                >
                  <span>Mesa</span>
                  <span>Invitado</span>
                  <span>Alergia</span>
                </div>
                {ordenarPorApellidoNombre(invitados.filter(tieneAlergiaReal)).map((g, i) => (
                  <div
                    key={g.id}
                    className="grid px-2 py-2 text-sm"
                    style={{
                      gridTemplateColumns: COLUMNAS_ALERGIAS,
                      background: i % 2 ? C.champanPastel : C.tarjeta,
                      color: C.charcoal,
                      fontWeight: 600,
                    }}
                  >
                    <span>
                      <MesaInvertida mesa={g.mesa} />
                    </span>
                    <span>
                      {g.apellido}, {g.nombre}
                    </span>
                    <span style={{ color: C.ink }}>{alergiasUniformes(g.alergias)}</span>
                  </div>
                ))}
                {invitados.filter(tieneAlergiaReal).length === 0 && (
                  <p className="text-sm italic p-2" style={{ color: C.charcoal, opacity: OP.secundario }}>
                    Todavía nadie ha indicado alergias.
                  </p>
                )}
              </>
            )}
          </div>
        </ModalFlotante>
      )}

      {invitadoRolAbierto && (
        <ModalFlotante
          titulo={`Rol de trabajo: ${invitados.find((g) => g.id === invitadoRolAbierto)?.nombre || ""}`}
          onCerrar={() => {
            setInvitadoRolAbierto(null);
            setNuevoRolTexto("");
          }}
        >
          <p className="text-xs mb-3" style={{ color: C.charcoal, opacity: OP.secundario }}>
            Marca los roles que este invitado desempeña EL DÍA del evento (acomodador,
            fotografía...) -- no da ningún acceso a la app, solo sirve para poder asignarlo a un
            bloque del cronograma. La estrella marca quién es el responsable de ese rol para
            todo el evento (uno solo por rol).
          </p>
          {rolesConocidos.length > 0 && (
            <div className="flex flex-col gap-1.5 mb-3">
              {rolesConocidos.map((rol) => {
                const g = invitados.find((i) => i.id === invitadoRolAbierto);
                const activo = Array.isArray(g?.rolesTrabajo) && g.rolesTrabajo.includes(rol);
                const esResponsable = responsablesRol[rol] === invitadoRolAbierto;
                return (
                  <div key={rol} className="flex items-center justify-between gap-2 text-sm" style={{ color: C.charcoal }}>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={activo} onChange={() => alternarRolTrabajo(invitadoRolAbierto, rol)} />
                      {rol}
                    </label>
                    {activo && (
                      <Boton
                        tamano="pequeno"
                        onClick={() => marcarResponsable(rol, invitadoRolAbierto)}
                        titulo={esResponsable ? "Es el responsable de este rol -- pulsa para quitarlo" : "Marcar como responsable de este rol"}
                        aria-label={esResponsable ? "Quitar como responsable de este rol" : "Marcar como responsable de este rol"}
                        style={{ padding: 5 }}
                      >
                        <Star size={14} fill={esResponsable ? C.gold : "none"} style={{ color: C.gold }} />
                      </Boton>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          <div className="flex items-center gap-2">
            <TextInput
              value={nuevoRolTexto}
              onChange={(e) => setNuevoRolTexto(e.target.value)}
              placeholder="+ nuevo rol (ej. Fotografía)"
              style={{ width: "100%" }}
              onKeyDown={(e) => {
                if (e.key === "Enter") anadirRolNuevo(invitadoRolAbierto);
              }}
            />
            <Boton variante="secundario" onClick={() => anadirRolNuevo(invitadoRolAbierto)}>
              Añadir
            </Boton>
          </div>
        </ModalFlotante>
      )}
      {/* «Nuevo invitado» (él, v77): un formulario flotante, no campos en la cabecera. */}
      {mostrarAnadir && <VentanaNuevoInvitado data={data} onCerrar={() => setMostrarAnadir(false)} />}
      {mostrarImportarTel && <VentanaImportarTelefonos data={data} onCerrar={() => setMostrarImportarTel(false)} />}
      {mostrarAvisoPago && <VentanaAvisoPago data={data} onCerrar={() => setMostrarAvisoPago(false)} />}
      {cancionACorregir && <VentanaCorregirCancion data={data} peticion={cancionACorregir} onCerrar={() => setCancionACorregir(null)} />}
      {repasandoCanciones && <VentanaRepasarCanciones data={data} onCerrar={() => setRepasandoCanciones(false)} />}
      {compartiendoDj && <VentanaCompartirDj data={data} onCerrar={() => setCompartiendoDj(false)} />}
    </>
  );
}
