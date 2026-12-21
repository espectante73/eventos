import React, { useState, useEffect, useCallback, useRef, lazy, Suspense } from "react";
import { LogOut } from "lucide-react";
import { useLedgerData } from "./useLedgerData";
import { supabase, supabaseConfigurado } from "./supabaseClient";
import { getRolFromUrl, getEmailCrearCuentaFromUrl, getTokenTablonFromUrl, getTokenDjFromUrl, getCodigoAcreditarFromUrl, esVistaListo } from "./lib/url";
import { esVistaMusica, esVistaPantalla } from "./lib/ventanaMusica";
import { vigilarVersionTele, teleAtrasada, COMO_PONERLA_AL_DIA } from "./lib/versionTele";
import { PERMISOS, tienePermiso } from "./lib/permisos";
import { multimediaDe } from "./lib/permisoMultimedia";
import { fueraPorPruebas } from "./lib/modoPruebas";
import { C, OP, S } from "./theme";
import { VistaLogin } from "./vistas/VistaLogin";
import { PantallaCargando } from "./components/PantallaCargando";
import { BarraVentanas, CapaBarra, ALTO_BARRA, VENTANAS_DEL_ANFITRION } from "./components/BarraVentanas";
import { SelloCuentaAtras, HUECO_SELLO } from "./components/SelloCuentaAtras";
import { VentanaEquipo } from "./vistas/VentanaEquipo";
import { esFalloDelServidor } from "./lib/servidor";
import { VistaNuevaContrasena } from "./vistas/VistaNuevaContrasena";
import { VistaTablon } from "./vistas/VistaTablon";
import { VistaDj } from "./vistas/VistaDj";
import { VistaAcreditar, AcreditarSinSesion } from "./vistas/VistaAcreditar";
import { AvisoActualizar } from "./components/AvisoActualizar";
import { LetreroLocal } from "./components/LetreroLocal";
import { CapaImagenFondo, estiloFondo } from "./components/FondoApp";
import { leerApariencia } from "./lib/paletas";
import { EN_EL_MAC } from "./lib/modoLocal";
import { leerVersionPublicada, textoAvisoVersion, avisarYa } from "./lib/avisoVersion";
import { VERSION_APP } from "./constants";

// Las dos vistas grandes se descargan solo cuando hacen falta (2026-09-18).
// El que más lo nota es el invitado que abre el tablón desde el móvil: ya
// no se baja la app entera del anfitrión para leer las novedades.
// ⚠️ La ventana de Música NO se trocea aparte a propósito: se abre en el
// local, con un wifi desconocido, y no puede quedarse descargando delante
// de todo el mundo. Va dentro de VistaAnfitrion, que carga al entrar.
// Si falta el trozo porque se acaba de publicar una versión nueva, main.jsx
// ya está recargando la página (vite:preloadError) y el trozo llega vacío:
// mientras tanto, la pantalla de carga en vez de un error. Ese error era el
// "undefined no es un objeto (evaluando 'e.VistaColaborador')" que llegaba
// a Sentry (v53.7).
const cargarVista = (importar, nombre) =>
  lazy(() => importar().then((m) => ({ default: m?.[nombre] ?? PantallaCargando })));
const VistaAnfitrion = cargarVista(() => import("./vistas/VistaAnfitrion"), "VistaAnfitrion");
const VistaColaborador = cargarVista(() => import("./vistas/VistaColaborador"), "VistaColaborador");
// Del MISMO trozo que VistaAnfitrion (que la reexporta): el navegador ya
// lo tiene de abrir la app, y en el local no se queda descargando.
// El letrero rojo del Modo Pruebas: una línea, y este es su alto.
const ALTO_LETRERO = 40;
const PaginaMusica = cargarVista(() => import("./vistas/VistaAnfitrion"), "PaginaMusica");
// La pantalla de la tele (?pantalla, v58), del mismo trozo.
const PaginaPantalla = cargarVista(() => import("./vistas/VistaAnfitrion"), "PaginaPantalla");

// ---------- Red de seguridad ante errores inesperados ----------

// El Error Boundary vive en components/ErrorBoundary.jsx; se reexporta
// aquí porque main.jsx lo importa de este módulo desde el principio.
export { ErrorBoundary } from "./components/ErrorBoundary";

// El fondo de este dispositivo (Mi cuenta → Apariencia): cambiarlo recarga la
// página, así que se lee una vez, como los colores (theme.js).
const TIPO_FONDO = leerApariencia().tipoFondo;

// ---------- App ----------

