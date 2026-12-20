// Abre una ventana de verdad del sistema operativo (window.open), aparte
// de la pestaña del navegador -- a diferencia de VentanaFlotante (que
// solo se puede mover/agrandar dentro de la propia pestaña), esta se
// puede llevar a otro monitor o dejar al lado de WhatsApp Web.
//
// A petición del usuario, 2026-08-25 (ventana Novedades) -- primer uso
// de este patrón en el proyecto; el resto de ventanas siguen siendo
// VentanaFlotante normales.
//
// ⚠️ Root de React PROPIO para esa ventana, no un createPortal desde la
// pestaña principal. Se probó primero con createPortal (más sencillo) y
// los botones de la cabecera dejaron de responder -- causa real: React
// engancha sus escuchadores de eventos (el sistema de eventos
// sintéticos) en el contenedor raíz de LA PESTAÑA PRINCIPAL, no en
// `document`. Un portal solo mueve DÓNDE se pintan los nodos; los
// eventos nativos de clic siguen disparándose dentro del `document` de
// la ventana emergente, que es un documento COMPLETAMENTE distinto --
// nunca llegan a burbujear hasta el escuchador de la pestaña principal,
// así que React nunca se entera. Con un `createRoot()` propio dentro de
// esa otra ventana, sus escuchadores viven en el sitio correcto.
//
// ⚠️ `abrir()` debe llamarse de forma SÍNCRONA dentro del propio
// manejador de clic que lo dispara (nunca dentro de un useEffect, tras
// un await, etc.) -- si no, algunos navegadores (Safari sobre todo) no
// lo consideran una acción directa del usuario y bloquean la ventana
// emergente en silencio, sin ningún error que avisar.
//
// ⚠️ Una ventana que sobrevive a su pestaña está MUERTA (él, v68.7: «no
// filtra nada» en el Mac). Cuando sale una versión nueva, la pestaña se
// recarga sola, pero la ventana sigue abierta con la lista de antes, ya
// sin la app que la movía: se ve igual y no responde. Y `window.open` con
// el mismo nombre la devolvía tal cual, con la lista muerta encima de la
// nueva. Por eso: al irse la pestaña, se cierran sus ventanas; y al
// abrir, una ventana con ese nombre que ya existía se vacía antes.
import { useState, useRef, useCallback, useEffect, createElement, Fragment } from "react";
import { createRoot } from "react-dom/client";
import { AvisosGlobales } from "../components/AvisosGlobales.jsx";
import { aplicarMano, alCambiarMano } from "./mano";
import { activarRespuestaTactil } from "./respuestaTactil";
import { ponerColoresEnLaPagina } from "../theme";

// Las hojas de estilo de la pestaña (Tailwind + index.css en un <link>,
// más los <style>), copiadas a la ventana YA LEÍDAS, en un <style> (v93.8,
// él: «la lista se ve como rota unos segundos y luego abre»). Clonar el
// <link> obligaba a la ventana a pedir el CSS otra vez —el servidor no deja
// guardarlo: max-age=0— y, mientras llegaba, la Lista salía sin formato.
// Las reglas ya están en la pestaña: copiarlas no espera a nadie. Una hoja
// que no deja leer sus reglas (de otra web) se clona como antes.
export function copiarEstilos(origen, destino) {
  origen.querySelectorAll('link[rel="stylesheet"], style').forEach((nodo) => {
    let reglas = null;
    try {
      if (nodo.sheet) reglas = [...nodo.sheet.cssRules].map((r) => r.cssText).join("\n");
    } catch (_) {
      reglas = null;
    }
    if (reglas === null) {
      destino.head.appendChild(nodo.cloneNode(true));
      return;
    }
    const estilo = destino.createElement("style");
    const medio = nodo.sheet.media?.mediaText;
    if (medio) estilo.media = medio;
    estilo.textContent = reglas;
    destino.head.appendChild(estilo);
  });
}

