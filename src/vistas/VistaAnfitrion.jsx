// Vista completa del anfitrión: todas las ventanas de gestión (Colaboradores,
// Mesas, Estado de cuentas, Configuración, Invitaciones,
// Zona de Reinicio...). Movida tal cual desde App.jsx en el reparto del
// 2026-08-08 (ver CLAUDE.md) — sigue siendo un único componente grande;
// dividir su interior es un cambio aparte, deliberadamente pospuesto (ver
// CLAUDE.md, Fase 4).
import { useState, useEffect, useCallback, useRef, lazy, Suspense } from "react";
import { enlaceNovedades } from "../lib/url";
import { usePopupWindow } from "../lib/usePopupWindow";
import { abrirMusica } from "../lib/ventanaMusica";
// La página de Música (?musica) viaja en el trozo de esta vista: ver App.jsx.
export { PaginaMusica } from "./PaginaMusica";
export { PaginaPantalla } from "./PaginaPantalla";
import { nombreCompleto } from "../lib/formato";
import { useMotorInvitaciones } from "../lib/useMotorInvitaciones";
import { C, OP } from "../theme";
import { ModalFlotante } from "../components/VentanaFlotante";
import { Portada } from "../components/Portada";
import { CapaBarra, VENTANAS_DEL_ANFITRION } from "../components/BarraVentanas";
import { VentanaAniversarios } from "./anfitrion/VentanaAniversarios";
import { VentanaNovedades } from "./anfitrion/VentanaNovedades";
import { VentanaPermisos } from "./anfitrion/VentanaPermisos";
import { VentanaConfigCronograma } from "./anfitrion/VentanaConfigCronograma";
// ⚠️ La Música NO se trocea (nada de lazy): se abre en el local, con un
// wifi desconocido, y no puede quedarse descargando delante de los
// invitados. Viene con esta vista, que ya se carga al entrar. Lo vigila
// reglas-del-proyecto.test.js.
import { ErrorBoundary } from "../components/ErrorBoundary";
import { VentanaProgreso } from "./anfitrion/VentanaProgreso";
import { VentanaConfigDatosEvento } from "./anfitrion/VentanaConfigDatosEvento";
import { colaboradorConEmail, fichasIncompletasDe } from "../lib/invitados";
import { VentanaConfigModoPruebas } from "./anfitrion/VentanaConfigModoPruebas";
import { VentanaConfigZonaReinicio } from "./anfitrion/VentanaConfigZonaReinicio";
import { VentanaConfigZonaPeligro } from "./anfitrion/VentanaConfigZonaPeligro";
import { VentanaColaboradoresDatos } from "./anfitrion/VentanaColaboradoresDatos";
import { VentanaMesas } from "./anfitrion/VentanaMesas";
import { VentanaNuevoInvitado } from "./anfitrion/VentanaNuevoInvitado";
import { VentanaAvisarEquipo } from "./anfitrion/VentanaAvisarEquipo";
import { PRUEBA_VACIA } from "../lib/repartoMesas";
import { avisoFaltaRol } from "../lib/edicionInvitados";
import { VentanaCuentas } from "./anfitrion/VentanaCuentas";
import { VentanaDiaEvento } from "./anfitrion/VentanaDiaEvento";
import { VentanaTiempoReal } from "./anfitrion/VentanaTiempoReal";
import { VentanaMarcador } from "./anfitrion/VentanaMarcador";
import { VentanaInvitaciones } from "./anfitrion/VentanaInvitaciones";
import { SeccionInvitados } from "./anfitrion/SeccionInvitados";
import { Boton } from "../components/Boton";
import { ResumenAvisosAsignacion } from "./anfitrion/ResumenAvisosAsignacion";
import { ocupacion } from "../lib/mesas";
import { conSaltosDeLinea } from "../lib/textoEnriquecido";