export default function App() {
  // ?tablon=<token> -- el tablón público de novedades no tiene rol, ni
  // sesión, ni nada que resolver -- se comprueba y se corta el render
  // aquí mismo, ANTES de cualquier hook o lógica de sesión (ver
  // VistaTablon.jsx). No es una `const` en el orden de hooks -- es una
  // simple lectura de la URL, igual que emailCrearCuenta.
  const tokenTablon = getTokenTablonFromUrl();
  // ?dj=<token> -- «Canciones para bailar» para el DJ (v81): igual que el
  // tablón, sin sesión; pide además su clave (VistaDj.jsx).
  const tokenDj = getTokenDjFromUrl();
  // ?acreditar=: el QR de una invitación, leído en la entrada (v83.2).
  const codigoAcreditar = getCodigoAcreditarFromUrl();
  const [entrarParaAcreditar, setEntrarParaAcreditar] = useState(false);
  // ?musica -- la ventana de Música como página propia (lib/ventanaMusica.js).
  const vistaMusica = esVistaMusica();
  const vistaPantalla = esVistaPantalla();
  // ?rol=<token> YA NO DA ACCESO A NADIE (2026-09-06, v24.2). Era el
  // último resto del enlace-token: el de colaborador se retiró en agosto,
  // pero el del anfitrión se dejó vivo "como plan B". Un token dentro de
  // una dirección web queda en el historial del navegador, en cualquier
  // captura y en cualquier correo reenviado -- y ese token concreto es la
  // llave de TODA la app. El plan B costaba más de lo que daba: hoy hay
  // login real con CAPTCHA y recuperación de contraseña por email.
  //
  // Se sigue leyendo la URL, pero solo para reconocer un enlace viejo y
  // explicarlo, en vez de soltarle el login a secas a quien pulse algo
  // que le funcionó durante meses.
  const enlaceRolObsoleto = Boolean(getRolFromUrl());
  // ?crear=<email> -- enlace enviado por email a un colaborador para que
  // abra el login directo en modo "Crear cuenta" con su email ya relleno
  // (ver ColaboradorCard.jsx / anfitrion_enviar_invitacion_login).
  const emailCrearCuenta = getEmailCrearCuentaFromUrl();
  // Se comprueba UNA sola vez si el código del enlace original de la URL
  // es el secreto del anfitrión — independiente de lo que `rol` valga
  // después (que cambia sin tocar la URL cuando el anfitrión previsualiza
  // la vista de un colaborador desde las pestañas de abajo).
  const [esAnfitrionOriginal, setEsAnfitrionOriginal] = useState(null);
  const [rol, setRol] = useState(null);
  // El token del anfitrión, estable aunque `rol` cambie al previsualizar un
  // colaborador desde el selector de abajo. Lo resuelve mi_rol() la primera
  // vez (ver el efecto más abajo) y se guarda aquí aparte: sin esto, volver
  // a elegir "Anfitrión" tras previsualizar a un colaborador dejaría `rol`
  // en null. Nunca sale de la URL — el ?rol= se retiró (v24.2).
  const [anfitrionToken, setAnfitrionToken] = useState(null);
  const data = useLedgerData(rol, rol !== null && rol === anfitrionToken);
  // Previsualización "Formularios" (anfitrión viendo la pantalla de un
  // colaborador): id del colaborador previsualizado, o null si se está
  // viendo la propia vista de anfitrión. A propósito NO reutiliza `rol` --
  // antes SÍ lo hacía (`setRol(c.id)`), lo que disparaba una recarga real
  // de datos vía colaborador_mi_perfil/colaborador_mis_invitados exigiendo
  // "authUserId = auth.uid()". Como el anfitrión sigue autenticado con SU
  // propia sesión al previsualizar (nunca inicia sesión como ese
  // colaborador), esa condición nunca se cumplía -- la previsualización
  // llevaba rota desde el 2026-08-12 (retirada del enlace-token de
  // colaborador), detectado el mismo día que Modo Pruebas se probó en
  // vivo por primera vez. Con `vistaPrevia`, `rol` ya no cambia nunca al
  // previsualizar: sigue siendo el del propio anfitrión, así que `data`
  // conserva TODOS los colaboradores/invitados ya cargados, y
  // VistaColaborador simplemente filtra esos mismos datos por
  // `colaboradorId` (ya lo hacía así) en vez de pedir un juego de datos
  // nuevo y más estrecho.
  const [vistaPrevia, setVistaPrevia] = useState(null);
  // La barra de ventanas del móvil (v57, BarraVentanas.jsx): qué ventanas
  // hay abiertas y cuál está delante ("inicio" = la app). Vive aquí, y no
  // en una vista, para seguir abierta al pasar de una vista a otra.
  const [ventanasMovil, setVentanasMovil] = useState([]);
  // La ventana Equipo, desde su cuadradito fijo de la barra (v73.3): en el
  // inicio del anfitrión y en el del colaborador, por eso vive aquí.
  const [equipoAbierto, setEquipoAbierto] = useState(false);
  const [delante, setDelante] = useState("inicio");
  // Abrir una ventana en la barra: entra (si no estaba) y se pone delante.
  const abrirEnBarra = useCallback((clave) => {
    setVentanasMovil((v) => (v.includes(clave) ? v : [...v, clave]));
    setDelante(clave);
  }, []);
  const abrirMusicaDentro = useCallback(() => abrirEnBarra("musica"), [abrirEnBarra]);
  const cerrarVentanaMovil = useCallback((clave) => {
    setVentanasMovil((v) => v.filter((c) => c !== clave));
    setDelante((d) => (d === clave ? "inicio" : d));
  }, []);
  // El formulario es el de UN colaborador: se recuerda cuál, para que su
  // cuadradito lo traiga aunque el anfitrión haya vuelto a su vista.
  const [formularioDe, setFormularioDe] = useState(null);
  const abrirFormularioDentro = useCallback((colaboradorId) => {
    setFormularioDe(colaboradorId);
    setVentanasMovil((v) => (v.includes("formulario") ? v : [...v, "formulario"]));
    setDelante("formulario");
  }, []);
  const cambiarVistaPrevia = (destino) => {
    setVistaPrevia(destino === anfitrionToken ? null : destino);
    // Contabilidad e Invitaciones viven en la vista del anfitrión: en la de
    // un colaborador no hay nada que poner delante.
    if (destino !== anfitrionToken) setDelante((d) => (VENTANAS_DEL_ANFITRION.includes(d) ? "inicio" : d));
  };

  // ---------- Login real (Supabase Auth) ----------
  // Capa añadida SOBRE el modelo de enlace-token existente, sin tocar
  // ninguna de las RPC de anfitrión/colaborador ya probadas: en vez de
  // reescribirlas todas para leer auth.uid(), se añade una única función
  // nueva, mi_rol(), que traduce "quién ha iniciado sesión" al mismo
  // token/id que ya usaba el enlace mágico — el resto de la app sigue
  // funcionando exactamente igual por dentro. El enlace-token se mantiene
  // en paralelo mientras se reparten las cuentas nuevas (ver
  // .claude/plans/login-supabase-auth.md): si NO hay sesión pero SÍ hay
  // ?rol=... en la URL, se seguye usando el flujo de siempre.
  // undefined = comprobando todavía; null = confirmado que no hay sesión.
  const [session, setSession] = useState(undefined);
  // Evento más reciente de Supabase Auth — se usa solo para detectar
  // PASSWORD_RECOVERY (clic en el enlace de "olvidé mi contraseña").
  const [authEvent, setAuthEvent] = useState(null);
  // true si hay sesión real pero mi_rol() no encuentra ninguna fila
  // enlazada (cuenta creada pero todavía no vinculada a un colaborador ni
  // al anfitrión).
  const [sinAccesoAsignado, setSinAccesoAsignado] = useState(false);
  // Guarda el error real de mi_rol() (si lo hay) para mostrarlo en pantalla
  // tal cual — así se puede diagnosticar un fallo de login sin depender de
  // que quien lo prueba sepa abrir las herramientas de desarrollador.
  const [errorMiRol, setErrorMiRol] = useState(null);
  // mi_rol() no ha podido ni preguntarse: el servidor no contesta. NO es
  // "cuenta sin vincular" -- eso decía la app antes, y era falso (v53.1).
  const [servidorSinRespuesta, setServidorSinRespuesta] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session: s } }) => setSession(s));
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, s) => {
      setAuthEvent(event);
      setSession(s);
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let cancelado = false;
    if (!session) return; // Sin sesión: manda el enlace-token de siempre.
    (async () => {
      const respuesta = await supabase.rpc("mi_rol");
      const { data: filas, error } = respuesta;
      if (cancelado) return;
      if (esFalloDelServidor(respuesta)) {
        // eslint-disable-next-line no-console
        console.error("El servidor no contesta al resolver mi_rol():", error);
        setServidorSinRespuesta(true);
        return;
      }
      setServidorSinRespuesta(false);
      if (error) {
        // eslint-disable-next-line no-console
        console.error("Error al resolver mi_rol():", error);
        setErrorMiRol(error.message || JSON.stringify(error));
        setSinAccesoAsignado(true);
        return;
      }
      setErrorMiRol(null);
      if (!filas || filas.length === 0) {
        setSinAccesoAsignado(true);
        return;
      }
      setSinAccesoAsignado(false);
      const { rol: rolResuelto, token } = filas[0];
      setEsAnfitrionOriginal(rolResuelto === "anfitrion");
      if (rolResuelto === "anfitrion") setAnfitrionToken(token);
      setRol(token);
    })();
    return () => {
      cancelado = true;
    };
  }, [session]);

  // Aviso de nueva versión desplegada: al ser una web de una sola página,
  // el navegador se queda con el JS ya cargado aunque Vercel despliegue
  // código nuevo — sin esto, hay que acordarse de recargar a mano cada vez.
  // Se compara el archivo .js que carga esta pestaña con el que carga
  // /index.html ahora mismo (sin caché); si difieren, hay una versión nueva.
  const [hayNuevaVersion, setHayNuevaVersion] = useState(false);
  // A qué versión lleva y qué cambia (v81.6): de /version.json, que escribe
  // cada publicación; null si no se pudo leer.
  const [versionNueva, setVersionNueva] = useState(null);
  // Cuántas veces se ha visto código nuevo con el número de antes (avisarYa).
  const esperasSinNumero = useRef(0);
  useEffect(() => {
    const scriptActual = document.querySelector("script[type='module']")?.getAttribute("src");
    if (!scriptActual) return;
    const comprobar = async () => {
      try {
        const res = await fetch("/", { cache: "no-store" });
        const html = await res.text();
        const match = html.match(/<script[^>]*type=["']module["'][^>]*src=["']([^"']+)["']/);
        if (match && match[1] !== scriptActual) {
          const nueva = await leerVersionPublicada();
          if (!avisarYa({ actual: VERSION_APP, nueva, esperas: esperasSinNumero.current })) {
            esperasSinNumero.current += 1;
            return;
          }
          setHayNuevaVersion(true);
          setVersionNueva(nueva);
        }
      } catch (_) {
        // Sin conexión o fallo de red: no pasa nada, se reintenta luego.
      }
    };
    // Antes solo se comprobaba cada 3 minutos, así que nada más publicar un
    // cambio en Vercel tocaba esperar sin saber si ya había llegado. Ahora
    // se comprueba también nada más cargar la página, y cada minuto.
    comprobar();
    const intervalo = setInterval(comprobar, 60 * 1000);
    const alVolverVisible = () => {
      if (document.visibilityState === "visible") comprobar();
    };
    document.addEventListener("visibilitychange", alVolverVisible);
    return () => {
      clearInterval(intervalo);
      document.removeEventListener("visibilitychange", alVolverVisible);
    };
  }, []);

  // La pantalla de la tele de este mismo ordenador, si va atrasada (v122.1,
  // lib/versionTele.js). La propia pantalla no se vigila a sí misma.
  const [versionTele, setVersionTele] = useState(null);
  useEffect(() => (vistaPantalla ? undefined : vigilarVersionTele(setVersionTele)), [vistaPantalla]);

  // Los letreros de arriba (Modo Pruebas y el aviso de versión) van en UNA
  // caja, y lo que reservan arriba la página y las ventanas es lo que mide
  // esa caja: el aviso ocupa más o menos líneas según lo que cuente.
  const [alturaBanners, setAlturaBanners] = useState(0);
  const observadorBanners = useRef(null);
  const refBanners = useCallback((nodo) => {
    observadorBanners.current?.disconnect();
    observadorBanners.current = null;
    if (!nodo) {
      setAlturaBanners(0);
      return;
    }
    const medir = () => setAlturaBanners(nodo.offsetHeight);
    medir();
    if (typeof ResizeObserver !== "undefined") {
      observadorBanners.current = new ResizeObserver(medir);
      observadorBanners.current.observe(nodo);
    }
  }, []);

  // Sin sesión no hay ningún rol que resolver. Antes, aquí se verificaba
  // contra el servidor el token que viniera en la URL; al retirarse ese
  // camino no queda nada que comprobar -- quien no ha iniciado sesión no
  // es el anfitrión, y punto.
  useEffect(() => {
    if (session === undefined || session) return;
    setEsAnfitrionOriginal(false);
  }, [session]);

  // Antes de esto, solo había un console.error en supabaseClient.js --
  // invisible para cualquiera que no sepa abrir las herramientas de
  // desarrollador. Con las claves de .env/Vercel vacías o mal puestas,
  // la app se quedaba para siempre en "Abriendo el libro de invitados…"
  // sin ninguna pista real de qué falla. Detectado en un examen honesto
  // del código, 2026-08-24 (supabaseConfigurado llevaba exportado sin
  // que nadie lo usara).
  if (!supabaseConfigurado) {
    return (
      <div
        className="min-h-screen flex items-center justify-center px-4"
        style={{ background: C.paper, color: C.ink, fontFamily: "'Inter', sans-serif" }}
      >
        <div className="max-w-md w-full p-6 rounded-lg text-center" style={{ background: C.tarjeta, border: `1px solid ${C.line}` }}>
          <h1
            className="text-xl mb-2"
            style={{ fontFamily: "'Fraunces', serif", color: C.wax, fontWeight: 700 }}
          >
            Falta configuración
          </h1>
          <p className="text-sm" style={{ color: C.charcoal, opacity: OP.secundario }}>
            No se ha encontrado la conexión con la base de datos. Si acabas de desplegar esto,
            revisa que <code>VITE_SUPABASE_URL</code> y <code>VITE_SUPABASE_ANON_KEY</code>{" "}
            estén rellenas (en Vercel: Settings → Environment Variables). Este mensaje no
            aparece por un fallo de datos — la app ni siquiera ha podido intentar conectarse.
          </p>
        </div>
      </div>
    );
  }

  // Tablón público (?tablon=...): corta el render aquí, antes de tocar
  // sesión/login para nada -- un visitante de este enlace no tiene ni
  // necesita cuenta. Va después de "Falta configuración" (sin Supabase
  // configurado, tampoco esto podría cargar nada) pero antes de
  // PASSWORD_RECOVERY y de todo lo demás.
  if (tokenTablon) {
    return <VistaTablon token={tokenTablon} />;
  }
  if (tokenDj) {
    return <VistaDj token={tokenDj} />;
  }

  if (authEvent === "PASSWORD_RECOVERY") {
    return <VistaNuevaContrasena onListo={() => setAuthEvent(null)} />;
  }

  if (session === undefined) {
    return <PantallaCargando />;
  }

  // El QR de una invitación: con sesión, a acreditar; sin ella, quien lee
  // su propio QR ve que se enseña en la entrada, y el equipo puede entrar.
  if (codigoAcreditar && session) {
    return <VistaAcreditar codigo={codigoAcreditar} />;
  }
  if (codigoAcreditar && !entrarParaAcreditar) {
    return <AcreditarSinSesion onEntrar={() => setEntrarParaAcreditar(true)} />;
  }

  // El QR de la clave de un acomodador, en el modo local: a leer invitaciones.
  if (EN_EL_MAC && session && esVistaListo()) return <VistaAcreditar />;

  // Enlace antiguo (?rol=...) sin sesión: ya no da acceso a nadie -- ni a
  // colaboradores (retirado en agosto) ni al anfitrión (retirado hoy). Se
  // le explica en vez de soltarle el login a secas: cuando un colaborador
  // probó un enlace viejo en agosto, describió lo que vio como "una vista
  // de colaborador sin datos", no como un bloqueo -- lo leyó como un fallo
  // de la app, no como seguridad funcionando.
  //
  // Va DELANTE del login y del guardián de carga, o nunca se llegaría a
  // ver. Y solo con `session === null`: quien tenga sesión real y además
  // arrastre un `?rol=` suelto en la URL entra con normalidad, porque
  // mi_rol() ya le ha resuelto el acceso por su cuenta.
  if (session === null && enlaceRolObsoleto) {
    return (
      <div
        className="min-h-screen flex items-center justify-center px-4"
        style={{ background: C.paper, color: C.ink, fontFamily: "'Inter', sans-serif" }}
      >
        <div className="max-w-md w-full p-6 rounded-lg text-center" style={{ background: C.tarjeta, border: `1px solid ${C.line}` }}>
          <h1
            className="text-xl mb-2"
            style={{ fontFamily: "'Fraunces', serif", color: C.wax, fontWeight: 700 }}
          >
            No tienes acceso
          </h1>
          <p className="text-sm mb-4" style={{ color: C.charcoal, opacity: OP.secundario }}>
            Este enlace ya no funciona. Los enlaces directos se han retirado por seguridad:
            llevaban la contraseña dentro de la propia dirección web. Inicia sesión con tu cuenta
            para entrar, o pide al anfitrión que te vincule una si todavía no tienes.
          </p>
          <a
            href="/"
            className="inline-block px-4 py-2 rounded text-sm font-medium"
            style={{ background: C.relleno, color: C.letraClara }}
          >
            Ir al inicio de sesión
          </a>
        </div>
      </div>
    );
  }

  if (session === null && !enlaceRolObsoleto) {
    return (
      <VistaLogin
        modoInicial={emailCrearCuenta ? "crear" : "entrar"}
        emailInicial={emailCrearCuenta || ""}
      />
    );
  }

  if (sinAccesoAsignado) {
    return (
      <div
        className="min-h-screen flex items-center justify-center px-4"
        style={{ background: C.paper, color: C.ink, fontFamily: "'Inter', sans-serif" }}
      >
        <div className="max-w-md w-full p-6 rounded-lg text-center" style={{ background: C.tarjeta, border: `1px solid ${C.line}` }}>
          <p className="text-sm mb-4" style={{ color: C.charcoal, opacity: OP.secundario }}>
            Tu cuenta ha iniciado sesión correctamente, pero todavía no está
            vinculada a ningún acceso (ni anfitrión ni colaborador). Pide al
            anfitrión que la vincule.
          </p>
          {errorMiRol && (
            <p
              className="text-xs mb-4 p-2 rounded text-left"
              style={{ color: C.wax, background: C.paperDark, fontFamily: "'IBM Plex Mono', monospace" }}
            >
              {errorMiRol}
            </p>
          )}
          <button
            onClick={() => supabase.auth.signOut()}
            className="boton-3d boton-verde-solido flex items-center justify-center gap-2 px-4 py-3 rounded-full text-sm font-medium mx-auto"
          >
            <LogOut size={16} /> Cerrar sesión
          </button>
        </div>
      </div>
    );
  }

  if (servidorSinRespuesta || !data.loaded || esAnfitrionOriginal === null) {
    return <PantallaCargando sinRespuesta={servidorSinRespuesta} />;
  }

  // Modo Pruebas: los colaboradores no entran (v49). Así nadie trabaja de
  // verdad sobre datos que se van a restaurar. La acreditación por QR, que
  // va antes, sí deja a quien tenga ese permiso (v89.8, puede_acreditar). La base también se lo
  // impide (modo_pruebas_activo en schema.sql). El anfitrión sí entra, y
  // ve su vista de colaborador desde Formularios. Texto del usuario.
  // Y quien él elige para probar con él (v111.6, permiso «Entrar en Modo
  // Pruebas»): entra, con el letrero rojo de abajo.
  if (fueraPorPruebas({ evento: data.evento, esAnfitrion: data.esAnfitrion, colaborador: data.colaboradores.find((c) => c.id === rol) })) {
    return (
      <div
        className="min-h-screen flex items-center justify-center px-4"
        style={{ background: C.paper, color: C.ink, fontFamily: "'Inter', sans-serif" }}
      >
        <div className="max-w-md w-full p-6 rounded-lg text-center" style={{ background: C.tarjeta, border: `1px solid ${C.line}` }}>
          <h1 className="text-xl mb-2" style={{ fontFamily: "'Fraunces', serif", color: C.wax, fontWeight: 700 }}>
            Modo pruebas
          </h1>
          <p className="text-sm" style={{ color: C.charcoal, opacity: OP.secundario }}>
            Se restaurará en unos minutos.
          </p>
        </div>
      </div>
    );
  }

  // En el inicio del anfitrión o en el de un colaborador de verdad: ahí van
  // el sello de los días y la barra con Equipo (v73.3).
  const enUnaVista = data.esAnfitrion || data.colaboradores.some((c) => c.id === rol);
  // Quién es «(tú)» en el Equipo: el colaborador; el anfitrión, el que se
  // está mirando o, en su inicio, su propia ficha de colaborador si la tiene.
  const yoEnElEquipo = data.esAnfitrion
    ? vistaPrevia || data.colaboradores.find((c) => c.authUserId && c.authUserId === session?.user?.id)?.id || null
    : rol;
  // Llamar a los acomodadores desde el Equipo (v112.7): el anfitrión en su
  // inicio, siempre; viendo el panel de un colaborador, lo que vería él.
  const llamaAcomodadores =
    (data.esAnfitrion && !vistaPrevia) || tienePermiso(data.colaboradores.find((c) => c.id === yoEnElEquipo), PERMISOS.LLAMAR_ACOMODADORES);

  // Multimedia (v57.2; uno solo desde la v126.2, lib/permisoMultimedia.js):
  // todo el mando, o solo algunos tiempos y sorpresas. La base lo comprueba
  // también al entrar en el canal (puede_usar_canal).
  const multimedia = multimediaDe({ esAnfitrion: data.esAnfitrion, colaborador: data.colaboradores.find((c) => c.id === rol), evento: data.evento });

  // ?pantalla: solo el vídeo de la tele, a pantalla completa (v58). Con
  // los datos: la llamada a las mesas (v114) los necesita.
  if (vistaPantalla && multimedia.todo) {
    return (
      <Suspense fallback={<PantallaCargando />}>
        <PaginaPantalla data={data} />
      </Suspense>
    );
  }

  // ?musica: solo Música, a pantalla entera, sin cabecera ni banners.
  // Cualquier otro ve su vista de siempre.
  if (vistaMusica && multimedia.alguno) {
    return (
      <Suspense fallback={<PantallaCargando />}>
        <PaginaMusica data={data} multimedia={multimedia} />
      </Suspense>
    );
  }

  // Visible para CUALQUIER rol (evento es de acceso abierto) — no solo el
  // anfitrión: si un colaborador entra mientras está activo, también debe
  // saber que todo lo que haga puede deshacerse al desactivarlo (ver
  // VentanaConfigModoPruebas.jsx).
  const modoPruebas = Boolean(data.evento?.modoPruebasActivo);
  const aviso = textoAvisoVersion({ actual: VERSION_APP, nueva: versionNueva, esAnfitrion: data.esAnfitrion });
  const teleVieja = teleAtrasada(versionTele, VERSION_APP);

  return (
    <>
    {/* El fondo elegido en Mi cuenta → Apariencia (v132.1); con foto, detrás de todo. */}
    {TIPO_FONDO === "imagen" && <CapaImagenFondo />}
    <div
      className="min-h-screen"
      style={{
        ...estiloFondo(TIPO_FONDO),
        paddingTop: alturaBanners,
        border: modoPruebas ? `6px solid ${C.peligro}` : "none",
        boxSizing: "border-box",
      }}
    >
      {(EN_EL_MAC || modoPruebas || hayNuevaVersion || teleVieja) && (
        <div ref={refBanners} className="fixed left-0 right-0" style={{ top: 0, zIndex: 61, boxShadow: S.flotante }}>
          <LetreroLocal />
          {modoPruebas && (
            <div
              className="flex items-center justify-center gap-2 px-4 text-sm font-semibold"
              // Una sola línea y de 40 de alto: en el móvil ocupaba dos y
              // tapaba lo de debajo (v60.1, norma 6: si no cabe, se recorta).
              style={{ height: ALTO_LETRERO, background: C.peligro, color: C.blanco }}
            >
              <span className="truncate">🧪 MODO PRUEBAS ACTIVO — todo lo que se haga se restaurará al desactivarlo</span>
            </div>
          )}
          {teleVieja && (
            <p data-aviso-tele className="px-4 py-2 text-sm font-semibold" style={{ minHeight: ALTO_LETRERO, background: C.wax, color: C.blanco }}>
              {`La pantalla de la tele va en la v${versionTele} y esta ventana en la v${VERSION_APP}: ${COMO_PONERLA_AL_DIA}`}
            </p>
          )}
          {hayNuevaVersion && <AvisoActualizar titulo={aviso.titulo} texto={aviso.texto} onActualizar={() => window.location.reload()} />}
        </div>
      )}
      {/* Con otra ventana delante (Música), la app se oculta entera: una
          sola pantalla a la vez, y sus ventanas flotantes no asoman. */}
      <div
        className="max-w-4xl mx-auto px-4 py-6"
        // Abajo, el hueco de la barra o, sin ventanas, el del sello de los días.
        style={{
          // El formulario vive DENTRO de la vista del colaborador: con él
          // delante, la vista sigue montada y él la cubre entera.
          display: delante === "musica" ? "none" : undefined,
          paddingBottom: ventanasMovil.length ? ALTO_BARRA : enUnaVista ? HUECO_SELLO : undefined,
        }}
      >
        {/* Para el anfitrión, "Cerrar sesión" vive DENTRO de la cabecera
            (Portada); para un colaborador (real o previsualizado), dentro
            de su propio recuadro de datos (VistaColaborador) -- se pasa
            como prop en los dos casos, más abajo. Aquí solo hace falta
            este botón suelto para el caso residual: sesión real pero el
            rol no resuelve a ninguno de los dos (enlace/estado
            inconsistente, ver el párrafo "Este enlace no es válido..."
            más abajo) -- ni Portada ni VistaColaborador llegan a montarse
            para alojarlo ahí. */}
        {session && !data.esAnfitrion && !data.colaboradores.some((c) => c.id === rol) && (
          <div className="flex justify-end zurdo:justify-start mb-4">
            <button
              onClick={() => supabase.auth.signOut()}
              className="boton-3d boton-verde-solido flex items-center gap-2 px-4 py-3 rounded-full text-sm font-medium"
            >
              <LogOut size={16} /> Cerrar sesión
            </button>
          </div>
        )}
        {/* El cambio de vista Anfitrión/colaborador vivía aquí como barra
            ancha aparte; se movió (2026-08-09, a petición del usuario)
            dentro de "Abrir sección… → Colaboradores → Formularios", ver
            DesplegableSecciones.jsx. Volver a Anfitrión mientras se
            previsualiza a un colaborador se hace desde el botón "Cambiar
            vista" de VistaColaborador.jsx.
            La franja "Vista fija de enlace" que iba aquí (para el enlace
            ?rol=... sin login) se retiró el 2026-08-12: desde que ese
            enlace dejó de funcionar de verdad (Fase B), lo único que
            podía mostrar era "rol no encontrado" -- caso ahora cubierto
            arriba con la pantalla dedicada "No tienes acceso", antes de
            llegar siquiera a este punto del render. */}
        <Suspense fallback={<PantallaCargando />}>
        {data.esAnfitrion && !vistaPrevia ? (
          <VistaAnfitrion
            data={data}
            emailSesion={session?.user?.email || ""}
            setRol={cambiarVistaPrevia}
            anfitrionToken={anfitrionToken}
            onCerrarSesion={session ? () => supabase.auth.signOut() : null}
            abrirMusicaDentro={abrirMusicaDentro}
            barra={{ delante, abiertas: ventanasMovil, abrir: abrirEnBarra, cerrar: cerrarVentanaMovil, arriba: alturaBanners }}
          />
        ) : data.esAnfitrion && vistaPrevia ? (
          <VistaColaborador
            data={data}
            colaboradorId={vistaPrevia}
            barra={{
              delante,
              formularioEnBarra: ventanasMovil.includes("formulario") && formularioDe === vistaPrevia,
              abrirFormulario: () => abrirFormularioDentro(vistaPrevia),
              cerrarFormulario: () => cerrarVentanaMovil("formulario"),
              // Debajo de los letreros de arriba (Modo Pruebas, versión nueva).
              arriba: alturaBanners,
            }}
            abrirMusicaDentro={abrirMusicaDentro}
            esAnfitrionOriginal={esAnfitrionOriginal}
            setRol={cambiarVistaPrevia}
            anfitrionToken={anfitrionToken}
            onCerrarSesion={session ? () => supabase.auth.signOut() : null}
          />
        ) : data.colaboradores.some((c) => c.id === rol) ? (
          <VistaColaborador
            data={data}
            colaboradorId={rol}
            barra={{
              delante,
              formularioEnBarra: ventanasMovil.includes("formulario") && formularioDe === rol,
              abrirFormulario: () => abrirFormularioDentro(rol),
              cerrarFormulario: () => cerrarVentanaMovil("formulario"),
              // Debajo de los letreros de arriba (Modo Pruebas, versión nueva).
              arriba: alturaBanners,
            }}
            abrirMusicaDentro={abrirMusicaDentro}
            esAnfitrionOriginal={esAnfitrionOriginal}
            setRol={setRol}
            anfitrionToken={anfitrionToken}
            onCerrarSesion={session ? () => supabase.auth.signOut() : null}
          />
        ) : (
          <p className="text-sm italic" style={{ color: C.charcoal, opacity: OP.secundario }}>
            Este enlace no es válido, ha caducado, o ya no funciona porque los enlaces de
            colaborador se retiraron a favor del login.{" "}
            <a href="/" style={{ color: C.ink, textDecoration: "underline" }}>
              Inicia sesión con tu cuenta
            </a>
            , o pide al anfitrión que te vincule una si aún no tienes.
          </p>
        )}
        </Suspense>
      </div>
      {/* Música dentro de la app (móvil): la misma página que en el Mac,
          a pantalla entera. Cerrada la vista no se desmonta: el mando
          sigue conectado mientras esté en la barra. */}
      {ventanasMovil.includes("musica") && multimedia.alguno && (
        <CapaBarra activa hastaAbajo delante={delante === "musica"} arriba={alturaBanners}>
          <Suspense fallback={<PantallaCargando />}>
            <PaginaMusica data={data} comoPagina={false} multimedia={multimedia} />
          </Suspense>
        </CapaBarra>
      )}
      {/* El sello de los días y, del otro lado, la barra con Equipo: en el
          inicio del anfitrión y en el del colaborador (él, v73.3). Los dos,
          solo sin ventanas en la barra (v90.5): con ellas, su fila llega a
          ese lado y el sello quedaba borroso bajo su halo. */}
      {enUnaVista && !ventanasMovil.length && <SelloCuentaAtras evento={data.evento} />}
      {equipoAbierto && <VentanaEquipo data={data} colaboradorId={yoEnElEquipo} puedeLlamar={llamaAcomodadores} onCerrar={() => setEquipoAbierto(false)} />}
      {enUnaVista && (
        <BarraVentanas
          abiertas={ventanasMovil}
          onEquipo={() => setEquipoAbierto(true)}
          delante={delante}
          onElegir={(clave) => {
            // El anfitrión pudo volver a su vista: el formulario es de un
            // colaborador, así que se vuelve a la de ese colaborador.
            if (clave === "formulario" && data.esAnfitrion && vistaPrevia !== formularioDe) setVistaPrevia(formularioDe);
            // Y las suyas (Contabilidad, Invitaciones), a la suya.
            if (VENTANAS_DEL_ANFITRION.includes(clave) && vistaPrevia) setVistaPrevia(null);
            setDelante(clave);
          }}
          onCerrar={cerrarVentanaMovil}
        />
      )}
    </div>
    </>
  );
}
