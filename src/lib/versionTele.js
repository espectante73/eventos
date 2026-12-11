// La versión de la pantalla de la tele, vista desde las demás ventanas del
// mismo ordenador (v122.1, él: «si hay una actualización… se queda en la
// pantalla extendida la versión antigua»; eligió avisar, no recargarla
// sola: al recargarse sale de pantalla completa y los invitados verían el
// escritorio del Mac).
//
// Por el canal del propio navegador (BroadcastChannel, sin internet): la
// pantalla dice su versión al abrirse, cuando se le pregunta y al cerrarse;
// la ventana principal pregunta al abrirse y escucha. Solo vale en el mismo
// navegador: la tele de otro ordenador la avisa el mando (esAnterior).
import { esAnterior, COMO_PONERLA_AL_DIA } from "./pantallas";

export const CANAL_VERSION_TELE = "eventos-version-tele";

export { COMO_PONERLA_AL_DIA };

function abrirCanal(Canal) {
  if (!Canal) return null;
  try {
    return new Canal(CANAL_VERSION_TELE);
  } catch {
    return null;
  }
}
const decir = (canal, mensaje) => {
  try {
    canal.postMessage(mensaje);
  } catch {
    // Con el canal ya cerrado, no hay nadie a quien decírselo.
  }
};

// La pantalla. Devuelve con qué dejar de anunciarse.
export function anunciarVersionTele(version, { Canal = globalThis.BroadcastChannel, ventana = globalThis.window } = {}) {
  const canal = abrirCanal(Canal);
  if (!canal) return () => {};
  canal.onmessage = (e) => {
    if (e?.data?.pregunta) decir(canal, { version });
  };
  decir(canal, { version });
  const alCerrar = () => decir(canal, { cerrada: true });
  ventana?.addEventListener?.("pagehide", alCerrar);
  return () => {
    alCerrar();
    ventana?.removeEventListener?.("pagehide", alCerrar);
    canal.close();
  };
}

// Las demás: `alCambiar(version | null)` con la de la tele abierta en este
// navegador (null: ninguna, o se cerró).
export function vigilarVersionTele(alCambiar, { Canal = globalThis.BroadcastChannel } = {}) {
  const canal = abrirCanal(Canal);
  if (!canal) return () => {};
  canal.onmessage = (e) => {
    const d = e?.data;
    if (d?.cerrada) alCambiar(null);
    else if (d?.version != null) alCambiar(String(d.version));
  };
  decir(canal, { pregunta: true });
  return () => canal.close();
}

// ¿La tele lleva una versión anterior a la de esta ventana?
export const teleAtrasada = (versionTele, version) => versionTele != null && esAnterior({ version: versionTele }, version);
