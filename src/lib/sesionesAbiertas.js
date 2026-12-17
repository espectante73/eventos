// «Sesiones abiertas» (v130), en Mi cuenta: dónde tiene el anfitrión la
// sesión iniciada. Él: «me parece recordar que en el local la dejé iniciada
// y me gustaría cerrar en remoto las que tenga iniciadas».
//
// De cada sesión, Supabase solo guarda cómo se presentó el navegador y
// cuándo se renovó: de ahí sale «Windows · Chrome». El sitio no se sabe.
import { supabase } from "../supabaseClient";

const NAVEGADORES = [
  [/Edg(e|iOS|A)?\//, "Edge"],
  [/SamsungBrowser\//, "Samsung"],
  [/OPR\/|OPiOS\//, "Opera"],
  [/Firefox\/|FxiOS\//, "Firefox"],
  [/Chrome\/|CriOS\//, "Chrome"],
  [/Version\/.*Safari\//, "Safari"],
];

// { tipo: "movil" | "tableta" | "ordenador", nombre }.
// ⚠️ Safari del iPad se presenta igual que el de un Mac: no se distinguen.
// Y la app instalada en un iPhone, sin decir «Safari»: se nombra «app».
export function dispositivoDe(agente) {
  const a = String(agente || "");
  const navegador = NAVEGADORES.find(([pista]) => pista.test(a))?.[1];
  const deApple = !navegador && /AppleWebKit\//.test(a) ? "app" : navegador;
  const con = (que, tipo, donde = navegador) => ({ tipo, nombre: [que, donde].filter(Boolean).join(" · ") });
  if (/iPhone|iPod/.test(a)) return con("iPhone", "movil", deApple);
  if (/iPad/.test(a)) return con("iPad", "tableta", deApple);
  if (/Android/.test(a)) return /Mobile/.test(a) ? con("Android", "movil") : con("Tableta Android", "tableta");
  if (/Windows/.test(a)) return con("Windows", "ordenador");
  if (/Macintosh/.test(a)) return con(!navegador || navegador === "Safari" ? "Mac o iPad" : "Mac", "ordenador", deApple);
  if (/CrOS/.test(a)) return con("Chromebook", "ordenador");
  if (/Linux/.test(a)) return con("Linux", "ordenador");
  return { tipo: "ordenador", nombre: "Sin identificar" };
}

// Las suyas, esta primero y las demás de la más reciente a la más antigua.
export async function leerSesiones(cliente = supabase) {
  const { data, error } = await cliente.rpc("mis_sesiones");
  if (error) return { sesiones: null, error: error.message };
  return { sesiones: (data || []).map((s) => ({ id: s.id, ultimoUso: s.ultimoUso, esta: Boolean(s.esta), ...dispositivoDe(s.agente) })), error: null };
}

// Se vuelven a leer antes de dar nada por hecho: supabase-js calla algunos
// fallos (un 401 o un 403) al cerrar. `cerrada`: las que no deben seguir.
async function comprobar(cliente, error, cerrada) {
  if (error) return { sesiones: null, error: error.message };
  const leidas = await leerSesiones(cliente);
  if (leidas.error) return leidas;
  const quedan = leidas.sesiones.filter(cerrada).length;
  return { ...leidas, error: quedan ? `Siguen abiertas: ${quedan}` : null };
}

// Cierra todas menos esta.
export async function cerrarLasDemas(cliente = supabase) {
  const { error } = await cliente.auth.signOut({ scope: "others" });
  return comprobar(cliente, error, (s) => !s.esta);
}

// Cierra una, la elegida (v130.1; él: «no me deja elegir cuál cerrar»).
// supabase-js solo sabe cerrar esta, las demás o todas: lo hace la base.
export async function cerrarUna(id, cliente = supabase) {
  const { error } = await cliente.rpc("cerrar_mi_sesion", { p_id: id });
  return comprobar(cliente, error, (s) => s.id === id);
}
