// El modo local (local/LEEME.md): el día del evento, si el sitio no tiene
// Internet, la lista la lleva un Mac de allí y al terminar sube lo que cambió.
// Aquí, lo que la APLICACIÓN sabe de ello:
// - en la web que sirve el Mac (se construye con VITE_MODO_LOCAL), el letrero
//   de arriba (components/LetreroLocal.jsx);
// - en la de siempre, la ventana de Configuración (VentanaConfigModoLocal.jsx).
import { fechaYHora } from "./formato";

export const EN_EL_MAC = Boolean(import.meta.env.VITE_MODO_LOCAL);

// Cada cuánto se le pregunta al Mac, y cuántas veces seguidas tiene que no
// contestar para decirlo: un corte suelto de la wifi no es una avería.
export const CADA_MS = 5000;
export const FALLOS_PARA_AVISAR = 2;

// Lo que dice el letrero: en una línea de móvil (norma 6), unas 42 letras.
// `mal`: en rojo, no se puede trabajar.
export function letreroLocal({ estado, fallos = 0 }) {
  if (fallos >= FALLOS_PARA_AVISAR) return { mal: true, texto: "Sin conexión: vuelve a la wifi del evento" };
  if (!estado) return { mal: false, texto: "Modo local · conectando…" };
  if (!estado.base) return { mal: true, texto: "El Mac contesta, pero su base de datos no" };
  const pendientes = estado.pendientes ? `${estado.pendientes} por subir` : "todo subido";
  const textos = {
    activo: `Modo local · conectado · ${estado.pendientes ? pendientes : "nada por subir"}`,
    preparado: "Preparado, sin activar: aquí solo se mira",
    cerrando: `Modo local · terminando · ${pendientes}`,
    terminado: "Terminado: usa la aplicación de siempre",
    vacio: "Modo local · este Mac está sin preparar",
  };
  return { mal: !["activo", "preparado"].includes(estado.modo), texto: textos[estado.modo] || "Modo local" };
}

// Pregunta al Mac cada CADA_MS y avisa con { estado, fallos }. Devuelve cómo
// pararlo. Al volver a mirar el móvil, pregunta en el momento.
export function vigilarMac(alSaber, { pedir = fetch, doc = document, cada = CADA_MS } = {}) {
  let estado = null;
  let fallos = 0;
  let parado = false;
  const mirar = async () => {
    const corta = new AbortController();
    const reloj = setTimeout(() => corta.abort(), cada - 500);
    try {
      const r = await pedir("/local/estado.json", { cache: "no-store", signal: corta.signal });
      if (!r.ok) throw new Error(String(r.status));
      estado = await r.json();
      fallos = 0;
    } catch {
      fallos += 1;
    }
    clearTimeout(reloj);
    if (!parado) alSaber({ estado, fallos });
  };
  mirar();
  const reloj = setInterval(mirar, cada);
  const alVolver = () => doc.visibilityState === "visible" && mirar();
  doc.addEventListener("visibilitychange", alVolver);
  return () => {
    parado = true;
    clearInterval(reloj);
    doc.removeEventListener("visibilitychange", alVolver);
  };
}

// Lo que se copia en la aplicación y se pega en el panel del Mac: la dirección
// de la nube, su clave pública y la llave. Lo abre leerLlave (local/programa/
// llave.mjs); sale solo con letras, números y guiones.
export function llaveParaElMac({ url, anon, llave }) {
  const dentro = btoa(JSON.stringify({ u: url, a: anon, k: llave }));
  return `local1.${dentro.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}`;
}

// En qué está, para la ventana de la aplicación. `manda`: quién lleva la lista.
export function situacion(estado, ahora = new Date()) {
  if (!estado) return { titulo: "Sin preparar", texto: "Para un evento en un sitio sin Internet: la lista la lleva un Mac de allí." };
  if (estado.activo) return { titulo: "ACTIVO: manda el Mac", texto: `Desde el ${fechaYHora(estado.activadoEn)}. La lista, las mesas y los pagos se cambian allí; aquí, no.`, manda: "mac" };
  if (estado.terminadoEn) return { titulo: "Terminado", texto: `El ${fechaYHora(estado.terminadoEn)}: todo lo del Mac está subido.` };
  if (estado.activadoEn) return { titulo: "Abierto a mano", texto: "Manda la nube, pero el Mac no ha dicho que haya terminado: enciéndelo con Internet y pulsa «Terminar»." };
  if (new Date(estado.caduca) <= ahora) return { titulo: "La llave ha caducado", texto: "Crea otra y pégala en el Mac." };
  if (estado.preparadoEn) return { titulo: "El Mac tiene su copia", texto: `Del ${fechaYHora(estado.preparadoEn)}. Todavía manda la nube.` };
  return { titulo: "Llave creada", texto: "Falta pegarla en el Mac y prepararlo." };
}

const CAMPOS = {
  presente: "Ha llegado", mesa: "Mesa", pagado: "Pagado", confirmado: "Confirmado", noAsiste: "No asiste",
  bajaUltimaHora: "Baja de última hora", sinSitioPropio: "Sin sitio propio", invitaEvento: "Lo invita el evento",
  pagoPendienteHasta: "Plazo para pagar", plazosPago: "Plazos dados", numero: "Número", capacidad: "Sitios",
  posX: "Sitio en el plano (a lo ancho)", posY: "Sitio en el plano (a lo largo)", bloqueada: "Bloqueada", turnoSentar: "Orden para sentar",
  asistenciaAbierta: "Entrada abierta", cronogramaReales: "Horas reales", cronogramaBloques: "Programa y Multimedia",
  cronogramaHoraInicio: "Hora de empezar", cronogramaHoraFin: "Hora de acabar", cortinillaRealce: "Volumen de la cortinilla",
  botonesVideo: "Botones del vídeo", pantallaPrincipal: "Pantalla principal", acomodacionTerminada: "Acomodación terminada",
  acomodaciones: "Acomodaciones", tamanoMesasPlano: "Tamaño de las mesas",
};
export const nombreCampo = (campo) => CAMPOS[campo] || campo;

// Un valor, para leerlo. Lo que es una lista entera no cabe en una línea.
export function valorLegible(valor) {
  if (valor === null || valor === undefined || valor === "") return "nada";
  if (valor === true) return "Sí";
  if (valor === false) return "No";
  if (typeof valor === "object") return "otra versión";
  if (typeof valor === "string" && /^\d{4}-\d{2}-\d{2}T/.test(valor)) return fechaYHora(valor);
  return String(valor);
}
