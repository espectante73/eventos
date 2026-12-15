// Lo que el mando sabe de las pantallas y si de verdad las oye (v126,
// lib/conexionMando.js, donde están las reglas). Lo usa PanelVideo.
import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { useMandoMusica, CANAL_VIDEO } from "./useMandoMusica";
import { OLVIDAR_PANTALLA, vigentes } from "./pantallas";
import { CONECTADO, CONECTANDO, SOLO_AQUI, PLAZO_CONFIRMAR, seManda, llevaLaPrincipal, estadoConexion, recordar, ultimaVez, pantallasVistas, mudasDe, tocaPreguntar, textoSalida, textoNoLlego } from "./conexionMando";

const AVANCE = 1000; // cada cuánto se repasa, y se mueve la barra de avance

// `principal`: la que suena. En su propio ordenador, el mando la lleva
// también sin internet (v126.1).
export function usePantallasDelMando({ principal = null } = {}) {
  const [oidas, setOidas] = useState({});
  const [, repasar] = useReducer((n) => n + 1, 0);
  const desdeRef = useRef(Date.now());
  // Lo tocado, hasta que una pantalla lo cuenta: { id, nombre, hasta }.
  const esperandoRef = useRef(null);
  // Qué pasó con lo último que se tocó (un texto), o null.
  const [nota, setNota] = useState(null);
  // Cuándo habló la última POR LA RED (0: ninguna), y la de este ordenador.
  const porLaRedRef = useRef(0);
  const localRef = useRef(null);

  const {
    conectado,
    hayPantalla,
    comprobar,
    enviarOrden: enviar,
  } = useMandoMusica({
    canal: CANAL_VIDEO,
    rol: "mando",
    onEstado: (e, { local = false } = {}) => {
      if (!e) return;
      if (local) localRef.current = { ...e, visto: Date.now() };
      else porLaRedRef.current = Date.now();
      const espera = esperandoRef.current;
      if (espera && e.momento && `${e.momento.tipo}:${e.momento.clave}` === espera.id) {
        esperandoRef.current = null;
        setNota(null);
      }
      setOidas((o) => recordar(o, e));
    },
  });

  useEffect(() => {
    const avance = setInterval(repasar, AVANCE);
    // Al desbloquear el móvil o volver la red: a conectar otra vez.
    const alVolver = () => {
      if (document.visibilityState === "hidden") return;
      desdeRef.current = Date.now();
      repasar();
    };
    document.addEventListener("visibilitychange", alVolver);
    window.addEventListener("pageshow", alVolver);
    window.addEventListener("online", alVolver);
    window.addEventListener("offline", repasar);
    return () => {
      clearInterval(avance);
      document.removeEventListener("visibilitychange", alVolver);
      window.removeEventListener("pageshow", alVolver);
      window.removeEventListener("online", alVolver);
      window.removeEventListener("offline", repasar);
    };
  }, []);

  const ahora = Date.now();
  // Si se despidieron todas, no hay a quién echar de menos.
  const oido = Object.keys(oidas).length ? porLaRedRef.current : 0;
  const red = estadoConexion({ conectado, enLinea: globalThis.navigator?.onLine, oido, desde: desdeRef.current, ahora });
  const conexion = red !== CONECTADO && llevaLaPrincipal(localRef.current, principal, ahora) ? SOLO_AQUI : red;

  // Al volver la conexión (ha hablado alguna), las de antes siguen a la
  // vista mientras les toca hablar: si no, «No contesta» en todas menos la
  // primera.
  const graciaRef = useRef(null);
  if (!seManda(conexion)) graciaRef.current = { ids: Object.keys(pantallasVistas(oidas, { conexion, oido })), oido, hasta: null };
  else if (graciaRef.current?.oido === oido) graciaRef.current = null;
  else if (graciaRef.current) {
    graciaRef.current.hasta ??= ahora + OLVIDAR_PANTALLA;
    if (ahora >= graciaRef.current.hasta) graciaRef.current = null;
  }
  const vistas = pantallasVistas(oidas, { conexion, oido, enGracia: graciaRef.current?.ids, ahora });
  const mudas = seManda(conexion) ? mudasDe(oidas, vistas) : [];
  // Todas calladas y la conexión de aquí, bien: es la de ellas (se cayó la
  // wifi del local y el móvil va con sus datos). Lo último que se supo, igual
  // que sin conexión.
  const todasMudas = mudas.length > 0 && Object.keys(vistas).length === 0;
  const ultima = ultimaVez(oidas);
  const pantallas = todasMudas ? vigentes(oidas, ultima) : vistas;

  const conexionRef = useRef(conexion);
  conexionRef.current = conexion;
  // Todas calladas a la vez: se comprueba si el sordo es este.
  useEffect(() => {
    if (red === CONECTANDO) comprobar?.();
  }, [red, comprobar]);
  // Al poder mandar, lo de «no ha salido» deja de hacer falta.
  useEffect(() => {
    if (seManda(conexion)) setNota(null);
  }, [conexion]);
  // Recién conectado, o de vuelta, el mando no sabe nada: que lo cuenten ya.
  useEffect(() => {
    if (conexion === CONECTADO && hayPantalla) enviar("pedirEstado");
  }, [conexion, hayPantalla, enviar]);

  // La que calla, quizá solo necesita que le pregunten.
  const preguntadoRef = useRef(0);
  const preguntar = conectado && (red === CONECTANDO || tocaPreguntar(oidas, preguntadoRef.current, ahora)) ? ahora : 0;
  useEffect(() => {
    if (!preguntar || preguntar - preguntadoRef.current < 3000 || !Object.keys(oidas).length) return;
    preguntadoRef.current = preguntar;
    enviar("pedirEstado");
  }, [preguntar, oidas, enviar]);

  // Lo tocado y que nadie cuenta: no ha llegado.
  const espera = esperandoRef.current;
  const caducada = Boolean(espera) && ahora >= espera.hasta && seManda(conexion);
  useEffect(() => {
    if (!caducada) return;
    const nombre = esperandoRef.current?.nombre;
    esperandoRef.current = null;
    setNota(textoNoLlego(nombre));
    comprobar?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [caducada]);

  // Sin oír a nadie, por la otra vía, que dice si ha salido. Devuelve (o
  // promete) si salió.
  const enviarOrden = useCallback(
    (...orden) => {
      if (seManda(conexionRef.current)) {
        enviar(...orden);
        return true;
      }
      const [accion, valor, extra = {}] = orden;
      return Promise.resolve(enviar(accion, valor, extra, { porLaWeb: true })).then((salida) => {
        const salio = salida === "ok";
        if (!seManda(conexionRef.current)) setNota(textoSalida(salio));
        return salio;
      });
    },
    [enviar]
  );
  // Lo que alguna pantalla tiene que contar enseguida: «tipo:clave» de la
  // pieza que se acaba de mandar.
  const esperarA = useCallback((id, nombre) => {
    if (!seManda(conexionRef.current)) return;
    esperandoRef.current = { id, nombre, hasta: Date.now() + PLAZO_CONFIRMAR };
    setNota(null);
  }, []);

  return { pantallas, mudas, todasMudas, conexion, conectando: red === CONECTANDO, oido: seManda(conexion) ? ultima : oido, nota, hayPresente: hayPantalla, enviarOrden, esperarA, ahora };
}
