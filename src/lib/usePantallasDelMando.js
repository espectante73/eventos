// Lo que el mando sabe de las pantallas y si de verdad las oye (v126,
// lib/conexionMando.js, donde están las reglas). Lo usa PanelVideo.
import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { useMandoMusica, CANAL_VIDEO } from "./useMandoMusica";
import { OLVIDAR_PANTALLA, vigentes } from "./pantallas";
import { CONECTADO, CONECTANDO, PLAZO_CONFIRMAR, estadoConexion, recordar, ultimaVez, pantallasVistas, mudasDe, tocaPreguntar, textoSalida, textoNoLlego } from "./conexionMando";

const AVANCE = 1000; // cada cuánto se repasa, y se mueve la barra de avance

export function usePantallasDelMando() {
  const [oidas, setOidas] = useState({});
  const [, repasar] = useReducer((n) => n + 1, 0);
  const desdeRef = useRef(Date.now());
  // Lo tocado, hasta que una pantalla lo cuenta: { id, nombre, hasta }.
  const esperandoRef = useRef(null);
  // Qué pasó con lo último que se tocó (un texto), o null.
  const [nota, setNota] = useState(null);

  const {
    conectado,
    hayPantalla,
    comprobar,
    enviarOrden: enviar,
  } = useMandoMusica({
    canal: CANAL_VIDEO,
    rol: "mando",
    onEstado: (e) => {
      if (!e) return;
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
  const oido = ultimaVez(oidas);
  const conexion = estadoConexion({ conectado, enLinea: globalThis.navigator?.onLine, oido, desde: desdeRef.current, ahora });

  // Al volver la conexión (ha hablado alguna), las de antes siguen a la
  // vista mientras les toca hablar: si no, «No contesta» en todas menos la
  // primera.
  const graciaRef = useRef(null);
  if (conexion !== CONECTADO) graciaRef.current = { ids: Object.keys(pantallasVistas(oidas, { conexion, oido })), oido, hasta: null };
  else if (graciaRef.current?.oido === oido) graciaRef.current = null;
  else if (graciaRef.current) {
    graciaRef.current.hasta ??= ahora + OLVIDAR_PANTALLA;
    if (ahora >= graciaRef.current.hasta) graciaRef.current = null;
  }
  const vistas = pantallasVistas(oidas, { conexion, oido, enGracia: graciaRef.current?.ids, ahora });
  const mudas = conexion === CONECTADO ? mudasDe(oidas, vistas) : [];
  // Todas calladas y la conexión de aquí, bien: es la de ellas (se cayó la
  // wifi del local y el móvil va con sus datos). Lo último que se supo, igual
  // que sin conexión.
  const todasMudas = mudas.length > 0 && Object.keys(vistas).length === 0;
  const pantallas = todasMudas ? vigentes(oidas, oido) : vistas;

  const conexionRef = useRef(conexion);
  conexionRef.current = conexion;
  // Todas calladas a la vez: se comprueba si el sordo es este. Al volver,
  // lo de «no ha salido» deja de hacer falta.
  useEffect(() => {
    if (conexion === CONECTANDO) comprobar?.();
    if (conexion === CONECTADO) setNota(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conexion]);
  // Recién conectado, o de vuelta, el mando no sabe nada: que lo cuenten ya.
  useEffect(() => {
    if (conexion === CONECTADO && hayPantalla) enviar("pedirEstado");
  }, [conexion, hayPantalla, enviar]);

  // La que calla, quizá solo necesita que le pregunten.
  const preguntadoRef = useRef(0);
  const preguntar = conectado && (conexion === CONECTANDO || tocaPreguntar(oidas, preguntadoRef.current, ahora)) ? ahora : 0;
  useEffect(() => {
    if (!preguntar || preguntar - preguntadoRef.current < 3000 || !Object.keys(oidas).length) return;
    preguntadoRef.current = preguntar;
    enviar("pedirEstado");
  }, [preguntar, oidas, enviar]);

  // Lo tocado y que nadie cuenta: no ha llegado.
  const espera = esperandoRef.current;
  const caducada = Boolean(espera) && ahora >= espera.hasta && conexion === CONECTADO;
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
      if (conexionRef.current === CONECTADO) {
        enviar(...orden);
        return true;
      }
      const [accion, valor, extra = {}] = orden;
      return Promise.resolve(enviar(accion, valor, extra, { porLaWeb: true })).then((salida) => {
        const salio = salida === "ok";
        if (conexionRef.current !== CONECTADO) setNota(textoSalida(salio));
        return salio;
      });
    },
    [enviar]
  );
  // Lo que alguna pantalla tiene que contar enseguida: «tipo:clave» de la
  // pieza que se acaba de mandar.
  const esperarA = useCallback((id, nombre) => {
    if (conexionRef.current !== CONECTADO) return;
    esperandoRef.current = { id, nombre, hasta: Date.now() + PLAZO_CONFIRMAR };
    setNota(null);
  }, []);

  return { pantallas, mudas, todasMudas, conexion, oido, nota, hayPresente: hayPantalla, enviarOrden, esperarA, ahora };
}