// Versiones es casi todo texto (el historial de cambios) y es de lo que
// menos se abre: se descarga al pulsarla, no al entrar (2026-09-18).
const VentanaVersiones = lazy(() =>
  import("./anfitrion/VentanaVersiones").then((m) => ({ default: m.VentanaVersiones }))
);

// `abrirMusicaDentro`: Música dentro de la app, con la barra de ventanas
// del móvil (App.jsx). Vive allí y no aquí para seguir abierta al pasar a
// otra vista (el formulario del colaborador).
// `barra`: esa misma barra, para las ventanas del anfitrión en el móvil
// (Contabilidad e Invitaciones en v90.3; todas en v90.4).
export function VistaAnfitrion({ data, setRol, anfitrionToken, onCerrarSesion, emailSesion = "", abrirMusicaDentro, barra }) {
  const { evento, colaboradores, invitados, persistInvitados, tokenTablon } = data;
  // El anfitrión también es colaborador: sus fichas incompletas le laten
  // en "Abrir sección…" (él, v50.6). Se le reconoce por su email de acceso.
  const miColaborador = colaboradorConEmail(colaboradores, emailSesion);
  const misFichasIncompletas = miColaborador ? fichasIncompletasDe(miColaborador.id, data).length : 0;
  // «Novedades» (Mi cuenta): su enlace personal, el de su ficha (v89.2).
  const enlaceTablon = enlaceNovedades(evento.urlPublica, tokenTablon, { ficha: invitados.find((g) => g.id === miColaborador?.invitadoId) });
  // Ventana Novedades: ventana de verdad del sistema operativo, no una
  // VentanaFlotante -- ver lib/usePopupWindow.js. `abrir` se pasa hasta
  // DesplegableSecciones.jsx (a través de Portada) para que se llame de
  // forma SÍNCRONA dentro del propio clic del menú; si se llamara más
  // tarde, algunos navegadores la bloquearían por no venir de una acción
  // directa del usuario.
  const {
    abrir: abrirNovedades,
    actualizar: actualizarNovedades,
    abierta: novedadesAbierta,
    ventana: ventanaNovedades,
  } = usePopupWindow({ nombreVentana: "novedades-evento", ancho: 640, alto: 800 });
  // Repinta el contenido de la ventana (root propio, no un createPortal
  // -- ver el porqué en usePopupWindow.js) cada vez que `data` cambie,
  // mientras siga abierta -- así una novedad guardada, o el refresco
  // silencioso de cada minuto, se reflejan ahí sin tener que cerrarla y
  // volver a abrirla. Se le pasa también `ventana` (el propio objeto
  // window de esa ventana emergente) -- lo necesita para el portapapeles,
  // ver el porqué en VentanaNovedades.jsx.
  useEffect(() => {
    if (novedadesAbierta) actualizarNovedades(<VentanaNovedades data={data} ventana={ventanaNovedades} />);
  }, [novedadesAbierta, actualizarNovedades, data, ventanaNovedades]);

  // Ventana Cronograma: mismo patrón, a petición del usuario, 2026-08-29
  // ("independiente al navegador"). Sí necesita `ventana` -- "Imprimir"
  // usa ventana.print(), nunca window.print() a secas (ver
  // VentanaConfigCronograma.jsx).
  const {
    abrir: abrirCronograma,
    actualizar: actualizarCronograma,
    abierta: cronogramaAbierta,
    ventana: ventanaCronograma,
  } = usePopupWindow({ nombreVentana: "cronograma-evento", ancho: 480, alto: 800 });
  useEffect(() => {
    if (cronogramaAbierta) actualizarCronograma(<VentanaConfigCronograma data={data} ventana={ventanaCronograma} />);
  }, [cronogramaAbierta, actualizarCronograma, data, ventanaCronograma]);

  // "Música del evento" es una página propia (?musica, v56,
  // lib/ventanaMusica.js): va a estar abierta toda la noche sonando por
  // los altavoces, y no puede depender de esta pestaña. Si se cierra la
  // app, sigue sonando y obedeciendo al mando; y Música trae al frente la
  // misma, nunca un segundo reproductor.

  // La Lista de invitados también sale del navegador: es la ventana más
  // importante de la app y se quiere lo más grande posible, con las
  // columnas y sus filtros de un vistazo (petición del usuario,
  // 2026-09-04). En un aparato táctil no se intenta -- allí una
  // "ventana" es otra pestaña y encima Safari las bloquea de fábrica --
  // y ahí se queda como ventana flotante dentro de la página.
  const {
    abrir: abrirInvitadosPopup,
    actualizar: actualizarInvitados,
    abierta: invitadosEnVentana,
    ventana: ventanaInvitados,
  } = usePopupWindow({ nombreVentana: "lista-invitados", ancho: 1280, alto: 900 });

  // En el móvil, Música se abre DENTRO de la app, a pantalla entera, con
  // la barra de ventanas para volver al inicio o a otra (v57). En v56 se
  // probó en una pestaña aparte: no había forma de volver. En el Mac, si
  // el navegador bloquea la ventana, también cae dentro: nunca en nada.
  const abrirMusicaEvento = useCallback(() => abrirMusica(abrirMusicaDentro), [abrirMusicaDentro]);

  // «Mesas y acomodación» (él, v74.6): en su ventana propia, para verlo en
  // grande; en un aparato táctil, dentro de la app. La prueba (asientos y,
  // con una memoria cargada, sus mesas) vive aquí: cerrar la ventana no la pierde, y nada se guarda hasta
  // «Aplicar a la Lista».
  const [pruebaMesas, setPruebaMesas] = useState(PRUEBA_VACIA);
  const {
    abrir: abrirMesasPopup,
    actualizar: actualizarMesas,
    abierta: mesasEnVentana,
    ventana: ventanaMesas,
  } = usePopupWindow({ nombreVentana: "mesas-acomodacion", ancho: 1400, alto: 900 });
  useEffect(() => {
    if (!mesasEnVentana) return;
    actualizarMesas(
      <ErrorBoundary ventana={ventanaMesas}>
        <VentanaMesas data={data} prueba={pruebaMesas} setPrueba={setPruebaMesas} onCerrar={() => ventanaMesas?.close()} fijo />
      </ErrorBoundary>
    );
  });

  // Se repinta con cada refresco de datos: la ventana
  // es un root de React aparte y no se entera sola de que `data` cambió.
  // Con su Error Boundary propio: el de la pestaña principal no cubre
  // ese root, y sin él un fallo ahí dentro sería una ventana en blanco.
  useEffect(() => {
    if (!invitadosEnVentana) return;
    actualizarInvitados(
      <ErrorBoundary ventana={ventanaInvitados}>
        <SeccionInvitados
          data={data}
          asignarColaborador={asignarColaborador}
          ocupacionMesa={ocupacionMesa}
          panelFlotante={panelFlotante}
          setPanelFlotante={setPanelFlotante}
          colaboradoresPendientes={colaboradoresPendientes}
          filtros={filtros}
          setFiltros={setFiltros}
          onCerrar={() => ventanaInvitados?.close()}
          ventana={ventanaInvitados}
          fijo
        />
      </ErrorBoundary>
    );
  });

  // El marcador de llegadas (v69.2): en el Mac, ventana propia del sistema
  // (para llevarla a otra pantalla o a la tele), repintada con cada cambio
  // de datos como la Lista; en el móvil, dentro de la app.
  const {
    abrir: abrirMarcadorPopup,
    cerrar: cerrarMarcadorPopup,
    actualizar: actualizarMarcador,
    abierta: marcadorEnVentana,
    ventana: ventanaMarcador,
  } = usePopupWindow({ nombreVentana: "marcador-llegadas", ancho: 1000, alto: 600 });
  useEffect(() => {
    if (!marcadorEnVentana) return;
    actualizarMarcador(
      <ErrorBoundary ventana={ventanaMarcador}>
        <VentanaMarcador data={data} fijo onCerrar={() => ventanaMarcador?.close()} />
      </ErrorBoundary>
    );
  });

  // El aviso pendiente vive por invitado (avisoPendiente en invitados), no
  // por colaborador — así se sabe exactamente cuáles son los nuevos. Los
  // que siguen en tentativa no cuentan: no se nombran en el email al
  // colaborador (ver anfitrion_avisar_colaborador), así que preguntar aquí
  // "¿avisar ya?" por un tentativa mandaría un aviso sin contenido.
  const invitadosPendientesDe = (colaboradorId) =>
    invitados.filter((g) => g.colaboradorId === colaboradorId && g.avisoPendiente && g.confirmado);
  const colaboradoresPendientes = colaboradores.filter(
    (c) => invitadosPendientesDe(c.id).length > 0
  );

  const esAparatoTactil = () => window.matchMedia?.("(pointer: coarse) and (hover: none)").matches;
  // En el móvil, las ventanas van a la barra de ventanas, como el
  // Formulario: a pantalla entera, con su cuadradito, y siguen como se
  // dejaron al pasar a otra. Contabilidad e Invitaciones desde v90.3 (él:
  // «no hay un icono en el pie como sí pasa con otras ventanas»); todas
  // desde v90.4 (él, opción A). Quién está abierta lo sabe la barra
  // (App.jsx): así sigue ahí al volver de la vista de un colaborador.
  const enBarra = (clave) => Boolean(barra) && VENTANAS_DEL_ANFITRION.includes(clave) && esAparatoTactil();
  const listaEnLaBarra = enBarra("invitados") && barra.abiertas.includes("invitados");

  // La Lista en su ventana propia del Mac se cierra con el botón rojo del
  // sistema, sin pasar por su X: al cerrarse, si hay colaboradores por
  // avisar, la misma pregunta sale aquí (él, v73.4: allí no salía nunca).
  const [avisosAlCerrarLista, setAvisosAlCerrarLista] = useState(false);
  const [enviandoAvisosLista, setEnviandoAvisosLista] = useState(false);
  const listaEnVentanaAntes = useRef(false);
  const hayAvisosPendientes = colaboradoresPendientes.length > 0;
  // En el móvil pasa igual con la X de su cuadradito en la barra (v90.4):
  // cierra sin pasar por la Lista. Su propia X ya pregunta dentro, y
  // entonces aquí no se vuelve a preguntar.
  const listaCerradaDesdeDentro = useRef(false);
  const listaFuera = invitadosEnVentana || listaEnLaBarra;
  useEffect(() => {
    if (listaEnVentanaAntes.current && !listaFuera) {
      if (hayAvisosPendientes && !listaCerradaDesdeDentro.current) setAvisosAlCerrarLista(true);
      listaCerradaDesdeDentro.current = false;
    }
    listaEnVentanaAntes.current = listaFuera;
  }, [listaFuera, hayAvisosPendientes]);
  const enviarAvisosAlCerrarLista = async () => {
    setEnviandoAvisosLista(true);
    for (const c of colaboradoresPendientes) await data.avisarColaborador(c.id);
    setEnviandoAvisosLista(false);
    setAvisosAlCerrarLista(false);
  };

  // Vive aquí (no en SeccionInvitados) porque el botón "Editar asignación"
  // de la vista previa del aviso (ahora en Datos de colaboradores)
  // también necesita poder rellenar el filtro de colaborador de esta
  // tabla.
  const [filtros, setFiltros] = useState({
    texto: "",
    grupoFamiliar: "",
    // "" | "matrimonio" | "esposo" | "esposa" | "hijo" | "sin" -- columna
    // O/A/H (ver lib/rolFamiliar.js).
    rolFamiliar: "",
    // "" | "con" | "sin" -- columna Boda.
    anioBoda: "",
    zona: "",
    colaboradorId: "",
    mesa: "",
    confirmado: "",
    datos: "",
    pagado: "",
    // El tramo de edad (v90): «de 60 a 90 años»; uno vacío, sin límite.
    edadDesde: "",
    edadHasta: "",
    // «Faltan» / «Ya están» del marcador de llegada (v90.1).
    llegada: "",
    // El número rojo del tablón (v105): solo quien aún no ha entrado.
    tablon: "",
  });

  // ---------- Estado de cuentas (gastos) ----------
  // "importe" se guarda tal cual se escribe (texto), igual que precioAdulto/
  // precioNino del evento — se convierte a número solo al sumar
  // (parsePrecio), nunca en cada pulsación. Convertirlo a número al momento
  // borraba la coma decimal a medio escribir (9,18 acababa siendo 918).

  // Devuelve null si se ha asignado, o el motivo (texto) si se ha
  // rechazado. Quien la llama enseña ese motivo donde toque -- NUNCA con
  // window.alert(): la Lista de invitados vive en una ventana aparte y un
  // diálogo nativo apuntaría a la pestaña equivocada (ver CLAUDE.md).
  //
  // El rol familiar es obligatorio ANTES de asignar colaborador
  // (2026-09-14, a petición del usuario). Motivo: desde v26 el
  // formulario del colaborador se adapta al rol -- sin rol no se le
  // piden el año ni la foto de boda, así que un matrimonio asignado sin
  // rol se quedaría sin poder dar esos datos y nadie se enteraría. Este
  // guardián es lo que garantiza que no se escape ninguno.
  //
  // QUITAR la asignación nunca se bloquea: deshacer siempre tiene que
  // poder hacerse, igual que desmarcar una llegada.
  const asignarColaborador = (id, colaboradorId) => {
    const nuevoId = colaboradorId || null;
    const invitado = invitados.find((g) => g.id === id);
    if (nuevoId && invitado && !invitado.rolFamiliar) {
      return avisoFaltaRol(nombreCompleto(invitado));
    }
    persistInvitados(
      invitados.map((g) => (g.id === id ? { ...g, colaboradorId: nuevoId } : g))
    );
    return null;
  };

  // La misma cuenta que al asignar (lib/mesas.js): con los sitios reservados.
  const ocupacionMesa = (numero) => ocupacion(invitados, numero);

  const [abierto, setAbierto] = useState({
    progreso: false,
    "colaboradores-datos": false,
    mesas: false,
    invitados: false,
    invitaciones: false,
    cuentas: false,
    versiones: false,
  });
  const estaAbierta = (clave) => (enBarra(clave) ? barra.abiertas.includes(clave) : Boolean(abierto[clave]));
  // Desde el menú, una de la barra se abre o se pone delante; nunca se cierra.
  const toggle = (clave) => (enBarra(clave) ? barra.abrir(clave) : setAbierto((a) => ({ ...a, [clave]: !a[clave] })));
  const abrir = (clave) => (enBarra(clave) ? barra.abrir(clave) : setAbierto((a) => ({ ...a, [clave]: true })));
  const cerrar = (clave) => (enBarra(clave) ? barra.cerrar(clave) : setAbierto((a) => ({ ...a, [clave]: false })));
  // Lo que el menú marca como abierto: en el móvil, lo que hay en la barra.
  const abiertoEnMenu = { ...abierto, ...Object.fromEntries(VENTANAS_DEL_ANFITRION.map((clave) => [clave, estaAbierta(clave)])) };
  // Una ventana, si está abierta, en su capa: delante, a pantalla entera;
  // si no, oculta sin desmontarse. En el ordenador, flotando como siempre.
  const ventana = (clave, contenido) =>
    estaAbierta(clave) && (
      <CapaBarra clave={clave} activa={enBarra(clave)} delante={barra?.delante === clave} arriba={barra?.arriba || 0} marco>
        {contenido}
      </CapaBarra>
    );

  const abrirInvitados = useCallback(() => {
    if (esAparatoTactil() || !abrirInvitadosPopup()) toggle("invitados");
  }, [abrirInvitadosPopup]);
  // Dentro del propio clic (si no, Safari bloquea la ventana): ver usePopupWindow.
  // El marcador va con la acreditación (v70.8): al abrirla, en el Mac se
  // abre solo (en el móvil no, para no tapar la pantalla); al cerrarla, se
  // cierra; y «Ver marcador» lo abre aparte, también en el móvil.
  // Dentro del propio clic, como la Lista: si no, Safari bloquea la ventana.
  const abrirMesas = useCallback(() => {
    if (esAparatoTactil() || !abrirMesasPopup()) toggle("mesas");
  }, [abrirMesasPopup]);
  const marcador = {
    abierto: marcadorEnVentana || estaAbierta("marcador"),
    abrir: () => {
      if (esAparatoTactil() || !abrirMarcadorPopup()) abrir("marcador");
    },
    abrirAlAcreditar: () => {
      if (!esAparatoTactil()) abrirMarcadorPopup();
    },
    cerrar: () => {
      cerrarMarcadorPopup();
      cerrar("marcador");
    },
  };
  // null | "tabla" | "canciones" | "alergias" | "avisosMesas" — controla la
  // ventana flotante; independiente de qué secciones estén plegadas.
  const [panelFlotante, setPanelFlotante] = useState(null);

  // Motor de "enviar la invitación a una familia" -- extraído a
  // lib/useMotorInvitaciones.js el 2026-08-25 para poder reutilizarlo
  // también desde VistaColaborador.jsx (permiso "invitaciones_enviar",
  // ver lib/permisos.js). Mismo comportamiento de siempre, solo cambia
  // dónde vive el código.
  const {
    envioBloqueado,
    familiasListasParaInvitacion,
    familiasNoListas,
    destinatariosConEmail,
    enviarATodos,
    marcarInvitacionEnviada,
    descargando,
    setDescargando,
    modoCalibracion,
    setModoCalibracion,
    generarImagenParaFamilia,
    previewInvitacion,
    setPreviewInvitacion,
    enviandoInvitacion,
    abrirPreviewInvitacion,
    confirmarEnvioInvitacion,
  } = useMotorInvitaciones(data);

  return (
    <div className="space-y-8">
      <Portada
        evento={evento}
        editable
        abierto={abiertoEnMenu}
        toggle={toggle}
        colaboradores={colaboradores}
        onCambiarRol={setRol}
        anfitrionToken={anfitrionToken}
        onCerrarSesion={onCerrarSesion}
        enlaceTablon={enlaceTablon}
        mostrarMapaSitio
        mostrarDiseno
        mostrarErrores
        avisosMovil={{ guardar: data.guardarSuscripcionAvisos, quitar: data.quitarSuscripcionAvisos }}
        abrirNovedades={abrirNovedades}
        abrirCronograma={abrirCronograma}
        abrirMusicaEvento={abrirMusicaEvento}
        abrirInvitados={abrirInvitados}
        abrirMesas={abrirMesas}
        sello={misFichasIncompletas}
        miColaboradorId={miColaborador?.id || null}
      />

      {/* Los 3 recuadros de resumen (Lista global/Tentativa/Confirmados)
          se mudaron a la ventana Progreso -- a petición del usuario,
          2026-08-18: tienen más sentido ahí (la ventana de estadísticas
          del evento) que sueltos en la Portada. */}

      {/* Progreso de recopilación */}
      {ventana("progreso", <VentanaProgreso data={data} anfitrionToken={anfitrionToken} onCerrar={() => cerrar("progreso")} />)}

      {/* Colaboradores: "Datos Colab." abre esta ventana; "Formularios" no
          abre ninguna — cambia de vista directamente (ver DesplegableSecciones.jsx) */}
      {ventana("avisar-equipo", <VentanaAvisarEquipo data={data} onCerrar={() => cerrar("avisar-equipo")} />)}
      {/* «Nuevo invitado» desde Abrir sección → Invitados → Añadir (v81.5). */}
      {ventana("nuevo-invitado", <VentanaNuevoInvitado data={data} onCerrar={() => cerrar("nuevo-invitado")} />)}
      {ventana(
        "colaboradores-datos",
        <VentanaColaboradoresDatos
          data={data}
          asignarColaborador={asignarColaborador}
          setFiltros={setFiltros}
          onIrALaLista={() => {
            abrir("invitados");
            cerrar("colaboradores-datos");
          }}
          onCerrar={() => cerrar("colaboradores-datos")}
        />
      )}

      {/* Mesas */}
      {ventana("mesas", <VentanaMesas data={data} prueba={pruebaMesas} setPrueba={setPruebaMesas} onCerrar={() => cerrar("mesas")} />)}

      {/* Lista de invitados, en la página (móvil, o si el navegador
          bloqueara la ventana). En el ordenador vive en su propia
          ventana del sistema, ver `contenidoInvitados` más arriba. */}
      {avisosAlCerrarLista && hayAvisosPendientes && (
        <ResumenAvisosAsignacion
          colaboradores={colaboradoresPendientes}
          invitados={invitados}
          enviando={enviandoAvisosLista}
          onEnviar={enviarAvisosAlCerrarLista}
          // Dentro del propio clic: así el navegador deja reabrir la ventana.
          onSeguirEditando={() => {
            setAvisosAlCerrarLista(false);
            abrirInvitados();
          }}
          onNoAvisar={() => setAvisosAlCerrarLista(false)}
        />
      )}
      {ventana(
        "invitados",
        <SeccionInvitados
          data={data}
          asignarColaborador={asignarColaborador}
          ocupacionMesa={ocupacionMesa}
          panelFlotante={panelFlotante}
          setPanelFlotante={setPanelFlotante}
          colaboradoresPendientes={colaboradoresPendientes}
          filtros={filtros}
          setFiltros={setFiltros}
          onCerrar={() => {
            listaCerradaDesdeDentro.current = true;
            cerrar("invitados");
          }}
        />
      )}

      {/* Invitaciones */}
      {ventana(
        "invitaciones",
        <VentanaInvitaciones
          data={data}
          envioBloqueado={envioBloqueado}
          familiasListasParaInvitacion={familiasListasParaInvitacion}
          familiasNoListas={familiasNoListas}
          destinatariosConEmail={destinatariosConEmail}
          enviarATodos={enviarATodos}
          descargando={descargando}
          setDescargando={setDescargando}
          abrirPreviewInvitacion={abrirPreviewInvitacion}
          generarImagenParaFamilia={generarImagenParaFamilia}
          modoCalibracion={modoCalibracion}
          setModoCalibracion={setModoCalibracion}
          marcarInvitacionEnviada={marcarInvitacionEnviada}
          onCerrar={() => cerrar("invitaciones")}
        />
      )}

      {/* Estado de cuentas */}
      {ventana("cuentas", <VentanaCuentas data={data} onCerrar={() => cerrar("cuentas")} />)}

      {/* Día del evento: las llegadas y, después, las fotos (v66) */}
      {ventana("diaEvento", <VentanaDiaEvento data={data} onCerrar={() => cerrar("diaEvento")} marcador={marcador} abrirTiempoReal={() => abrir("tiempoReal")} />)}
      {ventana("tiempoReal", <VentanaTiempoReal data={data} onCerrar={() => cerrar("tiempoReal")} />)}
      {ventana("marcador", <VentanaMarcador data={data} onCerrar={() => cerrar("marcador")} />)}

      {/* Configuración ya no tiene ventana propia: se abre directo desde el
          submenú "Configuración" de "Abrir sección…" (ver DesplegableSecciones.jsx) */}
      {ventana("config-datos-evento", <VentanaConfigDatosEvento data={data} onCerrar={() => cerrar("config-datos-evento")} />)}


      {/* Cronograma: ventana emergente de verdad (ver arriba), no pasa
          por `abierto`/`toggle` -- se abre con abrirCronograma. */}

      {/* Permisos */}
      {ventana("permisos", <VentanaPermisos data={data} onCerrar={() => cerrar("permisos")} />)}

      {ventana("config-modo-pruebas", <VentanaConfigModoPruebas data={data} onCerrar={() => cerrar("config-modo-pruebas")} />)}

      {ventana("config-zona-reinicio", <VentanaConfigZonaReinicio data={data} onCerrar={() => cerrar("config-zona-reinicio")} />)}

      {ventana("config-zona-peligro", <VentanaConfigZonaPeligro data={data} onCerrar={() => cerrar("config-zona-peligro")} />)}

      {/* Aniversarios: carga de las dos fotos de cada matrimonio */}
      {ventana("aniversarios", <VentanaAniversarios data={data} onCerrar={() => cerrar("aniversarios")} />)}

      {/* Versiones */}
      {ventana(
        "versiones",
        <Suspense fallback={null}>
          <VentanaVersiones onCerrar={() => cerrar("versiones")} />
        </Suspense>
      )}

      {previewInvitacion && (
        <ModalFlotante
          titulo={`Enviar invitación — Familia ${previewInvitacion.familia.apellido}`}
          onCerrar={() => setPreviewInvitacion(null)}
        >
          <p
            className="text-xs uppercase mb-1"
            style={{ color: C.gold, fontFamily: "'IBM Plex Mono', monospace" }}
          >
            Destinatario
          </p>
          <p className="text-sm mb-3" style={{ color: C.ink }}>
            {previewInvitacion.destinatarios.filter(Boolean).join(", ") || "El anfitrión (Modo Pruebas)"}
            {/* «Solo a este» (v110.7): que se vea que no se repite a todos. */}
            {previewInvitacion.solo && (
              <span className="block text-xs" style={{ color: C.charcoal, opacity: OP.secundario }}>
                Solo a este email: los demás de la familia no reciben otra.
              </span>
            )}
          </p>
          {/* Arriba, debajo de los emails (él, v91.9: abajo la barra de
              ventanas del móvil los tapaba), y del lado del pulgar que cada
              uno elige, como en la del colaborador. */}
          <div className="flex flex-wrap gap-2 justify-end zurdo:flex-row-reverse mb-4">
            <Boton variante="secundario" onClick={() => setPreviewInvitacion(null)}>
              Cancelar
            </Boton>
            <Boton variante="principal" onClick={confirmarEnvioInvitacion} disabled={enviandoInvitacion}>
              {enviandoInvitacion ? "Enviando…" : "Aceptar y enviar"}
            </Boton>
          </div>
          <p
            className="text-xs uppercase mb-1"
            style={{ color: C.gold, fontFamily: "'IBM Plex Mono', monospace" }}
          >
            Invitación
          </p>
          <img
            src={previewInvitacion.dataUrl}
            alt="Vista previa de la invitación"
            className="rounded mb-3"
            style={{ maxWidth: "100%", border: `1px solid ${C.line}` }}
          />
          <p
            className="text-xs uppercase mb-1"
            style={{ color: C.gold, fontFamily: "'IBM Plex Mono', monospace" }}
          >
            Mensaje del email
          </p>
          <div
            className="p-4 rounded text-sm"
            style={{ background: C.paperDark, border: `1px solid ${C.line}` }}
            // Con sus saltos de línea, como saldrá en el email (v109.4).
            dangerouslySetInnerHTML={{ __html: conSaltosDeLinea(evento.plantillaInvitacionFamilia) }}
          />
        </ModalFlotante>
      )}

    </div>
  );
}