export function usePopupWindow({ nombreVentana, ancho = 480, alto = 720 }) {
  const [abierta, setAbierta] = useState(false);
  // Además de la ref (para comprobaciones internas de control como
  // ".closed"), se guarda también en estado -- así el propio objeto
  // `window` de la ventana emergente se puede pasar como prop al
  // contenido y usarse desde ahí (ver el porqué en el comentario grande
  // de "ventana.clipboard" más abajo, en el propio VentanaNovedades.jsx).
  const [ventana, setVentana] = useState(null);
  const ventanaRef = useRef(null);
  const raizRef = useRef(null);
  const dejarDeSeguirManoRef = useRef(null);

  const cerrar = useCallback(() => {
    dejarDeSeguirManoRef.current?.();
    dejarDeSeguirManoRef.current = null;
    // Primero se suelta y luego se desmonta (v83.7): desmontar repinta la
    // pestaña en el acto, y el efecto que repinta esta ventana la encontraba
    // todavía aquí, ya desmontada: «Algo ha fallado» (error 409 de React).
    const raiz = raizRef.current;
    raizRef.current = null;
    raiz?.unmount();
    if (ventanaRef.current && !ventanaRef.current.closed) {
      ventanaRef.current.close();
    }
    ventanaRef.current = null;
    setVentana(null);
    setAbierta(false);
  }, []);

  const abrir = useCallback(() => {
    if (ventanaRef.current && !ventanaRef.current.closed) {
      ventanaRef.current.focus();
      return true;
    }
    const ventana = window.open("", nombreVentana, `width=${ancho},height=${alto}`);
    if (!ventana) return false; // bloqueada por el navegador
    // Si ya existía de una carga anterior, trae dentro lo de entonces, sin
    // vida (ver arriba): se vacía. Una recién creada ya está vacía.
    ventana.document.head.innerHTML = "";
    ventana.document.body.innerHTML = "";

    // ⚠️ La etiqueta "viewport" hay que ponerla A MANO aquí: esta
    // ventana arranca con un <head> completamente vacío y NO hereda la
    // de index.html. Sin ella, un móvil dibuja la página como si la
    // pantalla midiera ~980px y luego la encoge entera para que quepa
    // -- resultado: todo se ve diminuto, "como la versión de
    // escritorio", por muy grandes que sean los botones en el código.
    // Bug real reportado por el usuario el 2026-08-31 probando el mando
    // de Música del evento en el móvil; afecta por igual a Novedades,
    // Logística y Cronograma abiertas desde un teléfono.
    const metaViewport = ventana.document.createElement("meta");
    metaViewport.name = "viewport";
    metaViewport.content = "width=device-width, initial-scale=1";
    ventana.document.head.appendChild(metaViewport);
    // Solo en claro, como index.html (v103.3): esta ventana no hereda su
    // <head>, y sin la etiqueta Safari la repinta de negro con el modo
    // oscuro del sistema (la Lista salía negra, con la papelera en rosa).
    const metaColor = ventana.document.createElement("meta");
    metaColor.name = "color-scheme";
    metaColor.content = "light only";
    ventana.document.head.appendChild(metaColor);

    // Los estilos de la app: la ventana arranca con un documento en blanco.
    // Y sus colores, que la hoja lee de variables puestas en el <html>.
    copiarEstilos(document, ventana.document);
    ponerColoresEnLaPagina(ventana.document);
    ventana.document.body.style.margin = "0";
    // La mano del móvil (lib/mano.js) va en el <html> de CADA documento:
    // esta ventana tiene el suyo propio, y sin el atributo la variante
    // `zurdo:` no se aplicaría aquí dentro.
    aplicarMano(ventana.document);
    // Y el clic + la vibración: los toques de aquí dentro no llegan al
    // documento de la pestaña.
    activarRespuestaTactil(ventana.document);
    dejarDeSeguirManoRef.current?.();
    dejarDeSeguirManoRef.current = alCambiarMano(() => aplicarMano(ventana.document));
    ventana.document.body.style.height = "100vh";

    const div = ventana.document.createElement("div");
    // La clase la usa index.css para poder neutralizar esta altura al
    // IMPRIMIR: un contenedor de altura fija confina la impresión a una
    // sola página (el bug de "solo imprime hasta la letra G", 2026-08-29).
    div.className = "raiz-ventana-emergente";
    div.style.height = "100%";
    ventana.document.body.appendChild(div);
    raizRef.current = createRoot(div);

    // "beforeunload" cubre tanto que la persona cierre la ventana a mano
    // (la X del sistema operativo) como que se cierre sola por código
    // (cerrar(), más arriba) -- en los dos casos hay que soltar las
    // referencias para que abrir() sepa que ya no hay ninguna ventana
    // real detrás y pueda crear una nueva la próxima vez.
    ventana.addEventListener("beforeunload", () => {
      dejarDeSeguirManoRef.current?.();
      dejarDeSeguirManoRef.current = null;
      ventanaRef.current = null;
      raizRef.current = null;
      setVentana(null);
      setAbierta(false);
    });

    ventanaRef.current = ventana;
    setVentana(ventana);
    setAbierta(true);
    return true;
  }, [nombreVentana, ancho, alto]);

  // Vuelve a pintar el contenido en el root propio de esa ventana --
  // llamarlo cada vez que cambien los datos que le interesan (p.ej.
  // porque `data` se ha refrescado sola), mientras siga abierta.
  const actualizar = useCallback((hijos) => {
    // Con su propio sitio para los avisos (lib/avisos.js): esta ventana
    // tiene un documento aparte, y un aviso disparado desde aquí dentro
    // tiene que salir AQUÍ, no en la pestaña de detrás.
    if (raizRef.current) raizRef.current.render(createElement(Fragment, null, hijos, createElement(AvisosGlobales)));
  }, []);

  // Si el componente que usa esto se desmonta del todo (p.ej. cierre de
  // sesión), la ventana emergente no debe quedar huérfana por su cuenta.
  useEffect(() => cerrar, [cerrar]);
  // Ni al recargarse la pestaña (una versión nueva): ahí no hay desmontaje
  // que valga, y la ventana se quedaría muerta (ver arriba).
  useEffect(() => {
    const alIrse = () => {
      if (ventanaRef.current && !ventanaRef.current.closed) ventanaRef.current.close();
    };
    window.addEventListener("pagehide", alIrse);
    return () => window.removeEventListener("pagehide", alIrse);
  }, []);

  return { abrir, cerrar, actualizar, abierta, ventana };
}
