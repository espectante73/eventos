// El mando y la pantalla del MISMO ordenador se hablan por dentro (v126.1,
// paso 4 de la reforma): sin internet, la noche sigue desde el ordenador de
// la principal. Son dos páginas del mismo navegador: un BroadcastChannel las
// une sin salir a la red.
//
// Todo va por los dos caminos, siempre: así no hay que adivinar cuándo
// cambiar de uno a otro. Las órdenes llevan un número suelto (`_id`) y la
// que llega dos veces se hace una (saltar la pista dos veces sería saltarla
// el doble). Lo que cuentan las pantallas da igual oírlo dos veces, y quien
// lo oye sabe por dónde vino: solo lo de la red prueba que hay red.
const RECORDADAS = 200;

export const conId = (orden) => ({ ...orden, _id: Math.random().toString(36).slice(2) });

// ¿Es nueva esta orden? Sin `_id`, de un mando de antes: siempre.
export function crearFiltro() {
  const vistas = new Set();
  return function esNueva(orden) {
    const id = orden?._id;
    if (!id) return true;
    if (vistas.has(id)) return false;
    vistas.add(id);
    if (vistas.size > RECORDADAS) vistas.delete(vistas.values().next().value);
    return true;
  };
}

// `mio`: este aparato, que no se oye a sí mismo. Sin BroadcastChannel (muy
// antiguo), no hay enlace y todo va por la red, como antes.
export function abrirEnlaceLocal(nombre, mio, alOir, Canal = globalThis.BroadcastChannel) {
  let canal = null;
  try {
    canal = new Canal(`enlace-${nombre}`);
    canal.onmessage = ({ data }) => {
      if (data?.de && data.de !== mio) alOir(data.evento, data.payload);
    };
  } catch {
    canal = null;
  }
  return {
    enviar(evento, payload) {
      try {
        canal?.postMessage({ de: mio, evento, payload });
      } catch {
        // Si por dentro no sale, queda la red.
      }
    },
    cerrar() {
      canal?.close();
      canal = null;
    },
  };
}
