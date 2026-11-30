// El tablón, al momento (él, v105: «cuando yo haga un cambio en la app, se
// actualice en el tablón inmediatamente»). Hasta ahora el tablón se ponía al
// día cada minuto, o al volver a él.
//
// Cómo: un timbre. Cada vez que el anfitrión o un colaborador guarda algo
// (useLedgerData), la app manda por el canal «tablon-cambios» un aviso SIN
// DATOS («ha cambiado algo»); cada tablón abierto lo oye y vuelve a leer lo
// suyo, como cuando se vuelve a él. Es el mismo mecanismo que la música y
// las llegadas (broadcast de Supabase Realtime): no abre ninguna tabla.
//
// Quién: oye cualquiera (el tablón no tiene sesión: `anon`), y avisa solo
// el anfitrión o un colaborador (puede_usar_canal, schema.sql). El aviso no
// lleva nada, así que oírlo no enseña nada.
//
// Un solo canal por pestaña (Supabase da el que ya hay a quien pide el
// mismo nombre): lo comparten quien avisa y quien escucha. Si un aviso se
// pierde, el refresco de cada minuto lo arregla: esto es rapidez, no la
// fuente de verdad. Plan gratuito: hasta 200 conexiones a la vez; quien no
// entre, se queda con el refresco de cada minuto.
import { useEffect, useRef } from "react";
import { supabase } from "../supabaseClient";

export const CANAL_TABLON = "tablon-cambios";
const EVENTO = "cambio";
// Entre dos avisos, al menos esto: guardar varias cosas seguidas manda uno
// al empezar y otro al acabar, no uno por cada una.
export const PAUSA_AVISOS = 1500;
// Cada tablón espera un poco, al azar, antes de leer: con cien móviles
// abiertos, no llaman todos a la base en el mismo instante.
export const ESPERA_MINIMA = 300;
export const ESPERA_AL_AZAR = 1500;

const oyentes = new Set();
let canal = null;
// Si no se puede unir (sin el SQL de la v105, o sin sitio en el plan), se
// reintenta cada vez más espaciado: 3 s, 6 s, 12 s… hasta un minuto.
let fallos = 0;
let proximoIntento = 0;

function montar() {
  const c = supabase.channel(CANAL_TABLON, { config: { private: true, broadcast: { self: true } } });
  canal = c;
  // El viejo, si aún se está cerrando: se vuelve a mirar en la siguiente vuelta.
  if (c.state !== "closed" || c.joinedOnce) return;
  c.on("broadcast", { event: EVENTO }, () => oyentes.forEach((oyente) => oyente()));
  c.subscribe((estado) => {
    if (estado === "SUBSCRIBED") fallos = 0;
  });
}

// Deja el canal unido, o lo intenta. Nunca lanza: un fallo del canal no
// puede tumbar ni la app ni el tablón.
export function asegurarCanalTablon() {
  try {
    if (canal && (canal.state === "joined" || canal.state === "joining")) return canal;
    if (Date.now() < proximoIntento) return canal;
    if (canal) {
      const viejo = canal;
      canal = null;
      fallos += 1;
      proximoIntento = Date.now() + Math.min(60000, 3000 * 2 ** Math.min(fallos, 5));
      supabase.removeChannel(viejo).catch(() => {});
    }
    montar();
  } catch (error) {
    canal = null;
    // eslint-disable-next-line no-console
    console.error("No se pudo abrir el canal del tablón:", error);
  }
  return canal;
}

let ultimoAviso = 0;
let avisoPendiente = null;

// «Ha cambiado algo»: lo llama useLedgerData tras cada guardado que sale
// bien. Unido, por el canal; si no, por la vía web de Supabase.
export function avisarTablon() {
  const falta = ultimoAviso + PAUSA_AVISOS - Date.now();
  if (falta > 0) {
    if (!avisoPendiente) {
      avisoPendiente = setTimeout(() => {
        avisoPendiente = null;
        avisarTablon();
      }, falta);
    }
    return;
  }
  ultimoAviso = Date.now();
  try {
    const c = asegurarCanalTablon();
    if (!c) return;
    const envio = c.state === "joined" ? c.send({ type: "broadcast", event: EVENTO, payload: {} }) : c.httpSend(EVENTO, {});
    Promise.resolve(envio).catch(() => {});
  } catch {
    // Que no llegue no es grave: el tablón se pone al día al minuto.
  }
}

// El tablón escucha mientras `activo` (ya dentro). `alCambiar`: volver a
// leer. Si llegan varios avisos antes de leer, una sola lectura: la que ya
// espera los incluye a todos (cada aviso sale después de guardar).
export function useCambiosTablon(alCambiar, activo) {
  const alCambiarRef = useRef(alCambiar);
  useEffect(() => {
    alCambiarRef.current = alCambiar;
  }, [alCambiar]);

  useEffect(() => {
    if (!activo) return undefined;
    let espera = null;
    const oyente = () => {
      if (espera) return;
      espera = setTimeout(() => {
        espera = null;
        alCambiarRef.current?.();
      }, ESPERA_MINIMA + Math.random() * ESPERA_AL_AZAR);
    };
    oyentes.add(oyente);
    asegurarCanalTablon();
    // Se mira el estado real del canal cada pocos segundos, y al volver a
    // la pestaña o a la red: el móvil lo corta al bloquearse (misma lección
    // que el mando de la música y las llegadas).
    const vigilante = setInterval(asegurarCanalTablon, 3000);
    const alDespertar = () => {
      proximoIntento = 0;
      asegurarCanalTablon();
    };
    document.addEventListener("visibilitychange", alDespertar);
    window.addEventListener("online", alDespertar);
    return () => {
      oyentes.delete(oyente);
      clearTimeout(espera);
      clearInterval(vigilante);
      document.removeEventListener("visibilitychange", alDespertar);
      window.removeEventListener("online", alDespertar);
    };
  }, [activo]);
}
